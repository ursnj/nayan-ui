import { reactNativeSidebarItems, reactSidebarItems, type SidebarItem } from '../Utils';
import { gamesData } from '../GamesData';
import { linkedTag, pageTags, type PageTag } from '../page-tags';
import { componentReferences } from './component-reference';
import attributeReference from './component-attributes.json';
import { componentDocumentation } from './component-documentation';
import { moduleReferences } from './module-reference';
import { chartEntries, type ChartEntry } from '@/components/reference/chart-reference';
import { NATIVE_PLATFORMS, WEB_PLATFORMS, type ReferencePlatform } from './reference-platforms';
import { catalogTopics, editorFeatureTags, editorTopicEntries, engineTopicEntries, gameTopicEntries, type ReferenceKind } from './reference-topic-catalog';

export type ReferenceTag = PageTag;
type IndexedTag = ReferenceTag & { linksToReference?: true };

type Reference = { slug: string; path: string; title: string; description: string };

export type TaggedReference = Reference & {
  kind: ReferenceKind;
  tags: IndexedTag[];
  nativePath?: string;
};

type TopicDefinition = ReferenceTag & {
  description: string;
  guide: string;
  slugs?: readonly string[];
  paths?: readonly string[];
  group?: ReferenceKind;
  charts?: readonly ChartEntry['type'][];
};

const chartsIn = (group: ChartEntry['group']) => chartEntries.filter((entry) => entry.group === group).map(({ type }) => type);

const topics: readonly TopicDefinition[] = [
  {
    sku: 'forms',
    text: 'Forms',
    description: 'Build React and React Native forms with text inputs, date pickers, validation controls, and keyboard handling.',
    guide:
      'Use NInput or NTextarea for free-form text, NSelect for a fixed set of options, and NDatePicker for dates. Use NRequired for the visible required indicator and keep validation rules in your application.',
    slugs: [
      'button',
      'checkbox',
      'input',
      'input-otp',
      'number-field',
      'radio',
      'radio-group',
      'required',
      'search-field',
      'select',
      'slider',
      'switch',
      'textarea',
      'calendar',
      'date-field',
      'date-picker',
      'date-range-picker',
      'time-field',
      'checkbox-group',
      'switch-group',
      'keyboard',
      'use-keyboard'
    ]
  },
  {
    sku: 'actions',
    text: 'Actions',
    description: 'Find buttons, press handlers, and action controls for React and React Native.',
    guide:
      'Use NButton for a labeled command, NPress for a custom touch target, and NToggleButton for an action with a persistent pressed state. Use NButtonGroup when several labeled actions belong together.',
    slugs: ['action-item', 'button', 'button-group', 'menu-item', 'press', 'toggle-button', 'toolbar', 'clipboard', 'sharing']
  },
  {
    sku: 'feedback',
    text: 'Status and Feedback',
    description: 'Choose a loading indicator, status badge, alert, progress bar, or toast for your app.',
    guide:
      'Use a skeleton when you know the shape of loading content. Use a progress bar for measurable work and an alert when the message needs to stay visible beside the affected content.',
    slugs: [
      'alert',
      'badge',
      'confirm-alert',
      'empty-state',
      'loading',
      'meter',
      'progress',
      'progress-circle',
      'skeleton',
      'skeleton-group',
      'toast',
      'toast-host',
      'haptics',
      'review'
    ]
  },
  {
    sku: 'overlays',
    text: 'Overlays',
    description: 'Choose between dialogs, sheets, menus, popovers, and tooltips with React and React Native examples.',
    guide:
      'Use a dialog for a decision that blocks the current task, a sheet for more room on mobile, and a popover for anchored content. Give icon-only triggers accessible labels.',
    slugs: ['confirm-alert', 'dialog', 'disclosure', 'drawer', 'menu', 'popover', 'sheet', 'tooltip', 'use-drawer']
  },
  {
    sku: 'navigation',
    text: 'Navigation',
    description: 'Browse tabs, drawers, breadcrumbs, and links for organizing screens and related content.',
    guide:
      'Use tabs for sibling views, a drawer for destinations across the app, and breadcrumbs to show where a page sits in a hierarchy. Use links for destinations users can open directly.',
    slugs: [
      'accordion',
      'action-item',
      'breadcrumbs',
      'carousel',
      'drawer',
      'disclosure',
      'link',
      'linkify',
      'menu',
      'menu-item',
      'pagination',
      'tabs',
      'tabs-content',
      'use-drawer'
    ]
  },
  {
    sku: 'layouts',
    text: 'Layout',
    description: 'Lay out cross-platform screens with containers, themed pages, safe areas, and native view interop.',
    guide:
      'Start with NTheme and NPage for a screen, then use NView to group and arrange the content. Use NPlatformView when a child needs the platform renderer.',
    slugs: [
      'card',
      'divider',
      'page',
      'page-background-provider',
      'platform-view',
      'safe-area',
      'safe-area-listener',
      'safe-area-provider',
      'theme',
      'use-safe-area-frame',
      'use-safe-area-insets',
      'view'
    ]
  },
  {
    sku: 'lists-and-scrolling',
    text: 'Lists and Scrolling',
    description: 'Find list, pagination, refresh, table, and scroll components for React and React Native.',
    guide:
      'Use NList for a long collection with stable item keys. Use NScrollView for a small set of mixed children and add refresh or pagination when the data source supports it.',
    slugs: ['carousel', 'infinite-scroll', 'list', 'list-box', 'pagination', 'refresh-control', 'scroll-shadow', 'scroll-view', 'table', 'tag-group']
  },
  {
    sku: 'text-content',
    text: 'Text and Content',
    description: 'Render text, code, keyboard shortcuts, links, and Markdown in Nayan UI.',
    guide:
      'Use NText for ordinary copy, NCode for code fragments, and NMarkdown for Markdown documents. Use linkification when URLs in plain text should become actionable links.',
    slugs: ['badge', 'code', 'divider', 'kbd', 'link', 'linkify', 'markdown', 'markdown-view', 'text', 'tooltip', 'tts']
  },
  {
    sku: 'visual-design',
    text: 'Visual Design',
    description: 'Explore shared themes, charts, patterns, blur, and canvas drawing for cross-platform interfaces.',
    guide:
      'Set shared colors and tokens in NTheme before styling individual controls. Use NPattern for repeated decoration and DrawingCanvas when users need to draw or edit artwork.',
    slugs: ['animation-view', 'blur', 'chart', 'charts', 'confetti', 'drawing', 'drawing-canvas', 'pattern', 'styles', 'theme', 'use-theme']
  },
  {
    sku: 'icon-libraries',
    text: 'Icon Libraries',
    description: 'Find named Lucide icon imports, custom icon paths, and icon catalogs for Nayan UI.',
    guide:
      'Import a named icon when you know the symbol at build time. Use the catalog for runtime icon lookup and the path entry point when you need raw geometry.',
    slugs: ['icon', 'icons', 'icon-catalog', 'icon-outlines', 'named-icons', 'icon-components', 'icon-paths']
  },
  {
    sku: 'images',
    text: 'Images',
    description: 'Display, select, capture, and edit images in React and React Native apps.',
    guide:
      'Use NImage for display, imagePicker for library selection or editing, and camera for a capture flow. Release temporary captures and picked images after upload.',
    slugs: ['assets', 'avatar', 'avatar-group', 'camera', 'capture', 'image', 'image-picker']
  },
  {
    sku: 'media',
    text: 'Media',
    description: 'Find APIs for audio playback, recording, text-to-speech, cameras, and video.',
    guide:
      'Use the audio module for playback, microphone for recording, and VideoPlayer for video. Request camera or microphone access at the point where the user starts capture.',
    slugs: ['audio', 'camera', 'capture', 'image-picker', 'microphone', 'tts', 'video', 'video-player']
  },
  {
    sku: 'motion',
    text: 'Motion',
    description: 'Browse entrance and playback animations, carousels, loading effects, and confetti.',
    guide:
      'Use AnimationView for transitions on existing content and a loading component for ongoing work. Keep important information available when motion is reduced or disabled.',
    slugs: ['animations', 'animation-view', 'carousel', 'confetti', 'loading', 'skeleton', 'skeleton-group']
  },
  {
    sku: 'game-development',
    text: 'Game Development',
    description: 'Find game surfaces, asset loading, audio, input controls, and runtime APIs for React and React Native.',
    guide:
      'Start with GameView to host the scene, use the games module for simulation and rendering, and load assets before play. Add game-specific input, audio, and haptics after the main loop works.',
    slugs: ['animations', 'assets', 'audio', 'core', 'game-view', 'games', 'haptics', 'joystick', 'keep-awake', 'wasm-runtime']
  },
  {
    sku: 'device-services',
    text: 'Device Services',
    description: 'Browse camera, document picker, contacts, location, permissions, and other platform APIs.',
    guide:
      'Check each module’s platform requirements before wiring the UI. Request access for the current user action, and let system pickers handle file access when selection is enough.',
    slugs: [
      'contacts',
      'camera',
      'capture',
      'clipboard',
      'device',
      'document-picker',
      'haptics',
      'image-picker',
      'keep-awake',
      'location',
      'microphone',
      'network',
      'permissions',
      'review',
      'sharing'
    ]
  },
  {
    sku: 'data-storage',
    text: 'Data Storage',
    description: 'Choose between key-value storage, SQLite queries, app-private files, and document selection.',
    guide:
      'Use key-value storage for preferences, SQLite for queries across records, and files for larger binary data. Use documentPicker when the user needs to bring a file into the app.',
    slugs: ['assets', 'document-picker', 'files', 'network', 'sqlite', 'storage', 'uuid']
  },
  {
    sku: 'platform-integration',
    text: 'Platform Integration',
    description: 'Set up the engine runtime, Expo build options, styling, and platform view interop.',
    guide:
      'Choose the native engine features in the Expo config or platform build. Use the web runtime for browser deployments, and bridge platform-specific UI through NPlatformView.',
    slugs: [
      'core',
      'device',
      'expo-plugin',
      'keyboard',
      'package-metadata',
      'platform-view',
      'auth',
      'safe-area',
      'styles',
      'theme',
      'use-system-bars',
      'wasm-runtime',
      'web'
    ]
  },
  {
    sku: 'accessible-interfaces',
    text: 'Accessible Interfaces',
    description: 'Build labelled forms, accessible graphics, readable feedback, and keyboard-friendly controls with Nayan UI.',
    guide:
      'Keep action and field names visible and expose a meaningful accessibility label for standalone icons and chart graphics. Pair status colors with text, and place error messages beside the controls they explain. Test the reading and focus order with the same layout and data your users will see.',
    slugs: [
      'accordion', 'alert', 'avatar', 'avatar-group', 'breadcrumbs', 'button', 'chart', 'checkbox', 'confirm-alert',
      'dialog', 'empty-state', 'icon', 'image', 'input', 'input-otp', 'kbd', 'keyboard', 'loading', 'meter', 'number-field',
      'popover', 'press', 'progress', 'progress-circle', 'radio', 'radio-group', 'required', 'search-field', 'select',
      'sheet', 'slider', 'switch', 'tabs', 'textarea', 'toast', 'toast-host', 'toggle-button', 'toolbar', 'tooltip', 'use-keyboard'
    ]
  },
  {
    sku: 'selection-controls',
    text: 'Selection Controls',
    description: 'Choose checkbox, radio, select, switch, and button group components for React and React Native.',
    guide:
      'Use a checkbox for an independent choice and a radio group for a short list of mutually exclusive choices. A select fits a longer list. Choose a switch for a setting that takes effect as soon as it changes, and keep option values stable when data is reordered.',
    slugs: ['button-group', 'checkbox', 'checkbox-group', 'list-box', 'radio', 'radio-group', 'select', 'switch', 'switch-group', 'tag-group', 'toggle-button']
  },
  {
    sku: 'responsive-layout',
    text: 'Responsive Layout',
    description: 'Build flexible screens with safe areas, scroll containers, virtualized lists, and platform views.',
    guide:
      'Give the screen a bounded viewport and let its content use the available width. Use safe-area insets where system UI overlaps the screen. Choose NList when a large collection needs virtualization, and check long labels, keyboard behavior, and narrow layouts with real content.',
    slugs: [
      'card', 'carousel', 'chart', 'divider', 'page', 'platform-view', 'refresh-control', 'safe-area', 'safe-area-listener',
      'safe-area-provider', 'scroll-shadow', 'scroll-view', 'infinite-scroll', 'list', 'table', 'tabs', 'tabs-content', 'use-safe-area-frame', 'use-safe-area-insets',
      'use-system-bars', 'view'
    ]
  },
  {
    sku: 'theme-and-styling',
    text: 'Theme and Styling',
    description: 'Use Nayan UI theme tokens, scoped styles, and component variants for consistent light and dark interfaces.',
    guide:
      'Start with semantic palette roles such as surface, foreground, and accent. Apply a component variant when it communicates an established state, and use style overrides for layout needs. Charts and patterns can draw from the same palette as controls, which keeps the screen coherent when the appearance changes.',
    slugs: ['badge', 'blur', 'card', 'chart', 'charts', 'confetti', 'icon', 'page-background-provider', 'pattern', 'skeleton', 'skeleton-group', 'styles', 'text', 'theme', 'use-theme']
  },
  {
    sku: 'date-and-time-controls',
    text: 'Date and Time Controls',
    description: 'Choose a calendar, date field, range picker, or time entry pattern for a React or React Native form.',
    guide:
      'A calendar helps when users need to see nearby dates, while a field works for a known date or clock time. Show the expected format and any limits in advance. Ask for a start and end together when the task is about one time period, and explain how the endpoints and time zone are interpreted.',
    slugs: ['calendar', 'date-field', 'date-picker', 'date-range-picker', 'time-field']
  },
  {
    sku: 'developer-documentation',
    text: 'Developer Documentation',
    description: 'Build readable documentation with code fragments, keyboard shortcuts, Markdown, and descriptive links.',
    guide:
      'Use NCode for short literals and commands, and use NKbd for key combinations. NMarkdown can render longer documents with headings, links, and examples. Explain where a command runs and keep link text descriptive, especially in instructions where the next step depends on it.',
    slugs: ['code', 'kbd', 'link', 'linkify', 'markdown', 'markdown-view']
  },
  {
    sku: 'interactive-surfaces',
    text: 'Interactive Surfaces',
    description: 'Host interactive charts, artwork, video, game scenes, and embedded platform content in Nayan UI.',
    guide:
      'Give each surface a bounded viewport and check how it responds to resize, focus, and touch. Keep controls near the content they affect, and coordinate loading and errors with the surrounding screen. Use NPlatformView for embedded views that rely on the browser or native renderer.',
    slugs: ['chart', 'drawing', 'drawing-canvas', 'game-view', 'joystick', 'page', 'platform-view', 'video', 'video-player']
  },
  {
    sku: 'data-visualization',
    text: 'Data Visualization',
    description: `Compare ${chartEntries.length} NChart types for trends, distributions, financial data, radial graphics, and 3D visualization.`,
    guide:
      'Start with the question the reader should answer. Use a line for change over an ordered domain, bars for category comparisons, and a distribution plot for the spread of raw observations. Each chart guide documents the typed data format, configuration, and what to look for in the rendered example.',
    slugs: ['chart', 'charts'],
    charts: chartEntries.map(({ type }) => type)
  },
  {
    sku: 'comparison-charts',
    text: 'Trend and Comparison Charts',
    description: 'Explore line, area, scatter, bubble, and bar charts for trends and comparisons with NChart.',
    guide:
      'Use a line to follow change and grouped bars to compare independent values at shared positions. Use stacked marks when the total and its parts both matter. For a relationship between numeric measures, start with scatter and add bubble size only when a third measure is important.',
    slugs: [],
    charts: chartsIn('Trends and comparisons')
  },
  {
    sku: 'distribution-charts',
    text: 'Statistical and Distribution Charts',
    description: 'Explore histograms, density, box plots, violin plots, cumulative distributions, and uncertainty charts.',
    guide:
      'Start with individual observations. Histograms group them into intervals, box plots summarize quartiles, and cumulative distributions show the fraction below a threshold. Error bars answer a separate question about uncertainty around an estimate, so label what the interval represents.',
    slugs: [],
    charts: chartsIn('Distributions')
  },
  {
    sku: 'field-charts',
    text: 'Heatmaps and Field Charts',
    description: 'Plot measured intensity, observation density, equal-value contours, or vector fields in NChart.',
    guide:
      'Use a heatmap when an intensity is already measured at each coordinate. A density heatmap counts raw observations, while a contour traces chosen levels of a sampled quantity. Choose a quiver plot when each coordinate holds a direction and magnitude.',
    slugs: [],
    charts: chartsIn('Fields and intensity')
  },
  {
    sku: 'radial-charts',
    text: 'Radial and Circular Charts',
    description: 'Explore pie, donut, radar, polar, and gauge charts for shares, profiles, directional data, and ranges.',
    guide:
      'Pie and donut charts work with parts of one total. Radar compares several profiles across shared dimensions, and polar charts show values by angle. Use a gauge for a reading within a known range, with the unit and range clear to the reader.',
    slugs: [],
    charts: chartsIn('Shares and radial data')
  },
  {
    sku: 'financial-charts',
    text: 'Financial Charts',
    description: 'Use candlesticks for trading ranges and waterfall charts for changes to a running balance.',
    guide:
      'Candlesticks encode the open, high, low, and close of each trading interval. A waterfall answers how successive changes produce a final balance. For either chart, label the currency and use a consistent interval or ordering.',
    slugs: [],
    charts: chartsIn('Financial data')
  },
  {
    sku: '3d-charts',
    text: '3D Charts',
    description: 'Explore interactive 3D lines, scatter plots, bars, wireframes, and surfaces built with NChart.',
    guide:
      'Use three-dimensional coordinates when depth carries data. Use a line for an ordered trajectory, scatter for independent observations, and a surface or wireframe for a sampled grid. Rotate the plot to check features hidden in the initial view.',
    slugs: [],
    charts: chartsIn('3D charts')
  },
  {
    sku: 'time-series-charts',
    text: 'Time Series Charts',
    description: 'Choose NChart line, step, area, band, bar, or financial charts for values across time.',
    guide:
      'Use numeric time positions in chronological order and make the unit explicit in the axis label. A step trace represents values held until the next change, while a band represents upper and lower bounds. Candlesticks show ranges within intervals, with the open and close kept in each row.',
    slugs: [],
    charts: ['line', 'spline', 'step', 'area', 'stackedArea', 'band', 'bar', 'candlestick', 'waterfall']
  },
  {
    sku: 'part-to-whole-charts',
    text: 'Part-to-Whole Charts',
    description: 'Compare shares and contributions with stacked bars, stacked area, pie, and donut charts.',
    guide:
      'Use a pie or donut for one total and a short list of categories. A stacked bar compares multiple totals, and a 100% stacked bar isolates the shares. Use stacked area when the total and contributions change across an ordered domain.',
    slugs: [],
    charts: ['pie', 'donut', 'stackedBar', 'percentStackedBar', 'stackedArea']
  },
  ...catalogTopics
];

const platforms = [
  {
    prefix: 'react',
    label: 'React',
    targets: WEB_PLATFORMS,
    setup: { href: '/react/installation', label: 'React setup' },
    componentGuide: 'Install nayan-ui in your React app and mount engine controls on a themed browser surface. Check focus and keyboard interactions, then test the layout at the viewport widths your app supports.',
    moduleGuide: 'Use browser-compatible entry points and prepare the WebAssembly runtime before creating engine resources. Request browser permissions in the action that needs them and check each module’s setup notes.',
    chartGuide: 'Import NChart from nayan-ui/charts and render it inside a bounded NTheme surface. The browser engine uses WebAssembly with WebGPU or WebGL2. Leave the chart width unset to fit the container and give readers an accessible summary of the plotted data.'
  },
  {
    prefix: 'react-native',
    label: 'React Native',
    targets: NATIVE_PLATFORMS,
    setup: { href: '/react-native/installation', label: 'React Native setup' },
    componentGuide: 'Build a native development client with the required Nayan UI features. Use the React Native API notes where a component differs from its web version, and check touch targets, keyboard behavior, and system insets on iOS and Android.',
    moduleGuide: 'Rebuild the development client when enabling native engine features or changing Expo permissions. Follow the platform notes for iOS and Android, especially for media, storage, and device services.',
    chartGuide: 'Build a React Native development client with the charts feature included and mount NChart inside a themed screen. Keep the TypeScript data and config types from the chart guide, size the chart for its device viewport, and test it with touch and platform accessibility settings.'
  }
] as const;

const chartTopics = topics.filter(({ charts }) => charts !== undefined);
const platformChartSku = (prefix: string, topic: string) =>
  `${prefix}-${topic === 'data-visualization' ? 'charts' : topic}`;

const platformTopics = platforms.flatMap(({ prefix, label, setup, componentGuide, moduleGuide, chartGuide }) => [
  {
    sku: `${prefix}-components`,
    text: `${label} Components`,
    description: `Browse Nayan UI components and hooks supported by ${label}, with usage notes and typed examples.`,
    guide: componentGuide,
    setup
  },
  {
    sku: `${prefix}-modules`,
    text: `${label} Modules`,
    description: `Browse Nayan UI modules for ${label}, including media, file access, storage, and rendering APIs.`,
    guide: moduleGuide,
    setup
  },
  ...chartTopics.map(({ sku, text, description, guide }) => ({
    sku: platformChartSku(prefix, sku),
    text: sku === 'data-visualization' ? `${label} Charts` : `${label} ${text}`,
    description: sku === 'data-visualization'
      ? `Explore ${chartEntries.length} chart types for ${label}, with themed NChart examples and typed data and config.`
      : `${text} for ${label}. ${description}`,
    guide: sku === 'data-visualization' ? chartGuide : `${guide} ${chartGuide}`,
    setup
  }))
]);

const platformTopicsBySku = new Map(platformTopics.map((topic) => [topic.sku, topic]));

function platformTags(
  { slug, title }: Reference,
  kind: TaggedReference['kind'],
  supported: readonly ReferencePlatform[],
  categoryTags: readonly ReferenceTag[]
): IndexedTag[] {
  return platforms.flatMap<IndexedTag>(({ prefix, label, targets }) => {
    if (!targets.some((target) => supported.includes(target))) return [];
    const tags: IndexedTag[] = [];
    if (kind === 'component') {
      tags.push(
        { sku: `${prefix}-components`, text: `${label} Components` },
        { sku: `${prefix}-${slug}`, text: `${label} ${title}`, linksToReference: true }
      );
    }
    if (kind === 'chart') {
      const chartName = /\b(chart|plot|curve|trace|bars)$/i.test(title) ? title : `${title} Chart`;
      tags.push({ sku: `${prefix}-${slug}-chart`, text: `${label} ${chartName}`, linksToReference: true });
    }
    if (kind === 'module') {
      tags.push(
        { sku: `${prefix}-modules`, text: `${label} Modules` },
        { sku: `${prefix}-${slug}-module`, text: `${label} ${title} Module`, linksToReference: true }
      );
    }
    for (const { sku } of categoryTags) {
      const topic = platformTopicsBySku.get(platformChartSku(prefix, sku));
      if (topic) tags.push({ sku: topic.sku, text: topic.text });
    }
    return tags;
  });
}

const legacyBySlug = new Map<string, SidebarItem[]>();
for (const item of [...reactSidebarItems, ...reactNativeSidebarItems]) {
  if (!item.tags?.length) continue;
  const slug = item.link.slice(item.link.lastIndexOf('/') + 1);
  const entries = legacyBySlug.get(slug) ?? [];
  entries.push(item);
  legacyBySlug.set(slug, entries);
}

function taggedReference(
  reference: Reference,
  kind: TaggedReference['kind'],
  categoryTags: readonly ReferenceTag[],
  supported: readonly ReferencePlatform[],
  legacy: readonly SidebarItem[] = []
): TaggedReference {
  const { slug, path, title, description } = reference;
  const referenceAlias = kind === 'component' || kind === 'chart' || kind === 'module' ? [{ sku: slug, text: title }] : [];
  const tags: IndexedTag[] = [
    ...referenceAlias,
    ...legacy.flatMap(({ tags }) => tags ?? []),
    ...categoryTags.map(({ sku, text }) => ({ sku, text })),
    ...platformTags(reference, kind, supported, categoryTags),
    ...(path === '/video-editor' ? editorFeatureTags.map<IndexedTag>((tag) => ({ ...tag, linksToReference: true })) : [])
  ];
  return {
    slug,
    path,
    title,
    description,
    kind,
    tags: [...new Map(tags.map((tag) => [tag.sku, tag])).values()]
  };
}

const currentSlugs = new Set<string>(componentReferences.map(({ slug }) => slug));
const topicsForReference = ({ slug, path }: Reference, chartType?: ChartEntry['type']) =>
  topics.filter(({ slugs, paths, charts }) => slugs?.includes(slug) || paths?.includes(path) || (chartType && charts?.includes(chartType)));

export const taggedComponents = [
  ...componentReferences.map((entry) =>
    taggedReference(entry, 'component', topicsForReference(entry), entry.platforms, legacyBySlug.get(entry.slug))
  ),
  ...[...legacyBySlug]
    .filter(([slug]) => !currentSlugs.has(slug))
    .map(([slug, items]) => {
      const first = items.find(({ link }) => link.startsWith('/react/')) ?? items[0];
      const supported = items.flatMap(({ link }) => link.startsWith('/react-native/') ? NATIVE_PLATFORMS : WEB_PLATFORMS);
      const entry = { slug, path: first.link, title: first.title, description: first.description };
      return {
        ...taggedReference(entry, 'component', topicsForReference(entry), supported, items),
        nativePath: items.find(({ link }) => link !== first.link && link.startsWith('/react-native/'))?.link
      };
    })
].sort((first, second) => first.title.localeCompare(second.title));

export const taggedModules = moduleReferences.map((entry) => taggedReference(entry, 'module', topicsForReference(entry), entry.platforms));
export const taggedCharts = chartEntries.map((entry) =>
  taggedReference(entry, 'chart', topicsForReference(entry, entry.type), entry.platforms)
);
export const taggedGameEngine = engineTopicEntries.map((entry) => taggedReference(entry, 'engine', topicsForReference(entry), []));
export const taggedGames = gameTopicEntries.map((entry) => taggedReference(entry, 'game', topicsForReference(entry), []));
export const taggedVideoEditor = editorTopicEntries.map((entry) => taggedReference(entry, 'video-editor', topicsForReference(entry), []));

const referenceGroups = {
  component: taggedComponents,
  module: taggedModules,
  chart: taggedCharts,
  engine: taggedGameEngine,
  game: taggedGames,
  'video-editor': taggedVideoEditor
};

const referencesByPath = new Map<string, TaggedReference>();
const tagsBySku = new Map<string, ReferenceTag & { entries: TaggedReference[] }>();
const exactTagsBySku = new Map<string, ReferenceTag & { entries: TaggedReference[] }>();

for (const entry of Object.values(referenceGroups).flat()) {
  referencesByPath.set(entry.path, entry);
  if (entry.kind === 'component') {
    for (const legacy of legacyBySlug.get(entry.slug) ?? []) referencesByPath.set(legacy.link, entry);
  }
  for (const tag of entry.tags) {
    if (tag.linksToReference) {
      exactTagsBySku.set(tag.sku, { sku: tag.sku, text: tag.text, entries: [entry] });
    }
    const existing = tagsBySku.get(tag.sku);
    if (existing) existing.entries.push(entry);
    else tagsBySku.set(tag.sku, { ...tag, entries: [entry] });
  }
}

type ReferenceTopic = ReferenceTag & {
  description: string;
  guide: string;
  setup?: { href: string; label: string };
  group?: ReferenceKind;
  entries: TaggedReference[];
};

export const referenceTopics: ReferenceTopic[] = [
  ...topics.map(({ slugs: _slugs, paths: _paths, charts: _charts, ...topic }) => topic),
  ...platformTopics
]
  .map((topic) => ({
    ...topic,
    entries: tagsBySku.get(topic.sku)?.entries ?? []
  }))
  .filter(({ entries }) => entries.length > 1);
const topicsBySku = new Map(referenceTopics.map((topic) => [topic.sku, topic]));
export const findReferenceTopic = (sku: string) => topicsBySku.get(sku);
export const findReferenceTag = (sku: string) => exactTagsBySku.get(sku) ?? tagsBySku.get(sku);

const documentedTags = new Map<string, PageTag[]>();

function fieldTags(rows: readonly number[], path: string) {
  return rows.map((row) => linkedTag(attributeReference.attributes[row]!.name, path));
}

for (const { path, slug, symbol, module, importPath } of componentReferences) {
  const api = attributeReference.components[symbol as keyof typeof attributeReference.components];
  const [, , related] = componentDocumentation[slug];
  const params = symbol.startsWith('use') ? 'parameters' : 'attributes';
  const packagePath = moduleReferences.find(({ slug }) => slug === module)?.path ?? '/components#package-entry';
  documentedTags.set(path, [
    linkedTag(symbol, path),
    linkedTag(importPath, packagePath),
    ...fieldTags(api?.props ?? [], `${path}#${params}`).slice(0, 9),
    ...fieldTags(api?.methods ?? [], `${path}#static-api`).slice(0, 4),
    ...fieldTags(api?.value ?? [], `${path}#return-value`).slice(0, 4),
    ...componentReferences.filter(({ slug }) => related.some((item) => item === slug))
      .map((item) => linkedTag(item.title, item.path))
  ]);
}

for (const { path, importPath, variations, related, platforms: supported } of moduleReferences) {
  documentedTags.set(path, [
    linkedTag(importPath, `${path}#usage`),
    ...variations.map(({ title }) => linkedTag(title, `${path}#usage`)),
    ...(related ?? []).map(({ label, href }) => linkedTag(label, href)),
    ...platforms.filter(({ targets }) => targets.some((platform) => supported.includes(platform)))
      .map(({ setup }) => linkedTag(setup.label, setup.href))
  ]);
}

for (const { path, title, type } of chartEntries) {
  const { config, data } = attributeReference.charts[type];
  documentedTags.set(path, [
    linkedTag(`${title} Examples`, `${path}#demo`),
    linkedTag('NChart Component', '/components/chart'),
    linkedTag('Typed Chart Data', `${path}#data-format`),
    linkedTag('Chart Configuration', `${path}#configuration`),
    linkedTag('Responsive Charts', '/charts#usage'),
    linkedTag('Themed Chart Colors', '/charts#usage'),
    ...fieldTags(data, `${path}#data-format`).slice(0, 5),
    ...fieldTags(config, `${path}#configuration`).slice(0, 8)
  ]);
}

for (const game of Object.values(gamesData)) {
  const path = `/games/${game.id}`;
  const guide = `${path}#game-guide`;
  documentedTags.set(path, [
    ...game.tags.map((tag) => linkedTag(tag.replace(/-/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase()), guide)),
    linkedTag(`${game.category} Games`, `/tags/${game.category.toLowerCase()}-games`),
    linkedTag(`${game.difficulty} Difficulty`, guide),
    linkedTag(`${game.ageRating} Age Rating`, guide),
    linkedTag(`${game.name} Rules`, guide),
    linkedTag(`${game.name} Strategy`, guide),
    ...game.relatedGames.flatMap((id) => gamesData[id] ? [linkedTag(gamesData[id].name, `/games/${id}`)] : [])
  ]);
}

const gameGuideTags = {
  '/games/licensing': ['Game Package Licensing', 'Commercial Use', 'Non-commercial Use', 'Distribution Permission', 'Authorized Package Access', 'Asset Credits', 'Third-party Assets', 'Open Source Engine', 'Game Artwork', 'Font Licenses', 'Audio Licenses', 'Game Integration'],
  '/games/installation': ['Game Package Setup', 'React Browser Setup', 'Expo Setup', 'Native Development Builds', 'WebAssembly Setup', 'Game Imports', 'Engine Warm-up', 'Shared Game Settings', 'React Game Player', 'Game Asset Hosting'],
  '/games/api-reference': ['Game Props', 'Game IDs', 'Game Settings', 'Game Result Callbacks', 'Game Score', 'Game Statistics', 'Game Theme', 'Sound Settings', 'Vibration Settings', 'Game Runtime'],
  '/games/build-a-game': ['Game File Structure', 'Game Constants', 'Game Scene', 'Game Settings', 'Game State', 'Engine Game Lifecycle', 'Frame Loop', 'World Cleanup', 'Game Controls', 'Game Results', 'Game Replays']
};

for (const [path, labels] of Object.entries(gameGuideTags)) {
  documentedTags.set(path, labels.map((text) => linkedTag(text, path)));
}

const sectionPaths: Record<ReferenceKind, string> = {
  component: '/components', module: '/modules', chart: '/charts', engine: '/game-engine', game: '/games', 'video-editor': '/video-editor'
};
const sectionsByPath = new Map(Object.entries(sectionPaths).map(([kind, path]) => [path, kind as ReferenceKind]));

export function tagsForSection(kind: ReferenceKind): PageTag[] {
  const path = sectionPaths[kind];
  const forSection = (topic: ReferenceTopic) => topic.entries.some((entry) => entry.path === path)
    ? topic
    : linkedTag(topic.text, `/tags/${encodeURIComponent(topic.sku)}`);
  const featured = referenceTopics.filter((topic) => topic.group === kind);
  const scope = referenceTopics.filter((topic) => topic.entries.some((entry) => entry.kind === kind));
  const platformCatalog = kind === 'component' ? 'components' : kind === 'module' ? 'modules' : kind === 'chart' ? 'charts' : undefined;
  const platformOverviews = scope.filter(({ sku }) => sku === `react-${platformCatalog}` || sku === `react-native-${platformCatalog}`);
  const audience = kind === 'engine' || kind === 'game' ? [
    linkedTag(kind === 'engine' ? 'React Game Engine' : 'React Games', '/game-engine/react'),
    linkedTag(kind === 'engine' ? 'React Native Game Engine' : 'React Native Games', '/game-engine/react-native')
  ] : [];
  const primary = [
    ...platformOverviews.map(forSection), ...audience, ...featured.map(forSection),
    ...(kind === 'video-editor' ? editorFeatureTags : [])
  ];
  return pageTags(primary, [
    ...scope.map(forSection),
    ...referenceGroups[kind].filter((entry) => entry.path !== path).map(({ title, path }) => linkedTag(title, path))
  ]);
}

export function tagsForReference(path: string, guideTopics: readonly PageTag[] = []): PageTag[] {
  const section = sectionsByPath.get(path);
  if (section) return tagsForSection(section);
  const entry = referencesByPath.get(path);
  if (!entry) return [];

  const ownTags = new Set(entry.tags.map(({ sku }) => sku));
  const related = referenceGroups[entry.kind]
    .filter((item) => item !== entry && item.path !== sectionPaths[entry.kind])
    .map((item) => ({ item, shared: item.tags.filter(({ sku }) => ownTags.has(sku)).length }))
    .sort((left, right) => right.shared - left.shared)
    .map(({ item }) => linkedTag(item.title, item.path));
  const detail = entry.kind === 'video-editor'
    ? editorFeatureTags.map(({ sku, text }) => linkedTag(text, `/tags/${sku}`))
    : documentedTags.get(entry.path) ?? [];
  const own = entry.tags.map(({ sku, text, linksToReference }) =>
    linksToReference || topicsBySku.has(sku) ? { sku, text } : linkedTag(text, entry.path)
  );
  return pageTags([...own, ...detail, ...guideTopics], [...related, ...tagsForSection(entry.kind)]);
}
