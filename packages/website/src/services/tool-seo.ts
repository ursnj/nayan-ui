import { buildPageMetadata, buildTechArticleSchema, SITE_URL } from './seo';
import { findToolGuide } from './tool-guides';

export function buildToolPageMetadata(options: Parameters<typeof buildPageMetadata>[0]) {
  return buildPageMetadata({
    ...options,
    description: findToolGuide(options.path)?.description ?? options.description
  });
}

export function buildToolArticleSchema(options: Parameters<typeof buildTechArticleSchema>[0]) {
  const guide = options.url.startsWith(SITE_URL) ? findToolGuide(options.url.slice(SITE_URL.length)) : undefined;
  return buildTechArticleSchema({ ...options, description: guide?.description ?? options.description });
}
