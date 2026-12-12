use super::*;
use crate::components::surface::Frame;
use egui::epaint::Primitive;
use serde_json::json;

fn tree(kind: &str, accent: &str) -> Value {
    json!([{"id":"theme","kind":"NTheme","props":{"theme":"dark","colors":{"accent":accent}},"children":[{
        "id":"orders","kind":"NChart","props":{
            "type":kind,"accessibilityLabel":"Orders by month","xLabel":"Month","yLabel":"Orders",
            "series":[{"name":"Online","points":[[1,2],[2,4],[3,3]]},{"name":"Store","color":"#3456ab","points":[[1,1],[2,-1],[3,2]]}]
        }
    }]}])
}

#[test]
fn charts_draw_themed_meshes_and_publish_a_label_in_both_layouts() {
    for css in [false, true] {
        let mut doc = ComponentDocument::default();
        if css {
            doc.command(&json!({"action":"stylesheet","stylesheet":{"rules":[]}})).unwrap();
        }
        for kind in ["line", "bar", "horizontalBar", "stackedBar", "area", "scatter", "spline", "step"] {
            for accent in ["#c04080", "#12b1e3"] {
                doc.set_tree(&tree(kind, accent)).unwrap();
                let mut frame = Frame::prepare(&mut doc, 390., 400., 1., false);
                frame.textures.clear();
                let has_color = |color| {
                    frame.jobs.iter().any(|job| match &job.primitive {
                        Primitive::Mesh(mesh) => mesh.vertices.iter().any(|vertex| vertex.color == color),
                        _ => false,
                    })
                };
                assert!(has_color(theme::parse_color(accent).unwrap()), "missing theme color in {kind}, css={css}");
                assert!(
                    has_color(Color32::from_rgb(0x34, 0x56, 0xab)),
                    "missing explicit color in {kind}, css={css}"
                );
                let snapshot = doc.snapshot();
                let node = snapshot["nodes"].as_array().unwrap().iter().find(|node| node["id"] == "orders").unwrap();
                assert_eq!(node["kind"], "NChart");
                assert_eq!(node["label"], "Orders by month");
                assert_eq!(node["rect"][3], DEFAULT_HEIGHT);
            }
        }
    }
}

#[test]
fn bars_group_around_the_original_x_and_invalid_data_keeps_the_previous_chart() {
    let mut doc = ComponentDocument::default();
    let valid = tree("bar", "#c04080");
    doc.set_tree(&valid).unwrap();
    let Chart::Cartesian(chart) = &doc.charts["orders"] else {
        panic!("expected Cartesian chart")
    };
    let [first, second] = chart.series.as_slice() else {
        panic!("expected two series")
    };
    assert!(first.bars[0].argument < 1. && second.bars[0].argument > 1.);
    assert!(((first.bars[0].argument + second.bars[0].argument) / 2. - 1.).abs() < 1e-10);
    assert_eq!(second.bars[1].value, -1.);

    let mut invalid = valid;
    invalid[0]["children"][0]["props"]["series"][0]["points"] = json!([[1, null]]);
    assert!(doc.set_tree(&invalid).unwrap_err().starts_with("Invalid NChart"));
    let Chart::Cartesian(chart) = &doc.charts["orders"] else {
        panic!("expected Cartesian chart")
    };
    assert_eq!(chart.series[0].points.len(), 3);
    doc.set_tree(&json!([])).unwrap();
    assert!(doc.charts.is_empty());
}
