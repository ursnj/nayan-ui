import type { NChartType } from 'nayan-ui/charts';
import { GAMES_LIST } from '../GamesData';
import { engineNavigation } from './navigation';

export type ReferenceKind = 'component' | 'module' | 'chart' | 'engine' | 'game' | 'video-editor';

type CatalogReference = { slug: string; path: string; title: string; description: string };

type CatalogTopic = {
  sku: string;
  text: string;
  group: ReferenceKind;
  description: string;
  guide: string;
  paths: readonly string[];
  charts?: readonly NChartType[];
};

const links = (section: string, ...slugs: string[]) => slugs.map((slug) => `/${section}/${slug}`);
const component = (...slugs: string[]) => links('components', ...slugs);
const modulePages = (...slugs: string[]) => links('modules', ...slugs);
const engine = (...slugs: string[]) => links('game-engine', ...slugs);
const gamePages = (...slugs: string[]) => links('games', ...slugs);

function topic(
  group: ReferenceKind,
  sku: string,
  text: string,
  description: string,
  guide: string,
  paths: readonly string[],
  charts?: readonly NChartType[]
): CatalogTopic {
  return { group, sku, text, description, guide, paths, charts };
}

export const engineTopicEntries: CatalogReference[] = [
  ...engineNavigation.map(({ slug, link: path, title, description }) => ({ slug, path, title, description })),
  { slug: 'examples', path: '/game-engine/examples', title: 'Game Engine Examples', description: 'Explore animated logos and a procedural penguin in working game engine scenes.' },
  { slug: 'logo-animation', path: '/game-engine/examples/logo-animation', title: '3D Logo Animation', description: 'Explore 3D logo models and their animation inside an interactive Nayan Game Engine scene.' },
  { slug: 'penguin-animation', path: '/game-engine/examples/penguin-animation', title: 'Procedural Penguin Animation', description: 'Play the procedural penguin’s animation clips and inspect how the character moves.' },
  { slug: 'playground', path: '/playground', title: 'Nayan Playground', description: 'Edit TypeScript and run a Nayan Game Engine scene in a live browser preview.' }
];

export const gameTopicEntries: CatalogReference[] = [
  { slug: 'games', path: '/games', title: 'Nayan Games', description: 'Browse and play puzzle, arcade, action, and strategy games in your browser.' },
  { slug: 'installation', path: '/games/installation', title: 'Nayan Games Installation', description: 'Set up an authorized copy of the Nayan Games package in React or Expo.' },
  { slug: 'api-reference', path: '/games/api-reference', title: 'Nayan Games API', description: 'Read the game props, settings, results, and runtime entry points.' },
  { slug: 'build-a-game', path: '/games/build-a-game', title: 'Build an Engine Game', description: 'Follow the shared game files, frame lifecycle, and settings patterns.' },
  { slug: 'licensing', path: '/games/licensing', title: 'Nayan Games Licensing', description: 'Check licensing, permission requirements, and asset acknowledgments.' },
  ...GAMES_LIST.map(({ id: slug, name: title, description }) => ({ slug, path: `/games/${slug}`, title, description }))
];

export const editorTopicEntries: CatalogReference[] = [
  { slug: 'video-editor', path: '/video-editor', title: 'Nayan Video Editor', description: 'Trim and arrange clips, layer audio, add titles, and export a finished video in the browser.' },
  { slug: 'start', path: '/video-editor/start', title: 'Open the Video Editor', description: 'Edit media on a multi-track timeline and export from the editor workspace.' }
];

const [editor, workspace] = editorTopicEntries.map(({ path }) => path);
const gamesByGenre = (category: string) => GAMES_LIST.filter((game) => game.category === category).map(({ id }) => `/games/${id}`);
const gamesWith = (...tags: string[]) => GAMES_LIST.filter((game) => tags.some((tag) => game.tags.includes(tag))).map(({ id }) => `/games/${id}`);

export const editorFeatureTags = [
  { sku: 'multi-track-timeline', text: 'Multi-track Timeline' },
  { sku: 'clip-trimming', text: 'Clip Trimming' },
  { sku: 'green-screen-editing', text: 'Green Screen Editing' },
  { sku: 'video-color-grading', text: 'Video Color Grading' },
  { sku: 'video-transitions', text: 'Video Transitions' },
  { sku: 'titles-and-captions', text: 'Titles and Captions' },
  { sku: 'vertical-video', text: 'Vertical Video' },
  { sku: '4k-video-export', text: '4K Video Export' }
] as const;

export const catalogTopics: readonly CatalogTopic[] = [
  topic('component', 'form-inputs', 'Form Inputs',
    'Choose text, number, date, search, and verification inputs for a React or React Native form.',
    'Use the control that matches the value people already know. Put formatting instructions next to the label and keep the typed value visible during validation.',
    component('input', 'textarea', 'number-field', 'date-picker', 'input-otp', 'search-field', 'slider', 'select')),
  topic('component', 'form-validation', 'Form Validation and Feedback',
    'Find required indicators, form inputs, and inline error messages for Nayan UI.',
    'Show field-specific feedback near the control. Reserve a persistent alert for failures or requirements that affect the whole form.',
    component('input', 'textarea', 'date-picker', 'input-otp', 'number-field', 'required', 'alert', 'confirm-alert')),
  topic('component', 'keyboard-and-focus', 'Keyboard and Focus',
    'Document keyboard input, visible shortcuts, focus-friendly overlays, and labeled controls.',
    'Check focus order with a keyboard and test how fields resize when the mobile keyboard opens. Keep shortcut labels alongside controls so users can find both ways to act.',
    component('keyboard', 'use-keyboard', 'kbd', 'page', 'input', 'search-field', 'textarea', 'dialog', 'tooltip')),
  topic('component', 'actions-and-selection', 'Action and Selection Controls',
    'Compare buttons, toggles, switches, radio groups, and menu items.',
    'Use a button for an action and a selection control for state. Keep option values stable across translations and list updates.',
    component('button', 'button-group', 'press', 'action-item', 'menu-item', 'toggle-button', 'radio', 'radio-group', 'checkbox', 'switch', 'select')),
  topic('component', 'screen-navigation', 'Screen Navigation and Overlays',
    'Find tabs, drawers, sheets, dialogs, carousels, and links for screen navigation.',
    'Use tabs for sibling views and a drawer for destinations. Use a dialog or sheet when a task needs its own focus and clear dismissal.',
    component('link', 'linkify', 'drawer', 'use-drawer', 'tabs', 'tabs-content', 'accordion', 'carousel', 'sheet', 'dialog', 'menu-item')),
  topic('component', 'loading-and-empty-states', 'Loading and Empty States',
    'Choose a progress bar, loading indicator, skeleton, or empty state for a data-driven UI.',
    'Use a skeleton when the incoming layout is known and progress when completion can be measured. Explain an empty result after the request finishes.',
    component('loading', 'progress', 'skeleton', 'skeleton-group', 'empty-state', 'list', 'refresh-control', 'toast', 'toast-host', 'badge')),
  topic('component', 'layout-and-safe-areas', 'Layout and Safe Areas',
    'Compose responsive screens with NPage, NView, safe-area hooks, and system bar controls.',
    'Apply insets where content meets system UI, and share frame measurements through the nearest provider. Test scrolling and overlays after a rotation or resize.',
    component('page', 'page-background-provider', 'view', 'card', 'divider', 'platform-view', 'safe-area', 'safe-area-provider', 'safe-area-listener', 'use-safe-area-frame', 'use-safe-area-insets', 'use-system-bars', 'scroll-view', 'scroll-shadow')),
  topic('component', 'typography-and-graphics', 'Typography and Graphics',
    'Find text, Markdown, images, icons, and vector decoration for engine surfaces.',
    'Keep headings and action names readable in both themes. Add a text alternative to a meaningful icon, image, or chart.',
    component('text', 'code', 'markdown-view', 'image', 'icon', 'pattern', 'chart', 'chip', 'badge', 'theme', 'use-theme', 'confetti', 'blur')),
  topic('component', 'virtualized-content', 'Virtualized Content and Scrolling',
    'Build lists, feeds, paged content, and pull-to-refresh interactions.',
    'Size the viewport and keep list keys stable. Pair pagination or refresh with a visible loading or recovery state.',
    component('list', 'scroll-view', 'scroll-shadow', 'refresh-control', 'carousel', 'empty-state', 'loading')),
  topic('module', 'media-capture', 'Media Capture and Picking',
    'Choose Nayan UI APIs for camera, screen capture, image selection, microphones, and document import.',
    'Request access when the user starts a capture or picker. Track temporary results and release them after the file has been uploaded or saved.',
    [...modulePages('camera', 'capture', 'image-picker', 'microphone', 'permissions', 'document-picker'), ...component('image', 'video-player')]),
  topic('module', 'media-playback', 'Audio and Video Playback',
    'Play audio, video, speech, and feedback across Nayan UI applications.',
    'Keep playback controls near the media and synchronize pause and resume with the screen’s lifecycle. Distinguish playback volume from haptic or speech feedback.',
    [...modulePages('audio', 'video', 'tts', 'haptics', 'keep-awake'), ...component('video-player'), ...engine('audio-haptics')]),
  topic('module', 'offline-app-data', 'Offline App Data',
    'Keep application preferences, databases, and files on device with Nayan UI.',
    'Use key-value storage for simple preferences, a database for records that need queries, and files for larger payloads. Design what happens when connectivity returns before adding automatic synchronization.',
    modulePages('sqlite', 'storage', 'files', 'assets', 'uuid', 'network')),
  topic('module', 'file-and-document-workflows', 'File and Document Workflows',
    'Bring files into an app, read content, and share or save the result.',
    'Use pickers for user-selected files. Separate a durable copy from a temporary URI before returning to it later.',
    modulePages('document-picker', 'files', 'sharing', 'image-picker', 'clipboard', 'markdown', 'assets')),
  topic('module', 'identity-and-permissions', 'Identity and Permissions',
    'Find sign-in, contacts, location, permission prompts, and identity helpers.',
    'Check availability on the target platform and request each permission in the workflow that needs it. Keep sign-in state separate from identifiers used for local records.',
    modulePages('auth', 'permissions', 'contacts', 'device', 'location', 'uuid', 'review')),
  topic('module', 'engine-runtime-setup', 'Engine Runtime Setup',
    'Configure the web runtime, WebAssembly, native features, and packaged runtime assets.',
    'Initialize the engine before creating a surface. Check which browser assets must be served and rebuild the native client after changing Expo plugin features.',
    [...modulePages('core', 'web', 'wasm-runtime', 'expo-plugin', 'package-metadata', 'assets'), ...engine('installation', 'troubleshooting')]),
  topic('module', 'rendering-and-styling', 'Rendering and Styling APIs',
    'Explore Nayan UI modules for rendering, animation, drawing, charts, styles, and UI graphics.',
    'Choose the feature that owns the data. Use a drawing document for editing artwork, a chart series for numeric data, and shared style tokens for the surrounding screen.',
    modulePages('animations', 'charts', 'drawing', 'games', 'styles', 'markdown', 'icons', 'icon-catalog', 'icon-outlines', 'named-icons', 'icon-components', 'icon-paths')),
  topic('chart', 'bar-charts', 'Bar Charts',
    'Compare grouped, horizontal, range, stacked, percentage, and 3D bar charts.',
    'Choose grouped bars for side-by-side measurements and stacked bars when the contributions form a total. Floating range bars show lower and upper endpoints.',
    [], ['bar', 'horizontalBar', 'stackedBar', 'percentStackedBar', 'rangeBar', 'bar3d', 'lollipop']),
  topic('chart', 'line-charts', 'Line Charts',
    'Choose line, spline, step, or 3D line charts for ordered observations.',
    'Use a line for directly connected samples, a step for held values, and a spline for a smooth reading of the trend. Label the x domain so the spacing has a clear meaning.',
    [], ['line', 'spline', 'step', 'line3d', 'ecdf', 'lorenz']),
  topic('chart', 'area-charts', 'Area and Range Charts',
    'Compare filled area, stacked area, range bands, and interval bars.',
    'Use an area chart for size above a meaningful baseline, a stacked area chart for contributions over time, and a range band for bounds.',
    [], ['area', 'stackedArea', 'band', 'rangeBar']),
  topic('chart', 'scatter-charts', 'Scatter and Bubble Charts',
    'Show relationships, clusters, and outliers with scatter, bubble, and density charts.',
    'Start with scatter to show paired measurements. Add bubble size for a third measure or use a density heatmap when too many marks overlap.',
    [], ['scatter', 'bubble', 'densityHeatmap', 'scatter3d']),
  topic('chart', 'uncertainty-charts', 'Uncertainty and Interval Charts',
    'Use error bars, range bands, floating bars, box plots, and candlesticks to show intervals.',
    'Tell readers what the endpoints mean. A confidence interval, a sample spread, and a session high and low describe different quantities.',
    [], ['errorBar', 'band', 'rangeBar', 'boxPlot', 'candlestick']),
  topic('chart', 'frequency-charts', 'Frequency and Sample Charts',
    'Explore histograms, dot plots, rugs, violin profiles, and cumulative distributions.',
    'Choose histograms to count observations by interval, a dot plot for repeated discrete values, or an ECDF to read the share below a threshold.',
    [], ['histogram', 'densityHistogram', 'dotPlot', 'rug', 'violin', 'ecdf', 'lorenz']),
  topic('chart', 'gridded-data-charts', 'Gridded Data and Surface Charts',
    'Compare heatmaps, contours, vector fields, and 3D surface and wireframe charts.',
    'Use consistent coordinate spacing for sampled fields. A heatmap encodes intensity, a contour marks equal levels, and a wireframe keeps grid structure visible.',
    [], ['heatmap', 'densityHeatmap', 'contour', 'quiver', 'bar3d', 'surface3d', 'wireframe3d']),
  topic('engine', 'game-engine-guides', 'Game Engine Guides',
    'Browse Nayan Game Engine setup, runtime guides, and live examples.',
    'Start with the installation guide and build a small scene. Browse focused guides for input, camera, physics, and animation as each system is added.',
    engineTopicEntries.map(({ path }) => path)),
  topic('engine', 'game-engine-setup', 'Game Engine Setup and Starter Projects',
    'Set up a browser game or React Native development build and learn the engine lifecycle.',
    'Follow the platform quickstart before loading assets or creating a world. Use the first game or browser playground to check the build and render loop.',
    ['/game-engine', '/playground', ...engine('installation', 'first-game', 'react', 'react-native', 'agent-guide', 'troubleshooting'), ...gamePages('installation', 'build-a-game')]),
  topic('engine', 'game-rendering', 'Game Rendering and Camera',
    'Work with game surfaces, cameras, lighting, models, and custom render sources.',
    'Start with a camera and a small set of entities. Check materials and render quality on the target device before raising the scene complexity.',
    [...engine('game-view', 'world-entities', 'camera-lighting', 'models-textures', 'render-source', 'cache-performance'), ...modulePages('core', 'games'), ...component('game-view')]),
  topic('engine', 'game-physics-and-input', 'Game Physics and Input',
    'Connect touch or keyboard input to entities, collisions, and game state.',
    'Keep input handling separate from simulation steps. Use collision and picking results to update game state, then make score and timer changes visible to the player.',
    [...engine('physics-collisions', 'input-picking', 'world-entities', 'scoreboard-timers', 'recipes'), ...component('joystick'), ...gamePages('build-a-game')]),
  topic('engine', 'game-animation-and-effects', 'Game Animation and Effects',
    'Animate transforms and skeletal clips, add particles, and inspect working examples.',
    'Choose transform animation for a moving object and skeletal animation for a rigged character. Add particles and sound after the motion communicates the event clearly.',
    [...engine('animation', 'skeletal-animation', 'particles', 'audio-haptics', 'examples', 'examples/logo-animation', 'examples/penguin-animation'), ...modulePages('animations'), ...component('animation-view', 'confetti')]),
  topic('engine', 'procedural-game-content', 'Procedural Geometry and Worlds',
    'Build meshes, terrain, surfaces, and procedural scenes on the Nayan Game Engine.',
    'Start with small reproducible recipes and inspect the result before generating a larger world. Cache reusable shapes and choose the level of detail the camera needs.',
    [...engine('procedural-geometry', 'procedural-worlds', 'surfaces-lofts', 'solid-modelling', 'models-textures', 'cache-performance', 'render-source', 'examples/penguin-animation')]),
  topic('engine', 'game-code-examples', 'Game Code Examples and APIs',
    'Find runnable engine examples, drawing, fonts, game recipes, and documented exports.',
    'Try a runnable scene before extending it. Read the public API alongside the host lifecycle and verify changes on the same platform as your game.',
    ['/playground', ...engine('examples', 'examples/logo-animation', 'examples/penguin-animation', 'first-game', 'recipes', 'api-reference', 'drawing', 'text-fonts'), ...gamePages('api-reference', 'build-a-game')]),
  topic('game', 'browser-games', 'Browser Games',
    'Play Nayan puzzle, strategy, action, and arcade games in a web browser.',
    'Use the game’s controls for a quick session, then open its guide to check the rules and scoring. The game library offers more titles by genre.',
    ['/games', ...GAMES_LIST.map(({ id }) => `/games/${id}`)]),
  topic('game', 'puzzle-games', 'Puzzle Games',
    'Play browser puzzles with grids, tiles, numbers, shapes, and logic rules.',
    'Look at how moves affect the available space. Untimed reasoning and timed sorting games reward different approaches, so start with the rules shown for each game.',
    gamesByGenre('Puzzle')),
  topic('game', 'arcade-games', 'Arcade Games',
    'Play arcade games with quick rounds, reflex challenges, runners, and classic mechanics.',
    'Learn the main gesture before chasing a higher score. A few early rounds make it easier to see how timing, pacing, and obstacles change.',
    gamesByGenre('Arcade')),
  topic('game', 'action-games', 'Action Games',
    'Play browser action games with movement, dodging, slicing, or aiming.',
    'Check the touch or keyboard controls for each game. Practice the basic movement before taking on longer or faster sequences.',
    gamesByGenre('Action')),
  topic('game', 'strategy-games', 'Strategy Games',
    'Explore browser strategy games with board play, territory, planning, and opponent moves.',
    'Compare your available choices before committing. Board games emphasize position and future turns, while territory and survival games also reward managing space and resources.',
    gamesByGenre('Strategy')),
  topic('game', 'classic-browser-games', 'Classic Browser Games',
    'Find browser games inspired by familiar arcade, board, and puzzle mechanics.',
    'Pick a familiar mechanic such as clearing bricks, navigating a maze, or competing on a board. Check the guide for how that version scores and ends a round.',
    gamesWith('classic', 'retro')),
  topic('game', 'board-and-card-games', 'Board and Card Games',
    'Play chess, checkers, card matching, dice games, and other board-style games.',
    'Check whether play is turn-based or uses a timed goal. In a board game, keep track of the space each move leaves open. In a matching game, remember the positions you have already seen.',
    gamesWith('board-game', 'board', 'cards', 'dice', 'turn-based')),
  topic('game', 'matching-and-merging-games', 'Matching and Merging Games',
    'Play tile matching, color chains, match-three games, and number or fruit merging games.',
    'Look for a move that creates room for later matches. Games that refill the board or combine pieces reward planning for what the move leaves behind.',
    gamesWith('matching', 'match-3', 'chain', 'merging')),
  topic('game', 'word-and-number-games', 'Word and Number Games',
    'Play vocabulary, number search, sliding tile, and logic challenges.',
    'Use a consistent scan pattern for word and number searches. In logic puzzles, work from the most constrained part of the board first.',
    gamesWith('words', 'numbers', 'sudoku', 'vocabulary', '2048')),
  topic('game', 'reflex-and-timing-games', 'Reflex and Timing Games',
    'Play timing challenges, tap games, and fast arcade rounds.',
    'Watch the repeating motion before making a move. In games that reward precision, a steady rhythm can be more effective than reacting late.',
    gamesWith('reflex', 'reflexes', 'timing', 'one-touch', 'one-tap', 'precision')),
  topic('game', '3d-browser-games', '3D Browser Games',
    'Explore 3D driving, platform, exploration, and strategy games built with Nayan UI.',
    'Check how the camera follows the player and which gestures or keys move the scene. Use the guide to understand the movement controls for each title.',
    gamesWith('3d')),
  topic('game', 'racing-and-runner-games', 'Racing and Runner Games',
    'Play driving, running, jumping, and road-crossing games in your browser.',
    'Look ahead to the next obstacle and keep time to change lanes or jump. Driving games add steering and traffic, while runners often use a smaller set of timed moves.',
    gamesWith('racing', 'runner', 'road-crossing')),
  topic('game', 'nayan-games-integration', 'Nayan Games Integration',
    'Find package setup, API, game implementation, and licensing information for React and React Native.',
    'Check package access and licensing before integrating a game. Use the setup guide and the shared props reference to connect settings, assets, and game results.',
    ['/games', ...gamePages('installation', 'api-reference', 'build-a-game', 'licensing'), ...modulePages('games'), ...engine('first-game', 'react', 'react-native')]),
  topic('video-editor', 'browser-video-editing', 'Browser Video Editing',
    'Find the Nayan Video Editor overview and the browser editing workspace.',
    'Import a short clip first to check playback and export on your browser. Use the timeline for cuts and layers, then save a project if you need to return to the edit.',
    [editor, workspace]),
  topic('video-editor', 'video-and-audio-editing', 'Video and Audio Editing',
    'Edit clips and audio tracks, or explore the engine APIs for media capture and playback.',
    'Use the editor for a finished cut or audio mix. In an app, use the capture and playback modules for features that work directly with recorded media.',
    [editor, workspace, ...modulePages('video', 'audio', 'microphone', 'capture'), ...component('video-player')]),
  topic('video-editor', 'media-export-and-sharing', 'Media Export and Sharing',
    'Export a finished edit and explore writing, saving, and sharing media files.',
    'Choose the destination’s format before exporting. Keep an editable project when the source clips or timeline will be needed again, and verify the exported file separately.',
    [editor, workspace, ...modulePages('files', 'sharing', 'storage')])
];
