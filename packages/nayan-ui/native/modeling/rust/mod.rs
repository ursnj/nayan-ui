//! Procedural recipe evaluation and mesh persistence in the Nayan Rust engine.

use crate::assets::{
    cache,
    model::{self, LoadOptions, Model},
    prepared::{pack_geometry, unpack_geometry},
};
use crate::fingerprint::fingerprint;
use glamx::Vec3;
use sculta_core::{Scene, Unit};
use sculta_lang::{Dialect, eval_script_with_unit};
use serde::Deserialize;
use std::collections::HashMap;
use std::sync::{Arc, LazyLock, Mutex};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelRecipe {
    pub code: String,
    pub dialect: Option<String>,
    pub unit: Option<String>,
    pub part: Option<String>,
    #[serde(default)]
    pub scene: bool,
    pub center: Option<bool>,
    pub fit: Option<f32>,
}

#[derive(Default)]
struct RecipeCache {
    models: HashMap<String, crate::MeshId>,
    // Keep one evaluated assembly for cycling through its parts without retaining every scene.
    assembly: Option<(String, Arc<Scene>)>,
}

static RECIPES: LazyLock<Mutex<RecipeCache>> = LazyLock::new(|| Mutex::new(RecipeCache::default()));
const OPERATION_CACHE_BYTES: usize = 8 * 1024 * 1024;
// The resolved dependencies also affect recipe evaluation. Bump the prefix when the mesh record or
// the engine's import semantics change.
static CACHE_REVISION: LazyLock<String> = LazyLock::new(|| fingerprint(&[include_bytes!("../../core/Cargo.lock")]));

static OPERATION_CACHE: LazyLock<Scene> = LazyLock::new(|| {
    let mut scene = Scene::new();
    scene.enable_op_cache(OPERATION_CACHE_BYTES);
    scene
});

/// Evaluate the recipe with strict geometry checks and register its model in the game engine.
pub fn create_model(recipe: &ModelRecipe) -> Result<crate::MeshId, String> {
    if recipe.scene && recipe.part.is_some() {
        return Err("choose either a named part or the full scene".into());
    }
    let dialect = recipe.dialect.as_deref().map(Dialect::parse_name).transpose()?.unwrap_or(Dialect::Pipe);
    let unit = recipe.unit.as_deref().map(Unit::parse).transpose()?;
    let options = LoadOptions {
        center: recipe.center.unwrap_or(true),
        fit: recipe.fit.filter(|fit| fit.is_finite() && *fit > 0.0).unwrap_or(0.0),
    };
    let source_key = fingerprint(&[recipe.code.as_bytes(), &[dialect as u8], unit.map_or("", Unit::symbol).as_bytes()]);
    let model_key = fingerprint(&[
        source_key.as_bytes(),
        &[recipe.scene as u8, recipe.part.is_some() as u8, options.center as u8],
        recipe.part.as_deref().unwrap_or_default().as_bytes(),
        &options.fit.to_le_bytes(),
    ]);

    let cached_scene = {
        let cache = lock_recipes()?;
        if let Some(&id) = cache.models.get(&model_key) {
            return Ok(id);
        }
        cache
            .assembly
            .as_ref()
            .filter(|(key, _)| key == &source_key)
            .map(|(_, scene)| Arc::clone(scene))
    };
    let storage_key = format!("prepared-modeling-v1:{}:{model_key}", *CACHE_REVISION);
    let restored = cache::read(&storage_key).and_then(|bytes| unpack_model(&bytes));
    let (model, built) = match restored {
        Some(model) => (model, false),
        None => {
            let scene = match cached_scene {
                Some(scene) => scene,
                None => {
                    let scene = Arc::new(evaluate(&recipe.code, dialect, unit)?);
                    if scene.placed_nodes().nth(1).is_some() {
                        lock_recipes()?.assembly = Some((source_key, Arc::clone(&scene)));
                    }
                    scene
                }
            };
            let bytes = if recipe.scene {
                scene.export_scene_glb_bytes(true)
            } else {
                scene.export_part_glb_bytes(recipe.part.as_deref())
            }
            .map_err(|err| err.to_string())?;
            (model::parse(&bytes, options)?, true)
        }
    };

    // Concurrent callers share one registered handle. Disk I/O stays outside the recipe lock.
    let id = {
        let mut cache = lock_recipes()?;
        if let Some(&id) = cache.models.get(&model_key) {
            return Ok(id);
        }
        let id = model::register(model)?;
        if cache.models.len() < crate::MAX_MESHES {
            cache.models.insert(model_key, id);
        }
        id
    };
    if built
        && let Some(model) = model::get(id)
        && let Some(bytes) = pack_model(&model)
    {
        // Storage is best-effort. A missing or corrupt record can always be rebuilt from its recipe.
        let _ = cache::write(&storage_key, &bytes);
    }
    Ok(id)
}

fn lock_recipes() -> Result<std::sync::MutexGuard<'static, RecipeCache>, String> {
    RECIPES.lock().map_err(|_| "modeling cache unavailable".into())
}

fn pack_model(model: &Model) -> Option<Vec<u8>> {
    // Textured or animated models need their own resource and skeleton serialization.
    if model.texture.is_some() || model.skeleton.is_some() || !model.skin.is_empty() {
        return None;
    }
    let mut bytes = pack_geometry(&model.vertices, &model.indices);
    for value in model.half_extents.to_array() {
        bytes.extend_from_slice(&value.to_le_bytes());
    }
    Some(bytes)
}

fn unpack_model(bytes: &[u8]) -> Option<Model> {
    let (geometry, bounds) = bytes.split_at_checked(bytes.len().checked_sub(12)?)?;
    let (bounds, _) = bounds.as_chunks::<4>();
    let [x, y, z] = bounds else { return None };
    let half_extents = Vec3::new(f32::from_le_bytes(*x), f32::from_le_bytes(*y), f32::from_le_bytes(*z));
    if !half_extents.is_finite() || half_extents.min_element() < 0.0 {
        return None;
    }
    let geometry = unpack_geometry(geometry)?;
    Some(Model {
        vertices: geometry.vertices,
        indices: geometry.indices,
        half_extents,
        texture: None,
        skin: Vec::new(),
        skeleton: None,
    })
}

fn evaluate(code: &str, dialect: Dialect, unit: Option<Unit>) -> Result<Scene, String> {
    let mut scene = OPERATION_CACHE.fresh_with_same_cache();
    scene.strict_manifold = true;
    scene.allow_fs_import = false;
    let observation = eval_script_with_unit(&mut scene, dialect, code, unit)?;
    if !observation.ok {
        return Err(observation.text);
    }
    Ok(scene)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn evaluates_a_cut_and_registers_the_named_part() {
        let recipe: ModelRecipe =
            serde_json::from_str(r#"{"code":"plate = box(4, 2, 0.4) | cut(cyl(0.5, 1))\nextra = sphere(0.1)","part":"plate","fit":2}"#).unwrap();
        let id = create_model(&recipe).unwrap();
        let model = model::get(id).unwrap();
        assert!((model.half_extents.max_element() - 1.0).abs() < 1e-5);
        assert!(model.indices.len() > 36);
        assert_eq!(create_model(&recipe).unwrap(), id);
    }

    #[test]
    fn reports_script_failures_and_accepts_a_later_recipe() {
        let mut recipe: ModelRecipe = serde_json::from_str(r#"{"code":"plate = unknown()"}"#).unwrap();
        assert!(create_model(&recipe).unwrap_err().contains("unknown"));
        recipe.code = "plate = box(1, 1, 1)\nother = box(1, 1, 1) | move(2, 0, 0)".into();
        recipe.scene = true;
        let model = model::get(create_model(&recipe).unwrap()).unwrap();
        assert!((model.half_extents.max_element() - 1.5).abs() < 1e-5);
    }

    #[test]
    fn reused_assemblies_keep_part_selection_and_load_options_independent() {
        let mut recipe: ModelRecipe =
            serde_json::from_str(r#"{"code":"base = box(2, 1, 1) | move(4, 0, 0)\ncover = box(1, 1, 1)","part":"base","center":false}"#).unwrap();
        let base = create_model(&recipe).unwrap();
        assert!(model::get(base).unwrap().vertices[0] > 0.0);

        recipe.part = Some("cover".into());
        let cover = create_model(&recipe).unwrap();
        assert_ne!(base, cover);
        assert_eq!(model::get(cover).unwrap().half_extents.max_element(), 0.5);
        recipe.fit = Some(3.0);
        assert_eq!(model::get(create_model(&recipe).unwrap()).unwrap().half_extents.max_element(), 1.5);
        recipe.fit = None;
        recipe.unit = Some("cm".into());
        assert!(model::get(create_model(&recipe).unwrap()).unwrap().half_extents.max_element() < 0.006);

        recipe.unit = None;
        recipe.part = Some("missing".into());
        assert!(create_model(&recipe).is_err());
        recipe.part = Some("base".into());
        assert_eq!(create_model(&recipe).unwrap(), base);

        recipe.code = recipe.code.replace("box(2, 1, 1)", "box(4, 1, 1)");
        let edited = create_model(&recipe).unwrap();
        assert_ne!(edited, base);
        assert_eq!(model::get(edited).unwrap().half_extents.max_element(), 2.0);
    }
}
