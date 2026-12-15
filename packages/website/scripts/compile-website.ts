import { resolve } from 'node:path';

const output = resolve(import.meta.dir, '../.next/standalone');

// Next loads its generated routes dynamically. Keep its traced files on disk for
// package aliases, native libraries and other runtime data.
const { exitCode } = Bun.spawnSync(
  [
    process.execPath,
    'compile',
    './packages/website/server.js',
    'packages/website/.next/server/**/*.js',
    './node_modules/sharp/dist/index.mjs',
    './node_modules/@napi-rs/canvas/index.js',
    '--production',
    '--compile-in-place',
    '--aot-allow-code-from-disk',
    '--compile-autoload-package-json',
    '--compile-exec-argv=--expose-gc',
    '--outfile',
    './nayan-website'
  ],
  { cwd: output, stdout: 'inherit', stderr: 'inherit' }
);

process.exitCode = exitCode;
