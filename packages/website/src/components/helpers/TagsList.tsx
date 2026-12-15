import { NView } from 'nayan-ui/components';
import Link from '@/components/helpers/SiteLink';
import { PILL_INTERACTIVE } from '@/design/system';
import type { PageTag } from '@/services/page-tags';
import { tagsForToolList } from '@/services/tool-topics';

interface Props {
  type?: 'tools';
  tags: readonly PageTag[];
}

const TagsList = ({ type, tags }: Props) => {
  const links = type === 'tools' ? tagsForToolList(tags) : tags;
  if (!links.length) return null;
  return (
    <NView tag="ul" aria-label="Tags" className="flex flex-row flex-wrap items-center gap-2">
      {links.map(({ sku, href, text }) => (
        <NView tag="li" key={sku}>
          <Link href={href ?? `/tags/${encodeURIComponent(sku)}`} className={PILL_INTERACTIVE}>
            {text}
          </Link>
        </NView>
      ))}
    </NView>
  );
};

export default TagsList;
