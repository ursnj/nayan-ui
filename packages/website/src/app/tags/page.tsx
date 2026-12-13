import JsonLd from "@/components/helpers/JsonLd";
import { SITE_URL, buildBreadcrumbSchema, buildPageMetadata } from "@/services/seo";
import Tags from "@/components/tags/Tags";
export const metadata = buildPageMetadata({
  title: "Nayan UI Topics",
  description: "Browse components, modules, chart types, game engine guides, playable games, and video editing workflows by topic.",
  path: "/tags",
  keywords: "nayan ui tags, react components, react native components, chart types, engine modules, game development, browser games, video editing",
});

const schemas = [
  buildBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Tags", url: `${SITE_URL}/tags` },
  ]),
];

export default function TagsPage() {
  return (
    <>
      <JsonLd data={schemas} />
      <Tags />
    </>
  );
}
