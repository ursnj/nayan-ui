import { entries, entryInfo, type Entry } from './catalog';
import type { ReferencePlatform } from '../../../website/src/services/ui/reference-platforms';

const stopWords = new Set(
  'a about am an and any are as at be by can could do does during for from get handle has have how i if in inside into is it let make me my need of on or our people please s should so some supports than that the their them then there they this to until use user users using want was we what when where which while will with would you your'.split(
    ' '
  )
);

// Index the same terms for common developer vocabulary in questions and documentation.
const synonyms: Readonly<Record<string, string>> = {
  apps: 'app',
  browser: 'web',
  buttons: 'button',
  brushes: 'brush',
  changes: 'change',
  changing: 'change',
  children: 'child',
  choices: 'choice',
  clicked: 'click',
  clicks: 'click',
  collect: 'input',
  display: 'render',
  drawing: 'draw',
  draws: 'draw',
  disposed: 'dispose',
  disposing: 'dispose',
  efficiently: 'performance',
  examples: 'example',
  entities: 'entity',
  faces: 'face',
  facing: 'face',
  fails: 'error',
  failure: 'error',
  fields: 'field',
  files: 'file',
  forms: 'form',
  images: 'image',
  hints: 'hint',
  hovers: 'hover',
  jumping: 'jump',
  layers: 'layer',
  lists: 'list',
  looping: 'loop',
  loops: 'loop',
  mobile: 'native',
  moves: 'move',
  moving: 'move',
  muted: 'mute',
  objects: 'object',
  particles: 'particle',
  pictures: 'image',
  renderers: 'render',
  rendering: 'render',
  restarting: 'restart',
  restarts: 'restart',
  screens: 'screen',
  scrolling: 'scroll',
  scrollable: 'scroll',
  pages: 'page',
  paintbrush: 'brush',
  scoring: 'score',
  selected: 'select',
  selecting: 'select',
  selection: 'select',
  show: 'render',
  sounds: 'sound',
  sprites: 'sprite',
  strokes: 'stroke',
  swiping: 'swipe',
  symbols: 'symbol',
  themes: 'theme',
  touched: 'touch',
  tokens: 'token',
  virtualize: 'virtualized',
  virtualization: 'virtualized',
  watches: 'watch',
  watching: 'watch',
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
  'custom',
  'data',
  'device',
  'engine',
  'example',
  'feature',
  'ios',
  'javascript',
  'module',
  'nayan',
  'native',
  'react',
  'typescript',
  'ui',
  'web'
]);

interface Posting {
  entry: Entry;
  weight: number;
}

interface Match {
  weight: number;
  specific: number;
  anchors: number;
  covered: number;
}

const weight = { prose: 1, summary: 3, title: 7, alias: 5, symbol: 9 };

function buildIndex() {
  const byTerm = new Map<string, Posting[]>();
  const byName = new Map<string, Set<Entry>>();
  const vocabulary = new Set<string>();
  const remember = (value: string) => {
    for (const token of value.toLowerCase().match(/[a-z][a-z0-9-]*/g) ?? []) vocabulary.add(token);
  };
  for (const entry of entries) {
    const names = [entry.title, entry.id, entry.symbol, entry.importPath, ...(entry.aliases ?? [])].filter((name) => name !== undefined);
    for (const name of names) {
      const key = identity(name);
      if (!byName.has(key)) byName.set(key, new Set());
      byName.get(key)!.add(entry);
    }

    const weights = new Map<string, number>();
    const add = (value: string, weight: number) => {
      remember(value);
      for (const term of terms(value)) weights.set(term, Math.max(weights.get(term) ?? 0, weight));
    };
    for (const { text, keywords } of searchPassages(entry)) {
      remember(text);
      for (const term of keywords) weights.set(term, weight.prose);
    }
    add(entry.summary, weight.summary);
    const heading = entry.markdown.split('\n', 1)[0];
    add(heading?.startsWith('# ') ? heading.slice(2) : entry.title, weight.title);
    add((entry.aliases ?? []).join(' '), weight.alias);
    if (entry.symbol) {
      add(entry.symbol, weight.symbol);
      weights.set(identity(entry.symbol), weight.symbol);
    }
    for (const [term, weight] of weights) {
      if (!byTerm.has(term)) byTerm.set(term, []);
      byTerm.get(term)!.push({ entry, weight });
    }
  }
  return { byTerm, byName, vocabulary };
}

let index: ReturnType<typeof buildIndex> | undefined;

function rankEntries(query: string, limit: number, kind?: Entry['kind'], platform?: ReferencePlatform) {
  const { byTerm, byName, vocabulary } = (index ??= buildIndex());
  const matchesKind = (entry: Entry) => !kind || entry.kind === kind;
  const matchesPlatform = (entry: Entry) => !platform || entry.platforms.includes(platform);
  const exact = [...(byName.get(identity(query)) ?? [])].filter(matchesKind);
  if (exact.length && exact.every((entry) => !matchesPlatform(entry))) return [];
  // A product specified as the tool or environment changes the question's scope.
  // Match intact names so CamelCase products don't become incidental prose terms.
  if (!exact.length) {
    const environments = query.matchAll(/\b(?:from|in|on|to|using|via|with) +(?:(?:a|an|the) +)?([A-Z][\w-]*(?: +[A-Z][\w-]*){0,2})\b/g);
    const commands = query.matchAll(/\b(?:run|invoke) +[`'"]?([a-z][\w-]*)/gi);
    const unknownEnvironment = [...environments].some(([, name]) => name!.split(/ +/).some((token) => !vocabulary.has(token.toLowerCase())));
    const unknownCommand = [...commands].some(([, name]) => {
      const word = name!.toLowerCase();
      return !stopWords.has(word) && !vocabulary.has(word);
    });
    if (unknownEnvironment || unknownCommand) return [];
  }

  const queryTerms = terms(query);
  const results = new Map<Entry, Match>();
  const importance = new Map<string, number>();
  for (const term of queryTerms) {
    const postings = byTerm.get(term);
    const specific = !broadTerms.has(term);
    // Unknown words still count toward coverage. This keeps a familiar keyword
    // in an unrelated question from turning into a confident SDK recommendation.
    const rarity = 1 + Math.log1p(entries.length / Math.max(8, postings?.length ?? 0));
    if (specific) importance.set(term, rarity);
    if (!postings) continue;
    for (const { entry, weight: postingWeight } of postings) {
      if (!matchesKind(entry) || !matchesPlatform(entry)) continue;
      const match = results.get(entry) ?? { weight: 0, specific: 0, anchors: 0, covered: 0 };
      match.weight += postingWeight * rarity * (specific ? 1 : 0.15);
      if (specific) {
        match.specific++;
        match.covered += rarity;
        if (postingWeight >= weight.alias) match.anchors++;
      }
      results.set(entry, match);
    }
  }

  const total = [...importance.values()].reduce((sum, value) => sum + value, 0);
  const ranked = new Map<Entry, { score: number; evidence?: string }>();
  for (const [entry, match] of results) {
    if (!total || match.specific < Math.min(2, importance.size)) continue;
    const coverage = match.covered / total;
    if (coverage < 0.22) continue;
    const passage = bestPassage(entry, importance);
    // Accept a named task, or require independent evidence from the prose.
    const named = match.anchors >= Math.min(2, importance.size);
    const grounded = passage.hits >= 2 && (match.anchors > 0 || (match.specific >= 3 && coverage >= 0.43));
    if (!named && !grounded) continue;
    const isReference = entry.kind === 'api' || entry.id.startsWith('guide-api-reference');
    const relevance = isReference && kind !== 'api' ? 0.6 : 1;
    ranked.set(entry, { score: (match.weight + passage.score * 2) * (0.5 + coverage) * relevance, evidence: passage.text });
  }
  for (const entry of exact.filter(matchesPlatform)) {
    ranked.set(entry, { score: 10_000 - kindPriority[entry.kind] * 20, evidence: bestPassage(entry, importance).text });
  }

  return [...ranked]
    .sort(([a, ma], [b, mb]) => mb.score - ma.score || kindPriority[a.kind] - kindPriority[b.kind] || a.id.localeCompare(b.id, 'en'))
    .slice(0, limit);
}

export function searchEntries(query: string, limit: number, kind?: Entry['kind'], platform?: ReferencePlatform) {
  return rankEntries(query, limit, kind, platform).map(([entry]) => entry);
}

export function searchDocs(query: string, limit: number, kind?: Entry['kind'], platform?: ReferencePlatform) {
  return rankEntries(query, limit, kind, platform).map(([entry, { evidence }]) => ({ ...entryInfo(entry), evidence }));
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
    if (
      codeFence ||
      text.length < 20 ||
      /^#{1,2} (?:Example|Props|Methods|Related|Returned values)\b/.test(text) ||
      /^(?:Related:|Package entry:|See \[the API reference\])/.test(text) ||
      text.includes('nayan-ui://')
    )
      continue;
    const prose = text.replace(/^#{1,6} +/, '');
    result.push({ text: prose, keywords: terms(prose) });
  }
  passages.set(entry, result);
  return result;
}

function bestPassage(entry: Entry, importance: ReadonlyMap<string, number>) {
  let best: { text?: string; hits: number; score: number } = { hits: 0, score: 0 };
  for (const { text, keywords } of searchPassages(entry)) {
    let hits = 0;
    let score = 0;
    for (const [term, rarity] of importance) {
      if (!keywords.has(term)) continue;
      hits++;
      score += rarity;
    }
    if (hits > best.hits || (hits === best.hits && score > best.score)) best = { text, hits, score };
  }
  if (best.text && best.text.length > 240) best.text = best.text.slice(0, 237).replace(/\s+\S*$/, '') + '…';
  return best;
}
