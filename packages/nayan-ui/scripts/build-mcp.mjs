import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { isBuiltin } from 'node:module';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { readMcpSources } from './mcp-sources.mjs';
import { readMcpApi } from './mcp-api.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const outputDir = process.argv[2] ? resolve(process.argv[2]) : join(root, 'cli');
const embedded = {
  ...(await readMcpSources(root)),
  compressedApi: gzipSync(JSON.stringify(await readMcpApi(root))).toString('base64')
};
const result = await Bun.build({
  entrypoints: [join(root, 'cli/mcp/stdio.ts')],
  naming: 'mcp-server.mjs',
  tsconfig: join(root, 'cli/mcp/tsconfig.json'),
  target: 'node',
  format: 'esm',
  minify: { whitespace: true },
  metafile: true,
  plugins: [
    {
      name: 'nayan-mcp-embedded',
      setup(build) {
        build.onResolve({ filter: /^nayan-mcp:embedded$/ }, () => ({ path: 'embedded', namespace: 'nayan-mcp' }));
        build.onLoad({ filter: /^embedded$/, namespace: 'nayan-mcp' }, () => ({
          contents: JSON.stringify(embedded),
          loader: 'json'
        }));
      }
    }
  ]
});
const [artifact] = result.outputs;
if (!result.success || !artifact || result.outputs.length !== 1) throw new Error('Expected one MCP bundle.');

const metafile = typeof result.metafile === 'string' ? JSON.parse(result.metafile) : result.metafile;
const [output] = Object.values(metafile.outputs);
const unbundled = output.imports.filter(({ path }) => !isBuiltin(path));
if (unbundled.length) throw new Error('The MCP bundle contains unresolved runtime dependencies.');

const packageRoots = new Set();
const marker = `${sep}node_modules${sep}`;
for (const [input, { bytesInOutput }] of Object.entries(output.inputs)) {
  const path = resolve(input);
  const start = path.lastIndexOf(marker);
  if (start === -1 || !bytesInOutput) continue;
  const parts = path.slice(start + marker.length).split(sep);
  const packageName = parts.slice(0, parts[0].startsWith('@') ? 2 : 1).join(sep);
  packageRoots.add(path.slice(0, start + marker.length) + packageName);
}

const dependencies = new Map();
for (const folder of [...packageRoots].sort()) {
  const { name, version, license } = JSON.parse(await readFile(join(folder, 'package.json'), 'utf8'));
  const filenames = (await readdir(folder)).filter((name) => /^(?:LICENSE|LICENCE|NOTICE)(?:\.[a-z]+)?$/i.test(name)).sort();
  if (!filenames.length || !license) throw new Error(`Missing license material for ${name}@${version}.`);
  const notices = await Promise.all(filenames.map(async (file) => `${file}\n${await readFile(join(folder, file), 'utf8')}`));
  const purl = `pkg:npm/${name.split('/').map(encodeURIComponent).join('/')}@${encodeURIComponent(version)}`;
  dependencies.set(purl, {
    component: { type: 'library', 'bom-ref': purl, name, version, purl, licenses: [{ expression: license }] },
    notice: `${name}@${version}\n\n${notices.join('\n\n')}`
  });
}

const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const bytes = new Uint8Array(await artifact.arrayBuffer());
const sbom = {
  $schema: 'https://cyclonedx.org/schema/bom-1.6.schema.json',
  bomFormat: 'CycloneDX',
  specVersion: '1.6',
  version: 1,
  metadata: {
    component: {
      type: 'application',
      name: 'nayan-ui-mcp',
      version,
      hashes: [{ alg: 'SHA-256', content: createHash('sha256').update(bytes).digest('hex') }]
    }
  },
  components: [...dependencies.values()].map(({ component }) => component)
};
const notices = [...dependencies.values()].map(({ notice }) => notice).join('\n\n---\n\n');

await Promise.all([
  Bun.write(join(outputDir, 'mcp-server.mjs'), bytes),
  Bun.write(join(outputDir, 'mcp-notices.txt'), `${notices}\n`),
  Bun.write(join(outputDir, 'mcp-sbom.json'), `${JSON.stringify(sbom, null, 2)}\n`)
]);
