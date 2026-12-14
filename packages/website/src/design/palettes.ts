export function createPalette(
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

export const glacier = createPalette('light', {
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
export const dusk = createPalette('dark', {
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

export const siteThemes = { light: glacier, dark: dusk };

export function paletteRule(selector: string, mode: 'light' | 'dark', palette: Readonly<Record<string, string>>) {
  const colors = Object.entries(palette).map(([token, color]) => `--${token}:${color}`).join(';');
  return `${selector}{color-scheme:${mode};${colors}}`;
}

export const siteThemeCss = paletteRule(':root', 'light', siteThemes.light) + paletteRule(':root.dark', 'dark', siteThemes.dark);
