import { ReferenceIndex, referenceGroups } from '@/components/reference/ReferencePage';
import { buildPageMetadata, platformPageTitle } from '@/services/seo';

export const metadata = buildPageMetadata({
  title: platformPageTitle(referenceGroups.modules.title),
  description: referenceGroups.modules.description,
  path: '/modules'
});

export default function ModulesPage() {
  return <ReferenceIndex group="modules" />;
}
