import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import * as engineComponents from 'nayan-ui/components';
import enginePackage from 'nayan-ui/package.json';
import { chartEntries, chartExampleCode } from '@/components/reference/chart-reference';
import { componentPreview } from '@/components/ui/ComponentExamples';
import { additionalExample } from '@/components/ui/previews/AdditionalExamples';
import { componentReferences, legacyComponentAlternatives } from './component-reference';
import { standaloneExamples } from './component-examples';
import { moduleReferences } from './module-reference';
import componentAttributes from './component-attributes.json';

test('the reference covers the component exports and public engine entry points', () => {
  expect(Object.keys(engineComponents).sort()).toEqual(
    [...new Set(componentReferences.filter(({ module }) => module === 'components').map(({ symbol }) => symbol))].sort()
  );
  // The package README documents the Node-only MCP entry alongside the CLI.
  expect([...moduleReferences.map(({ entry }) => entry), '.', './components', './modules', './mcp'].sort()).toEqual(
    Object.keys(enginePackage.exports).sort()
  );

  const entries = [...componentReferences, ...moduleReferences];
  const paths = entries.map(({ path }) => path);
  expect(new Set(paths).size).toBe(paths.length);
  expect(componentReferences.every(({ path, slug }) => path === `/components/${slug}`)).toBe(true);
  expect(moduleReferences.every(({ path, slug }) => path === `/modules/${slug}`)).toBe(true);
  const legacyEntries = entries.filter(({ slug }) => slug !== 'games' && slug !== 'charts');
  expect(new Set(legacyEntries.map(({ slug }) => slug)).size).toBe(legacyEntries.length);
  for (const { slug } of legacyEntries) {
    expect(existsSync(new URL(`../../app/${slug}`, import.meta.url)), slug).toBe(false);
  }
});

test('the Code preview and its example pass the command to the engine renderer', () => {
  const preview = componentPreview('code');
  expect(preview?.render).toMatchObject({ props: { code: 'bun add nayan-ui' } });
  expect(preview?.source).toContain('code={"bun add nayan-ui"}');
});

test('the Icon previews use named icons in their live views and editable examples', () => {
  const preview = componentPreview('icon');
  expect(preview?.render).toMatchObject({ props: { name: 'circle-check' } });
  for (const example of [preview, additionalExample('icon')]) {
    expect(example?.source).toContain('<NIcon name={"circle-check"}');
    expect(example?.source).not.toContain('paths=');
  }
});

test('every component reference has public attributes, methods or a hook return value', () => {
  const { attributes, components } = componentAttributes;
  expect(Object.keys(components).sort()).toEqual([...new Set(componentReferences.map(({ symbol }) => symbol))].sort());
  for (const [name, api] of Object.entries(components)) {
    const ids = [...api.props, ...api.methods, ...api.value];
    expect(ids.length, name).toBeGreaterThan(0);
    expect(ids.every((id) => attributes[id]?.type), name).toBe(true);
  }
  const imageProps = components.NImage.props.map((id) => attributes[id]?.name);
  expect(components.NButton.props.map((id) => attributes[id]?.name)).toEqual([
    'disabled', 'className', 'isOutline', 'isLoading', 'loadingText', 'leftIcon', 'rightIcon', 'children', 'onPress'
  ]);
  expect(components.NInput.props.map((id) => attributes[id]).find((prop) => prop?.name === 'type')).toMatchObject({
    type: 'string',
    required: false
  });
  expect(imageProps).toContain('fallbackSource');
  expect(imageProps).toContain('onLoad');
  expect(components.GameView.props.some((id) => attributes[id]?.name === 'source' && attributes[id]?.required)).toBe(true);
  expect(componentAttributes.native.VideoPlayer.props.some((id) =>
    attributes[id]?.name === 'source' && attributes[id]?.type.includes('number')
  )).toBe(true);
});

test('buttons and alerts render the documented content slots in browser HTML', async () => {
  const engine = new URL('../../../../nayan-ui/', import.meta.url);
  const browser = await import(new URL(enginePackage.exports['./components'].browser.default, engine).href) as typeof engineComponents;
  const render = (node: ReactElement) => renderToStaticMarkup(createElement(browser.NPlatformView, null, node));
  const pending = render(createElement(browser.NButton, { isLoading: true, loadingText: 'Saving' }, 'Save'));
  expect(pending).toContain('disabled=""');
  expect(pending).toContain('aria-busy="true"');
  expect(pending).toContain('>Saving</button>');

  const button = render(createElement(browser.NButton, {
    leftIcon: createElement('span', null, 'Before'),
    rightIcon: createElement('span', null, 'After')
  }, 'Continue'));
  expect(button).toContain('<span>Before</span>Continue<span>After</span>');

  const alert = render(createElement(browser.NAlert, {
    type: 'success',
    title: 'Saved',
    message: 'Your draft was saved.',
    onClose() {},
    actions: createElement('span', null, 'Undo'),
    titleClassName: 'custom-title'
  }));
  expect(alert).toContain('custom-title');
  expect(alert).toContain('aria-label="Dismiss saved alert"');
  expect(alert).toContain('>Undo</span>');
  expect(alert.split('Your draft was saved.')).toHaveLength(2);
});

test('each reference entry has valid example code for the built engine package', () => {
  const examples: [string, string][] = [];
  for (const { slug, symbol } of componentReferences) {
    const preview = componentPreview(slug);
    expect(preview?.render, slug).toBeTruthy();
    expect(preview?.source, slug).toContain(symbol);
    examples.push([`${slug}.tsx`, preview!.source]);
    const additional = additionalExample(slug);
    expect(additional?.render, slug).toBeTruthy();
    expect(additional?.source, slug).toContain(symbol);
    expect(additional?.source, slug).not.toBe(preview!.source);
    examples.push([`${slug}-additional.tsx`, additional!.source]);
  }
  for (const [slug, alternative] of Object.entries(legacyComponentAlternatives)) {
    const preview = componentPreview(slug);
    expect(
      componentReferences.some((entry) => entry.slug === alternative),
      slug
    ).toBe(true);
    expect(preview?.render, slug).toBeTruthy();
    expect(preview?.source, slug).toContain('nayan-ui/components');
    examples.push([`legacy-${slug}.tsx`, preview!.source]);
    const additional = additionalExample(slug);
    expect(additional?.render, slug).toBeTruthy();
    expect(additional?.source, slug).not.toBe(preview!.source);
    examples.push([`legacy-${slug}-additional.tsx`, additional!.source]);
  }
  for (const { entry, slug, code, filename, variations } of moduleReferences) {
    if (!entry.includes('*') && entry !== './app.plugin.js') expect(code, slug).toContain(`nayan-ui/${entry.slice(2)}`);
    examples.push([filename ?? `${slug}.tsx`, code]);
    expect(variations.length, slug).toBeGreaterThan(0);
    for (const [index, variation] of variations.entries()) {
      expect(variation.code, slug).not.toBe(code);
      examples.push([`${slug}-variation-${index + 1}-${variation.filename ?? 'Example.tsx'}`, variation.code]);
    }
  }
  for (const [slug, { code }] of Object.entries(standaloneExamples)) {
    examples.push([`standalone-${slug}.tsx`, code]);
  }
  expect(exampleDiagnostics(examples)).toBe('');
}, 15_000);

test('AnimationView and Joystick reference examples accept React Native props', () => {
  const source = new URL('../../../../nayan-ui/src/', import.meta.url).pathname;
  const examples: [string, string][] = [
    ['animation-view.tsx', standaloneExamples['animation-view'].code],
    ['joystick.tsx', standaloneExamples.joystick.code]
  ];
  expect(
    exampleDiagnostics(examples, {
      customConditions: ['react-native'],
      types: ['node'],
      paths: {
        'nayan-ui': [join(source, 'index.ts')],
        'nayan-ui/animations': [join(source, 'animations/index.ts')],
        'nayan-ui/components': [join(source, 'components/index.ts')],
        'nayan-ui/games': [join(source, 'games/index.ts')]
      }
    })
  ).toBe('');
}, 15_000);

test('WASM runtime reference examples use shipped TypeScript declarations', () => {
  const runtime = moduleReferences.find(({ slug }) => slug === 'wasm-runtime')!;
  const examples: [string, string][] = [
    ['wasm-runtime.ts', runtime.code],
    ...runtime.variations.map(({ code }, index): [string, string] => [`wasm-runtime-${index}.ts`, code])
  ];
  expect(exampleDiagnostics(examples, { allowJs: false })).toBe('');
}, 15_000);

test('all chart examples use the typed public data and config API', () => {
  const examples: [string, string][] = chartEntries.map((entry) => [`chart-${entry.slug}.tsx`, chartExampleCode(entry)]);
  examples.push(['chart-type-errors.tsx', `import { NChart, type NChartConfig, type NChartData } from 'nayan-ui/charts';

const barData: NChartData<'bar'> = [{ name: 'Orders', points: [[1, 12]] }];
const gaugeConfig: NChartConfig<'gauge'> = { type: 'gauge' };
// @ts-expect-error Gauge config requires gauge data.
export const mismatched = <NChart config={gaugeConfig} data={barData} />;
// @ts-expect-error Radar config requires labels.
export const missingLabels: NChartConfig<'radar'> = { type: 'radar' };
// @ts-expect-error Candles require x, open, high, low, and close.
export const incompleteCandle: NChartData<'candlestick'> = [{ name: 'Price', points: [[1, 15, 18, 12]] }];
// @ts-expect-error Bins belong to histogram and density chart configs.
export const invalidOption: NChartConfig<'line'> = { type: 'line', bins: 10 };`]);
  expect(exampleDiagnostics(examples)).toBe('');
}, 15_000);

test('every chart guide has attributes for its own data and config', () => {
  const { attributes, charts } = componentAttributes;
  expect(Object.keys(charts).sort()).toEqual(chartEntries.map(({ type }) => type).sort());
  const field = (ids: number[], name: string) => ids.map((id) => attributes[id]).find((row) => row?.name === name);

  for (const { type } of chartEntries) {
    const { props, config, data } = charts[type];
    expect([...props, ...config, ...data].every((id) => attributes[id]?.type), type).toBe(true);
    expect(field(props, 'data')).toMatchObject({ required: true, type: `NChartData<'${type}'>` });
    expect(field(props, 'config')).toMatchObject({ required: true, type: `NChartConfig<'${type}'>` });
    expect(field(config, 'type')).toMatchObject({ required: true, type: JSON.stringify(type) });
  }
  expect(field(charts.radar.config, 'labels')).toMatchObject({ required: true });
  expect(field(charts.histogram.config, 'bins')).toMatchObject({ defaultValue: '12' });
  expect(field(charts.bar.config, 'bins')).toBeUndefined();
  expect(field(charts.contour.data, 'grid')).toMatchObject({ required: true });
  expect(field(charts.contour.data, 'series[].level')).toMatchObject({ required: true, type: 'number' });
  expect(field(charts.candlestick.data, 'points')?.type).toContain('[x: number, open: number, high: number, low: number, close: number]');
  expect(field(charts.surface3d.data, 'z')).toMatchObject({ required: true, type: 'readonly number[]' });
});

function exampleDiagnostics(examples: [string, string][], overrides: ts.CompilerOptions = {}) {
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    allowJs: true,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: [],
    ...overrides
  };
  const root = new URL('../../../', import.meta.url).pathname;
  const sources = new Map(examples.map(([file, code]) => [join(root, `reference-example-${file}`), code]));
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (name, ...args) => {
    const code = sources.get(name);
    return code === undefined ? getSourceFile(name, ...args) : ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true);
  };
  const program = ts.createProgram([...sources.keys()], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  return ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: () => root,
    getCanonicalFileName: (file) => file,
    getNewLine: () => '\n'
  });
}
