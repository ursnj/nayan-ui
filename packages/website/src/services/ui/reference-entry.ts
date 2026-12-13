import { SITE_URL, buildBreadcrumbSchema, buildPageMetadata, buildTechArticleSchema, platformPageTitle } from '@/services/seo';
import { componentReferences } from './component-reference';
import { componentSearchDescription } from './component-documentation';
import { moduleReferences } from './module-reference';
import { tagsForReference } from './reference-tags';

type ComponentReference = (typeof componentReferences)[number];
type ModuleReference = (typeof moduleReferences)[number];

export const moduleEntries = moduleReferences.filter(({ slug }) => slug !== 'games');
export const referenceEntries = [...componentReferences, ...moduleEntries];

const entryDescription = (entry: ComponentReference | ModuleReference) =>
  'symbol' in entry ? componentSearchDescription(entry.slug, entry.description) : entry.description;

export function referenceEntryMetadata(entry: ComponentReference | ModuleReference) {
  const platforms: readonly string[] = entry.platforms;
  const web = platforms.includes('web');
  const native = platforms.some((platform) => platform !== 'web');
  const title = !('symbol' in entry) && entry.slug === 'video' ? 'Video Playback Module' : entry.title;

  return buildPageMetadata({
    title: platformPageTitle(title, web && native ? 'React and React Native' : web ? 'React' : 'React Native'),
    description: entryDescription(entry),
    path: entry.path,
    keywords: tagsForReference(entry.path)
      .map(({ text }) => text)
      .join(', ')
  });
}

export function referenceEntrySchemas(entry: ComponentReference | ModuleReference) {
  const component = 'symbol' in entry;
  const group = component ? { name: 'Components', url: `${SITE_URL}/components` } : { name: 'Modules', url: `${SITE_URL}/modules` };
  const url = SITE_URL + entry.path;
  return [
    buildBreadcrumbSchema([{ name: 'Home', url: SITE_URL }, group, { name: entry.title, url }]),
    buildTechArticleSchema({
      title: entry.title,
      description: entryDescription(entry),
      url,
      about: { '@type': 'Thing', name: component ? entry.symbol : entry.importPath },
      keywords: tagsForReference(entry.path).map(({ text }) => text).join(', '),
      sections: component ? ['Usage guidance', 'Related components', 'Tags'] : undefined,
      isPartOf: group
    })
  ];
}
