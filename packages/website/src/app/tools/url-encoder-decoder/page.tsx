import UrlEncoderDecoderPage from '@/components/tools/seo-tools/UrlEncoderDecoderPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'URL Encoder/Decoder',
  description: 'Encode and decode URLs with encodeURIComponent and encodeURI.',
  path: '/tools/url-encoder-decoder',
  keywords:
    'url encoder, url decoder, url encode decode, percent encoding, uri encoder, uri decoder, encodeURIComponent, url escaping, query string encoder, free url encoder, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'URL Encoder/Decoder', url: `${SITE_URL}/tools/url-encoder-decoder` }
  ]),
  buildToolArticleSchema({
    title: 'URL Encoder/Decoder',
    description: 'Encode and decode URLs with encodeURIComponent and encodeURI.',
    url: `${SITE_URL}/tools/url-encoder-decoder`,
    keywords: 'url encoder, url decoder, percent encoding, uri encoder'
  })
];

export default function UrlEncoderDecoderRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <UrlEncoderDecoderPage />
    </>
  );
}
