use super::{CartesianOptions, series_color, style, theme};
use egui::{Stroke, Ui, Vec2};
use egui_plot::{Arrows, Bar, BarChart, FilledArea, Legend, Line, PlotPoint, PlotPoints, Points};
use serde::Deserialize;
use serde_json::Value;
use std::collections::BTreeMap;

#[derive(Clone, Copy, PartialEq)]
pub(super) enum Kind {
    Lollipop,
    Bubble,
    Band,
    StackedArea,
    RangeBar,
    Quiver,
    Ecdf,
    DotPlot,
    Rug,
    Lorenz,
}

impl Kind {
    pub(super) fn from_name(kind: &str) -> Option<Self> {
        Some(match kind {
            "lollipop" => Self::Lollipop,
            "bubble" => Self::Bubble,
            "band" => Self::Band,
            "stackedArea" => Self::StackedArea,
            "rangeBar" => Self::RangeBar,
            "quiver" => Self::Quiver,
            "ecdf" => Self::Ecdf,
            "dotPlot" => Self::DotPlot,
            "rug" => Self::Rug,
            "lorenz" => Self::Lorenz,
            _ => return None,
        })
    }
}

enum Geometry {
    Dots(Vec<PlotPoint>),
    Line(Vec<PlotPoint>),
    Bubbles(BTreeMap<u8, Vec<PlotPoint>>),
    Ribbon { x: Vec<f64>, low: Vec<f64>, high: Vec<f64> },
    Bars(Vec<Bar>),
    Arrows { origins: Vec<PlotPoint>, tips: Vec<PlotPoint> },
}

struct Trace {
    name: String,
    color: Option<String>,
    geometry: Geometry,
}

pub(in crate::components) struct Chart {
    kind: Kind,
    options: CartesianOptions,
    traces: Vec<Trace>,
}

fn read<'de, T: Deserialize<'de>>(value: &'de Value, key: &str) -> Result<T, String> {
    T::deserialize(&value[key]).map_err(|error| format!("Invalid NChart {key}: {error}"))
}

fn rows<const N: usize>(series: &Value) -> Result<Vec<[f64; N]>, String>
where
    for<'de> [f64; N]: Deserialize<'de>,
{
    read(series, "points")
}

impl Chart {
    pub(super) fn parse(kind: Kind, props: &Value) -> Result<Self, String> {
        let series = props["series"].as_array().ok_or("NChart needs a series array")?;
        if series.len() > 32
            || series
                .iter()
                .flat_map(|trace| ["points", "values"].map(|key| trace[key].as_array().map_or(0, Vec::len)))
                .sum::<usize>()
                > 50_000
        {
            return Err("NChart supports at most 32 series and 50,000 samples".into());
        }
        let options = CartesianOptions::deserialize(props).map_err(|err| format!("Invalid NChart: {err}"))?;
        let bubble_max = if kind == Kind::Bubble {
            series
                .iter()
                .flat_map(|trace| trace["points"].as_array().into_iter().flatten())
                .filter_map(|point| point[2].as_f64())
                .fold(0., f64::max)
        } else {
            0.
        };
        let mut stack = None;
        let mut traces = Vec::with_capacity(series.len());
        for trace in series {
            let geometry = match kind {
                Kind::Lollipop => Geometry::Dots(rows(trace)?.into_iter().map(|[x, y]| PlotPoint::new(x, y)).collect()),
                Kind::Bubble => bubbles(rows(trace)?, bubble_max)?,
                Kind::Band => ribbon(rows(trace)?)?,
                Kind::StackedArea => stacked_area(rows(trace)?, &mut stack)?,
                Kind::RangeBar => range_bars(rows(trace)?)?,
                Kind::Quiver => arrows(rows(trace)?)?,
                Kind::Ecdf | Kind::Lorenz | Kind::DotPlot | Kind::Rug => distribution(kind, read(trace, "values")?)?,
            };
            traces.push(Trace {
                name: read(trace, "name")?,
                color: trace["color"].as_str().map(str::to_owned),
                geometry,
            });
        }
        Ok(Self { kind, options, traces })
    }

    pub(super) fn paint(&self, ui: &mut Ui, id: &str, size: Vec2, palette: &theme::Palette, style: &style::Style, font_scale: f32) {
        let mut plot = self.options.plot(id, size, palette, style, font_scale);
        if self.options.legend(self.traces.len()) {
            plot = plot.legend(Legend::default().follow_insertion_order(true));
        }
        match self.kind {
            Kind::Ecdf => plot = plot.include_y(0.).include_y(1.),
            Kind::Lorenz => plot = plot.include_x(0.).include_x(1.).include_y(0.).include_y(1.),
            Kind::Rug | Kind::Lollipop | Kind::DotPlot | Kind::StackedArea => plot = plot.include_y(0.),
            _ => {}
        }
        plot.show(ui, |plot| {
            for (index, trace) in self.traces.iter().enumerate() {
                let color = series_color(trace.color.as_deref(), palette, index);
                let name = &trace.name;
                match &trace.geometry {
                    Geometry::Dots(points) => {
                        let mut marks = Points::new(name, PlotPoints::Borrowed(points)).id(index).color(color).radius(3.);
                        if self.kind == Kind::Lollipop {
                            marks = marks.stems(0.);
                        }
                        if self.kind == Kind::Rug {
                            marks = marks.stems(0.).radius(0.8);
                        }
                        plot.points(marks);
                    }
                    Geometry::Line(points) => plot.line(Line::new(name, PlotPoints::Borrowed(points)).id(index).color(color).width(2.)),
                    Geometry::Bubbles(groups) => {
                        for (radius, points) in groups.iter().rev() {
                            plot.points(
                                Points::new(name, PlotPoints::Borrowed(points))
                                    .id((index, radius))
                                    .color(color)
                                    .filled(false)
                                    .radius(f32::from(*radius)),
                            );
                        }
                    }
                    Geometry::Ribbon { x, low, high } => plot.add(
                        FilledArea::new(name, x, low, high)
                            .id(index)
                            .fill_color(color.gamma_multiply(0.38))
                            .stroke(Stroke::new(1., color)),
                    ),
                    Geometry::Bars(bars) => plot.bar_chart(BarChart::new(name, bars.clone()).id(index).color(color)),
                    Geometry::Arrows { origins, tips } => plot.arrows(
                        Arrows::new(name, PlotPoints::Borrowed(origins), PlotPoints::Borrowed(tips))
                            .id(index)
                            .color(color),
                    ),
                }
            }
        });
    }
}

fn bubbles(rows: Vec<[f64; 3]>, max: f64) -> Result<Geometry, String> {
    let mut groups = BTreeMap::<u8, Vec<PlotPoint>>::new();
    for [x, y, size] in rows {
        if size < 0. {
            return Err("NChart bubble size must be non-negative".into());
        }
        if size > 0. {
            let radius = ((size / max).sqrt() * 22.).round().max(1.) as u8;
            groups.entry(radius).or_default().push(PlotPoint::new(x, y));
        }
    }
    Ok(Geometry::Bubbles(groups))
}

fn ribbon(rows: Vec<[f64; 3]>) -> Result<Geometry, String> {
    if !rows.is_sorted_by(|a, b| a[0] < b[0]) || rows.iter().any(|row| row[1] > row[2]) {
        return Err("NChart band needs increasing x coordinates and ordered bounds".into());
    }
    let (x, bounds): (Vec<_>, Vec<_>) = rows.into_iter().map(|[x, low, high]| (x, (low, high))).unzip();
    let (low, high) = bounds.into_iter().unzip();
    Ok(Geometry::Ribbon { x, low, high })
}

fn stacked_area(rows: Vec<[f64; 2]>, stack: &mut Option<(Vec<f64>, Vec<f64>)>) -> Result<Geometry, String> {
    let (x, values): (Vec<_>, Vec<_>) = rows.into_iter().map(|[x, y]| (x, y)).unzip();
    let (positions, totals) = stack.get_or_insert_with(|| (x.clone(), vec![0.; x.len()]));
    if &x != positions || !x.is_sorted_by(|a, b| a < b) || values.iter().any(|value| *value < 0.) {
        return Err("NChart stackedArea needs matching increasing x coordinates and non-negative values".into());
    }
    let low = totals.clone();
    for (total, value) in totals.iter_mut().zip(values) {
        *total += value;
        if !total.is_finite() {
            return Err("NChart stackedArea requires finite totals".into());
        }
    }
    Ok(Geometry::Ribbon {
        x,
        low,
        high: totals.clone(),
    })
}

fn range_bars(rows: Vec<[f64; 3]>) -> Result<Geometry, String> {
    let mut x: Vec<_> = rows.iter().map(|row| row[0]).collect();
    x.sort_unstable_by(f64::total_cmp);
    let width = x
        .windows(2)
        .map(|pair| pair[1] - pair[0])
        .filter(|gap| gap.is_finite() && *gap > 0.)
        .min_by(f64::total_cmp)
        .unwrap_or(1.)
        * 0.65;
    let bars = rows
        .into_iter()
        .map(|[x, low, high]| {
            let span = high - low;
            if span < 0. || !span.is_finite() {
                return Err("NChart rangeBar needs ordered bounds with finite spans".into());
            }
            Ok(Bar::new(x, span).base_offset(low).width(width))
        })
        .collect::<Result<_, String>>()?;
    Ok(Geometry::Bars(bars))
}

fn arrows(rows: Vec<[f64; 4]>) -> Result<Geometry, String> {
    let (origins, tips) = rows
        .into_iter()
        .map(|[x, y, dx, dy]| {
            if !(x + dx).is_finite() || !(y + dy).is_finite() {
                return Err("NChart quiver requires finite endpoints".into());
            }
            Ok((PlotPoint::new(x, y), PlotPoint::new(x + dx, y + dy)))
        })
        .collect::<Result<Vec<_>, String>>()?
        .into_iter()
        .unzip();
    Ok(Geometry::Arrows { origins, tips })
}

fn distribution(kind: Kind, mut values: Vec<f64>) -> Result<Geometry, String> {
    values.sort_unstable_by(f64::total_cmp);
    let count = values.len() as f64;
    Ok(match kind {
        Kind::Ecdf => Geometry::Line(
            values
                .into_iter()
                .enumerate()
                .flat_map(|(index, value)| {
                    let rank = index as f64;
                    [PlotPoint::new(value, rank / count), PlotPoint::new(value, (rank + 1.) / count)]
                })
                .collect(),
        ),
        Kind::Lorenz => {
            let max = values.last().copied().unwrap_or(0.);
            if max <= 0. || values[0] < 0. {
                return Err("NChart lorenz needs non-negative values with a positive total".into());
            }
            let total: f64 = values.iter().map(|value| value / max).sum();
            let mut cumulative = 0.;
            Geometry::Line(
                std::iter::once(PlotPoint::new(0., 0.))
                    .chain(values.into_iter().enumerate().map(|(i, value)| {
                        cumulative += value / max;
                        PlotPoint::new((i + 1) as f64 / count, cumulative / total)
                    }))
                    .collect(),
            )
        }
        Kind::DotPlot => {
            let mut previous = None;
            let mut tally = 0.;
            Geometry::Dots(
                values
                    .into_iter()
                    .map(|value| {
                        tally = if previous == Some(value) { tally + 1. } else { 1. };
                        previous = Some(value);
                        PlotPoint::new(value, tally)
                    })
                    .collect(),
            )
        }
        Kind::Rug => Geometry::Dots(values.into_iter().map(|value| PlotPoint::new(value, 1.)).collect()),
        _ => unreachable!("distribution geometry requires sample values"),
    })
}
