import type { PageTag } from '@/services/page-tags';
import { tagsForToolList } from '@/services/tool-topics';
import TagLinks from './TagLinks';

interface Props {
  type?: 'tools';
  tags: readonly PageTag[];
}

const TagsList = ({ type, tags }: Props) => {
  const links = type === 'tools' ? tagsForToolList(tags) : tags;
  if (!links.length) return null;
  return <TagLinks tags={links.map(({ sku, text, href }) => [sku, text, href])} />;
};

export default TagsList;
