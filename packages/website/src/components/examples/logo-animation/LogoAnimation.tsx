"use client";

import { NView, NText } from 'nayan-ui/components';
import { useEffect, useRef, useState } from "react";
import { Orbit, Pause, Play, RotateCcw } from "@/design/Icons";
import LiveExample from "@/components/helpers/LiveExample";
import SubHeader from "@/components/helpers/SubHeader";
import { LOGOS, type LogoId } from "./logos";
import { BUTTON_SMALL } from "@/design/system";

type Logo = (typeof LOGOS)[number];

function LogoStage({ logo }: { logo: Logo }) {
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [replay, setReplay] = useState(0);
  const [rotateView, setRotateView] = useState(false);
  const [viewReset, setViewReset] = useState(0);
  const [frameReady, setFrameReady] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const preview = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const onChange = () => setPlaying(!preference.matches);
    preference.addEventListener("change", onChange);
    return () => preference.removeEventListener("change", onChange);
  }, [logo.id]);

  useEffect(() => {
    if (!preview.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.isIntersecting);
      },
      { rootMargin: "100px 0px" },
    );
    observer.observe(preview.current);
    return () => {
      observer.disconnect();
      setActive(false);
    };
  }, []);

  useEffect(() => {
    const sendControls = () =>
      frame.current?.contentWindow?.postMessage(
        {
          type: "logo-controls",
          logo: logo.id,
          playing,
          speed,
          replay,
          rotateView,
          viewReset,
          rendering: active,
          background: preview.current
            ? getComputedStyle(preview.current).backgroundColor
            : getComputedStyle(document.body).backgroundColor,
        },
        window.location.origin,
      );
    const ready = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin)
        return;
      if (event.data?.type === "logo-ready") sendControls();
      if (event.data?.type === "logo-rendered") {
        setFrameReady(true);
        setPreviewError("");
      }
      if (event.data?.type === "logo-error") setPreviewError(event.data.message);
    };
    window.addEventListener("message", ready);
    const themeObserver = new MutationObserver(sendControls);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    sendControls();
    return () => {
      window.removeEventListener("message", ready);
      themeObserver.disconnect();
    };
  }, [active, playing, speed, replay, rotateView, viewReset, logo.id]);

  return (
    <NView tag="div" className="min-w-0">
      {previewError && (
        <NText tag="p" role="alert" className="px-4 py-2 text-sm text-danger">{previewError}</NText>
      )}
      <NView tag="div"
        id={`${logo.id}-preview`}
        ref={preview}
        aria-label={`${logo.name} logo animation`}
        className="relative h-[300px] bg-background"
      >
        {active && !frameReady && !previewError ? (
          <NView tag="div"
            role="status"
            className="absolute inset-0 flex items-center justify-center text-sm text-muted"
          >
            Loading Nayan Game Engine…
          </NView>
        ) : null}
        <NView tag="iframe"
          ref={frame}
          src="/logo-preview/player"
          title={`${logo.name} animated preview`}
          className={`relative h-full w-full border-0 ${frameReady ? "opacity-100" : "opacity-0"}`}
        />
      </NView>
      <NView tag="div" className="flex flex-wrap items-center gap-3 border-t border-default p-4">
        <NView tag="button" type="button" className={BUTTON_SMALL} onClick={() => setPlaying(!playing)}>
          {playing ? (
            <Pause aria-hidden className="mr-2 h-4 w-4" />
          ) : (
            <Play aria-hidden className="mr-2 h-4 w-4" />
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
          <RotateCcw aria-hidden className="mr-2 h-4 w-4" /> Replay
        </NView>
        <NView tag="button"
          type="button"
          aria-pressed={rotateView}
          aria-controls={`${logo.id}-preview`}
          disabled={!frameReady}
          title="Drag the preview to look around the 3D logo"
          className={`${BUTTON_SMALL} ${rotateView ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" : ""}`}
          onClick={() => setRotateView((value) => !value)}
        >
          <Orbit aria-hidden className="mr-2 h-4 w-4" /> Rotate view
        </NView>
        {rotateView ? (
          <>
            <NView tag="button"
              type="button"
              className={BUTTON_SMALL}
              onClick={() => setViewReset((value) => value + 1)}
            >
              Front view
            </NView>
            <NText tag="span" className="text-xs text-muted">Drag or use arrow keys. Home resets.</NText>
          </>
        ) : null}
        <NView tag="label" className="ml-auto flex items-center gap-2 text-sm text-muted">
          Speed
          <NView<'select'> tag="select"
            aria-label={`${logo.name} animation speed`}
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
    </NView>
  );
}

export default function LogoAnimation({ sources }: { sources: Record<LogoId, string> }) {
  const [first, ...remaining] = LOGOS;
  const example = (logo: Logo) => ({
    title: logo.name,
    source: sources[logo.id],
    note: logo.description,
    render: <LogoStage logo={logo} />,
    host: true,
    fillViewport: true
  });
  return (
    <SubHeader title="Live examples" id="logo-stage">
      <LiveExample
        previewPath="/game-engine/examples/logo-animation"
        examples={[example(first), ...remaining.map(example)]}
      />
    </SubHeader>
  );
}
