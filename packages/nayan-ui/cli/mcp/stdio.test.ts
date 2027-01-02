import { Client } from '@modelcontextprotocol/client';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import manifest from '../../package.json';
import componentAttributes from '../../../website/src/services/ui/component-attributes.json';
import { componentReferences } from '../../../website/src/services/ui/component-reference';

const packageRoot = fileURLToPath(new URL('../../', import.meta.url));
const search = 'search_nayan_ui_docs';
const get = 'get_nayan_ui_doc';
const apiTool = 'get_nayan_ui_api';
let fixture: string;
let cli: string;

beforeAll(async () => {
  fixture = await mkdtemp(join(tmpdir(), 'nayan-mcp-test-'));
  cli = join(fixture, 'cli');
  await mkdir(cli);
  await copyFile(join(packageRoot, 'cli/index.mjs'), join(cli, 'index.mjs'));
  await copyFile(join(packageRoot, 'cli/mcp.d.mts'), join(cli, 'mcp.d.mts'));
  await writeFile(join(fixture, 'package.json'), JSON.stringify({ name: manifest.name, exports: { './mcp': manifest.exports['./mcp'] } }));
  const build = Bun.spawn([process.execPath, join(packageRoot, 'scripts/build-mcp.mjs'), cli], { cwd: packageRoot, stderr: 'pipe' });
  const [exitCode, stderr] = await Promise.all([build.exited, new Response(build.stderr).text()]);
  if (exitCode !== 0) throw new Error(stderr);
}, 45_000);

afterAll(async () => {
  if (fixture) await rm(fixture, { recursive: true, force: true });
});

function localConnection(mode: 'legacy' | 'auto' = 'legacy') {
  const transport = new StdioClientTransport({
    command: 'node',
    args: [join(cli, 'index.mjs'), 'mcp'],
    cwd: fixture,
    env: { ...getDefaultEnvironment(), NAYAN_MCP_LOG: '1' },
    stderr: 'pipe'
  });
  let diagnostics = '';
  transport.stderr?.on('data', (chunk) => {
    diagnostics += String(chunk);
  });
  const client = new Client({ name: 'nayan-test', version: '1.0.0' }, { versionNegotiation: { mode } });
  return { client, transport, diagnostics: () => diagnostics };
}

test('the published subpath imports as a local Node module without starting a connection', async () => {
  const child = Bun.spawn(['node', '--input-type=module', '-e', "import { startMcp } from 'nayan-ui/mcp'; console.log(typeof startMcp);"], {
    cwd: fixture,
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const [code, stdout, stderr] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()]);
  expect([code, stdout.trim(), stderr]).toEqual([0, 'function', '']);

  const sbom = JSON.parse(await readFile(join(cli, 'mcp-sbom.json'), 'utf8'));
  expect(sbom.components).toContainEqual(expect.objectContaining({ name: '@modelcontextprotocol/server' }));
  expect(sbom.components).not.toContainEqual(expect.objectContaining({ name: '@modelcontextprotocol/client' }));
  const bundle = await readFile(join(cli, 'mcp-server.mjs'));
  expect(sbom.metadata.component.hashes[0].content).toBe(createHash('sha256').update(bundle).digest('hex'));
  expect(await readFile(join(cli, 'mcp-notices.txt'), 'utf8')).toContain('Apache License');
});

test('runtime platform limits are distinct from TypeScript declaration availability', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const exact = await client.callTool({
      name: 'get_nayan_ui_api',
      arguments: { names: ['review.requestReview', 'useNSystemBars'], platform: 'web' }
    });
    expect(exact.structuredContent).toMatchObject({
      entries: [
        { name: 'review', member: 'requestReview', platforms: ['web'], unavailableOn: ['web'], documentation: { id: 'module-review' } },
        { name: 'useNSystemBars', unavailableOn: ['web'] }
      ],
      unavailable: []
    });
    const searchResult = await client.callTool({ name: search, arguments: { query: 'review.requestReview', platform: 'web' } });
    expect(searchResult.structuredContent).toMatchObject({
      results: [],
      api: [{ member: 'requestReview', unavailableOn: ['web'] }],
      hint: expect.stringContaining('runtime feature is unavailable')
    });
    const review = await client.callTool({ name: search, arguments: { query: 'review', platform: 'web' } });
    expect(review.structuredContent).toMatchObject({
      results: [],
      api: [{ name: 'review', unavailableOn: ['web'] }]
    });
  } finally {
    await client.close();
  }
});

test.each(['legacy', 'auto'] as const)('%s MCP client can discover tools, search docs, and read resources', async (mode) => {
  const { client, transport } = localConnection(mode);
  try {
    await client.connect(transport);
    expect(client.getServerVersion()).toMatchObject({ name: 'nayan-ui', version: manifest.version });
    expect(Boolean(client.getDiscoverResult())).toBe(mode === 'auto');
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(
      [
        get,
        search,
        'list_components',
        'get_component_docs',
        'get_component_source_code',
        'get_docs',
        'get_theme_variables',
        'get_nayan_ui_api'
      ].sort()
    );
    for (const tool of tools) {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false, openWorldHint: false });
      expect(tool.inputSchema.additionalProperties).toBe(false);
    }

    const result = await client.callTool({ name: search, arguments: { query: 'GameView', kind: 'component', platform: 'ios', limit: 1 } });
    const uri = 'nayan-ui://docs/component-game-view';
    expect(result.structuredContent).toMatchObject({
      version: manifest.version,
      results: [{ id: 'component-game-view', uri, importPath: 'nayan-ui/games' }]
    });
    expect(result.content[0]).toEqual({ type: 'text', text: JSON.stringify(result.structuredContent) });
    const detail = await client.callTool({ name: get, arguments: { id: 'component-game-view' } });
    expect(detail.structuredContent).toMatchObject({
      entry: { title: 'Game View', markdown: expect.stringContaining('import { GameView }') }
    });
    const { resources } = await client.listResources();
    expect(resources[0]?.uri).toBe('nayan-ui://catalog/overview');
    const { resourceTemplates } = await client.listResourceTemplates();
    expect(resourceTemplates[0]?.uriTemplate).toBe('nayan-ui://docs/{id}');
    const { contents } = await client.readResource({ uri });
    expect(contents[0]).toMatchObject({ uri, mimeType: 'text/markdown', text: expect.stringContaining('## Example') });
    const api = await client.callTool({ name: get, arguments: { id: 'api-World' } });
    expect(api.structuredContent).toMatchObject({ entry: { symbol: 'World', kind: 'api' } });
  } finally {
    await client.close();
  }
});

test('exact methods and props use the shipped platform signatures and public imports', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const result = await client.callTool({
      name: 'get_nayan_ui_api',
      arguments: { names: ['World.setView', 'effects.fire', 'Storage.getString'], platform: 'ios' }
    });
    expect(result.structuredContent).toMatchObject({
      entries: [
        {
          name: 'World',
          member: 'setView',
          importPath: 'nayan-ui/games',
          signatures: ['setView(viewProj: Float32Array, width: number, height: number): void']
        },
        { name: 'effects', member: 'fire', importPath: 'nayan-ui/games', signatures: ['fire(world: World, e: FireOptions): number'] },
        {
          name: 'Storage',
          member: 'getString',
          typeOnly: true,
          importPath: 'nayan-ui/storage',
          signatures: ['getString(key: string): string | undefined']
        }
      ],
      unavailable: []
    });

    const input = await client.callTool({ name: 'get_nayan_ui_api', arguments: { names: ['NInput.onChange'] } });
    expect(input.structuredContent).toMatchObject({
      entries: expect.arrayContaining([
        expect.objectContaining({
          platforms: ['web'],
          category: 'prop',
          signatures: expect.arrayContaining([expect.stringContaining('ComponentTextChange')])
        }),
        expect.objectContaining({ platforms: ['native'], category: 'prop', signatures: [expect.stringContaining('value: string')] })
      ])
    });

    const searchResult = await client.callTool({ name: search, arguments: { query: 'DrawingDocument.resetView()' } });
    expect(searchResult.structuredContent).toMatchObject({
      results: [{ id: 'api-DrawingDocument' }],
      api: [{ member: 'resetView', signatures: ['resetView(): DrawingState'] }]
    });
    const absent = await client.callTool({ name: search, arguments: { query: 'World.teleportThroughWalls' } });
    expect(absent.structuredContent).toMatchObject({ results: [], hint: expect.stringContaining('unavailable') });
    const alias = await client.callTool({
      name: 'get_nayan_ui_api',
      arguments: { names: ['useStorage'], importPath: 'nayan-ui/games' }
    });
    expect(alias.structuredContent).toMatchObject({ entries: [], unavailable: ['useStorage'] });
  } finally {
    await client.close();
  }
});

test('API lookups preserve type-only re-exports and long signatures', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    for (const importPath of ['nayan-ui', 'nayan-ui/games', 'nayan-ui/web']) {
      const batch = await client.callTool({
        name: apiTool,
        arguments: { names: ['TransformBatch', 'TransformBatch.flush', 'World'], importPath, platform: 'web' }
      });
      expect(batch.structuredContent).toMatchObject({
        entries: [
          { name: 'TransformBatch', importPath, typeOnly: true, signatures: ['class TransformBatch'], members: expect.arrayContaining(['flush']) },
          { name: 'TransformBatch', member: 'flush', typeOnly: true, signatures: ['flush(): number'] },
          { name: 'World', typeOnly: false, signatures: [expect.stringMatching(/^new World\(/)] }
        ],
        unavailable: []
      });
    }
    const webAlias = await client.callTool({ name: apiTool, arguments: { names: ['World'], importPath: 'nayan-ui/web', platform: 'ios' } });
    expect(webAlias.structuredContent).toMatchObject({ entries: [], unavailable: ['World'] });
    for (const removed of [
      ['Solid', 'createSolid', 'solidGeometry'],
      ['Path', 'extrude', 'lathe'],
      ['tube', 'loft', 'merge'],
      ['shapeGeometry', 'parametricSurface', 'deformGeometry']
    ]) {
      const legacy = await client.callTool({
        name: apiTool,
        arguments: { names: removed, importPath: 'nayan-ui/games', platform: 'web' }
      });
      expect(legacy.structuredContent).toMatchObject({ entries: [], unavailable: removed });
    }

    const modeling = await client.callTool({
      name: apiTool,
      arguments: { names: ['createModel'], importPath: 'nayan-ui/modeling', platform: 'web' }
    });
    expect(modeling.structuredContent).toMatchObject({ entries: [{ name: 'createModel' }], unavailable: [] });

    const long = await client.callTool({ name: apiTool, arguments: { names: ['audio', 'NText', 'GameViewProps'], platform: 'web' } });
    expect(long.structuredContent).toMatchObject({
      entries: [
        { name: 'audio', signatures: [expect.stringContaining('encodeWav')] },
        { name: 'NText', signatures: [expect.stringContaining('ComponentProps')] },
        { name: 'GameViewProps', signatures: [expect.stringContaining('type GameViewProps')] }
      ],
      unavailable: []
    });
  } finally {
    await client.close();
  }
});

test('exact lookups preserve read-only fields and getter and setter signatures', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const world = await client.callTool({
      name: apiTool,
      arguments: { names: ['World.capacity', 'World.count', 'World.gravity'], importPath: 'nayan-ui/games', platform: 'web' }
    });
    expect(world.structuredContent).toMatchObject({
      entries: [
        { member: 'capacity', signatures: ['readonly capacity: number'] },
        { member: 'count', signatures: ['get count(): number'] },
        { member: 'gravity', signatures: ['get gravity(): Vec3', 'set gravity(g: Vec3)'] }
      ],
      unavailable: []
    });
    const native = await client.callTool({
      name: apiTool,
      arguments: { names: ['Storage.isEncrypted', 'SharedValue.value', 'audio.running'], platform: 'ios' }
    });
    expect(native.structuredContent).toMatchObject({
      entries: [
        { member: 'isEncrypted', signatures: ['readonly isEncrypted: boolean'] },
        { member: 'value', signatures: ['get value(): number', 'set value(value: number | TimingAnimation)'] },
        { member: 'running', signatures: ['get running(): boolean'] }
      ],
      unavailable: []
    });
    const getter = await client.callTool({ name: search, arguments: { query: 'World.count', platform: 'web' } });
    expect(getter.structuredContent).toMatchObject({ api: [{ member: 'count', signatures: ['get count(): number'] }] });
  } finally {
    await client.close();
  }
});

test('API lookups cover styles and the generated icon subpaths', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    for (const importPath of ['nayan-ui/icons', 'nayan-ui/icons/named', 'nayan-ui/icons/components/sparkles']) {
      const result = await client.callTool({
        name: apiTool,
        arguments: { names: ['SparklesIcon', 'SparklesIcon.size', 'SparklesIcon.name'], importPath, platform: 'web' }
      });
      expect(result.structuredContent).toMatchObject({
        entries: [
          { name: 'SparklesIcon', importPath, signatures: ["SparklesIcon(props: Omit<NIconProps, 'name' | 'paths' | 'viewBox'>): ReactElement"] },
          { member: 'size', category: 'prop', signatures: ['size?: number | undefined'] }
        ],
        unavailable: ['SparklesIcon.name']
      });
    }
    const outline = await client.callTool({
      name: apiTool,
      arguments: { names: ['NPathIcon.paths'], importPath: 'nayan-ui/icons/outline', platform: 'ios' }
    });
    expect(outline.structuredContent).toMatchObject({ entries: [{ member: 'paths', category: 'prop' }], unavailable: [] });

    const path = await client.callTool({ name: apiTool, arguments: { names: ['default'], importPath: 'nayan-ui/icons/check' } });
    expect(path.structuredContent).toMatchObject({
      entries: [{ name: 'default', signatures: [expect.stringContaining('readonly string[]')] }],
      unavailable: []
    });
    const wrongImport = await client.callTool({
      name: apiTool,
      arguments: { names: ['SparklesIcon'], importPath: 'nayan-ui/icons/components/check' }
    });
    expect(wrongImport.structuredContent).toMatchObject({ entries: [], unavailable: ['SparklesIcon'] });

    const styles = await client.callTool({ name: apiTool, arguments: { names: ['buildStyles'], importPath: 'nayan-ui/styles' } });
    expect(styles.structuredContent).toMatchObject({
      entries: [{ importPath: 'nayan-ui/styles', signatures: [expect.stringContaining('buildStyles(options: EngineStylesOptions)')] }],
      unavailable: []
    });
    const symbol = await client.callTool({ name: search, arguments: { query: 'SparklesIcon', platform: 'android', limit: 1 } });
    expect(symbol.structuredContent).toMatchObject({
      results: [{ id: 'module-icons' }],
      api: [{ name: 'SparklesIcon', importPath: 'nayan-ui/icons', platforms: ['native'] }]
    });
  } finally {
    await client.close();
  }
});

test('component discovery, batched docs, platform source, themes and guide sections work over stdio', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const buttons = await client.callTool({ name: 'list_components', arguments: { query: 'button', platform: 'web', limit: 1 } });
    expect(buttons.structuredContent).toMatchObject({ components: [{ symbol: 'NButton' }], nextOffset: 1 });
    const next = await client.callTool({ name: 'list_components', arguments: { query: 'button', platform: 'web', limit: 1, offset: 1 } });
    expect(next.structuredContent).not.toMatchObject({ components: [{ symbol: 'NButton' }] });

    const docs = await client.callTool({ name: 'get_component_docs', arguments: { components: ['image', 'NList', 'NInput'] } });
    expect(docs.structuredContent).toMatchObject({
      components: [
        { symbol: 'NImage', markdown: expect.stringContaining('fallbackSource={fallback}') },
        { symbol: 'NList', markdown: expect.stringContaining('keyExtractor=') },
        { symbol: 'NInput', markdown: expect.stringContaining('onChangeText={setName}') }
      ],
      unavailable: []
    });
    const partial = await client.callTool({
      name: 'get_component_docs',
      arguments: { components: ['NImage', 'useNSystemBars'], platform: 'web' }
    });
    expect(partial.structuredContent).toMatchObject({ components: [{ symbol: 'NImage' }], unavailable: ['useNSystemBars'] });
    const source = await client.callTool({ name: 'get_component_source_code', arguments: { components: ['NInput'], platform: 'web' } });
    expect(source.structuredContent).toMatchObject({ files: [{ name: 'NInput', path: 'src/components/NInput.web.tsx' }] });
    const theme = await client.callTool({ name: 'get_theme_variables', arguments: { mode: 'dark' } });
    expect(theme.structuredContent).toMatchObject({ palettes: { dark: { background: expect.stringMatching(/^#[0-9a-f]{6}$/) } } });
    expect(theme.structuredContent).not.toMatchObject({ palettes: { light: expect.any(Object) } });

    const guide = await client.callTool({ name: 'get_docs', arguments: { path: '/game-engine/particles', sectionLimit: 1 } });
    expect(guide.structuredContent).toMatchObject({
      entry: { id: 'guide-particles' },
      sections: [{ id: 'guide-particles--effects' }],
      nextOffset: 1
    });
    const section = await client.callTool({ name: 'get_docs', arguments: { path: '/game-engine/particles#particle-presets' } });
    expect(section.structuredContent).toMatchObject({
      entry: { id: 'guide-particles--particle-presets', markdown: expect.stringContaining('effects.fire') },
      sections: []
    });
    const rejected = await client.callTool({ name: 'get_docs', arguments: { path: 'file:///etc/hosts' } });
    expect(rejected.isError).toBe(true);
    const tooMany = await client.callTool({ name: 'get_component_docs', arguments: { components: ['NInput', 'NButton', 'NImage', 'NList'] } });
    expect(tooMany.isError).toBe(true);
  } finally {
    await client.close();
  }
});

test('every documented component prop has an exact API signature on its platform', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const { attributes, components, native } = componentAttributes;
    const nativeComponents: Partial<typeof components> = native;
    for (const platform of ['web', 'ios'] as const) {
      for (const { symbol, importPath, platforms } of componentReferences) {
        if (!platforms.some((supported) => supported === platform) || symbol.startsWith('use')) continue;
        const definition = (platform === 'ios' && nativeComponents[symbol]) || components[symbol];
        const props = definition.props.map((index) => attributes[index]!.name);
        for (let offset = 0; offset < props.length; offset += 3) {
          const batch = props.slice(offset, offset + 3);
          const result = await client.callTool({
            name: apiTool,
            arguments: { names: batch.map((prop) => `${symbol}.${prop}`), importPath, platform }
          });
          expect(result.structuredContent).toMatchObject({
            unavailable: [],
            entries: expect.arrayContaining(
              batch.map((member) =>
                expect.objectContaining({ name: symbol, member, category: 'prop', signatures: expect.arrayContaining([expect.any(String)]) })
              )
            )
          });
        }
      }
    }
  } finally {
    await client.close();
  }
});

test('web file inputs expose inherited props and both change handler types', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const names = ['NInput.accept', 'NInput.multiple', 'NInput.onChange'];
    const web = await client.callTool({ name: apiTool, arguments: { names, platform: 'web' } });
    expect(web.structuredContent).toMatchObject({
      entries: [
        { member: 'accept', signatures: ['accept?: string | undefined'] },
        { member: 'multiple', signatures: ['multiple?: boolean | undefined'] },
        {
          member: 'onChange',
          signatures: expect.arrayContaining([expect.stringContaining('HTMLInputElement'), expect.stringContaining('ComponentTextChange')])
        }
      ],
      unavailable: []
    });
    const ios = await client.callTool({ name: apiTool, arguments: { names, platform: 'ios' } });
    expect(ios.structuredContent).toMatchObject({
      entries: [{ member: 'onChange', signatures: [expect.stringContaining('value: string')] }],
      unavailable: names.slice(0, 2)
    });
  } finally {
    await client.close();
  }
});

test('hyphenated public props can be discovered and looked up with dot or bracket syntax', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const props = await client.callTool({
      name: apiTool,
      arguments: { names: ['NPress.aria-pressed', 'NPress["aria-describedby"]', "NPress['aria-pressed']"], platform: 'web' }
    });
    expect(props.structuredContent).toMatchObject({
      entries: [
        { member: 'aria-pressed', category: 'prop', signatures: ['"aria-pressed"?: boolean | undefined'] },
        { member: 'aria-describedby', category: 'prop', signatures: ['"aria-describedby"?: string | undefined'] },
        { member: 'aria-pressed', category: 'prop' }
      ],
      unavailable: []
    });
    const owner = await client.callTool({ name: apiTool, arguments: { names: ['NPress'], platform: 'android' } });
    expect(owner.structuredContent).toMatchObject({
      entries: [{ members: expect.arrayContaining(['aria-pressed', 'aria-describedby']) }]
    });
    const symbol = await client.callTool({ name: search, arguments: { query: '`NPress["aria-pressed"]`', platform: 'web' } });
    expect(symbol.structuredContent).toMatchObject({
      results: [{ id: 'component-press' }],
      api: [{ name: 'NPress', member: 'aria-pressed', category: 'prop' }]
    });
  } finally {
    await client.close();
  }
});

test('API misses explain how to recover from symbol, member, import, and platform mismatches', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const mixed = await client.callTool({
      name: apiTool,
      arguments: { names: ['World.setView', 'World.noSuchMethod', 'UnknownNayanExport'], platform: 'web' }
    });
    expect(mixed.structuredContent).toMatchObject({
      entries: [{ name: 'World', member: 'setView' }],
      unavailable: ['World.noSuchMethod', 'UnknownNayanExport'],
      misses: [
        { name: 'World.noSuchMethod', reason: 'unknown_member', hint: expect.stringContaining('owner') },
        { name: 'UnknownNayanExport', reason: 'unknown_symbol', hint: expect.stringContaining('search_nayan_ui_docs') }
      ]
    });
    const scope = await client.callTool({ name: apiTool, arguments: { names: ['World'], importPath: 'nayan-ui/storage' } });
    expect(scope.structuredContent).toMatchObject({
      unavailable: ['World'],
      misses: [{ name: 'World', reason: 'wrong_import', hint: expect.stringContaining('importPath') }]
    });
    const platform = await client.callTool({
      name: apiTool,
      arguments: { names: ['World'], platform: 'ios', importPath: 'nayan-ui/web' }
    });
    expect(platform.structuredContent).toMatchObject({
      unavailable: ['World'],
      misses: [{ name: 'World', reason: 'unavailable_on_platform', hint: expect.stringContaining('platform') }]
    });
  } finally {
    await client.close();
  }
});

test('exact icon imports and Games documentation are reachable through search', async () => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const icon = await client.callTool({ name: search, arguments: { query: 'nayan-ui/icons/components/sparkles', platform: 'web', limit: 1 } });
    expect(icon.structuredContent).toMatchObject({
      results: [{ id: 'module-icon-components' }],
      api: [{ name: 'SparklesIcon', importPath: 'nayan-ui/icons/components/sparkles' }]
    });
    const outline = await client.callTool({ name: search, arguments: { query: 'nayan-ui/icons/check', platform: 'ios', limit: 1 } });
    expect(outline.structuredContent).toMatchObject({
      results: [{ id: 'module-icon-paths' }],
      api: [{ name: 'default', importPath: 'nayan-ui/icons/check' }]
    });
    const missing = await client.callTool({ name: search, arguments: { query: 'nayan-ui/icons/components/nonexistent-icon' } });
    expect(missing.structuredContent).toMatchObject({ results: [] });

    const games = await client.callTool({ name: search, arguments: { query: 'nayan-ui/games', kind: 'module', limit: 1 } });
    const url = 'https://www.nayanui.com/modules/games';
    expect(games.structuredContent).toMatchObject({ results: [{ id: 'module-games', url }] });
    for (const path of [url, '/modules/games', 'nayan-ui://docs/module-games', `${url}/?source=mcp`]) {
      const doc = await client.callTool({ name: 'get_docs', arguments: { path } });
      expect(doc.structuredContent).toMatchObject({ entry: { id: 'module-games' } });
    }
    const overview = await client.callTool({ name: 'get_docs', arguments: { path: '/game-engine' } });
    expect(overview.structuredContent).toMatchObject({ entry: { id: 'guide-overview' } });
    const agent = await client.callTool({ name: search, arguments: { query: 'nayan-ui/mcp', limit: 1 } });
    expect(agent.structuredContent).toMatchObject({ results: [{ id: 'guide-agent-guide' }] });
  } finally {
    await client.close();
  }
});

test.each([
  ['react', '/react/installation', 'nextjs-and-vite'],
  ['react-native', '/react-native/installation', 'pause-on-blur']
])('get_docs serves canonical and legacy %s installation links and anchors', async (guide, canonical, anchor) => {
  const { client, transport } = localConnection();
  try {
    await client.connect(transport);
    const url = `https://www.nayanui.com${canonical}`;
    const legacy = `/game-engine/${guide}`;
    for (const path of [canonical, url, legacy]) {
      const result = await client.callTool({ name: 'get_docs', arguments: { path } });
      expect(result.structuredContent).toMatchObject({ entry: { id: `guide-${guide}`, url } });
    }
    for (const path of [`${canonical}#${anchor}`, `${url}/?from=docs#${anchor}`, `${legacy}#${anchor}`]) {
      const result = await client.callTool({ name: 'get_docs', arguments: { path } });
      expect(result.structuredContent).toMatchObject({
        entry: { id: `guide-${guide}--${anchor}`, url: `${url}#${anchor}` },
        sections: []
      });
    }
  } finally {
    await client.close();
  }
});

test('validation rejects unexpected arguments and accepts only catalog IDs and URIs', async () => {
  const { client, transport, diagnostics } = localConnection();
  try {
    await client.connect(transport);
    for (const args of [
      { query: 'nayan', extra: true },
      { query: 'x'.repeat(321) },
      { query: 'button', limit: 16 },
      { query: 'button', platform: 'desktop' }
    ]) {
      const invalid = await client.callTool({ name: search, arguments: args });
      expect(invalid.isError).toBe(true);
    }
    const filtered = await client.callTool({ name: search, arguments: { query: 'useNSystemBars', kind: 'component', platform: 'web' } });
    expect(filtered.structuredContent).toMatchObject({ results: [] });

    const privateMarker = 'local-test-marker-987654';
    const miss = await client.callTool({ name: get, arguments: { id: privateMarker } });
    expect(miss.isError).toBe(true);
    await expect(client.readResource({ uri: 'nayan-ui://docs/nonexistent' })).rejects.toThrow();
    await expect(client.readResource({ uri: 'file:///not-a-document' })).rejects.toThrow();
    expect(diagnostics()).toContain('"outcome":"not_found"');
    expect(diagnostics()).not.toContain(privateMarker);
  } finally {
    await client.close();
  }
});
