'use client';

import { createElement } from 'react';
import { component } from '../components/component';
import type { ComponentProps } from '../components/types';

export type NChartPoint = readonly [x: number, y: number];
export type NChartPoint3D = readonly [x: number, y: number, z: number];
export type NChartCandle = readonly [x: number, open: number, high: number, low: number, close: number];

interface SeriesLabel {
  name: string;
  /** A theme token such as accent, or a CSS color understood by the engine. */
  color?: string;
}

export interface NChartSeries<Point = NChartPoint> extends SeriesLabel {
  /** Points in drawing order. Bar series with matching x values are grouped. */
  points: readonly Point[];
}

type ChartAppearance = Pick<ComponentProps, 'accessibilityLabel' | 'className' | 'id' | 'style' | 'testID' | 'width' | 'height'>;

export interface NChartConfig {
  xLabel?: string;
  yLabel?: string;
  /** Show the series key. The default is true for charts with more than one series. */
  showLegend?: boolean;
  /** Show the grid where the chart type uses one. Defaults to true. */
  showGrid?: boolean;
}

type XYChart = 'line' | 'spline' | 'step' | 'area' | 'scatter' | 'bar' | 'horizontalBar' | 'stackedBar' | 'waterfall' | 'polar' | 'smith';

type ChartSpec =
  | { type?: XYChart; series: readonly NChartSeries[] }
  | { type: 'errorBar'; series: readonly (NChartSeries & { errors: readonly number[] })[] }
  | { type: 'histogram' | 'densityHistogram'; bins?: number; series: readonly (SeriesLabel & { values: readonly number[] })[] }
  | { type: 'boxPlot' | 'violin'; series: readonly (SeriesLabel & { values: readonly number[] })[] }
  | { type: 'heatmap'; series: readonly NChartSeries<readonly [x: number, y: number, value: number]>[] }
  | { type: 'densityHeatmap'; bins?: number; series: readonly NChartSeries[] }
  | { type: 'candlestick'; series: readonly NChartSeries<NChartCandle>[] }
  | { type: 'pie' | 'donut'; series: readonly (SeriesLabel & { value: number })[] }
  | { type: 'radar'; labels: readonly string[]; series: readonly (SeriesLabel & { values: readonly number[] })[] }
  | { type: 'gauge'; series: readonly (SeriesLabel & { value: number; min: number; max: number })[] }
  | {
      type: 'contour';
      grid: readonly (readonly number[])[];
      origin?: NChartPoint;
      step?: NChartPoint;
      series: readonly (SeriesLabel & { level: number })[];
    }
  | { type: 'line3d' | 'scatter3d' | 'bar3d'; zLabel?: string; series: readonly NChartSeries<NChartPoint3D>[] }
  | {
      type: 'surface3d';
      zLabel?: string;
      /** Heights in row-major order, one row for each y coordinate. */
      series: readonly (SeriesLabel & { x: readonly number[]; y: readonly number[]; z: readonly number[] })[];
    };

type DataProps<Spec extends ChartSpec> = Spec extends ChartSpec
  ? Pick<Spec, 'type'> &
      (Spec extends { grid: unknown } ? { data: Pick<Spec, 'grid' | 'series'> } : { data: Spec['series'] }) &
      (Spec extends { labels: unknown }
        ? { config: NChartConfig & Omit<Spec, 'type' | 'series'> }
        : { config?: NChartConfig & Omit<Spec, 'type' | 'series' | 'grid'> })
  : never;

export type NChartDataProps = ChartAppearance & DataProps<ChartSpec>;

/** Chart data and options are selected by `type`. Existing flat props remain supported. */
export type NChartProps = NChartDataProps | (ChartAppearance & NChartConfig & ChartSpec & { data?: never; config?: never });

export type NChartType = NonNullable<ChartSpec['type']>;

const ChartHost = /* @__PURE__ */ component<ChartAppearance & NChartConfig & ChartSpec>('NChart');

/** A chart drawn on the shared engine surface inside NTheme or ComponentsRoot. */
export function NChart({ data, config, ...props }: NChartProps) {
  const normalized = data === undefined ? props : { ...config, ...(props.type === 'contour' ? data : { series: data }), ...props };
  return createElement(ChartHost, normalized as ChartAppearance & NChartConfig & ChartSpec);
}
