import { readFile, realpath } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { componentReferences } from '../../website/src/services/ui/component-reference.ts';

const extensions = ['.ts', '.tsx', '/index.ts', '/index.tsx'];

export async function readMcpSources(root) {
  const src = resolve(root, 'src');
  const realRoot = await realpath(root);
  const modules = new Map();

  async function packageText(path, directory = realRoot) {
    const resolved = await realpath(path);
    if (!resolved.startsWith(directory + sep)) throw new Error(`MCP source resolves outside its package directory: ${path}`);
    return readFile(resolved, 'utf8');
  }

  async function readModule(path) {
    if (!path.startsWith(src + sep)) throw new Error('MCP source must stay inside the engine package.');
    if (!modules.has(path)) {
      let found;
      for (const extension of extensions) {
        const file = path + extension;
        const text = await packageText(file, resolve(realRoot, 'src')).catch((error) => {
          if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
          return undefined;
        });
        if (text !== undefined) {
          found = { file, text };
          break;
        }
      }
      modules.set(path, found);
    }
    return modules.get(path);
  }

  async function findExport(path, name, visited = new Set()) {
    const key = `${path}:${name}`;
    if (visited.has(key)) return undefined;
    visited.add(key);
    const source = await readModule(path);
    if (!source) return undefined;
    const ast = ts.createSourceFile(source.file, source.text, ts.ScriptTarget.Latest);
    for (const statement of ast.statements) {
      if (
        !ts.isExportDeclaration(statement) ||
        statement.isTypeOnly ||
        !statement.moduleSpecifier ||
        !ts.isStringLiteral(statement.moduleSpecifier) ||
        !statement.moduleSpecifier.text.startsWith('.')
      )
        continue;

      const target = resolve(dirname(source.file), statement.moduleSpecifier.text);
      if (statement.exportClause && !ts.isNamedExports(statement.exportClause)) continue;
      const named = statement.exportClause?.elements.find((item) => !item.isTypeOnly && item.name.text === name);
      if (statement.exportClause && !named) continue;
      const match = await findExport(target, named?.propertyName?.text ?? name, visited);
      if (match) return match;
    }

    for (const statement of ast.statements) {
      if (!statement.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)) continue;
      if (ts.isVariableStatement(statement) && statement.declarationList.declarations.some((item) => item.name.getText(ast) === name)) return source;
      if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) && statement.name?.text === name) return source;
    }
    return undefined;
  }

  function content({ file, text }) {
    if (Buffer.byteLength(text) > 32 * 1024) throw new Error(`MCP component source is too large: ${file}`);
    return { path: relative(root, file).split(sep).join('/'), text };
  }

  const sources = {};
  for (const { module, symbol } of componentReferences) {
    const source = await findExport(resolve(src, module, 'index'), symbol);
    if (!source) throw new Error(`Missing public source for ${symbol} from ${module}.`);
    const stem = source.file.replace(/\.tsx?$/, '');
    sources[symbol] = { default: content(source) };
    for (const platform of ['web', 'native', 'ios', 'android']) {
      const variant = await readModule(`${stem}.${platform}`);
      if (variant) sources[symbol][platform] = content(variant);
    }
  }

  const palettePath = 'native/components/rust/theme.rs';
  const theme = await packageText(resolve(root, palettePath));
  const palettes = Object.fromEntries(
    ['light', 'dark'].map((mode) => {
      const body = theme.match(new RegExp(`const ${mode.toUpperCase()}:.*?= &\\[([\\s\\S]*?)\\];`))?.[1];
      const tokens = [...(body ?? '').matchAll(/\("([a-z-]+)", \[(\d+), (\d+), (\d+)\]\)/g)];
      if (!tokens.length) throw new Error(`Missing engine palette for ${mode}.`);
      const colors = Object.fromEntries(
        tokens.map(([, name, ...channels]) => [name, '#' + channels.map((value) => Number(value).toString(16).padStart(2, '0')).join('')])
      );
      return [mode, colors];
    })
  );
  return { sources, theme: { path: palettePath, palettes } };
}
