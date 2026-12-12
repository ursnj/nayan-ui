import { ReferenceIndex, referenceGroups } from '@/components/reference/ReferencePage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata, platformPageTitle } from '@/services/seo';
import { componentReferences } from '@/services/ui/component-reference';
import { tagsForSection } from '@/services/ui/reference-tags';

const page = {
  title: platformPageTitle(referenceGroups.components.title),
  description: referenceGroups.components.description,
  path: '/components',
  keywords: tagsForSection('component').map(({ text }) => text).join(', '),
  ogType: 'website'
};

export const metadata = buildPageMetadata(page);

export default function ComponentsPage() {
  return (
    <>
      <JsonLd data={[
        buildBreadcrumbSchema([{ name: 'Home', url: SITE_URL }, { name: 'Components', url: SITE_URL + page.path }]),
        buildCollectionSchema({ ...page, entries: componentReferences })
      ]} />
      <ReferenceIndex group="components" />
    </>
  );
}
