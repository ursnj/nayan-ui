//! Each result owns its mesh ID and diagnostic until the platform bridge releases it.

use std::ffi::{CString, c_char};
use crate::ffi::geometry::{self, EngineGeometry};

#[cfg(feature = "games")]
#[derive(serde::Deserialize)]
#[serde(untagged)]
enum GeometryRecipe {
    Outline {
        outline: Vec<Vec<[f32; 2]>>,
        depth: f32,
        even_odd: bool,
    },
    #[cfg(feature = "modeling")]
    Script(crate::modeling::ModelRecipe),
    #[cfg(not(feature = "modeling"))]
    Script { #[serde(rename = "code")] _code: String },
}

#[cfg(feature = "games")]
fn tessellate(recipe: GeometryRecipe) -> Result<crate::assets::geometry::Geometry, String> {
    match recipe {
        GeometryRecipe::Outline { mut outline, depth, even_odd } => {
            use i_overlay::core::fill_rule::FillRule;
            if !depth.is_finite() || depth < 0.0 || outline.iter().flatten().flatten().any(|v| !v.is_finite()) {
                return Err("expected finite outline coordinates and a non-negative depth".into());
            }
            outline.retain(|contour| contour.len() >= 3);
            let fill = if even_odd { FillRule::EvenOdd } else { FillRule::NonZero };
            let shape = crate::assets::font::extrude(&outline, depth, fill).ok_or("the path encloses no area")?;
            Ok(crate::assets::geometry::Geometry { vertices: shape.vertices, indices: shape.indices })
        }
        #[cfg(feature = "modeling")]
        GeometryRecipe::Script(recipe) => crate::modeling::tessellate(&recipe),
        #[cfg(not(feature = "modeling"))]
        GeometryRecipe::Script { .. } => Err("rebuild Nayan Engine with the modeling feature to tessellate scripts".into()),
    }
}

pub struct EngineModelingResult {
    mesh: i32,
    error: CString,
}

/// Identifies a browser build with the modeling kernel compiled in.
#[cfg(target_arch = "wasm32")]
#[unsafe(no_mangle)]
pub extern "C" fn engine_web_modeling_available() -> u32 {
    1
}

/// # Safety
/// `recipe` must be readable for `len` bytes for the duration of the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn engine_modeling_create(recipe: *const u8, len: usize) -> *mut EngineModelingResult {
    #[cfg(feature = "modeling")]
    let result = {
        if recipe.is_null() || len == 0 {
            Err("expected a modeling recipe".into())
        } else {
            let json = unsafe { std::slice::from_raw_parts(recipe, len) };
            serde_json::from_slice(json)
                .map_err(|err| err.to_string())
                .and_then(|recipe| crate::modeling::create_model(&recipe))
                .map(i32::from)
        }
    };
    #[cfg(not(feature = "modeling"))]
    let result: Result<i32, String> = {
        let _ = (recipe, len);
        Err("rebuild Nayan Engine with the modeling feature".into())
    };

    let (mesh, error) = match result {
        Ok(mesh) => (mesh, CString::default()),
        Err(error) => (-1, CString::new(error.replace('\0', " ")).unwrap_or_default()),
    };
    Box::into_raw(Box::new(EngineModelingResult { mesh, error }))
}

/// # Safety
/// `recipe` must be readable for `len` bytes for the duration of the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn engine_modeling_geometry(recipe: *const u8, len: usize) -> *mut EngineGeometry {
    #[cfg(feature = "games")]
    {
        if recipe.is_null() || len == 0 {
            return geometry::result(Err("expected a modeling recipe".into()));
        }
        let json = unsafe { std::slice::from_raw_parts(recipe, len) };
        let parsed = serde_json::from_slice(json).map_err(|err| err.to_string());
        geometry::result(parsed.and_then(tessellate))
    }
    #[cfg(not(feature = "games"))]
    {
        let _ = (recipe, len);
        geometry::unavailable()
    }
}

/// # Safety
/// A non-null `result` must still be owned by the caller.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn engine_modeling_mesh(result: *const EngineModelingResult) -> i32 {
    unsafe { result.as_ref() }.map_or(-1, |result| result.mesh)
}

/// # Safety
/// A non-null `result` must still be owned by the caller. The string borrows that result.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn engine_modeling_error(result: *const EngineModelingResult) -> *const c_char {
    unsafe { result.as_ref() }.map_or(c"invalid modeling result".as_ptr(), |result| result.error.as_ptr())
}

/// # Safety
/// Pass a handle returned by `engine_modeling_create` at most once.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn engine_modeling_free(result: *mut EngineModelingResult) {
    if !result.is_null() {
        drop(unsafe { Box::from_raw(result) });
    }
}
