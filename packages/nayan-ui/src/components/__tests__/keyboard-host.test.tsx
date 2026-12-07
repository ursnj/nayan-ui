import { act, forwardRef, type ReactNode, useImperativeHandle, useRef } from 'react';
import { afterAll, expect, mock, test } from 'bun:test';
import { installDom } from '../../__tests__/dom';
import type { ComponentDocument } from '../ComponentDocument';
import { KeyboardStore } from '../keyboardStore';
import { KeyboardContext } from '../theme/contexts';
import type { ComponentSemantic, ComponentSnapshot } from '../types';

type InputProps = {
  autoFocus?: boolean;
  accessibilityLabel: string;
  defaultValue: string;
  onFocus(): void;
  onBlur(): void;
  submitBehavior: string;
  pointerEvents: string;
  style: { left: number; top: number; width: number; height: number };
};
const inputs = new Map<string, InputProps>();
type KeyboardTestEvent = { endCoordinates: { height: number; screenY: number; screenX: number; width: number } };
const events = new Map<string, (event: KeyboardTestEvent) => void>();
let platform = 'ios';
const dismiss = mock(() => {});
let hostHeight = 640;
let hostLayout: ((event: { nativeEvent: { layout: { height: number } } }) => void) | undefined;
const Box = forwardRef(({ children, onLayout }: { children?: ReactNode; onLayout?: typeof hostLayout }, ref) => {
  if (onLayout) hostLayout = onLayout;
  useImperativeHandle(ref, () => ({
    measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => callback(0, 96, 360, hostHeight)
  }));
  return <div>{children}</div>;
});
mock.module('react-native', () => ({
  View: Box,
  Pressable: Box,
  Text: Box,
  UIManager: {},
  requireNativeComponent: () => Box,
  Dimensions: { get: () => ({ height: 800 }) },
  Platform: {
    get OS() {
      return platform;
    }
  },
  Keyboard: {
    dismiss,
    metrics: () => undefined,
    addListener: (name: string, callback: (event: KeyboardTestEvent) => void) => {
      events.set(name, callback);
      return {
        remove: () => {
          events.delete(name);
        }
      };
    }
  },
  AppState: { addEventListener: () => ({ remove() {} }) },
  TextInput: forwardRef((props: InputProps, ref) => {
    inputs.set(props.accessibilityLabel, props);
    const input = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => ({ focus: () => input.current?.focus(), setNativeProps: () => {} }));
    return (
      <input
        ref={input}
        autoFocus={props.autoFocus}
        aria-label={props.accessibilityLabel}
        defaultValue={props.defaultValue}
        onFocus={props.onFocus}
        onBlur={props.onBlur}
      />
    );
  }),
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => false,
    isScreenReaderEnabled: async () => false,
    addEventListener: () => ({ remove() {} })
  },
  BackHandler: { addEventListener: () => ({ remove() {} }) },
  Linking: { openURL: () => {} },
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ fontScale: 1 })
}));
mock.module('../../native/surface/DocumentSurface', () => ({ DocumentSurface: () => null }));
const dom = installDom();
const { createRoot } = await import('react-dom/client');
const { KeyboardViewport } = await import('../KeyboardHost');
const { ComponentHost } = await import('../ComponentHost');
afterAll(() => dom.cleanup());

const field = (id: string): ComponentSemantic => ({
  id,
  kind: 'NInput',
  label: id,
  value: '',
  disabled: false,
  readOnly: false,
  secret: false,
  multiline: false,
  rect: [0, 0, 200, 48],
  inputType: 'text',
  maxLength: null,
  platformEdit: false,
  min: 0,
  max: 100,
  step: 1
});
const editor: NonNullable<ComponentSemantic['editor']> = {
  color: '#000000',
  placeholderColor: '#777777',
  placeholder: '',
  fontSize: 16,
  fontWeight: '400',
  lineHeight: 24,
  padding: [10, 12, 10, 12],
  textAlign: 'left'
};

test('older builds measure keyboard overlap and account for Android window resize', async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const controller = new KeyboardStore(dismiss);
  const render = (offset?: number) =>
    act(() => root.render(<KeyboardViewport controller={controller} offset={offset} content={({ inset, height }) => `${inset}/${height}`} />));
  const layout = () => hostLayout?.({ nativeEvent: { layout: { height: hostHeight } } });
  const frame = (event: string, screenY: number, height: number) =>
    events.get(event)!({ endCoordinates: { screenY, height, screenX: 0, width: 360 } });
  try {
    await render(64);
    await act(() => frame('keyboardWillChangeFrame', 480, 320));
    expect(controller.getSnapshot()).toMatchObject({ visible: true, height: 320 });
    expect(container.textContent).toBe('224/640');
    await render();
    await act(() => frame('keyboardWillChangeFrame', 480, 320));
    expect(container.textContent).toBe('256/640');
    await act(() => frame('keyboardWillHide', 800, 0));
    expect(controller.getSnapshot()).toMatchObject({ visible: false, height: 0 });
    await act(() => frame('keyboardWillChangeFrame', 200, 320));
    expect(controller.getSnapshot()).toMatchObject({ visible: false, height: 0 });
    platform = 'android';
    await render();
    await render(0);
    await act(() => frame('keyboardDidShow', 500, 300));
    expect(container.textContent).toBe('140/640');
    hostHeight = 404;
    await act(layout);
    expect(container.textContent).toBe('0/404');
  } finally {
    await act(() => root.unmount());
    platform = 'ios';
    hostHeight = 640;
  }
  expect(events.size).toBe(0);
});

test('autofocus is retained when it arrives before the keyboard group registers', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const controller = new KeyboardStore(dismiss);
  const handle = { request: () => {}, dispatch: () => {} } as unknown as ComponentDocument;
  const first = { ...field('first'), editor: { ...editor, autoFocus: true } };
  try {
    await act(async () =>
      root.render(
        <KeyboardContext.Provider value={controller}>
          <ComponentHost document={handle} snapshot={{ revision: 1, nodes: [first, field('second')], events: [] }} onSnapshot={() => {}} />
        </KeyboardContext.Provider>
      )
    );
    expect(controller.getSnapshot().focusedInput).toBe('first');
    await act(async () => {
      controller.focusNext();
    });
    expect(document.activeElement?.getAttribute('aria-label')).toBe('second');
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});

test('Next reveals an offscreen field before focusing it, and scrolling preserves the OS editor', async () => {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const controller = new KeyboardStore(dismiss);
  const request = mock((_command: Record<string, unknown>) => ({}));
  const handle = { request, dispatch: request, edit: () => ({}) } as unknown as ComponentDocument;
  const render = async (nodes: ComponentSemantic[]) => {
    const snapshot: ComponentSnapshot = { revision: 1, nodes, inputFields: ['name', 'about'], events: [] };
    await act(async () =>
      root.render(
        <KeyboardContext.Provider value={controller}>
          <ComponentHost document={handle} snapshot={snapshot} onSnapshot={() => {}} />
        </KeyboardContext.Provider>
      )
    );
  };
  try {
    await render([{ ...field('name'), rect: [10, 20, 200, 48], editor: { ...editor, rect: [14, 24, 192, 40] } }]);
    await act(async () => (container.querySelector('input') as HTMLInputElement).focus());
    expect(controller.getSnapshot().focusedInput).toBe('name');
    await render([]);
    expect(container.querySelectorAll('input').length).toBe(1);
    expect(inputs.get('name')?.pointerEvents).toBe('none');
    expect(inputs.get('name')?.style).toMatchObject({ left: 4, top: 4, width: 192, height: 40 });
    expect(document.activeElement).toBe(container.querySelector('input'));
    await act(async () => {
      expect(controller.focusNext()).toBe(true);
    });
    expect(request).toHaveBeenCalledWith({ action: 'focusInput', id: 'about' });
    await render([field('about')]);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('about');
    expect(controller.getSnapshot().focusedInput).toBe('about');
    expect(inputs.get('about')?.submitBehavior).toBe('blurAndSubmit');
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});
