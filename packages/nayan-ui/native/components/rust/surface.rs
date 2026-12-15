//! UI document state attached directly to an engine surface.
use super::ComponentDocument;
use crate::{assets::texture::Image, render::document::number};
use serde_json::{Value, json};
use std::sync::Arc;

#[derive(Default)]
pub(crate) struct Surface {
    document: ComponentDocument,
    event_revision: u64,
    viewport_height: Option<f32>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wire_updates_preserve_the_snapshot_schema_and_mark_ordered_events() {
        let parse = |wire: &str| serde_json::from_str::<Value>(wire).unwrap();
        let mut surface = Surface::default();
        surface.document.content_size = [123.25, 98.3];
        surface.invalidate();
        let (state, has_events) = surface.take_frame_update().unwrap();
        assert!(!has_events);
        assert_eq!(parse(&state), parse(&json!({"components": surface.document.snapshot()}).to_string()));
        assert!(surface.take_frame_update().is_none());

        surface.document.change("list", json!({"endReached": true}));
        surface.document.click("button");
        let expected = surface.document.snapshot();
        let (state, has_events) = surface.take_frame_update().unwrap();
        assert!(has_events);
        assert_eq!(parse(&state), parse(&json!({"components": expected}).to_string()));
        assert!(surface.take_frame_update().is_none());

        surface.invalidate();
        assert!(!surface.take_frame_update().unwrap().1);
    }

    #[test]
    fn the_scroll_viewport_can_resize_without_changing_the_drawable() {
        let mut surface = Surface::default();
        surface
            .document
            .set_tree(&json!([
                {"id":"spacer","kind":"NView","props":{"height":360}},
                {"id":"field","kind":"NInput"}
            ]))
            .unwrap();
        let field_visible = |surface: &mut Surface| {
            surface.frame(360., 700., 2., false).textures.clear();
            surface.document.semantics.iter().any(|node| node.id == "field")
        };
        assert!(field_visible(&mut surface));
        surface.command(&json!({"op":"componentViewport","height":300})).unwrap();
        assert!(!field_visible(&mut surface));
        surface.command(&json!({"op":"componentViewport","height":0})).unwrap();
        assert!(field_visible(&mut surface));
    }

    #[test]
    fn blob_images_remain_available_to_the_javascript_loader() {
        let mut surface = Surface::default();
        surface
            .document
            .set_tree(&json!([
                {"id":"blob","kind":"NImage","props":{"width":48,"height":48,"source":{"uri":"blob:local-image"}}},
                {"id":"asset","kind":"NImage","props":{"width":48,"height":48,"source":{"uri":"local-asset"}}}
            ]))
            .unwrap();
        surface.frame(320., 400., 1., false).textures.clear();

        let native = surface.next_native_image().unwrap();
        assert_eq!(native.source["uri"], "local-asset");
        assert!(surface.next_native_image().is_none());
        let requests = surface.document.snapshot()["imageRequests"].clone();
        assert!(requests.as_array().unwrap().iter().any(|request| request["source"]["uri"] == "blob:local-image"));
    }

    #[test]
    fn a_new_list_window_can_load_and_paint_its_images_without_a_js_notification() {
        let mut surface = Surface::default();
        let mount = |surface: &mut Surface, index: usize| {
            surface
                .command(&json!({"op":"components","action":"tree","nodes":[{"id":"list","kind":"NList",
                    "props":{"itemCount":2,"itemSize":120,"height":100},"children":[
                        {"id":format!("row-{index}"),"kind":"NListItem","props":{"index":index},"children":[
                            {"id":format!("image-{index}"),"kind":"NImage","props":{
                                "width":48,"height":48,"source":{"uri":format!("list-image-{index}")},"cachePolicy":"none"
                            }}
                        ]}
                    ]}]}))
                .unwrap();
        };
        mount(&mut surface, 0);
        surface
            .document
            .frame(320., 400., 1.)
            .drop_without_applying_deltas();
        let first = surface.next_native_image().unwrap();
        assert_eq!(first.source["uri"], "list-image-0");
        assert!(
            surface.next_native_image().is_none(),
            "the same request must only be claimed once"
        );

        surface
            .command(&json!({"op":"components","action":"listScroll","id":"list","offset":120}))
            .unwrap();
        mount(&mut surface, 1);
        surface
            .document
            .frame(320., 400., 1.)
            .drop_without_applying_deltas();
        assert!(!surface.native_image_is_pending(first.request));
        let current = surface.next_native_image().unwrap();
        assert_eq!(current.source["uri"], "list-image-1");
        assert_eq!(current.policy, "none");
        assert_eq!(current.decode, [64, 64, 0]);
        surface.native_image_complete(first.request, Err("stale error".into()));
        surface.native_image_complete(
            current.request,
            Ok(Image {
                source_size: None,
                width: 2,
                height: 2,
                rgba: vec![255; 16],
            }),
        );
        assert!(!surface.native_image_is_pending(current.request));

        let output = surface.document.frame(320., 400., 1.);
        assert!(
            output
                .textures_delta
                .set
                .iter()
                .any(|(id, _)| *id != egui::TextureId::default())
        );
        output.drop_without_applying_deltas();
        let state = surface.document.take_snapshot();
        let events = state["events"].as_array().unwrap();
        assert!(
            events
                .iter()
                .any(|event| event["id"] == "image-1" && event["type"] == "load")
        );
        assert!(!events.iter().any(|event| event["type"] == "error"));
    }
}

pub(crate) struct Frame {
    pub background: egui::Color32,
    pub pixels_per_point: f32,
    pub jobs: Vec<egui::ClippedPrimitive>,
    pub textures: egui::TexturesDelta,
    pub overlays: Vec<[f32; 4]>,
}

impl Frame {
    pub(crate) fn prepare(document: &mut ComponentDocument, width: f32, height: f32, ratio: f32, new_target: bool) -> Self {
        if new_target {
            document.reupload_textures();
        }
        let output = document.present_frame(width, height, ratio);
        Self {
            background: document.background,
            pixels_per_point: output.pixels_per_point,
            jobs: document.context.tessellate(output.shapes, output.pixels_per_point),
            textures: output.textures_delta,
            #[cfg(not(target_arch = "wasm32"))]
            overlays: document.overlay_clips().into_values().collect(),
            #[cfg(target_arch = "wasm32")]
            overlays: Vec::new(),
        }
    }
}

#[derive(serde::Serialize)]
struct FrameUpdate<'a> {
    components: super::Snapshot<'a>,
}

impl Surface {
    pub(crate) fn command(&mut self, value: &Value) -> Result<Value, String> {
        match value["op"].as_str() {
            Some("components") => self.document.command(value),
            Some("componentViewport") => {
                let height = number(value, "height", 0.);
                self.viewport_height = (height.is_finite() && height > 0.).then_some(height);
                Ok(Value::Null)
            }
            Some("touch") => {
                self.touch(number(value, "phase", 1.) as i32, number(value, "x", 0.), number(value, "y", 0.));
                Ok(Value::Null)
            }
            Some("event") => Ok(self.take_event().unwrap_or(Value::Null)),
            Some("invalidateView") => {
                self.invalidate();
                Ok(Value::Null)
            }
            _ => Err("Unknown UI surface command".into()),
        }
    }

    pub(crate) fn touch(&mut self, phase: i32, x: f32, y: f32) {
        self.document.touch(phase, x, y);
    }

    pub(crate) fn scroll(&mut self, x: f32, y: f32) {
        self.document.scroll(x, y);
    }

    pub(crate) fn invalidate(&mut self) {
        self.event_revision = u64::MAX;
    }

    pub(crate) fn take_event(&mut self) -> Option<Value> {
        let revision = self.document.revision();
        if revision == self.event_revision {
            return None;
        }
        self.event_revision = revision;
        Some(json!({"components": self.document.take_snapshot()}))
    }

    pub(crate) fn take_frame_update(&mut self) -> Option<(String, bool)> {
        let revision = self.document.revision();
        if revision == self.event_revision {
            return None;
        }
        let components = self.document.snapshot_data();
        let has_events = !components.events.is_empty();
        let wire = serde_json::to_string(&FrameUpdate { components }).ok()?;
        self.document.events.clear();
        self.event_revision = revision;
        Some((wire, has_events))
    }

    pub(crate) fn image_result(&mut self, value: &Value, image: Option<Arc<Image>>) -> Value {
        self.document
            .image_result(value["request"].as_u64().unwrap_or(0), image, value["error"].as_str())
    }

    #[cfg(any(target_os = "android", target_os = "ios", test))]
    pub(crate) fn next_native_image(&mut self) -> Option<super::NativeImageRequest> {
        self.document.images.next_native_request()
    }

    #[cfg(any(target_os = "android", target_os = "ios", test))]
    pub(crate) fn native_image_is_pending(&self, request: u64) -> bool {
        self.document.images.native_request_is_pending(request)
    }

    #[cfg(any(target_os = "android", target_os = "ios", test))]
    pub(crate) fn native_image_complete(&mut self, request: u64, result: Result<Image, String>) {
        let (image, error) = match result {
            Ok(image) => (Some(Arc::new(image)), None),
            Err(error) => (None, Some(error)),
        };
        self.document
            .images
            .complete(request, image, error.as_deref());
        self.document.drain_image_events();
    }

    pub(crate) fn frame(&mut self, width: f32, height: f32, ratio: f32, new_target: bool) -> Frame {
        let viewport = height.min(self.viewport_height.unwrap_or(height));
        Frame::prepare(&mut self.document, width, viewport, ratio, new_target)
    }
}
