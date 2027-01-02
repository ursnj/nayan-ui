import ReferenceTags from "@/components/helpers/ReferenceTags";
import JsonLd from "@/components/helpers/JsonLd";
import { NText, NView } from 'nayan-ui/components';
import { LOGOS, type LogoId } from "@/components/examples/logo-animation/logos";
import LogoAnimation from "@/components/examples/logo-animation/LogoAnimation";
import Code from "@/components/helpers/Code";
import Link from "@/components/helpers/SiteLink";
import Sidebar from "@/components/helpers/Sidebar";
import { H2, LEAD } from "@/design/system";
import { SITE_URL, buildBreadcrumbSchema, buildPageMetadata, buildTechArticleSchema, engineAbout } from "@/services/seo";
import { readFileSync } from "node:fs";
import path from "node:path";

const page = {
  title: "Company Logo Animations with Nayan Game Engine",
  description: `Explore ${LOGOS.length} animated company logos built from modeling recipes in Nayan Game Engine. Try the live previews, playback controls, and React source code.`,
  path: "/examples/logo-animation",
};

export const metadata = buildPageMetadata(page);

const logoDirectory = path.join(process.cwd(), "src/components/examples/logo-animation");
const readLogoSource = (file: string) => readFileSync(path.join(logoDirectory, file), "utf8")
  .replace(/^["']use client["'];\s*/, "")
  .replace(/^import [^\n]+\n/gm, "")
  .trim();

// Include the shared builder and player so each displayed example is a standalone component.
const sharedSource = `"use client";

import { useEffect, useRef, useState } from 'react';
import { NView } from 'nayan-ui/components';
import { GameView, quat, useWorld, type Camera, type Entity, type Model, type World } from 'nayan-ui/games';
import { createModel } from 'nayan-ui/modeling';

${readLogoSource("Outline.ts")}

${readLogoSource("scultaAssets.ts")}

${readLogoSource("LogoScene.tsx")}`;

const sources = Object.fromEntries(
  LOGOS.map((logo) => [
    logo.id,
    `${sharedSource}\n\n${readLogoSource(`logos/${logo.id}.tsx`)}\n\nexport default function LogoExample(props: LogoSceneControls) {\n  return <LogoScene {...props} makeParts={logoParts} draw={drawLogo}${logo.id === "playtua" ? " artwork={artwork}" : ""} />;\n}\n`,
  ]),
) as Record<LogoId, string>;

export default function LogoAnimationPage() {
  return (
    <Sidebar title="Logo Animation">
      <JsonLd data={[
        buildBreadcrumbSchema([
          { name: "Home", url: SITE_URL },
          { name: "Live Examples", url: `${SITE_URL}/examples` },
          { name: "Logo Animation", url: SITE_URL + page.path }
        ]),
        buildTechArticleSchema({ ...page, url: SITE_URL + page.path, about: engineAbout })
      ]} />
      <NText tag="p" className={`mb-8 mt-4 max-w-2xl ${LEAD}`}>
        Explore {LOGOS.length} logo animations built from modeling recipes. Choose a logo to play its
        animation, rotate the model, or inspect the React source.
      </NText>
      <LogoAnimation sources={sources} />
      <NView tag="section" id="setup" className="mt-12 scroll-mt-24 space-y-4" aria-labelledby="source-heading">
        <NText tag="h2" id="source-heading" className={H2}>
          Build it with Nayan Game Engine
        </NText>
        <NText tag="p" className={LEAD}>
          Install the engine and enable the modeling feature. Copy a complete logo component from the
          example editor into your React app, then render it in a container with a fixed height.
        </NText>
        <Code code="bun add nayan-ui" language="bash" filename="Terminal" />
        {LOGOS.some(({ id }) => id === "playtua") && (
          <NText tag="p" className="text-sm text-muted">
            If you copy the Playtua example, serve the supplied artwork at <code>/examples/playtua-logo.png</code>.{" "}
            <Link href="/examples/playtua-logo.png" className="text-indigo-600 dark:text-indigo-400 underline">
              Download the Playtua artwork
            </Link>
          </NText>
        )}
        <NText tag="p" className="text-sm text-muted">
          Learn more about{" "}
          <Link
            href="/game-engine/modeling"
            className="text-indigo-600 dark:text-indigo-400 underline"
          >
            Procedural modeling
          </Link>{" "}
          and{" "}
          <Link
            href="/game-engine/game-view"
            className="text-indigo-600 dark:text-indigo-400 underline"
          >
            GameView
          </Link>
          .
        </NText>
        <NText tag="p" className="text-xs text-muted">
          Company names and logos belong to their respective owners. These independent examples
          demonstrate animation with Nayan Game Engine.
        </NText>
      </NView>
      <ReferenceTags path={page.path} />
    </Sidebar>
  );
}
