//! Transfers recipe geometry directly into the engine's static vertex layout.
use crate::assets::model::{self, LoadOptions, Model, VERTEX_FLOATS};
use glamx::{Mat3, Mat4, Vec3};
use sculta_core::{
    PolyMesh, Scene,
    export_opts::{effective_smoothing, prepare_part},
    instancing::{Trs, deduplicate_scene_nodes},
    math::Vec3 as ModelVec,
    mesh::Pivot,
};
use std::collections::HashMap;

#[derive(Default)]
struct Buffers {
    vertices: Vec<f32>,
    indices: Vec<u32>,
}

/// An unavailable fast path falls through to the scene exporter, which also handles groups,
/// pivots and embedded textures. A file load still goes through the full glTF importer.
pub(super) fn transfer(scene: &Scene, part: Option<&str>, whole_scene: bool, options: LoadOptions) -> Option<Model> {
    scene.require_unperturbed_session().ok()?;
    let meters = scene.unit.meters_per_unit();
    if scene.export_settings.pivot != Pivot::Origin {
        return None;
    }
    let mut buffers = Buffers::default();
    if whole_scene {
        let nodes: Vec<_> = scene.placed_nodes().collect();
        if nodes
            .iter()
            .any(|node| node.group.is_some() || node.mesh.pivot.is_some() || !node.mesh.decal_anchors().is_empty())
        {
            return None;
        }
        // Resolve default smoothing before deduplication, as the scene exporter does.
        let prepared: Vec<_> = nodes
            .iter()
            .map(|node| match scene.try_get_part(node.name) {
                Some(mesh) => prepare_part(mesh, &scene.export_settings).0,
                None => node.mesh.clone(),
            })
            .collect();
        if let ([node], [mesh]) = (nodes.as_slice(), prepared.as_slice())
            && node.trs == Trs::IDENTITY
        {
            return pack(mesh, meters)?.finish(options);
        }
        let nodes: Vec<_> = nodes
            .into_iter()
            .zip(&prepared)
            .map(|(node, mesh)| sculta_core::instancing::SceneExportNode { mesh, ..node })
            .collect();
        let scene = deduplicate_scene_nodes(&nodes);
        let prototypes = scene.prototypes.iter().map(|mesh| pack(mesh, meters)).collect::<Option<Vec<_>>>()?;
        for instance in scene.instances {
            buffers.append(&prototypes[instance.proto_idx], instance.trs.to_gltf_space(true, meters))?;
        }
    } else {
        let mut mesh = scene.mesh_view(part).ok()?;
        if mesh.pivot.is_some() {
            return None;
        }
        let (angle, weighted) = effective_smoothing(&mesh, &scene.export_settings);
        if (angle, weighted) != (mesh.smooth_angle_deg, mesh.weighted_normals) {
            let mesh = mesh.to_mut();
            mesh.smooth_angle_deg = angle;
            mesh.weighted_normals = weighted;
        }
        buffers = pack(&mesh, meters)?;
    }
    buffers.finish(options)
}

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
struct Corner {
    position: [i64; 3],
    normal: [i16; 3],
    uv: [u32; 2],
    color: [u16; 4],
}

fn pack(mesh: &PolyMesh, meters: f64) -> Option<Buffers> {
    if mesh.materials.iter().any(|material| material.base_color_tex.is_some()) || mesh.tangent_mode().is_some() {
        return None;
    }
    let group_count = mesh.materials.len().max(1);
    let group = |id: u16| usize::from(id).min(group_count - 1);
    let mut faces = vec![Vec::new(); group_count];
    for (index, face) in mesh.faces.iter().enumerate() {
        faces[group(face.mat_id)].push(index);
    }

    let (normals, offsets) = mesh.compute_corner_normals_flat();
    let quantization = 1e6 / meters.clamp(1e-12, 1.0);
    let mut out = Buffers {
        vertices: Vec::with_capacity(mesh.verts.len() * VERTEX_FLOATS),
        indices: Vec::with_capacity(mesh.faces.len() * 3),
    };
    for (material, faces) in faces.into_iter().enumerate() {
        let base = mesh
            .materials
            .get(material)
            .map_or([1.0; 3], |material| std::array::from_fn(|channel| linear(material.color[channel])));
        let uvs = faces.iter().any(|&index| !mesh.faces[index].uvs.is_empty());
        // The exporter projects missing UVs when only some faces have explicit coordinates.
        if uvs && faces.iter().any(|&index| mesh.faces[index].uvs.len() != mesh.faces[index].verts.len()) {
            return None;
        }
        let first_vertex = out.vertices.len();
        let first_index = out.indices.len();
        let mut weld = HashMap::with_capacity(faces.len());
        for index in faces {
            let face = &mesh.faces[index];
            let triangles;
            let triangles = if face.verts.len() == 3 {
                &[[0, 1, 2]][..]
            } else {
                triangles = mesh.triangulate_face_corners(index);
                triangles.as_slice()
            };
            let mut corners = [None; 4];
            for triangle in triangles {
                let mut ids = [0; 3];
                for (slot, &corner) in triangle.iter().enumerate() {
                    if let Some(&Some(id)) = corners.get(corner) {
                        ids[slot] = id;
                        continue;
                    }
                    let position = y_up(mesh.verts[face.verts[corner]] * meters);
                    let normal = y_up(normals[offsets[index] + corner]);
                    let length = normal.map(f64::from).iter().map(|n| n * n).sum::<f64>();
                    // Degenerate corners use triangle-specific fallback normals in the exporter.
                    if !length.is_finite() || length <= 1e-12 || !position.iter().all(|p| p.is_finite()) {
                        return None;
                    }
                    let inv = length.sqrt().recip();
                    let normal = normal.map(|n| (f64::from(n) * inv) as f32);
                    let uv = if uvs {
                        let uv = face.uvs[corner].map(|v| if v.is_finite() { v } else { 0.0 });
                        [uv[0], 1.0 - uv[1]]
                    } else {
                        [0.0; 2]
                    };
                    let color = match face.colors.get(corner) {
                        Some(color) if face.colors.len() == face.verts.len() => {
                            let [r, g, b, a] = color.map(|v| if v.is_finite() { v } else { 1.0 });
                            [linear(r), linear(g), linear(b), a.clamp(0.0, 1.0)].map(|v| (v * 65535.0).round() as u16)
                        }
                        _ => [u16::MAX; 4],
                    };
                    // Match the exporter weld so UV seams and hard edges survive, and existing
                    // model-space vertex indices keep pointing at the same vertices.
                    let key = Corner {
                        position: position.map(|p| (f64::from(p) * quantization).round() as i64),
                        normal: normal.map(|n| (f64::from(n) * 1e4).round() as i16),
                        uv: uv.map(|u| if u == 0.0 { 0 } else { u.to_bits() }),
                        color,
                    };
                    let next = u32::try_from(out.vertices.len() / VERTEX_FLOATS).ok()?;
                    ids[slot] = *weld.entry(key).or_insert_with(|| {
                        let rgb: [f32; 3] = std::array::from_fn(|c| (f32::from(color[c]) * 65535.0_f32.recip()) * base[c]);
                        out.vertices.extend_from_slice(&position);
                        out.vertices.extend_from_slice(&normal);
                        out.vertices.extend_from_slice(&rgb);
                        out.vertices.extend_from_slice(&uv);
                        next
                    });
                    if let Some(cached) = corners.get_mut(corner) {
                        *cached = Some(ids[slot]);
                    }
                }
                let [a, b, c] = ids;
                if a != b && b != c && c != a {
                    out.indices.extend_from_slice(&ids);
                }
            }
        }
        if out.indices.len() == first_index {
            out.vertices.truncate(first_vertex);
        }
    }
    Some(out)
}

fn y_up(p: ModelVec) -> [f32; 3] {
    [p.x as f32, p.z as f32, -p.y as f32]
}

fn linear(c: f32) -> f32 {
    let c = c.clamp(0.0, 1.0);
    if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) }
}

impl Buffers {
    fn append(&mut self, mesh: &Self, trs: Trs) -> Option<()> {
        let offset = u32::try_from(self.vertices.len() / VERTEX_FLOATS).ok()?;
        offset.checked_add(u32::try_from(mesh.vertices.len() / VERTEX_FLOATS).ok()?)?;
        let transform = gltf::scene::Transform::Decomposed {
            translation: if trs.has_translation() {
                trs.translation.map(|value| value as f32)
            } else {
                [0.0; 3]
            },
            rotation: if trs.has_rotation() {
                trs.rotation.map(|value| value as f32)
            } else {
                [0.0, 0.0, 0.0, 1.0]
            },
            scale: if trs.has_scale() {
                trs.scale.map(|value| value as f32)
            } else {
                [1.0; 3]
            },
        };
        let transform = Mat4::from_cols_array_2d(&transform.matrix());
        let linear = Mat3::from_mat4(transform);
        let normal = linear.inverse().transpose();
        for vertex in mesh.vertices.as_chunks::<VERTEX_FLOATS>().0 {
            let mut vertex = *vertex;
            let p = transform.transform_point3(Vec3::new(vertex[0], vertex[1], vertex[2]));
            let n = normal * Vec3::new(vertex[3], vertex[4], vertex[5]);
            vertex[..3].copy_from_slice(&p.to_array());
            vertex[3..6].copy_from_slice(&n.to_array());
            self.vertices.extend_from_slice(&vertex);
        }
        let mirrored = linear.determinant() < 0.0;
        for &[a, b, c] in mesh.indices.as_chunks::<3>().0 {
            let (b, c) = if mirrored { (c, b) } else { (b, c) };
            self.indices.extend_from_slice(&[offset + a, offset + b, offset + c]);
        }
        Some(())
    }

    fn finish(mut self, options: LoadOptions) -> Option<Model> {
        if self.indices.is_empty() {
            return None;
        }
        let (center, scale, half_extents) = model::normalization(
            self.vertices.as_chunks::<VERTEX_FLOATS>().0.iter().map(|v| Vec3::new(v[0], v[1], v[2])),
            options,
        );
        for v in self.vertices.as_chunks_mut::<VERTEX_FLOATS>().0 {
            let position = (Vec3::new(v[0], v[1], v[2]) - center) * scale;
            let normal = Vec3::new(v[3], v[4], v[5]).normalize_or(Vec3::Y);
            v[..3].copy_from_slice(&position.to_array());
            v[3..6].copy_from_slice(&normal.to_array());
        }
        Some(Model {
            vertices: self.vertices,
            indices: self.indices,
            half_extents,
            texture: None,
            skin: Vec::new(),
            skeleton: None,
        })
    }
}
