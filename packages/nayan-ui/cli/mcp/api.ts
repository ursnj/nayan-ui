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

let byName: Map<string, ApiRecord[]> | undefined;

function catalog() {
  if (!byName) {
    const records = JSON.parse(gunzipSync(Buffer.from(compressedApi, 'base64')).toString('utf8')) as ApiRecord[];
    byName = new Map();
    for (const record of records) {
      const key = record.name.toLowerCase();
      const similar = byName.get(key);
      if (similar) similar.push(record);
      else byName.set(key, [record]);
    }
  }
  return byName;
}

export function lookupApi(name: string, platform?: ApiPlatform, importPath?: string) {
  const [owner, member] = name.replace(/\(\)$/, '').split('.');
  const matches = catalog().get(owner!.toLowerCase()) ?? [];
  const exact = matches.filter((record) => record.name === owner);
  const profile = platform && (platform === 'web' ? 'web' : 'native');
  const candidates = (exact.length ? exact : matches).filter(
    (record) => (!profile || record.platforms.includes(profile)) && (!importPath || record.imports.includes(importPath))
  );
  const entries = candidates.flatMap((record) => {
    const target =
      member &&
      (record.members.find((item) => item.name === member) ?? record.members.find((item) => item.name.toLowerCase() === member.toLowerCase()));
    if (member && !target) return [];
    const { name, path, typeOnly, platforms } = record;
    const component = componentFor(name);
    const module = record.imports.map(moduleForImport).find((entry) => entry !== undefined);
    const scopedDoc = component ?? module;
    const unavailableOn = !typeOnly && scopedDoc ? referencePlatforms.filter((platform) => !scopedDoc.platforms.includes(platform)) : [];
    const doc = component ?? (unavailableOn.length ? module : (entryFor(`api-${name}`) ?? module));
    return [
      {
        name,
        ...(target ? { member: target.name, category: target.category } : {}),
        typeOnly,
        importPath: importPath ?? record.imports[0]!,
        source: path,
        platforms,
        ...(unavailableOn.length ? { unavailableOn } : {}),
        signatures: target ? target.signatures : record.signatures,
        description: target ? target.description : record.description,
        ...(doc ? { documentation: entryInfo(doc) } : {}),
        ...(!target ? { members: record.members.map(({ name }) => name) } : {})
      }
    ];
  });
  return { knownOwner: matches.length > 0, entries };
}
