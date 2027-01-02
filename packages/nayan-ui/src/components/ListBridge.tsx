import {
  type ComponentType,
  createElement,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { component } from './component';
import type { NListProps } from './NList';
import { NView } from './NView';
import { type ComponentListPlan, type ComponentListScroll, ComponentRuntimeContext, type ScheduleListWindow } from './runtime';
import { PageContentInsetsContext } from './theme/contexts';
import type { ComponentProps, ComponentStyle } from './types';

const Host = /* @__PURE__ */ component<
  Omit<ComponentProps, 'onChange'> & {
    onChange: (range: ComponentListPlan) => void;
    onListLayout: (range: ComponentListPlan, schedule?: ScheduleListWindow) => void;
  }
>('NList');
const Item = /* @__PURE__ */ component<ComponentProps & { index: number }>('NListItem');
const Header = /* @__PURE__ */ component<ComponentProps>('NListHeader');
const StickyHeader = /* @__PURE__ */ component<ComponentProps>('NListStickyHeader');
const Footer = /* @__PURE__ */ component<ComponentProps>('NListFooter');
const Empty = /* @__PURE__ */ component<ComponentProps>('NListEmpty');

function ListRow<T>({
  item,
  index,
  renderItem,
  itemSize,
  separator,
  separatorSize,
  variableSize
}: {
  item: T;
  index: number;
  renderItem: NListProps<T>['renderItem'];
  itemSize: number;
  separator: ReactNode;
  separatorSize: number;
  extraData: unknown;
  variableSize: boolean;
}) {
  return (
    <Item index={index}>
      <NView className="w-full gap-0 border-0 bg-transparent p-0" height={variableSize ? undefined : itemSize - separatorSize}>
        {renderItem({ item, index })}
      </NView>
      {separatorSize > 0 && (
        <NView className="w-full gap-0 border-0 bg-transparent p-0" height={separatorSize}>
          {separator}
        </NView>
      )}
    </Item>
  );
}

const Row = /* @__PURE__ */ memo(ListRow) as typeof ListRow;

function containsViewport(mounted: ComponentListPlan, requested: ComponentListPlan): boolean {
  if (requested.visibleRanges) {
    return requested.visibleRanges.every(({ start, end, step }) => {
      const last = start + Math.floor((end - start - 1) / step) * step;
      return mounted.ranges?.some((range) => range.step === step && start >= range.start && last < range.end && (start - range.start) % step === 0);
    });
  }
  return requested.first < 0 || (requested.first >= mounted.start && requested.last < mounted.end);
}

type RowIdentity = { key: string; type: string | number };
type RecycledRow = RowIdentity & { slot: number };
type RowPool = { rows: RecycledRow[]; nextSlot: number };

function recycleRows(identities: readonly RowIdentity[], pool: RowPool): RowPool {
  const incoming = new Map(identities.map(({ key, type }) => [key, type]));
  const retained = new Map<string, RecycledRow>();
  const available = new Map<RowIdentity['type'], number[]>();
  for (const row of pool.rows) {
    if (incoming.get(row.key) === row.type) {
      retained.set(row.key, row);
      continue;
    }
    const slots = available.get(row.type);
    if (slots) slots.push(row.slot);
    else available.set(row.type, [row.slot]);
  }
  let { nextSlot } = pool;
  return {
    rows: identities.map((row) => retained.get(row.key) ?? { ...row, slot: available.get(row.type)?.pop() ?? nextSlot++ }),
    nextSlot
  };
}

function accessory(value: ComponentType | ReactElement | null | undefined): ReactNode {
  return value == null ? null : isValidElement(value) ? value : createElement(value);
}

function flatStyle(value: ComponentProps['style']): ComponentStyle {
  return Array.isArray(value) ? Object.assign({}, ...value.map(flatStyle)) : value && typeof value === 'object' ? (value as ComponentStyle) : {};
}

/** Private React materialization only. Never calculates scroll geometry or widget transitions. */
export function ListBridge<T>({
  data = [],
  numColumns = 1,
  masonry = false,
  contentContainerClassName,
  contentContainerStyle,
  refreshControl,
  renderItem,
  keyExtractor = (_item, index) => String(index),
  recycleItems = false,
  getItemType,
  adaptiveRender = false,
  synchronous = true,
  itemSize: fixedItemSize,
  estimatedItemSize = 96,
  variableSize: measured = false,
  fillViewport = fixedItemSize == null,
  contentKey,
  refreshing,
  onRefresh,
  overscan = 6,
  initialNumToRender = 12,
  initialScrollIndex = 0,
  extraData,
  ListHeaderComponent,
  headerSize = 0,
  StickyHeaderComponent,
  stickyHeaderSize = 0,
  ListFooterComponent,
  ListEmptyComponent,
  ItemSeparatorComponent,
  separatorSize = 1,
  onEndReached,
  onEndReachedThreshold = 0.5,
  onVisibleRangeChange,
  onStickyHeaderChange,
  ref,
  ...container
}: NListProps<T>) {
  const runtime = useContext(ComponentRuntimeContext);
  const contentSafeArea = useContext(PageContentInsetsContext);
  const generatedId = useId();
  const id = container.id ?? generatedId;
  if (!runtime) throw new Error('NList must be rendered inside an NTheme screen');
  const refresh = refreshControl?.props;
  onRefresh = onRefresh ?? refresh?.onRefresh;
  refreshing = refreshing ?? refresh?.refreshing;
  const itemSize = fixedItemSize ?? estimatedItemSize;
  const variableSize = masonry || measured || fixedItemSize == null || numColumns > 1;
  const canRefresh = onRefresh != null;
  const itemCount = data.length;
  // Keep short lists mounted within the existing startup budget. Rust still culls offscreen rows.
  const keepAllRows = itemCount <= Math.min(24, initialNumToRender + overscan);
  const hasSeparator = ItemSeparatorComponent != null;
  const hasHeader = ListHeaderComponent != null;
  const hasSticky = StickyHeaderComponent != null;
  const height = container.height;
  const styleHeight = flatStyle(container.style).height;

  const geometry = useMemo(
    () => ({
      itemCount,
      itemSize,
      numColumns,
      masonry,
      variableSize,
      adaptiveRender,
      synchronous,
      fillViewport,
      contentKey,
      canRefresh,
      refreshing,
      overscan,
      initialNumToRender,
      initialScrollIndex,
      onEndReachedThreshold,
      hasSeparator,
      separatorSize,
      height,
      contentContainerClassName,
      contentSafeArea,
      contentContainerStyle: flatStyle(contentContainerStyle),
      style: { height: styleHeight },
      headerSize: hasHeader ? headerSize : 0,
      stickyHeaderSize: hasSticky ? stickyHeaderSize : 0
    }),
    [
      itemCount,
      itemSize,
      numColumns,
      masonry,
      variableSize,
      adaptiveRender,
      synchronous,
      fillViewport,
      contentKey,
      canRefresh,
      refreshing,
      overscan,
      initialNumToRender,
      initialScrollIndex,
      onEndReachedThreshold,
      hasSeparator,
      separatorSize,
      height,
      styleHeight,
      contentContainerClassName,
      contentContainerStyle,
      contentSafeArea,
      headerSize,
      stickyHeaderSize,
      hasHeader,
      hasSticky
    ]
  );

  const props = { ...container, ...geometry, id, style: container.style, refreshTintColor: refresh?.tintColor };
  const baseline = useMemo(() => {
    const plan = runtime.planList(id, geometry);
    if (masonry && !plan.ranges) throw new Error('NList masonry requires an engine build with masonry support.');
    return plan;
  }, [runtime, id, geometry, masonry]);
  const [snapshot, setSnapshot] = useState({ baseline, value: baseline });
  const window = snapshot.baseline === baseline ? snapshot.value : baseline;
  const committedWindow = useRef(window);
  useLayoutEffect(() => {
    committedWindow.current = window;
  }, [window]);
  const footer = useMemo(() => accessory(ListFooterComponent), [ListFooterComponent]);
  const empty = useMemo(() => accessory(ListEmptyComponent), [ListEmptyComponent]);
  const header = useMemo(() => accessory(ListHeaderComponent), [ListHeaderComponent]);
  const sticky = useMemo(() => accessory(StickyHeaderComponent), [StickyHeaderComponent]);
  const separatorElement = useMemo(() => accessory(ItemSeparatorComponent), [ItemSeparatorComponent]);

  useImperativeHandle(ref, () => {
    const send = (command: ComponentListScroll) => {
      runtime.scrollList(id, command);
      if (!keepAllRows) setSnapshot({ baseline, value: runtime.planList(id, geometry) });
    };
    return {
      scrollToOffset: ({ offset }) => send({ kind: 'offset', offset }),
      scrollToEnd: () => send({ kind: 'end' }),
      scrollToIndex: ({ index, viewPosition }) => send({ kind: 'index', index, viewPosition })
    };
  });

  const updateWindow = (next: ComponentListPlan) => {
    setSnapshot((previous) => {
      const mounted = previous.baseline === baseline ? previous.value : baseline;
      const ranges = next.ranges;
      const mountedRanges = mounted.ranges;
      const sameWindow = ranges
        ? mountedRanges?.length === ranges.length &&
          ranges.every((range, index) => {
            const prior = mountedRanges[index];
            return prior?.start === range.start && prior.end === range.end && prior.step === range.step;
          })
        : mounted.start === next.start && mounted.end === next.end;
      return sameWindow ? previous : { baseline, value: next };
    });
  };
  const onListLayout = (next: ComponentListPlan, schedule?: ScheduleListWindow) => {
    if (keepAllRows || next.configuration !== baseline.configuration) return;
    const mounted = committedWindow.current;
    if (synchronous && schedule && mounted.configuration === next.configuration && !containsViewport(mounted, next)) {
      // Fixed heights can paint with only the visible rows. Measured layouts need a buffer
      // immediately because newly measured rows can be shorter than estimated.
      const jump = !variableSize && (next.first >= mounted.end || next.last < mounted.start);
      if (jump)
        schedule(
          () => updateWindow({ ...next, start: next.first, end: next.last + 1 }),
          () => updateWindow(next)
        );
      else schedule(() => updateWindow(next));
      return;
    }
    updateWindow(next);
  };
  const onRange = (next: ComponentListPlan) => {
    if (next.configuration !== baseline.configuration) return;
    const viewport = next.presented ?? next;
    if (next.headerPinnedChanged) onStickyHeaderChange?.(viewport.headerPinned ?? false);
    if (next.refreshRequested) onRefresh?.();
    if (next.visibleChanged) onVisibleRangeChange?.({ first: viewport.first, last: viewport.last });
    if (next.endReached) onEndReached?.({ distanceFromEnd: viewport.distanceFromEnd });
  };
  const rows: ReactNode[] = [];
  const start = keepAllRows ? 0 : window.start;
  const end = keepAllRows ? itemCount : window.end;
  const ranges = keepAllRows ? undefined : window.ranges;
  const indices: number[] | undefined = ranges ? [] : undefined;
  if (indices && ranges) {
    for (const range of ranges) {
      for (let index = range.start; index < range.end; index += range.step) indices.push(index);
    }
    indices.sort((a, b) => a - b);
  }
  const count = indices?.length ?? end - start;
  const rowPool = useRef<RowPool>({ rows: [], nextSlot: 0 });
  const recycled = recycleItems
    ? recycleRows(
        Array.from({ length: count }, (_, row) => {
          const index = indices?.[row] ?? start + row;
          const item = data[index]!;
          return { key: keyExtractor(item, index), type: getItemType?.(item, index) ?? '' };
        }),
        rowPool.current
      )
    : undefined;
  useLayoutEffect(() => {
    rowPool.current = recycled ?? { rows: [], nextSlot: 0 };
  }, [recycled]);
  for (let row = 0; row < count; row++) {
    const index = indices?.[row] ?? start + row;
    const item = data[index]!;
    const separator = index < data.length - 1 ? separatorElement : null;
    rows.push(
      createElement(Row<T>, {
        key: recycled ? recycled.rows[row]!.slot : keyExtractor(item, index),
        item,
        index,
        renderItem,
        itemSize,
        separator,
        separatorSize: separator != null ? separatorSize : 0,
        extraData,
        variableSize
      })
    );
  }

  return (
    <PageContentInsetsContext.Provider value={null}>
      <Host {...props} accessibilityLabel={container.accessibilityLabel ?? 'List'} onChange={onRange} onListLayout={onListLayout}>
        {header != null && <Header>{header}</Header>}
        {data.length ? rows : <Empty>{empty}</Empty>}
        {footer != null && <Footer>{footer}</Footer>}
        {sticky != null && <StickyHeader>{sticky}</StickyHeader>}
      </Host>
    </PageContentInsetsContext.Provider>
  );
}
