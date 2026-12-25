const penguinAlias = { source: '/examples/sculta-penguin', destination: '/examples/penguin-animation' } as const;
const meshGuideAlias = { source: '/game-engine/solid-modelling', destination: '/game-engine/mesh-optimization' } as const;

export const canonicalPageAliases = {
  [penguinAlias.source]: penguinAlias.destination,
  [meshGuideAlias.source]: meshGuideAlias.destination,
  '/game-engine/playground': '/playground',
  '/game-engine/react': '/react/installation',
  '/game-engine/react-native': '/react-native/installation',
  '/react': '/react/components',
  '/react-native': '/react-native/components',
  '/react/tags': '/tags',
  '/react-native/tags': '/tags'
} as const;

const pageAliases = [
  ...['/disclosure', '/components/disclosure'].map((source) => ({ source, destination: '/react/disclosure' })),
  ...['/blur-target', '/components/blur-target'].map((source) => ({ source, destination: '/blur' })),
  ...['/close-button', '/components/close-button'].map((source) => ({ source, destination: '/press' })),
  ...['/components-root', '/components/components-root'].map((source) => ({ source, destination: '/theme' })),
  ...['', '/components', '/react-native'].flatMap((prefix) =>
    ['calendar', 'date-field'].map((slug) => ({ source: `${prefix}/${slug}`, destination: '/components/date-picker' }))
  ),
  { source: '/nayan-components', destination: '/components' },
  { source: '/games/play-with-tua', destination: '/games/talking-tua' },
  { source: '/nayan-games/play-with-tua', destination: '/games/talking-tua' }
];

const sectionAliases = [
  { source: '/engine/playground', destination: '/playground' },
  { source: '/nayan-game-engine/playground', destination: '/playground' },
  { source: '/engine', destination: '/game-engine' },
  { source: '/nayan-game-engine', destination: '/game-engine' },
  { source: '/nayan-modules', destination: '/modules' },
  { source: '/nayan-playground', destination: '/playground' },
  { source: '/nayan-video-editor', destination: '/video-editor' },
  { source: '/nayan-games', destination: '/games' }
];

const examplePrefixes = ['', '/game-engine', '/engine', '/nayan-game-engine'];

export const pageRedirects = [
  { ...meshGuideAlias, permanent: true },
  ...examplePrefixes.map((prefix) => ({
    source: `${prefix}${penguinAlias.source}`,
    destination: penguinAlias.destination,
    permanent: true
  })),
  ...examplePrefixes.slice(1).map((prefix) => ({
    source: `${prefix}/examples/:path*`,
    destination: '/examples/:path*',
    permanent: true
  }))
];

export const pageRewrites = [
  ...pageAliases,
  ...sectionAliases.map(({ source, destination }) => ({
    source: `${source}/:path*`,
    destination: `${destination}/:path*`
  }))
];

// Navigation renders the same active section on the server and at the visitor's original URL.
export function resolvePagePath(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';
  const page = pageAliases.find(({ source }) => source === path);
  if (page) return page.destination;
  const section = sectionAliases.find(({ source }) => path === source || path.startsWith(`${source}/`));
  return section ? section.destination + path.slice(section.source.length) : path;
}

export function canonicalPagePath(pathname: string): string {
  const path = resolvePagePath(pathname);
  return canonicalPageAliases[path as keyof typeof canonicalPageAliases] ?? path;
}
