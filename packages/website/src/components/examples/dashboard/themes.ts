import type { CSSProperties } from 'react';
import { createPalette, dusk, glacier } from '@/design/palettes';

const lightAccent = 'hsl(265 77% 49%)';
const darkAccent = 'hsl(263 100% 80%)';

const dashboardBaseThemes = {
  light: {
    background: 'hsl(264 56% 98%)',
    foreground: 'hsl(268 40% 13%)',
    surface: 'hsl(0 0% 100%)',
    'surface-foreground': 'hsl(268 40% 13%)',
    'surface-secondary': 'hsl(264 54% 95%)',
    'surface-secondary-foreground': 'hsl(268 40% 13%)',
    'surface-tertiary': 'hsl(267 48% 91%)',
    'surface-tertiary-foreground': 'hsl(268 40% 13%)',
    overlay: 'hsl(0 0% 100%)',
    'overlay-foreground': 'hsl(268 40% 13%)',
    muted: 'hsl(265 15% 39%)',
    default: 'hsl(263 37% 90%)',
    'default-foreground': 'hsl(268 40% 13%)',
    accent: lightAccent,
    'accent-foreground': 'hsl(0 0% 100%)',
    'field-background': 'hsl(0 0% 100%)',
    'field-foreground': 'hsl(268 40% 13%)',
    'field-placeholder': 'hsl(265 15% 39%)',
    success: 'hsl(142 71% 45%)',
    'success-foreground': 'hsl(268 40% 13%)',
    warning: 'hsl(38 92% 50%)',
    'warning-foreground': 'hsl(268 40% 13%)',
    danger: 'hsl(0 84% 60%)',
    'danger-foreground': 'hsl(0 0% 100%)',
    border: 'hsl(264 32% 86%)',
    separator: 'hsl(264 26% 75%)',
    focus: lightAccent,
    link: lightAccent,
    segment: 'hsl(0 0% 100%)',
    'segment-foreground': 'hsl(268 40% 13%)'
  },
  dark: {
    background: 'hsl(266 39% 9%)',
    foreground: 'hsl(265 48% 96%)',
    surface: 'hsl(266 30% 14%)',
    'surface-foreground': 'hsl(265 48% 96%)',
    'surface-secondary': 'hsl(266 28% 18%)',
    'surface-secondary-foreground': 'hsl(265 48% 96%)',
    'surface-tertiary': 'hsl(266 26% 23%)',
    'surface-tertiary-foreground': 'hsl(265 48% 96%)',
    overlay: 'hsl(266 30% 14%)',
    'overlay-foreground': 'hsl(265 48% 96%)',
    muted: 'hsl(266 19% 72%)',
    default: 'hsl(266 22% 25%)',
    'default-foreground': 'hsl(265 48% 96%)',
    accent: darkAccent,
    'accent-foreground': 'hsl(268 40% 13%)',
    'field-background': 'hsl(266 30% 14%)',
    'field-foreground': 'hsl(265 48% 96%)',
    'field-placeholder': 'hsl(266 19% 72%)',
    success: 'hsl(142 71% 45%)',
    'success-foreground': 'hsl(268 40% 13%)',
    warning: 'hsl(38 92% 55%)',
    'warning-foreground': 'hsl(268 40% 13%)',
    danger: 'hsl(0 72% 51%)',
    'danger-foreground': 'hsl(265 48% 96%)',
    border: 'hsl(266 23% 27%)',
    separator: 'hsl(266 19% 42%)',
    focus: darkAccent,
    link: darkAccent,
    segment: 'hsl(266 22% 22%)',
    'segment-foreground': 'hsl(265 48% 96%)'
  }
} as const;

const ocean = createPalette('light', {
  background: '#edf6f8',
  surface: '#faffff',
  secondary: '#e1f0f3',
  tertiary: '#d1e8ec',
  ink: '#112e38',
  muted: '#45616b',
  border: '#c1d9df',
  separator: '#8fafb7',
  accent: '#056c84',
  success: '#087352',
  warning: '#915a0a',
  danger: '#a82c59'
});
const orchard = createPalette('light', {
  background: '#f9f3eb',
  surface: '#fffdf8',
  secondary: '#f7e8d7',
  tertiary: '#f0dbc6',
  ink: '#382819',
  muted: '#695744',
  border: '#e9d6bf',
  separator: '#bca58c',
  accent: '#9d451e',
  success: '#526a27',
  warning: '#8c590b',
  danger: '#ab2f42'
});
const blossom = createPalette('light', {
  background: '#fbf0f5',
  surface: '#fffafb',
  secondary: '#f7e5ee',
  tertiary: '#f0d5e3',
  ink: '#3f2030',
  muted: '#735268',
  border: '#ecd0df',
  separator: '#ba97aa',
  accent: '#9a2d58',
  success: '#247157',
  warning: '#8c590c',
  danger: '#a62736'
});
const meadow = createPalette('light', {
  background: '#f0f6ea',
  surface: '#fafff7',
  secondary: '#e5efd9',
  tertiary: '#d7e7c6',
  ink: '#203520',
  muted: '#4c6546',
  border: '#cfdec3',
  separator: '#a0b493',
  accent: '#356024',
  success: '#17684e',
  warning: '#885211',
  danger: '#a52f43'
});
const graphite = createPalette('dark', {
  background: '#11161e',
  surface: '#1b2431',
  secondary: '#222e3e',
  tertiary: '#2a394d',
  ink: '#edf4fc',
  muted: '#afbdd1',
  border: '#354459',
  separator: '#647994',
  accent: '#9bc9fa',
  success: '#81d6be',
  warning: '#f6cd7d',
  danger: '#ff9bac'
});
const ember = createPalette('dark', {
  background: '#211613',
  surface: '#2e201b',
  secondary: '#3a2923',
  tertiary: '#493229',
  ink: '#fff0e8',
  muted: '#d3b6a8',
  border: '#513c32',
  separator: '#926d5c',
  accent: '#ff9d70',
  success: '#abd18a',
  warning: '#efc16f',
  danger: '#ff9bab'
});
const lagoon = createPalette('dark', {
  background: '#0c1e21',
  surface: '#152b2e',
  secondary: '#1d383c',
  tertiary: '#25464a',
  ink: '#e7faf6',
  muted: '#a9c9c4',
  border: '#315358',
  separator: '#628c8b',
  accent: '#67ded0',
  success: '#a5df87',
  warning: '#f8cb78',
  danger: '#ffa1a9'
});
const highContrast = createPalette('dark', {
  background: '#080808',
  surface: '#151515',
  secondary: '#212121',
  tertiary: '#303030',
  ink: '#ffffff',
  muted: '#dedede',
  border: '#8d8d8d',
  separator: '#bababa',
  accent: '#ffda45',
  success: '#a5f79a',
  warning: '#ffbb70',
  danger: '#ff9da6'
});

export const dashboardThemes = [
  { id: 'site', label: 'Site', swatch: 'var(--accent)', mode: undefined, colors: undefined },
  { id: 'light', label: 'Light', swatch: dashboardBaseThemes.light.accent, mode: 'light', colors: dashboardBaseThemes.light },
  { id: 'midnight', label: 'Midnight', swatch: '#33234e', mode: 'dark', colors: dashboardBaseThemes.dark },
  { id: 'ocean', label: 'Ocean', swatch: ocean.accent, mode: 'light', colors: ocean },
  { id: 'orchard', label: 'Orchard', swatch: orchard.accent, mode: 'light', colors: orchard },
  { id: 'blossom', label: 'Blossom', swatch: blossom.accent, mode: 'light', colors: blossom },
  { id: 'meadow', label: 'Meadow', swatch: meadow.accent, mode: 'light', colors: meadow },
  { id: 'graphite', label: 'Graphite', swatch: graphite.accent, mode: 'dark', colors: graphite },
  { id: 'ember', label: 'Ember', swatch: ember.accent, mode: 'dark', colors: ember },
  { id: 'glacier', label: 'Glacier', swatch: glacier.accent, mode: 'light', colors: glacier },
  { id: 'dusk', label: 'Dusk', swatch: dusk.accent, mode: 'dark', colors: dusk },
  { id: 'lagoon', label: 'Lagoon', swatch: lagoon.accent, mode: 'dark', colors: lagoon },
  { id: 'high-contrast', label: 'High contrast', swatch: highContrast.accent, mode: 'dark', colors: highContrast }
] as const;

export type DashboardTheme = (typeof dashboardThemes)[number];

export function themeStyle(theme: DashboardTheme): CSSProperties | undefined {
  if (!theme.colors) return undefined;
  return {
    colorScheme: theme.mode,
    ...Object.fromEntries(Object.entries(theme.colors).map(([token, value]) => [`--${token}`, value]))
  };
}
