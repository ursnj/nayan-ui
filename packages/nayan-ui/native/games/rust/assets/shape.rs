//! Registers render-ready geometry for rendering, collision and picking.

use crate::assets::model::{self, Model, VERTEX_FLOATS};
use glamx::Vec3;
use std::collections::HashMap;
use std::hash::{DefaultHasher, Hash, Hasher};
use std::sync::Mutex;

/// Shapes registered so far, by a hash of their geometry: mesh ids outlive the JS context, so a
/// reload that builds the same shapes again gets the same ids back instead of using up new ones.
static SHAPES: Mutex<Option<HashMap<u64, Vec<crate::MeshId>>>> = Mutex::new(None);

fn fingerprint(vertices: &[f32], indices: &[u32]) -> u64 {
    let mut h = DefaultHasher::new();
    vertices.iter().for_each(|v| v.to_bits().hash(&mut h));
    indices.hash(&mut h);
    h.finish()
}

/// Registers render-ready geometry (`VERTEX_FLOATS` floats per vertex, a triangle list) under a
/// mesh id. Colliders and picking use a box around the origin that holds every vertex. Geometry
/// identical to an earlier shape's reuses its id (meshes are immutable, so sharing is safe).
pub fn create(vertices: &[f32], indices: &[u32]) -> Result<crate::MeshId, String> {
    let key = fingerprint(vertices, indices);
    let mut shapes = SHAPES.lock().map_err(|_| "shape registry unavailable".to_string())?;
    let shapes = shapes.get_or_insert_with(HashMap::new);
    let same = shapes.get(&key).and_then(|ids| {
        ids.iter().copied().find(|&id| {
            model::get(id).is_some_and(|m| m.indices == indices && m.vertices.iter().map(|v| v.to_bits()).eq(vertices.iter().map(|v| v.to_bits())))
        })
    });
    if let Some(id) = same {
        return crate::assets::record_error(Ok(id));
    }
    let id = crate::assets::record_error(build(vertices, indices).and_then(model::register))?;
    shapes.entry(key).or_default().push(id);
    Ok(id)
}

fn build(vertices: &[f32], indices: &[u32]) -> Result<Model, String> {
    let (chunks, rest) = vertices.as_chunks::<VERTEX_FLOATS>();
    if chunks.is_empty() || !rest.is_empty() {
        return Err(format!("vertices must be a non-empty multiple of {VERTEX_FLOATS} floats"));
    }
    if indices.is_empty() || !indices.len().is_multiple_of(3) {
        return Err("indices must be a non-empty list of triangles".into());
    }
    if let Some(&bad) = indices.iter().find(|&&i| i as usize >= chunks.len()) {
        return Err(format!("index {bad} is past the last vertex ({})", chunks.len() - 1));
    }
    if vertices.iter().any(|v| !v.is_finite()) {
        return Err("vertices must be finite numbers".into());
    }
    // Entities sit at the mesh's origin, so the box is centred there and reaches the furthest vertex.
    let reach = chunks
        .iter()
        .fold(Vec3::ZERO, |m, v| m.max(Vec3::new(v[0].abs(), v[1].abs(), v[2].abs())));
    Ok(Model {
        vertices: vertices.to_vec(),
        indices: indices.to_vec(),
        half_extents: reach,
        texture: None,
        skin: Vec::new(),
        skeleton: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn creates_a_mesh_with_a_box_around_the_origin() {
        let v = |x: f32, y: f32, z: f32| [x, y, z, 0.0, 0.0, 1.0, 1.0, 1.0, 1.0, 0.0, 0.0];
        let vertices: Vec<f32> = [v(-1.0, 0.0, 0.0), v(2.0, 0.0, 0.0), v(0.0, 3.0, 0.5)].concat();
        let mesh = create(&vertices, &[0, 1, 2]).unwrap();
        let model = model::get(mesh).unwrap();
        assert_eq!(model.half_extents, Vec3::new(2.0, 3.0, 0.5));
        assert_eq!(model.indices, vec![0, 1, 2]);
    }

    #[test]
    fn identical_geometry_reuses_its_mesh() {
        let v = |x: f32, y: f32| [x, y, 0.25, 0.0, 0.0, 1.0, 1.0, 1.0, 1.0, 0.0, 0.0];
        let vertices: Vec<f32> = [v(-7.0, 0.0), v(7.0, 0.0), v(0.0, 7.0)].concat();
        let first = create(&vertices, &[0, 1, 2]).unwrap();
        assert_eq!(create(&vertices, &[0, 1, 2]).unwrap(), first, "built again (a JS reload)");
        assert_ne!(create(&vertices, &[0, 2, 1]).unwrap(), first, "different triangles");
        let mut moved = vertices.clone();
        moved[0] = -7.5;
        assert_ne!(create(&moved, &[0, 1, 2]).unwrap(), first, "different vertices");
    }

    #[test]
    fn rejects_bad_geometry() {
        let tri = [0.0f32; VERTEX_FLOATS * 3];
        assert!(create(&tri[..VERTEX_FLOATS * 3 - 1], &[0, 1, 2]).is_err(), "partial vertex");
        assert!(create(&tri, &[0, 1]).is_err(), "partial triangle");
        assert!(create(&tri, &[0, 1, 3]).is_err(), "index past the end");
        let mut nan = tri;
        nan[4] = f32::NAN;
        assert!(create(&nan, &[0, 1, 2]).is_err(), "NaN");
        assert!(!crate::assets::last_error().is_empty());
    }
}
