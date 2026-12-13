import ReferenceTags from "@/components/helpers/ReferenceTags";
import JsonLd from "@/components/helpers/JsonLd";
import {
  SITE_URL,
  buildBreadcrumbSchema,
  buildPageMetadata,
  buildTechArticleSchema,
  gamesAbout,
} from "@/services/seo";
import BuildAGame from "./BuildAGame";

export const metadata = buildPageMetadata({
  title: "Build an Engine Game",
  description:
    "Build a nayan-games game on nayan-ui: the file pattern, useEngineGame, EngineGameScreen, the scene and the lifecycle rules.",
  path: "/games/build-a-game",
  keywords:
    "nayan game engine game tutorial, react native 3d game, useEngineGame, EngineGameScreen, game lifecycle",
});

const schemas = [
  buildBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Nayan Games", url: `${SITE_URL}/games` },
    { name: "Build an Engine Game", url: `${SITE_URL}/games/build-a-game` },
  ]),
  buildTechArticleSchema({
    title: "Build an Engine Game",
    description:
      "The file pattern, hooks and lifecycle rules used by every game in nayan-games.",
    url: `${SITE_URL}/games/build-a-game`,
    about: gamesAbout,
    sections: [
      "Files",
      "The game module",
      "The screen",
      "The scene and helpers",
      "Lifecycle rules",
      "Register and verify",
    ],
    isPartOf: { name: "Nayan Games documentation", url: `${SITE_URL}/games` },
  }),
];

export default function BuildAGamePage() {
  return (
    <>
      <JsonLd data={schemas} />
      <BuildAGame topics={<ReferenceTags path="/games/build-a-game" />} />
    </>
  );
}
