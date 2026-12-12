import { expect, test } from 'bun:test';
import { createComponentRenderer } from '../../components/reconciler';
import type { ComponentNode } from '../../components/types';
import { NChart, type NChartData } from '..';

test('NChart sends typed data and config through the existing engine bridge', async () => {
  let nodes: ComponentNode[] = [];
  const renderer = createComponentRenderer(
    (next) => { nodes = next; },
    (error) => { throw error; }
  );
  const bars: NChartData<'bar'> = [{ name: 'Orders', points: [[1, 12]] }];
  const contours: NChartData<'contour'> = { grid: [[1, 2], [3, 4]], series: [{ name: 'Boundary', level: 2 }] };

  try {
    renderer.render(
      <>
        <NChart data={bars} config={{ type: 'bar', yLabel: 'Orders' }} height={240} />
        <NChart data={contours} config={{ type: 'contour', origin: [2, 3] }} />
        <NChart type="bar" series={bars} yLabel="Orders" />
        <NChart type="contour" data={contours} config={{ origin: [2, 3] }} />
      </>
    );
    await Bun.sleep(30);
    expect(nodes).toHaveLength(4);
    expect(nodes[0]?.props).toEqual({ type: 'bar', yLabel: 'Orders', series: bars, height: 240 });
    expect(nodes[1]?.props).toEqual({ type: 'contour', origin: [2, 3], grid: contours.grid, series: contours.series });
    expect(nodes[2]?.props).toEqual({ type: 'bar', yLabel: 'Orders', series: bars });
    expect(nodes[3]?.props).toEqual(nodes[1]?.props);
  } finally {
    renderer.dispose();
  }
});
