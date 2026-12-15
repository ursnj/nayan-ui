import { version } from '../../package.json';
import apiInventory from '../../../website/src/services/ui/api-inventory.json';
import componentAttributes from '../../../website/src/services/ui/component-attributes.json';
import { componentDocumentation } from '../../../website/src/services/ui/component-documentation';
import { standaloneExamples } from '../../../website/src/services/ui/component-examples';
import { componentReferences } from '../../../website/src/services/ui/component-reference';
import { engineGuides } from '../../../website/src/services/ui/guides';
import { moduleReferences } from '../../../website/src/services/ui/module-reference';
import { ALL_PLATFORMS, NATIVE_PLATFORMS, WEB_PLATFORMS, type ReferencePlatform } from '../../../website/src/services/ui/reference-platforms';

export { version };
export const kinds = ['component', 'module', 'guide', 'api'] as const;
export const platforms = ALL_PLATFORMS;
export const documentPrefix = 'nayan-ui://docs/';
export const documentIdPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,159}$/;
const site = 'https://www.nayanui.com';

export interface Entry {
  id: string;
  kind: (typeof kinds)[number];
  title: string;
  summary: string;
  url: string;
  platforms: readonly ReferencePlatform[];
  symbol?: string;
  importPath?: string;
  markdown: string;
  aliases?: readonly string[];
  platformMarkdown?: Partial<Record<ReferencePlatform, string>>;
}

export function codeBlock(code: string, language: string) {
  const backticks = code.match(/`+/g) ?? [];
  const fence = '`'.repeat(Math.max(3, ...backticks.map((run) => run.length + 1)));
  return `${fence}${language}\n${code}\n${fence}`;
}

function sourceLink(path: string) {
  return new URL(path, site).href;
}

const { attributes, components, native } = componentAttributes;

function signatureList(heading: string, ids: readonly number[]) {
  if (!ids.length) return [];
  const signatures = ids.map((id) => {
    const prop = attributes[id]!;
    const fence = '`'.repeat(Math.max(1, ...(prop.type.match(/`+/g) ?? []).map((run) => run.length + 1)));
    const type = prop.type.replace(/\s+/g, ' ');
    return `- **${prop.name}**${prop.required ? ' (required)' : ''} ${fence} ${type} ${fence}${prop.details ? ` — ${prop.details}` : ''}`;
  });
  return [`## ${heading}`, signatures.join('\n')];
}

// Task vocabulary supplements API names and helps agents find the right component by intent.
const componentAliases: Record<string, readonly string[]> = {
  image: ['remote image fallback', 'broken image', 'image loading placeholder', 'image cache'],
  list: ['large scrolling list', 'virtualized list', 'infinite scroll', 'masonry grid', 'windowed rows'],
  input: ['single line text input', 'text field', 'editable form field'],
  textarea: ['multiline text input', 'long form text', 'comment field'],
  'input-otp': ['one time password', 'verification code', 'pin input'],
  keyboard: ['keyboard focus next field', 'form field navigation', 'enter key submit', 'software keyboard'],
  loading: ['loading spinner', 'assistive technology accessibility', 'announce loading status'],
  'game-view': ['render game world', 'React Native game screen', 'game canvas', 'game camera'],
  'drawing-canvas': ['draw on a canvas', 'paint strokes', 'export drawing', 'drawing canvas'],
  theme: ['dark mode', 'light mode', 'design tokens', 'theme variables', 'palette'],
  toast: ['notification', 'success message', 'temporary feedback'],
  'safe-area': ['screen cutouts', 'notch', 'system insets'],
  select: ['dropdown', 'choose option', 'select menu'],
  dialog: ['modal', 'popup', 'confirmation window']
};

const moduleAliases: Record<string, readonly string[]> = {
  files: ['save downloaded file', 'temporary PDF file', 'open file in another app', 'share file URI'],
  haptics: ['vibrate when pressed', 'vibration', 'tactile button feedback'],
  'image-picker': ['crop a photo', 'edit image before upload', 'choose photo library'],
  'keep-awake': ['prevent screen sleep', 'keep display awake', 'screen dimming'],
  microphone: ['record audio clip', 'phone microphone recording', 'capture sound WAV'],
  storage: ['local settings persistence', 'encrypted key value storage', 'save app preferences']
};

const guideAliases: Record<string, readonly string[]> = {
  'first-game': ['create first game', 'game quick start'],
  'game-view': ['render game world', 'game view surface'],
  particles: ['effects', 'particle effects'],
  drawing: ['draw on a canvas', 'export drawing', 'paint strokes'],
  installation: ['install nayan-ui', 'setup nayan-ui', 'get started']
};

const sectionAliases: Record<string, readonly string[]> = {
  'input-picking--browser-keyboard': ['game keyboard controls', 'spacebar jump', 'player movement keys'],
  'particles--particle-presets': ['explosion smoke', 'fire confetti', 'burst destroyed entity', 'particle presets']
};

const guidePlatforms: Record<string, readonly ReferencePlatform[]> = {
  react: WEB_PLATFORMS,
  'react-native': NATIVE_PLATFORMS,
  'input-picking--browser-keyboard': WEB_PLATFORMS
};

const componentEntries: Entry[] = componentReferences.map(({ slug, title, symbol, description, importPath, path, platforms }) => {
  const [useCase, implementation, related] = componentDocumentation[slug];
  const example = standaloneExamples[slug];
  const signature = components[symbol];
  const nativeSignature = (native as Partial<typeof components>)[symbol];
  const render = (platform?: ReferencePlatform) => {
    const combined = Boolean(nativeSignature && !platform);
    const current = nativeSignature && platform && platform !== 'web' ? nativeSignature : signature;
    return [
      `# ${title}`,
      codeBlock(`import { ${symbol} } from '${importPath}';`, 'ts'),
      useCase,
      implementation,
      ...signatureList(combined ? 'Web props' : 'Props', current.props),
      ...signatureList(combined ? 'Web methods' : 'Methods', current.methods),
      ...signatureList(combined ? 'Web returned values' : 'Returned values', current.value),
      ...(platform
        ? []
        : [
            ...signatureList('Native props', nativeSignature?.props ?? []),
            ...signatureList('Native methods', nativeSignature?.methods ?? []),
            ...signatureList('Native returned values', nativeSignature?.value ?? [])
          ]),
      ...(example ? ['## Example', example.note, codeBlock(example.code, 'tsx')] : []),
      related.length ? `Related: ${related.map((slug) => `[${slug}](${sourceLink(`/components/${slug}`)})`).join(', ')}` : undefined
    ]
      .filter(Boolean)
      .join('\n\n');
  };
  return {
    id: `component-${slug}`,
    kind: 'component',
    aliases: componentAliases[slug],
    title,
    summary: description,
    url: sourceLink(path),
    platforms,
    symbol,
    importPath,
    markdown: render(),
    ...(nativeSignature ? { platformMarkdown: Object.fromEntries(platforms.map((platform) => [platform, render(platform)])) } : {})
  };
});

const moduleEntries: Entry[] = moduleReferences.map(({ slug, title, description, path, platforms, importPath, note, details, code, variations }) => ({
  id: `module-${slug}`,
  kind: 'module',
  aliases: moduleAliases[slug],
  title,
  summary: description,
  url: sourceLink(slug === 'games' ? '/game-engine' : path),
  platforms,
  importPath,
  markdown: [
    `# ${title}`,
    description,
    `Package entry: \`${importPath}\``,
    note,
    ...(details ?? []),
    '## Example',
    codeBlock(code, 'tsx'),
    ...variations.flatMap(({ title, note, code }) => [`## ${title}`, note, codeBlock(code, 'tsx')])
  ]
    .filter(Boolean)
    .join('\n\n')
}));

const guideEntries: Entry[] = engineGuides.flatMap(({ slug, title, description, sections }) => {
  const url = sourceLink(slug === 'overview' ? '/game-engine' : `/game-engine/${slug}`);
  const group = `guide-${slug}`;
  const outline: Entry = {
    id: group,
    kind: 'guide',
    aliases: guideAliases[slug],
    title,
    summary: description,
    url,
    platforms: guidePlatforms[slug] ?? platforms,
    markdown: [`# ${title}`, description, ...sections.map((section) => `- [${section.title}](${documentPrefix}${group}--${section.id})`)].join('\n\n')
  };
  return [
    outline,
    ...sections.map((section): Entry => {
      const { table, note, paragraphs, examples } = section;
      const sectionKey = `${slug}--${section.id}`;
      const rows = table ? table.rows.map((row) => row.map((cell, index) => `${table.headers[index]}: ${cell}`).join(' · ')) : [];
      return {
        ...outline,
        id: `${group}--${section.id}`,
        aliases: [section.title, ...(sectionAliases[sectionKey] ?? [])],
        platforms: guidePlatforms[sectionKey] ?? outline.platforms,
        title: `${title} / ${section.title}`,
        summary: paragraphs[0] ?? description,
        url: `${url}#${section.id}`,
        markdown: [
          `# ${section.title}`,
          ...paragraphs,
          note,
          ...rows.map((row) => `- ${row}`),
          ...examples.flatMap((example) => [
            `## ${example.title} (${example.platform})`,
            example.description,
            codeBlock(example.code, example.language ?? 'tsx')
          ])
        ]
          .filter(Boolean)
          .join('\n\n')
      };
    })
  ];
});

const apiEntries: Entry[] = apiInventory.map(({ name, guide, typeOnly }) => ({
  id: `api-${name}`,
  kind: 'api',
  title: name,
  summary: `Public ${typeOnly ? 'type' : 'runtime export'} from nayan-ui.`,
  url: sourceLink(guide),
  platforms,
  symbol: name,
  importPath: 'nayan-ui',
  markdown: [
    `# ${name}`,
    codeBlock(`import ${typeOnly ? 'type ' : ''}{ ${name} } from 'nayan-ui';`, 'ts'),
    ...apiExamples(name, guide, typeOnly),
    `See [the API reference](${site}/game-engine/api-reference) for signatures and [the usage guide](${sourceLink(guide)}) for examples.`
  ].join('\n\n')
}));

function apiExamples(name: string, guide: string, typeOnly: boolean) {
  if (typeOnly) return [];
  const group = engineGuides.find(({ slug }) => guide === `/game-engine/${slug}`);
  const symbol = new RegExp(`\\b${name}\\b`);
  const example = group?.sections.flatMap((section) => section.examples).find(({ code }) => symbol.test(code));
  return example ? [`## ${example.title}`, codeBlock(example.code, example.language ?? 'tsx')] : [];
}

export const entries = [...componentEntries, ...moduleEntries, ...guideEntries, ...apiEntries];
const byId = new Map<string, Entry>();
const encoder = new TextEncoder();
for (const entry of entries) {
  if (!documentIdPattern.test(entry.id)) throw new Error(`Invalid documentation entry ID: ${entry.id}`);
  if (byId.has(entry.id)) throw new Error(`Duplicate documentation entry: ${entry.id}`);
  if (encoder.encode(entry.markdown).length > 32 * 1024) throw new Error(`Split the documentation entry into smaller sections: ${entry.id}`);
  byId.set(entry.id, entry);
}

export function entryFor(id: string) {
  return byId.get(id);
}

export function entryInfo(entry: Entry) {
  const { markdown: _, aliases: _aliases, platformMarkdown: _platformMarkdown, summary, ...info } = entry;
  return { ...info, summary: summary.length > 280 ? `${summary.slice(0, 277)}…` : summary, uri: documentPrefix + entry.id };
}

export function entryDetail(entry: Entry, platform?: ReferencePlatform) {
  return { ...entryInfo(entry), markdown: (platform && entry.platformMarkdown?.[platform]) || entry.markdown };
}

export const componentDirectory = componentEntries;
const componentNames = new Map(
  componentEntries.flatMap((entry) =>
    [entry.id, entry.id.slice('component-'.length), entry.symbol!, entry.title].map((name) => [name.toLowerCase(), entry] as const)
  )
);
const documentPaths = new Map([...moduleEntries, ...componentEntries, ...guideEntries].map((entry) => [entry.url.slice(site.length), entry]));

export function componentFor(name: string) {
  return componentNames.get(name.toLowerCase());
}

export function docFor(path: string) {
  const value = path.startsWith(site + '/') ? path.slice(site.length) : path;
  return documentPaths.get(value) ?? entryFor(value.startsWith(documentPrefix) ? value.slice(documentPrefix.length) : value);
}

export function guideSections(entry: Entry) {
  return entry.kind === 'guide' && !entry.id.includes('--') ? guideEntries.filter(({ id }) => id.startsWith(`${entry.id}--`)) : [];
}
