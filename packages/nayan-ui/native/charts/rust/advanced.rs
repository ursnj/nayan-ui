//! Statistical, radial, financial and 3D charts drawn into egui's regular paint pass.
use super::{series_color, style, theme};
use crisol_plot::{
    Icons, Theme,
    plot::{self, LegendPosition, Plot, Plot3D, Plot3DConfig, Plot3DState, PlotColors, PlotConfig, PlotState, Series, Series3D, Surface3DConfig},
};
use egui::{Color32, Ui, Vec2};
use serde::Deserialize;
use serde_json::Value;

struct Trace<S> {
    series: S,
    color: Option<String>,
    index: usize,
}

enum Data {
    Planar(Vec<Trace<PlanarSeries>>, PlotState),
    Spatial(Vec<Trace<Series3D<'static>>>, Plot3DState),
}

// Keep plot samples in the document and build Crisol's borrowed series on the render
// thread. Its series type can also hold a thread-local cache for streamed data.
enum Shape {
    Line(Vec<[f64; 2]>),
    Spline(Vec<[f64; 2]>),
    Step(Vec<[f64; 2]>),
    Waterfall(Vec<[f64; 2]>),
    ErrorBar(Vec<[f64; 2]>, Vec<f64>),
    Bars(Vec<[f64; 2]>, f64),
    Heatmap(Vec<[f64; 3]>),
    DensityHeatmap(Vec<[f64; 2]>, usize),
    Candle(Vec<[f64; 5]>),
    Pie(f64),
    Radar(Vec<f64>),
    Gauge(f64, f64, f64),
}

struct PlanarSeries {
    name: String,
    shape: Shape,
    label: bool,
}

impl PlanarSeries {
    fn series(&self) -> Series<'_> {
        let name = &self.name;
        let series = match &self.shape {
            Shape::Line(points) => Series::line(name, points.as_slice()),
            Shape::Spline(points) => Series::spline(name, points.as_slice()),
            Shape::Step(points) => Series::step(name, points.as_slice()),
            Shape::Waterfall(points) => Series::waterfall(name, points.as_slice()),
            Shape::ErrorBar(points, errors) => Series::scatter(name, points.as_slice()).y_errors(errors.as_slice()),
            Shape::Bars(points, width) => Series::bars(name, points.as_slice()).bar_width(*width),
            Shape::Heatmap(points) => Series::heatmap(name, points.as_slice()),
            Shape::DensityHeatmap(points, bins) => plot::hexbin(name, points, *bins),
            Shape::Candle(points) => Series::candles(name, points.as_slice()),
            Shape::Pie(value) => Series::pie(name, *value),
            Shape::Radar(values) => Series::radar(name, values),
            Shape::Gauge(value, min, max) => Series::gauge(name, *value, *min..=*max),
        };
        if self.label { series } else { series.hide_from_legend() }
    }
}

#[derive(Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Options {
    x_label: String,
    y_label: String,
    z_label: String,
    show_grid: Option<bool>,
    show_legend: Option<bool>,
    labels: Vec<String>,
}

pub(in crate::components) struct Chart {
    data: Data,
    options: Options,
    donut: bool,
    wireframe: bool,
    icons: Icons,
}

fn read<'de, T: Deserialize<'de>>(value: &'de Value, key: &str) -> Result<T, String> {
    T::deserialize(&value[key]).map_err(|error| format!("Invalid NChart {key}: {error}"))
}

fn number_count(value: &Value) -> usize {
    match value {
        Value::Array(values) => values.iter().map(number_count).sum(),
        Value::Object(values) => values.values().map(number_count).sum(),
        Value::Number(_) => 1,
        _ => 0,
    }
}

impl Chart {
    pub(super) fn reuse_view(&mut self, previous: &mut Self) {
        match (&mut self.data, &mut previous.data) {
            (Data::Planar(_, state), Data::Planar(_, previous)) => std::mem::swap(state, previous),
            (Data::Spatial(_, state), Data::Spatial(_, previous)) => std::mem::swap(state, previous),
            _ => {}
        }
    }

    pub(super) fn parse(kind: &str, props: &Value) -> Result<Self, String> {
        let series = props["series"].as_array().ok_or("NChart needs a series array")?;
        if series.len() > 32 || number_count(&props["series"]) + number_count(&props["grid"]) > 150_000 {
            return Err("NChart has too many series or values".into());
        }
        let options = Options::deserialize(props).map_err(|error| format!("Invalid NChart: {error}"))?;
        let data = if matches!(kind, "line3d" | "scatter3d" | "bar3d" | "surface3d" | "wireframe3d") {
            Data::Spatial(spatial(kind, series)?, Plot3DState::default())
        } else {
            Data::Planar(planar(kind, props, &options, series)?, PlotState::default())
        };
        Ok(Self {
            data,
            options,
            donut: kind == "donut",
            wireframe: kind == "wireframe3d",
            icons: Icons::new(),
        })
    }

    pub(super) fn paint(&mut self, ui: &mut Ui, id: &str, size: Vec2, palette: &theme::Palette, style: &style::Style, scale: f32) {
        apply_palette(ui, palette);
        let options = &self.options;
        let axes = (&options.x_label, &options.y_label);
        let grid = options.show_grid.unwrap_or(true);
        let legend = |count| {
            if options.show_legend.unwrap_or(count > 1) {
                LegendPosition::TopLeft
            } else {
                LegendPosition::Hidden
            }
        };
        let size_of = (style.text_size.unwrap_or(12.) * if scale > 0. { scale } else { 1. }).clamp(7., 24.);
        let colors = PlotColors {
            canvas: Some(Color32::TRANSPARENT),
            background: Some(Color32::TRANSPARENT),
            frame: Some(palette.get("border")),
            grid: Some(palette.get("border")),
            text: style.foreground.or_else(|| Some(palette.get("foreground"))),
            tick_text: Some(palette.get("muted")),
            selection: Some(palette.get("accent")),
        };
        match &mut self.data {
            Data::Planar(traces, state) => {
                let mut config = PlotConfig {
                    tick_size: size_of,
                    label_size: size_of,
                    legend_size: size_of,
                    colors,
                    ..Default::default()
                };
                if self.donut {
                    config.pie.inner_radius = 0.55;
                }
                config.radar.labels.clone_from(&options.labels);
                let mut plot = Plot::new(id)
                    .config(config)
                    .width(size.x)
                    .height(size.y)
                    .x_label(axes.0)
                    .y_label(axes.1)
                    .toolbar(false)
                    .grid(grid)
                    .legend(legend(traces.iter().map(|trace| trace.index).max().map_or(0, |index| index + 1)));
                for trace in traces {
                    plot = plot.series(trace.series.series().color(series_color(trace.color.as_deref(), palette, trace.index)));
                }
                plot.show(ui, &mut self.icons, state);
            }
            Data::Spatial(traces, state) => {
                let mut plot = Plot3D::new(id)
                    .config(Plot3DConfig {
                        tick_size: size_of,
                        label_size: size_of,
                        legend_size: size_of,
                        colors,
                        ..Default::default()
                    })
                    .width(size.x)
                    .height(size.y)
                    .x_label(axes.0)
                    .y_label(axes.1)
                    .z_label(&options.z_label)
                    .toolbar(false)
                    .grid(grid)
                    .legend(legend(traces.len()));
                if self.wireframe {
                    plot = plot.surface(Surface3DConfig {
                        wireframe: true,
                        opacity: 0.,
                        color_scale: false,
                    });
                }
                for trace in traces {
                    plot = plot.series(trace.series.clone().color(series_color(trace.color.as_deref(), palette, trace.index)));
                }
                plot.show(ui, &mut self.icons, state);
            }
        }
    }
}

fn planar(kind: &str, props: &Value, options: &Options, series: &[Value]) -> Result<Vec<Trace<PlanarSeries>>, String> {
    let bins = props["bins"].as_u64().unwrap_or(12).clamp(2, 96) as usize;
    let contour = if kind == "contour" {
        let grid: Vec<Vec<f64>> = read(props, "grid")?;
        let columns = grid.first().map_or(0, Vec::len);
        if grid.len() < 2 || columns < 2 || grid.iter().any(|row| row.len() != columns) || grid.len() * columns * series.len() > 50_000 {
            return Err("NChart contour requires a rectangular grid and at most 50,000 cells across its levels".into());
        }
        Some(grid)
    } else {
        None
    };
    let mut traces = Vec::new();
    for (index, data) in series.iter().enumerate() {
        let name: String = read(data, "name")?;
        let points = || read::<Vec<[f64; 2]>>(data, "points");
        let values = || read::<Vec<f64>>(data, "values");
        let compiled = |series: Series<'static>| (series.name().to_owned(), Shape::Line(series.data().to_vec()));
        let prepared = match kind {
            "spline" => vec![(name, Shape::Spline(points()?))],
            "step" => vec![(name, Shape::Step(points()?))],
            "waterfall" => vec![(name, Shape::Waterfall(points()?))],
            "errorBar" => {
                let points = points()?;
                let errors: Vec<f64> = read(data, "errors")?;
                if points.len() != errors.len() || errors.iter().any(|error| *error < 0.) {
                    return Err("NChart errorBar needs one non-negative error per point".into());
                }
                vec![(name, Shape::ErrorBar(points, errors))]
            }
            "histogram" | "densityHistogram" => {
                let values = values()?;
                let is_density = kind == "densityHistogram";
                let output = if is_density {
                    plot::histogram_density(name, &values, bins)
                } else {
                    vec![plot::histogram(name, &values, bins)]
                };
                output
                    .into_iter()
                    .enumerate()
                    .map(|(index, series)| {
                        let data = series.data().to_vec();
                        let shape = if index == 0 {
                            let width = data.get(1).map_or(1., |point| (point[0] - data[0][0]) * 0.9).max(1e-12);
                            Shape::Bars(data, width)
                        } else {
                            Shape::Spline(data)
                        };
                        (series.name().to_owned(), shape)
                    })
                    .collect()
            }
            "boxPlot" => plot::box_plot(name, &values()?).into_iter().map(compiled).collect(),
            "violin" => plot::violin(name, &values()?, 64).into_iter().map(compiled).collect(),
            "densityHeatmap" => vec![(name, Shape::DensityHeatmap(points()?, bins))],
            "heatmap" => vec![(name, Shape::Heatmap(read(data, "points")?))],
            "candlestick" => {
                let points: Vec<[f64; 5]> = read(data, "points")?;
                if points
                    .iter()
                    .any(|[_, open, high, low, close]| *low > open.min(*close) || *high < open.max(*close))
                {
                    return Err("NChart candlesticks require low and high to enclose open and close".into());
                }
                vec![(name, Shape::Candle(points))]
            }
            "pie" | "donut" => {
                let value: f64 = read(data, "value")?;
                if value < 0. {
                    return Err("NChart pie and donut values must be non-negative".into());
                }
                vec![(name, Shape::Pie(value))]
            }
            "radar" => {
                let values = values()?;
                if options.labels.len() != values.len() || values.len() < 3 || values.iter().any(|value| *value < 0.) {
                    return Err("NChart radar requires a non-negative value per axis and at least three axes".into());
                }
                vec![(name, Shape::Radar(values))]
            }
            "gauge" => {
                let min: f64 = read(data, "min")?;
                let max: f64 = read(data, "max")?;
                if min >= max {
                    return Err("NChart gauge maximum must exceed its minimum".into());
                }
                vec![(name, Shape::Gauge(read(data, "value")?, min, max))]
            }
            "polar" | "smith" => {
                let (a, b): (Vec<_>, Vec<_>) = points()?.into_iter().map(|[a, b]| (a, b)).unzip();
                vec![compiled(if kind == "polar" {
                    plot::polar(name, &a, &b)
                } else {
                    plot::smith(name, &a, &b)
                })]
            }
            "contour" => {
                let origin = props
                    .get("origin")
                    .map(<[f64; 2]>::deserialize)
                    .transpose()
                    .map_err(|err| err.to_string())?
                    .unwrap_or([0.; 2]);
                let step = props
                    .get("step")
                    .map(<[f64; 2]>::deserialize)
                    .transpose()
                    .map_err(|err| err.to_string())?
                    .unwrap_or([1.; 2]);
                vec![compiled(plot::contour(
                    name,
                    contour.as_deref().unwrap_or_default(),
                    read(data, "level")?,
                    origin,
                    step,
                ))]
            }
            _ => return Err(format!("Unsupported NChart type: {kind}")),
        };
        let color = data["color"].as_str().map(str::to_owned);
        traces.extend(prepared.into_iter().enumerate().map(|(part, (name, shape))| Trace {
            series: PlanarSeries {
                name,
                shape,
                label: part == 0 || !matches!(kind, "boxPlot" | "violin"),
            },
            color: color.clone(),
            index,
        }));
    }
    Ok(traces)
}

fn spatial(kind: &str, series: &[Value]) -> Result<Vec<Trace<Series3D<'static>>>, String> {
    series
        .iter()
        .enumerate()
        .map(|(index, data)| {
            let name: String = read(data, "name")?;
            let points = || read::<Vec<[f64; 3]>>(data, "points");
            let series = match kind {
                "line3d" => Series3D::line(name, points()?),
                "scatter3d" => Series3D::scatter(name, points()?),
                "bar3d" => Series3D::bars(name, points()?),
                "surface3d" | "wireframe3d" => {
                    let x: Vec<f64> = read(data, "x")?;
                    let y: Vec<f64> = read(data, "y")?;
                    let z: Vec<f64> = read(data, "z")?;
                    if x.len() < 2 || y.len() < 2 || x.len() * y.len() != z.len() || !x.is_sorted_by(|a, b| a < b) || !y.is_sorted_by(|a, b| a < b) {
                        return Err(format!("NChart {kind} requires increasing coordinates and a height for each grid cell"));
                    }
                    Series3D::surface(name, x, y, z)
                }
                _ => return Err(format!("Unsupported NChart type: {kind}")),
            };
            Ok(Trace {
                series,
                color: data["color"].as_str().map(str::to_owned),
                index,
            })
        })
        .collect()
}

fn apply_palette(ui: &Ui, palette: &theme::Palette) {
    let mut tokens = if palette.dark { Theme::dark() } else { Theme::light() };
    tokens.background = palette.get("background");
    tokens.surface = palette.get("surface");
    tokens.surface_raised = palette.get("surface-secondary");
    tokens.sunken = palette.get("field-background");
    tokens.text = palette.get("foreground");
    tokens.text_muted = palette.get("muted");
    tokens.accent = palette.get("accent");
    tokens.accent_text = palette.get("accent-foreground");
    tokens.link = palette.get("link");
    tokens.border = palette.get("border");
    tokens.selection = palette.get("accent");
    tokens.success = palette.get("success");
    tokens.warning = palette.get("warning");
    tokens.danger = palette.get("danger");
    tokens.focus = palette.get("focus");
    let ctx = ui.ctx();
    if crisol_plot::theme::current(ctx) != tokens {
        // Crisol stores its palette in the context. The engine owns the context's UI styles.
        let light = ctx.style_of(egui::Theme::Light);
        let dark = ctx.style_of(egui::Theme::Dark);
        crisol_plot::theme::apply_tokens(ctx, &tokens);
        ctx.set_style_of(egui::Theme::Light, light);
        ctx.set_style_of(egui::Theme::Dark, dark);
    }
}

#[cfg(test)]
mod tests {
    use super::{Chart, Data};
    use crate::components::{ComponentDocument, chart};
    use crisol_plot::plot::Camera3D;
    use serde_json::json;

    fn chart_state(document: &mut ComponentDocument) -> &mut Chart {
        match document.charts.get_mut("chart") {
            Some(chart::Chart::Advanced(chart)) => chart,
            _ => panic!("expected an advanced chart"),
        }
    }

    #[test]
    fn retains_camera_on_theme_and_display_updates_but_refits_new_data() {
        let mut document = ComponentDocument::default();
        let mut tree = json!([{"id":"theme","kind":"NTheme","props":{"theme":"light"},"children":[
            {"id":"chart","kind":"NChart","props":{"type":"line3d","series":[{"name":"Path","points":[[0,0,0],[1,2,3]]}]}}
        ]}]);
        document.set_tree(&tree).unwrap();
        let camera = Camera3D::default().orbit(egui::vec2(45., 20.));
        let Data::Spatial(_, state) = &mut chart_state(&mut document).data else {
            panic!("expected a 3D plot")
        };
        state.set_camera(camera);

        tree[0]["props"]["theme"] = json!("dark");
        tree[0]["children"][0]["props"]["height"] = json!(320);
        document.set_tree(&tree).unwrap();
        let Data::Spatial(_, state) = &chart_state(&mut document).data else {
            panic!("expected a 3D plot")
        };
        assert_eq!(state.camera(), Some(camera));

        tree[0]["children"][0]["props"]["showGrid"] = json!(false);
        document.set_tree(&tree).unwrap();
        let Data::Spatial(_, state) = &chart_state(&mut document).data else {
            panic!("expected a 3D plot")
        };
        assert_eq!(state.camera(), Some(camera));

        tree[0]["children"][0]["props"]["series"][0]["points"][1] = json!([2, 4, 6]);
        document.set_tree(&tree).unwrap();
        let Data::Spatial(_, state) = &chart_state(&mut document).data else {
            panic!("expected a 3D plot")
        };
        assert_eq!(state.camera(), None);
    }
}
