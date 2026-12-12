'use client';

import { useEffect, useRef, useState } from 'react';
import { NChart, type NChartProps } from 'nayan-ui/charts';
import { NTheme } from 'nayan-ui/components';
import { CARD, H3 } from '@/design/system';
import { chartGroups } from './chart-demos';

const CHART_HEIGHT = 238;

function ChartDemo({ title, description, chart }: { title: string; description: string; chart: NChartProps }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!viewport.current) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    // Keep offscreen demos from occupying the browser's graphics contexts.
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { rootMargin: '160px 0px' });
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className={`${CARD} m-0 min-w-0 overflow-hidden`} data-chart={chart.type}>
      <figcaption className="grid gap-1 px-4 pt-4 sm:px-5">
        <span className="font-semibold text-foreground">{title}</span>
        <span className="text-sm text-muted">{description}</span>
      </figcaption>
      <div ref={viewport} className="relative mx-2 my-2 grid place-items-center" style={{ height: CHART_HEIGHT }}>
        {failed ? (
          <p role="status" className="px-3 text-center text-sm text-muted">
            {chart.accessibilityLabel} · The chart renderer could not start.
          </p>
        ) : visible ? (
          <div className="absolute inset-0">
            <NTheme toasts={false} safeArea={false} surface={{ style: { height: CHART_HEIGHT }, onError: () => setFailed(true) }}>
              <NChart {...chart} height={CHART_HEIGHT} />
            </NTheme>
          </div>
        ) : null}
      </div>
    </figure>
  );
}

export default function ChartGallery() {
  return (
    <div className="grid gap-8">
      {chartGroups.map(({ title, demos }) => (
        <div className="grid min-w-0 gap-3" key={title}>
          <h3 className={H3}>{title}</h3>
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            {demos.map((demo) => (
              <ChartDemo key={demo.chart.type} {...demo} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
