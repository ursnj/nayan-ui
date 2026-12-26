//! 3D models: glTF 2.0 (`.glb`, or `.gltf` with embedded data) merged into a single mesh.
//!
//! Every triangle primitive in the default scene is flattened into one vertex/index buffer with the
//! node transforms baked in and the material's base color (times any vertex colors) stored per
//! vertex. One model = one mesh id, so any number of copies draw in one instanced call.
//! The first base color texture found is kept (one texture per model); skeletal animation is retained alongside the merged mesh. Morph targets, sparse
//! accessors and Draco meshes are not supported.
//!
//! This module also holds the global mesh registry shared by models, font glyphs and aliases
//! (a built-in shape or model drawn with a different texture).

use super::skeleton::Skeleton;
use crate::MeshId;
use base64::Engine;
use glamx::{Mat3, Mat4, Vec3};
use gltf::mesh::Mode;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

/// Mesh ids 0..16 are the built-in shapes (see `world::shapes`); registered meshes follow.
pub const FIRST_MODEL_MESH: MeshId = 16;
/// Floats per vertex: position (3), normal (3), color (3), texture coordinates (2).
pub const VERTEX_FLOATS: usize = 11;

/// A merged, render-ready model.
pub struct Model {
    /// `VERTEX_FLOATS` floats per vertex.
    pub vertices: Vec<f32>,
    /// Triangle list, counter-clockwise front faces.
    pub indices: Vec<u32>,
    /// Half the size of the bounding box (after centering / fitting).
    pub half_extents: Vec3,
    /// Base color texture (a `texture` id), if the file has one.
    pub texture: Option<u32>,
    /// Joint indices (4 floats) and normalized weights (4 floats), per vertex.
    pub skin: Vec<f32>,
    pub skeleton: Option<Arc<Skeleton>>,
}

#[derive(Clone, Copy, Debug)]
pub struct LoadOptions {
    /// Move the model so its bounding box is centred on the origin (colliders then fit).
    pub center: bool,
    /// Scale uniformly so the largest dimension equals this; <= 0 keeps the file's units.
    pub fit: f32,
}

impl Default for LoadOptions {
    fn default() -> Self {
        Self { center: true, fit: 0.0 }
    }
}

/// Parses and merges a glTF/GLB file.
pub fn parse(bytes: &[u8], options: LoadOptions) -> Result<Model, String> {
    let gltf = gltf::Gltf::from_slice_without_validation(bytes).map_err(|e| format!("not a valid glTF file: {e}"))?;
    validate(gltf.document.as_json())?;
    let buffers = super::compression::buffers(&gltf.document, gltf.blob)?;

    let scene = gltf
        .document
        .default_scene()
        .or_else(|| gltf.document.scenes().next())
        .ok_or("the file has no scene")?;

    let mut builder = Builder {
        visited: vec![false; gltf.document.nodes().len()],
        skeleton: Skeleton::parse(&gltf.document, &buffers)?,
        ..Default::default()
    };
    for node in scene.nodes() {
        builder.visit(&node, Mat4::IDENTITY, &buffers)?;
    }
    if builder.indices.is_empty() {
        return Err("no supported triangle meshes found (Draco and point/line-only meshes aren't supported)".into());
    }
    let texture = match builder.texture.take() {
        Some(image) => Some(crate::assets::texture::register(load_image(&image, &buffers)?)?),
        None => None,
    };
    let mut model = builder.finish(options);
    model.texture = texture;
    Ok(model)
}

/// `gltf::Gltf::from_slice`'s validation, minus its panic: gltf-json indexes the accessors with each
/// primitive's POSITION index before checking that it's in range.
fn validate(root: &gltf::json::Root) -> Result<(), String> {
    use gltf::json::validation::{Checked, Validate};
    // gltf-json doesn't implement Meshopt. Keep its validation for everything else; our decoder
    // validates this extension before handing the expanded buffers to the ordinary readers.
    let mut root = root.clone();
    root.extensions_required.retain(|name| name != super::compression::EXTENSION);
    let positions = Checked::Valid(gltf::json::mesh::Semantic::Positions);
    let in_range = root
        .meshes
        .iter()
        .flat_map(|mesh| &mesh.primitives)
        .all(|p| p.attributes.get(&positions).is_none_or(|a| a.value() < root.accessors.len()));
    if !in_range {
        return Err("not a valid glTF file: a mesh refers to a missing accessor".into());
    }
    let mut errors = Vec::new();
    root.validate(&root, gltf::json::Path::new, &mut |path, error| errors.push((path(), error)));
    if errors.is_empty() {
        Ok(())
    } else {
        Err(format!("not a valid glTF file: {}", gltf::Error::Validation(errors)))
    }
}

/// Decodes a glTF image (embedded in a buffer view or a data URI).
fn load_image(image: &gltf::Image, buffers: &[Vec<u8>]) -> Result<crate::assets::texture::Image, String> {
    let bytes = match image.source() {
        gltf::image::Source::View { view, .. } => {
            let data = buffers.get(view.buffer().index()).ok_or("texture buffer missing")?;
            data.get(view.offset()..view.offset() + view.length())
                .ok_or("texture data out of range")?
                .to_vec()
        }
        gltf::image::Source::Uri { uri, .. } => {
            decode_data_uri(uri).ok_or_else(|| format!("external texture \"{uri}\" isn't supported: export as .glb or embed it"))?
        }
    };
    crate::assets::texture::decode(&bytes).map_err(|e| format!("texture: {e}"))
}

#[derive(Default)]
struct Builder<'a> {
    positions: Vec<Vec3>,
    normals: Vec<Vec3>,
    colors: Vec<[f32; 3]>,
    uvs: Vec<[f32; 2]>,
    indices: Vec<u32>,
    skin: Vec<f32>,
    skeleton: Option<Skeleton>,
    /// The first base color texture seen.
    texture: Option<gltf::Image<'a>>,
    /// Nodes already merged, by index: a node reached twice means a cycle (or a shared child).
    visited: Vec<bool>,
}

impl<'a> Builder<'a> {
    fn visit(&mut self, node: &gltf::Node<'a>, parent: Mat4, buffers: &[Vec<u8>]) -> Result<(), String> {
        if self.visited.get_mut(node.index()).is_none_or(|seen| std::mem::replace(seen, true)) {
            return Err("the node hierarchy isn't a tree (a node is its own ancestor or has two parents)".into());
        }
        let transform = parent * Mat4::from_cols_array_2d(&node.transform().matrix());
        if let Some(mesh) = node.mesh() {
            let palette = self.skeleton.as_mut().map(|s| s.bind(node, transform, buffers)).transpose()?;
            for primitive in mesh.primitives() {
                if primitive.mode() == Mode::Triangles {
                    self.add_primitive(&primitive, transform, buffers, palette.as_deref(), node.skin().is_some())?;
                }
            }
        }
        for child in node.children() {
            self.visit(&child, transform, buffers)?;
        }
        Ok(())
    }

    fn add_primitive(
        &mut self,
        primitive: &gltf::Primitive<'a>,
        transform: Mat4,
        buffers: &[Vec<u8>],
        palette: Option<&[usize]>,
        skinned: bool,
    ) -> Result<(), String> {
        let pbr = primitive.material().pbr_metallic_roughness();
        let base = pbr.base_color_factor();
        let uv_set = pbr.base_color_texture().map_or(0, |info| info.tex_coord());
        if !readable_attributes(primitive, uv_set) {
            return Err("a mesh has vertex data of an unsupported type or layout".into());
        }
        let reader = primitive.reader(|buffer| buffers.get(buffer.index()).map(|data| data.as_slice()));
        let Some(positions) = reader.read_positions() else { return Ok(()) };
        let positions: Vec<Vec3> = positions.map(Vec3::from_array).collect();
        let count = positions.len() as u32;
        let mut indices: Vec<u32> = match reader.read_indices() {
            Some(indices) => indices.into_u32().collect(),
            None => (0..count).collect(),
        };
        if !indices.len().is_multiple_of(3) || indices.iter().any(|&i| i >= count) {
            return Err("a mesh has invalid triangle indices".into());
        }

        let normals: Vec<Vec3> = match reader.read_normals() {
            Some(normals) => normals.map(Vec3::from_array).collect(),
            None => smooth_normals(&positions, &indices),
        };
        if let Some(info) = pbr.base_color_texture() {
            self.texture.get_or_insert(info.texture().source());
        }
        let uvs: Vec<[f32; 2]> = match reader.read_tex_coords(uv_set) {
            Some(uvs) => uvs.into_f32().collect(),
            None => vec![[0.0, 0.0]; positions.len()],
        };
        let colors: Vec<[f32; 3]> = match reader.read_colors(0) {
            Some(colors) => colors.into_rgba_f32().map(|c| [c[0] * base[0], c[1] * base[1], c[2] * base[2]]).collect(),
            None => vec![[base[0], base[1], base[2]]; positions.len()],
        };
        // Every attribute must have one value per vertex, or the merged buffers fall out of step.
        if normals.len() != positions.len() || uvs.len() != positions.len() || colors.len() != positions.len() {
            return Err("a mesh has vertex attributes of different lengths".into());
        }

        // Normals use the inverse-transpose; a mirroring transform flips winding, so swap it back.
        let normal_matrix = Mat3::from_mat4(transform).inverse().transpose();
        if Mat3::from_mat4(transform).determinant() < 0.0 {
            for triangle in indices.as_chunks_mut::<3>().0 {
                triangle.swap(1, 2);
            }
        }

        // Skinned exporters commonly share one accessor across every material. Retain only each
        // primitive's referenced vertices, in source order, rather than duplicating the whole body.
        let order: Vec<usize> = if palette.is_some() {
            let mut used = vec![false; positions.len()];
            for &i in &indices {
                used[i as usize] = true;
            }
            (0..positions.len()).filter(|&i| used[i]).collect()
        } else {
            (0..positions.len()).collect()
        };
        let mut remap = vec![0u32; positions.len()];
        let offset = self.positions.len() as u32;
        for (index, &i) in order.iter().enumerate() {
            remap[i] = offset + index as u32;
        }
        if let Some(palette) = palette {
            let joints: Vec<[u16; 4]> = reader.read_joints(0).map(|v| v.into_u16().collect()).unwrap_or_default();
            let weights: Vec<[f32; 4]> = reader.read_weights(0).map(|v| v.into_f32().collect()).unwrap_or_default();
            if skinned && (joints.len() != positions.len() || weights.len() != positions.len()) {
                return Err("a skinned mesh needs matching JOINTS_0 and WEIGHTS_0".into());
            }
            for &i in &order {
                if skinned {
                    let mut w = weights[i];
                    if w.iter().any(|w| !w.is_finite() || *w < 0.0) {
                        return Err("invalid skin weights".into());
                    }
                    let sum: f32 = w.iter().sum();
                    if !sum.is_finite() {
                        return Err("skin weights overflow".into());
                    }
                    if sum > 0.0 {
                        for weight in &mut w {
                            *weight /= sum;
                        }
                    }
                    let mut j = [0.0f32; 4];
                    for k in 0..4 {
                        if w[k] > 0.0 {
                            j[k] = *palette.get(joints[i][k] as usize).ok_or("skin joint index out of range")? as f32;
                        }
                    }
                    self.skin.extend_from_slice(&j);
                    self.skin.extend_from_slice(&w);
                } else {
                    self.skin.extend_from_slice(&[palette[0] as f32, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0]);
                }
            }
        }
        self.positions.extend(order.iter().map(|&i| transform.transform_point3(positions[i])));
        self.normals
            .extend(order.iter().map(|&i| (normal_matrix * normals[i]).normalize_or(Vec3::Y)));
        self.colors.extend(order.iter().map(|&i| colors[i]));
        self.uvs.extend(order.iter().map(|&i| uvs[i]));
        self.indices.extend(indices.iter().map(|&i| remap[i as usize]));
        Ok(())
    }

    fn finish(mut self, options: LoadOptions) -> Model {
        let (center, scale, half_extents) = normalization(self.positions.iter().copied(), options);
        let mut vertices = Vec::with_capacity(self.positions.len() * VERTEX_FLOATS);
        for (((p, n), c), uv) in self.positions.iter().zip(&self.normals).zip(&self.colors).zip(&self.uvs) {
            let p = (*p - center) * scale;
            vertices.extend_from_slice(&[p.x, p.y, p.z, n.x, n.y, n.z, c[0], c[1], c[2], uv[0], uv[1]]);
        }
        if let Some(skeleton) = &mut self.skeleton {
            skeleton.normalize(center, scale);
        }
        Model {
            vertices,
            indices: self.indices,
            half_extents,
            texture: None,
            skin: self.skin,
            skeleton: self.skeleton.map(Arc::new),
        }
    }
}

pub(crate) fn normalization(positions: impl Iterator<Item = Vec3>, options: LoadOptions) -> (Vec3, f32, Vec3) {
    let (min, max) = positions.fold((Vec3::splat(f32::MAX), Vec3::splat(f32::MIN)), |(lo, hi), p| (lo.min(p), hi.max(p)));
    let center = if options.center { (min + max) / 2.0 } else { Vec3::ZERO };
    let size = max - min;
    let scale = if options.fit > 0.0 && size.max_element() > 0.0 {
        options.fit / size.max_element()
    } else {
        1.0
    };
    (center, scale, size * scale / 2.0)
}

/// Whether the gltf reader can read the attributes `add_primitive` uses without panicking: it trusts
/// the file (other types hit `unreachable!`, and a stride shorter than an element over-reads).
fn readable_attributes(primitive: &gltf::Primitive, uv_set: u32) -> bool {
    use gltf::Semantic;
    use gltf::accessor::{DataType as T, Dimensions as D};
    let ok = |accessor: Option<gltf::Accessor>, types: &[T], dims: &[D]| {
        accessor.is_none_or(|a| {
            types.contains(&a.data_type())
                && dims.contains(&a.dimensions())
                && a.sparse().is_none()
                && a.view().and_then(|v| v.stride()).is_none_or(|stride| stride >= a.size())
        })
    };
    ok(primitive.get(&Semantic::Positions), &[T::F32], &[D::Vec3])
        && ok(primitive.get(&Semantic::Normals), &[T::F32], &[D::Vec3])
        && ok(primitive.get(&Semantic::TexCoords(uv_set)), &[T::U8, T::U16, T::F32], &[D::Vec2])
        && ok(primitive.get(&Semantic::Colors(0)), &[T::U8, T::U16, T::F32], &[D::Vec3, D::Vec4])
        && ok(primitive.get(&Semantic::Joints(0)), &[T::U8, T::U16], &[D::Vec4])
        && ok(primitive.get(&Semantic::Weights(0)), &[T::U8, T::U16, T::F32], &[D::Vec4])
        && ok(primitive.indices(), &[T::U8, T::U16, T::U32], &[D::Scalar])
}

/// Area-weighted vertex normals, for meshes exported without them.
fn smooth_normals(positions: &[Vec3], indices: &[u32]) -> Vec<Vec3> {
    let mut normals = vec![Vec3::ZERO; positions.len()];
    for &[a, b, c] in indices.as_chunks::<3>().0 {
        let [a, b, c] = [a as usize, b as usize, c as usize];
        let face = (positions[b] - positions[a]).cross(positions[c] - positions[a]);
        normals[a] += face;
        normals[b] += face;
        normals[c] += face;
    }
    normals.iter().map(|n| n.normalize_or(Vec3::Y)).collect()
}

pub(super) fn decode_data_uri(uri: &str) -> Option<Vec<u8>> {
    let data = uri.strip_prefix("data:")?.split_once(";base64,")?.1;
    base64::engine::general_purpose::STANDARD.decode(data).ok()
}

// ── Registry ─────────────────────────────────────────────────────────────

/// A registered mesh id: its own geometry, or another mesh drawn with a different texture.
enum Entry {
    Model(Arc<Model>),
    Alias(MeshId),
}

static MESHES: Mutex<Vec<Entry>> = Mutex::new(Vec::new());
/// One past the highest mesh id handed out (built-in shapes included): how far per-frame loops look.
static MESH_COUNT: AtomicUsize = AtomicUsize::new(FIRST_MODEL_MESH as usize);

/// One past the highest mesh id in use: mesh-indexed work (bucketing, drawing) stops here.
pub fn mesh_count() -> usize {
    MESH_COUNT.load(Ordering::Relaxed)
}
/// Parses a model and registers it. Returns its mesh id, or an error message.
/// Models live for the whole process, so pointers into them stay valid.
pub fn load(bytes: &[u8], options: LoadOptions) -> Result<MeshId, String> {
    super::record_error(parse(bytes, options).and_then(register))
}

fn push(meshes: &mut Vec<Entry>, entry: Entry) -> Result<MeshId, String> {
    let id = FIRST_MODEL_MESH as usize + meshes.len();
    if id >= crate::MAX_MESHES {
        return Err(format!(
            "too many meshes (models, font glyphs and textured variants share {} ids)",
            crate::MAX_MESHES - FIRST_MODEL_MESH as usize
        ));
    }
    meshes.push(entry);
    MESH_COUNT.store(id + 1, Ordering::Relaxed);
    Ok(id as MeshId)
}

/// Registers render-ready geometry under a new mesh id.
/// Identical geometry gets the id it already has: the registry outlives the JS runtime (a reload
/// rebuilds every shape and font), and ids are few.
pub fn register(model: Model) -> Result<MeshId, String> {
    let mut meshes = MESHES.lock().map_err(|_| "mesh registry unavailable".to_string())?;
    let same = |m: &Model| {
        m.skin == model.skin
            && m.skeleton == model.skeleton
            && m.texture == model.texture
            && m.indices == model.indices
            && m.vertices.len() == model.vertices.len()
            && m.vertices.iter().zip(&model.vertices).all(|(a, b)| a.to_bits() == b.to_bits())
    };
    if let Some(index) = meshes.iter().position(|e| matches!(e, Entry::Model(m) if same(m))) {
        return Ok((FIRST_MODEL_MESH as usize + index) as MeshId);
    }
    push(&mut meshes, Entry::Model(Arc::new(model)))
}

/// A new mesh id drawn with `base`'s geometry (a built-in shape or a registered mesh). The
/// renderer gives it its own texture; colliders and picking treat it exactly like `base`.
pub fn alias(base: MeshId) -> Result<MeshId, String> {
    let base = resolve(base);
    if base >= FIRST_MODEL_MESH && get(base).is_none() {
        return Err("unknown mesh".into());
    }
    let result = MESHES.lock().map_err(|_| "mesh registry unavailable".to_string()).and_then(|mut meshes| push(&mut meshes, Entry::Alias(base)));
    super::record_error(result)
}

/// The mesh whose geometry `mesh` uses: itself, or what it aliases.
pub fn resolve(mesh: MeshId) -> MeshId {
    let Some(index) = (mesh as usize).checked_sub(FIRST_MODEL_MESH as usize) else {
        return mesh;
    };
    match MESHES.lock().ok().and_then(|m| match m.get(index) {
        Some(Entry::Alias(base)) => Some(*base),
        _ => None,
    }) {
        Some(base) => base,
        None => mesh,
    }
}

/// The geometry registered under a mesh id (following an alias). None for built-in shapes.
pub fn get(mesh: MeshId) -> Option<Arc<Model>> {
    let meshes = MESHES.lock().ok()?;
    let mut index = (mesh as usize).checked_sub(FIRST_MODEL_MESH as usize)?;
    for _ in 0..2 {
        match meshes.get(index)? {
            Entry::Model(model) => return Some(model.clone()),
            Entry::Alias(base) => index = (*base as usize).checked_sub(FIRST_MODEL_MESH as usize)?,
        }
    }
    None
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    /// Builds a GLB with one material-colored triangle per node, at each node's translation/scale.
    pub fn glb(nodes: &[([f32; 3], f32, [f32; 4])]) -> Vec<u8> {
        let mut bin: Vec<u8> = Vec::new();
        for v in [[0.0f32, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0]] {
            for c in v {
                bin.extend_from_slice(&c.to_le_bytes());
            }
        }
        for i in [0u16, 1, 2, 0] {
            bin.extend_from_slice(&i.to_le_bytes()); // 3 indices + padding
        }
        let materials: Vec<String> = nodes
            .iter()
            .map(|(_, _, c)| {
                format!(
                    r#"{{"pbrMetallicRoughness":{{"baseColorFactor":[{},{},{},{}]}}}}"#,
                    c[0], c[1], c[2], c[3]
                )
            })
            .collect();
        let meshes: Vec<String> = (0..nodes.len())
            .map(|i| format!(r#"{{"primitives":[{{"attributes":{{"POSITION":0}},"indices":1,"material":{i}}}]}}"#))
            .collect();
        let gltf_nodes: Vec<String> = nodes
            .iter()
            .enumerate()
            .map(|(i, (t, s, _))| format!(r#"{{"mesh":{i},"translation":[{},{},{}],"scale":[{s},{s},{s}]}}"#, t[0], t[1], t[2]))
            .collect();
        let json = format!(
            r#"{{"asset":{{"version":"2.0"}},"scene":0,"scenes":[{{"nodes":[{}]}}],"nodes":[{}],"meshes":[{}],"materials":[{}],
            "buffers":[{{"byteLength":{}}}],
            "bufferViews":[{{"buffer":0,"byteOffset":0,"byteLength":36}},{{"buffer":0,"byteOffset":36,"byteLength":6}}],
            "accessors":[{{"bufferView":0,"componentType":5126,"count":3,"type":"VEC3","min":[0,0,0],"max":[1,1,0]}},
                         {{"bufferView":1,"componentType":5123,"count":3,"type":"SCALAR"}}]}}"#,
            (0..nodes.len()).map(|i| i.to_string()).collect::<Vec<_>>().join(","),
            gltf_nodes.join(","),
            meshes.join(","),
            materials.join(","),
            bin.len()
        );
        let mut json = json.into_bytes();
        while json.len() % 4 != 0 {
            json.push(b' ');
        }
        let total = 12 + 8 + json.len() + 8 + bin.len();
        let mut out = Vec::new();
        out.extend_from_slice(b"glTF");
        out.extend_from_slice(&2u32.to_le_bytes());
        out.extend_from_slice(&(total as u32).to_le_bytes());
        out.extend_from_slice(&(json.len() as u32).to_le_bytes());
        out.extend_from_slice(b"JSON");
        out.extend_from_slice(&json);
        out.extend_from_slice(&(bin.len() as u32).to_le_bytes());
        out.extend_from_slice(b"BIN\0");
        out.extend_from_slice(&bin);
        out
    }

    fn vertex(m: &Model, i: usize) -> &[f32] {
        &m.vertices[i * VERTEX_FLOATS..(i + 1) * VERTEX_FLOATS]
    }

    #[test]
    fn merges_nodes_with_transforms_and_material_colors() {
        let bytes = glb(&[
            ([0.0, 0.0, 0.0], 1.0, [1.0, 0.0, 0.0, 1.0]),
            ([10.0, 0.0, 0.0], 2.0, [0.0, 0.5, 1.0, 1.0]),
        ]);
        let m = parse(&bytes, LoadOptions { center: false, fit: 0.0 }).unwrap();
        assert_eq!(m.vertices.len(), 6 * VERTEX_FLOATS, "two triangles merged");
        assert_eq!(m.indices, vec![0, 1, 2, 3, 4, 5]);
        assert_eq!(&vertex(&m, 1)[0..3], &[1.0, 0.0, 0.0]);
        assert_eq!(&vertex(&m, 4)[0..3], &[12.0, 0.0, 0.0], "translated 10 and scaled 2");
        assert_eq!(&vertex(&m, 0)[6..9], &[1.0, 0.0, 0.0], "first material is red");
        assert_eq!(&vertex(&m, 3)[6..9], &[0.0, 0.5, 1.0]);
        assert!((vertex(&m, 0)[5] - 1.0).abs() < 1e-5, "computed normal faces +Z");
        assert_eq!(m.half_extents, Vec3::new(6.0, 1.0, 0.0), "bounds x 0..12, y 0..2");
    }

    #[test]
    fn centers_and_fits() {
        let bytes = glb(&[([0.0, 0.0, 0.0], 1.0, [1.0; 4]), ([3.0, 0.0, 0.0], 1.0, [1.0; 4])]); // x 0..4
        let m = parse(&bytes, LoadOptions { center: true, fit: 2.0 }).unwrap();
        assert_eq!(&vertex(&m, 0)[0..3], &[-1.0, -0.25, 0.0], "centred, then scaled by 2/4");
        assert_eq!(m.half_extents, Vec3::new(1.0, 0.25, 0.0));
    }

    #[test]
    fn mirrored_transforms_keep_front_faces() {
        let bytes = glb(&[([0.0, 0.0, 0.0], -1.0, [1.0; 4])]);
        let m = parse(&bytes, LoadOptions::default()).unwrap();
        assert_eq!(m.indices, vec![0, 2, 1], "winding flipped back");
    }

    #[test]
    fn embedded_gltf_and_errors() {
        // The same document as .gltf JSON with the buffer in a data URI.
        let glb = glb(&[([0.0, 0.0, 0.0], 1.0, [1.0; 4])]);
        let json_len = u32::from_le_bytes(glb[12..16].try_into().unwrap()) as usize;
        let json = std::str::from_utf8(&glb[20..20 + json_len]).unwrap().trim_end();
        let bin = &glb[20 + json_len + 8..];
        let uri = format!(
            "data:application/octet-stream;base64,{}",
            base64::engine::general_purpose::STANDARD.encode(bin)
        );
        let embedded = json.replacen(r#""buffers":[{"#, &format!(r#""buffers":[{{"uri":"{uri}","#), 1);
        assert!(parse(embedded.as_bytes(), LoadOptions::default()).is_ok());

        let external = json.replacen(r#""buffers":[{"#, r#""buffers":[{"uri":"model.bin","#, 1);
        let err = parse(external.as_bytes(), LoadOptions::default()).err().unwrap();
        assert!(err.contains("isn't supported"), "{err}");
        assert!(parse(b"not a model", LoadOptions::default()).is_err());
    }

    /// The one-triangle test model as .gltf JSON (buffer in a data URI), after `edit`.
    fn edited(edit: impl FnOnce(String) -> String) -> Vec<u8> {
        let glb = glb(&[([0.0, 0.0, 0.0], 1.0, [1.0; 4])]);
        let json_len = u32::from_le_bytes(glb[12..16].try_into().unwrap()) as usize;
        let json = std::str::from_utf8(&glb[20..20 + json_len]).unwrap().trim_end();
        let uri = format!(
            "data:application/octet-stream;base64,{}",
            base64::engine::general_purpose::STANDARD.encode(&glb[20 + json_len + 8..])
        );
        edit(json.replacen(r#""buffers":[{"#, &format!(r#""buffers":[{{"uri":"{uri}","#), 1)).into_bytes()
    }

    #[test]
    fn malformed_files_are_errors_not_panics() {
        let parse = |bytes: Vec<u8>| parse(&bytes, LoadOptions::default()).err().unwrap_or_default();
        assert!(parse(edited(|j| j)).is_empty(), "the unedited file loads");
        let missing = parse(edited(|j| j.replace(r#""POSITION":0"#, r#""POSITION":9"#)));
        assert!(missing.contains("missing accessor"), "gltf-json indexes with it unchecked: {missing}");
        let cycle = parse(edited(|j| j.replace(r#""mesh":0,"#, r#""mesh":0,"children":[0],"#)));
        assert!(cycle.contains("tree"), "would recurse until the stack overflows: {cycle}");
        // Float indices hit `unreachable!` in the gltf reader.
        let float_indices = parse(edited(|j| j.replace(r#""componentType":5123"#, r#""componentType":5126"#)));
        assert!(float_indices.contains("unsupported"), "{float_indices}");
        // A stride shorter than a vec3 over-reads each element.
        let stride = parse(edited(|j| j.replacen(r#""byteLength":36}"#, r#""byteLength":36,"byteStride":4}"#, 1)));
        assert!(stride.contains("unsupported"), "{stride}");
    }

    #[test]
    fn attributes_must_match_the_vertex_count() {
        // NORMAL with 2 values for 3 positions: the merged buffers would fall out of step, leaving
        // indices past the end of the vertex data.
        let bytes = edited(|j| {
            j.replace(r#""attributes":{"POSITION":0}"#, r#""attributes":{"POSITION":0,"NORMAL":2}"#)
                .replacen(
                    r#"{"bufferView":1,"componentType":5123,"count":3,"type":"SCALAR"}"#,
                    r#"{"bufferView":1,"componentType":5123,"count":3,"type":"SCALAR"},{"bufferView":0,"componentType":5126,"count":2,"type":"VEC3"}"#,
                    1,
                )
        });
        let err = parse(&bytes, LoadOptions::default()).err().unwrap();
        assert!(err.contains("different lengths"), "{err}");
    }

    #[test]
    fn keeps_the_base_color_texture_and_uvs() {
        // The test triangle with a TEXCOORD_0 accessor and an embedded 1x1 PNG.
        let png = crate::assets::texture::tests::png(1, 1, &[10, 20, 30, 255]);
        let glb = glb(&[([0.0, 0.0, 0.0], 1.0, [1.0; 4])]);
        let json_len = u32::from_le_bytes(glb[12..16].try_into().unwrap()) as usize;
        let json = std::str::from_utf8(&glb[20..20 + json_len]).unwrap().trim_end();
        let uvs: Vec<u8> = [0.0f32, 0.0, 1.0, 0.0, 0.0, 1.0].iter().flat_map(|f| f.to_le_bytes()).collect();
        let uv_uri = format!(
            "data:application/octet-stream;base64,{}",
            base64::engine::general_purpose::STANDARD.encode(&uvs)
        );
        let png_uri = format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(&png));
        let json = json
            .replacen(r#""attributes":{"POSITION":0}"#, r#""attributes":{"POSITION":0,"TEXCOORD_0":2}"#, 1)
            .replacen(
                r#"{"pbrMetallicRoughness":{"baseColorFactor":[1,1,1,1]}}"#,
                r#"{"pbrMetallicRoughness":{"baseColorFactor":[1,1,1,1],"baseColorTexture":{"index":0}}}"#,
                1,
            )
            .replacen(r#""buffers":[{"#, &format!(r#""buffers":[{{"uri":"{uv_uri}","byteLength":24}},{{"#), 1)
            .replace(r#""buffer":0"#, r#""buffer":1"#)
            .replacen(r#""bufferViews":["#, r#""bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":24},"#, 1)
            .replace(r#""bufferView":0,"#, r#""bufferView":1,"#)
            .replace(r#""bufferView":1,"componentType":5123"#, r#""bufferView":2,"componentType":5123"#);
        let json = json.replacen(
            r#"{"bufferView":2,"componentType":5123,"count":3,"type":"SCALAR"}]"#,
            r#"{"bufferView":2,"componentType":5123,"count":3,"type":"SCALAR"},{"bufferView":0,"componentType":5126,"count":3,"type":"VEC2"}]"#,
            1,
        );
        let json = format!(
            r#"{},"textures":[{{"source":0}}],"images":[{{"uri":"{png_uri}"}}]}}"#,
            json.trim_end().strip_suffix('}').unwrap()
        );
        // Swap the embedded binary chunk for the data URI form so every buffer is in the JSON.
        let bin = &glb[20 + json_len + 8..];
        let bin_uri = format!(
            "data:application/octet-stream;base64,{}",
            base64::engine::general_purpose::STANDARD.encode(bin)
        );
        let json = json.replacen(r#"{"byteLength""#, &format!(r#"{{"uri":"{bin_uri}","byteLength""#), 1);
        let m = parse(json.as_bytes(), LoadOptions { center: false, fit: 0.0 }).unwrap();
        let texture = crate::assets::texture::get(m.texture.expect("texture kept")).unwrap();
        assert_eq!(texture.rgba, [10, 20, 30, 255]);
        assert_eq!(&vertex(&m, 1)[9..11], &[1.0, 0.0], "uvs");
    }

    #[test]
    fn aliases_share_geometry() {
        let model = load(&glb(&[([0.0, 0.0, 0.0], 1.0, [1.0; 4])]), LoadOptions::default()).unwrap();
        let alias = super::alias(model).unwrap();
        assert_ne!(alias, model);
        assert_eq!(resolve(alias), model);
        assert_eq!(get(alias).unwrap().indices, get(model).unwrap().indices);
        let cube = super::alias(0).unwrap();
        assert_eq!(resolve(cube), 0, "built-in shapes can be aliased");
        assert!(get(cube).is_none());
        assert_eq!(resolve(super::alias(alias).unwrap()), model, "aliases of aliases point at the geometry");
    }

    #[test]
    fn registry_hands_out_mesh_ids() {
        let id = load(&glb(&[([0.0, 0.0, 0.0], 1.0, [1.0; 4])]), LoadOptions::default()).unwrap();
        assert!(id >= FIRST_MODEL_MESH);
        assert_eq!(get(id).unwrap().indices.len(), 3);
        assert!(get(0).is_none(), "built-in meshes aren't models");
    }
}
