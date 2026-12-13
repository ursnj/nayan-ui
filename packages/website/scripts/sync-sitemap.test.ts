import { afterEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { chartEntries } from '../src/components/reference/chart-reference';
import { componentReferences } from '../src/services/ui/component-reference';
import { moduleReferences } from '../src/services/ui/module-reference';
import {
  findReferenceTag, referenceTopics, taggedComponents, taggedGameEngine, taggedGames, taggedModules,
  taggedVideoEditor, tagsForReference
} from '../src/services/ui/reference-tags';
import { toolsSidebarItems } from '../src/services/Utils';
import { findToolGuide, toolGuides } from '../src/services/tool-guides';
import { buildToolArticleSchema, buildToolPageMetadata } from '../src/services/tool-seo';
import { allToolTopics, tagsForToolPath, toolTopicForTags, toolTopics, toolWorkflowTopicsForTags } from '../src/services/tool-topics';
import { MINIMUM_PAGE_TAGS } from '../src/services/page-tags';
import { SITE_URL, buildPageMetadata, seoBannerImage } from '../src/services/seo';
import { canonicalPageAliases, canonicalPagePath } from '../src/services/site-routes';
import { tagAliasDestination } from '../src/proxy';
import { collectPublicPaths, renderSitemap } from './sync-sitemap';

const fixtures: string[] = [];
function fixture(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'nayan-sitemap-'));
  fixtures.push(root);
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return root;
}
afterEach(() => {
  for (const root of fixtures.splice(0)) rmSync(root, { recursive: true, force: true });
});

test('new example pages are discovered without listing them manually; private and noindex pages stay out', () => {
  const root = fixture({
    'page.tsx': 'export default function Home() {}',
    'game-engine/examples/new-example/page.tsx': 'export default function Example() {}',
    '(public)/about/page.tsx': 'export default function About() {}',
    'logo-preview/player/page.tsx': 'export const metadata = { robots: { index: false } };',
    'hidden/layout.tsx': 'export const metadata = { robots: { index: false } };',
    'hidden/deep/page.tsx': 'export default function Hidden() {}',
    '_private/page.tsx': 'export default function Private() {}',
    '@panel/page.tsx': 'export default function Panel() {}',
    'api/data/route.ts': 'export function GET() {}'
  });
  expect(collectPublicPaths(root)).toEqual(['/', '/about', '/game-engine/examples/new-example']);
});

test('the sitemap lists curated topics and leaves legacy tag URLs available as aliases', () => {
  const root = fixture({
    'components/button/page.tsx': 'export default function Button() {}',
    'components/input/page.tsx': 'export default function Input() {}',
    'modules/games/page.tsx': 'export default function GameModule() {}',
    'tags/[tag]/page.tsx': 'export default function Tag() {}',
    'react/tags/[tag]/page.tsx': 'export default function Tag() {}',
    'tools/tags/[tag]/page.tsx': 'export default function Tag() {}'
  });
  const paths = collectPublicPaths(root);
  expect(paths.filter((path) => path.includes('/tags/'))).toEqual([
    '/tags/accessible-interfaces', '/tags/forms', '/tags/react-components', '/tags/react-native-components'
  ]);
  expect(tagAliasDestination('/tags/react-button')).toBe('/components/button');
  expect(tagAliasDestination('/react/tags/react-button/')).toBe('/react/button');
  expect(tagAliasDestination('/react-native/tags/react-native-accordion')).toBe('/react-native/accordion');
  expect(tagAliasDestination('/tools/tags/merge-pdf')).toBe('/tools/merge-pdf');
  expect(tagAliasDestination('/tags/forms')).toBeUndefined();
  expect(tagAliasDestination('/tags/react-charts')).toBeUndefined();
  expect(tagAliasDestination('/tags/react-area-chart')).toBe('/charts/area');
  expect(tagAliasDestination('/tags/react-native-area-chart')).toBe('/charts/area');
  expect(tagAliasDestination('/tools/tags/missing-tag')).toBeUndefined();
  expect(tagAliasDestination('/tags/bad%ZZ')).toBeUndefined();
});

test('every engine reference has a topic and both platform docs share the same component tags', () => {
  const topics = new Set(referenceTopics.map(({ sku }) => sku));
  for (const { path } of taggedComponents) {
    const tags = tagsForReference(path);
    expect(tags.filter(({ sku }) => topics.has(sku)).length, path).toBeGreaterThanOrEqual(2);
    for (const { sku } of tags.filter((tag) => !tag.href && !topics.has(tag.sku))) {
      expect(tagAliasDestination(`/tags/${sku}`), sku).toBe(path);
    }
    expect(new Set(tags.map(({ sku }) => sku)).size).toBe(tags.length);
  }
  for (const { path } of moduleReferences) {
    const tags = tagsForReference(path);
    expect(tags.some(({ sku }) => topics.has(sku))).toBe(true);
    expect(new Set(tags.map(({ sku }) => sku)).size).toBe(tags.length);
  }
  const buttonTags = tagsForReference('/components/button');
  expect(tagsForReference('/react/button')).toEqual(buttonTags);
  expect(tagsForReference('/react-native/button')).toEqual(buttonTags);
  expect(buttonTags.map(({ sku }) => sku)).toEqual(expect.arrayContaining(['forms', 'actions']));
  for (const { slug, path, platforms } of componentReferences) {
    const tags = tagsForReference(path).map(({ sku }) => sku);
    expect(tags.includes(`react-${slug}`), path).toBe(platforms.some((platform) => platform === 'web'));
    expect(tags.includes(`react-native-${slug}`), path).toBe(platforms.some((platform) => platform === 'ios' || platform === 'android'));
  }
  expect(findReferenceTag('game-development')?.entries.map(({ path }) => path)).toEqual(
    expect.arrayContaining(['/components/game-view', '/modules/games'])
  );
});

test('each chart has platform tags that resolve to its guide and collections', () => {
  const paths = new Set(collectPublicPaths());
  for (const { path, slug } of chartEntries) {
    const tags = tagsForReference(path);
    const exactAliases = [`react-${slug}-chart`, `react-native-${slug}-chart`];
    expect(tags.map(({ sku }) => sku), path).toEqual(expect.arrayContaining([
      'data-visualization', 'react-charts', 'react-native-charts', ...exactAliases
    ]));
    for (const sku of exactAliases) {
      expect(tagAliasDestination(`/tags/${sku}`), sku).toBe(path);
      expect(paths.has(`/tags/${sku}`), sku).toBe(false);
    }
    for (const { sku } of tags.filter((tag) => !tag.href && !exactAliases.includes(tag.sku))) {
      expect(paths.has(`/tags/${sku}`), sku).toBe(true);
      expect(findReferenceTag(sku)?.entries.some((entry) => entry.kind === 'chart' && entry.path === path), path).toBe(true);
    }
  }
});

test('game guides, playable games, and video editor pages have indexed topic links', () => {
  const paths = new Set(collectPublicPaths());
  for (const { path } of [...taggedGameEngine, ...taggedGames, ...taggedVideoEditor]) {
    expect(paths.has(canonicalPagePath(path)), path).toBe(true);
    const topics = tagsForReference(path).filter(({ sku }) => paths.has(`/tags/${sku}`));
    expect(topics.length, path).toBeGreaterThan(0);
    for (const { sku } of topics) {
      expect(findReferenceTag(sku)?.entries.some((entry) => entry.path === path), sku).toBe(true);
    }
  }
  expect(tagsForReference('/games/block-blast').map(({ sku }) => sku)).toContain('puzzle-games');
  expect(tagAliasDestination('/tags/green-screen-editing')).toBe('/video-editor');
});

test('module platform tags respect documented platform support', () => {
  for (const { slug, path, platforms } of moduleReferences) {
    const tags = tagsForReference(path).map(({ sku }) => sku);
    const supportsWeb = platforms.some((platform) => platform === 'web');
    const supportsNative = platforms.some((platform) => platform === 'ios' || platform === 'android');
    expect(tags.includes('react-modules'), path).toBe(supportsWeb);
    expect(tags.includes('react-native-modules'), path).toBe(supportsNative);
    if (supportsWeb) expect(tagAliasDestination(`/tags/react-${slug}-module`)).toBe(path);
    if (supportsNative) expect(tagAliasDestination(`/tags/react-native-${slug}-module`)).toBe(path);
  }
  expect(findReferenceTag('react-modules')?.entries.every(({ kind }) => kind === 'module')).toBe(true);
  expect(findReferenceTag('react-native-modules')?.entries.every(({ kind }) => kind === 'module')).toBe(true);
  expect(taggedModules.every(({ path }) => tagsForReference(path).length > 1)).toBe(true);
});

test('each listed catalog and detail page has at least 20 distinct tags', () => {
  const paths = collectPublicPaths().filter((path) => /^\/(components|modules|charts|game-engine|games|video-editor|tools)(\/|$)/.test(path));

  for (const path of paths) {
    const tags = path.startsWith('/tools') ? tagsForToolPath(path) : tagsForReference(path);
    const labels = new Set(tags.map(({ text }) => text.trim().toLowerCase()));
    expect(labels.size, path).toBeGreaterThanOrEqual(MINIMUM_PAGE_TAGS);
    expect(labels.size, path).toBe(tags.length);
  }
});

test('a new dynamic route cannot silently disappear from the sitemap', () => {
  const root = fixture({ 'blog/[slug]/page.tsx': 'export default function Post() {}' });
  expect(() => collectPublicPaths(root)).toThrow(/Add sitemap handling.*\/blog\/\[slug\]/);
});

test('reference pages are listed alongside existing component and game routes', () => {
  const root = fixture({
    '[entry]/page.tsx': 'export default function Reference() {}',
    'components/[entry]/page.tsx': 'export default function ComponentReference() {}',
    'modules/[entry]/page.tsx': 'export default function ModuleReference() {}',
    'react/alert/page.tsx': 'export default function Alert() {}',
    'react-native/accordion/page.tsx': 'export default function Accordion() {}',
    'modules/games/page.tsx': 'export default function GameRuntime() {}',
    'games/page.tsx': 'export default function Games() {}'
  });
  const paths = collectPublicPaths(root);
  expect(paths).toEqual(
    expect.arrayContaining([
      '/components/alert',
      '/components/confirm-alert',
      '/components/accordion',
      '/components/use-theme',
      '/modules/auth',
      '/modules/camera',
      '/modules/contacts',
      '/modules/document-picker',
      '/modules/files',
      '/modules/image-picker',
      '/modules/storage',
      '/modules/games',
      '/react/alert',
      '/react-native/accordion',
      '/games'
    ])
  );
  expect(paths).not.toContain('/alert');
  expect(paths).not.toContain('/camera');
});

test('XML output is deterministic, unique and escaped', () => {
  const paths = ['/tools/paint&draw', '/', '/tools/paint&draw'];
  const xml = renderSitemap(paths);
  expect(xml).toBe(renderSitemap([...paths].reverse()));
  expect(xml.match(/<loc>/g)).toHaveLength(2);
  expect(xml).toContain('/tools/paint&amp;draw</loc>');
  expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
});

test('only the canonical playground address is listed', () => {
  const paths = collectPublicPaths();
  expect(paths).toContain('/playground');
  expect(paths).not.toContain('/game-engine/playground');
  expect(paths).not.toContain('/playground/types');
});

test('duplicate routes use the same canonical in page metadata and the sitemap', () => {
  const paths = new Set(collectPublicPaths());
  for (const [alias, canonical] of Object.entries(canonicalPageAliases)) {
    const metadata = buildPageMetadata({ title: 'Alias', description: 'Canonical route check.', path: alias });
    expect(paths.has(alias), alias).toBe(false);
    expect(paths.has(canonical), canonical).toBe(true);
    expect(metadata.alternates?.canonical).toBe(SITE_URL + canonical);
    expect(metadata.openGraph && 'url' in metadata.openGraph && metadata.openGraph.url).toBe(SITE_URL + canonical);
  }
});

test('social metadata declares the sizes of the selected preview images', () => {
  expect(seoBannerImage('/games/boxing-arena')).toMatchObject({ width: 512, height: 512 });
  expect(seoBannerImage('/games/block-blast')).toMatchObject({ width: 1200, height: 630 });
});

test('published guides and canonical topic pages are indexed alongside the unified reference', () => {
  const paths = collectPublicPaths();
  expect(paths).toEqual(
    expect.arrayContaining([
      '/components/date-picker',
      '/react/installation',
      '/react-native/installation',
      '/tags',
      '/tags/forms',
      '/tags/game-development',
      '/tools/topics/pdf-tools'
    ])
  );
  expect(paths).not.toContain('/react/tags');
  expect(paths).not.toContain('/react-native/tags');
  for (const slug of ['calendar', 'date-field', 'disclosure']) {
    const path = `/react/${slug}`;
    expect(paths).toContain(path);
    expect(tagAliasDestination(`/react/tags/react-${slug}`)).toBe(path);
    expect(findReferenceTag(`react-${slug}`)?.entries.map((entry) => entry.path)).toContain(path);
  }
  expect(paths.filter((path) => path.startsWith('/tags/'))).toHaveLength(referenceTopics.length);
  expect(paths.filter((path) => path.startsWith('/tools/topics/')).sort()).toEqual(allToolTopics.map(({ path }) => path).sort());
  for (const topic of allToolTopics) {
    const links = new Set(topic.tools.map(({ link }) => link));
    expect(links.size).toBeGreaterThanOrEqual(topic.isWorkflow ? 3 : 2);
    expect(topic.workflow.every(({ slug }) => links.has(`/tools/${slug}`))).toBe(true);
  }
  for (const topic of toolTopics) {
    for (const { link, tags } of topic.tools) {
      expect(paths).toContain(link);
      expect(toolTopicForTags(tags ?? [])?.path).toBe(topic.path);
    }
  }
});

test('each canonical tool has distinct guide copy and links to its workflow and related tools', () => {
  const canonicalPaths = collectPublicPaths().filter((path) => /^\/tools\/[^/]+$/.test(path));
  expect(canonicalPaths.sort()).toEqual(Object.keys(toolGuides).map((slug) => `/tools/${slug}`).sort());
  expect(new Set(Object.values(toolGuides).map(({ description }) => description)).size).toBe(canonicalPaths.length);
  expect(new Set(Object.values(toolGuides).map(({ example }) => example)).size).toBe(canonicalPaths.length);

  for (const item of toolsSidebarItems) {
    if (!('tags' in item) || !item.tags) continue;
    const guide = findToolGuide(item.link)!;
    const workflows = toolWorkflowTopicsForTags(item.tags);
    expect(workflows.map(({ id }) => id).sort()).toEqual([...guide.topics].sort());
    expect(workflows.length).toBeGreaterThan(0);
    expect(workflows.every(({ tools }) => tools.some(({ link }) => link === item.link))).toBe(true);
    expect(guide.steps).toHaveLength(2);
    expect(new Set(guide.related).size).toBe(2);
    for (const slug of guide.related) {
      expect(canonicalPaths).toContain(`/tools/${slug}`);
      expect(`/tools/${slug}`).not.toBe(item.link);
    }
  }
});

test('tool metadata and article markup share the guide description and preserve canonical URLs and keywords', () => {
  const path = '/tools/json-formatter';
  const url = SITE_URL + path;
  const options = { title: 'JSON Formatter', description: 'Original description', keywords: 'json, indent' };
  const seo = buildToolPageMetadata({ ...options, path });
  const article = buildToolArticleSchema({ ...options, url });
  expect(seo.description).toBe(toolGuides['json-formatter'].description);
  expect(article.description).toBe(toolGuides['json-formatter'].description);
  expect(seo.alternates?.canonical).toBe(url);
  expect(article.url).toBe(url);
  expect(seo.keywords).toBe(options.keywords);
  expect(article.keywords).toBe(options.keywords);
});
