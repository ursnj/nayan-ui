"use client";

import { NView, NText } from 'nayan-ui/components';
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Pause, Play, RotateCcw } from "@/design/Icons";
import LiveExample from "@/components/helpers/LiveExample";
import SubHeader from "@/components/helpers/SubHeader";
import { BUTTON_SMALL } from "@/design/system";
import { useTheme } from "@/components/helpers/ThemeProvider";
import type { AttachPenguinFace, PenguinAnim, PenguinFaceAction, PenguinMeshes } from "./PenguinScene";
const PenguinScene = dynamic(() => import("./PenguinScene"), {
  ssr: false,
  loading: () => (
    <NView tag="div" className="grid h-full place-items-center text-sm text-muted" role="status">
      Loading the penguin…
    </NView>
  ),
});

const ACTIONS: { id: PenguinAnim; label: string; description: string }[] = [
  {
    id: "idle",
    label: "Idle",
    description: "Breathing, glancing around, and little flipper twitches.",
  },
  {
    id: "walk",
    label: "Walking",
    description: "A gentle waddle with alternating feet and a shifting body.",
  },
  {
    id: "run",
    label: "Running",
    description: "A forward lean, quicker steps, and swinging flippers.",
  },
  {
    id: "jump",
    label: "Jumping",
    description: "Anticipation, take-off, an airborne flap, and a squash on landing.",
  },
  {
    id: "slide",
    label: "Sliding",
    description: "A belly slide with paddling flippers, followed by standing up.",
  },
  {
    id: "punch",
    label: "Punch",
    description: "A right-flipper strike with a wind-up and recovery.",
  },
  {
    id: "jab",
    label: "Jab",
    description: "A quick left-flipper jab with the other flipper guarding.",
  },
  { id: "hit", label: "Hit reaction", description: "A startled recoil, a wobble, and a recovery." },
  {
    id: "dance",
    label: "Dancing",
    description: "A looping victory dance with bouncing feet and waving flippers.",
  },
  {
    id: "dead",
    label: "Dying",
    description: "A dramatic, non-graphic fall that holds its final pose.",
  },
];

export function PenguinPreview({ meshes, attachFace, stageClassName = "h-[260px] sm:h-[300px]" }: {
  meshes?: PenguinMeshes;
  attachFace?: AttachPenguinFace;
  stageClassName?: string;
} = {}) {
  const [action, setAction] = useState<PenguinAnim>("idle");
  const [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1);
  const [replay, setReplay] = useState(0),
    [viewReset, setViewReset] = useState(0);
  const [active, setActive] = useState(true);
  const [faceCue, setFaceCue] = useState<{ action: PenguinFaceAction }>();
  const stage = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const dark = theme === "dark";
  const selected = ACTIONS.find((entry) => entry.id === action)!;
  useEffect(() => {
    setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), {
      rootMargin: "100px",
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  return (
    <NView tag="div" className="space-y-3 p-3">
      <NView tag="div" role="group" aria-label="Choose penguin action" className="flex flex-wrap gap-2">
        {ACTIONS.map((entry) => (
          <NView tag="button"
            key={entry.id}
            type="button"
            aria-pressed={action === entry.id}
            aria-controls="penguin-preview"
            className={`${BUTTON_SMALL} ${action === entry.id ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" : "text-muted"}`}
            onClick={() => {
              setAction(entry.id);
              setReplay((value) => value + 1);
              setPlaying(true);
            }}
          >
            {entry.label}
          </NView>
        ))}
      </NView>
      <NView tag="div">
        <NText tag="p" className="font-semibold text-foreground">{selected.label}</NText>
        <NText tag="p" className="mt-1 text-sm text-muted">{selected.description}</NText>
      </NView>
      <NView tag="div" id="penguin-preview" ref={stage} className={stageClassName}>
        <PenguinScene
          meshes={meshes}
          attachFace={attachFace}
          faceCue={faceCue}
          action={action}
          playing={playing}
          rendering={active}
          speed={speed}
          replay={replay}
          viewReset={viewReset}
          background={dark ? "#101d30" : "#eaf4fb"}
          groundColor={dark ? "#172b43" : "#dbeef7"}
        />
      </NView>
      <NView tag="div" className="flex flex-wrap items-center gap-2">
        <NView tag="button"
          type="button"
          className={BUTTON_SMALL}
          onClick={() => setPlaying((value) => !value)}
        >
          {playing ? (
            <Pause className="mr-2 h-4 w-4" aria-hidden />
          ) : (
            <Play className="mr-2 h-4 w-4" aria-hidden />
          )}
          {playing ? "Pause" : "Play"}
        </NView>
        <NView tag="button"
          type="button"
          className={BUTTON_SMALL}
          onClick={() => {
            setReplay((value) => value + 1);
            setPlaying(true);
          }}
        >
          <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
          Replay
        </NView>
        <NView tag="button"
          type="button"
          className={BUTTON_SMALL}
          onClick={() => setViewReset((value) => value + 1)}
        >
          Reset view
        </NView>
        <NText tag="span" className="text-xs text-muted">Drag or use arrow keys to look around.</NText>
        <NView tag="label" className="ml-auto flex items-center gap-2 text-sm text-muted">
          Speed
          <NView<'select'> tag="select"
            aria-label="Penguin animation speed"
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
            className="rounded-lg border border-default bg-surface px-2 py-1.5 text-foreground"
          >
            <NView tag="option" value={0.5}>0.5×</NView>
            <NView tag="option" value={1}>1×</NView>
            <NView tag="option" value={1.5}>1.5×</NView>
            <NView tag="option" value={2}>2×</NView>
          </NView>
        </NView>
      </NView>
      {attachFace && (
        <NView tag="div" role="group" aria-label="Facial expressions" className="flex flex-wrap gap-2">
          <NView tag="button" type="button" aria-controls="penguin-preview" className={BUTTON_SMALL} onClick={() => setFaceCue({ action: "blink" })}>
            Blink
          </NView>
          <NView tag="button" type="button" aria-controls="penguin-preview" className={BUTTON_SMALL} onClick={() => setFaceCue({ action: "beak" })}>
            Open beak
          </NView>
        </NView>
      )}
      <NText tag="p" className="text-xs leading-relaxed text-muted">
        Idle, walking, running, and dancing loop continuously. The other actions play once and hold
        their final pose.
      </NText>
    </NView>
  );
}

export default function PenguinAnimation({ source }: { source: string }) {
  return (
    <SubHeader title="Live examples" id="penguin-stage">
      <LiveExample
        previewPath="/examples/penguin-animation"
        examples={[{
          title: "Penguin animation",
          source,
          render: <PenguinPreview />,
          host: true,
          fillViewport: true
        }]}
      />
    </SubHeader>
  );
}
