import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ComponentDocument } from './ComponentDocument';
import { KeyboardContext } from './theme/contexts';
import type { ComponentSemantic, ComponentSnapshot } from './types';
interface Editor {
  focus(): void;
  blur(): void;
}

/** Platform editor refs only; Rust owns field eligibility, order and scrolling. */
export function useKeyboardFields(document: ComponentDocument, snapshot: ComponentSnapshot) {
  const controller = useContext(KeyboardContext);
  const group = useRef(Symbol('keyboard-fields')).current;
  const editors = useRef(new Map<string, Editor>());
  const pending = useRef<string | null>(null);
  const [focused, setFocused] = useState<ComponentSemantic | null>(null);
  const focusedEditor = useRef<string | null>(null);
  const ids =
    snapshot.inputFields ??
    snapshot.nodes
      .filter((node) => ['NInput', 'NTextarea', 'NSearchField', 'NInputOtp'].includes(node.kind) && !node.disabled && !node.readOnly)
      .map((node) => node.id);
  const signature = JSON.stringify(ids);
  useEffect(
    () =>
      controller?.register(
        group,
        (id) => {
          if (document.isDisposed) return;
          pending.current = id;
          document.dispatch({ action: 'focusInput', id });
          const editor = editors.current.get(id);
          if (editor) {
            pending.current = null;
            editor.focus();
          }
        },
        (requestedId) => {
          const editorId = focusedEditor.current;
          pending.current = null;
          focusedEditor.current = null;
          setFocused(null);
          // A requested field can differ from the editor that still holds platform focus.
          if (requestedId && requestedId !== editorId) editors.current.get(requestedId)?.blur();
          if (editorId) editors.current.get(editorId)?.blur();
        }
      ),
    [controller, group, document]
  );
  useEffect(() => {
    controller?.update(group, JSON.parse(signature) as string[]);
    if (focusedEditor.current) controller?.didFocus(group, focusedEditor.current);
  }, [controller, group, signature]);
  const bind = useCallback(
    (id: string, editor: Editor) => {
      editors.current.set(id, editor);
      if (pending.current === id) {
        pending.current = null;
        if (controller?.isFocused(group, id)) editor.focus();
      }
      return () => {
        if (editors.current.get(id) === editor) editors.current.delete(id);
      };
    },
    [controller, group]
  );
  const focus = useCallback(
    (field: ComponentSemantic, reveal = true) => {
      const { id } = field;
      focusedEditor.current = id;
      setFocused(field);
      controller?.didFocus(group, id);
      if (!document.isDisposed) document.dispatch({ action: reveal ? 'focusInput' : 'focus', id });
    },
    [controller, document, group]
  );
  const blur = useCallback(
    (id: string) => {
      if (focusedEditor.current === id) focusedEditor.current = null;
      setFocused((previous) => (previous?.id === id ? null : previous));
      controller?.didBlur(group, id);
    },
    [controller, group]
  );
  const submit = useCallback(() => {
    if (!controller) return false;
    if (!controller.focusNext()) controller.dismiss();
    return true;
  }, [controller]);
  const reveal = useCallback(() => {
    const id = controller?.getSnapshot().focusedInput;
    if (id && editors.current.has(id) && !document.isDisposed) document.dispatch({ action: 'focusInput', id });
  }, [controller, document]);
  // The viewport can resize in the same update that focuses the editor. Use the field
  // from the focus event until a visible snapshot supplies its new bounds.
  const retained = useRef<ComponentSemantic | null>(null);
  const active = focused?.id;
  if (retained.current?.id !== active) retained.current = focused;
  const visible = snapshot.nodes.find((node) => node.id === active);
  if (visible) retained.current = visible;
  if (!active || !ids.includes(active)) retained.current = null;
  let nodes = snapshot.nodes;
  if (retained.current && !visible) {
    const field = retained.current;
    const [left, top, width, height] = field.rect;
    const editor = field.editor;
    const editorRect = editor?.rect;
    const hiddenLeft = -10000;
    nodes = [
      ...nodes,
      {
        ...field,
        rect: [hiddenLeft, top, width, height],
        editor: editorRect && editor ? { ...editor, rect: [editorRect[0] + hiddenLeft - left, editorRect[1], editorRect[2], editorRect[3]] } : editor
      }
    ];
  }
  return { bind, focus, blur, submit, reveal, nodes, focusedId: active, lastInput: ids.at(-1), hasController: Boolean(controller) };
}
