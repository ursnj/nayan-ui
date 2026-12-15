import { cp } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const website = resolve(import.meta.dir, '..');
const app = join(website, '.next/standalone/packages/website');

await Promise.all([
  cp(join(website, 'public'), join(app, 'public'), { recursive: true }),
  cp(join(website, '.next/static'), join(app, '.next/static'), { recursive: true })
]);
