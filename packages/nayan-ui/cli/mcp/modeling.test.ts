import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../index.mjs', import.meta.url));

async function run(args: string[], cwd: string, input = '', modelingHome = Bun.env.NAYAN_MODELING_HOME) {
  const process = Bun.spawn(['node', cli, ...args], {
    cwd,
    env: { ...Bun.env, NAYAN_MODELING_HOME: modelingHome, SCULTA_MCP_ROOT: '', SCULTA_MCP_LOG: '' },
    stdin: Buffer.from(input),
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const [code, stdout, stderr] = await Promise.all([process.exited, new Response(process.stdout).text(), new Response(process.stderr).text()]);
  return { code, stdout, stderr };
}

test('the CLI explains how to build the Rust tools when no binaries are installed', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'nayan-model-build-'));
  try {
    const result = await run(['model', 'version'], fixture, '', fixture);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain('nayan-ui model build');
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

const nativeTest = test.skipIf((await run(['model', 'version'], process.cwd())).code !== 0);

nativeTest('model CLI forwards script input, output paths and exit codes to Sculta', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'nayan-model-cli-'));
  try {
    const result = await run(['model', 'eval', '--json', '--out', 'part.glb', '-'], fixture, 'part = box(4, 2, 0.4) | cut(cyl(0.5, 1))');
    expect(result.code).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ ok: true, parts: { part: { watertight: true, genus: 1 } } });
    expect((await readFile(join(fixture, 'part.glb'))).subarray(0, 4).toString()).toBe('glTF');

    const failed = await run(['model', 'eval', '--json', '-'], fixture, 'part = unknown()');
    expect(failed.code).toBe(1);
    expect(JSON.parse(failed.stdout)).toMatchObject({ ok: false });
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

nativeTest('modeling MCP keeps scenes between calls and roots file output in the launch directory', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'nayan-model-mcp-'));
  const project = join(fixture, 'project');
  const outside = join(fixture, 'outside.glb');
  try {
    await mkdir(project);
    const call = (name: string, args: Record<string, unknown>) => ({ method: 'tools/call', params: { name, arguments: args } });
    const requests = [
      { method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
      { method: 'tools/list' },
      call('eval', { code: 'part = box(3, 2, 1)' }),
      call('tx', { action: 'checkpoint' }),
      call('eval', { code: 'extra = sphere(1)' }),
      call('tx', { action: 'rollback' }),
      call('inspect', {}),
      call('export', { path: 'part.glb', part: 'part' }),
      call('export', { path: outside, part: 'part' })
    ];
    const input = requests.map((request, id) => JSON.stringify({ jsonrpc: '2.0', id, ...request })).join('\n') + '\n';
    const result = await run(['mcp', '--modeling'], project, input);
    expect(result.code).toBe(0);
    expect(result.stderr).toBe('');
    const responses = result.stdout
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(responses[0]?.result.serverInfo.name).toBe('sculta-mcp');
    expect(responses[1]?.result.tools.map((tool: { name: string }) => tool.name)).toEqual(
      expect.arrayContaining(['eval', 'export', 'inspect', 'tx'])
    );
    expect(responses[6]?.result.content[0].text).toContain('part');
    expect(responses[6]?.result.content[0].text).not.toContain('extra');
    expect((await readFile(join(project, 'part.glb'))).subarray(0, 4).toString()).toBe('glTF');
    expect(responses[8]?.result.isError).toBe(true);
    expect(await Bun.file(outside).exists()).toBe(false);
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
