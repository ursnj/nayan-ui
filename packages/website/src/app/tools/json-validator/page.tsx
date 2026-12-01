import JsonValidatorPage from '@/components/tools/json-tools/JsonValidatorPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'JSON Validator',
  description: 'Validate JSON syntax and analyze structure with error location.',
  path: '/tools/json-validator',
  keywords:
    'json validator, json lint, validate json online, json checker, json syntax checker, json parser, json error finder, json structure analyzer, json debug, json verify, free json validator, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'JSON Validator', url: `${SITE_URL}/tools/json-validator` }
  ]),
  buildToolArticleSchema({
    title: 'JSON Validator',
    description: 'Validate JSON syntax and analyze structure with error location.',
    url: `${SITE_URL}/tools/json-validator`,
    keywords: 'json validator, json lint, validate json, json checker, json syntax checker'
  })
];

export default function JsonValidatorRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <JsonValidatorPage />
    </>
  );
}
