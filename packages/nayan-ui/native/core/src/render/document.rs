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
        let disposed = || "Surface document has been disposed".to_owned();
        let document = lookup(id).ok_or_else(disposed)?;
        let mut locked = document.lock().map_err(|_| disposed())?;
        // Older React Native bundles initialize UI by creating a drawing-backed handle first.
        #[cfg(all(feature = "components", feature = "drawing"))]
        if matches!(&*locked, Document::Drawing(_)) && value["op"] == "components" && value["action"] == "tree" {
            *locked = Document::Components(Box::default());
            #[cfg(feature = "games")]
            if let Ok(mut registry) = DOCUMENTS.lock() {
                registry.drawings.remove(&id);
            }
        }
        return match &mut *locked {
            #[cfg(feature = "drawing")]
            Document::Drawing(art) => art.surface_command(id, value),
            #[cfg(feature = "components")]
            Document::Components(_) if value["op"] == "render" => {
                drop(locked);
                let surface = number(&value, "surface", id as f32) as i32;
                super::resize_art_target(surface, number(&value, "pixelWidth", 0.) as u32, number(&value, "pixelHeight", 0.) as u32);
                present_components(&document, surface, number(&value, "width", 1.), number(&value, "height", 1.)).map(Value::Bool)
            }
            #[cfg(feature = "components")]
            Document::Components(ui) => ui.command(&value),
        };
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

#[cfg(feature = "components")]
fn prepare_components(
    document: &Mutex<Document>,
    width: f32,
    height: f32,
    ratio: f32,
    new_target: bool,
) -> Option<crate::components::surface::Frame> {
    // The renderer owns the GPU lock here. Skip a busy document so input and tree
    // commits do not wait behind the driver, and never wait for a document under that lock.
    match &mut *document.try_lock().ok()? {
        Document::Components(ui) => Some(ui.frame(width, height, ratio, new_target)),
        #[cfg(feature = "drawing")]
        Document::Drawing(_) => None,
    }
}

#[cfg(feature = "components")]
fn present_components(document: &Arc<Mutex<Document>>, surface: i32, width: f32, height: f32) -> Result<bool, String> {
    let presented = super::draw_component_frame(surface, width, height, |new_target, ratio| {
        prepare_components(document, width, height, ratio, new_target)
    });
    #[cfg(any(target_os = "android", target_os = "ios"))]
    if matches!(presented, Ok(true)) {
        start_component_images(document);
    }
    presented
}

#[cfg(all(feature = "components", any(target_os = "android", target_os = "ios")))]
fn start_component_images(document: &Arc<Mutex<Document>>) {
    use crate::components::image_native::{WorkerSlot, load};

    while let Some(slot) = WorkerSlot::reserve() {
        let Some(job) = document.try_lock().ok().and_then(|mut entry| match &mut *entry {
            Document::Components(ui) => ui.next_native_image(),
            #[cfg(feature = "drawing")]
            Document::Drawing(_) => None,
        }) else {
            return;
        };
        let request = job.request;
        let owner = Arc::downgrade(document);
        let started = std::thread::Builder::new().name("Nayan UI image".into()).spawn(move || {
            let _slot = slot;
            let pending = owner.upgrade().is_some_and(|doc| {
                doc.lock().is_ok_and(|entry| match &*entry {
                    Document::Components(ui) => ui.native_image_is_pending(request),
                    #[cfg(feature = "drawing")]
                    Document::Drawing(_) => false,
                })
            });
            if pending {
                let result = load(&job);
                if let Some(doc) = owner.upgrade() {
                    finish_component_image(&doc, request, result);
                }
            }
        });
        if started.is_err() {
            finish_component_image(document, request, Err("Could not start image loading".into()));
            return;
        }
    }
}

#[cfg(all(feature = "components", any(target_os = "android", target_os = "ios")))]
fn finish_component_image(document: &Mutex<Document>, request: u64, result: Result<crate::assets::texture::Image, String>) {
    if let Ok(mut entry) = document.lock() {
        match &mut *entry {
            Document::Components(ui) => ui.native_image_complete(request, result),
            #[cfg(feature = "drawing")]
            Document::Drawing(_) => {}
        }
    }
}

pub(crate) fn present(id: i32, surface: i32, width: f32, height: f32, color: u32) -> Result<bool, String> {
    let _ = (id, surface, width, height, color);
    #[cfg(any(feature = "components", feature = "drawing"))]
    if let Some(document) = lookup(id)
        && let Ok(mut locked) = document.lock()
    {
        return match &mut *locked {
            #[cfg(feature = "components")]
            Document::Components(_) => {
                drop(locked);
                present_components(&document, surface, width, height)
            }
            #[cfg(feature = "drawing")]
            Document::Drawing(art) => art.present_rgb(surface, width, height, [(color >> 16) as u8, (color >> 8) as u8, color as u8]),
        };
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
                })
                .unwrap();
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

    #[test]
    fn component_frame_skips_a_busy_document_and_can_retry() {
        let id = create_component().unwrap();
        let document = lookup(id).unwrap();
        let data = document.lock().unwrap();
        thread::scope(|scope| {
            let (sent, observed) = mpsc::channel();
            let document = &document;
            scope.spawn(move || sent.send(prepare_components(document, 320., 480., 1., false).is_none()).unwrap());
            let skipped = observed.recv_timeout(Duration::from_secs(2));
            drop(data);
            assert!(skipped.unwrap(), "GPU frame prep must skip a locked document");
        });
        // There is no GPU in this test to consume the prepared texture updates.
        prepare_components(&document, 320., 480., 1., true).unwrap().textures.clear();
        destroy(id);
    }
}
