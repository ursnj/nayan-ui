'use client';

import { useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import MonacoEditor from '../shared/MonacoEditor';

const DEFAULT_MD = `## Heading 2
### Heading 3
#### Heading 4

This is a paragraph with **bold**, *italic*, and ~~strikethrough~~ text.

- List item 1
- List item 2
- List item 3

> This is a blockquote

\`inline code\` and [a link](https://example.com)

---

Another paragraph with some text.`;

const MarkdownPreview = () => {
  const [input, setInput] = useState(DEFAULT_MD);

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-2">
        <MonacoEditor label="Markdown Input" value={input} onChange={setInput} language="markdown" height="500px" />
        <div>
          <label className="mb-1.5 block text-sm font-medium">Preview</label>
          <div className="h-[500px] space-y-3 overflow-auto rounded-lg border border-default bg-surface p-4 text-sm leading-relaxed [&_a]:text-accent [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-default [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-default [&_code]:px-1 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-auto [&_ul]:list-disc [&_ul]:pl-5">
            <Markdown
              skipHtml
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                )
              }}
            >
              {input}
            </Markdown>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarkdownPreview;
