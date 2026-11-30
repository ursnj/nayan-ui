'use client';

import { memo, useCallback } from 'react';
import Editor, { loader, type OnMount } from '@monaco-editor/react';

loader.config({ paths: { vs: '/monaco/vs' } });

export interface MonacoEditorProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  language?: string;
  height?: string;
  label?: string;
}

/** A CSS variable's colour as #rrggbb, the only form Monaco themes accept (not #fff, rgb() or oklch()). */
const resolveColor = (cssVar: string): string => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim();
  if (!raw) return '#888888';
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!context) return '#888888';
  context.fillStyle = raw;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((value) => (value ?? 0).toString(16).padStart(2, '0')).join('')}`;
};

export const buildTheme = (isDark: boolean) => {
  const surface = resolveColor('--surface');
  const defaultColor = resolveColor('--default');
  const muted = resolveColor('--muted');
  const foreground = resolveColor('--foreground');
  const accent = resolveColor('--accent');

  return {
    base: (isDark ? 'vs-dark' : 'vs') as 'vs-dark' | 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: muted.replace('#', '') },
      { token: 'string', foreground: accent.replace('#', '') }
    ],
    colors: {
      'editor.background': surface,
      'editor.foreground': foreground,
      'editor.lineHighlightBackground': defaultColor,
      'editor.selectionBackground': `${accent}33`,
      'editor.inactiveSelectionBackground': `${accent}1a`,
      'editorLineNumber.foreground': muted,
      'editorLineNumber.activeForeground': foreground,
      'editorCursor.foreground': accent,
      'editorWidget.background': surface,
      'editorWidget.border': defaultColor,
      'editorSuggestWidget.background': surface,
      'editorSuggestWidget.border': defaultColor,
      'editorSuggestWidget.selectedBackground': defaultColor,
      'input.background': surface,
      'input.border': defaultColor,
      'input.foreground': foreground,
      'scrollbarSlider.background': `${muted}40`,
      'scrollbarSlider.hoverBackground': `${muted}60`,
      'scrollbarSlider.activeBackground': `${muted}80`
    }
  };
};

export const THEME_NAME = 'nayan-theme';

const MonacoEditor = memo(({ value, onChange, readOnly = false, language = 'plaintext', height = '500px', label }: MonacoEditorProps) => {
  const handleMount: OnMount = useCallback((editor, monaco) => {
    const applyTheme = () => {
      const isDark = document.documentElement.classList.contains('dark');
      monaco.editor.defineTheme(THEME_NAME, buildTheme(isDark));
      monaco.editor.setTheme(THEME_NAME);
    };

    applyTheme();

    const observer = new MutationObserver(applyTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme']
    });
    editor.onDidDispose(() => observer.disconnect());
  }, []);

  return (
    <div className="mb-3">
      {label && <div className="mb-1.5 text-sm font-medium">{label}</div>}
      <div className="overflow-hidden rounded-lg border border-default">
        <Editor
          height={height}
          language={language}
          value={value}
          onChange={(val) => onChange?.(val ?? '')}
          onMount={handleMount}
          loading={
            <textarea
              aria-label={label ?? 'Editor'}
              className="h-full w-full resize-none bg-surface p-3 font-mono text-sm"
              value={value}
              onChange={(event) => onChange?.(event.target.value)}
              readOnly={readOnly}
            />
          }
          options={{
            ariaLabel: label ?? 'Editor',
            readOnly,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            fontSize: 13,
            fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace",
            lineNumbers: 'on',
            renderLineHighlight: 'line',
            tabSize: 2,
            automaticLayout: true,
            wordWrap: 'on',
            padding: { top: 12, bottom: 12 },
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
              alwaysConsumeMouseWheel: false
            },
            domReadOnly: readOnly
          }}
        />
      </div>
    </div>
  );
});

MonacoEditor.displayName = 'MonacoEditor';

export default MonacoEditor;
