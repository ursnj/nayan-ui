import { ReferenceIndex, referenceGroups } from '@/components/reference/ReferencePage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata, platformPageTitle } from '@/services/seo';
import { moduleReferences } from '@/services/ui/module-reference';
import { tagsForSection } from '@/services/ui/reference-tags';

const page = {
  title: platformPageTitle(referenceGroups.modules.title),
  description: referenceGroups.modules.description,
  path: '/modules',
  keywords: tagsForSection('module').map(({ text }) => text).join(', '),
  ogType: 'website'
};

export const metadata = buildPageMetadata(page);

export default function ModulesPage() {
  return (
    <>
      <JsonLd data={[
        buildBreadcrumbSchema([{ name: 'Home', url: SITE_URL }, { name: 'Modules', url: SITE_URL + page.path }]),
        buildCollectionSchema({ ...page, entries: moduleReferences })
      ]} />
      <ReferenceIndex group="modules" />
    </>
  );
}
