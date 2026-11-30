import YamlToJsonPage from '@/components/tools/json-tools/YamlToJsonPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'YAML to JSON',
  description: 'Convert YAML to JSON format for APIs and configs.',
  path: '/tools/yaml-to-json',
  keywords:
    'yaml to json, yaml json converter, convert yaml to json, online yaml to json, yaml parser, yml to json, free yaml to json, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'YAML to JSON', url: `${SITE_URL}/tools/yaml-to-json` }
  ]),
  buildToolArticleSchema({
    title: 'YAML to JSON',
    description: 'Convert YAML to JSON format for APIs and configs.',
    url: `${SITE_URL}/tools/yaml-to-json`,
    keywords: 'yaml to json, yaml converter, yaml parser, yml to json'
  })
];

export default function YamlToJsonRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <YamlToJsonPage />
    </>
  );
}
