'use client';

import { NView } from 'nayan-ui/components';
import { useEffect, useRef, useState } from 'react';
import { GameView, useWorld, type Camera, type Entity, type World } from 'nayan-ui/games';
import { loadLogoParts, type LogoPart, type Piece } from './scultaAssets';

export type DrawLogo = (world: World, entities: Entity[], pieces: Piece[], time: number, surface?: HTMLDivElement | null) => void;
type ArtworkPose = { opacity: number; transform?: string };
export type LogoArtwork = {
  src: string;
  alt: string;
  frame: (time: number) => ArtworkPose;
  layers: readonly { clipPath: string; origin: string; background?: string; frame: (time: number) => ArtworkPose }[];
};

export type LogoSceneControls = {
  background?: string;
  playing?: boolean;
  rendering?: boolean;
  speed?: number;
  replay?: number;
  rotateView?: boolean;
  viewReset?: number;
  onReady?: () => void;
  onError?: (message: string) => void;
};

type PreparedLogo = { makeParts: () => LogoPart[]; pieces: Piece[] };
type VisibleLogo = { prepared: PreparedLogo; entities: Entity[]; elapsed: number | null; replay: number; presented: boolean };

export function LogoScene({
  makeParts,
  draw,
  artwork,
  background = '#0B1020',
  playing = true,
  rendering = true,
  speed = 1,
  replay = 0,
  rotateView = false,
  viewReset = 0,
  onReady,
  onError
}: LogoSceneControls & { makeParts: () => LogoPart[]; draw: DrawLogo; artwork?: LogoArtwork }) {
  const [prepared, setPrepared] = useState<PreparedLogo>();
  const [failure, setFailure] = useState('');
  const visible = useRef<VisibleLogo | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const artworkStage = useRef<HTMLDivElement>(null);
  const artworkImage = useRef<HTMLImageElement>(null);
  const camera = useRef<Camera>({ eye: [0, 0, 6.5], target: [0, 0, 0], fov: 0.8 }).current;
  const orbit = useRef({ yaw: 0, pitch: 0 });
  const dragStart = useRef({ yaw: 0, pitch: 0 });
  const errorCallback = useRef(onError);
  errorCallback.current = onError;

  function report(cause: Error) {
    const message = cause.message || 'The 3D preview could not start.';
    setFailure(message);
    errorCallback.current?.(message);
  }

  useEffect(() => {
    let active = true;
    setFailure('');
    void loadLogoParts(makeParts).then(
      (pieces) => {
        if (active) setPrepared({ makeParts, pieces });
      },
      (error: unknown) => {
        if (active) report(new Error(`Sculta could not build this logo. ${error instanceof Error ? error.message : String(error)}`));
      }
    );
    return () => {
      active = false;
    };
  }, [makeParts]);

  useEffect(() => {
    orbit.current = { yaw: 0, pitch: 0 };
    camera.eye = [0, 0, 6.5];
  }, [makeParts, rotateView, viewReset, camera]);

  const world = useWorld(32, undefined, [], report);
  const active = prepared?.makeParts === makeParts ? prepared : undefined;

  return (
    <NView tag="div" style={{ width: '100%', height: '100%', backgroundColor: background }}>
      {failure && (
        <NView tag="p" role="alert" className="p-4 text-sm text-slate-300">
          {failure}
        </NView>
      )}
      {!onReady && !active && !failure && (
        <NView tag="p" role="status" className="p-4 text-sm text-slate-300">
          Building Sculta meshes…
        </NView>
      )}
      <NView
        tag="div"
        ref={surface}
        role={rotateView ? 'group' : undefined}
        aria-label={rotateView ? 'Rotate logo: drag or use arrow keys; Home returns to front view' : undefined}
        tabIndex={rotateView ? 0 : -1}
        style={{ position: 'relative', containerType: artwork ? 'size' : undefined, width: '100%', height: '100%', cursor: rotateView ? 'grab' : 'default' }}
        onKeyDown={(event) => {
          if (!rotateView) return;
          const angle = orbit.current;
          if (event.key === 'Home') orbit.current = { yaw: 0, pitch: 0 };
          else if (event.key === 'ArrowLeft') angle.yaw -= 0.12;
          else if (event.key === 'ArrowRight') angle.yaw += 0.12;
          else if (event.key === 'ArrowUp') angle.pitch = Math.min(1.25, angle.pitch + 0.12);
          else if (event.key === 'ArrowDown') angle.pitch = Math.max(-1.25, angle.pitch - 0.12);
          else return;
          event.preventDefault();
        }}
      >
        {world && (
          <GameView
            source={world}
            camera={camera}
            quality="high"
            adaptQuality={false}
            paused={!rendering}
            background={background}
            light={{ direction: [-3, 5, 7], ambient: 0.5, shadows: false }}
            style={{ width: '100%', height: '100%', opacity: artwork ? 'var(--logo-model-opacity, 0)' : undefined }}
            onError={report}
            onDrag={
              rotateView
                ? (event) => {
                    if (event.phase === 'start') dragStart.current = { ...orbit.current };
                    if (event.phase === 'move') {
                      orbit.current = {
                        yaw: dragStart.current.yaw - event.dx * 0.009,
                        pitch: Math.max(-1.25, Math.min(1.25, dragStart.current.pitch + event.dy * 0.009))
                      };
                    }
                  }
                : undefined
            }
            onUpdate={(dt) => {
              if (active !== visible.current?.prepared) {
                visible.current?.entities.forEach((entity) => world.despawn(entity));
                if (surface.current) surface.current.style.clipPath = 'none';
                visible.current = active
                  ? {
                      prepared: active,
                      entities: active.pieces.map((part) => world.spawn({ mesh: part.mesh, color: part.color })),
                      elapsed: playing ? 0 : null,
                      replay,
                      presented: false
                    }
                  : null;
              }
              const group = visible.current;
              if (!group) return;
              const { yaw, pitch } = orbit.current;
              camera.eye = [6.5 * Math.sin(yaw) * Math.cos(pitch), 6.5 * Math.sin(pitch), 6.5 * Math.cos(yaw) * Math.cos(pitch)];
              if (group.replay !== replay) {
                group.elapsed = 0;
                group.replay = replay;
              }
              if (playing) group.elapsed = (group.elapsed ?? 0) + dt * speed;
              const time = group.elapsed ?? 3;
              draw(world, group.entities, group.prepared.pieces, time, surface.current);
              if (artwork && artworkStage.current) {
                const viewAngle = Math.hypot(Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch);
                const modelOpacity = Math.min(1, Math.max(0, (viewAngle - 0.02) / 0.1));
                surface.current?.style.setProperty('--logo-model-opacity', String(modelOpacity));
                artworkStage.current.style.opacity = String(1 - modelOpacity);
                const frames = [artwork.frame, ...artwork.layers.map((layer) => layer.frame)];
                frames.forEach((frame, index) => {
                  const layer = artworkStage.current?.children[index] as HTMLElement | undefined;
                  if (!layer) return;
                  const pose = frame(time);
                  layer.style.opacity = String(pose.opacity);
                  layer.style.transform = pose.transform ?? 'none';
                });
              }
              if (!group.presented && dt > 0 && (!artwork || artworkImage.current?.naturalWidth)) {
                group.presented = true;
                onReady?.();
              }
            }}
          />
        )}
        {artwork && (
          <NView
            tag="div"
            ref={artworkStage}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: 'min(88cqw, 72cqh)',
              aspectRatio: 1,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              opacity: 0
            }}
          >
            <NView<'img'>
              tag="img"
              ref={artworkImage}
              src={artwork.src}
              alt={artwork.alt}
              draggable={false}
              onError={() => report(new Error(`Could not load ${artwork.alt}.`))}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, zIndex: 1 }}
            />
            {artwork.layers.map((layer) => (
              <NView<'img' | 'div'>
                key={layer.clipPath}
                tag={layer.background ? 'div' : 'img'}
                {...(layer.background ? { 'aria-hidden': true } : { src: artwork.src, alt: '', draggable: false })}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0,
                  background: layer.background,
                  clipPath: layer.clipPath,
                  transformOrigin: layer.origin
                }}
              />
            ))}
          </NView>
        )}
      </NView>
    </NView>
  );
}
