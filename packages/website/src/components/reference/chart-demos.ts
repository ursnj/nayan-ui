import type { NChartDataProps, NChartType } from 'nayan-ui/charts';

const groups = ['Trends and comparisons', 'Distributions', 'Fields and intensity', 'Shares and radial data', 'Financial data', '3D charts'] as const;
type Group = (typeof groups)[number];

interface Demo<Type extends NChartType> {
  title: string;
  description: string;
  group: Group;
  chart: NChartDataProps & { type: Type };
}

const orders = [
  [1, 24],
  [2, 37],
  [3, 32],
  [4, 51],
  [5, 44],
  [6, 62]
] as const;
const channels = [
  {
    name: 'Online',
    points: [
      [1, 28],
      [2, 42],
      [3, 49],
      [4, 54]
    ]
  },
  {
    name: 'Store',
    points: [
      [1, 18],
      [2, 23],
      [3, 32],
      [4, 29]
    ]
  }
] as const;
const durations = Array.from({ length: 90 }, (_, index) => 36 + 14 * Math.sin(index * 1.65) + 8 * Math.cos(index * 2.21));
const responseCloud = Array.from({ length: 72 }, (_, index) => {
  const x = ((index * 17) % 73) / 10;
  return [x, 12 + x * 5 + 11 * Math.sin(index * 2.3)] as const;
});
const densityCloud = Array.from({ length: 150 }, (_, index) => {
  const center = index < 96 ? 2 : 6;
  const fraction = ((index * 17) % 101) / 100;
  const angle = index * 2.39996;
  return [center + Math.cos(angle) * fraction * 2, center + Math.sin(angle) * fraction * 2] as const;
});
const shares = [
  { name: 'Desktop', value: 43 },
  { name: 'Mobile', value: 36 },
  { name: 'Tablet', value: 14 },
  { name: 'Other', value: 7 }
] as const;
const grid = Array.from({ length: 17 }, (_, y) => Array.from({ length: 19 }, (_, x) => 32 - ((x - 9) ** 2 + (y - 8) ** 2) / 4));
const coordinates = Array.from({ length: 17 }, (_, index) => (index - 8) * 0.35);

export const chartDemos = {
  line: {
    title: 'Line',
    group: 'Trends and comparisons',
    description: 'Orders by week.',
    chart: {
      type: 'line',
      accessibilityLabel: 'Weekly orders rose from 24 to 62 with two brief declines',
      data: [{ name: 'Orders', points: orders }],
      config: { xLabel: 'Week', yLabel: 'Orders' }
    }
  },
  spline: {
    title: 'Spline',
    group: 'Trends and comparisons',
    description: 'A smooth trace through temperature readings.',
    chart: {
      type: 'spline',
      accessibilityLabel: 'Temperature peaked at 25 degrees before falling to 17',
      data: [
        {
          name: 'Temperature',
          points: [
            [6, 13],
            [9, 17],
            [12, 23],
            [15, 25],
            [18, 20],
            [21, 17]
          ]
        }
      ],
      config: { xLabel: 'Hour', yLabel: '°C' }
    }
  },
  step: {
    title: 'Step',
    group: 'Trends and comparisons',
    description: 'Capacity stays constant between changes.',
    chart: {
      type: 'step',
      accessibilityLabel: 'Worker capacity stepped from 2 to 5, then returned to 2',
      data: [
        {
          name: 'Workers',
          points: [
            [0, 2],
            [3, 3],
            [6, 5],
            [9, 4],
            [12, 2]
          ]
        }
      ],
      config: { xLabel: 'Hour', yLabel: 'Workers' }
    }
  },
  area: {
    title: 'Area',
    group: 'Trends and comparisons',
    description: 'Weekly traffic with a filled baseline.',
    chart: {
      type: 'area',
      accessibilityLabel: 'Weekly website visits generally increased from 240 to 620',
      data: [{ name: 'Visits', points: orders.map(([x, y]) => [x, y * 10] as const) }],
      config: { xLabel: 'Week', yLabel: 'Visits' }
    }
  },
  scatter: {
    title: 'Scatter',
    group: 'Trends and comparisons',
    description: 'Request size and response time.',
    chart: {
      type: 'scatter',
      accessibilityLabel: 'Larger requests generally took longer to process',
      data: [{ name: 'Requests', points: responseCloud }],
      config: { xLabel: 'Size (MB)', yLabel: 'Time (ms)' }
    }
  },
  bar: {
    title: 'Grouped bars',
    group: 'Trends and comparisons',
    description: 'Monthly orders compared by channel.',
    chart: {
      type: 'bar',
      accessibilityLabel: 'Online orders exceeded store orders each month',
      data: channels,
      config: { xLabel: 'Month', yLabel: 'Orders' }
    }
  },
  horizontalBar: {
    title: 'Horizontal bars',
    group: 'Trends and comparisons',
    description: 'Project estimates compared side by side.',
    chart: {
      type: 'horizontalBar',
      accessibilityLabel: 'Project three had the longest estimate at 42 hours',
      data: [
        {
          name: 'Estimate',
          points: [
            [1, 25],
            [2, 32],
            [3, 42],
            [4, 21]
          ]
        }
      ],
      config: { xLabel: 'Hours', yLabel: 'Project' }
    }
  },
  stackedBar: {
    title: 'Stacked bars',
    group: 'Trends and comparisons',
    description: 'Orders by channel within each monthly total.',
    chart: {
      type: 'stackedBar',
      accessibilityLabel: 'Both online and store orders contribute to each monthly total',
      data: channels,
      config: { xLabel: 'Month', yLabel: 'Orders' }
    }
  },
  histogram: {
    title: 'Histogram',
    group: 'Distributions',
    description: 'Response times grouped into bins.',
    chart: {
      type: 'histogram',
      accessibilityLabel: 'Response times are distributed from about 14 to 58 milliseconds',
      data: [{ name: 'Response times', values: durations }],
      config: { bins: 10, xLabel: 'Time (ms)', yLabel: 'Count' }
    }
  },
  densityHistogram: {
    title: 'Density histogram',
    group: 'Distributions',
    description: 'A normalized distribution with a smoothed curve.',
    chart: {
      type: 'densityHistogram',
      accessibilityLabel: 'A normalized response time histogram with a smoothed density trace',
      data: [{ name: 'Response times', values: durations }],
      config: { bins: 10, xLabel: 'Time (ms)', yLabel: 'Density' }
    }
  },
  boxPlot: {
    title: 'Box plot',
    group: 'Distributions',
    description: 'Median, quartiles, and whiskers for delivery times.',
    chart: {
      type: 'boxPlot',
      accessibilityLabel: 'A box plot summarizing delivery time quartiles and whiskers',
      data: [{ name: 'Deliveries', values: durations }],
      config: { yLabel: 'Minutes' }
    }
  },
  violin: {
    title: 'Violin',
    group: 'Distributions',
    description: 'Density and the median of delivery times.',
    chart: {
      type: 'violin',
      accessibilityLabel: 'The violin is wider where delivery times occur more often',
      data: [{ name: 'Deliveries', values: durations }],
      config: { yLabel: 'Minutes' }
    }
  },
  errorBar: {
    title: 'Error bars',
    group: 'Distributions',
    description: 'Estimates with a symmetric uncertainty range.',
    chart: {
      type: 'errorBar',
      accessibilityLabel: 'Scores for five trials, each shown with its uncertainty interval',
      data: [
        {
          name: 'Estimate',
          points: [
            [1, 16],
            [2, 19],
            [3, 17],
            [4, 22],
            [5, 23]
          ],
          errors: [3, 2, 3.5, 2.5, 1.8]
        }
      ],
      config: { xLabel: 'Trial', yLabel: 'Score' }
    }
  },
  heatmap: {
    title: 'Heatmap',
    group: 'Fields and intensity',
    description: 'Temperature measured across a sensor grid.',
    chart: {
      type: 'heatmap',
      accessibilityLabel: 'The hottest readings are near the center of the grid',
      data: [{ name: 'Temperature', points: grid.flatMap((row, y) => row.map((value, x) => [x, y, value] as const)) }],
      config: { xLabel: 'Column', yLabel: 'Row' }
    }
  },
  densityHeatmap: {
    title: 'Density heatmap',
    group: 'Fields and intensity',
    description: 'Point counts in two dimensions.',
    chart: {
      type: 'densityHeatmap',
      accessibilityLabel: 'Most points form two distinct clusters',
      data: [{ name: 'Density', points: densityCloud }],
      config: { bins: 11, xLabel: 'X', yLabel: 'Y' }
    }
  },
  contour: {
    title: 'Contour',
    group: 'Fields and intensity',
    description: 'Lines connecting equal values in a grid.',
    chart: {
      type: 'contour',
      accessibilityLabel: 'Three nested lines mark readings of 14, 22, and 28',
      data: {
        grid,
        series: [
          { name: '14', level: 14 },
          { name: '22', level: 22 },
          { name: '28', level: 28 }
        ]
      },
      config: { xLabel: 'Column', yLabel: 'Row' }
    }
  },
  pie: {
    title: 'Pie',
    group: 'Shares and radial data',
    description: 'Traffic share by device.',
    chart: { type: 'pie', accessibilityLabel: 'Desktop 43%, mobile 36%, tablet 14%, and other 7%', data: shares }
  },
  donut: {
    title: 'Donut',
    group: 'Shares and radial data',
    description: 'A part-to-whole view with the total in the center.',
    chart: { type: 'donut', accessibilityLabel: 'Desktop and mobile together account for 79% of traffic', data: shares }
  },
  radar: {
    title: 'Radar',
    group: 'Shares and radial data',
    description: 'Two products compared across five criteria.',
    chart: {
      type: 'radar',
      accessibilityLabel: 'Atlas scores higher on speed and value, while Nova leads on stability and support',
      data: [
        { name: 'Atlas', values: [8, 5, 9, 6, 8] },
        { name: 'Nova', values: [6, 9, 8, 8, 5] }
      ],
      config: { labels: ['Speed', 'Stability', 'Usability', 'Support', 'Value'] }
    }
  },
  polar: {
    title: 'Polar trace',
    group: 'Shares and radial data',
    description: 'Angle and radius plotted as a planar trace.',
    chart: {
      type: 'polar',
      accessibilityLabel: 'A three-lobed trace created by varying radius with angle',
      data: [
        {
          name: 'Radius',
          points: Array.from({ length: 89 }, (_, index) => {
            const angle = (index * Math.PI) / 44;
            return [angle, 1 + 0.38 * Math.sin(angle * 3)] as const;
          })
        }
      ]
    }
  },
  gauge: {
    title: 'Gauge',
    group: 'Shares and radial data',
    description: 'A single value within its operating range.',
    chart: { type: 'gauge', accessibilityLabel: 'Battery charge is 73 percent', data: [{ name: 'Battery charge', value: 73, min: 0, max: 100 }] }
  },
  candlestick: {
    title: 'Candlestick',
    group: 'Financial data',
    description: 'Open, high, low, and close prices by session.',
    chart: {
      type: 'candlestick',
      accessibilityLabel: 'Five trading sessions ended with a higher closing price than they started',
      data: [
        {
          name: 'Price',
          points: [
            [1, 24, 30, 22, 28],
            [2, 28, 31, 25, 26],
            [3, 26, 34, 25, 32],
            [4, 32, 35, 29, 31],
            [5, 31, 39, 30, 36]
          ]
        }
      ],
      config: { xLabel: 'Session', yLabel: 'Price' }
    }
  },
  waterfall: {
    title: 'Waterfall',
    group: 'Financial data',
    description: 'How gains and deductions build a running balance.',
    chart: {
      type: 'waterfall',
      accessibilityLabel: 'A starting balance of 32 rises to 44 after gains and deductions',
      data: [
        {
          name: 'Balance changes',
          points: [
            [1, 32],
            [2, 15],
            [3, -10],
            [4, 12],
            [5, -5]
          ]
        }
      ],
      config: { xLabel: 'Change', yLabel: 'Balance' }
    }
  },
  smith: {
    title: 'Smith trace',
    group: 'Fields and intensity',
    description: 'Normalized impedance mapped to reflection coefficients.',
    chart: {
      type: 'smith',
      accessibilityLabel: 'An impedance sweep traces a curve through reflection coefficient space',
      data: [{ name: 'Impedance', points: Array.from({ length: 45 }, (_, index) => [0.65 + index / 50, (index - 22) / 9] as const) }],
      config: { xLabel: 'Real', yLabel: 'Imaginary' }
    }
  },
  line3d: {
    title: '3D line',
    group: '3D charts',
    description: 'A trajectory through three dimensions.',
    chart: {
      type: 'line3d',
      accessibilityLabel: 'A spiral rises as it moves around the vertical axis',
      data: [
        { name: 'Trajectory', points: Array.from({ length: 72 }, (_, index) => [Math.cos(index / 5), Math.sin(index / 5), index / 24] as const) }
      ]
    }
  },
  scatter3d: {
    title: '3D scatter',
    group: '3D charts',
    description: 'Samples positioned on three numeric axes.',
    chart: {
      type: 'scatter3d',
      accessibilityLabel: 'Three-dimensional samples form two separate clusters',
      data: [
        { name: 'Cluster A', points: densityCloud.slice(0, 55).map(([x, y], index) => [x, y, 2 + Math.sin(index * 1.7)] as const) },
        { name: 'Cluster B', points: densityCloud.slice(100).map(([x, y], index) => [x, y, 5 + Math.cos(index * 1.3)] as const) }
      ]
    }
  },
  bar3d: {
    title: '3D bars',
    group: '3D charts',
    description: 'Counts shown as heights on a two-dimensional grid.',
    chart: {
      type: 'bar3d',
      accessibilityLabel: 'The highest count is in the third column of the third row',
      data: [
        {
          name: 'Counts',
          points: [
            [0, 0, 3],
            [1, 0, 5],
            [2, 0, 4],
            [0, 1, 5],
            [1, 1, 3],
            [2, 1, 6],
            [0, 2, 4],
            [1, 2, 6],
            [2, 2, 8]
          ]
        }
      ]
    }
  },
  surface3d: {
    title: '3D surface',
    group: '3D charts',
    description: 'A continuous height field sampled on a grid.',
    chart: {
      type: 'surface3d',
      accessibilityLabel: 'A central peak descends into a series of low rings',
      data: [
        {
          name: 'Height',
          x: coordinates,
          y: coordinates,
          z: coordinates.flatMap((y) =>
            coordinates.map((x) => {
              const radius = Math.hypot(x, y);
              return 2 * Math.cos(radius * 2) * Math.exp(-radius / 2);
            })
          )
        }
      ]
    }
  }
} satisfies { [Type in NChartType]: Demo<Type> };

export const chartGroups = groups.map((title) => ({ title, demos: Object.values(chartDemos).filter((demo) => demo.group === title) }));
