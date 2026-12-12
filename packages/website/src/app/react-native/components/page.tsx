import JsonLd from "@/components/helpers/JsonLd";
import Components from "@/components/react-native/components/Components";
import { COMPONENTS_NAME, SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata, platformPageTitle } from "@/services/seo";
import { reactNativeSidebarItems } from "@/services/Utils";

const page = {
  title: platformPageTitle(COMPONENTS_NAME, "React Native"),
  description:
    "Browse React Native UI components from Nayan UI. Accordion, button, card, dialog, input, menu, sheet, tabs, toast, and more for iOS and Android.",
  path: "/react-native/components",
  keywords:
    "react native components, mobile ui components, nayan ui react native, ios android components",
  ogType: "website",
};

export const metadata = buildPageMetadata(page);

const schemas = [
  buildBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "React Native Components", url: `${SITE_URL}/react-native/components` },
  ]),
  buildCollectionSchema({
    ...page,
    entries: reactNativeSidebarItems.filter((item) => 'isComponent' in item && item.isComponent)
      .map(({ title, link }) => ({ title, path: link })),
  }),
];

export default function RNComponentsPage() {
  return (
    <>
      <JsonLd data={schemas} />
      <Components />
    </>
  );
}
