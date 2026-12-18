import { gunzipSync } from 'node:zlib';
import { compressedApi } from 'nayan-mcp:embedded';
import { componentFor, entryFor, entryInfo, moduleForImport, platforms as referencePlatforms } from './catalog';

export const apiNamePattern = /^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)?(?:\(\))?$/;
export const importPathPattern = /^nayan-ui(?:\/[a-z][a-z0-9-]*)*$/;
export const apiPlatforms = ['web', 'ios', 'android', 'native'] as const;
type ApiPlatform = (typeof apiPlatforms)[number];

interface MemberRecord {
  name: string;
  category: 'member' | 'static' | 'prop';
  signatures: string[];
  description: string;
}

interface ApiRecord {
  name: string;
  typeOnly: boolean;
  imports: string[];
  path: string;
  signatures: string[];
  description: string;
  platforms: ('web' | 'native')[];
  members: MemberRecord[];
}

interface NamedIcon {
  slug: string;
  name: string;
  preferred: boolean;
}

interface EmbeddedApi {
  records: ApiRecord[];
  icons: NamedIcon[];
  namedIconProps: string;
  namedIconOmittedProps: string[];
  iconOutlineType: string;
}

function indexByName<T extends { name: string }>(items: T[]) {
  const indexed = new Map<string, T[]>();
  for (const item of items) {
    const key = item.name.toLowerCase();
    const similar = indexed.get(key);
    if (similar) similar.push(item);
    else indexed.set(key, [item]);
  }
  return indexed;
}

function readCatalog() {
  const { records, icons, ...iconTypes } = JSON.parse(gunzipSync(Buffer.from(compressedApi, 'base64')).toString('utf8')) as EmbeddedApi;
  return {
    byName: indexByName(records),
    iconsByName: indexByName(icons),
    iconsBySlug: new Map(icons.map((icon) => [icon.slug, icon])),
    iconTypes
  };
}

let catalog: ReturnType<typeof readCatalog> | undefined;

function generatedIconRecords(owner: string, importPath?: string): ApiRecord[] {
  const { byName, iconsByName, iconsBySlug, iconTypes } = (catalog ??= readCatalog());
  const outlineSlug = owner === 'default' && importPath?.match(/^nayan-ui\/icons\/([^/]+)$/)?.[1];
  if (outlineSlug && iconsBySlug.has(outlineSlug)) {
    return [
      {
        name: 'default',
        typeOnly: false,
        imports: [`nayan-ui/icons/${outlineSlug}`],
        path: `lib/web/components/icons/paths/${outlineSlug}.d.ts`,
        platforms: ['web', 'native'],
        signatures: [`declare const outline: ${iconTypes.iconOutlineType};\nexport default outline;`],
        description: 'Prebuilt SVG path data for a Lucide icon.',
        members: []
      }
    ];
  }
  const icons = iconsByName.get(owner.toLowerCase()) ?? [];
  return icons
    .filter(({ preferred }) => preferred || importPath)
    .flatMap(({ slug, name, preferred }) =>
      (byName.get('npathicon') ?? []).map(({ members, platforms }) => {
        const subpath = `nayan-ui/icons/components/${slug}`;
        return {
          name,
          typeOnly: false,
          imports: preferred ? ['nayan-ui/icons', 'nayan-ui/icons/named', subpath] : [subpath],
          path: `lib/web/components/icons/named/components/${slug}.d.ts`,
          platforms,
          signatures: [`${name}(props: ${iconTypes.namedIconProps}): ReactElement`],
          description: 'Lucide icon component with a built-in outline.',
          members: members.filter(({ name }) => !iconTypes.namedIconOmittedProps.includes(name))
        };
      })
    );
}

export function lookupIconImport(importPath: string, platform?: ApiPlatform) {
  const match = /^nayan-ui\/icons\/(components\/)?([a-z][a-z0-9-]*)$/.exec(importPath);
  if (!match) return undefined;
  const icon = (catalog ??= readCatalog()).iconsBySlug.get(match[2]!);
  if (!icon) return undefined;
  return lookupApi(match[1] ? icon.name : 'default', platform, importPath);
}

export function lookupApi(name: string, platform?: ApiPlatform, importPath?: string) {
  const [owner = '', member] = name.replace(/\(\)$/, '').split('.');
  const { byName } = (catalog ??= readCatalog());
  const matches = [...(byName.get(owner.toLowerCase()) ?? []), ...generatedIconRecords(owner, importPath)];
  const exact = matches.filter((record) => record.name === owner);
  const browserAlias = importPath === 'nayan-ui/web';
  const profile = platform ? (platform === 'web' ? 'web' : 'native') : browserAlias ? 'web' : undefined;
  if (browserAlias && profile === 'native') return { knownOwner: matches.length > 0, entries: [] };
  const resolvedImport = browserAlias ? 'nayan-ui' : importPath;
  const candidates = (exact.length ? exact : matches).filter(
    (record) => (!profile || record.platforms.includes(profile)) && (!resolvedImport || record.imports.includes(resolvedImport))
  );
  const entries = candidates.flatMap((record) => {
    const exactMembers = record.members.filter((item) => item.name === member);
    const targets = !member
      ? [undefined]
      : exactMembers.length
        ? exactMembers
        : record.members.filter((item) => item.name.toLowerCase() === member.toLowerCase());
    const { name, path, typeOnly, platforms } = record;
    const match = componentFor(name);
    const component = match?.importPath && record.imports.includes(match.importPath) ? match : undefined;
    const module = record.imports.map(moduleForImport).find((entry) => entry !== undefined);
    const scopedDoc = component ?? module;
    const unavailableOn = !typeOnly && scopedDoc ? referencePlatforms.filter((platform) => !scopedDoc.platforms.includes(platform)) : [];
    const explicitDoc = importPath ? moduleForImport(importPath) : undefined;
    const doc = unavailableOn.length ? scopedDoc : (explicitDoc ?? component ?? entryFor(`api-${name}`) ?? module);
    return targets.map((target) => ({
      name,
      ...(target ? { member: target.name, category: target.category } : {}),
      typeOnly,
      importPath: importPath ?? record.imports[0]!,
      source: path,
      platforms: browserAlias ? ['web' as const] : platforms,
      ...(unavailableOn.length ? { unavailableOn } : {}),
      signatures: target ? target.signatures : record.signatures,
      description: target ? target.description : record.description,
      ...(doc ? { documentation: entryInfo(doc) } : {}),
      ...(!target ? { members: [...new Set(record.members.map(({ name }) => name))] } : {})
    }));
  });
  return { knownOwner: matches.length > 0, entries };
}
