"use client";

import { NImage, NView, NText } from 'nayan-ui/components';
import dynamic from "next/dynamic";
import type { GameSessionProps } from "./GameSession";

function GameLoader({ gameId, title }: Pick<GameSessionProps, "gameId" | "title">) {
  return (
    <NView tag="div"
      className="nyn-game-loader pointer-events-none absolute inset-0 z-[5] hidden items-center justify-center px-5 py-4 text-center"
      role="progressbar"
      aria-label={`${title}. Loading`}
    >
      <NView tag="div" className="flex min-w-0 max-w-xs flex-col items-center gap-5 [@media(max-height:360px)]:flex-row">
        <NView tag="div" className="flex size-[clamp(4.25rem,25vmin,7.25rem)] shrink-0 items-center justify-center rounded-[1.5rem] border border-accent/25 bg-surface/90 p-1.5 shadow-xl shadow-accent/15">
          <NImage
            src={`/games/${gameId}.png`}
            alt=""
            width={116}
            height={116}
            priority
            className="block h-full w-full rounded-[1.1rem] object-contain"
          />
        </NView>
        <NView tag="div" className="grid min-w-0 justify-items-center gap-2 [text-shadow:0_1px_6px_var(--background)] [@media(max-height:360px)]:justify-items-start [@media(max-height:360px)]:text-left">
          <NText tag="p" className="text-xl font-semibold leading-tight tracking-tight text-balance text-foreground sm:text-2xl">
            {title}
          </NText>
          <NView tag="div" className="mt-1 h-1 w-36 max-w-full overflow-hidden rounded-full bg-accent/20" aria-hidden="true">
            <NView tag="div" className="h-full w-2/5 animate-game-loading rounded-full bg-accent motion-reduce:translate-x-3/4 motion-reduce:animate-none" />
          </NView>
          <NText tag="p" className="text-sm leading-5 text-muted">Loading game…</NText>
        </NView>
      </NView>
    </NView>
  );
}

// The engine needs browser rendering and audio APIs; keep it out of server rendering.
const GameSession = dynamic(() => import("./GameSession"), { ssr: false });

export default function GamePlayer(props: GameSessionProps) {
  return (
    <NView tag="div" className="nyn-game-player h-full">
      <GameSession {...props} />
      <GameLoader gameId={props.gameId} title={props.title} />
    </NView>
  );
}
