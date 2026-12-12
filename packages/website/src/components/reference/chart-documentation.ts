import type { NChartType } from 'nayan-ui/charts';

type ChartDocumentation = {
  purpose: string;
  data: string;
  config: string;
  notes: string;
};

export const chartDocumentation = {
  line: {
    purpose: 'Compare trends over an ordered domain such as time, distance, or version number.',
    data: 'Each series is an object with a name and points in [x, y] drawing order. Multiple series share the numeric axes.',
    config: 'Give xLabel and yLabel meaningful units. Use showLegend to identify series and showGrid to control reference lines.',
    notes: 'Sort by x for a chronological trace. Use a step chart when a value holds until the next recorded change.'
  },
  spline: {
    purpose: 'Follow the overall shape of a gently changing measurement such as hourly temperature.',
    data: 'Supply a named series of ordered [x, y] observations, ideally with strictly increasing x.',
    config: 'Set type to spline. The axes, grid, and legend use the shared Cartesian settings.',
    notes: 'The curve interpolates between observations and can overshoot local extremes. Use a line chart when interpolation would imply unsupported precision.'
  },
  step: {
    purpose: 'Show changes in quantities that remain constant between recorded events, such as staffing or quotas.',
    data: 'Supply ordered [x, y] pairs. Each y value applies from its x coordinate until the next x coordinate.',
    config: 'Set type to step and name the axis units. Give a series a color when several step traces overlap.',
    notes: 'Include a final point at the end of the period to show how long the final state lasted.'
  },
  area: {
    purpose: 'Emphasize the magnitude of a series as well as its trend.',
    data: 'Supply [x, y] observations in drawing order for each named series. The shaded region extends to y = 0.',
    config: 'Set type to area. Axis labels, theme colors, and the legend work as they do for a line chart.',
    notes: 'Use a meaningful zero baseline. Several areas can overlap, so use line traces when comparison needs unobstructed marks.'
  },
  scatter: {
    purpose: 'Inspect correlation, clusters, or outliers across two measured variables.',
    data: 'Each [x, y] pair is one observation. Point order does not connect the observations.',
    config: 'Give both axes units. Use a named, differently colored series for each group you want to distinguish.',
    notes: 'Use a density heatmap when overlapping points make counts difficult to judge.'
  },
  bubble: {
    purpose: 'Compare three quantities across the same observations.',
    data: 'Supply [x, y, size] points. Size must be non-negative. A point with size zero has no bubble.',
    config: 'Set type to bubble and label the x and y measurements. Describe what size measures in the caption or accessibility label.',
    notes: 'Circle area approximates size relative to the largest bubble across the chart. Outlines help show overlapping observations.'
  },
  lollipop: {
    purpose: 'Compare individual measurements across discrete positions.',
    data: 'Supply [position, value] points. Each position gets a dot with a stem connecting it to zero.',
    config: 'Set type to lollipop and use yLabel for the measured unit. Use consistent x spacing for categories.',
    notes: 'A negative value puts its dot below zero. Distinct series at the same position can overlap.'
  },
  band: {
    purpose: 'Show a continuous interval such as a forecast envelope.',
    data: 'Supply [x, low, high] points in strictly increasing x order, with low at or below high.',
    config: 'Set type to band and label the measured units. Give each interval a name and distinguishable color when plotting several.',
    notes: 'Width communicates uncertainty or variation. State how you calculated the bounds so readers can interpret the band.'
  },
  stackedArea: {
    purpose: 'Show a changing total and the part contributed by each series.',
    data: 'Supply [x, value] points with identical strictly increasing x coordinates across series. Values must be non-negative.',
    config: 'Set type to stackedArea and use showLegend to identify the contributors.',
    notes: 'Series are stacked from bottom to top in input order. The top edge shows the total at each x coordinate.'
  },
  rangeBar: {
    purpose: 'Compare lower and upper bounds across discrete categories.',
    data: 'Each [position, low, high] tuple defines one floating bar. Keep low at or below high.',
    config: 'Set type to rangeBar and use yLabel for the interval’s unit. Use distinct positions for intervals that should appear side by side.',
    notes: 'Bar endpoints encode the bounds and bar length encodes their difference.'
  },
  bar: {
    purpose: 'Compare values across categories or periods, with multiple series shown side by side.',
    data: 'Use [categoryPosition, value] points. Use the same numeric positions across series to put bars in the same group.',
    config: 'Set type to bar, use xLabel for the category axis, and use yLabel for the measurement. The legend identifies grouped series.',
    notes: 'Bars extend from zero and support negative values. Use evenly spaced positions for evenly spaced categories.'
  },
  horizontalBar: {
    purpose: 'Compare or rank values along a horizontal scale.',
    data: 'Pass [categoryPosition, value] points. The category position is drawn vertically and the value determines horizontal bar length.',
    config: 'Set type to horizontalBar. Use xLabel for the measurement and yLabel for the categories.',
    notes: 'Order the input category positions to match the ranking you want to present.'
  },
  stackedBar: {
    purpose: 'Show a total for each category together with the contributions to it.',
    data: 'Supply [categoryPosition, value] points. Use the same positions across series so values stack at each category.',
    config: 'Set type to stackedBar. Use a visible legend and a different color for each contribution.',
    notes: 'Series order controls stack order. Positive and negative contributions accumulate separately from zero.'
  },
  percentStackedBar: {
    purpose: 'Compare how a category’s composition changes independently of its total.',
    data: 'Supply [categoryPosition, value] points using common positions across series and non-negative values.',
    config: 'Set type to percentStackedBar and label the y-axis in percent. Use the legend to identify each contribution.',
    notes: 'Positive totals are scaled to 100 percent at each position. A zero total stays at zero.'
  },
  histogram: {
    purpose: 'Show the number of observations in numeric intervals.',
    data: 'Each named series contains a values array of raw observations. NChart computes the bins from the sample range.',
    config: 'Set bins to control the number of intervals. It defaults to 12 and is limited to 2–96.',
    notes: 'The y-axis represents counts. Choose fewer bins for small samples and keep bin choices consistent across comparisons.'
  },
  densityHistogram: {
    purpose: 'Compare a distribution’s shape independently of the sample count.',
    data: 'Pass raw numeric observations in values. The chart normalizes counts by sample count and bin width.',
    config: 'Set bins to control resolution. Use yLabel to identify density instead of raw counts.',
    notes: 'The total bar area approximates one. The smoothed trace guides the eye between bins.'
  },
  boxPlot: {
    purpose: 'Summarize center, spread, and skew using a compact statistical mark.',
    data: 'Supply raw observations in values. NChart sorts them to calculate the median, quartiles, and whiskers.',
    config: 'Use yLabel for the sample units. A single series gives a centered box with a median line.',
    notes: 'Whiskers extend to observations within 1.5 interquartile ranges of the box. Use a scatter plot when individual extreme observations matter.'
  },
  violin: {
    purpose: 'Compare the concentration of measurements across their range.',
    data: 'Supply raw numeric observations in values. The renderer estimates density and mirrors the outline about its center.',
    config: 'Use yLabel for the measured unit. Width encodes relative density within the sample.',
    notes: 'The central mark is the median. A small sample can make density estimates look more certain than they are.'
  },
  ecdf: {
    purpose: 'Find the share of observations at or below a given threshold.',
    data: 'Pass raw numeric observations in values. The renderer sorts them and each sample increases the cumulative fraction.',
    config: 'Set type to ecdf and use xLabel for the measured unit. The y-axis is a fraction from zero to one.',
    notes: 'A tall jump marks frequent repeated values. Compare two curves at the same x to compare shares below the same threshold.'
  },
  dotPlot: {
    purpose: 'Show the frequency and the individual observations behind it for discrete measurements.',
    data: 'Each named series contains raw numeric values. Exactly equal values stack in a column with one dot per observation.',
    config: 'Set type to dotPlot, use xLabel for the measured unit, and use yLabel for the count.',
    notes: 'Round continuous measurements to a meaningful precision first if you want them to stack. Different series can overlap.'
  },
  rug: {
    purpose: 'Show where individual observations cluster along a numeric axis.',
    data: 'Pass raw numeric values. Each observation is plotted as a tick at its x position.',
    config: 'Set type to rug and give xLabel the measured units. The ticks share the same height.',
    notes: 'Repeated values overlap. Use the stacked dot plot when the number of repeats is important.'
  },
  lorenz: {
    purpose: 'Show how a positive total is distributed across a population.',
    data: 'Supply one non-negative value per population member in values. Each series needs a positive total and is sorted from smallest to largest.',
    config: 'Set type to lorenz and label the population and total on the x- and y-axes. Both axes use fractions from zero to one.',
    notes: 'The point at x = 0.5 shows the share held by the lower-valued half. Use a series of equal values to supply an equality reference.'
  },
  errorBar: {
    purpose: 'Show a central estimate and an uncertainty interval at each position.',
    data: 'Each series needs points and a same-length errors array. Each non-negative error is the symmetric distance above and below its point.',
    config: 'Use xLabel for the comparison axis and yLabel for the estimate’s units. Give each method a named series.',
    notes: 'State what the errors mean in surrounding text, such as a standard deviation or a confidence interval half-width.'
  },
  heatmap: {
    purpose: 'Show how a measured intensity varies across two coordinates.',
    data: 'Each heatmap cell is [x, y, value]. Use consistently spaced coordinates for a regular grid.',
    config: 'Label the coordinate axes. The color scale represents the range of cell values.',
    notes: 'Give the reader the measurement units alongside the chart, since the axes describe location.'
  },
  densityHeatmap: {
    purpose: 'Show how many observations fall into regions of a two-dimensional space.',
    data: 'Supply raw [x, y] observations. The renderer bins the samples into a count grid.',
    config: 'Set bins for the number of subdivisions along each axis. Larger values reveal smaller concentrations.',
    notes: 'Color means count per cell. Use an ordinary heatmap when each coordinate already has a measured intensity.'
  },
  quiver: {
    purpose: 'Show the directions and lengths of vectors in a two-dimensional field.',
    data: 'Each [x, y, dx, dy] point describes an arrow from [x, y] to [x + dx, y + dy].',
    config: 'Set type to quiver and label the coordinate units on both axes. Use comparable units for x and y when interpreting arrow angles.',
    notes: 'Scale displacements consistently when the field is dense. Compare direction and length against the plotted axis scales.'
  },
  contour: {
    purpose: 'Trace equal-value lines across a sampled field such as temperature or elevation.',
    data: 'Pass an object with grid and series. Grid rows must have equal length. Each named series supplies a level to trace.',
    config: 'Set origin to the coordinate of the first grid sample and step to the x and y spacing. Both use [x, y] pairs.',
    notes: 'Levels outside the observed min and max produce no contour. Choose levels with meaningful units and separate nearby lines with color.'
  },
  smith: {
    purpose: 'Inspect how normalized impedance maps to complex reflection coefficients.',
    data: 'Supply points in [resistance, reactance] order. Normalize impedance by the reference impedance before passing it in.',
    config: 'Label x as the real component and y as the imaginary component. Use more than one series for comparing sweeps.',
    notes: 'The resulting trace uses Cartesian axes in reflection coefficient space. The path follows the ordering of the sweep.'
  },
  pie: {
    purpose: 'Compare shares of a common whole.',
    data: 'Pass one object per slice with name and non-negative value. Positive values are normalized to shares of their total.',
    config: 'Set type to pie and control whether the legend is visible with showLegend. Colors can be theme tokens.',
    notes: 'Use a small number of slices and give the smallest categories distinguishable labels and colors.'
  },
  donut: {
    purpose: 'Present part-to-whole shares with the sum in the center.',
    data: 'Pass one named non-negative value per slice, using a common unit for all slices.',
    config: 'Set type to donut. The legend uses series names and the center shows the total.',
    notes: 'Use a bar chart when fine differences between slices are the main question.'
  },
  radar: {
    purpose: 'Compare profiles across several dimensions on a shared scale.',
    data: 'Each named series has one non-negative value per axis, in the same order as config.labels.',
    config: 'Provide at least three axis labels in labels. Use the legend to identify the overlaid profiles.',
    notes: 'Use comparable units or normalize each metric before plotting. Axis order affects the apparent polygon shape.'
  },
  polar: {
    purpose: 'Draw a trace whose radius varies with direction.',
    data: 'Supply [angle, radius] points in path order. The angle is in radians.',
    config: 'Use type polar. The polar observations are transformed to Cartesian coordinates for display.',
    notes: 'Include the first observation again at the end when you want a closed trace.'
  },
  gauge: {
    purpose: 'Show how a reading sits within its expected operating range.',
    data: 'Each gauge has name, value, min, and max. The maximum must exceed the minimum.',
    config: 'Set type to gauge and give the reading a descriptive series name. The gauge renders the value and range ends.',
    notes: 'Include the units in the surrounding text or accessibility label, especially when the display can be mistaken for a percentage.'
  },
  candlestick: {
    purpose: 'Show the trading range and direction of each period.',
    data: 'Use [x, open, high, low, close] tuples. For each period, low and high must enclose both open and close.',
    config: 'Use xLabel for the period and yLabel for the price and currency. Rising and falling candles use theme colors.',
    notes: 'Order the input chronologically and use consistent intervals. The thin wick spans the period’s low and high.'
  },
  waterfall: {
    purpose: 'Explain how successive changes contribute to a running balance.',
    data: 'Supply ordered [x, change] pairs. A positive change raises the balance and a negative change lowers it.',
    config: 'Name the contribution and balance axes. The renderer draws connectors between consecutive bars.',
    notes: 'Use an initial change from zero to represent a starting balance. Treat later values as increments.'
  },
  line3d: {
    purpose: 'Trace an ordered path through three-dimensional numeric space.',
    data: 'Use [x, y, z] points in drawing order. Each series is one connected path.',
    config: 'Label all three axes with xLabel, yLabel, and zLabel. The grid gives the path a depth reference.',
    notes: 'Drag the plot in the browser to adjust its viewing angle. Use 3D scatter for unordered observations.'
  },
  scatter3d: {
    purpose: 'Inspect clusters and outliers across three measured variables.',
    data: 'Each [x, y, z] tuple represents a point. Use separate named series for distinct groups.',
    config: 'Label the three axes and set showLegend when groups need identification.',
    notes: 'Rotate the view to distinguish points that overlap in the initial projection.'
  },
  bar3d: {
    purpose: 'Compare heights across a grid of two numeric dimensions.',
    data: 'Use [x, y, z] points. X and y place the bar on the base plane and z determines its height.',
    config: 'Give the measure’s units in zLabel. Use xLabel and yLabel for the two grouping dimensions.',
    notes: 'Use a heatmap for dense grids where foreground bars would obscure the rows behind them.'
  },
  wireframe3d: {
    purpose: 'Show a sampled surface as a mesh so the underlying grid remains visible.',
    data: 'Supply increasing x and y coordinate arrays plus one z value per cell. Flatten heights by y row with x changing fastest.',
    config: 'Set type to wireframe3d and label all three axes. A series color applies to its grid lines.',
    notes: 'Use at least two x and two y coordinates. Rotate the mesh to inspect peaks and slopes from different angles.'
  },
  surface3d: {
    purpose: 'Display a sampled field as a continuous three-dimensional surface.',
    data: 'Each series has increasing x and y coordinate arrays plus flat z heights. Store one row per y, with x varying fastest.',
    config: 'Set type to surface3d and label the axes. The renderer needs at least two coordinates in each direction.',
    notes: 'The z array must contain exactly x.length × y.length values. A denser grid adds detail and increases rendering work.'
  }
} satisfies Record<NChartType, ChartDocumentation>;
