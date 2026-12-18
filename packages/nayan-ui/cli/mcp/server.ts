import { McpServer, ResourceNotFoundError, ResourceTemplate } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { sources, theme } from 'nayan-mcp:embedded';
import {
  codeBlock,
  componentDirectory,
  componentFor,
  docFor,
  documentIdPattern,
  documentPrefix,
  entryDetail,
  entryFor,
  entryInfo,
  guideSections,
  kinds,
  platforms,
  version,
  type Entry
} from './catalog';
import { searchDocs, searchEntries } from './search';
import { apiMissHints, apiMissReasons, apiPlatforms, importPathPattern, lookupApi, lookupIconImport } from './api';
import { apiNamePattern, parseApiName } from './api-names';

export const overviewUri = 'nayan-ui://catalog/overview';
const instructions =
  'Match the returned package version and platform to the app. For a task, search one Nayan UI feature at a time with search_nayan_ui_docs, then read the result by ID with get_nayan_ui_doc or get_docs. For an exact API, method, or prop, call get_nayan_ui_api before writing code. Use the returned importPath and signatures. Its platforms field describes TypeScript availability. Check unavailableOn before using a runtime export. If a lookup misses, follow the retry hint or look up the owner to list public members. Use get_component_docs for examples, get_component_source_code for implementations, get_theme_variables for renderer colors, and get_docs with /game-engine/installation for setup.';
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const id = z.string().regex(documentIdPattern).describe('Exact entry ID returned by search_nayan_ui_docs.');
const info = z.object({
  id: z.string(),
  kind: z.enum(kinds),
  title: z.string(),
  summary: z.string(),
  url: z.url(),
  uri: z.url(),
  platforms: z.array(z.enum(platforms)).readonly(),
  symbol: z.string().optional(),
  importPath: z.string().optional(),
  evidence: z.string().optional()
});
const apiEntry = z.object({
  name: z.string(),
  member: z.string().optional(),
  category: z.enum(['member', 'static', 'prop']).optional(),
  typeOnly: z.boolean(),
  importPath: z.string(),
  source: z.string(),
  platforms: z.array(z.enum(['web', 'native'])).describe('Profiles where this TypeScript declaration is exported.'),
  unavailableOn: z.array(z.enum(platforms)).optional().describe('Platforms where documentation marks this runtime export as unsupported.'),
  signatures: z.array(z.string()),
  description: z.string(),
  documentation: info.optional(),
  members: z.array(z.string()).optional()
});
const searchOutput = z.object({
  version: z.string(),
  results: z.array(info),
  api: z.array(apiEntry).optional(),
  hint: z.string().optional()
});
const detail = info.extend({ markdown: z.string() });
const docOutput = z.object({ version: z.string(), entry: detail });
const query = z
  .string()
  .trim()
  .min(1)
  .max(320)
  .regex(/[A-Za-z0-9]/)
  .describe('A coding question, symbol, import path, or a few keywords.');
const offset = z.number().int().min(0).max(1000).default(0);
const platform = z.enum(platforms).optional();
const componentSelection = z.strictObject({
  components: z
    .array(
      z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9][A-Za-z0-9_ -]{0,99}$/)
    )
    .min(1)
    .max(3)
    .describe('Public component names or slugs, such as NButton, image, or GameView.'),
  platform
});
const sourceFile = z.object({ name: z.string(), path: z.string(), text: z.string() });

function selectComponents(components: readonly string[], platform?: Entry['platforms'][number]) {
  const entries = new Map<string, Entry>();
  const unavailable: string[] = [];
  for (const name of new Set(components)) {
    const entry = componentFor(name);
    if (entry && (!platform || entry.platforms.includes(platform))) entries.set(entry.id, entry);
    else unavailable.push(name);
  }
  return { entries: [...entries.values()], unavailable };
}

function structured<T extends Record<string, unknown>>(value: T, text = JSON.stringify(value)) {
  return { structuredContent: value, content: [{ type: 'text' as const, text }] };
}

function toolError(text: string) {
  return { isError: true, content: [{ type: 'text' as const, text }] };
}

export function createServer(audit?: (tool: string, outcome: 'ok' | 'not_found') => void) {
  const server = new McpServer({ name: 'nayan-ui', title: 'Nayan UI documentation', version }, { instructions, maxToolInputElements: 16 });

  server.registerTool(
    'search_nayan_ui_docs',
    {
      title: 'Search Nayan UI documentation',
      description:
        'Find version-matched documentation by symbol, package import, or task. Returns short results with exact IDs, platforms, and source URLs.',
      annotations,
      inputSchema: z.strictObject({
        query,
        kind: z.enum(kinds).optional(),
        platform,
        limit: z.number().int().min(1).max(15).default(8)
      }),
      outputSchema: searchOutput
    },
    ({ query: input, kind, platform, limit }) => {
      const query = input.replace(/^`([^`]+)`$/, '$1').trim();
      const parsed = parseApiName(query);
      const exactMember = Boolean(parsed?.member);
      const ranked = exactMember ? [] : searchDocs(query, limit, kind, platform);
      const exactName = parsed?.owner.toLowerCase();
      const exactSymbol = parsed && (exactMember || !ranked.some(({ symbol }) => symbol?.toLowerCase() === exactName));
      const lookup = exactSymbol ? lookupApi(query, platform) : lookupIconImport(query, platform);
      if (lookup) {
        const { reason, entries } = lookup;
        if (exactMember && reason && reason !== 'unknown_symbol') {
          audit?.('search_nayan_ui_docs', 'not_found');
          return structured({
            version,
            results: [],
            hint: apiMissHints[reason]
          });
        }
        if (entries.length) {
          const unsupported = platform && entries.every(({ unavailableOn }) => unavailableOn?.includes(platform));
          const docs = entries.flatMap(({ documentation }) =>
            documentation && (!kind || kind === documentation.kind) && (!platform || documentation.platforms.includes(platform))
              ? [documentation]
              : []
          );
          const results = [...new Map([...docs, ...(unsupported ? [] : ranked)].map((doc) => [doc.id, doc])).values()].slice(0, limit);
          const api = !kind || kind === 'api' ? entries.slice(0, limit) : undefined;
          if (results.length || api) {
            audit?.('search_nayan_ui_docs', 'ok');
            return structured({
              version,
              results,
              ...(api ? { api } : {}),
              ...(unsupported ? { hint: 'This API has a TypeScript declaration, but its runtime feature is unavailable on this platform.' } : {})
            });
          }
        }
      }
      const candidates = exactMember ? searchDocs(query, limit, kind, platform) : ranked;
      const exactIconPath = query.startsWith('nayan-ui/icons/') && importPathPattern.test(query);
      const results = exactIconPath ? candidates.filter(({ importPath }) => importPath === query) : candidates;
      audit?.('search_nayan_ui_docs', results.length ? 'ok' : 'not_found');
      return structured(
        results.length
          ? { version, results }
          : { version, results, hint: 'Search for a Nayan UI symbol or describe one SDK task. Check the platform and category filters.' }
      );
    }
  );

  server.registerTool(
    'get_nayan_ui_api',
    {
      title: 'Look up public TypeScript signatures',
      description:
        'Get compiler-derived signatures, import paths, public member names, and source locations for exact Nayan UI symbols, methods, or props. Specify the target platform to see the matching types.',
      annotations,
      inputSchema: z.strictObject({
        names: z
          .array(z.string().trim().max(100).regex(apiNamePattern))
          .min(1)
          .max(3)
          .describe('Exact public names such as useWorld, World.setView, or NPress.aria-pressed. For a default export, supply its importPath.'),
        platform: z.enum(apiPlatforms).optional(),
        importPath: z
          .string()
          .max(100)
          .regex(importPathPattern)
          .optional()
          .describe('Optional package subpath, such as nayan-ui/games or nayan-ui/icons/check.')
      }),
      outputSchema: z.object({
        version: z.string(),
        entries: z.array(apiEntry),
        unavailable: z.array(z.string()),
        misses: z.array(z.object({ name: z.string(), reason: z.enum(apiMissReasons), hint: z.string() })).optional()
      })
    },
    ({ names, platform, importPath }) => {
      const entries = [];
      const misses = [];
      for (const name of new Set(names)) {
        const result = lookupApi(name, platform, importPath);
        if (result.reason) misses.push({ name, reason: result.reason, hint: apiMissHints[result.reason] });
        else entries.push(...result.entries.slice(0, 4));
      }
      audit?.('get_nayan_ui_api', entries.length ? 'ok' : 'not_found');
      return structured({ version, entries, unavailable: misses.map(({ name }) => name), ...(misses.length ? { misses } : {}) });
    }
  );

  server.registerTool(
    'get_nayan_ui_doc',
    {
      title: 'Read a Nayan UI documentation entry',
      description:
        'Read one component, module, guide section, or API export using an exact search result ID. Includes documented usage, examples when available, and the original source URL.',
      annotations,
      inputSchema: z.strictObject({ id }),
      outputSchema: docOutput
    },
    ({ id }) => {
      const entry = entryFor(id);
      audit?.('get_nayan_ui_doc', entry ? 'ok' : 'not_found');
      if (!entry) {
        return toolError('Unknown documentation entry. Search the catalog for a valid ID.');
      }
      return structured({ version, entry: entryDetail(entry) });
    }
  );

  server.registerTool(
    'list_components',
    {
      title: 'List Nayan UI components',
      description:
        'Browse component names and import paths with an optional platform or search filter. Use nextOffset to continue a directory listing.',
      annotations,
      inputSchema: z.strictObject({ query: query.optional(), platform, offset, limit: z.number().int().min(1).max(60).default(20) }),
      outputSchema: z.object({ version: z.string(), components: z.array(info), total: z.number(), nextOffset: z.number().nullable() })
    },
    ({ query, platform, offset, limit }) => {
      const directory = query
        ? searchEntries(query, componentDirectory.length, 'component', platform)
        : componentDirectory.filter((entry) => !platform || entry.platforms.includes(platform));
      const components = directory.slice(offset, offset + limit).map(entryInfo);
      const nextOffset = offset + limit < directory.length ? offset + limit : null;
      audit?.('list_components', 'ok');
      return structured({ version, components, total: directory.length, nextOffset });
    }
  );

  server.registerTool(
    'get_component_docs',
    {
      title: 'Get component documentation',
      description: 'Read the public import, documented props, methods, usage guidance and available examples for up to three Nayan UI components.',
      annotations,
      inputSchema: componentSelection,
      outputSchema: z.object({ version: z.string(), components: z.array(detail), unavailable: z.array(z.string()) })
    },
    ({ components, platform }) => {
      const { entries, unavailable } = selectComponents(components, platform);
      audit?.('get_component_docs', entries.length ? 'ok' : 'not_found');
      if (!entries.length) return toolError('No matching components for this platform. Use list_components for supported names.');
      const documents = entries.map((entry) => entryDetail(entry, platform));
      const markdown = documents.map((entry) => entry.markdown).join('\n\n---\n\n');
      return structured(
        { version, components: documents, unavailable },
        unavailable.length ? `${markdown}\n\nUnavailable: ${unavailable.join(', ')}` : markdown
      );
    }
  );

  server.registerTool(
    'get_component_source_code',
    {
      title: 'Get component source code',
      description:
        'Read the shipped TypeScript implementation of up to three components by name. Select a platform for its implementation when available.',
      annotations,
      inputSchema: componentSelection,
      outputSchema: z.object({ version: z.string(), files: z.array(sourceFile), unavailable: z.array(z.string()) })
    },
    ({ components, platform }) => {
      const { entries, unavailable } = selectComponents(components, platform);
      const files = entries.map(({ symbol }) => {
        const variants = sources[symbol!]!;
        const file = platform && (variants[platform] ?? (platform === 'web' ? undefined : variants.native));
        return { name: symbol!, ...(file || variants.default) };
      });
      audit?.('get_component_source_code', files.length ? 'ok' : 'not_found');
      if (!files.length) return toolError('No matching component source for this platform. Use list_components for supported names.');
      const code = files.map(({ path, text }) => `## ${path}\n\n${codeBlock(text, path.endsWith('.tsx') ? 'tsx' : 'ts')}`).join('\n\n');
      return structured({ version, files, unavailable }, unavailable.length ? `${code}\n\nUnavailable: ${unavailable.join(', ')}` : code);
    }
  );

  server.registerTool(
    'get_theme_variables',
    {
      title: 'Get light and dark theme variables',
      description: 'Read the renderer’s default semantic colors for light or dark mode. Use get_component_docs with NTheme for override examples.',
      annotations,
      inputSchema: z.strictObject({ mode: z.enum(['light', 'dark']).optional() }),
      outputSchema: z.object({ version: z.string(), source: z.string(), palettes: z.record(z.string(), z.record(z.string(), z.string())) })
    },
    ({ mode }) => {
      audit?.('get_theme_variables', 'ok');
      return structured({ version, source: theme.path, palettes: mode ? { [mode]: theme.palettes[mode] } : theme.palettes });
    }
  );

  server.registerTool(
    'get_docs',
    {
      title: 'Read Nayan UI docs by path',
      description:
        'Open an official documentation path, entry ID, or resource URI from search. Guide pages return a page of sections. Use a section path with its #anchor to read that section directly.',
      annotations,
      inputSchema: z.strictObject({
        path: z.string().trim().min(1).max(240).describe('Example: /game-engine/installation or /game-engine/particles#particle-presets.'),
        offset,
        sectionLimit: z.number().int().min(1).max(3).default(1)
      }),
      outputSchema: z.object({
        version: z.string(),
        entry: detail,
        sections: z.array(detail),
        totalSections: z.number(),
        nextOffset: z.number().nullable()
      })
    },
    ({ path, offset, sectionLimit }) => {
      const doc = docFor(path);
      audit?.('get_docs', doc ? 'ok' : 'not_found');
      if (!doc) return toolError('Unknown documentation path. Search for a valid entry or use /game-engine/installation.');
      const entry = entryDetail(doc);
      const allSections = guideSections(doc);
      const sections = allSections.slice(offset, offset + sectionLimit).map((section) => entryDetail(section));
      const nextOffset = offset + sectionLimit < allSections.length ? offset + sectionLimit : null;
      return structured(
        { version, entry, sections, totalSections: allSections.length, nextOffset },
        [entry.markdown, ...sections.map(({ markdown }) => markdown)].join('\n\n---\n\n')
      );
    }
  );

  server.registerResource(
    'nayan-ui-overview',
    overviewUri,
    {
      title: 'Nayan UI documentation catalog',
      mimeType: 'text/markdown',
      description: 'Start here for version and links to the agent guide and first game.'
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: [
            `# Nayan UI ${version}`,
            instructions,
            `- [AI agent guide](${documentPrefix}guide-agent-guide)`,
            `- [Installation](${documentPrefix}guide-installation)`,
            `- [First game](${documentPrefix}guide-first-game)`,
            '- [Component catalog](https://www.nayanui.com/components)',
            '- [Module catalog](https://www.nayanui.com/modules)'
          ].join('\n\n')
        }
      ]
    })
  );

  server.registerResource(
    'nayan-ui-doc',
    new ResourceTemplate(`${documentPrefix}{id}`, { list: undefined }),
    { title: 'Nayan UI documentation entry', mimeType: 'text/markdown', description: 'Read a documentation URI returned by search.' },
    (uri, variables) => {
      const parsed = id.safeParse(variables.id);
      const entry = parsed.success ? entryFor(parsed.data) : undefined;
      if (!entry || uri.href !== documentPrefix + entry.id) throw new ResourceNotFoundError(uri.href);
      return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: entry.markdown }] };
    }
  );
  return server;
}
