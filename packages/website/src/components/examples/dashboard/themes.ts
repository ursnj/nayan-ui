import type { CSSProperties } from 'react';
import { siteThemes } from '@/design/palettes';

function palette(
  mode: 'light' | 'dark',
  {
    background,
    surface,
    secondary,
    tertiary,
    ink,
    muted,
    border,
    separator,
    accent,
    success,
    warning,
    danger
  }: Record<
    'background' | 'surface' | 'secondary' | 'tertiary' | 'ink' | 'muted' | 'border' | 'separator' | 'accent' | 'success' | 'warning' | 'danger',
    string
  >
) {
  const onAccent = mode === 'dark' ? background : '#fff';
  return {
    ...siteThemes[mode],
    background,
    surface,
    foreground: ink,
    'surface-foreground': ink,
    'surface-secondary': secondary,
    'surface-secondary-foreground': ink,
    'surface-tertiary': tertiary,
    'surface-tertiary-foreground': ink,
    overlay: surface,
    'overlay-foreground': ink,
    muted,
    default: tertiary,
    'default-foreground': ink,
    accent,
    'accent-foreground': onAccent,
    'field-background': surface,
    'field-foreground': ink,
    'field-placeholder': muted,
    border,
    separator,
    focus: accent,
    link: accent,
    segment: surface,
    'segment-foreground': ink,
    success,
    'success-foreground': onAccent,
    warning,
    'warning-foreground': onAccent,
    danger,
    'danger-foreground': onAccent
  };
}

const ocean = palette('light', {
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
const orchard = palette('light', {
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
const blossom = palette('light', {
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
const meadow = palette('light', {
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
const graphite = palette('dark', {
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
const ember = palette('dark', {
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
const glacier = palette('light', {
  background: '#eff3fb',
  surface: '#fcfdff',
  secondary: '#e4ebf8',
  tertiary: '#d5e1f4',
  ink: '#1a2c4e',
  muted: '#4a5e7e',
  border: '#ccd9ed',
  separator: '#99aecb',
  accent: '#2859a5',
  success: '#216c54',
  warning: '#8e5811',
  danger: '#a52e45'
});
const dusk = palette('dark', {
  background: '#17142a',
  surface: '#231f37',
  secondary: '#2d2746',
  tertiary: '#3b3157',
  ink: '#f5edff',
  muted: '#c8b7df',
  border: '#483b65',
  separator: '#7969a0',
  accent: '#de9af4',
  success: '#91d6b2',
  warning: '#f4cb87',
  danger: '#ff96b3'
});
const lagoon = palette('dark', {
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
const highContrast = palette('dark', {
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
  { id: 'light', label: 'Light', swatch: siteThemes.light.accent, mode: 'light', colors: siteThemes.light },
  { id: 'midnight', label: 'Midnight', swatch: '#33234e', mode: 'dark', colors: siteThemes.dark },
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
