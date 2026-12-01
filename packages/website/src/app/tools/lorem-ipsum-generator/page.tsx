import LoremIpsumGeneratorPage from '@/components/tools/text-tools/LoremIpsumGeneratorPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Lorem Ipsum Generator',
  description: 'Generate placeholder text for designs and prototypes.',
  path: '/tools/lorem-ipsum-generator',
  keywords:
    'lorem ipsum generator, placeholder text generator, dummy text, lipsum generator, filler text, random text generator, sample text, mock content, design placeholder, prototype text, blind text generator, free lorem ipsum, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Lorem Ipsum Generator', url: `${SITE_URL}/tools/lorem-ipsum-generator` }
  ]),
  buildToolArticleSchema({
    title: 'Lorem Ipsum Generator',
    description: 'Generate placeholder text for designs and prototypes.',
    url: `${SITE_URL}/tools/lorem-ipsum-generator`,
    keywords: 'lorem ipsum generator, placeholder text, dummy text, lipsum, filler text'
  })
];

export default function LoremIpsumGeneratorRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <LoremIpsumGeneratorPage />
    </>
  );
}
