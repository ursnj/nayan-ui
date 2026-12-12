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

#[test]
fn additional_chart_types_accept_their_documented_series_and_render() {
    let examples = [
        ("lollipop", json!({"points":[[1,4],[2,-1],[3,6]]})),
        ("bubble", json!({"points":[[1,4,1],[2,2,4],[3,6,9]]})),
        ("band", json!({"points":[[1,2,4],[2,3,5],[3,1,6]]})),
        ("stackedArea", json!({"points":[[1,4],[2,2],[3,6]]})),
        ("rangeBar", json!({"points":[[1,2,4],[2,-3,5],[3,1,6]]})),
        ("percentStackedBar", json!({"points":[[1,4],[2,2],[3,6]]})),
        ("quiver", json!({"points":[[1,1,0,2],[3,3,1,-1]]})),
        ("ecdf", json!({"values":[1,1,3,5]})),
        ("dotPlot", json!({"values":[1,1,3,5]})),
        ("rug", json!({"values":[1,2,3,5]})),
        ("lorenz", json!({"values":[1,2,3,5]})),
        ("wireframe3d", json!({"x":[1,2,3],"y":[1,2],"z":[1,2,3,4,5,6]})),
    ];
    let mut doc = ComponentDocument::default();
    for (kind, mut series) in examples {
        series["name"] = json!("Samples");
        let mut document = tree(kind, "#c04080");
        document[0]["children"][0]["props"]["series"] = json!([series]);
        doc.set_tree(&document).unwrap_or_else(|error| panic!("{kind}: {error}"));
        let mut frame = Frame::prepare(&mut doc, 390., 400., 1., false);
        frame.textures.clear();
        assert!(!frame.jobs.is_empty(), "{kind} must render");
    }
}

#[test]
fn percent_stacked_bars_normalize_each_category_independently() {
    let mut document = tree("percentStackedBar", "#c04080");
    document[0]["children"][0]["props"]["series"][1]["points"][1][1] = json!(4);
    let mut doc = ComponentDocument::default();
    doc.set_tree(&document).unwrap();
    let Chart::Cartesian(chart) = &doc.charts["orders"] else {
        panic!("expected Cartesian chart");
    };
    let [first, second] = chart.series.as_slice() else {
        panic!("expected two series");
    };
    assert!((first.bars[0].value + second.bars[0].value - 100.).abs() < 1e-12);
    assert_eq!(second.bars[1].base_offset, Some(50.));
    assert_eq!(second.bars[1].value, 50.);
}
