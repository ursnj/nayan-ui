import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import enginePackage from 'nayan-ui/package.json';
import { componentAttributeNames, componentAttributeNotes } from '../src/services/ui/component-attribute-names';
import { componentReferences } from '../src/services/ui/component-reference';

type ReferenceModule = (typeof componentReferences)[number]['module'] | 'charts';
type Platform = 'web' | 'native';
type ExportTypes = { browser?: { types?: string }; 'react-native'?: { types?: string }; types?: string };

const engine = new URL('../../nayan-ui/', import.meta.url);
const output = new URL('../src/services/ui/component-attributes.json', import.meta.url);
const packageExports = enginePackage.exports as Record<string, ExportTypes>;
const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
const declarationsRoot = fileURLToPath(new URL('lib/', engine));

const entryPaths = (platform: Platform) => new Map(
  [...new Set<ReferenceModule>([...componentReferences.map(({ module }) => module), 'charts'])].map((module) => {
    const entry = packageExports[`./${module}`];
    const path = platform === 'native' ? entry?.['react-native']?.types : entry?.browser?.types ?? entry?.types;
    if (!path) throw new Error(`No public ${platform} type declarations for nayan-ui/${module}`);
    return [module, fileURLToPath(new URL(path, engine))];
  })
);
const webEntries = entryPaths('web');
const nativeEntries = entryPaths('native');
const program = ts.createProgram([...webEntries.values(), ...nativeEntries.values()], {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  skipLibCheck: true,
  types: []
});
const checker = program.getTypeChecker();

function moduleExports(entries: Map<ReferenceModule, string>, platform: Platform) {
  return new Map([...entries].map(([module, path]) => {
    const file = program.getSourceFile(path);
    const symbol = file && checker.getSymbolAtLocation(file);
    if (!symbol) throw new Error(`Build the nayan-ui ${platform} declarations before generating the ${module} reference.`);
    return [module, new Map(checker.getExportsOfModule(symbol).map((item) => [
      item.name,
      item.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(item) : item
    ]))];
  }));
}

interface Attribute {
  name: string;
  type: string;
  required: boolean;
  details?: string;
  defaultValue?: string;
}

type AttributeNote = Partial<Pick<Attribute, 'type' | 'details' | 'defaultValue'>>;

interface ComponentApi {
  props: number[];
  methods: number[];
  value: number[];
}

interface ChartApi {
  props: number[];
  config: number[];
  data: number[];
}

function describe(symbol: ts.Symbol, location: ts.Node): Attribute {
  const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0] ?? location;
  const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
  const optionalParameter = ts.isParameter(declaration) && (declaration.questionToken || declaration.initializer);
  const required = !(symbol.flags & ts.SymbolFlags.Optional) && !optionalParameter;
  const docs = ts.displayPartsToString(symbol.getDocumentationComment(checker));
  const tags = symbol.getJsDocTags(checker);
  const defaultValue = tags.find(({ name }) => name === 'default' || name === 'defaultValue');
  const deprecated = tags.find(({ name }) => name === 'deprecated');
  const details = [docs, deprecated && `Deprecated. ${ts.displayPartsToString(deprecated.text)}`.trim()].filter(Boolean).join(' ');
  const printed = checker.typeToString(type, declaration, flags);
  return {
    name: symbol.name,
    type: required ? printed : printed.replace(/^undefined \| | \| undefined$/g, ''),
    required,
    ...(details && { details }),
    ...(defaultValue?.text && { defaultValue: ts.displayPartsToString(defaultValue.text) })
  };
}

const attributes: Attribute[] = [];
const rowIds = new Map<string, number>();

function addRow(row: Attribute) {
  const key = JSON.stringify(row);
  const existing = rowIds.get(key);
  if (existing !== undefined) return existing;
  const id = attributes.push(row) - 1;
  rowIds.set(key, id);
  return id;
}

function rows(symbols: readonly ts.Symbol[], location: ts.Node, notes?: Record<string, AttributeNote>) {
  return symbols.map((symbol) => addRow({ ...describe(symbol, location), ...notes?.[symbol.name] }));
}

type ModuleExports = ReturnType<typeof moduleExports>;

function componentApis(modules: ModuleExports, platform: Platform) {
  const sharedProps = modules.get('components')!.get('ComponentProps')!;
  const shared = new Set(checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(sharedProps)).map((prop) => prop.declarations?.[0]));
  const isEngineMember = (prop: ts.Symbol) => prop.declarations?.some((node) => node.getSourceFile().fileName.startsWith(declarationsRoot));
  const components: Record<string, ComponentApi> = {};

  for (const { symbol: name, module } of componentReferences) {
    if (components[name]) continue;
    const symbol = modules.get(module)!.get(name);
    const declaration = symbol?.valueDeclaration ?? symbol?.declarations?.[0];
    if (!symbol || !declaration) throw new Error(`Missing public export nayan-ui/${module}#${name} (${platform})`);
    const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
    // React ComponentType can be a union of constructors and callable components.
    const members = type.isUnion() ? type.types : [type];
    // Prefer the general overload when it shares a prop with a specialized one.
    const signatures = members.flatMap((member) => member.getCallSignatures())
      .reverse()
      .sort((first, second) => (first.typeParameters?.length ?? 0) - (second.typeParameters?.length ?? 0));
    const props = new Map<string, ts.Symbol>();
    const hook = name.startsWith('use');

    for (const signature of signatures) {
      const parameters = signature.getParameters();
      const properties = hook
        ? parameters
        : parameters[0] ? checker.getTypeOfSymbolAtLocation(parameters[0], declaration).getProperties() : [];
      for (const property of properties) {
        if (!props.has(property.name)) props.set(property.name, property);
      }
    }

    const names = componentAttributeNames[name];
    const selected = names
      ? names.flatMap((prop) => {
          const field = props.get(prop);
          return field ? [field] : [];
        })
      : [...props.values()].filter((prop) => hook || (isEngineMember(prop) && !shared.has(prop.declarations?.[0])))
          .sort((a, b) => a.name.localeCompare(b.name, 'en'));
    components[name] = {
      props: rows(selected, declaration, componentAttributeNotes[name]),
      methods: rows(type.getProperties().filter(isEngineMember), declaration),
      value: rows(hook ? signatures[0]?.getReturnType().getProperties() ?? [] : [], declaration)
    };
  }
  return components;
}

const chartConfigNotes: Record<string, AttributeNote> = {
  type: { details: 'Selects this chart type and the matching data shape.' },
  xLabel: { details: 'Label for the x-axis, including its unit when applicable.' },
  yLabel: { details: 'Label for the y-axis, including its unit when applicable.' },
  zLabel: { details: 'Label for the depth or height axis, including its unit when applicable.' },
  showLegend: { defaultValue: 'Multiple series', details: 'Controls whether the series key is visible.' },
  showGrid: { defaultValue: 'true', details: 'Controls grid visibility.' },
  bins: { defaultValue: '12', details: 'Number of bins as a whole number. The renderer clamps it to 2–96.' },
  labels: { details: 'Names of the radar axes in data order. Supply at least three.' },
  origin: { defaultValue: '[0, 0]', details: 'Coordinates of the first contour grid sample.' },
  step: { defaultValue: '[1, 1]', details: 'Horizontal and vertical spacing between contour grid samples.' }
};

const chartDataNotes: Record<string, AttributeNote> = {
  name: { details: 'Display name for this series, slice, or reading.' },
  color: { defaultValue: 'Theme palette' },
  grid: { details: 'Scalar values in a rectangular grid of at least two rows and two columns.' },
  series: { details: 'Named contour levels to trace over the grid.' },
  points: { details: 'Numeric tuples in the order shown in the type.' },
  errors: { details: 'One non-negative error magnitude per point.' },
  values: { details: 'Numeric samples or axis values for the series.' },
  value: { details: 'Numeric value for the slice or gauge reading.' },
  min: { details: 'Lower bound of the gauge range.' },
  max: { details: 'Upper bound of the gauge range. Must exceed min.' },
  level: { details: 'Scalar value traced by this contour.' },
  x: { details: 'Grid x coordinates in strictly increasing order.' },
  y: { details: 'Grid y coordinates in strictly increasing order.' },
  z: { details: 'One height per grid cell, in row-major order with one row per y coordinate.' }
};

function chartApis(modules: ModuleExports) {
  const exports = modules.get('charts')!;
  const symbol = exports.get('NChartProps')!;
  const location = symbol.declarations![0]!;
  const union = checker.getDeclaredTypeOfSymbol(symbol);
  if (!union.isUnion()) throw new Error('Expected NChartProps to describe the supported chart types.');
  const typeOf = (field: ts.Symbol) => checker.getTypeOfSymbolAtLocation(field, location);
  const propertyType = (type: ts.Type, name: string) => {
    const field = type.getProperty(name);
    return field && typeOf(field);
  };
  const tupleType = (type: ts.Type) => checker.typeToString(type, location, flags | ts.TypeFormatFlags.InTypeAlias);
  const apis: Record<string, ChartApi> = {};

  for (const props of union.types) {
    const config = propertyType(props, 'config');
    const discriminator = config?.getProperty('type');
    const type = discriminator && typeOf(discriminator);
    // Legacy prop shapes do not have a string literal in config.type.
    if (!config || !discriminator || !type?.isStringLiteral()) continue;
    const kind = type.value;
    const data = propertyType(props, 'data')!;
    const series = propertyType(data, 'series');
    const item = checker.getIndexTypeOfType(series ?? data, ts.IndexKind.Number);
    if (!item || apis[kind]) throw new Error(`Could not resolve unique series fields for NChart ${kind}.`);

    const radial = ['pie', 'donut', 'radar', 'gauge'].includes(kind);
    const configRows = [discriminator, ...config.getProperties().filter((field) => field !== discriminator)].map((field) => {
      const row = { ...describe(field, location), ...chartConfigNotes[field.name] };
      const defined = checker.getNonNullableType(typeOf(field));
      if (checker.isTupleType(defined)) row.type = tupleType(defined);
      if (radial && ['xLabel', 'yLabel', 'showGrid'].includes(field.name)) {
        delete row.defaultValue;
        row.details = kind === 'radar' && field.name !== 'showGrid'
          ? 'Radar axes are named with labels.'
          : 'This chart draws its own layout without Cartesian axes or grid lines.';
      }
      return addRow(row);
    });

    const seriesRows = item.getProperties().map((field) => {
      const row = { ...describe(field, location), ...chartDataNotes[field.name] };
      if (series) row.name = `series[].${field.name}`;
      const element = checker.getIndexTypeOfType(typeOf(field), ts.IndexKind.Number);
      if (element && checker.isTupleType(element)) row.type = `readonly (${tupleType(element)})[]`;
      return addRow(row);
    });
    const dataRows = series ? rows(data.getProperties(), location, chartDataNotes) : [];
    apis[kind] = {
      props: rows(componentAttributeNames.NChart!.map((name) => props.getProperty(name)!), location, {
        data: { type: `NChartData<'${kind}'>`, details: 'Chart data in the shape listed under Data format.' },
        config: { type: `NChartConfig<'${kind}'>`, details: 'Rendering options listed under Configuration.' },
        width: { defaultValue: 'Available width', details: 'Chart width in logical pixels.' },
        height: { defaultValue: '240', details: 'Chart height in logical pixels.' },
        className: { details: 'Engine style classes for the chart host.' },
        style: { details: 'Layout and styling for the chart host.' },
        id: { details: 'Identifier for the chart host.' },
        testID: { details: 'Identifier for automated tests.' },
        accessibilityLabel: { details: 'Accessible summary of what the chart shows.' }
      }),
      config: configRows,
      data: [...dataRows, ...seriesRows]
    };
  }

  const supported = checker.getDeclaredTypeOfSymbol(exports.get('NChartType')!);
  const chartTypes = supported.isUnion() ? supported.types : [supported];
  if (chartTypes.length !== Object.keys(apis).length || chartTypes.some((type) => !type.isStringLiteral() || !apis[type.value])) {
    throw new Error('The generated chart attributes must cover every public NChartType.');
  }
  return apis;
}

const webModules = moduleExports(webEntries, 'web');
const nativeModules = moduleExports(nativeEntries, 'native');
const web = componentApis(webModules, 'web');
const native = componentApis(nativeModules, 'native');
for (const [name, props] of Object.entries(componentAttributeNames)) {
  const documented = new Set([...web[name]!.props, ...native[name]!.props].map((id) => attributes[id]!.name));
  for (const prop of props) {
    if (!documented.has(prop)) throw new Error(`Unknown documented attribute ${name}.${prop}`);
  }
}
const nativeAlternatives = Object.entries(native).filter(([name, api]) => JSON.stringify(web[name]) !== JSON.stringify(api));
const charts = chartApis(webModules);
if (JSON.stringify(charts) !== JSON.stringify(chartApis(nativeModules))) {
  throw new Error('Chart attribute tables require the same API for React and React Native.');
}
const serializeApis = (entries: [string, ComponentApi | ChartApi][]) => entries.map(([name, api]) => `    ${JSON.stringify(name)}: ${JSON.stringify(api)}`).join(',\n');
const json = [
  '{',
  '  "attributes": [',
  attributes.map((row) => `    ${JSON.stringify(row)}`).join(',\n'),
  '  ],',
  '  "components": {',
  serializeApis(Object.entries(web)),
  '  },',
  '  "native": {',
  serializeApis(nativeAlternatives),
  '  },',
  '  "charts": {',
  serializeApis(Object.entries(charts)),
  '  }',
  '}',
  ''
].join('\n');

if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== json) throw new Error('Component attributes have changed. Run bun run reference:generate.');
} else {
  writeFileSync(output, json);
}
console.log(`Checked ${Object.keys(web).length} component and hook APIs for React and React Native.`);
