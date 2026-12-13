import { getMenuItem } from "@/services/Utils";
import { tagsForReference } from "@/services/ui/reference-tags";
import { componentSearchDescription } from "@/services/ui/component-documentation";
import {
  SITE_URL,
  buildBreadcrumbSchema,
  buildPageMetadata,
  buildTechArticleSchema,
} from "@/services/seo";

export function buildComponentPageSeo(path: string, platform: "react" | "react-native") {
  const item = getMenuItem(path);
  const title = item?.title || "Component";
  const description = componentSearchDescription(
    path.slice(path.lastIndexOf('/') + 1),
    item?.description || `${title} component documentation and examples for Nayan UI.`,
    true,
  );
  const platformLabel = platform === "react" ? "React" : "React Native";
  const keywords = [title, `${platformLabel} ${title}`, ...tagsForReference(path).map(({ text }) => text), "Nayan UI"].join(", ");

  const metadata = buildPageMetadata({
    title: `${title} - ${platformLabel} Component`,
    description,
    path,
    keywords,
  });

  const breadcrumb = buildBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: `${platformLabel} Components`, url: `${SITE_URL}/${platform}/components` },
    { name: title, url: `${SITE_URL}${path}` },
  ]);

  const techArticle = buildTechArticleSchema({
    title: `${title} - ${platformLabel} Component`,
    description,
    url: `${SITE_URL}${path}`,
    keywords,
  });

  return { metadata, schemas: [breadcrumb, techArticle] };
}
