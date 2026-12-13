import { toolsSidebarItems, type SidebarItem } from './Utils';
import { linkedTag, pageTags, type PageTag } from './page-tags';
import { findToolGuide } from './tool-guides';
import { toolWorkflows, type ToolWorkflowId } from './tool-workflows';

const definitions = [
  {
    id: 'seo-tools',
    title: 'SEO Tools',
    description: 'Generate and validate sitemaps, test robots.txt, and check search and social metadata before publishing.',
    workflow: [
      { slug: 'sitemap-generator', text: 'Start with the canonical pages you want search engines to discover.' },
      { slug: 'sitemap-validator', text: 'Check the XML structure and listed URLs before submitting your sitemap.' },
      { slug: 'robots-validator', text: 'Check crawl rules against the URL paths you want crawlers to reach.' }
    ]
  },
  {
    id: 'ai-tools',
    title: 'AI Tools',
    description: 'Find command-line guides for reviewing pull requests and checking dependencies with the Nayan AI CLI.',
    workflow: [
      { slug: 'ai-code-reviewer', text: 'Review changes in a pull request and inspect the findings alongside the diff.' },
      { slug: 'ai-code-scanner', text: 'Check dependency findings separately so you can review proposed updates before merging.' }
    ]
  },
  {
    id: 'image-tools',
    title: 'Image Tools',
    description: 'Prepare images for the web with guides for cropping, resizing, compressing, and converting files.',
    workflow: [
      { slug: 'crop-image', text: 'Choose an aspect ratio that fits the intended placement.' },
      { slug: 'resize-image', text: 'Set pixel dimensions for the displayed slot and target screen density.' },
      { slug: 'compress-image', text: 'Check the result at its display size and compare the file size with the original.' }
    ]
  },
  {
    id: 'pdf-tools',
    title: 'PDF Tools',
    description: 'Find PDF guides for merging, splitting, compressing, extracting text, and converting documents.',
    workflow: [
      { slug: 'pdf-info', text: 'Check the document’s page count and metadata before processing it.' },
      { slug: 'organize-pdf', text: 'Review page order and remove pages you do not need before sharing.' },
      { slug: 'compress-pdf', text: 'Compare the output size and verify that text and images remain readable.' }
    ]
  },
  {
    id: 'json-tools',
    title: 'JSON Tools',
    description: 'Format and validate JSON, inspect nested values, and convert JSON to CSV, YAML, XML, or TypeScript.',
    workflow: [
      { slug: 'json-validator', text: 'Check syntax before comparing, converting, or formatting an API response.' },
      { slug: 'json-schema-validator', text: 'Check required fields and data types against an expected schema.' },
      { slug: 'json-diff', text: 'Compare two responses to find fields that changed or disappeared.' }
    ]
  },
  {
    id: 'xml-tools',
    title: 'XML Tools',
    description: 'Validate, format, and query XML and convert XML data to JSON, CSV, YAML, or spreadsheets.',
    workflow: [
      { slug: 'xml-validator', text: 'Check that the document is well formed before processing it.' },
      { slug: 'xpath-tester', text: 'Select the nodes you need and check the result, especially when namespaces are involved.' },
      { slug: 'xml-to-csv', text: 'Choose repeating elements for rows and check how nested values are represented.' }
    ]
  },
  {
    id: 'text-tools',
    title: 'Text Tools',
    description: 'Compare, count, sort, and transform text with guides for regular expressions, Markdown, and encoding.',
    workflow: [
      { slug: 'text-compare', text: 'Check the difference between the original and edited text.' },
      { slug: 'regex-tester', text: 'Try your pattern on representative matches and nonmatches before applying it.' },
      { slug: 'find-and-replace', text: 'Review the affected text and keep a copy of the original before bulk edits.' }
    ]
  },
  {
    id: 'developer-tools',
    title: 'Developer Tools',
    description: 'Look up common developer utilities for UUIDs, timestamps, JWT decoding, cron, and web assets.',
    workflow: [
      { slug: 'timestamp-converter', text: 'Check whether an API uses seconds or milliseconds, then confirm the timezone.' },
      { slug: 'jwt-decoder', text: 'Inspect a test token’s header and claims. Signature verification belongs in your application.' },
      { slug: 'cron-expression-parser', text: 'Review the interpreted schedule before configuring a recurring job.' }
    ]
  }
] as const;

const itemsByHeading = new Map<string, SidebarItem[]>();
let current: SidebarItem[] | undefined;
for (const item of toolsSidebarItems) {
  if ('isHeading' in item && item.isHeading) {
    current = [];
    itemsByHeading.set(item.title, current);
  } else if (item.link && 'tags' in item) {
    current?.push(item);
  }
}

export const toolTopics = definitions.map((topic) => ({
  ...topic,
  isWorkflow: false,
  path: `/tools/topics/${topic.id}`,
  tools: itemsByHeading.get(topic.title) ?? []
}));

const tools = toolTopics.flatMap((topic) => topic.tools);

export const toolWorkflowTopics = (Object.keys(toolWorkflows) as ToolWorkflowId[]).map((id) => ({
  ...toolWorkflows[id],
  id,
  isWorkflow: true,
  path: `/tools/topics/${id}`,
  tools: tools.filter(({ link }) => findToolGuide(link)?.topics.includes(id))
}));

export const allToolTopics = [...toolTopics, ...toolWorkflowTopics];
export const findToolTopic = (id: string) => allToolTopics.find((topic) => topic.id === id);

type Tags = ReadonlyArray<{ sku: string; text: string }>;
const toolsByPath = new Map(tools.map((tool) => [tool.link, tool]));
const pathsByTags = new Map<Tags, string>(tools.flatMap(({ link, tags }) => tags ? [[tags, link] as const] : []));
const topicTags = allToolTopics.map(({ title, path }) => linkedTag(title, path));
const toolLinks = (items: readonly SidebarItem[]) => items.map(({ title, link }) => linkedTag(title, link));
const reviewTopics = ['Command-line setup', 'GitHub authentication', 'Repository selection', 'Package installation', 'Review options', 'Review findings', 'Dependency checks', 'Pull request workflows'];

export const toolTopicForTags = (tags: Tags) =>
  toolTopics.find(({ tools }) => tools.some((tool) => tool.tags === tags));

export const toolWorkflowTopicsForTags = (tags: Tags) => {
  const path = pathsByTags.get(tags);
  const workflows = path && findToolGuide(path)?.topics;
  return workflows ? toolWorkflowTopics.filter(({ id }) => workflows.includes(id)) : [];
};

export function tagsForToolPath(path: string): PageTag[] {
  if (path === '/tools') return topicTags;
  const currentTopic = allToolTopics.find((topic) => topic.path === path);
  if (currentTopic) return pageTags(toolLinks(currentTopic.tools), topicTags.filter((tag) => tag.href !== path));

  const tool = toolsByPath.get(path);
  if (!tool) return [];
  const currentTags = tool.tags ?? [];
  const category = toolTopicForTags(currentTags);
  const guide = findToolGuide(path);
  const workflows = toolWorkflowTopicsForTags(currentTags);
  const related = (guide?.related ?? []).flatMap((slug) => {
    const match = toolsByPath.get(`/tools/${slug}`);
    return match ? [match] : [];
  });
  const candidateTools = [...workflows.flatMap(({ tools }) => tools), ...(category?.tools ?? [])].filter((entry) => entry !== tool);
  return pageTags([
    ...currentTags.map((tag) => ({ ...tag, href: `/tools/tags/${encodeURIComponent(tag.sku)}` })),
    ...(category ? [linkedTag(category.title, category.path)] : []),
    ...workflows.map(({ title, path }) => linkedTag(title, path)),
    ...toolLinks(related),
    ...(guide ? [linkedTag(`${tool.title} Steps and Example`, `${path}#tool-workflow`)] : []),
    ...(category?.id === 'ai-tools' ? reviewTopics.map((text) => linkedTag(text, category.path)) : [])
  ], [
    ...toolLinks(candidateTools),
    ...topicTags
  ]);
}

export function tagsForToolList(tags: Tags): PageTag[] {
  const path = pathsByTags.get(tags) ?? tools.find((tool) => tool.tags?.[0]?.sku === tags[0]?.sku)?.link;
  return path ? tagsForToolPath(path) : pageTags(tags, topicTags);
}
