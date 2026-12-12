import { ReferenceIndex, referenceGroups } from '@/components/reference/ReferencePage';
import { buildPageMetadata, platformPageTitle } from '@/services/seo';
import { tagsForSection } from '@/services/ui/reference-tags';

export const metadata = buildPageMetadata({
  title: platformPageTitle(referenceGroups.components.title),
  description: referenceGroups.components.description,
  path: '/components',
  keywords: tagsForSection('component').map(({ text }) => text).join(', ')
});

export default function ComponentsPage() {
  return <ReferenceIndex group="components" />;
}
