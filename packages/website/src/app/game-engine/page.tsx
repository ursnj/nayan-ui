import NayanGameEngineDocumentation from "@/components/game-engine/NayanGameEngineDocumentation";
import JsonLd from "@/components/helpers/JsonLd";
import { engineGuides } from "@/services/ui/guides";
import { engineGuideSchemas, guideKeywords } from "@/services/ui/seo";
import { buildPageMetadata, platformPageTitle } from "@/services/seo";

const guide = engineGuides[0]!; // The overview.

export const metadata = buildPageMetadata({
  title: platformPageTitle(guide.title),
  description:
    "Build UI and 3D games for React and React Native on a Rust core with WebGPU, WebGL2, Metal, Vulkan, physics and audio.",
  path: "/game-engine",
  ogType: "website",
  keywords: guideKeywords(guide),
});

export default function EnginePage() {
  return (
    <>
      <JsonLd data={engineGuideSchemas(guide)} />
      <NayanGameEngineDocumentation guide={guide} />
    </>
  );
}
