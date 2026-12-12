import * as Icons from '@/design/Icons';
import { reactNativeSidebarItems, reactSidebarItems, type SidebarItem } from '@/services/Utils';
import type { componentReferences } from '@/services/ui/component-reference';
import type { ModuleSlug } from '@/services/ui/module-reference';

const legacyComponentIcons = new Map<string, Icons.SiteIcon>();
const legacyComponentItems: SidebarItem[] = [...reactNativeSidebarItems, ...reactSidebarItems];
for (const { icon, isHeading, link } of legacyComponentItems) {
  if (!isHeading && icon) legacyComponentIcons.set(link.slice(link.lastIndexOf('/') + 1), icon);
}

type ComponentSlug = (typeof componentReferences)[number]['slug'];
const componentIcons: Partial<Record<ComponentSlug, Icons.SiteIcon>> = {
  'action-item': Icons.MousePointerClick,
  'animation-view': Icons.Play,
  blur: Icons.Blend,
  carousel: Icons.GalleryVertical,
  chart: Icons.BarChart3,
  code: Icons.Code2,
  confetti: Icons.Sparkles,
  drawer: Icons.Columns3,
  'drawing-canvas': Icons.Paintbrush,
  'game-view': Icons.Gamepad2,
  icon: Icons.Shapes,
  image: Icons.Image,
  joystick: Icons.Gamepad2,
  keyboard: Icons.Keyboard,
  list: Icons.List,
  'markdown-view': Icons.FileText,
  'menu-item': Icons.Menu,
  page: Icons.FileText,
  'page-background-provider': Icons.Palette,
  pattern: Icons.Grid3x3,
  'platform-view': Icons.AppWindow,
  press: Icons.MousePointerClick,
  radio: Icons.CircleDot,
  'refresh-control': Icons.RotateCw,
  required: Icons.CircleAlert,
  'safe-area': Icons.Scan,
  'safe-area-listener': Icons.Radio,
  'safe-area-provider': Icons.ShieldCheck,
  'scroll-view': Icons.ScrollText,
  'skeleton-group': Icons.Layers,
  'tabs-content': Icons.PanelTop,
  text: Icons.Type,
  theme: Icons.Palette,
  'toast-host': Icons.Inbox,
  'use-drawer': Icons.Columns3,
  'use-keyboard': Icons.Keyboard,
  'use-safe-area-frame': Icons.Scan,
  'use-safe-area-insets': Icons.Expand,
  'use-system-bars': Icons.Smartphone,
  'use-theme': Icons.Palette,
  'video-player': Icons.MonitorPlay,
  view: Icons.Square
};

const moduleIcons: Record<ModuleSlug, Icons.SiteIcon> = {
  animations: Icons.Play,
  assets: Icons.Images,
  audio: Icons.Volume2,
  camera: Icons.Camera,
  'document-picker': Icons.FileSearch,
  contacts: Icons.Users,
  capture: Icons.Scan,
  clipboard: Icons.Copy,
  core: Icons.Cpu,
  device: Icons.Smartphone,
  drawing: Icons.Paintbrush,
  files: Icons.FolderOpen,
  games: Icons.Gamepad2,
  haptics: Icons.Vibrate,
  'image-picker': Icons.ImagePlus,
  'keep-awake': Icons.Sun,
  location: Icons.Map,
  microphone: Icons.Mic,
  network: Icons.Globe,
  permissions: Icons.ShieldCheck,
  review: Icons.Award,
  auth: Icons.KeyRound,
  sharing: Icons.Share2,
  sqlite: Icons.Database,
  storage: Icons.Inbox,
  tts: Icons.Speech,
  uuid: Icons.Fingerprint,
  video: Icons.Clapperboard,
  charts: Icons.BarChart3,
  markdown: Icons.FileText,
  styles: Icons.Palette,
  icons: Icons.Shapes,
  'icon-catalog': Icons.LayoutGrid,
  'icon-outlines': Icons.Square,
  'named-icons': Icons.Tag,
  'icon-components': Icons.Blocks,
  'icon-paths': Icons.Spline,
  web: Icons.Globe,
  'wasm-runtime': Icons.Binary,
  'expo-plugin': Icons.Plug,
  'package-metadata': Icons.Package
};

const chartIcons: Partial<Record<string, Icons.SiteIcon>> = {
  line: Icons.ChartLine,
  spline: Icons.ChartSpline,
  step: Icons.ChartLine,
  area: Icons.ChartArea,
  scatter: Icons.ChartScatter,
  bubble: Icons.CircleDot,
  lollipop: Icons.BarChart3,
  band: Icons.ChartArea,
  'stacked-area': Icons.Layers,
  'range-bar': Icons.ChartCandlestick,
  bar: Icons.BarChart3,
  'horizontal-bar': Icons.ChartBar,
  'stacked-bar': Icons.ChartColumnStacked,
  'percent-stacked-bar': Icons.ChartColumnStacked,
  histogram: Icons.BarChart3,
  'density-histogram': Icons.ChartBellCurve,
  'box-plot': Icons.ChartCandlestick,
  violin: Icons.ChartBellCurve,
  ecdf: Icons.ChartLine,
  'dot-plot': Icons.ChartScatter,
  rug: Icons.Barcode,
  lorenz: Icons.ChartSpline,
  'error-bar': Icons.ChartCandlestick,
  heatmap: Icons.Grid3x3,
  'density-heatmap': Icons.Grid2x2,
  quiver: Icons.Move,
  contour: Icons.Mountain,
  smith: Icons.Orbit,
  pie: Icons.ChartPie,
  donut: Icons.Donut,
  radar: Icons.ChartRadar,
  polar: Icons.Orbit,
  gauge: Icons.Gauge,
  candlestick: Icons.ChartCandlestick,
  waterfall: Icons.ChartBar,
  'line-3d': Icons.Axis3D,
  'scatter-3d': Icons.ChartScatter,
  'bar-3d': Icons.ChartColumnStacked,
  'wireframe-3d': Icons.Box,
  'surface-3d': Icons.Mountain
};

const navigationIcons: Partial<Record<string, Icons.SiteIcon>> = {
  '/components': Icons.LayoutGrid,
  '/components#hooks': Icons.Braces,
  '/react/components': Icons.Atom,
  '/react-native/components': Icons.Smartphone,
  '/modules': Icons.Boxes,
  '/charts': Icons.BarChart3,
  '/charts#installation': Icons.Download,
  '/charts#usage': Icons.Code2,
  '/tags': Icons.Tags,
  '#what-you-get': Icons.LayoutGrid,
  '#why': Icons.Lightbulb,
  '#games': Icons.Gamepad2,
  '#all-games': Icons.Gamepad2,
  '#features': Icons.Sparkles,
  '#how-it-works': Icons.ListChecks,
  '#destinations': Icons.MonitorPlay,
  '#faq': Icons.CircleHelp
};

const headingIcons: Partial<Record<string, Icons.SiteIcon>> = {
  'Get Started': Icons.Rocket,
  Components: Icons.LayoutGrid,
  Hooks: Icons.Braces,
  Modules: Icons.Boxes,
  'AI Tools': Icons.Bot,
  'Image Tools': Icons.Image,
  'PDF Tools': Icons.FileText,
  'JSON Tools': Icons.Braces,
  'XML Tools': Icons.Code2,
  'Text Tools': Icons.Type,
  'SEO Tools': Icons.Search,
  'Developer Tools': Icons.Wrench,
  Examples: Icons.Code2,
  'Core Concepts': Icons.BookOpen,
  'Assets & Geometry': Icons.Box,
  Advanced: Icons.Settings2,
  Games: Icons.Gamepad2,
  'Trends and comparisons': Icons.ChartLine,
  Distributions: Icons.ChartBellCurve,
  'Fields and intensity': Icons.Grid3x3,
  'Shares and radial data': Icons.ChartPie,
  'Financial data': Icons.ChartCandlestick,
  '3D charts': Icons.Axis3D
};

export function sidebarItemIcon(item: SidebarItem): Icons.SiteIcon {
  if (item.icon) return item.icon;
  if (item.isHeading) return headingIcons[item.navTitle ?? item.title] ?? Icons.FolderOpen;

  const icon = navigationIcons[item.link];
  if (icon) return icon;

  const [, section, slug] = item.link.split('/');
  switch (section) {
    case 'charts':
      return chartIcons[slug] ?? Icons.BarChart3;
    case 'components':
      return componentIcons[slug as ComponentSlug] ?? legacyComponentIcons.get(slug) ?? Icons.Blocks;
    case 'modules':
      return moduleIcons[slug as ModuleSlug] ?? Icons.Package;
    default:
      return Icons.FileText;
  }
}
