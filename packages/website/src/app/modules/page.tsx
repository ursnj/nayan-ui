import { ReferenceIndex, referenceGroups } from '@/components/reference/ReferencePage';
import { buildPageMetadata, platformPageTitle } from '@/services/seo';
import { tagsForSection } from '@/services/ui/reference-tags';

export const metadata = buildPageMetadata({
  title: platformPageTitle(referenceGroups.modules.title),
  description: referenceGroups.modules.description,
  path: '/modules',
  keywords: tagsForSection('module').map(({ text }) => text).join(', ')
});

export default function ModulesPage() {
  return <ReferenceIndex group="modules" />;
}
