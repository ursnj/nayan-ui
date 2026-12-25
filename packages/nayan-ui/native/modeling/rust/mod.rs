//! Procedural models compiled from Sculta scripts inside the Nayan Rust engine.

use crate::assets::model::{self, LoadOptions};
use sculta_core::{Scene, Unit};
use sculta_lang::{Dialect, eval_script_with_unit};
use serde::Deserialize;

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

/// Evaluate the recipe with strict geometry checks and register its model in the game engine.
pub fn create_model(recipe: &ModelRecipe) -> Result<crate::MeshId, String> {
    if recipe.scene && recipe.part.is_some() {
        return Err("choose either a named part or the full scene".into());
    }
    let dialect = recipe.dialect.as_deref().map(Dialect::parse_name).transpose()?.unwrap_or(Dialect::Pipe);
    let unit = recipe.unit.as_deref().map(Unit::parse).transpose()?;
    let mut scene = Scene::new();
    scene.strict_manifold = true;
    scene.allow_fs_import = false;
    let observation = eval_script_with_unit(&mut scene, dialect, &recipe.code, unit)?;
    if !observation.ok {
        return Err(observation.text);
    }
    let glb = if recipe.scene {
        scene.export_scene_glb_bytes(true)
    } else {
        scene.export_part_glb_bytes(recipe.part.as_deref())
    }
    .map_err(|err| err.to_string())?;
    let fit = recipe.fit.filter(|fit| fit.is_finite()).unwrap_or(0.0);
    let options = LoadOptions {
        center: recipe.center.unwrap_or(true),
        fit,
    };
    model::parse(&glb, options).and_then(model::register)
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
}
