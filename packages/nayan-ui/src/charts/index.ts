'use client';

import { component } from '../components/component';
import type { ComponentProps } from '../components/types';

export type NChartType = 'line' | 'area' | 'bar' | 'scatter';
export type NChartPoint = readonly [x: number, y: number];

export interface NChartSeries {
  name: string;
  /** Points in drawing order. Bar series with matching x values are grouped. */
  points: readonly NChartPoint[];
  /** A theme token such as accent, or a CSS color understood by the engine. */
  color?: string;
}

export interface NChartProps extends Pick<ComponentProps, 'accessibilityLabel' | 'className' | 'id' | 'style' | 'testID' | 'width' | 'height'> {
  /** Defaults to line. */
  type?: NChartType;
  series: readonly NChartSeries[];
  xLabel?: string;
  yLabel?: string;
  /** Defaults to true when there is more than one series. */
  showLegend?: boolean;
  /** Defaults to true. */
  showGrid?: boolean;
}

/** A chart drawn on the shared engine surface inside NTheme or ComponentsRoot. */
export const NChart = /* @__PURE__ */ component<NChartProps>('NChart');
