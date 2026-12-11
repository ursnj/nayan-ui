import { type PropsWithChildren, useContext } from 'react';
import type { ViewProps, ViewStyle } from 'react-native';
import { NKeyboard } from './NKeyboard';
import { NSafeAreaProvider } from './NSafeArea';
import { KeyboardContext } from './theme/contexts';

export function PageHost({
  children,
  keyboard,
  style,
  onLayout
}: PropsWithChildren<{
  keyboard: boolean | 'toolbar';
  fillViewport?: boolean;
  style?: ViewStyle;
  onLayout?: ViewProps['onLayout'];
}>) {
  const scope = useContext(KeyboardContext);
  const content = (
    <NSafeAreaProvider style={[{ flex: 1, minHeight: 0 }, style]} onLayout={onLayout}>
      {children}
    </NSafeAreaProvider>
  );
  return keyboard && !scope ? <NKeyboard toolbar={keyboard === 'toolbar'}>{content}</NKeyboard> : content;
}
