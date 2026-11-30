//! Shared document handles and surface input for the UI and drawing features.
use serde_json::Value;

#[cfg(any(feature = "components", feature = "drawing"))]
use std::{
    collections::HashMap,
    sync::{Arc, LazyLock, Mutex},
};

#[cfg(any(feature = "components", feature = "drawing"))]
enum Document {
    #[cfg(feature = "drawing")]
    Drawing(Box<crate::drawing::Document>),
    #[cfg(feature = "components")]
    Components(Box<crate::components::surface::Surface>),
}

#[cfg(any(feature = "components", feature = "drawing"))]
struct Registry {
    next: i32,
    documents: HashMap<i32, Arc<Mutex<Document>>>,
    #[cfg(all(feature = "games", feature = "drawing"))]
    drawings: std::collections::HashSet<i32>,
}

#[cfg(any(feature = "components", feature = "drawing"))]
static DOCUMENTS: LazyLock<Mutex<Registry>> = LazyLock::new(|| {
    Mutex::new(Registry {
        next: 500_000,
        documents: HashMap::new(),
        #[cfg(all(feature = "games", feature = "drawing"))]
        drawings: Default::default(),
    })
});

#[cfg(any(feature = "components", feature = "drawing"))]
fn insert(document: Document) -> Result<i32, String> {
    let mut registry = DOCUMENTS.lock().map_err(|_| "Surface registry unavailable")?;
    let id = registry.next;
    registry.next = id.checked_add(1).ok_or("Surface identifiers exhausted")?;
    #[cfg(all(feature = "games", feature = "drawing"))]
    if matches!(&document, Document::Drawing(_)) {
        registry.drawings.insert(id);
    }
    registry.documents.insert(id, Arc::new(Mutex::new(document)));
    Ok(id)
}

#[cfg(feature = "drawing")]
pub(crate) fn create_art(document: crate::drawing::Document) -> Result<i32, String> {
    insert(Document::Drawing(Box::new(document)))
}

#[cfg(feature = "components")]
pub(crate) fn create_component() -> Result<i32, String> {
    insert(Document::Components(Box::default()))
}

#[cfg(feature = "drawing")]
pub(crate) fn with_art<T>(id: i32, f: impl FnOnce(&mut crate::drawing::Document) -> T) -> Option<T> {
    with(id, |doc| match doc {
        Document::Drawing(art) => Some(f(art)),
        #[cfg(feature = "components")]
        Document::Components(_) => None,
    })
    .flatten()
}

pub(crate) fn destroy(id: i32) {
    #[cfg(any(feature = "components", feature = "drawing"))]
    {
        // Destructors can release textures and other shared resources.
        let removed = DOCUMENTS.lock().ok().and_then(|mut registry| {
            #[cfg(all(feature = "games", feature = "drawing"))]
            registry.drawings.remove(&id);
            registry.documents.remove(&id)
        });
        drop(removed);
    }
    let _ = id;
}

#[cfg(any(feature = "components", feature = "drawing"))]
fn lookup(id: i32) -> Option<Arc<Mutex<Document>>> {
    DOCUMENTS.lock().ok()?.documents.get(&id).cloned()
}

#[cfg(any(feature = "components", feature = "drawing"))]
fn with<T>(id: i32, f: impl FnOnce(&mut Document) -> T) -> Option<T> {
    let document = lookup(id)?;
    let mut document = document.lock().ok()?;
    Some(f(&mut document))
}

/// Refresh drawing textures before the game renderer takes its own lock.
#[cfg(all(feature = "games", feature = "drawing"))]
pub(crate) fn sync_textures() {
    let documents: Vec<_> = match DOCUMENTS.lock() {
        Ok(registry) => registry.drawings.iter().filter_map(|id| registry.documents.get(id)).cloned().collect(),
        Err(_) => return,
    };
    for document in documents {
        // Keep the previous GPU texture for this frame if the drawing is busy.
        if let Ok(mut entry) = document.try_lock() {
            match &mut *entry {
                Document::Drawing(art) => art.sync_texture(),
                #[cfg(feature = "components")]
                Document::Components(_) => {}
            }
        }
    }
}

#[cfg(any(feature = "components", feature = "drawing"))]
pub fn number(v: &Value, key: &str, default: f32) -> f32 {
    v.get(key)
        .and_then(|v| v.as_f64().or_else(|| v.as_str()?.parse().ok()))
        .filter(|n| n.is_finite())
        .map_or(default, |n| n as f32)
}

pub(crate) fn command(id: i32, value: Value) -> Result<Value, String> {
    #[cfg(feature = "components")]
    match value["op"].as_str() {
        Some("componentStyle") => return crate::components::platform_style::resolve(&value),
        Some("componentToast") => return crate::components::toast::command(&value),
        Some("componentCropImage") => return crate::components::capture::crop(&value),
        Some("componentImage") => {
            // Decoding can complete after disposal. Always take and release the temporary image.
            let image = value["texture"]
                .as_u64()
                .and_then(|id| u32::try_from(id).ok())
                .and_then(crate::assets::texture::take);
            return Ok(with(id, |doc| match doc {
                Document::Components(ui) => ui.image_result(&value, image),
                #[cfg(feature = "drawing")]
                Document::Drawing(_) => Value::Null,
            })
            .unwrap_or(Value::Null));
        }
        _ => {}
    }
    #[cfg(any(feature = "components", feature = "drawing"))]
    {
        return with(id, |document| {
            // Older React Native bundles initialize UI by creating a drawing-backed handle first.
            #[cfg(all(feature = "components", feature = "drawing"))]
            if matches!(document, Document::Drawing(_)) && value["op"] == "components" && value["action"] == "tree" {
                *document = Document::Components(Box::default());
                #[cfg(feature = "games")]
                if let Ok(mut registry) = DOCUMENTS.lock() {
                    registry.drawings.remove(&id);
                }
            }
            match document {
                #[cfg(feature = "drawing")]
                Document::Drawing(art) => art.surface_command(id, value),
                #[cfg(feature = "components")]
                Document::Components(ui) => ui.command(id, &value),
            }
        })
        .ok_or_else(|| "Surface document has been disposed".to_owned())?;
    }
    #[cfg(not(any(feature = "components", feature = "drawing")))]
    {
        let _ = (id, value);
        Err("Engine surface support was disabled in this build".into())
    }
}

macro_rules! route {
    ($name:ident($($arg:ident: $ty:ty),*) -> $ret:ty = $fallback:expr, $art:expr, $ui:expr) => {
        pub(crate) fn $name(id: i32, $($arg: $ty),*) -> $ret {
            #[cfg(any(feature = "components", feature = "drawing"))]
            {
                let _ = ($(&$arg),*);
                return with(id, |document| match document {
                    #[cfg(feature = "drawing")]
                    Document::Drawing(art) => ($art)(art),
                    #[cfg(feature = "components")]
                    Document::Components(ui) => ($ui)(ui),
                }).unwrap_or($fallback);
            }
            #[cfg(not(any(feature = "components", feature = "drawing")))]
            { let _ = (id, $($arg),*); $fallback }
        }
    };
}

route!(touch(phase: i32, x: f32, y: f32, pressure: f32) -> () = (), |art: &mut crate::drawing::Document| art.touch(phase, x, y, pressure), |ui: &mut crate::components::surface::Surface| ui.touch(phase, x, y));
route!(transform(dx: f32, dy: f32, scale: f32) -> () = (), |art: &mut crate::drawing::Document| art.transform(dx, dy, scale), |ui: &mut crate::components::surface::Surface| ui.scroll(dx, dy));
route!(invalidate() -> () = (), crate::drawing::Document::invalidate, crate::components::surface::Surface::invalidate);
route!(event() -> Option<(String, bool)> = None,
    |art: &mut crate::drawing::Document| art.take_event().map(|value| (value.to_string(), false)),
    crate::components::surface::Surface::take_frame_update);
pub(crate) fn present(id: i32, surface: i32, width: f32, height: f32, color: u32) -> Result<bool, String> {
    let _ = (id, surface, width, height, color);
    #[cfg(any(feature = "components", feature = "drawing"))]
    if let Some(document) = lookup(id) && let Ok(mut locked) = document.lock() {
        #[cfg(feature = "components")]
        if matches!(&*locked, Document::Components(_)) {
            // Layout and input take the document lock. GPU uploads and eglSwapBuffers can
            // wait on the driver, so release it before presenting the prepared frame.
            return super::draw_components(surface, width, height, move |new_target, ratio| {
                let ui = match &mut *locked {
                    Document::Components(ui) => ui,
                    #[cfg(feature = "drawing")]
                    Document::Drawing(_) => unreachable!(),
                };
                let frame = ui.frame(width, height, ratio, new_target);
                drop(locked);
                frame
            });
        }
        #[cfg(feature = "drawing")]
        if let Document::Drawing(art) = &mut *locked {
            return art.present_rgb(surface, width, height, [(color >> 16) as u8, (color >> 8) as u8, color as u8]);
        }
    }
    Ok(false)
}

#[cfg(all(test, feature = "components"))]
mod tests {
    use super::*;
    use std::{sync::mpsc, thread, time::Duration};

    #[test]
    fn a_busy_document_leaves_other_surfaces_and_the_registry_available() {
        let busy = create_component().unwrap();
        let other = create_component().unwrap();
        let (entered, waiting) = mpsc::channel();
        let (release, blocked) = mpsc::channel();
        let (finished, observed) = mpsc::channel();
        thread::scope(|scope| {
            scope.spawn(move || {
                with(busy, |_| {
                    entered.send(()).unwrap();
                    blocked.recv().unwrap();
                }).unwrap();
            });
            waiting.recv().unwrap();
            scope.spawn(move || {
                assert!(with(other, |_| {}).is_some());
                destroy(other);
                assert!(with(other, |_| {}).is_none());
                finished.send(()).unwrap();
            });
            let result = observed.recv_timeout(Duration::from_secs(2));
            release.send(()).unwrap();
            result.expect("another document must complete while the first is locked");
        });
        destroy(busy);
    }
}
