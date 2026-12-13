export type PageTag = { sku: string; text: string; href?: string };

export const MINIMUM_PAGE_TAGS = 20;

export function linkedTag(text: string, href: string): PageTag {
  return { sku: `${href}:${text}`, text, href };
}

export function pageTags(primary: readonly PageTag[], related: readonly PageTag[] = []): PageTag[] {
  const tags: PageTag[] = [];
  const keys = new Set<string>();
  const labels = new Set<string>();

  for (const [index, tag] of [...primary, ...related].entries()) {
    if (index >= primary.length && tags.length >= MINIMUM_PAGE_TAGS) break;
    const label = tag.text.trim().toLowerCase();
    if (!label || keys.has(tag.sku) || labels.has(label)) continue;
    keys.add(tag.sku);
    labels.add(label);
    tags.push(tag);
  }
  return tags;
}
