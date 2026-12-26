import { createContext, createElement, type ReactNode, startTransition } from 'react';
import Reconciler, { type HostConfig } from 'react-reconciler';
import { ConcurrentRoot, DefaultEventPriority, NoEventPriority } from 'react-reconciler/constants';
import { type ComponentRuntime, ComponentRuntimeContext, type ScheduleListWindow } from './runtime';
import { ComponentRenderContext } from './ThemeContext';
import type { ComponentNode } from './types';

interface Instance {
  id: string;
  kind: string;
  props: Record<string, unknown>;
  children: Instance[];
  hidden?: boolean;
  serialized?: {
    id: string;
    props: Record<string, unknown>;
    handlers: Record<string, unknown>;
  };
}

interface Container {
  commits: number;
  children: Instance[];
  nextId: number;
  commit: (nodes: ComponentNode[]) => void;
}

type Config = HostConfig<
  string,
  Record<string, unknown>,
  Container,
  Instance,
  Instance,
  never,
  never,
  never,
  Instance,
  Instance,
  object,
  never,
  ReturnType<typeof setTimeout>,
  -1,
  null,
  null,
  null,
  never,
  never,
  never
>;

const emptyContext = {};
const noop = () => {};
let priority = NoEventPriority;

function remove(parent: { children: Instance[] }, child: Instance) {
  const index = parent.children.indexOf(child);
  if (index >= 0) parent.children.splice(index, 1);
}

function append(parent: { children: Instance[] }, child: Instance) {
  remove(parent, child);
  parent.children.push(child);
}

function insert(parent: { children: Instance[] }, child: Instance, before: Instance) {
  remove(parent, child);
  parent.children.splice(parent.children.indexOf(before), 0, child);
}

function serialize(children: Instance[], handlers: Map<string, Record<string, unknown>>): ComponentNode[] {
  const nodes: ComponentNode[] = [];
  for (const child of children) {
    if (child.hidden || child.kind === 'script' || child.kind === 'style') continue;
    if (!child.serialized) {
      const props = Object.fromEntries(
        Object.entries(child.props).filter(([key, value]) => key !== 'children' && key !== 'ref' && typeof value !== 'function')
      );
      if (typeof child.props.onVisibleChange === 'function') props.observedVisible = true;
      child.serialized = {
        id: typeof child.props.id === 'string' ? child.props.id : child.id,
        props,
        handlers: { ...child.props, __uiKind: child.kind }
      };
    }
    // Keyed rows retain their host instance as the window moves. Reuse its already
    // filtered props, while walking the live children to reflect inserts and removals.
    const { id, props, handlers: callbacks } = child.serialized;
    handlers.set(id, callbacks);
    nodes.push({ id, kind: child.kind, props, children: serialize(child.children, handlers) });
  }
  return nodes;
}

const config: Config = {
  rendererVersion: '1.0.0',
  rendererPackageName: 'nayan-ui/components',
  extraDevToolsConfig: null,
  supportsMutation: true,
  supportsPersistence: false,
  supportsHydration: false,
  isPrimaryRenderer: false,
  createInstance: (kind, props, root) => ({ id: `ui-${root.nextId++}`, kind, props, children: [] }),
  createTextInstance: (text, root) => ({ id: `ui-${root.nextId++}`, kind: 'NText', props: { text }, children: [] }),
  appendInitialChild: append,
  appendChild: append,
  appendChildToContainer: append,
  insertBefore: insert,
  insertInContainerBefore: insert,
  removeChild: remove,
  removeChildFromContainer: remove,
  finalizeInitialChildren: () => false,
  shouldSetTextContent: () => false,
  getRootHostContext: () => emptyContext,
  getChildHostContext: () => emptyContext,
  getPublicInstance: (instance) => instance,
  prepareForCommit: () => null,
  resetAfterCommit: (root) => root.commit([]),
  preparePortalMount: noop,
  scheduleTimeout: setTimeout,
  cancelTimeout: clearTimeout,
  noTimeout: -1,
  supportsMicrotasks: true,
  scheduleMicrotask: queueMicrotask,
  getInstanceFromNode: () => null,
  beforeActiveInstanceBlur: noop,
  afterActiveInstanceBlur: noop,
  prepareScopeUpdate: noop,
  getInstanceFromScope: () => null,
  detachDeletedInstance: noop,
  commitUpdate: (instance, _kind, _old, props) => {
    instance.props = props;
    instance.serialized = undefined;
  },
  commitTextUpdate: (instance, _old, text) => {
    instance.props = { text };
    instance.serialized = undefined;
  },
  resetTextContent: (instance) => {
    instance.children = [];
  },
  hideInstance: (instance) => {
    instance.hidden = true;
  },
  hideTextInstance: (instance) => {
    instance.hidden = true;
  },
  unhideInstance: (instance) => {
    instance.hidden = false;
  },
  unhideTextInstance: (instance) => {
    instance.hidden = false;
  },
  clearContainer: (root) => {
    root.children = [];
  },
  NotPendingTransition: null,
  HostTransitionContext: /* @__PURE__ */ createContext(null) as unknown as Config['HostTransitionContext'],
  setCurrentUpdatePriority: (p) => {
    priority = p;
  },
  getCurrentUpdatePriority: () => priority,
  resolveUpdatePriority: () => priority || DefaultEventPriority,
  resetFormInstance: noop,
  requestPostPaintCallback: (callback) => {
    setTimeout(() => callback(performance.now()), 0);
  },
  shouldAttemptEagerTransition: () => false,
  trackSchedulerEvent: noop,
  resolveEventType: () => null,
  resolveEventTimeStamp: () => performance.now(),
  maySuspendCommit: () => false,
  maySuspendCommitOnUpdate: () => false,
  maySuspendCommitInSyncRender: () => false,
  preloadInstance: () => true,
  startSuspendingCommit: () => null,
  suspendInstance: noop,
  suspendOnActiveViewTransition: noop,
  waitForCommitToBeReady: () => null,
  getSuspendedCommitReason: () => null,
  bindToConsole: (_method, _args, _badge) => noop
};

const renderer = /* @__PURE__ */ Reconciler(config);

/** A separate React renderer permits hooks and keyed reconciliation without platform UI widgets. */
export function createComponentRenderer(commit: (nodes: ComponentNode[]) => void, onError: (error: unknown) => void, runtime?: ComponentRuntime) {
  const handlers = new Map<string, Record<string, unknown>>();
  const container: Container = {
    commits: 0,
    children: [],
    nextId: 1,
    commit: () => {
      container.commits++;
      handlers.clear();
      commit(serialize(container.children, handlers));
    }
  };
  const root = renderer.createContainer(container, ConcurrentRoot, null, false, null, 'nayan-ui', onError, onError, onError, noop, null);
  return {
    handlers,
    batchListWindows(collect: (schedule: ScheduleListWindow) => void) {
      let visible: (() => void)[] | undefined;
      let buffers: (() => void)[] | undefined;
      collect((showViewport, fillBuffer) => {
        (visible ??= []).push(showViewport);
        if (fillBuffer) (buffers ??= []).push(fillBuffer);
      });
      // Every commit serializes the surface tree. Commit all missing viewports together
      // before scheduling their overscan so the transition cannot replace the urgent rows.
      if (visible) renderer.flushSyncFromReconciler(() => visible?.forEach((update) => update()));
      if (buffers) startTransition(() => buffers?.forEach((update) => update()));
    },
    render(children: ReactNode) {
      const previous = container.commits;
      const content = createElement(ComponentRenderContext.Provider, { value: true }, children);
      renderer.updateContainer(runtime ? createElement(ComponentRuntimeContext.Provider, { value: runtime }, content) : content, root, null, () => {
        if (container.commits === previous) container.commit([]);
      });
    },
    dispose() {
      renderer.updateContainer(null, root, null, noop);
    }
  };
}
