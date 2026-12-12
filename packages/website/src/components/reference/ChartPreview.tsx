'use client';

import { useEffect, useRef, useState } from 'react';
import { NChart, type NChartDataProps, type NChartType } from 'nayan-ui/charts';
import { NTheme } from 'nayan-ui/components';
import { BUTTON_SMALL, CARD } from '@/design/system';

const spatial = new Set<NChartType>(['line3d', 'scatter3d', 'bar3d', 'surface3d', 'wireframe3d']);
const pannable = new Set<NChartType>([
  'spline', 'step', 'waterfall', 'errorBar', 'histogram', 'densityHistogram', 'boxPlot', 'violin',
  'heatmap', 'densityHeatmap', 'candlestick', 'polar', 'smith', 'contour'
]);
const noCartesianGrid = new Set<NChartType>(['pie', 'donut', 'radar', 'gauge']);

export default function ChartPreview({ chart }: { chart: NChartDataProps }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [revision, setRevision] = useState(0);
  const series = 'series' in chart.data ? chart.data.series : chart.data;
  const type = chart.config.type;
  const navigable = spatial.has(type) || pannable.has(type);
  const hasGrid = !noCartesianGrid.has(type);
  const hasLegend = series.length > 1;
  const [showGrid, setShowGrid] = useState(chart.config.showGrid ?? true);
  const [showLegend, setShowLegend] = useState(chart.config.showLegend ?? series.length > 1);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const resize = () => setHeight(element.clientHeight);
    resize();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const reset = () => {
    setStatus('loading');
    setRevision((value) => value + 1);
  };

  const chartProps = { ...chart, config: { ...chart.config, showGrid, showLegend } } as NChartDataProps;
  const toggleClass = `${BUTTON_SMALL} aria-pressed:border-accent/50 aria-pressed:bg-accent/10 aria-pressed:text-accent`;

  return (
    <div className={`${CARD} grid min-w-0 gap-3 p-3 [container-type:inline-size]`}>
      <div
        ref={viewport}
        aria-busy={status === 'loading'}
        className={`relative h-[clamp(15rem,56cqw,27rem)] min-h-60 min-w-0 overflow-hidden ${navigable ? '' : '[&_canvas]:[touch-action:pan-y_pinch-zoom]!'}`}
        onWheelCapture={(event) => {
          if (!navigable || !event.shiftKey) event.stopPropagation();
        }}
      >
        {height > 0 && status !== 'error' && (
          <NTheme
            key={revision}
            toasts={false}
            safeArea={false}
            surface={{
              style: { height, minWidth: 0 },
              onReady: () => setStatus('ready'),
              onError: () => setStatus('error')
            }}
          >
            <NChart {...chartProps} height={height} />
          </NTheme>
        )}
        {status !== 'ready' && (
          <div className="absolute inset-0 grid place-content-center gap-3 bg-surface px-4 text-center text-sm text-muted">
            {status === 'loading' ? <p role="status">Loading chart…</p> : (
              <>
                {chart.accessibilityLabel && <p>{chart.accessibilityLabel}</p>}
                <p role="status">The chart could not load.</p>
                <button type="button" onClick={reset} className={`${BUTTON_SMALL} mx-auto`}>Retry</button>
              </>
            )}
          </div>
        )}
      </div>
      {status === 'ready' && (hasGrid || hasLegend || navigable) && (
        <div className="flex flex-wrap items-center gap-2">
          {hasGrid && (
            <button type="button" aria-pressed={showGrid} onClick={() => setShowGrid((value) => !value)} className={toggleClass}>Grid</button>
          )}
          {hasLegend && (
            <button type="button" aria-pressed={showLegend} onClick={() => setShowLegend((value) => !value)} className={toggleClass}>Legend</button>
          )}
          {navigable && (
            <>
              <button type="button" onClick={reset} className={BUTTON_SMALL}>Reset view</button>
              <p className="basis-full text-xs text-muted sm:basis-auto">
                Drag to {spatial.has(type) ? 'rotate' : 'pan'}. Pinch or hold Shift while scrolling to zoom.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
