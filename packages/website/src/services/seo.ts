import type { Metadata } from 'next';
import enginePackage from 'nayan-ui/package.json';
import gamesPackage from 'nayan-games/package.json';
import seoBanners from './seo-banners.json';
import seoArtwork from './seo-artwork.json';
import individualArtwork from './seo-artwork-individual.json';
import { NATIVE_COMPONENT_COUNT, REACT_COMPONENT_COUNT, TOOL_COUNT } from './Counts';
import { canonicalPagePath } from './site-routes';

export const SITE_URL = 'https://www.nayanui.com';
export const REPO_URL = 'https://github.com/ursnj/nayan-ui';
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '');
export const SITE_NAME = 'Nayan UI';
export const COMPONENTS_NAME = 'Nayan Components';
export const CHARTS_NAME = 'Nayan Charts';
export const GAMES_NAME = 'Nayan Games';
export const VIDEO_EDITOR_NAME = 'Nayan Video Editor';
/** The brand mark, for `logo` in structured data. */
export const LOGO_URL = `${SITE_URL}/nayan-ui.png`;

export function platformPageTitle(
  name: string,
  platform: 'React and React Native' | 'React' | 'React Native' | 'the Web' = 'React and React Native'
) {
  return `${name} for ${platform}`;
}

/**
 * Social previews use checked-in images. Individual artwork takes precedence over
 * section artwork and the base banners. Tag pages use the artwork of the component
 * or tool whose content they display. Content hashes refresh previews after an image changes.
 */
const BANNERS: Record<string, string> = { ...seoBanners, ...seoArtwork, ...individualArtwork };
export const BANNER_WIDTH = 1200;
export const BANNER_HEIGHT = 630;

export function seoBannerUrl(path: string) {
  return `${SITE_URL}${BANNERS[path] ?? BANNERS['/']}`;
}

const squareBanners = new Set(['/seo/nayan-games/boxing-arena.png']);

export function seoBannerImage(path: string) {
  const url = seoBannerUrl(path);
  const square = squareBanners.has(new URL(url).pathname);
  return { url, width: square ? 512 : BANNER_WIDTH, height: square ? 512 : BANNER_HEIGHT };
}

export const SITE_DESCRIPTION = `Nayan UI provides an open source engine and app modules for React and React Native, plus 50+ playable games, a browser video editor and ${TOOL_COUNT} developer tool guides.`;

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: LOGO_URL,
  image: seoBannerUrl('/'),
  description: SITE_DESCRIPTION,
  foundingDate: '2024',
  sameAs: [REPO_URL, 'https://www.npmjs.com/org/nayan-ui'],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'technical support',
    url: REPO_URL
  }
};

export const softwareApplicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: SITE_NAME,
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Web, iOS, Android',
  description: SITE_DESCRIPTION,
  url: SITE_URL,
  downloadUrl: 'https://www.npmjs.com/package/nayan-ui',
  version: enginePackage.version,
  author: { '@type': 'Organization', name: SITE_NAME },
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  programmingLanguage: ['TypeScript', 'JavaScript', 'React', 'React Native'],
  runtimePlatform: ['Web Browser', 'React Native', 'Node.js'],
  requirements: 'React for web or a React Native development build for iOS and Android',
  featureList: [
    'Cross-platform engine UI components',
    `${REACT_COMPONENT_COUNT} React Components`,
    `${NATIVE_COMPONENT_COUNT} React Native Components`,
    '3D Game Engine for React and React Native',
    '50+ Ready-made Games',
    'Nayan Video Editor',
    `${TOOL_COUNT} Developer Tool Guides`,
    'PDF Tools — Merge, Split, Compress, Convert & More',
    'Image Tools — Compress, Resize, Crop, Convert, Watermark',
    'JSON Tools — Format, Validate, Convert to CSV/YAML/XML/Excel',
    'XML Tools — Format, Validate, Convert to JSON/CSV/YAML/TSV/Excel',
    'Text Tools — Compare, Count, Convert Case, Generate Slugs',
    'AI Code Review & Vulnerability Scanning',
    'TypeScript First',
    'Built-in utility classes and shared theme tokens',
    'Camera, image editing and document picking',
    'Google and Apple sign-in and contacts',
    'App-private files and optional native storage encryption',
    'Dark Mode Support',
    'Accessibility support',
    'MIT Licensed'
  ]
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: `${SITE_NAME} Documentation`,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  inLanguage: 'en-US',
  isAccessibleForFree: true,
  publisher: { '@type': 'Organization', name: SITE_NAME }
};

export function buildBreadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };
}

export function buildCollectionSchema(opts: {
  title: string;
  description: string;
  path: string;
  entries: readonly { title: string; path: string }[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.title,
    description: opts.description,
    url: SITE_URL + opts.path,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.entries.length,
      itemListElement: opts.entries.map(({ title, path }, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: title,
        url: SITE_URL + path
      }))
    }
  };
}

export function buildTechArticleSchema(opts: {
  title: string;
  description: string;
  url: string;
  keywords?: string;
  /** What the article documents. Default: the React component library. */
  about?: Record<string, unknown>;
  /** The article's section headings, in order. */
  sections?: string[];
  /** The documentation set it belongs to (name and URL). */
  isPartOf?: { name: string; url: string };
}) {
  const path = opts.url.startsWith(SITE_URL) ? opts.url.slice(SITE_URL.length) || '/' : '/';
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: `${SITE_NAME} - ${opts.title}`,
    description: opts.description,
    url: opts.url,
    author: { '@type': 'Organization', name: SITE_NAME },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: LOGO_URL }
    },
    image: {
      '@type': 'ImageObject',
      ...seoBannerImage(path)
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': opts.url },
    keywords: opts.keywords,
    inLanguage: 'en-US',
    about: opts.about ?? { '@type': 'Thing', name: 'React Component Library' },
    ...(opts.sections?.length ? { articleSection: opts.sections } : {}),
    ...(opts.isPartOf ? { isPartOf: { '@type': 'WebSite', name: opts.isPartOf.name, url: opts.isPartOf.url } } : {})
  };
}

export function buildPageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  keywords?: string;
  ogType?: string;
  indexable?: boolean;
  /**
   * Whose social banner to show, when the page has none of its own: a tag page shows its
   * component's. Default: the page's own banner (see seoBannerUrl).
   */
  bannerFor?: string;
}): Metadata {
  const url = `${SITE_URL}${canonicalPagePath(opts.path)}`;
  const image = {
    ...seoBannerImage(opts.bannerFor ?? opts.path),
    alt: `${SITE_NAME} - ${opts.title}`
  };
  return {
    title: opts.title,
    description: opts.description,
    keywords: opts.keywords || 'React Component Library, React Native, UI Library, Nayan UI, TypeScript, utility classes, accessibility',
    alternates: { canonical: url },
    ...(opts.indexable === false && { robots: { index: false, follow: true } }),
    openGraph: {
      title: `${SITE_NAME} - ${opts.title}`,
      description: opts.description,
      url,
      type: (opts.ogType as any) || 'article',
      siteName: SITE_NAME,
      images: [image]
    },
    twitter: {
      card: image.width === image.height ? 'summary' : 'summary_large_image',
      title: `${SITE_NAME} - ${opts.title}`,
      description: opts.description,
      images: [{ url: image.url, alt: image.alt }]
    }
  };
}

/** FAQPage for questions shown on the page (the answers must match the visible text). */
export function buildFaqSchema(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a }
    }))
  };
}

/** HowTo for numbered steps shown on the page. */
export function buildHowToSchema(opts: {
  name: string;
  description: string;
  steps: { name: string; text: string; url?: string }[];
  tools?: string[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: opts.name,
    description: opts.description,
    inLanguage: 'en-US',
    estimatedCost: { '@type': 'MonetaryAmount', currency: 'USD', value: '0' },
    ...(opts.tools?.length ? { tool: opts.tools.map((name) => ({ '@type': 'HowToTool', name })) } : {}),
    step: opts.steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
      ...(step.url ? { url: step.url } : {})
    }))
  };
}

export const ENGINE_URL = `${SITE_URL}/game-engine`;
export const GAMES_URL = `${SITE_URL}/games`;

/** nayan-ui as a software product (version from the installed package). */
export const engineSoftwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${ENGINE_URL}#software`,
  name: 'Nayan Game Engine (nayan-ui)',
  alternateName: ['nayan-ui', 'Nayan Game Engine'],
  applicationCategory: 'DeveloperApplication',
  applicationSubCategory: 'Game engine',
  operatingSystem: 'iOS, Android, Web',
  description:
    'A 3D game engine for React and React Native with one TypeScript API and a shared Rust core: wgpu rendering (Metal, Vulkan, WebGPU, WebGL2), physics, animation, particles, audio and drawing.',
  url: ENGINE_URL,
  downloadUrl: 'https://www.npmjs.com/package/nayan-ui',
  softwareVersion: enginePackage.version,
  license: 'https://opensource.org/licenses/MIT',
  isAccessibleForFree: true,
  programmingLanguage: ['TypeScript', 'Rust'],
  runtimePlatform: ['React', 'React Native', 'WebAssembly'],
  author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  featureList: [
    'One TypeScript API for iOS, Android and React websites',
    'Rust core: wgpu rendering with Metal, Vulkan, WebGPU and WebGL2',
    'Physics, animation, skeletal glTF clips and particles',
    'glTF models, textures, fonts and procedural geometry',
    'Audio mixer and native haptics',
    'Scoreboard, timers and effects for games'
  ]
};

/** nayan-games as a software product (version from the installed package). */
export const gamesSoftwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${GAMES_URL}#software`,
  name: 'Nayan Games',
  alternateName: 'nayan-games',
  applicationCategory: 'GameApplication',
  operatingSystem: 'iOS, Android, Web',
  description: '50+ games to play online, with a private package for React Native apps and React websites.',
  url: GAMES_URL,
  softwareVersion: gamesPackage.version,
  license: `${GAMES_URL}/licensing`,
  isAccessibleForFree: true,
  author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
};

/** Short reference to the games package, for `about` in its documentation pages. */
export const gamesAbout = {
  '@type': 'SoftwareApplication',
  '@id': `${GAMES_URL}#software`,
  name: 'Nayan Games'
};

/** Short reference to the engine, for `about` in its documentation pages. */
export const engineAbout = {
  '@type': 'SoftwareApplication',
  '@id': `${ENGINE_URL}#software`,
  name: 'Nayan Game Engine'
};
