import MarkdownPreviewPage from '@/components/tools/text-tools/MarkdownPreviewPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Markdown Preview',
  description: 'Learn how Markdown renders to HTML and how to check formatting before publishing.',
  path: '/tools/markdown-preview',
  keywords:
    'markdown preview, markdown editor, markdown to html, live markdown preview, markdown viewer, online markdown editor, markdown renderer, md preview, readme editor, markdown syntax highlighter, github markdown preview, free markdown editor, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Markdown Preview', url: `${SITE_URL}/tools/markdown-preview` }
  ]),
  buildToolArticleSchema({
    title: 'Markdown Preview',
    description: 'Learn how Markdown renders to HTML and how to check formatting before publishing.',
    url: `${SITE_URL}/tools/markdown-preview`,
    keywords: 'markdown preview, markdown editor, markdown to html, live preview, md editor'
  })
];

export default function MarkdownPreviewRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <MarkdownPreviewPage />
    </>
  );
}
