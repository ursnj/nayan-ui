import ReferenceTags from "@/components/helpers/ReferenceTags";
import GamesLicensing from "@/components/games/Licensing";
import JsonLd from "@/components/helpers/JsonLd";
import {
  SITE_URL,
  buildBreadcrumbSchema,
  buildPageMetadata,
  buildTechArticleSchema,
  gamesAbout,
} from "@/services/seo";

export const metadata = buildPageMetadata({
  title: "Games Licensing",
  description:
    "Request access to the private Nayan Games package and learn about non-commercial and commercial licensing.",
  path: "/games/licensing",
  keywords: "react native games license, game library licensing, commercial usage, dual license",
});

const schemas = [
  buildBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Nayan Games", url: `${SITE_URL}/games` },
    { name: "Licensing", url: `${SITE_URL}/games/licensing` },
  ]),
  buildTechArticleSchema({
    title: "Games Licensing",
    description:
      "Private package access and licensing for non-commercial and commercial use.",
    url: `${SITE_URL}/games/licensing`,
    keywords: "react native games license, game library licensing, commercial usage, dual license",
    about: gamesAbout,
    sections: ["Non-commercial (free)", "Commercial (paid)", "Acknowledgments", "Support"],
    isPartOf: { name: "Nayan Games documentation", url: `${SITE_URL}/games` },
  }),
];

export default function GamesLicensingPage() {
  return (
    <>
      <JsonLd data={schemas} />
      <GamesLicensing topics={<ReferenceTags path="/games/licensing" />} />
    </>
  );
}
