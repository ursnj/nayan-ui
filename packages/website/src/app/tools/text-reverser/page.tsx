import TextReverserPage from '@/components/tools/text-tools/TextReverserPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Text Reverser',
  description: 'Reverse text, words, or lines in various modes.',
  path: '/tools/text-reverser',
  keywords:
    'text reverser, reverse text online, reverse string, reverse words, backwards text, flip text, mirror text, reverse lines, reverse each word, backward text generator, text flipper, free reverse text tool, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Text Reverser', url: `${SITE_URL}/tools/text-reverser` }
  ]),
  buildToolArticleSchema({
    title: 'Text Reverser',
    description: 'Reverse text, words, or lines in various modes.',
    url: `${SITE_URL}/tools/text-reverser`,
    keywords: 'text reverser, reverse text, reverse string, backwards text, mirror text'
  })
];

export default function TextReverserRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <TextReverserPage />
    </>
  );
}
