'use client';

import dynamic from 'next/dynamic';
import { NPress, NText, NView } from 'nayan-ui/components';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MousePointerClick, Pause, Play, RotateCcw, Sparkles } from '@/design/Icons';

const NewYearScene = dynamic(() => import('./NewYearScene'), { ssr: false });
const CONTROL =
  'inline-flex min-h-11 flex-row items-center justify-center gap-1.5 rounded-lg border border-transparent px-2.5 text-[13px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 forced-colors:border-[ButtonText]';
const PLAYBACK_CONTROL = `${CONTROL} text-violet-100 enabled:hover:border-violet-700/60 enabled:hover:bg-violet-950/70`;
const LAUNCH_CONTROL = `${CONTROL} bg-linear-105 from-fuchsia-300 via-violet-300 to-sky-300 text-violet-950 enabled:hover:bg-violet-200 enabled:hover:bg-none disabled:bg-violet-950 disabled:bg-none disabled:text-violet-200`;

export default function HappyNewYear() {
  const stage = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [replay, setReplay] = useState(0);
  const [launch, setLaunch] = useState(0);
  const [error, setError] = useState('');
  const onReady = useCallback(() => setReady(true), []);
  const controlsReady = ready && !error;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPlaying(!preference.matches);
    const pauseForReducedMotion = (event: MediaQueryListEvent) => {
      if (event.matches) setPlaying(false);
    };
    preference.addEventListener('change', pauseForReducedMotion);

    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (stage.current) observer.observe(stage.current);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', pauseForReducedMotion);
    };
  }, []);

  function restart() {
    setReplay((value) => value + 1);
    setPlaying(true);
  }

  return (
    <NView
      tag="section"
      aria-label="Interactive 3D fireworks"
      className="@container overflow-hidden rounded-[1.125rem] border border-violet-800/50 bg-[#140e2b] text-violet-50"
    >
      <NView tag="div" ref={stage} className="relative h-[clamp(22rem,57cqi,38rem)] overflow-hidden bg-[#0d0924]" aria-busy={!ready && !error}>
        {!error && <NewYearScene playing={playing} replay={replay} launch={launch} visible={visible} onReady={onReady} onError={setError} />}
        {!controlsReady && (
          <NView<'img'>
            tag="img"
            src="/examples/happy-new-year-2027.webp"
            className="pointer-events-none absolute inset-0 block size-full object-contain"
            alt=""
            width={1120}
            height={630}
          />
        )}
        {error && (
          <NText
            tag="p"
            className="absolute inset-x-4 bottom-4 m-0 rounded-lg bg-slate-950/90 px-4 py-2.5 text-center text-sm text-violet-50"
            role="status"
          >
            The 3D preview is unavailable.
          </NText>
        )}
      </NView>
      <NView
        tag="div"
        className="flex flex-row flex-wrap items-center justify-center gap-x-4 gap-y-2.5 border-t border-violet-800/50 px-[clamp(0.625rem,2.4cqi,1.35rem)] py-3 @[29rem]:justify-between"
      >
        <NText tag="p" className="m-0 flex flex-row items-center gap-2 text-[13px] text-violet-200">
          <MousePointerClick aria-hidden className="size-4 shrink-0" />
          {error ? '3D fireworks preview' : !ready ? 'Loading the 3D scene…' : playing ? 'Drag to orbit · Tap to launch' : 'Drag to orbit'}
        </NText>
        <NView
          tag="div"
          role="group"
          aria-label="Fireworks controls"
          className="flex flex-row flex-wrap items-center justify-center gap-1.5 @[29rem]:justify-start"
        >
          <NPress type="button" className={PLAYBACK_CONTROL} isDisabled={!controlsReady} onPress={() => setPlaying((value) => !value)}>
            {playing ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
            {playing ? 'Pause' : 'Play'}
          </NPress>
          <NPress type="button" className={PLAYBACK_CONTROL} isDisabled={!controlsReady} onPress={restart}>
            <RotateCcw aria-hidden className="size-4" />
            Replay
          </NPress>
          <NPress type="button" className={LAUNCH_CONTROL} isDisabled={!controlsReady || !playing} onPress={() => setLaunch((value) => value + 1)}>
            <Sparkles aria-hidden className="size-4" />
            Launch firework
          </NPress>
        </NView>
      </NView>
    </NView>
  );
}
