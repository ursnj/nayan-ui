import type { NChartDataProps, NChartType } from 'nayan-ui/charts';

const groups = ['Trends and comparisons', 'Distributions', 'Fields and intensity', 'Shares and radial data', 'Financial data', '3D charts'] as const;
type Group = (typeof groups)[number];

interface Demo<Type extends NChartType> {
  title: string;
  description: string;
  group: Group;
  chart: NChartDataProps<Type>;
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
      accessibilityLabel: 'Weekly orders rose from 24 to 62 with two brief declines',
      data: [{ name: 'Orders', points: orders }],
      config: { type: 'line', xLabel: 'Week', yLabel: 'Orders' }
    }
  },
  spline: {
    title: 'Spline',
    group: 'Trends and comparisons',
    description: 'A smooth trace through temperature readings.',
    chart: {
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
      config: { type: 'spline', xLabel: 'Hour', yLabel: '°C' }
    }
  },
  step: {
    title: 'Step',
    group: 'Trends and comparisons',
    description: 'Capacity stays constant between changes.',
    chart: {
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
      config: { type: 'step', xLabel: 'Hour', yLabel: 'Workers' }
    }
  },
  area: {
    title: 'Area',
    group: 'Trends and comparisons',
    description: 'Weekly traffic with a filled baseline.',
    chart: {
      accessibilityLabel: 'Weekly website visits generally increased from 240 to 620',
      data: [{ name: 'Visits', points: orders.map(([x, y]) => [x, y * 10] as const) }],
      config: { type: 'area', xLabel: 'Week', yLabel: 'Visits' }
    }
  },
  scatter: {
    title: 'Scatter',
    group: 'Trends and comparisons',
    description: 'Request size and response time.',
    chart: {
      accessibilityLabel: 'Larger requests generally took longer to process',
      data: [{ name: 'Requests', points: responseCloud }],
      config: { type: 'scatter', xLabel: 'Size (MB)', yLabel: 'Time (ms)' }
    }
  },
  bubble: {
    title: 'Bubble',
    group: 'Trends and comparisons',
    description: 'Project cost and schedule, with team size encoded by circle area.',
    chart: {
      accessibilityLabel: 'The longest project also has the largest team',
      data: [{ name: 'Projects', points: [[2, 25, 3], [3, 34, 7], [5, 39, 6], [6, 54, 12], [8, 48, 15]] }],
      config: { type: 'bubble', xLabel: 'Weeks', yLabel: 'Cost ($ thousands)' }
    }
  },
  lollipop: {
    title: 'Lollipop',
    group: 'Trends and comparisons',
    description: 'A marker and stem for each weekly measurement.',
    chart: {
      accessibilityLabel: 'Weekly orders range from 24 in week one to 62 in week six',
      data: [{ name: 'Orders', points: orders }],
      config: { type: 'lollipop', xLabel: 'Week', yLabel: 'Orders' }
    }
  },
  band: {
    title: 'Range band',
    group: 'Trends and comparisons',
    description: 'A shaded temperature envelope over time.',
    chart: {
      accessibilityLabel: 'The temperature range moves higher in the afternoon',
      data: [{ name: 'Expected range', points: [[8, 11, 16], [10, 15, 20], [12, 17, 23], [14, 19, 25], [16, 18, 23]] }],
      config: { type: 'band', xLabel: 'Hour', yLabel: 'Temperature (°C)' }
    }
  },
  stackedArea: {
    title: 'Stacked area',
    group: 'Trends and comparisons',
    description: 'Order volume and each sales channel’s contribution over time.',
    chart: {
      accessibilityLabel: 'Total orders rose from 46 to 83, with online orders contributing most',
      data: channels,
      config: { type: 'stackedArea', xLabel: 'Month', yLabel: 'Orders' }
    }
  },
  rangeBar: {
    title: 'Range bar',
    group: 'Trends and comparisons',
    description: 'Observed daily temperature intervals.',
    chart: {
      accessibilityLabel: 'Day four had the highest temperature and day one had the lowest',
      data: [{ name: 'Daily range', points: [[1, 11, 19], [2, 15, 21], [3, 13, 22], [4, 18, 26], [5, 17, 24]] }],
      config: { type: 'rangeBar', xLabel: 'Day', yLabel: 'Temperature (°C)' }
    }
  },
  bar: {
    title: 'Grouped bars',
    group: 'Trends and comparisons',
    description: 'Monthly orders compared by channel.',
    chart: {
      accessibilityLabel: 'Online orders exceeded store orders each month',
      data: channels,
      config: { type: 'bar', xLabel: 'Month', yLabel: 'Orders' }
    }
  },
  horizontalBar: {
    title: 'Horizontal bars',
    group: 'Trends and comparisons',
    description: 'Project estimates compared side by side.',
    chart: {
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
      config: { type: 'horizontalBar', xLabel: 'Hours', yLabel: 'Project' }
    }
  },
  stackedBar: {
    title: 'Stacked bars',
    group: 'Trends and comparisons',
    description: 'Orders by channel within each monthly total.',
    chart: {
      accessibilityLabel: 'Both online and store orders contribute to each monthly total',
      data: channels,
      config: { type: 'stackedBar', xLabel: 'Month', yLabel: 'Orders' }
    }
  },
  percentStackedBar: {
    title: '100% stacked bar',
    group: 'Trends and comparisons',
    description: 'The percentage of orders by sales channel in each month.',
    chart: {
      accessibilityLabel: 'Online orders make up over half of orders in each month',
      data: channels,
      config: { type: 'percentStackedBar', xLabel: 'Month', yLabel: 'Share of orders (%)' }
    }
  },
  histogram: {
    title: 'Histogram',
    group: 'Distributions',
    description: 'Response times grouped into bins.',
    chart: {
      accessibilityLabel: 'Response times are distributed from about 14 to 58 milliseconds',
      data: [{ name: 'Response times', values: durations }],
      config: { type: 'histogram', bins: 10, xLabel: 'Time (ms)', yLabel: 'Count' }
    }
  },
  densityHistogram: {
    title: 'Density histogram',
    group: 'Distributions',
    description: 'A normalized distribution with a smoothed curve.',
    chart: {
      accessibilityLabel: 'A normalized response time histogram with a smoothed density trace',
      data: [{ name: 'Response times', values: durations }],
      config: { type: 'densityHistogram', bins: 10, xLabel: 'Time (ms)', yLabel: 'Density' }
    }
  },
  boxPlot: {
    title: 'Box plot',
    group: 'Distributions',
    description: 'Median, quartiles, and whiskers for delivery times.',
    chart: {
      accessibilityLabel: 'A box plot summarizing delivery time quartiles and whiskers',
      data: [{ name: 'Deliveries', values: durations }],
      config: { type: 'boxPlot', yLabel: 'Minutes' }
    }
  },
  violin: {
    title: 'Violin',
    group: 'Distributions',
    description: 'Density and the median of delivery times.',
    chart: {
      accessibilityLabel: 'The violin is wider where delivery times occur more often',
      data: [{ name: 'Deliveries', values: durations }],
      config: { type: 'violin', yLabel: 'Minutes' }
    }
  },
  ecdf: {
    title: 'Empirical cumulative distribution',
    group: 'Distributions',
    description: 'The fraction of requests completed within a given time.',
    chart: {
      accessibilityLabel: 'The observed request times are between about 14 and 58 milliseconds',
      data: [{ name: 'Request duration', values: durations }],
      config: { type: 'ecdf', xLabel: 'Duration (ms)', yLabel: 'Fraction of requests' }
    }
  },
  dotPlot: {
    title: 'Stacked dot plot',
    group: 'Distributions',
    description: 'One dot per survey response, stacked at each score.',
    chart: {
      accessibilityLabel: 'A score of four is the most common survey response',
      data: [{ name: 'Scores', values: [1, 2, 2, 3, 3, 4, 4, 4, 4, 5, 5] }],
      config: { type: 'dotPlot', xLabel: 'Satisfaction score', yLabel: 'Responses' }
    }
  },
  rug: {
    title: 'Rug',
    group: 'Distributions',
    description: 'Individual observations drawn as ticks on a numeric axis.',
    chart: {
      accessibilityLabel: 'Most observations cluster around 20 and 40 milliseconds',
      data: [{ name: 'Request duration', values: [17, 18.5, 20, 20.8, 22, 24, 28, 38, 39.5, 41, 42.4, 45] }],
      config: { type: 'rug', xLabel: 'Duration (ms)', showGrid: false }
    }
  },
  lorenz: {
    title: 'Lorenz curve',
    group: 'Distributions',
    description: 'How total income is distributed across households.',
    chart: {
      accessibilityLabel: 'The lowest-earning half of households account for less than a quarter of total income',
      data: [
        { name: 'Observed income', values: [18, 19, 22, 24, 31, 36, 45, 59, 82, 130] },
        { name: 'Equal income', values: [1, 1] }
      ],
      config: { type: 'lorenz', xLabel: 'Fraction of households', yLabel: 'Fraction of income' }
    }
  },
  errorBar: {
    title: 'Error bars',
    group: 'Distributions',
    description: 'Estimates with a symmetric uncertainty range.',
    chart: {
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
      config: { type: 'errorBar', xLabel: 'Trial', yLabel: 'Score' }
    }
  },
  heatmap: {
    title: 'Heatmap',
    group: 'Fields and intensity',
    description: 'Temperature measured across a sensor grid.',
    chart: {
      accessibilityLabel: 'The hottest readings are near the center of the grid',
      data: [{ name: 'Temperature', points: grid.flatMap((row, y) => row.map((value, x) => [x, y, value] as const)) }],
      config: { type: 'heatmap', xLabel: 'Column', yLabel: 'Row' }
    }
  },
  densityHeatmap: {
    title: 'Density heatmap',
    group: 'Fields and intensity',
    description: 'Point counts in two dimensions.',
    chart: {
      accessibilityLabel: 'Most points form two distinct clusters',
      data: [{ name: 'Density', points: densityCloud }],
      config: { type: 'densityHeatmap', bins: 11, xLabel: 'X', yLabel: 'Y' }
    }
  },
  quiver: {
    title: 'Quiver',
    group: 'Fields and intensity',
    description: 'A field of arrows showing flow direction and distance.',
    chart: {
      accessibilityLabel: 'Arrows rotate around the center of the field',
      data: [{ name: 'Flow', points: [
        [-2, -2, 0.8, -0.8], [0, -2, 0.8, 0], [2, -2, 0.8, 0.8],
        [-2, 0, 0, -0.8], [2, 0, 0, 0.8],
        [-2, 2, -0.8, -0.8], [0, 2, -0.8, 0], [2, 2, -0.8, 0.8]
      ] }],
      config: { type: 'quiver', xLabel: 'East (m)', yLabel: 'North (m)' }
    }
  },
  contour: {
    title: 'Contour',
    group: 'Fields and intensity',
    description: 'Lines connecting equal values in a grid.',
    chart: {
      accessibilityLabel: 'Three nested lines mark readings of 14, 22, and 28',
      data: {
        grid,
        series: [
          { name: '14', level: 14 },
          { name: '22', level: 22 },
          { name: '28', level: 28 }
        ]
      },
      config: { type: 'contour', xLabel: 'Column', yLabel: 'Row' }
    }
  },
  pie: {
    title: 'Pie',
    group: 'Shares and radial data',
    description: 'Traffic share by device.',
    chart: { accessibilityLabel: 'Desktop 43%, mobile 36%, tablet 14%, and other 7%', data: shares, config: { type: 'pie' } }
  },
  donut: {
    title: 'Donut',
    group: 'Shares and radial data',
    description: 'A part-to-whole view with the total in the center.',
    chart: { accessibilityLabel: 'Desktop and mobile together account for 79% of traffic', data: shares, config: { type: 'donut' } }
  },
  radar: {
    title: 'Radar',
    group: 'Shares and radial data',
    description: 'Two products compared across five criteria.',
    chart: {
      accessibilityLabel: 'Atlas scores higher on speed and value, while Nova leads on stability and support',
      data: [
        { name: 'Atlas', values: [8, 5, 9, 6, 8] },
        { name: 'Nova', values: [6, 9, 8, 8, 5] }
      ],
      config: { type: 'radar', labels: ['Speed', 'Stability', 'Usability', 'Support', 'Value'] }
    }
  },
  polar: {
    title: 'Polar trace',
    group: 'Shares and radial data',
    description: 'Angle and radius plotted as a planar trace.',
    chart: {
      accessibilityLabel: 'A three-lobed trace created by varying radius with angle',
      data: [
        {
          name: 'Radius',
          points: Array.from({ length: 89 }, (_, index) => {
            const angle = (index * Math.PI) / 44;
            return [angle, 1 + 0.38 * Math.sin(angle * 3)] as const;
          })
        }
      ],
      config: { type: 'polar' }
    }
  },
  gauge: {
    title: 'Gauge',
    group: 'Shares and radial data',
    description: 'A single value within its operating range.',
    chart: {
      accessibilityLabel: 'Battery charge is 73 percent',
      data: [{ name: 'Battery charge', value: 73, min: 0, max: 100 }],
      config: { type: 'gauge' }
    }
  },
  candlestick: {
    title: 'Candlestick',
    group: 'Financial data',
    description: 'Open, high, low, and close prices by session.',
    chart: {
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
      config: { type: 'candlestick', xLabel: 'Session', yLabel: 'Price' }
    }
  },
  waterfall: {
    title: 'Waterfall',
    group: 'Financial data',
    description: 'How gains and deductions build a running balance.',
    chart: {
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
      config: { type: 'waterfall', xLabel: 'Change', yLabel: 'Balance' }
    }
  },
  smith: {
    title: 'Smith trace',
    group: 'Fields and intensity',
    description: 'Normalized impedance mapped to reflection coefficients.',
    chart: {
      accessibilityLabel: 'An impedance sweep traces a curve through reflection coefficient space',
      data: [{ name: 'Impedance', points: Array.from({ length: 45 }, (_, index) => [0.65 + index / 50, (index - 22) / 9] as const) }],
      config: { type: 'smith', xLabel: 'Real', yLabel: 'Imaginary' }
    }
  },
  line3d: {
    title: '3D line',
    group: '3D charts',
    description: 'A trajectory through three dimensions.',
    chart: {
      accessibilityLabel: 'A spiral rises as it moves around the vertical axis',
      data: [
        { name: 'Trajectory', points: Array.from({ length: 72 }, (_, index) => [Math.cos(index / 5), Math.sin(index / 5), index / 24] as const) }
      ],
      config: { type: 'line3d' }
    }
  },
  scatter3d: {
    title: '3D scatter',
    group: '3D charts',
    description: 'Samples positioned on three numeric axes.',
    chart: {
      accessibilityLabel: 'Three-dimensional samples form two separate clusters',
      data: [
        { name: 'Cluster A', points: densityCloud.slice(0, 55).map(([x, y], index) => [x, y, 2 + Math.sin(index * 1.7)] as const) },
        { name: 'Cluster B', points: densityCloud.slice(100).map(([x, y], index) => [x, y, 5 + Math.cos(index * 1.3)] as const) }
      ],
      config: { type: 'scatter3d' }
    }
  },
  bar3d: {
    title: '3D bars',
    group: '3D charts',
    description: 'Counts shown as heights on a two-dimensional grid.',
    chart: {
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
      ],
      config: { type: 'bar3d' }
    }
  },
  wireframe3d: {
    title: '3D wireframe',
    group: '3D charts',
    description: 'A sampled height field shown as a mesh of lines.',
    chart: {
      accessibilityLabel: 'The middle of the mesh is higher than its corners',
      data: [{ name: 'Height', x: [-2, -1, 0, 1, 2], y: [-2, -1, 0, 1, 2], z: [
        0, 1, 1, 1, 0,
        1, 2, 3, 2, 1,
        1, 3, 5, 3, 1,
        1, 2, 3, 2, 1,
        0, 1, 1, 1, 0
      ] }],
      config: { type: 'wireframe3d', xLabel: 'X', yLabel: 'Y', zLabel: 'Height' }
    }
  },
  surface3d: {
    title: '3D surface',
    group: '3D charts',
    description: 'A continuous height field sampled on a grid.',
    chart: {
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
      ],
      config: { type: 'surface3d' }
    }
  }
} satisfies { [Type in NChartType]: Demo<Type> };

export const chartGroups = groups.map((title) => ({ title, demos: Object.values(chartDemos).filter((demo) => demo.group === title) }));
