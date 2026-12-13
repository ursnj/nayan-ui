'use client';

import { type ReactNode, useContext, useState, useSyncExternalStore } from 'react';
import { dismissKeyboard, KeyboardHost, type KeyboardHostStyle, KeyboardToolbarHost } from './KeyboardHost';
import { KeyboardStore } from './keyboardStore';
import { ComponentThemeContext, KeyboardContext, KeyboardToolbarContext } from './theme/contexts';
import { ComponentRenderContext } from './ThemeContext';

export interface KeyboardToolbarHostProps {
  label: string;
  colors: { background: string; border: string; accent: string; muted: string };
  previous?: () => void;
  next?: () => void;
  dismiss: () => void;
}

export interface NKeyboardProps {
  children: ReactNode;
  enabled?: boolean;
  /** Previous, Next and Done controls for engine inputs. Default: true on native. */
  toolbar?: boolean;
  /** Override the automatically measured screen/header offset, in points. */
  keyboardVerticalOffset?: number;
  doneLabel?: string;
  style?: KeyboardHostStyle;
}
export function useNKeyboard() {
  const controller = useContext(KeyboardContext);
  if (!controller) throw new Error('useNKeyboard requires an NKeyboard ancestor');
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getServerSnapshot);
  return {
    ...state,
    dismiss: controller.dismiss,
    focus: controller.focus,
    focusNext: controller.focusNext,
    focusPrevious: controller.focusPrevious
  };
}
export function KeyboardToolbar({ label }: { label: string }) {
  const keyboard = useNKeyboard();
  const theme = useContext(ComponentThemeContext);
  const preference = theme?.theme ?? 'system';
  const appearance = theme?.resolvedTheme ?? (preference === 'system' ? (theme?.systemTheme ?? 'light') : preference);
  const isDarkMode = appearance === 'dark';
  const { overlay, separator, accent, muted } = { ...theme?.colors, ...theme?.themes?.[appearance] };
  return (
    <KeyboardToolbarHost
      label={label}
      colors={{
        background: overlay ?? (isDarkMode ? '#27242d' : '#f3f1f6'),
        border: separator ?? (isDarkMode ? '#45414e' : '#d9d5e0'),
        accent: accent ?? (isDarkMode ? '#b5a2ff' : '#6544ce'),
        muted: muted ?? (isDarkMode ? '#a4a0af' : '#65616f')
      }}
      previous={keyboard.hasPrevious ? keyboard.focusPrevious : undefined}
      next={keyboard.hasNext ? keyboard.focusNext : undefined}
      dismiss={keyboard.dismiss}
    />
  );
}
function KeyboardRoot({ children, enabled = true, toolbar = true, keyboardVerticalOffset, doneLabel = 'Done', style }: NKeyboardProps) {
  const rendering = useContext(ComponentRenderContext);
  const [controller] = useState(() => new KeyboardStore(dismissKeyboard));
  if (rendering) throw new Error('NKeyboard must wrap the NTheme screen on the platform');
  return (
    <KeyboardContext.Provider value={controller}>
      <KeyboardHost
        controller={controller}
        enabled={enabled}
        offset={keyboardVerticalOffset}
        style={style}
        toolbar={toolbar ? <KeyboardToolbar label={doneLabel} /> : null}
      >
        <KeyboardToolbarContext.Provider value={enabled && toolbar}>{children}</KeyboardToolbarContext.Provider>
      </KeyboardHost>
    </KeyboardContext.Provider>
  );
}
/** A screen-scoped keyboard controller. Exported through the shared /ui entry. */
export const NKeyboard = /* @__PURE__ */ Object.assign(KeyboardRoot, {
  dismiss: dismissKeyboard
});
