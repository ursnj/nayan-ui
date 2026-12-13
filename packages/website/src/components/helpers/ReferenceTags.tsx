import { tagsForReference } from '@/services/ui/reference-tags';
import SubHeader from './SubHeader';
import TagsList from './TagsList';

export default function ReferenceTags({ path }: { path: string }) {
  const tags = tagsForReference(path);
  if (!tags.length) return null;

  return (
    <SubHeader title="Tags">
      <TagsList tags={tags} />
    </SubHeader>
  );
}
