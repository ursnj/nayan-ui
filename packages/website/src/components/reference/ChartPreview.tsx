'use client';

import { useState } from 'react';
import { NChart, type NChartDataProps } from 'nayan-ui/charts';
import { NTheme } from 'nayan-ui/components';
import { CARD } from '@/design/system';

export default function ChartPreview({ chart }: { chart: NChartDataProps }) {
  const [failed, setFailed] = useState(false);
  const height = 320;

  return (
    <div className={`${CARD} min-w-0 overflow-hidden p-3`}>
      {failed ? (
        <p role="status" className="grid place-items-center text-sm text-muted" style={{ height }}>
          {chart.accessibilityLabel} · The chart renderer could not start.
        </p>
      ) : (
        <NTheme toasts={false} safeArea={false} surface={{ style: { height }, onError: () => setFailed(true) }}>
          <NChart {...chart} height={height} />
        </NTheme>
      )}
    </div>
  );
}
