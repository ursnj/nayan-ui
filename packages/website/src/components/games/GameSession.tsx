"use client";

import { NText, NView } from 'nayan-ui/components';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createKeyboardInput, type KeyboardInputMode } from "nayan-ui";
import {
  DEFAULT_GAME_SETTINGS,
  type GAME_IDS,
  type GameCompletionMetrics,
  type GameSettings,
  loadGameComponent,
} from "nayan-games/services";
import { ArrowLeft, ArrowUpRight, BookOpen, Download, Keyboard, Settings, Smartphone } from "@/design/Icons";
import Link from "@/components/helpers/SiteLink";
import { useTheme } from "@/components/helpers/ThemeProvider";
import { KBD } from "@/design/system";
import { getGameLevel, recordGameWin } from "@/lib/GameProgress";
import { shareGameScreenshot } from "@/lib/GameSharing";
import { resolveSiteGameTheme } from "@/lib/GameTheme";
import GamePopover from "./GamePopover";
import { GAME_TOOLBAR_BUTTON } from "./GameToolbar";

export interface GameSessionProps {
  gameId: GAME_IDS;
  title: string;
  panelOpen: boolean;
  onShowInfo: () => void;
}

/** Keyboard mapping per game, matching Playtura's web player. */
const DRAG_GAMES = new Set([
  "car-racing",
  "bike-racing",
  "penguin-run",
  "treasure-hunt",
  "island-survival",
  "boxing-arena",
  "tank-1990",
  "mob-control",
  "paper-io",
  "space-fighter",
]);
const SWIPE_GAMES = new Set(["game-2048", "snake-3d", "pac-man", "maze-runner", "crossy-road"]);

const PLAYTUA_DOWNLOADS = [
  { store: "App Store", devices: "iPhone and iPad", href: "https://apps.apple.com/US/app/id6753124815" },
  { store: "Google Play", devices: "Android", href: "https://play.google.com/store/apps/details?id=com.worklage.playtura" },
];

/** Below this width the toolbar sits above the scoreboard; above it, beside it. */
const WIDE_LAYOUT = 900;

const Key = ({ children }: { children: string }) => <NText tag="kbd" className={KBD}>{children}</NText>;

const GameSession = memo(function GameSession({
  gameId,
  title,
  panelOpen,
  onShowInfo,
}: GameSessionProps) {
  const Game = useMemo(() => loadGameComponent(gameId), [gameId]);
  const { theme, setTheme } = useTheme();
  const siteTheme = theme;
  const [settings, setSettings] = useState<GameSettings>(() => ({
    ...DEFAULT_GAME_SETTINGS,
    theme: siteTheme,
  }));
  // Configures the games' light/dark palettes from the site tokens before the first game renders.
  resolveSiteGameTheme(settings.theme ?? siteTheme);

  // Site theme → game theme (e.g. the header's theme toggle).
  useEffect(() => {
    setSettings((current) =>
      current.theme === siteTheme ? current : { ...current, theme: siteTheme },
    );
  }, [siteTheme]);

  const surface = useRef<HTMLDivElement>(null);
  const [showKeys, setShowKeys] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [level, setLevel] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const refreshLevel = async () => {
      const next = await getGameLevel(gameId).catch(() => 1);
      if (active) setLevel((current) => Math.max(current ?? 1, next));
    };
    void refreshLevel();
    window.addEventListener("focus", refreshLevel);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshLevel);
    };
  }, [gameId]);

  const finishGame = useCallback(async ({ status }: GameCompletionMetrics) => {
    if (status !== "win") return;
    try {
      const next = await recordGameWin(gameId);
      setLevel((current) => Math.max(current ?? 1, next));
    } catch {
      setLevel((current) => (current ?? 1) + 1);
    }
  }, [gameId]);

  // Share a screenshot of the game, as Playtua's web player does: from the HUD's share button and the
  // game-over card. The game pauses once the frame is captured, until the share sheet closes.
  const sharing = useRef(false);
  const [sharePaused, setSharePaused] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const shareGame = useCallback(async () => {
    if (sharing.current || !surface.current) return;
    sharing.current = true;
    setShareStatus("Preparing screenshot…");
    try {
      setShareStatus(
        await shareGameScreenshot(surface.current, gameId, title, () => setSharePaused(true)),
      );
    } catch (error) {
      setShareStatus(error instanceof Error ? error.message : "Unable to share. Please try again.");
    } finally {
      sharing.current = false;
      setSharePaused(false);
    }
  }, [gameId, title]);
  useEffect(() => {
    if (!shareStatus || shareStatus === "Preparing screenshot…") return;
    const timer = window.setTimeout(() => setShareStatus(null), 5000);
    return () => window.clearTimeout(timer);
  }, [shareStatus]);

  const paused = panelOpen || showDownload || showKeys || sharePaused;
  const settingsOpen = settings.isVisible;

  const focusSurface = useCallback(() => {
    requestAnimationFrame(() => surface.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!paused && !settingsOpen) focusSurface();
  }, [paused, settingsOpen, focusSurface]);

  const keyboardMode: KeyboardInputMode = DRAG_GAMES.has(gameId)
    ? "drag"
    : SWIPE_GAMES.has(gameId)
      ? "swipe"
      : "pointer";

  useEffect(() => {
    const element = surface.current;
    if (!element || settingsOpen || paused) return;
    const keyboard = createKeyboardInput(element, {
      mode: keyboardMode,
      enabled: () => {
        const bounds = element.getBoundingClientRect();
        return bounds.bottom > 0 && bounds.top < window.innerHeight;
      },
      // The shared HUD's Start / Stop button, bottom-centre of the surface.
      primary: () => ({ x: element.clientWidth / 2, y: element.clientHeight - 47 }),
    });
    return () => keyboard.dispose();
  }, [keyboardMode, settingsOpen, paused]);

  const toolbar = useRef<HTMLDivElement>(null);
  const settingsTrigger = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState(64);

  useEffect(() => {
    const element = toolbar.current;
    const host = surface.current;
    if (!element || !host) return;
    const layout = () => {
      const bar = element.getBoundingClientRect();
      const origin = host.getBoundingClientRect().top;
      // Phones: the scoreboard sits under the toolbar. Wide screens: beside it, on the same row.
      setOffset(bar.width < WIDE_LAYOUT ? bar.bottom - origin : Math.max(0, bar.top - origin - 15));
      const trigger = settingsTrigger.current?.getBoundingClientRect();
      if (trigger)
        setSettings((current) => {
          const anchor = {
            top: trigger.bottom + 10,
            right: Math.max(12, window.innerWidth - trigger.right),
          };
          return current.anchor?.top === anchor.top && current.anchor.right === anchor.right
            ? current
            : { ...current, anchor };
        });
    };
    const observer = new ResizeObserver(layout);
    observer.observe(element);
    observer.observe(host);
    window.addEventListener("resize", layout);
    layout();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", layout);
    };
  }, []);

  // Game theme → site theme: the settings modal's theme switch restyles the whole site.
  const changeSettings = useCallback(
    (next: GameSettings) => {
      flushSync(() => {
        setSettings(next);
        if (next.theme) setTheme(next.theme);
      });
      if (!next.isVisible) focusSurface();
    },
    [setTheme, focusSurface],
  );

  return (
    <NView tag="div" className="relative flex h-full w-full overflow-hidden">
      {/* The packaged loader needs a full-height, transparent surface inside its web animation wrapper. */}
      <NView tag="div"
        ref={surface}
        tabIndex={0}
        className="nyn-game-surface [&_[data-testid=game-loading]]:h-full [&_[data-testid=game-loading]]:bg-transparent! [&_[data-engine-keyboard-cursor]]:invisible [touch-action:none] [-webkit-user-select:none] [user-select:none] [-webkit-tap-highlight-color:transparent] relative flex h-full w-full overflow-hidden outline-none"
        aria-label={`${title} game`}
      >
        {Game ? (
          <Game
            settings={{
              ...settings,
              offset,
              paused,
              theme: settings.theme ?? siteTheme,
            }}
            onEndGame={finishGame}
            onSettingsChange={changeSettings}
            onShare={shareGame}
            onShareScreenshot={shareGame}
          />
        ) : (
          <NText tag="p" role="alert" className="m-auto text-muted">
            This game is unavailable.
          </NText>
        )}
      </NView>

      <NView tag="div"
        ref={toolbar}
        className="pointer-events-none absolute inset-x-0 z-10 flex h-11 items-center justify-between gap-1.5 max-[360px]:h-[60px] sm:gap-3 min-[900px]:h-[68px]"
        style={{
          top: 15,
          paddingLeft: "max(16px, env(safe-area-inset-left))",
          paddingRight: "max(16px, env(safe-area-inset-right))",
        }}
      >
        <NView tag="div" className="flex min-w-0 items-center gap-1.5 sm:gap-3 min-[900px]:max-w-[calc(50vw-17rem)]">
          <Link
            href="/games"
            aria-label="All games"
            title="All games"
            className={GAME_TOOLBAR_BUTTON}
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <NView tag="div"
            className="pointer-events-auto min-w-0 [text-shadow:0_1px_6px_var(--background)]"
            title={level === null ? title : `${title}, Level ${level}`}
          >
            <NText tag="span" className="line-clamp-2 wrap-anywhere text-[13px] leading-[14px] font-semibold text-foreground max-[360px]:line-clamp-3 sm:text-base sm:leading-tight">
              {title}
            </NText>
            <NText tag="span" className="block min-h-3.5 truncate text-[11px] leading-tight font-semibold text-muted sm:text-xs" aria-live="polite">
              {level === null ? "" : `Level ${level}`}
            </NText>
          </NView>
        </NView>
        <NView tag="div" className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NView tag="button"
            type="button"
            onClick={onShowInfo}
            aria-haspopup="dialog"
            aria-expanded={panelOpen}
            aria-label="Game rules and tips"
            title="Game rules and tips"
            className={GAME_TOOLBAR_BUTTON}
          >
            <BookOpen size={20} aria-hidden="true" />
          </NView>
          <GamePopover
            title="Download Playtua"
            icon={<Download size={20} aria-hidden="true" />}
            onOpenChange={setShowDownload}
          >
            <NText tag="p">Play offline with the Playtua app.</NText>
            <NView tag="ul" className="mt-3 grid gap-2">
              {PLAYTUA_DOWNLOADS.map(({ store, devices, href }) => (
                <NView tag="li" key={store}>
                  <Link
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 text-foreground transition-colors hover:border-accent/40 hover:bg-surface-secondary"
                  >
                    <Smartphone size={18} aria-hidden="true" className="shrink-0 text-accent" />
                    <NText tag="span" className="min-w-0 flex-1">
                      <NText tag="span" className="block font-semibold">{store}</NText>
                      <NText tag="span" className="block text-xs text-muted">{devices}</NText>
                    </NText>
                    <ArrowUpRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
                  </Link>
                </NView>
              ))}
            </NView>
          </GamePopover>
          <GamePopover
            title="Keyboard controls"
            icon={<Keyboard size={20} aria-hidden="true" />}
            onOpenChange={setShowKeys}
          >
            <NView tag="ul" className="space-y-2.5">
              <NView tag="li">
                <Key>←</Key> <Key>↑</Key> <Key>→</Key> <Key>↓</Key> or <Key>W</Key> <Key>A</Key>{" "}
                <Key>S</Key> <Key>D</Key>
                <NText tag="span" className="mt-1 block">
                  {keyboardMode === "pointer"
                    ? "Move the cursor."
                    : keyboardMode === "swipe"
                      ? "Move."
                      : "Move or steer."}
                </NText>
              </NView>
              {keyboardMode !== "swipe" && (
                <NView tag="li">
                  <Key>Space</Key>
                  <NText tag="span" className="mt-1 block">
                    {keyboardMode === "pointer"
                      ? "Select. Hold Space while moving to drag."
                      : "Tap."}
                  </NText>
                </NView>
              )}
              <NView tag="li">
                <Key>Enter</Key>
                <NText tag="span" className="mt-1 block">Start, stop or play again.</NText>
              </NView>
            </NView>
            <NText tag="p" className="mt-4 border-t border-default pt-3 text-xs">Mouse and touch work too.</NText>
          </GamePopover>
          <NView tag="button"
            ref={settingsTrigger}
            type="button"
            className={GAME_TOOLBAR_BUTTON}
            aria-label="Game settings"
            title="Game settings"
            aria-haspopup="dialog"
            aria-expanded={settings.isVisible}
            onClick={() => setSettings((current) => ({ ...current, isVisible: true }))}
          >
            <Settings size={20} aria-hidden="true" />
          </NView>
        </NView>
      </NView>

      {shareStatus && (
        <NText tag="p"
          role="status"
          className="pointer-events-none absolute bottom-24 left-1/2 z-20 w-max max-w-[calc(100%-32px)] -translate-x-1/2 rounded-xl border border-default bg-surface px-4 py-3 text-center text-sm text-foreground shadow-lg"
        >
          {shareStatus}
        </NText>
      )}
    </NView>
  );
});

export default GameSession;
