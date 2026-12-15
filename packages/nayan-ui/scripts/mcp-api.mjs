import { readFile, realpath } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import ts from 'typescript';

const typeFormat = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
const publicMember = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
const bounded = (values, max) => [...new Set(values)].filter((value) => value.length <= max).slice(0, 8);

export async function readMcpApi(root) {
  const { exports } = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
  const src = resolve(root, 'src');
  const canonicalSrc = resolve(await realpath(root), 'src');
  const entryPoints = Object.entries(exports).flatMap(([path, conditions]) => {
    const source = conditions?.['react-native']?.source;
    return source?.startsWith('./src/') && !path.startsWith('./icons/')
      ? [[path === '.' ? 'nayan-ui' : 'nayan-ui' + path.slice(1), resolve(root, source)]]
      : [];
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
    const program = ts.createProgram([...new Set(entryPoints.map(([, file]) => file))], compilerOptions, host);
    const checker = program.getTypeChecker();
    const symbols = new Map();
    for (const [importPath, file] of entryPoints) {
      const entry = program.getSourceFile(file);
      const module = entry && checker.getSymbolAtLocation(entry);
      if (!module) throw new Error(`Could not read MCP public exports from ${file}.`);
      for (const exported of checker.getExportsOfModule(module)) {
        const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
        const declaration = target.valueDeclaration ?? target.declarations?.[0];
        if (!publicMember.test(exported.name) || !declaration || !isLocal(declaration)) continue;
        const key = `${exported.name}:${declaration.getSourceFile().fileName}:${declaration.pos}`;
        if (!symbols.has(key)) symbols.set(key, { target, declaration, name: exported.name, imports: new Set() });
        symbols.get(key).imports.add(importPath);
      }
    }

    function documentation(symbol) {
      return ts.displayPartsToString(symbol.getDocumentationComment(checker)).slice(0, 600);
    }

    function signatures(type, name, node, optional = '') {
      const calls = type.getCallSignatures();
      return bounded(
        calls.length
          ? calls.map((call) => `${name}${optional}${checker.signatureToString(call, node, typeFormat)}`)
          : [`${name}${optional}: ${checker.typeToString(type, node, typeFormat)}`],
        1200
      );
    }

    function memberInfo(type, names, category) {
      for (const symbol of checker.getPropertiesOfType(type)) {
        const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
        if (!declaration || !isLocal(declaration) || !publicMember.test(symbol.name)) continue;
        if (
          ts.canHaveModifiers(declaration) &&
          ts.getModifiers(declaration)?.some((m) => [ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword].includes(m.kind))
        )
          continue;
        const memberType = checker.getTypeOfSymbolAtLocation(symbol, declaration);
        const optional = (symbol.flags & ts.SymbolFlags.Optional) !== 0 ? '?' : '';
        const memberSignatures = signatures(memberType, symbol.name, declaration, optional);
        const prior = names.get(symbol.name);
        names.set(symbol.name, {
          name: symbol.name,
          category: prior?.category ?? category,
          signatures: bounded([...(prior?.signatures ?? []), ...memberSignatures], 1200),
          description: prior?.description || documentation(symbol)
        });
      }
    }

    for (const { target, declaration, name, imports } of symbols.values()) {
      const isClass = (target.flags & ts.SymbolFlags.Class) !== 0;
      const isType = (target.flags & ts.SymbolFlags.Value) === 0;
      const value = isType ? checker.getDeclaredTypeOfSymbol(target) : checker.getTypeOfSymbolAtLocation(target, declaration);
      const members = new Map();
      const calls = value.getCallSignatures();
      const constructors = value.getConstructSignatures();
      if (isClass || isType) memberInfo(checker.getDeclaredTypeOfSymbol(target), members, 'member');
      if (!calls.length && !isType) memberInfo(value, members, isClass ? 'static' : 'member');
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
            entry === 'nayan-ui/animations'
        );
      if (isComponent && !isType && !isClass) {
        for (const call of value.isUnion() ? value.types.flatMap((type) => type.getCallSignatures()) : calls) {
          const [props] = call.getParameters();
          const node = props?.valueDeclaration ?? props?.declarations?.[0];
          if (props && node) memberInfo(checker.getTypeOfSymbolAtLocation(props, node), members, 'prop');
        }
      }

      let declarationText;
      if (isClass) {
        declarationText = constructors.length
          ? constructors.map((call) => `new ${name}${checker.signatureToString(call, declaration, typeFormat)}`)
          : [`class ${name}`];
      } else if (isType) {
        declarationText = [declaration.getText()];
      } else {
        declarationText = signatures(value, name, declaration);
      }
      const record = {
        name,
        typeOnly: isType,
        imports: [...imports].sort(
          (a, b) =>
            Number(a === 'nayan-ui' || a === 'nayan-ui/modules') - Number(b === 'nayan-ui' || b === 'nayan-ui/modules') || a.localeCompare(b, 'en')
        ),
        path: relative(root, declaration.getSourceFile().fileName).split(sep).join('/'),
        signatures: bounded(declarationText, 2800),
        description: documentation(target),
        members: [...members.values()].filter(({ name }) => name !== 'prototype').sort((a, b) => a.name.localeCompare(b.name, 'en'))
      };
      const key = JSON.stringify(record);
      const previous = candidates.get(key);
      if (previous) previous.platforms.push(platform);
      else candidates.set(key, { ...record, platforms: [platform] });
    }
  }

  return [...candidates.values()];
}
