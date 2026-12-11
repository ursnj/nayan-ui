import type { CSSProperties, PropsWithChildren } from 'react';
import type { ViewProps } from 'react-native';
import { ViewHost } from './PlatformHost';

export function PageHost({
  children,
  fillViewport,
  style,
  onLayout
}: PropsWithChildren<{ keyboard: boolean | 'toolbar'; fillViewport?: boolean; style?: CSSProperties; onLayout?: ViewProps['onLayout'] }>) {
  const height = style?.height ?? (fillViewport ? '100dvh' : undefined);
  return (
    <ViewHost
      onLayout={onLayout}
      style={{ display: 'flex', flexDirection: 'column', flex: height === undefined ? 1 : 'none', minHeight: 0, height, ...style }}
    >
      {children}
    </ViewHost>
  );
}
