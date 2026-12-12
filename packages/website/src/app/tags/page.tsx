import JsonLd from "@/components/helpers/JsonLd";
import { SITE_URL, buildBreadcrumbSchema, buildPageMetadata } from "@/services/seo";
import Tags from "@/components/tags/Tags";
export const metadata = buildPageMetadata({
  title: "Component, Chart, and Module Topics",
  description: "Browse Nayan UI components, chart types, and engine modules by topic, with React and React Native examples.",
  path: "/tags",
  keywords: "nayan ui tags, react components, react native components, chart types, engine modules",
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
