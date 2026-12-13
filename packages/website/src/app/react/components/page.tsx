import JsonLd from "@/components/helpers/JsonLd";
import Components from "@/components/react/components/Components";
import { COMPONENTS_NAME, SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata, platformPageTitle } from "@/services/seo";
import { reactSidebarItems } from "@/services/Utils";

const page = {
  title: platformPageTitle(COMPONENTS_NAME, "React"),
  description:
    "Browse Nayan UI examples for React, including themed controls, layouts, forms and feedback.",
  path: "/react/components",
  keywords:
    "react components, nayan ui react, ui components list, button, input, dialog, table, accordion, toast, tailwind components",
  ogType: "website",
};

export const metadata = buildPageMetadata(page);

const schemas = [
  buildBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "React Components", url: `${SITE_URL}/react/components` },
  ]),
  buildCollectionSchema({
    ...page,
    entries: reactSidebarItems.filter((item) => 'isComponent' in item && item.isComponent)
      .map(({ title, link }) => ({ title, path: link })),
  }),
];

export default function ComponentsPage() {
  return (
    <>
      <JsonLd data={schemas} />
      <Components />
    </>
  );
}
