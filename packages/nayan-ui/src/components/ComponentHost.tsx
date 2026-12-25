import { type ComponentRef, memo, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  type GestureResponderEvent,
  Keyboard,
  Linking,
  Platform,
  TextInput,
  type TextInputProps,
  type TextStyle,
  useColorScheme,
  useWindowDimensions,
  View,
  type ViewStyle
} from 'react-native';
import { DocumentSurface } from '../native/surface/DocumentSurface';
import type { ComponentDocument } from './ComponentDocument';
import { KeyboardContext, KeyboardToolbarContext, PresentationGestureContext } from './theme/contexts';
import type { ComponentSemantic, ComponentSnapshot } from './types';
import { useKeyboardFields } from './useKeyboardFields';

export type ComponentHostStyle = ViewStyle;

export const inputEventValue = (value: string) => value;
export const selectEventValue = (value: unknown): unknown =>
  Array.isArray(value) ? value.map(selectEventValue) : typeof value === 'object' && value !== null && 'value' in value ? value.value : (value ?? '');

export function openLink(href: string) {
  if (/^(https?:|mailto:|tel:)/i.test(href)) void Linking.openURL(href);
}

export interface ComponentHostProps {
  active?: boolean;
  document: ComponentDocument;
  snapshot: ComponentSnapshot;
  onSnapshot: (snapshot: ComponentSnapshot) => void;
  style?: ComponentHostStyle;
  onError?: (error: Error) => void;
  overlays?: Readonly<Record<string, ReactNode>>;
  scrollableOverlays?: readonly string[];
}

type BeginOverlayDrag = (event: GestureResponderEvent, anchorX: number, anchorY: number, textField?: boolean) => void;

/** Rust paints layout/chrome; platform text editors paint their own text, selection and caret. */
export function ComponentHost({ active = true, document, snapshot, onSnapshot, style, onError, overlays, scrollableOverlays }: ComponentHostProps) {
  const surface = useRef<ComponentRef<typeof View>>(null);
  const keyboard = useContext(KeyboardContext);
  const drawableWidth = useRef(0);
  const [{ drawableHeight, viewportHeight }, setKeyboardLayout] = useState({ drawableHeight: 0, viewportHeight: 0 });
  const fields = useKeyboardFields(document, snapshot);
  const presentation = useContext(PresentationGestureContext);
  useEffect(
    () =>
      presentation?.register(
        () => {
          if (!document.isDisposed) document.cancel();
        },
        (x, y) => {
          if (document.isDisposed || !surface.current) return false;
          // The entry animation and keyboard move the surface after onLayout.
          // Measure its current window position before querying Rust hit/scroll state.
          return new Promise<boolean>((resolve) =>
            surface.current?.measureInWindow((left, top) => {
              if (document.isDisposed) {
                resolve(false);
                return;
              }
              document.setSurfaceOrigin(left, top);
              try {
                resolve(document.canStartSheetDrag(x, y));
              } catch (error) {
                onError?.(error instanceof Error ? error : new Error(String(error)));
                resolve(false);
              }
            })
          );
        }
      ),
    [presentation, document, onError]
  );
  const overlayDrag = useRef<{
    x: number;
    y: number;
    anchorX: number;
    anchorY: number;
    textField: boolean;
    startedAt: number;
    captured: boolean;
  } | null>(null);
  const beginOverlayDrag = useCallback<BeginOverlayDrag>(({ nativeEvent }, anchorX, anchorY, textField = false) => {
    if (nativeEvent.touches.length === 1) {
      overlayDrag.current = {
        x: nativeEvent.pageX,
        y: nativeEvent.pageY,
        anchorX,
        anchorY,
        textField,
        startedAt: nativeEvent.timestamp,
        captured: false
      };
    }
  }, []);
  const forwardDrag = (event: GestureResponderEvent, phase: 1 | 2) => {
    const drag = overlayDrag.current;
    if (drag?.captured && !document.isDisposed)
      document.input(phase, drag.anchorX + event.nativeEvent.pageX - drag.x, drag.anchorY + event.nativeEvent.pageY - drag.y);
    if (phase === 2) overlayDrag.current = null;
  };

  useEffect(
    () => () => {
      if (overlayDrag.current?.captured && !document.isDisposed) document.cancel();
      overlayDrag.current = null;
    },
    [document]
  );

  // Popup children are emitted by Rust only while the popup is open. Keep invisible
  // OS editors/SDK attachments underneath that foreground layer from stealing taps.
  const popupRoots = snapshot.nodes
    .filter((node) => node.kind === 'NDatePicker' || node.kind === 'NSelect')
    .filter((root) =>
      root.kind === 'NSelect' && root.expanded !== undefined ? root.expanded : snapshot.nodes.some((node) => node.id.startsWith(`${root.id}:`))
    )
    .map((node) => `${node.id}:`);
  const hasPopup = popupRoots.length > 0;
  const closePopup = () => {
    if (document.isDisposed) return false;
    document.request({ action: 'key', key: 'Escape', pressed: true });
    document.request({ action: 'key', key: 'Escape', pressed: false });
    return true;
  };
  useEffect(() => {
    if (!hasPopup) return;
    Keyboard.dismiss();
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (document.isDisposed) return false;
      document.request({ action: 'key', key: 'Escape', pressed: true });
      document.request({ action: 'key', key: 'Escape', pressed: false });
      return true;
    });
    return () => subscription.remove();
  }, [hasPopup, document]);

  const scheme = useColorScheme();
  const { fontScale } = useWindowDimensions();

  useEffect(() => {
    let alive = true;
    const forward = (reducedMotion: boolean) => {
      if (alive && !document.isDisposed) document.request({ action: 'environment', reducedMotion });
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(forward);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', forward);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, [document]);

  useEffect(() => {
    if (document.isDisposed) return;
    document.request({ action: 'environment', dark: scheme === 'dark', fontScale, native: true, platformInputs: true });
  }, [document, scheme, fontScale]);

  // Accessibility views follow every scroll; without a screen reader they are only main-thread work.
  const [screenReader, setScreenReader] = useState(false);

  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => alive && setScreenReader(enabled));
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  return (
    <View
      ref={surface}
      onAccessibilityEscape={hasPopup ? closePopup : undefined}
      onLayout={({ nativeEvent: { layout } }) => {
        surface.current?.measureInWindow((x, y) => document.setSurfaceOrigin(x, y));
        const { width, height } = layout;
        if (keyboard && width > 0 && height > 0) {
          const preserveDrawable = document.setViewportHeight(height);
          // A platform texture stretches its last buffer when its view resizes. Keep the
          // drawable at the unoccluded size and give Rust the smaller scroll viewport.
          const sameWidth = drawableWidth.current === width;
          drawableWidth.current = width;
          setKeyboardLayout((previous) => {
            const drawableHeight = preserveDrawable ? (sameWidth ? Math.max(previous.drawableHeight, height) : height) : 0;
            return drawableHeight === previous.drawableHeight && height === previous.viewportHeight
              ? previous
              : { drawableHeight, viewportHeight: height };
          });
        }
        fields.reveal();
      }}
      style={{ flex: 1, minHeight: 200, overflow: 'hidden', ...style }}
      onMoveShouldSetResponderCapture={(event) => {
        const drag = overlayDrag.current;
        if (!drag || drag.captured || document.isDisposed) return false;
        const { pageX, pageY, touches, timestamp } = event.nativeEvent;
        const dx = Math.abs(pageX - drag.x);
        const dy = Math.abs(pageY - drag.y);
        // Leave long presses and horizontal gestures with the native editor for selection.
        if (touches.length !== 1 || (drag.textField && (timestamp - drag.startedAt >= 500 || (dx > 8 && dx >= dy)))) {
          overlayDrag.current = null;
          return false;
        }
        return dy > 8 && dy > dx;
      }}
      onResponderGrant={(event) => {
        const drag = overlayDrag.current;
        if (drag && !document.isDisposed) {
          drag.captured = true;
          document.input(0, drag.anchorX, drag.anchorY);
          forwardDrag(event, 1);
          return drag.textField;
        }
        return false;
      }}
      onResponderMove={(event) => forwardDrag(event, 1)}
      onResponderRelease={(event) => forwardDrag(event, 2)}
      onResponderTerminate={() => {
        if (overlayDrag.current?.captured && !document.isDisposed) document.cancel();
        overlayDrag.current = null;
      }}
      onTouchEnd={() => {
        if (!overlayDrag.current?.captured) overlayDrag.current = null;
      }}
      onTouchCancel={() => {
        if (!overlayDrag.current?.captured) overlayDrag.current = null;
      }}
      onResponderTerminationRequest={() => !overlayDrag.current?.captured}>
      <DocumentSurface
        active={active}
        document={document}
        mode="components"
        onError={onError}
        onChange={(update) => {
          if (update.ui) onSnapshot(update.ui);
        }}
        style={drawableHeight > 0 ? { flex: 0, flexShrink: 0, height: drawableHeight } : undefined}
      />
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}>
        {fields.nodes.map((node) => {
          const [left, top, width, height] = node.rect;
          const style: ViewStyle = { position: 'absolute', left, top, width, height };
          if (['NInput', 'NTextarea', 'NSearchField', 'NInputOtp'].includes(node.kind)) {
            const [, editorTop, , editorHeight] = node.editor?.rect ?? node.rect;
            // An Android editor positioned outside the resized window can lose IME focus.
            // Keep it mounted inside the viewport while Rust brings its field back into view.
            const parked =
              left < -9999 || (fields.focusedId === node.id && viewportHeight > 0 && (editorTop >= viewportHeight || editorTop + editorHeight <= 0));
            return (
              <NativeTextField
                key={node.id}
                node={node}
                document={document}
                onSnapshot={onSnapshot}
                style={parked ? { ...style, left: 0, top: 0 } : style}
                blocked={parked || (hasPopup && !popupRoots.some((prefix) => node.id.startsWith(prefix)))}
                bind={fields.bind}
                onFocus={fields.focus}
                onBlur={fields.blur}
                onSubmit={fields.submit}
                last={!fields.hasController || fields.lastInput === node.id}
                beginDrag={scrollableOverlays?.includes(node.id) ? beginOverlayDrag : undefined}
              />
            );
          }
          if (!screenReader || (hasPopup && !popupRoots.some((prefix) => node.id.startsWith(prefix)))) return null;
          const multiOption = Boolean(node.selectOwner && node.multiple);
          const radio = node.kind === 'NRadio' || node.kind === 'NRadioGroup';
          const toggle = multiOption || ['NCheck', 'NSwitch', 'NToggleButton'].includes(node.kind);
          const adjustable = ['NSlider', 'NNumberField', 'NCarousel'].includes(node.kind);
          const list = node.kind === 'NList';
          const graphic = node.kind === 'NImage' || node.kind === 'NChart';
          const button =
            ['NButton', 'NPress', 'NLink', 'NMenuItem', 'NActionItem', 'NSelect', 'NDatePicker'].includes(node.kind) || node.id.includes(':option:');

          return (
            <View
              key={node.id}
              pointerEvents="none"
              accessible={!graphic || Boolean(node.label)}
              accessibilityRole={
                node.headingLevel
                  ? 'header'
                  : node.kind === 'NLink'
                    ? 'link'
                    : node.kind === 'NTabs'
                      ? 'tab'
                      : node.kind === 'NTabsList'
                        ? 'tablist'
                        : node.kind === 'NSelect' && !node.selectOwner
                          ? 'combobox'
                          : list
                            ? 'list'
                            : graphic
                              ? 'image'
                              : adjustable
                                ? 'adjustable'
                                : radio
                                  ? 'radio'
                                  : toggle
                                    ? node.kind === 'NSwitch'
                                      ? 'switch'
                                      : 'checkbox'
                                    : button
                                      ? 'button'
                                      : node.kind === 'NProgress' || node.kind === 'NLoading'
                                        ? 'progressbar'
                                        : 'text'
              }
              accessibilityLabel={node.label || undefined}
              accessibilityValue={
                node.kind === 'NSelect' && !node.selectOwner
                  ? { text: node.valueLabel ?? '' }
                  : adjustable || node.kind === 'NProgress'
                    ? { min: node.min, max: node.max, now: Number(node.value) }
                    : undefined
              }
              accessibilityActions={
                list
                  ? [{ name: 'scrollForward' }, { name: 'scrollBackward' }]
                  : adjustable
                    ? [{ name: 'increment' }, { name: 'decrement' }]
                    : undefined
              }
              onAccessibilityAction={(event) => {
                if (list) {
                  const value = node.value as { offset: number; viewportHeight: number };
                  document.request({
                    action: 'listScroll',
                    id: node.id,
                    offset: Math.max(0, value.offset + value.viewportHeight * (event.nativeEvent.actionName === 'scrollBackward' ? -1 : 1))
                  });
                }
                if (adjustable)
                  document.request({
                    action: event.nativeEvent.actionName,
                    id: node.id
                  });
              }}
              accessibilityState={{
                busy: node.kind === 'NLoading' ? node.value !== false : undefined,
                disabled: node.disabled,
                checked: multiOption || radio ? node.selected : toggle ? Boolean(node.value) : undefined,
                selected: radio ? undefined : node.selected,
                expanded: node.expanded
              }}
              onAccessibilityTap={list ? undefined : () => document.request({ action: 'activate', id: node.id })}
              style={style}
            />
          );
        })}
      </View>
      {Object.entries(snapshot.overlays ?? {}).map(([id, [left, top, width, height]]) => {
        if (!overlays?.[id]) return null;
        const [clipLeft, clipTop, clipWidth, clipHeight] = snapshot.overlayClips?.[id] ?? [left, top, width, height];

        return (
          <View
            key={id}
            pointerEvents={hasPopup ? 'none' : 'box-none'}
            onTouchStart={
              scrollableOverlays?.includes(id) ? (event) => beginOverlayDrag(event, clipLeft + clipWidth / 2, clipTop + clipHeight / 2) : undefined
            }
            style={{ position: 'absolute', left: clipLeft, top: clipTop, width: clipWidth, height: clipHeight, overflow: 'hidden' }}>
            <View pointerEvents="box-none" style={{ position: 'absolute', left: left - clipLeft, top: top - clipTop, width, height }}>
              {overlays[id]}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const numberPadTypes = new Set(['numeric', 'number-pad', 'decimal-pad', 'phone-pad', 'ascii-capable-number-pad']);
const numberPadModes = new Set(['numeric', 'decimal', 'tel']);

/** Keep the live native editor uncontrolled; apply only external value changes. */
const NativeTextField = memo(
  function NativeTextField({
    node,
    document,
    onSnapshot,
    style,
    blocked,
    bind,
    onFocus,
    onBlur,
    onSubmit,
    last,
    beginDrag
  }: {
    node: ComponentSemantic;
    document: ComponentDocument;
    onSnapshot: (snapshot: ComponentSnapshot) => void;
    style: ViewStyle;
    blocked: boolean;
    bind: ReturnType<typeof useKeyboardFields>['bind'];
    onFocus: ReturnType<typeof useKeyboardFields>['focus'];
    onBlur: (id: string) => void;
    onSubmit: () => boolean;
    last: boolean;
    beginDrag?: BeginOverlayDrag;
  }) {
    const input = useRef<ComponentRef<typeof TextInput>>(null);
    const initial = useRef(String(node.value ?? '')).current;
    const nativeValue = useRef(initial);
    const hasToolbar = useContext(KeyboardToolbarContext);
    const editor = node.editor;
    const [left, top, width, height] = editor?.rect ?? node.rect;
    const keyboardType =
      node.keyboardType ??
      (node.inputType === 'tel' ? 'phone-pad' : node.inputType === 'email' ? 'email-address' : node.inputType === 'number' ? 'numeric' : 'default');
    const inputMode = editor?.inputMode as TextInputProps['inputMode'];
    // React Native adds its own accessory to iOS number pads for a custom return key.
    const usesToolbar = Platform.OS === 'ios' && hasToolbar && (inputMode ? numberPadModes.has(inputMode) : numberPadTypes.has(keyboardType));
    const returnKeyType = (editor?.returnKeyType as TextInputProps['returnKeyType']) ?? (node.multiline ? 'default' : last ? 'done' : 'next');
    const advanceFocus = returnKeyType === 'next';
    const insertsNewline = node.multiline && returnKeyType === 'default';
    useEffect(() => (input.current ? bind(node.id, input.current) : undefined), [bind, node.id]);

    useEffect(() => {
      if (!node.platformEdit && nativeValue.current !== String(node.value ?? '')) {
        nativeValue.current = String(node.value ?? '');
        input.current?.setNativeProps({ text: nativeValue.current });
      }
    }, [node.platformEdit, node.value]);

    return (
      <View collapsable={false} pointerEvents={blocked ? 'none' : 'box-none'} style={{ ...style, overflow: 'hidden', opacity: blocked ? 0 : 1 }}>
        <TextInput
          ref={input}
          pointerEvents={blocked ? 'none' : 'auto'}
          accessible={!blocked}
          accessibilityElementsHidden={blocked}
          importantForAccessibility={blocked ? 'no-hide-descendants' : 'auto'}
          accessibilityLabel={node.label || 'Text input'}
          editable={!node.disabled && !node.readOnly}
          secureTextEntry={node.secret}
          multiline={node.multiline}
          maxLength={node.maxLength ?? undefined}
          keyboardType={keyboardType}
          defaultValue={initial}
          placeholder={editor?.placeholder}
          placeholderTextColor={editor?.placeholderColor}
          autoCapitalize={editor?.autoCapitalize as TextInputProps['autoCapitalize']}
          autoComplete={editor?.autoComplete as TextInputProps['autoComplete']}
          autoCorrect={editor?.autoCorrect}
          autoFocus={editor?.autoFocus && !blocked}
          inputMode={inputMode}
          style={{
            position: 'absolute',
            left: left - node.rect[0],
            top: top - node.rect[1],
            width,
            height,
            backgroundColor: 'transparent',
            borderWidth: 0,
            color: editor?.color ?? 'transparent',
            fontSize: editor?.fontSize ?? 16,
            fontWeight: editor?.fontWeight as TextStyle['fontWeight'],
            lineHeight: node.multiline ? editor?.lineHeight : undefined,
            textAlign: editor?.textAlign,
            textAlignVertical: node.multiline ? 'top' : 'center',
            paddingTop: editor?.padding[0] ?? 0,
            paddingRight: editor?.padding[1] ?? 0,
            paddingBottom: editor?.padding[2] ?? 0,
            paddingLeft: editor?.padding[3] ?? 0,
            includeFontPadding: false
          }}
          underlineColorAndroid="transparent"
          returnKeyType={usesToolbar ? 'default' : returnKeyType}
          submitBehavior={insertsNewline ? 'newline' : advanceFocus ? 'submit' : 'blurAndSubmit'}
          onTouchStart={
            !blocked && beginDrag
              ? (event) => beginDrag(event, left + event.nativeEvent.locationX, top + event.nativeEvent.locationY, true)
              : undefined
          }
          onSubmitEditing={
            advanceFocus
              ? () => {
                  if (!onSubmit()) input.current?.blur();
                }
              : undefined
          }
          onFocus={() => {
            if (!blocked && !node.disabled && !node.readOnly) onFocus(node);
          }}
          onBlur={() => {
            if (!node.disabled && !node.readOnly) onBlur(node.id);
          }}
          onChangeText={(value) => {
            nativeValue.current = value;
            if (!document.isDisposed) onSnapshot(document.edit(node.id, value, true));
          }}
        />
      </View>
    );
  },
  (previous, next) =>
    previous.blocked === next.blocked &&
    previous.bind === next.bind &&
    previous.onFocus === next.onFocus &&
    previous.onBlur === next.onBlur &&
    previous.onSubmit === next.onSubmit &&
    previous.last === next.last &&
    previous.beginDrag === next.beginDrag &&
    previous.document === next.document &&
    previous.onSnapshot === next.onSnapshot &&
    previous.style.left === next.style.left &&
    previous.style.top === next.style.top &&
    previous.node.rect.every((value, index) => value === next.node.rect[index]) &&
    JSON.stringify(previous.node.editor) === JSON.stringify(next.node.editor) &&
    (['id', 'label', 'disabled', 'readOnly', 'secret', 'multiline', 'maxLength', 'inputType', 'keyboardType', 'platformEdit'] as const).every(
      (key) => previous.node[key] === next.node[key]
    ) &&
    (next.node.platformEdit || previous.node.value === next.node.value)
);
