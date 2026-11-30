import XmlFormatterPage from '@/components/tools/xml-tools/XmlFormatterPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'XML Formatter',
  description: 'Format and beautify XML with customizable indentation.',
  path: '/tools/xml-formatter',
  keywords:
    'xml formatter, xml beautifier, xml pretty print, format xml online, xml viewer, xml prettifier, xml indenter, xml editor, pretty xml, xml formatting tool, free xml formatter, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'XML Formatter', url: `${SITE_URL}/tools/xml-formatter` }
  ]),
  buildToolArticleSchema({
    title: 'XML Formatter',
    description: 'Format and beautify XML with customizable indentation.',
    url: `${SITE_URL}/tools/xml-formatter`,
    keywords: 'xml formatter, xml beautifier, xml pretty print, format xml, xml viewer'
  })
];

export default function XmlFormatterRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <XmlFormatterPage />
    </>
  );
}
