import { copyFile, cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const packageRoot = new URL('../../', import.meta.resolve('monaco-editor'));
const output = new URL('../public/monaco/', import.meta.url);

await mkdir(output, { recursive: true });
await Promise.all([
  cp(fileURLToPath(new URL('min/vs', packageRoot)), fileURLToPath(new URL('vs', output)), { recursive: true }),
  ...['LICENSE', 'ThirdPartyNotices.txt'].map((file) => copyFile(new URL(file, packageRoot), new URL(file, output)))
]);
