'use client';

import Link from './SiteLink';

type Tag = readonly [sku: string, text: string, href?: string];

export default function TagLinks({ tags }: { tags: readonly Tag[] }) {
  return (
    <ul aria-label="Tags" className="site-tags">
      {tags.map(([sku, text, href]) => (
        <li key={sku}>
          <Link href={href ?? `/tags/${encodeURIComponent(sku)}`}>{text}</Link>
        </li>
      ))}
    </ul>
  );
}
