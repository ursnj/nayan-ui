'use client';

import { createContext, Fragment, type PropsWithChildren, useCallback, useContext, useMemo, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { ComponentsRoot, type ComponentsRootProps } from './ComponentsRoot';
import { NPattern, type NPatternRecipe } from './NPattern';
import { NView } from './NView';
import { PageHost } from './PageHost';
import { SafeAreaInsetsContext } from './safeAreaContext';
import { PageContentInsetsContext, PageContext } from './theme/contexts';
import { ComponentRenderContext } from './ThemeContext';
import type { ComponentProps } from './types';

export interface NPageProps extends PropsWithChildren<Pick<ComponentProps, 'className' | 'style'>> {
  fillViewport?: boolean;
  viewportStyle?: ComponentsRootProps['style'];
  surface?: Omit<ComponentsRootProps, 'children' | 'style' | 'stylesheet'>;
  /** Pause the surface while its screen is inactive. */
  active?: boolean;
  /** Enable native keyboard avoidance, with an optional Previous, Next and Done toolbar. */
  keyboard?: boolean | 'toolbar';
  /** Protect the end of the page's scroll content. Defaults to true on native. */
  safeArea?: boolean;
  onError?: (error: Error) => void;
  /** Override the inherited clear color and optional viewport-sized pattern. */
  background?: NPageBackground;
  onContentSizeChange?: (width: number, height: number) => void;
  /** Hide the page's root indicator without disabling scrolling. */
  showsVerticalScrollIndicator?: boolean;
}

export type NPageBackground = string | { color?: string; pattern?: NPatternRecipe; opacity?: number };

const PageBackgroundContext = createContext<NPageBackground | undefined>(undefined);
/** Set the default background for page surfaces in this part of the app. */
export const NPageBackgroundProvider = PageBackgroundContext.Provider;

function PageContent({ children, className, style, safeArea, showsVerticalScrollIndicator }: NPageProps) {
  const insets = useContext(SafeAreaInsetsContext);
  const area = useMemo(() => (safeArea && insets ? { insets, edges: { bottom: 'maximum' as const } } : null), [safeArea, insets]);
  return (
    <PageContentInsetsContext.Provider value={area}>
      <NView className={className} style={style} {...{ pageSafeArea: area, showsVerticalScrollIndicator }}>
        {children}
      </NView>
    </PageContentInsetsContext.Provider>
  );
}

/** A screen surface with a platform keyboard and presentation host. All content is rendered by Rust. */
export function NPage(props: NPageProps) {
  if (useContext(ComponentRenderContext)) return <PageContent {...props} safeArea={props.safeArea ?? true} />;
  return <PageSurface {...props} />;
}

function PageSurface({
  children,
  className = '',
  style,
  fillViewport,
  viewportStyle,
  surface,
  active = true,
  keyboard = false,
  safeArea = true,
  background: ownBackground,
  showsVerticalScrollIndicator,
  onContentSizeChange,
  onError
}: NPageProps) {
  const defaultBackground = useContext(PageBackgroundContext);
  const background = ownBackground ?? defaultBackground;
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const onLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    const { width, height } = nativeEvent.layout;
    setViewport((previous) => (previous.width === width && previous.height === height ? previous : { width, height }));
  }, []);
  const backdrop = typeof background === 'object' ? background : undefined;
  const color = typeof background === 'string' ? background : (backdrop?.color ?? 'transparent');
  const [portals, setPortals] = useState<ReadonlyMap<string, React.ReactNode>>(() => new Map());

  const portal = useCallback(
    (id: string, element: React.ReactNode) =>
      setPortals((previous) => {
        if (previous.get(id) === element || (!element && !previous.has(id))) return previous;
        const next = new Map(previous);
        if (element) next.set(id, element);
        else next.delete(id);
        return next;
      }),
    []
  );

  const scope = useMemo(() => ({ portal }), [portal]);

  const content = (
    <PageContext.Provider value={scope}>
      <PageContent className={className} style={style} safeArea={safeArea} showsVerticalScrollIndicator={showsVerticalScrollIndicator}>
        {backdrop?.pattern && viewport.width > 0 && viewport.height > 0 && (
          <NPattern
            className="pointer-events-none absolute left-0 top-0"
            width={viewport.width}
            height={viewport.height}
            recipe={backdrop.pattern}
            style={{ opacity: backdrop.opacity }}
          />
        )}
        {children}
      </PageContent>
    </PageContext.Provider>
  );

  return (
    <PageHost keyboard={keyboard} fillViewport={fillViewport} style={viewportStyle} onLayout={backdrop ? onLayout : undefined}>
      <ComponentsRoot
        active={active}
        onError={onError}
        onContentSizeChange={onContentSizeChange}
        background={color}
        style={{ flex: 1, minHeight: 0 }}
        {...surface}
      >
        {content}
      </ComponentsRoot>
      {[...portals].map(([id, element]) => (
        <Fragment key={id}>{element}</Fragment>
      ))}
    </PageHost>
  );
}
