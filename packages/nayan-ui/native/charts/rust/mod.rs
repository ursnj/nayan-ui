//! Charts on the component renderer's egui surface.
mod advanced;
mod extra;
use super::{ComponentDocument, Node, style, theme};
use egui::{Color32, Rect, Sense, Ui, UiBuilder};
use egui_plot::{AxisHints, Bar, BarChart, Legend, LegendGrouping, Line, Plot, PlotPoint, PlotPoints, Points};
use serde::{Deserialize, Deserializer};
use serde_json::Value;
use std::collections::HashMap;

#[cfg(test)]
mod tests;

pub(super) const DEFAULT_HEIGHT: f32 = 240.;
const DEFAULT_COLORS: &[&str] = &["accent", "success", "warning", "danger", "foreground", "muted"];

#[derive(Clone, Copy, Default, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
enum ChartType {
    #[default]
    Line,
    Area,
    Bar,
    HorizontalBar,
    StackedBar,
    PercentStackedBar,
    Scatter,
}

fn deserialize_points<'de, D: Deserializer<'de>>(input: D) -> Result<Vec<PlotPoint>, D::Error> {
    let points = Vec::<[f64; 2]>::deserialize(input)?;
    if points.iter().flatten().any(|value| !value.is_finite()) {
        return Err(serde::de::Error::custom("chart points must be finite"));
    }
    Ok(points.into_iter().map(|[x, y]| PlotPoint::new(x, y)).collect())
}

#[derive(Deserialize)]
struct Series {
    name: String,
    #[serde(deserialize_with = "deserialize_points")]
    points: Vec<PlotPoint>,
    color: Option<String>,
    #[serde(skip)]
    bars: Vec<Bar>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Cartesian {
    #[serde(rename = "type", default)]
    kind: ChartType,
    series: Vec<Series>,
    #[serde(flatten)]
    options: CartesianOptions,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CartesianOptions {
    #[serde(default)]
    x_label: String,
    #[serde(default)]
    y_label: String,
    show_grid: Option<bool>,
    show_legend: Option<bool>,
}

impl Cartesian {
    fn parse(props: &Value) -> Result<Self, String> {
        let mut chart = Self::deserialize(props).map_err(|err| format!("Invalid NChart: {err}"))?;
        if chart.series.len() > 32 || chart.series.iter().map(|series| series.points.len()).sum::<usize>() > 50_000 {
            return Err("NChart supports at most 32 series and 50,000 points".into());
        }
        if chart.kind == ChartType::PercentStackedBar {
            chart.normalize_bars()?;
        }
        if matches!(
            chart.kind,
            ChartType::Bar | ChartType::HorizontalBar | ChartType::StackedBar | ChartType::PercentStackedBar
        ) {
            chart.group_bars();
        }
        Ok(chart)
    }

    fn normalize_bars(&mut self) -> Result<(), String> {
        let mut totals: HashMap<u64, f64> = HashMap::new();
        for point in self.series.iter().flat_map(|series| &series.points) {
            let total = totals.entry(position_key(point.x)).or_default();
            *total += point.y;
            if point.y < 0. || !total.is_finite() {
                return Err("NChart percentStackedBar requires non-negative values and finite totals".into());
            }
        }
        for point in self.series.iter_mut().flat_map(|series| &mut series.points) {
            let total = totals[&position_key(point.x)];
            if total > 0. {
                point.y = point.y / total * 100.;
            }
        }
        Ok(())
    }

    fn group_bars(&mut self) {
        let mut positions: Vec<_> = self.series.iter().flat_map(|series| series.points.iter().map(|point| point.x)).collect();
        positions.sort_unstable_by(f64::total_cmp);
        let spacing = positions
            .windows(2)
            .map(|pair| pair[1] - pair[0])
            .filter(|gap| gap.is_finite() && *gap > 0.)
            .min_by(f64::total_cmp)
            .unwrap_or(1.);
        let stacked = matches!(self.kind, ChartType::StackedBar | ChartType::PercentStackedBar);
        let count = if stacked {
            1.
        } else {
            self.series.iter().filter(|series| !series.points.is_empty()).count() as f64
        };
        let slot = spacing * 0.8 / count.max(1.);
        let mut totals = HashMap::<u64, [f64; 2]>::new();
        for (index, series) in self.series.iter_mut().filter(|series| !series.points.is_empty()).enumerate() {
            let offset = if stacked { 0. } else { slot * (index as f64 - (count - 1.) / 2.) };
            series.bars = series
                .points
                .iter()
                .map(|point| {
                    let bar = Bar::new(point.x + offset, point.y).width(slot * 0.9);
                    if stacked {
                        let total = &mut totals.entry(position_key(point.x)).or_default()[usize::from(point.y < 0.)];
                        let base = *total;
                        *total += point.y;
                        bar.base_offset(base)
                    } else {
                        bar
                    }
                })
                .collect();
        }
    }

    fn paint(&self, ui: &mut Ui, id: &str, size: egui::Vec2, palette: &theme::Palette, style: &style::Style, font_scale: f32) {
        let mut plot = self.options.plot(id, size, palette, style, font_scale);
        if self.options.legend(self.series.len()) {
            plot = plot.legend(Legend::default().follow_insertion_order(true).grouping(LegendGrouping::ById));
        }
        if self.kind == ChartType::Area {
            plot = plot.include_y(0.);
        }
        if self.kind == ChartType::PercentStackedBar {
            plot = plot.include_y(100.);
        }
        plot.show(ui, |plot| {
            for (index, series) in self.series.iter().enumerate().filter(|(_, series)| !series.points.is_empty()) {
                let color = series_color(series.color.as_deref(), palette, index);
                let points = PlotPoints::Borrowed(&series.points);
                match (self.kind, series.points.len()) {
                    (ChartType::Bar | ChartType::HorizontalBar | ChartType::StackedBar | ChartType::PercentStackedBar, _) => {
                        let bars = BarChart::new(&series.name, series.bars.clone()).id(index).color(color);
                        plot.bar_chart(if self.kind == ChartType::HorizontalBar {
                            bars.horizontal()
                        } else {
                            bars
                        });
                    }
                    (ChartType::Scatter, _) | (_, 1) => {
                        plot.points(Points::new(&series.name, points).id(index).color(color).radius(3.));
                    }
                    (ChartType::Line | ChartType::Area, _) => {
                        let line = Line::new(&series.name, points).id(index).color(color).width(2.);
                        plot.line(if self.kind == ChartType::Area {
                            line.fill(0.).fill_alpha(0.2)
                        } else {
                            line
                        });
                    }
                }
            }
        });
    }
}

fn position_key(x: f64) -> u64 {
    if x == 0. { 0 } else { x.to_bits() }
}

impl CartesianOptions {
    fn legend(&self, count: usize) -> bool {
        self.show_legend.unwrap_or(count > 1)
    }

    fn plot<'a>(&self, id: &str, size: egui::Vec2, palette: &theme::Palette, style: &style::Style, font_scale: f32) -> Plot<'a> {
        let scale = if font_scale > 0. { font_scale } else { 1. };
        let tick_font = egui::FontId::new((style.text_size.unwrap_or(12.) * scale).clamp(1., 128.), style.font_family());
        let tick_color = palette.get("muted");
        Plot::new(id)
            .width(size.x)
            .height(size.y)
            .min_size(egui::Vec2::ZERO)
            .sense(Sense::hover())
            .allow_drag(false)
            .allow_scroll(false)
            .allow_zoom(false)
            .allow_boxed_zoom(false)
            .allow_axis_zoom_drag(false)
            .allow_double_click_reset(false)
            .show_background(false)
            .show_grid(self.show_grid.unwrap_or(true))
            .grid_color(palette.get("border"))
            .grid_fade(0.)
            .custom_x_axes(vec![
                AxisHints::new_x()
                    .label(self.x_label.as_str())
                    .tick_label_color(tick_color)
                    .tick_label_font(tick_font.clone()),
            ])
            .custom_y_axes(vec![
                AxisHints::new_y()
                    .label(self.y_label.as_str())
                    .tick_label_color(tick_color)
                    .tick_label_font(tick_font),
            ])
    }
}

fn series_color(color: Option<&str>, palette: &theme::Palette, index: usize) -> Color32 {
    color
        .and_then(|color| palette.color(color).or_else(|| theme::parse_color(color)))
        .unwrap_or_else(|| palette.get(DEFAULT_COLORS[index % DEFAULT_COLORS.len()]))
}

pub(super) enum Chart {
    Cartesian(Cartesian),
    Extra(Box<extra::Chart>),
    Advanced(Box<advanced::Chart>),
}

impl Chart {
    fn parse(props: &Value) -> Result<Self, String> {
        match props.get("type").and_then(Value::as_str) {
            None | Some("line" | "area" | "bar" | "horizontalBar" | "stackedBar" | "percentStackedBar" | "scatter") => {
                Cartesian::parse(props).map(Self::Cartesian)
            }
            Some(kind) if let Some(kind) = extra::Kind::from_name(kind) => extra::Chart::parse(kind, props).map(|chart| Self::Extra(Box::new(chart))),
            Some(kind) => advanced::Chart::parse(kind, props).map(|chart| Self::Advanced(Box::new(chart))),
        }
    }
}

pub(super) fn sync(nodes: &[Node], previous: &[Node], charts: &mut HashMap<String, Chart>) -> Result<(), String> {
    fn collect<'a>(nodes: &'a [Node], charts: &mut HashMap<&'a str, &'a Value>) {
        for node in nodes {
            if node.kind == "NChart" {
                charts.insert(&node.id, &node.props);
            }
            collect(&node.children, charts);
        }
    }

    const DATA: &[&str] = &["type", "series", "grid", "origin", "step", "bins", "labels"];
    const DISPLAY: &[&str] = &["xLabel", "yLabel", "zLabel", "showGrid", "showLegend"];
    let mut next = HashMap::new();
    let mut old = HashMap::new();
    collect(nodes, &mut next);
    collect(previous, &mut old);

    // Parse every changed chart before altering the active charts. Invalid updates
    // leave all of the last valid plots, including their interaction state, intact.
    let mut replacements = Vec::new();
    for (&id, &props) in &next {
        let same_data = old
            .get(id)
            .is_some_and(|previous| DATA.iter().all(|key| previous.get(key) == props.get(key)));
        if same_data && DISPLAY.iter().all(|key| old[id].get(key) == props.get(key)) {
            continue;
        }
        replacements.push((id.to_owned(), Chart::parse(props)?, same_data));
    }

    for (id, mut chart, same_data) in replacements {
        if same_data {
            if let (Chart::Advanced(updated), Some(Chart::Advanced(previous))) = (&mut chart, charts.get_mut(&id)) {
                updated.reuse_view(previous);
            }
        }
        charts.insert(id, chart);
    }
    charts.retain(|id, _| next.contains_key(id.as_str()));
    Ok(())
}

impl ComponentDocument {
    pub(super) fn render_chart(&mut self, ui: &mut Ui, node: &Node, style: &style::Style, rect: Rect, clip: Rect) {
        let clip = rect.intersect(clip);
        if !clip.is_positive() || !ui.is_rect_visible(clip) {
            return;
        }
        if let Some(chart) = self.charts.get_mut(&node.id) {
            // Tick labels centered on the edge of the plot still need room inside the clip.
            let plot_rect = rect.shrink((rect.width().min(rect.height()) * 0.1).min(8.));
            let mut chart_ui = ui.new_child(
                UiBuilder::new()
                    .id_salt(&node.id)
                    .max_rect(plot_rect)
                    .layout(egui::Layout::top_down(egui::Align::Min)),
            );
            chart_ui.set_clip_rect(clip);
            *chart_ui.visuals_mut() = self.palette.visuals();
            if let Some(foreground) = style.foreground {
                chart_ui.visuals_mut().override_text_color = Some(foreground);
            }
            chart_ui.set_opacity(style.opacity);
            match chart {
                Chart::Cartesian(chart) => chart.paint(&mut chart_ui, &node.id, plot_rect.size(), &self.palette, style, self.font_scale),
                Chart::Extra(chart) => chart.paint(&mut chart_ui, &node.id, plot_rect.size(), &self.palette, style, self.font_scale),
                Chart::Advanced(chart) => chart.paint(&mut chart_ui, &node.id, plot_rect.size(), &self.palette, style, self.font_scale),
            }
        }
        let response = ui.interact(clip, egui::Id::unique(&node.id), Sense::hover());
        self.record_semantic(node, &response, Value::Null);
    }
}
