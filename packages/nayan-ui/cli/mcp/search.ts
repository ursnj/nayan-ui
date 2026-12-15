import { entries, entryInfo, type Entry } from './catalog';
import type { ReferencePlatform } from '../../../website/src/services/ui/reference-platforms';

const stopWords = new Set(
  'a an and are as at be by can could do does for from get handle how i in inside into is it let me my of on or please should so supports that the their them this to use user users want was what when where which will with would you your'.split(
    ' '
  )
);

// Index the same terms for common developer vocabulary in questions and documentation.
const synonyms: Readonly<Record<string, string>> = {
  apps: 'app',
  browser: 'web',
  buttons: 'button',
  collect: 'input',
  display: 'render',
  drawing: 'draw',
  draws: 'draw',
  efficiently: 'performance',
  examples: 'example',
  fails: 'error',
  failure: 'error',
  fields: 'field',
  forms: 'form',
  images: 'image',
  jumping: 'jump',
  lists: 'list',
  mobile: 'native',
  particles: 'particle',
  pictures: 'image',
  renderers: 'render',
  rendering: 'render',
  screens: 'screen',
  scrolling: 'scroll',
  show: 'render',
  symbols: 'symbol',
  themes: 'theme',
  tokens: 'token',
  virtualize: 'virtualized',
  virtualization: 'virtualized',
  worlds: 'world'
};

function words(value: string) {
  return (
    value
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? []
  );
}

function terms(value: string) {
  return new Set(
    words(value)
      .filter((word) => !stopWords.has(word))
      .map((word) => (Object.hasOwn(synonyms, word) ? synonyms[word]! : word))
  );
}

const identity = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const kindPriority = { component: 0, module: 1, guide: 2, api: 3 };
const broadTerms = new Set([
  'android',
  'api',
  'app',
  'component',
  'example',
  'feature',
  'ios',
  'javascript',
  'module',
  'native',
  'react',
  'typescript',
  'web'
]);

interface Posting {
  entry: Entry;
  weight: number;
}

function buildIndex() {
  const byTerm = new Map<string, Posting[]>();
  const byName = new Map<string, Set<Entry>>();
  for (const entry of entries) {
    const names = [entry.title, entry.id, entry.symbol, entry.importPath, ...(entry.aliases ?? [])].filter((name) => name !== undefined);
    for (const name of names) {
      const key = identity(name);
      if (!byName.has(key)) byName.set(key, new Set());
      byName.get(key)!.add(entry);
    }

    const weights = new Map<string, number>();
    const add = (value: string, weight: number) => {
      for (const term of terms(value)) weights.set(term, Math.max(weights.get(term) ?? 0, weight));
    };
    add(entry.markdown, 1);
    add(entry.summary, 3);
    add(entry.title, 7);
    add((entry.aliases ?? []).join(' '), 5);
    if (entry.symbol) {
      add(entry.symbol, 9);
      weights.set(identity(entry.symbol), 9);
    }
    for (const [term, weight] of weights) {
      if (!byTerm.has(term)) byTerm.set(term, []);
      byTerm.get(term)!.push({ entry, weight });
    }
  }
  return { byTerm, byName };
}

let index: ReturnType<typeof buildIndex> | undefined;

export function searchEntries(query: string, limit: number, kind?: Entry['kind'], platform?: ReferencePlatform) {
  const { byTerm, byName } = (index ??= buildIndex());
  const matchesKind = (entry: Entry) => !kind || entry.kind === kind;
  const matchesPlatform = (entry: Entry) => !platform || entry.platforms.includes(platform);
  const exact = [...(byName.get(identity(query)) ?? [])].filter(matchesKind);
  if (exact.length && exact.every((entry) => !matchesPlatform(entry))) return [];

  const queryTerms = terms(query);
  const results = new Map<Entry, { score: number; hits: number; specific: number }>();
  const specificTerms = [...queryTerms].filter((term) => !broadTerms.has(term));
  for (const term of queryTerms) {
    const postings = byTerm.get(term);
    if (!postings) continue;
    const rarity = 1 + Math.log1p(entries.length / postings.length);
    for (const { entry, weight } of postings) {
      if (!matchesKind(entry) || !matchesPlatform(entry)) continue;
      const match = results.get(entry) ?? { score: 0, hits: 0, specific: 0 };
      match.score += weight * rarity;
      match.hits++;
      if (!broadTerms.has(term)) match.specific++;
      results.set(entry, match);
    }
  }

  for (const entry of exact.filter(matchesPlatform)) {
    // Named lookups prefer useful documentation over a link-only API entry.
    results.set(entry, { score: 1_000 - kindPriority[entry.kind] * 20, hits: queryTerms.size, specific: specificTerms.length });
  }

  return [...results]
    .filter(([, match]) => match.hits >= Math.min(2, queryTerms.size) && match.specific >= Math.ceil(specificTerms.length * 0.5))
    .sort(
      ([a, ma], [b, mb]) => mb.score - ma.score || mb.hits - ma.hits || kindPriority[a.kind] - kindPriority[b.kind] || a.id.localeCompare(b.id, 'en')
    )
    .slice(0, limit)
    .map(([entry]) => entry);
}

export function searchDocs(query: string, limit: number, kind?: Entry['kind'], platform?: ReferencePlatform) {
  const queryTerms = terms(query);
  return searchEntries(query, limit, kind, platform).map((entry) => ({ ...entryInfo(entry), evidence: excerpt(entry, queryTerms) }));
}

const passages = new WeakMap<Entry, { text: string; keywords: Set<string> }[]>();

function searchPassages(entry: Entry) {
  const cached = passages.get(entry);
  if (cached) return cached;
  let codeFence = 0;
  const result = [];
  for (const line of entry.markdown.split('\n')) {
    const text = line.trim();
    const fence = text.match(/^`{3,}/)?.[0].length;
    if (fence) {
      if (!codeFence) codeFence = fence;
      else if (fence >= codeFence) codeFence = 0;
      continue;
    }
    if (codeFence || text.length < 20 || text.startsWith('#') || text.includes('nayan-ui://')) continue;
    result.push({ text, keywords: terms(text) });
  }
  passages.set(entry, result);
  return result;
}

function excerpt(entry: Entry, queryTerms: ReadonlySet<string>) {
  let best = '';
  let bestHits = 0;
  for (const { text, keywords } of searchPassages(entry)) {
    let hits = 0;
    for (const term of queryTerms) if (keywords.has(term) && !broadTerms.has(term)) hits++;
    if (hits > bestHits) {
      best = text;
      bestHits = hits;
    }
  }
  if (!best) return undefined;
  return best.length <= 220 ? best : best.slice(0, 217).replace(/\s+\S*$/, '') + '…';
}
