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

interface SharedChartOptions {
  xLabel?: string;
  yLabel?: string;
  /** Show the series key. The default is true for charts with more than one series. */
  showLegend?: boolean;
  /** Show the grid where the chart type uses one. Defaults to true. */
  showGrid?: boolean;
}

type XYChart = 'line' | 'spline' | 'step' | 'area' | 'scatter' | 'bar' | 'horizontalBar' | 'stackedBar' | 'percentStackedBar' | 'lollipop' | 'stackedArea' | 'waterfall' | 'polar' | 'smith';

type ChartSpec =
  | { type?: XYChart; series: readonly NChartSeries[] }
  | { type: 'bubble'; series: readonly NChartSeries<readonly [x: number, y: number, size: number]>[] }
  | { type: 'band' | 'rangeBar'; series: readonly NChartSeries<readonly [x: number, low: number, high: number]>[] }
  | { type: 'quiver'; series: readonly NChartSeries<readonly [x: number, y: number, dx: number, dy: number]>[] }
  | { type: 'errorBar'; series: readonly (NChartSeries & { errors: readonly number[] })[] }
  | { type: 'histogram' | 'densityHistogram'; bins?: number; series: readonly (SeriesLabel & { values: readonly number[] })[] }
  | { type: 'boxPlot' | 'violin' | 'ecdf' | 'dotPlot' | 'rug' | 'lorenz'; series: readonly (SeriesLabel & { values: readonly number[] })[] }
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
      type: 'surface3d' | 'wireframe3d';
      zLabel?: string;
      /** Heights in row-major order, one row for each y coordinate. */
      series: readonly (SeriesLabel & { x: readonly number[]; y: readonly number[]; z: readonly number[] })[];
    };

export type NChartType = NonNullable<ChartSpec['type']>;

type SpecFor<Type extends NChartType, Spec extends ChartSpec = ChartSpec> = Spec extends ChartSpec
  ? Type extends Spec['type']
    ? Spec
    : never
  : never;

type DataByType = {
  [Type in NChartType]: SpecFor<Type> extends { grid: unknown } ? Pick<SpecFor<Type>, 'grid' | 'series'> : SpecFor<Type>['series'];
};
type ConfigByType = {
  [Type in NChartType]: SharedChartOptions & { type: Type } & Omit<SpecFor<Type>, 'type' | 'series' | 'grid'>;
};

/** Series for the selected chart type. Contours also require their scalar grid. */
export type NChartData<Type extends NChartType = NChartType> = DataByType[Type];

/** Selects the chart type and its supported rendering options. */
export type NChartConfig<Type extends NChartType = NChartType> = ConfigByType[Type];

type DataPropsByType = {
  [Type in NChartType]: { data: NChartData<Type>; config: NChartConfig<Type> };
};

export type NChartDataProps<Type extends NChartType = NChartType> = ChartAppearance & DataPropsByType[Type] & { type?: never; series?: never };

type EngineChartProps = ChartAppearance & SharedChartOptions & ChartSpec;

type LegacyDataProps<Spec extends ChartSpec = ChartSpec> = Spec extends ChartSpec
  ? Pick<Spec, 'type'> &
      { data: Spec extends { grid: unknown } ? Pick<Spec, 'grid' | 'series'> : Spec['series']; series?: never } &
      (Spec extends { labels: unknown }
        ? { config: LegacyChartOptions<Spec> }
        : { config?: LegacyChartOptions<Spec> })
  : never;

type LegacyChartOptions<Spec extends ChartSpec> = SharedChartOptions & Omit<Spec, 'type' | 'series' | 'grid'> & { type?: never };

/** The data shape follows `config.type`. Earlier top-level chart types are also supported. */
export type NChartProps =
  | NChartDataProps
  | (ChartAppearance & LegacyDataProps)
  | (EngineChartProps & { data?: never; config?: never });

const ChartHost = /* @__PURE__ */ component<EngineChartProps>('NChart');

/** A chart drawn on the shared engine surface inside NTheme or ComponentsRoot. */
export function NChart({ data, config, ...props }: NChartProps) {
  if (data === undefined) return createElement(ChartHost, props as EngineChartProps);
  const appearance: ChartAppearance = props;
  const { type = props.type, ...options }: SharedChartOptions & { type?: NChartType } = config ?? {};
  const payload = type === 'contour' ? (data as NChartData<'contour'>) : { series: data };
  return createElement(ChartHost, { ...appearance, ...options, ...payload, type } as EngineChartProps);
}
