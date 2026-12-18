import { readFile, realpath } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { apiMemberPattern, apiOwnerPattern } from '../cli/mcp/api-names.ts';
import { iconOutlineType, namedIconOmittedProps, namedIconProps, readIconExports } from './icon-exports.mjs';

const typeFormat = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
const unique = (values) => [...new Set(values)];
const nativeSource = './src/';
const webTypes = './lib/web/types/src/';
const compatibilityImports = new Set(['nayan-ui', 'nayan-ui/modules']);

function isNonPublic(declaration) {
  return (
    ts.canHaveModifiers(declaration) && Boolean(ts.getCombinedModifierFlags(declaration) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected))
  );
}

export async function readMcpApi(root) {
  const { exports } = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
  const src = resolve(root, 'src');
  const canonicalSrc = resolve(await realpath(root), 'src');
  const entryPoints = Object.entries(exports).flatMap(([path, conditions]) => {
    const source = conditions?.['react-native']?.source;
    const types = conditions?.types;
    const file = source?.startsWith(nativeSource)
      ? source
      : types?.startsWith(webTypes) && types.replace(webTypes, nativeSource).replace(/\.d\.ts$/, '.ts');
    if (path === './icons') return [{ importPath: 'nayan-ui/icons', file: resolve(src, 'components/icons/index.ts') }];
    if (!file || path === './web') return []; // The browser entry aliases the root web profile.
    return [{ importPath: 'nayan-ui' + path.slice(1), file: resolve(root, file) }];
  });
  const candidates = new Map();
  const localFiles = new Map();
  function isLocal(node) {
    const file = node.getSourceFile().fileName;
    if (!localFiles.has(file)) {
      const physical = file.startsWith(src + sep) ? ts.sys.realpath?.(file) : undefined;
      localFiles.set(file, Boolean(physical?.startsWith(canonicalSrc + sep)));
    }
    return localFiles.get(file);
  }

  for (const platform of ['web', 'native']) {
    const config = ts.readConfigFile(resolve(root, 'tsconfig.json'), ts.sys.readFile);
    if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
    const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
    const compilerOptions = {
      ...options,
      moduleSuffixes: platform === 'web' ? ['.web', ''] : ['.native', ''],
      types: ['react']
    };
    const host = ts.createCompilerHost(compilerOptions);
    const resolutionCache = ts.createModuleResolutionCache(root, host.getCanonicalFileName, compilerOptions);
    host.resolveModuleNameLiterals = (literals, importer) =>
      literals.map(({ text }) => {
        if (importer.startsWith(src + sep) && text.startsWith('.') && !extname(text)) {
          // Match the browser bundle's extension order, including .web.tsx beside a native .ts file.
          const stem = resolve(dirname(importer), text);
          const suffix = platform === 'web' ? '.web' : '.native';
          for (const [extension, kind] of [
            ['.ts', ts.Extension.Ts],
            ['.tsx', ts.Extension.Tsx]
          ]) {
            const path = stem + suffix + extension;
            if (host.fileExists(path)) return { resolvedModule: { resolvedFileName: path, extension: kind, isExternalLibraryImport: false } };
          }
        }
        return ts.resolveModuleName(text, importer, compilerOptions, host, resolutionCache);
      });
    const program = ts.createProgram(unique(entryPoints.map(({ file }) => file)), compilerOptions, host);
    const checker = program.getTypeChecker();
    const symbols = new Map();
    for (const { importPath, file } of entryPoints) {
      const entry = program.getSourceFile(file);
      const module = entry && checker.getSymbolAtLocation(entry);
      if (!module) throw new Error(`Could not read MCP public exports from ${file}.`);
      for (const exported of checker.getExportsOfModule(module)) {
        const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
        const declaration = target.valueDeclaration ?? target.declarations?.[0];
        if (!apiOwnerPattern.test(exported.name) || !declaration || !isLocal(declaration)) continue;
        // A runtime declaration can be re-exported as a type, including through a barrel.
        const typeOnly = !(target.flags & ts.SymbolFlags.Value) || Boolean(checker.getTypeOnlyAliasDeclaration(exported, ts.SymbolFlags.Value));
        const key = `${exported.name}:${declaration.getSourceFile().fileName}:${declaration.pos}:${typeOnly}`;
        if (!symbols.has(key)) symbols.set(key, { target, declaration, name: exported.name, typeOnly, imports: new Set() });
        symbols.get(key).imports.add(importPath);
      }
    }

    function documentation(symbol) {
      return ts.displayPartsToString(symbol.getDocumentationComment(checker)).slice(0, 600);
    }

    function signatures(type, name, node, optional = '') {
      const calls = type.getCallSignatures();
      return calls.length
        ? calls.map((call) => `${name}${optional}${checker.signatureToString(call, node, typeFormat)}`)
        : [`${name}${optional}: ${checker.typeToString(type, node, typeFormat)}`];
    }

    function signaturesForMember(symbol, property, node) {
      const type = checker.getTypeOfSymbol(symbol);
      if (symbol.flags & ts.SymbolFlags.Accessor) {
        const accessors = [];
        for (const declaration of symbol.declarations ?? []) {
          if (isNonPublic(declaration)) continue;
          if (ts.isGetAccessorDeclaration(declaration)) {
            accessors.push(`get ${property}(): ${checker.typeToString(type, node, typeFormat)}`);
          } else if (ts.isSetAccessorDeclaration(declaration)) {
            const [parameter] = declaration.parameters;
            if (parameter) {
              const writeType = checker.getTypeAtLocation(parameter);
              accessors.push(`set ${property}(${parameter.name.getText()}: ${checker.typeToString(writeType, node, typeFormat)})`);
            }
          }
        }
        if (accessors.length) return accessors;
      }

      const optional = (symbol.flags & ts.SymbolFlags.Optional) !== 0 ? '?' : '';
      const readonly =
        (ts.getCheckFlags(symbol) & ts.CheckFlags.Readonly) !== 0 ||
        (ts.getDeclarationModifierFlagsFromSymbol(symbol) & ts.ModifierFlags.Readonly) !== 0;
      return readonly
        ? [`readonly ${property}${optional}: ${checker.typeToString(type, node, typeFormat)}`]
        : signatures(type, property, node, optional);
    }

    function memberInfo(type, names, category, context) {
      for (const symbol of checker.getPropertiesOfType(type)) {
        const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
        if (!apiMemberPattern.test(symbol.name) || (declaration && isNonPublic(declaration))) continue;
        const local = declaration && isLocal(declaration);
        // Include inherited and mapped props from React and React Native. Only embed
        // documentation from the package, and keep general API members package-local.
        if (category !== 'prop' && !local) continue;
        const property = apiOwnerPattern.test(symbol.name) ? symbol.name : JSON.stringify(symbol.name);
        const memberSignatures = signaturesForMember(symbol, property, context ?? declaration);
        const key = category === 'static' ? `static:${symbol.name}` : symbol.name;
        const prior = names.get(key);
        names.set(key, {
          name: symbol.name,
          category: prior?.category ?? category,
          signatures: unique([...(prior?.signatures ?? []), ...memberSignatures]),
          description: prior?.description || (local ? documentation(symbol) : '')
        });
      }
    }

    for (const { target, declaration, name, typeOnly, imports } of symbols.values()) {
      const isClass = (target.flags & ts.SymbolFlags.Class) !== 0;
      const value = typeOnly ? checker.getDeclaredTypeOfSymbol(target) : checker.getTypeOfSymbolAtLocation(target, declaration);
      const members = new Map();
      const calls = value.getCallSignatures();
      const constructors = typeOnly ? [] : value.getConstructSignatures().filter(({ declaration }) => !declaration || !isNonPublic(declaration));
      if (isClass || typeOnly) memberInfo(checker.getDeclaredTypeOfSymbol(target), members, 'member');
      if (!calls.length && !typeOnly) memberInfo(value, members, isClass ? 'static' : 'member');
      const isComponent =
        /^[A-Z]/.test(name) &&
        [...imports].some(
          (entry) =>
            entry === 'nayan-ui/components' ||
            entry === 'nayan-ui/charts' ||
            entry === 'nayan-ui/games' ||
            entry === 'nayan-ui/drawing' ||
            entry === 'nayan-ui/video' ||
            entry === 'nayan-ui/markdown' ||
            entry === 'nayan-ui/animations' ||
            entry.startsWith('nayan-ui/icons')
        );
      const callable = value.isUnion() ? value.types.flatMap((type) => type.getCallSignatures()) : calls;
      if (isComponent && !typeOnly && !isClass) {
        for (const call of callable) {
          const [props] = call.getParameters();
          if (props) memberInfo(checker.getTypeOfSymbol(props), members, 'prop', declaration);
        }
      }

      let declarationText;
      if (isClass) {
        declarationText = constructors.length
          ? constructors.map((call) => `new ${name}${checker.signatureToString(call, declaration, typeFormat)}`)
          : [`class ${name}`];
      } else if (typeOnly) {
        declarationText = [declaration.getText()];
      } else {
        declarationText = signatures(value, name, declaration);
      }
      const record = {
        name,
        typeOnly,
        imports: [...imports].sort((a, b) => Number(compatibilityImports.has(a)) - Number(compatibilityImports.has(b)) || a.localeCompare(b, 'en')),
        path: relative(root, declaration.getSourceFile().fileName).split(sep).join('/'),
        signatures: unique(declarationText),
        description: documentation(target),
        members: [...members.values()].filter(({ name }) => name !== 'prototype').sort((a, b) => a.name.localeCompare(b.name, 'en'))
      };
      const key = JSON.stringify(record);
      const previous = candidates.get(key);
      if (previous) previous.platforms.push(platform);
      else candidates.set(key, { ...record, platforms: [platform] });
    }
  }

  const { icons, preferred } = readIconExports();
  return {
    records: [...candidates.values()],
    icons: icons.map(({ slug, name }) => ({ slug, name, preferred: preferred.get(name) === slug })),
    namedIconProps,
    namedIconOmittedProps,
    iconOutlineType
  };
}
