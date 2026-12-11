import { type ComponentRef, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  requireNativeComponent,
  Text,
  UIManager,
  View,
  type ViewProps,
  type ViewStyle
} from 'react-native';
import { KEYBOARD_TOOLBAR_HEIGHT, type KeyboardStore } from './keyboardStore';
import type { KeyboardToolbarHostProps } from './NKeyboard';

export type KeyboardHostStyle = ViewStyle;
export interface KeyboardHostProps {
  children: ReactNode;
  toolbar: ReactNode;
  controller: KeyboardStore;
  enabled: boolean;
  offset?: number;
  style?: KeyboardHostStyle;
}
interface KeyboardFrame {
  inset: number;
  height: number;
  viewportHeight?: number;
  duration?: number;
  animating?: boolean;
  toolbarVisible?: boolean;
}
interface KeyboardViewportProps {
  enabled?: boolean;
  offset?: number;
  style?: KeyboardHostStyle;
  controller?: KeyboardStore;
  deferResize?: boolean;
  content(viewport: { inset: number; height: number; keyboardVisible: boolean }): ReactNode;
  dock?(viewport: { inset: number; height: number; keyboardVisible: boolean }): ReactNode;
}
const componentName = 'NayanEngineKeyboard';
const nativeConfig = UIManager?.getViewManagerConfig?.(componentName) as { NativeProps?: { keyboardDismissRequest?: string } } | null | undefined;
const supportsDismiss = Boolean(nativeConfig?.NativeProps?.keyboardDismissRequest);
const NativeViewport = nativeConfig
  ? requireNativeComponent<
      ViewProps & {
        enabled: boolean;
        keyboardOffset: number;
        keyboardDismissRequest?: number;
        onKeyboardFrame(event: { nativeEvent: KeyboardFrame }): void;
      }
    >(componentName)
  : null;
const closed: KeyboardFrame = { inset: 0, height: 0 };
// A hardware keyboard's shortcuts strip is shorter than the software keyboard.
const softwareKeyboardVisible = (frame: KeyboardFrame) => frame.toolbarVisible ?? frame.height >= 80;
const viewportStyle: ViewStyle = { flex: 1, minHeight: 0 };
const dockStyle: ViewStyle = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0
};
export const dismissKeyboard = () => Keyboard.dismiss();

/** The IME dock lives on the platform, where its hit targets follow its animated position. */
export function KeyboardToolbarHost({ label, colors, previous, next, dismiss }: KeyboardToolbarHostProps) {
  return (
    <View
      style={{
        height: KEYBOARD_TOOLBAR_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        backgroundColor: colors.background,
        borderTopColor: colors.border,
        borderTopWidth: 1
      }}
    >
      <Pressable accessibilityRole="button" accessibilityLabel="Previous field" disabled={!previous} onPress={previous} style={fieldButtonStyle}>
        <Text style={{ color: previous ? colors.accent : colors.muted, fontSize: 24 }}>‹</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Next field" disabled={!next} onPress={next} style={fieldButtonStyle}>
        <Text style={{ color: next ? colors.accent : colors.muted, fontSize: 24 }}>›</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={dismiss}
        style={{ ...fieldButtonStyle, marginLeft: 'auto', width: undefined, paddingHorizontal: 12 }}
      >
        <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '500' }}>{label}</Text>
      </Pressable>
    </View>
  );
}

const fieldButtonStyle: ViewStyle = { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' };

/** The native view follows the keyboard. React receives only the new layout bounds. */
export function KeyboardViewport({ enabled = true, offset, style, controller, deferResize, content, dock }: KeyboardViewportProps) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const [height, setHeight] = useState(0);
  const [frame, setFrame] = useState(closed);
  const [settledFrame, setSettledFrame] = useState(closed);
  const current = useRef(closed);
  const [legacyDockClosing, setLegacyDockClosing] = useState(false);
  const legacyDockTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(legacyDockTimer.current), []);
  const [dismissRequest, setDismissRequest] = useState(0);
  const requestDismiss = useCallback(() => setDismissRequest((request) => request + 1), []);
  useEffect(() => {
    if (!enabled || !supportsDismiss) return;
    return controller?.registerDismiss(requestDismiss);
  }, [controller, enabled, requestDismiss]);
  const keyboard = useRef<{
    screenY: number;
    height: number;
    screenX: number;
    width: number;
    duration?: number;
  } | null>(null);
  const commit = useCallback(
    (next: KeyboardFrame) => {
      if (!enabled) return;
      const previous = current.current;
      if (next.toolbarVisible !== undefined || softwareKeyboardVisible(next)) {
        clearTimeout(legacyDockTimer.current);
        setLegacyDockClosing(false);
      } else if (softwareKeyboardVisible(previous) && next.duration) {
        // Older native hosts report the end frame at the start of dismissal.
        clearTimeout(legacyDockTimer.current);
        setLegacyDockClosing(true);
        legacyDockTimer.current = setTimeout(() => setLegacyDockClosing(false), next.duration);
      }
      if (
        next.inset !== previous.inset ||
        next.height !== previous.height ||
        next.viewportHeight !== previous.viewportHeight ||
        next.animating !== previous.animating ||
        next.toolbarVisible !== previous.toolbarVisible
      ) {
        current.current = next;
        setFrame(next);
        if (deferResize && !next.animating) setSettledFrame(next);
      }
      controller?.setKeyboard(softwareKeyboardVisible(next), next.height);
    },
    [enabled, controller, deferResize]
  );
  const measureFallback = useCallback(() => {
    const metrics = keyboard.current;
    if (!metrics) return commit(closed);
    host.current?.measureInWindow((x, y, width, viewHeight) => {
      if (metrics !== keyboard.current) return;
      const screenHeight = Dimensions.get('screen').height;
      const docked = metrics.screenY + metrics.height >= screenHeight - 1;
      const overlaps = metrics.screenX < x + width && metrics.screenX + metrics.width > x;
      const keyboardHeight = docked && overlaps ? Math.max(0, Math.min(metrics.height, screenHeight - metrics.screenY)) : 0;
      const inset = keyboardHeight ? Math.max(0, Math.min(viewHeight, (offset ?? y) + viewHeight - metrics.screenY)) : 0;
      commit({ inset, height: keyboardHeight, viewportHeight: viewHeight, duration: metrics.duration });
    });
  }, [commit, offset]);
  useEffect(() => {
    if (!enabled) {
      current.current = closed;
      setFrame(closed);
      setSettledFrame(closed);
      clearTimeout(legacyDockTimer.current);
      setLegacyDockClosing(false);
      controller?.setKeyboard(false, 0);
      return;
    }
    if (NativeViewport) return;
    // Older development builds can still show the form before the native host is rebuilt.
    const refresh = () => {
      keyboard.current = Keyboard.metrics() ?? null;
      measureFallback();
    };
    const ios = Platform.OS === 'ios';
    const update = Keyboard.addListener(ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow', (event) => {
      keyboard.current = { ...event.endCoordinates, duration: event.duration };
      measureFallback();
    });
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (event) => {
      keyboard.current = null;
      commit({ ...closed, duration: event.duration });
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
      else {
        keyboard.current = null;
        commit(closed);
      }
    });
    refresh();
    return () => {
      keyboard.current = null;
      update.remove();
      hide.remove();
      appState.remove();
    };
  }, [enabled, controller, commit, measureFallback]);

  const geometry = (measured: KeyboardFrame) => ({
    inset: enabled ? measured.inset : 0,
    height: (enabled ? measured.viewportHeight : undefined) ?? height,
    keyboardVisible: enabled && softwareKeyboardVisible(measured)
  });
  const viewport = geometry(frame);
  const onLayout: NonNullable<ViewProps['onLayout']> = (event) => {
    setHeight(event.nativeEvent.layout.height);
    if (!NativeViewport) measureFallback();
  };
  const body = (
    <>
      <View collapsable={false} pointerEvents="box-none" style={viewportStyle}>
        {content(deferResize ? geometry(settledFrame) : viewport)}
      </View>
      <View collapsable={false} pointerEvents="box-none" style={NativeViewport ? dockStyle : [dockStyle, { bottom: viewport.inset }]}>
        {dock?.({ ...viewport, keyboardVisible: viewport.keyboardVisible || (enabled && legacyDockClosing) })}
      </View>
    </>
  );
  return NativeViewport ? (
    <NativeViewport
      collapsable={false}
      pointerEvents="box-none"
      enabled={enabled}
      keyboardOffset={offset ?? -1}
      keyboardDismissRequest={supportsDismiss ? dismissRequest : undefined}
      style={[viewportStyle, style]}
      onLayout={onLayout}
      onKeyboardFrame={({ nativeEvent }) => commit(nativeEvent)}
    >
      {body}
    </NativeViewport>
  ) : (
    <View ref={host} pointerEvents="box-none" collapsable={false} style={[viewportStyle, style]} onLayout={onLayout}>
      {body}
    </View>
  );
}

export function KeyboardHost({ children, toolbar, controller, enabled, offset, style }: KeyboardHostProps) {
  return (
    <KeyboardViewport
      enabled={enabled}
      offset={offset}
      style={style}
      controller={controller}
      deferResize
      content={({ inset, height, keyboardVisible }) => {
        const covered = inset + (keyboardVisible && toolbar ? KEYBOARD_TOOLBAR_HEIGHT : 0);
        // Use the measured viewport and its overlap as a pair. Android can resize the
        // parent before React receives the new inset, so flex padding can briefly subtract both.
        return <View style={height > 0 ? { height: Math.max(0, height - covered) } : viewportStyle}>{children}</View>;
      }}
      dock={({ keyboardVisible }) => (keyboardVisible ? toolbar : null)}
    />
  );
}
