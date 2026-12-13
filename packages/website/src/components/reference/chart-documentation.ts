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

type ChartApplication = readonly [example: string, related: readonly NChartType[]];

export const chartApplications = {
  line: [
    'For a weekly orders dashboard, pass week numbers as x values and order counts as y values. Each series should use the same units and time scale. Keep actual time positions when intervals are irregular so the spacing reflects the observations. Use separate series with the same color when a missing interval should leave a visible gap.',
    ['step', 'area', 'scatter']
  ],
  spline: [
    'Plot hourly temperatures when the viewer needs to see the broad rise and fall between readings. Inspect the curve around sharp peaks and gaps before interpreting its highest value. A spline can curve above a measured maximum, so quote recorded values separately when an exact threshold, such as a freezer alarm, matters.',
    ['line', 'step', 'band']
  ],
  step: [
    'A staffing schedule may stay at three people from 9:00 until 12:00, then jump to five. Put a point at each change and at the end of the displayed period. Keep x values in chronological order and add labels that distinguish the time of the change from the duration of the state.',
    ['line', 'lollipop', 'waterfall']
  ],
  area: [
    'Show hourly active users on a dashboard when the area above zero helps communicate the scale of bursts in traffic. An area mark can also make a quiet period stand out. When several channels overlap, separate them into multiple plots or stack their contributions when they are parts of the same total.',
    ['line', 'stackedArea', 'band']
  ],
  scatter: [
    'Put response size on x and latency on y to see which requests are unexpectedly slow. Use a series for each service when group membership matters, and label the units on both axes. Check whether one unusually large response dominates the scale before interpreting the ordinary cluster.',
    ['bubble', 'densityHeatmap', 'scatter3d']
  ],
  bubble: [
    'A delivery planning chart can place distance on x, time on y, and shipment count in circle area. Supply counts in the same unit for every series because bubbles share a size scale. Use an accessible caption that names all three quantities, and compare the marks with scatter if large circles partly cover nearby observations.',
    ['scatter', 'densityHeatmap', 'scatter3d']
  ],
  lollipop: [
    'Use a lollipop plot for a short ranking such as registrations by event. Order the category positions by the value or by the reporting order so the dots are easy to compare. When categories have long labels, put the position key in accompanying text or use a horizontal bar layout with a separate list of names.',
    ['bar', 'horizontalBar', 'dotPlot']
  ],
  band: [
    'For a demand forecast, put the day, lower prediction, and upper prediction in each row. Use the same definition of the interval throughout the range, such as a stated prediction percentage. A wider band communicates greater uncertainty at that date. Keep the actual forecast values available beside the chart when users need to act on them.',
    ['errorBar', 'line', 'rangeBar']
  ],
  stackedArea: [
    'Compare traffic sources by week when totals and proportions both change over time. Aggregate each source over the same intervals and align their x coordinates before rendering. Supply zero only when a source truly contributed nothing. Use a separate comparison if the main question is how the middle layer varies independently of the layers beneath it.',
    ['area', 'stackedBar', 'percentStackedBar']
  ],
  rangeBar: [
    'Show the daily low and high of greenhouse temperatures as a floating bar for each day. Two days can have equally long bars while reaching different absolute temperatures, so compare endpoints as well as length. Use the same coordinate positions and units for any second series, and offset its positions if the intervals need to sit side by side.',
    ['band', 'errorBar', 'candlestick']
  ],
  bar: [
    'Compare online and store orders by month with one series for each channel. Give equal month positions to both series so their bars appear next to each other. Use counts or a common numeric scale for the groups, and choose stacked bars when the combined number for each month is the main result.',
    ['horizontalBar', 'stackedBar', 'percentStackedBar']
  ],
  horizontalBar: [
    'Rank departments by the number of open requests when the measured value is easiest to scan left to right. Use category positions on the vertical axis and place the unit on the horizontal axis. Keep the same ordering in any adjacent list or caption that identifies the category behind each position.',
    ['bar', 'lollipop', 'rangeBar']
  ],
  stackedBar: [
    'Show total monthly orders and how much each sales channel contributes. Each channel uses the same month positions. Check the top of the stack for the whole and the thickness of an individual segment for its contribution. When positive and negative parts are present, read their stacks separately around zero.',
    ['bar', 'percentStackedBar', 'stackedArea']
  ],
  percentStackedBar: [
    'Compare the channel mix in months with very different order volumes. Feed raw comparable counts and let the renderer normalize each month independently. Keep the underlying totals nearby when a small month and a large month look equally tall. Add a regular stacked bar when readers need to compare both share and volume.',
    ['stackedBar', 'pie', 'stackedArea']
  ],
  histogram: [
    'To examine API latency, pass each completed request time as an observation and try a few bin counts. Large bins can merge a fast and a slow cluster. Small bins can emphasize noise in a limited sample. Use the same units and comparable bin boundaries when interpreting distributions collected under different conditions.',
    ['densityHistogram', 'ecdf', 'dotPlot']
  ],
  densityHistogram: [
    'Compare request-time distributions from services that handled different numbers of requests. Normalizing the histogram gives equal total area to each distribution, making location and spread easier to compare. Keep the sample sizes in the caption, since two similar shapes can still come from very different amounts of evidence.',
    ['histogram', 'violin', 'ecdf']
  ],
  boxPlot: [
    'Use a box plot to compare typical delivery durations and their variation across groups. A narrow box indicates that the middle half of observations is tightly clustered. Read the median and extremes alongside it. Two samples can share similar quartiles while having different clusters, which a violin or dot plot can help reveal.',
    ['violin', 'histogram', 'dotPlot']
  ],
  violin: [
    'Compare resolution times when one support queue may have two peaks, such as quick fixes and long investigations. A wide part of the violin marks higher concentration at those values. Inspect a histogram or the individual observations before treating a small secondary bump as a separate population.',
    ['boxPlot', 'densityHistogram', 'rug']
  ],
  ecdf: [
    'For a service-level target of 50 milliseconds, read the height of the curve at x = 50 to find the observed fraction that completed within the target. Compare curves at the same threshold and keep sample sizes in context. An ECDF is convenient for threshold questions because there is no bin width to choose.',
    ['histogram', 'densityHistogram', 'lorenz']
  ],
  dotPlot: [
    'A survey with integer scores from one to five works well as a stacked dot plot. Each score appears at its numeric position, with one visible dot for each response. Decide on rounding before plotting a continuous measure, and use a histogram if the values are too numerous to read as individual marks.',
    ['rug', 'histogram', 'lollipop']
  ],
  rug: [
    'Plot a small set of measurement times to reveal gaps and clusters along a single axis. A rug preserves the locations of individual observations and is especially useful when the sample is small. Identical and very close values can overlap, so use a dot plot or histogram if the count at each location is important.',
    ['dotPlot', 'histogram', 'ecdf']
  ],
  lorenz: [
    'Compare actual revenue concentration across customers with a series representing equal spending. The share of revenue always accumulates from the smallest to the largest customer value. If the curve rises slowly at first, many customers account for a small share of the total. Interpret the curve along with the population and period used to compute it.',
    ['ecdf', 'percentStackedBar', 'pie']
  ],
  errorBar: [
    'Compare average response times from several experiments while showing the uncertainty around each estimate. Calculate the error values before passing them in, and use the same statistical definition for every series. Label whether the intervals represent uncertainty of the estimate or variation in the sampled observations.',
    ['band', 'scatter', 'boxPlot']
  ],
  heatmap: [
    'Use a regular grid for a room temperature survey, with x and y locating a sensor and the third value giving the reading. Give color an explicit unit in the caption and keep the grid spacing meaningful. For a missing reading, carry the fact that the cell is missing in the source data and avoid presenting it as a genuine zero.',
    ['densityHeatmap', 'contour', 'surface3d']
  ],
  densityHeatmap: [
    'Plot session duration against events per session when thousands of observations make scatter points overlap. The densest cells show where the most sessions occurred, while an isolated point may fall in a low-count cell. Compare the result at several bin counts before concluding that small groups are meaningful.',
    ['heatmap', 'scatter', 'quiver']
  ],
  contour: [
    'Use a contour for a sampled elevation or pressure field when the reader wants to follow equal-value boundaries. Assign the first grid sample a known origin and calculate the spacing in the same units as the axes. A set of well-spaced levels gives a clearer view than many overlapping contours.',
    ['heatmap', 'surface3d', 'wireframe3d']
  ],
  quiver: [
    'Use one arrow per grid location to show local flow in a ventilation study. Convert velocity components to displayed displacements using the same factor throughout the chart. Keep the factor in the caption so readers know what an arrow length means. A heatmap can provide a companion view of speed alone.',
    ['heatmap', 'contour', 'scatter']
  ],
  smith: [
    'For a frequency sweep, normalize resistance and reactance using the same reference impedance and order the points by frequency. The plotted trace shows how the reflection coefficient changes along the sweep. Identify frequency endpoints in the surrounding explanation so the direction of travel through the trace is clear.',
    ['polar', 'line', 'scatter']
  ],
  pie: [
    'Show the device mix of a single reporting period, making one slice for each mutually exclusive category. Verify that the categories cover the same total and give each a recognizable label. Use a bar chart when readers need to rank several shares with only small differences.',
    ['donut', 'percentStackedBar', 'bar']
  ],
  donut: [
    'Summarize the distribution of monthly spending with the total in the middle and the categories around it. Use one currency and keep insignificant groups together only when the combined category has a clear meaning. For month-by-month comparisons of share, a 100% stacked bar makes changes easier to compare across the same scale.',
    ['pie', 'percentStackedBar', 'gauge']
  ],
  radar: [
    'Compare two service profiles across speed, reliability, cost, and support scores. Convert each measure to a comparable scale and choose a direction where a larger value consistently means the same thing. Keep the axis order fixed when the profile is repeated across pages. Use a table when the individual scores must be read precisely.',
    ['polar', 'scatter', 'bar']
  ],
  polar: [
    'Show radial sensor readings as measurements by bearing. Convert degrees to radians when preparing the data and use the same angle convention throughout the series. Keep points in sweep order if the trace is intended to show a continuous path. Explain what the radius represents and where the reference direction lies.',
    ['radar', 'smith', 'scatter']
  ],
  gauge: [
    'Show a current tank level, temperature, or throughput reading within an operating range. Use the real bounds and include the unit so the reader can distinguish absolute values from percentages. A gauge works for a quick status check. A line chart gives the history needed to see whether the reading is moving toward a limit.',
    ['line', 'donut', 'rangeBar']
  ],
  candlestick: [
    'Plot fixed trading sessions as open, high, low, and close values at sequential positions. Read the body to compare opening and closing prices and the wick for the full interval range. Keep the market, currency, and interval visible, and take care comparing prices before and after a split or other adjustment.',
    ['rangeBar', 'line', 'waterfall']
  ],
  waterfall: [
    'Explain a budget change by starting with the initial balance and passing each increase or decrease in order. The next bar starts from the prior running result. To show a final result, summarize it separately instead of passing the closing balance as an additional change and counting it twice.',
    ['bar', 'stackedBar', 'step']
  ],
  line3d: [
    'Use a 3D line for an ordered trajectory such as a tracked object’s position over time. Sort the input by sample order and keep all three axes in clear units. Rotate the plot to inspect a turn whose shape is compressed in the default projection. Use a surface when the data covers a full two-dimensional grid.',
    ['scatter3d', 'line', 'surface3d']
  ],
  scatter3d: [
    'Plot three measured attributes for each observation when each axis carries information, such as the location of sensors in a building. Use a named series for each sensor group. Rotate to check whether an apparent cluster is simply a projection overlap, and supply a 2D view if depth is difficult to interpret in the available space.',
    ['line3d', 'scatter', 'bubble']
  ],
  bar3d: [
    'Show a count at each pair of grid positions, such as requests by weekday and hour. Keep the base coordinates evenly spaced enough to distinguish adjacent bars. Rotate the chart to inspect rows hidden by tall foreground bars, or use a heatmap when the grid is dense and exact comparisons are more important than perspective.',
    ['heatmap', 'bar', 'surface3d']
  ],
  wireframe3d: [
    'Use a wireframe to see the structure of a sampled surface such as an elevation grid. Align x and y rows with the data collection geometry and verify row-major order using a small known sample before loading the full dataset. Rotate the mesh to distinguish a real ridge from overlapping grid lines.',
    ['surface3d', 'contour', 'line3d']
  ],
  surface3d: [
    'Show a temperature or elevation field using a scalar height at each grid coordinate. Test the row order on an asymmetric sample, since a symmetric surface can hide a transposed grid. Use vertical units in zLabel and rotate the view when a peak or low point is hidden behind the surface from the default angle.',
    ['wireframe3d', 'contour', 'heatmap']
  ]
} satisfies Record<NChartType, ChartApplication>;
