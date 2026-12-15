"use client";

import { useEffect, useState, type ReactNode } from "react";
import { NView, NImage, NPress, NText } from "nayan-ui/components";
import { ArrowUpRight, Code2, Gamepad2, Github, Package } from "@/design/Icons";
import Link from "@/components/helpers/SiteLink";
import CatalogSearch from "@/components/helpers/CatalogSearch";
import {
  CtaPanel,
  FaqList,
  FeatureCard,
  PageHero,
  Section,
  SectionHeader,
} from "@/design/Primitives";
import {
  ACCENT_SOFT,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  CARD,
  CARD_INTERACTIVE,
  CARD_PAD,
  GRID_GAP,
  H4_CARD,
  PILL,
} from "@/design/system";
import { GAME_CATEGORY_COUNT } from "@/services/Counts";
import { GAMES_LIST } from "@/services/GamesData";
import { FAQS, FEATURES, STEPS } from "./content";
import { GAMES_NAME, REPO_URL, platformPageTitle } from "@/services/seo";

/**
 * Where the list was scrolled when a game was opened. A game screen locks page scrolling while it
 * plays, so the browser's own restoration can't be relied on when coming back.
 */
const SCROLL_KEY = "nyn-games-scroll";

const rememberScroll = () => {
  try {
    sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
  } catch {}
};

const categoryColors: Record<string, string> = {
  Puzzle: "bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/25",
  Action: "bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/25",
  Arcade: "bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/25",
  Strategy: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25",
};

const FACTS = [
  "50+ games",
  `${GAME_CATEGORY_COUNT} categories`,
  "iOS, Android and web",
  "One props API",
];

/** A few screenshots as the hero image, in the slot the video editor uses for its screenshot. */
const HERO_GAMES = [
  "block-blast",
  "treasure-hunt",
  "candy-crush",
  "penguin-run",
  "bubble-shooter",
  "mob-control",
];

const GamesCollage = () => (
  <NView tag="div"
    className={`site-hero-media relative [border:1px_solid_var(--border)] [border-radius:1.5rem] [background:color-mix(in_srgb,_var(--tone-paper,_var(--surface-secondary))_48%,_var(--surface))] [box-shadow:0_18px_44px_color-mix(in_srgb,_var(--tone,_var(--accent))_15%,_transparent)] grid grid-cols-3 gap-1.5 overflow-hidden p-1.5 sm:gap-2 sm:p-2`}
  >
    {HERO_GAMES.map((id) => {
      const game = GAMES_LIST.find((item) => item.id === id);
      return (
        <Link key={id} href={`/games/${id}`} onClick={rememberScroll} aria-label={`Play ${game?.name ?? id}`} data-genre={game?.category} className="game-thumbnail [background:radial-gradient(ellipse_at_50%_45%,_var(--tone-paper,_var(--surface-secondary)),_var(--surface-secondary))] overflow-hidden rounded-lg">
          <NImage
            src={`/games/${id}.png`}
            alt=""
            width={400}
            height={400}
            className="block aspect-square w-full object-contain p-1.5 transition-transform duration-300 hover:scale-105"
          />
        </Link>
      );
    })}
  </NView>
);

const GamesMain = ({ topics }: { topics: ReactNode }) => {
  const categories = [...new Set(GAMES_LIST.map((game) => game.category))];
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(SCROLL_KEY);
      sessionStorage.removeItem(SCROLL_KEY);
    } catch {}
    const y = Number(saved);
    if (!saved || !Number.isFinite(y)) return;
    // After the game screen's scroll lock is gone and the list has laid out.
    const frame = requestAnimationFrame(() => window.scrollTo(0, y));
    return () => cancelAnimationFrame(frame);
  }, []);

  const term = query.trim().toLowerCase();
  const shown = GAMES_LIST.filter((game) => (!category || game.category === category) && game.name.toLowerCase().includes(term));

  return (
    <>
      <PageHero
        tone="peach"
        media={<GamesCollage />}
        breadcrumb={[{ label: "Home", href: "/" }, { label: GAMES_NAME }]}
        title={platformPageTitle(GAMES_NAME)}
        titleAccent="Play right in your browser"
        lead="Pick a puzzle, race through a city or play an arcade round. With access to the private Nayan Games package, you can also add games to a React or React Native app."
        actions={
          <>
            <NView tag="a" href="#all-games" className={BUTTON_PRIMARY}>
              <Gamepad2 aria-hidden className="mr-2 h-5 w-5" />
              Play a game
            </NView>
            <Link href="/games/installation" className={BUTTON_SECONDARY}>
              <Package aria-hidden className="mr-2 h-5 w-5" />
              Installation
            </Link>
          </>
        }
        pills={FACTS}
        note="Free for non-commercial use · TypeScript"
      />

      <Section id="all-games" labelledBy="all-games-heading">
        <SectionHeader id="all-games-heading" title="Game library" />
        <NView tag="nav" aria-label="Game topics" className="mb-4">{topics}</NView>
        <NView tag="div" className="catalog-controls flex flex-wrap items-center [gap:0.75rem] [margin-bottom:0.75rem]">
          <CatalogSearch label="Search games" value={query} onChange={setQuery} />
          <NView tag="div" className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {[null, ...categories].map((item) => (
              <NPress
                key={item ?? "all"}
                onPress={() => setCategory(item)}
                aria-pressed={category === item}
                className={`${PILL} min-h-8 px-3 transition-colors hover:border-accent/35 aria-pressed:border-accent/30 aria-pressed:bg-accent/10 aria-pressed:text-accent`}
              >
                {item ?? "All"}
              </NPress>
            ))}
          </NView>
          <NText tag="p" aria-live="polite" className="catalog-count ml-auto text-muted [font-family:var(--font-mono,_monospace)] [font-size:0.75rem]">{shown.length} {shown.length === 1 ? "game" : "games"}</NText>
        </NView>
        {!shown.length && <NText tag="p" className="catalog-empty [padding:1.5rem] [border:1px_dashed_var(--border)] [border-radius:0.8rem] text-muted">No games match your search and category.</NText>}
        <NView tag="div" className={`grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${GRID_GAP}`}>
          {shown.map((game) => (
            <Link
              key={game.id}
              href={`/games/${game.id}`}
              onClick={rememberScroll}
              className={`${CARD_INTERACTIVE} group min-w-0 overflow-hidden`}
            >
              <NView tag="div" data-genre={game.category} className="game-thumbnail [background:radial-gradient(ellipse_at_50%_45%,_var(--tone-paper,_var(--surface-secondary)),_var(--surface-secondary))] overflow-hidden border-b border-border">
                <NImage
                  src={`/games/${game.id}.png`}
                  alt=""
                  width={512}
                  height={512}
                  className="block aspect-[4/3] w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </NView>
              <NView tag="div" className="p-4">
                <NText tag="p" className={`mb-2 w-fit rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-medium ${categoryColors[game.category]}`}>
                  {game.category}
                </NText>
                <NView tag="div" className="flex items-center justify-between gap-2">
                  <NText tag="h3" className="text-lg font-semibold tracking-tight">{game.name}</NText>
                  <ArrowUpRight aria-hidden size={17} className="shrink-0 text-muted group-hover:text-accent" />
                </NView>
                <NText tag="p" className="mt-1.5 text-sm leading-relaxed text-muted">
                  {game.description}
                </NText>
              </NView>
            </Link>
          ))}
        </NView>
      </Section>

      <Section id="features" labelledBy="features-heading">
        <SectionHeader
          eyebrow="Features"
          id="features-heading"
          title="Everything a game screen needs"
          lead="Every game in the package is built on the same engine and screen."
        />
        <NView tag="div" className={`grid sm:grid-cols-2 lg:grid-cols-3 ${GRID_GAP}`}>
          {FEATURES.map((feature) => (
            <FeatureCard
              key={feature.title}
              icon={feature.icon}
              title={feature.title}
              body={feature.body}
            />
          ))}
        </NView>
      </Section>

      <Section id="how-it-works" labelledBy="how-heading">
        <SectionHeader
          eyebrow="How it works"
          id="how-heading"
          title="Add a game to your app"
          lead="Four steps from install to a reported result."
        />
        <NView tag="ol" className={`grid sm:grid-cols-2 lg:grid-cols-4 ${GRID_GAP}`}>
          {STEPS.map((step, index) => (
            <NView tag="li" key={step.title} className={`${CARD} ${CARD_PAD}`}>
              <NText tag="span" className={`mb-4 flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-semibold ${ACCENT_SOFT}`}>
                {index + 1}
              </NText>
              <NText tag="h3" className={`mb-2 ${H4_CARD}`}>{step.title}</NText>
              <NText tag="p" className="text-sm leading-relaxed text-muted">{step.body}</NText>
            </NView>
          ))}
        </NView>
      </Section>

      <Section id="faq" labelledBy="faq-heading">
        <SectionHeader eyebrow="FAQ" id="faq-heading" title="Frequently asked questions" />
        <FaqList faqs={FAQS} />
      </Section>

      <CtaPanel
        title="Drop a game into your app"
        lead="Have access to the private package? Follow the installation guide to render a game and handle its result."
      >
        <Link href="/games/installation" className={BUTTON_PRIMARY}>
          <Package aria-hidden className="mr-2 h-5 w-5" />
          Get started
        </Link>
        <Link href="/games/build-a-game" className={BUTTON_SECONDARY}>
          <Code2 aria-hidden className="mr-2 h-5 w-5" />
          Build a game
        </Link>
        <NView tag="a" href={REPO_URL} target="_blank" rel="noopener noreferrer" className={BUTTON_SECONDARY}>
          <Github aria-hidden className="mr-2 h-5 w-5" />
          View engine source
        </NView>
        <Link href="/games/licensing" className={BUTTON_SECONDARY}>
          Package access and licensing
        </Link>
      </CtaPanel>
    </>
  );
};

export default GamesMain;
