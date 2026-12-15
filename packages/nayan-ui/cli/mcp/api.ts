import { gunzipSync } from 'node:zlib';
import { compressedApi } from 'nayan-mcp:embedded';
import { componentFor, entryFor, entryInfo } from './catalog';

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
    const doc = componentFor(name) ?? entryFor(`api-${name}`);
    return [
      {
        name,
        ...(target ? { member: target.name, category: target.category } : {}),
        typeOnly,
        importPath: importPath ?? record.imports[0]!,
        source: path,
        platforms,
        signatures: target ? target.signatures : record.signatures,
        description: target ? target.description : record.description,
        ...(doc ? { documentation: entryInfo(doc) } : {}),
        ...(!target ? { members: record.members.map(({ name }) => name) } : {})
      }
    ];
  });
  return { knownOwner: matches.length > 0, entries };
}
