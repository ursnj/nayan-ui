'use client';

import { useEffect, useRef, useState } from 'react';
import { NView } from 'nayan-ui/components';
import { GameView, quat, useWorld, type Camera, type Vec3 } from 'nayan-ui/games';
import { drawScenery, loadAssets, populate, skyColor, type SceneAssets } from './scenery';

type Controls = {
  playing: boolean;
  replay: number;
  launch: number;
  visible: boolean;
  onReady: () => void;
  onError: (message: string) => void;
};

function CelebrationWorld({ assets, playing, replay, launch, visible, onReady, onError }: Controls & { assets: SceneAssets }) {
  const viewport = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof populate> | null>(null);
  const camera = useRef<Camera>({ eye: [0, 1.3, 13.8], target: [0, 0.45, 0], fov: 0.66 }).current;
  const playback = useRef({ time: 0, drawnAt: -1, replay, launch, presented: false });
  const orbit = useRef({ yaw: -0.14, pitch: 0.15, startYaw: 0, startPitch: 0 });
  const scratch = useRef(quat.y(0)).current;
  const world = useWorld(
    1240,
    (current) => {
      scene.current = populate(current, assets);
      return () => {
        scene.current = null;
      };
    },
    [assets],
    (error) => onError(error.message)
  );

  function launchAt(position: Vec3) {
    if (playing) scene.current?.fireworks.launch(position, playback.current.time);
  }

  function setOrbit(yaw: number, pitch: number) {
    orbit.current.yaw = Math.max(-0.42, Math.min(0.42, yaw));
    orbit.current.pitch = Math.max(0.02, Math.min(0.32, pitch));
  }

  return (
    <NView
      tag="div"
      className="absolute inset-0 size-full cursor-grab focus-visible:-outline-offset-3 active:cursor-grabbing [&>div]:size-full"
      ref={viewport}
      role="group"
      aria-label="3D celebration. Use the arrow keys to orbit."
      tabIndex={world ? 0 : -1}
      onKeyDown={(event) => {
        const { yaw, pitch } = orbit.current;
        if (event.key === 'ArrowLeft') setOrbit(yaw - 0.08, pitch);
        else if (event.key === 'ArrowRight') setOrbit(yaw + 0.08, pitch);
        else if (event.key === 'ArrowUp') setOrbit(yaw, pitch + 0.06);
        else if (event.key === 'ArrowDown') setOrbit(yaw, pitch - 0.06);
        else return;
        event.preventDefault();
      }}
    >
      {world && (
        <GameView
          source={world}
          camera={camera}
          background={skyColor}
          fog={0.013}
          light={{ direction: [-3, 5, 6], ambient: 0.65, color: [1.23, 1.19, 1.33], shadows: false }}
          paused={!visible}
          quality="high"
          adaptQuality={false}
          onError={(error) => onError(error.message)}
          onDrag={(event) => {
            const view = orbit.current;
            if (event.phase === 'start') {
              view.startYaw = view.yaw;
              view.startPitch = view.pitch;
            } else if (event.phase === 'move') {
              setOrbit(view.startYaw - event.dx * 0.004, view.startPitch + event.dy * 0.004);
            }
          }}
          onTap={(x, y) => {
            const point = world.screenToWorld(x, y, { point: [0, 0, -0.9], normal: [0, 0, 1] });
            if (point) launchAt([point[0], Math.max(-0.4, point[1]), point[2]]);
          }}
          onUpdate={(dt) => {
            const actors = scene.current;
            if (!actors) return;
            const state = playback.current;
            if (replay !== state.replay) {
              state.replay = replay;
              state.time = 0;
              state.drawnAt = -1;
              actors.fireworks.reset();
            }
            if (playing) state.time += Math.min(dt, 0.05);
            const time = state.time;
            if (launch !== state.launch) {
              state.launch = launch;
              launchAt([(launch % 2 ? -1 : 1) * (3.5 + Math.random() * 1.2), 0.9 + Math.random() * 1.7, -1.15]);
            }

            const box = viewport.current;
            const aspect = box && box.clientHeight ? box.clientWidth / box.clientHeight : 1.7;
            const distance = Math.max(13.35, 17.65 / aspect);
            const yaw = orbit.current.yaw + 0.09 * Math.sin(time * 0.48);
            const pitch = orbit.current.pitch;
            camera.eye = [distance * Math.cos(pitch) * Math.sin(yaw), 0.45 + distance * Math.sin(pitch), distance * Math.cos(pitch) * Math.cos(yaw)];

            if (state.drawnAt !== time) {
              drawScenery(world, actors, time, scratch);
              state.drawnAt = time;
            }
            if (!state.presented && dt > 0) {
              state.presented = true;
              onReady();
            }
          }}
        />
      )}
    </NView>
  );
}

export default function NewYearScene(props: Controls) {
  const [assets, setAssets] = useState<SceneAssets>();
  const { onError } = props;
  useEffect(() => {
    let active = true;
    void loadAssets().then(
      (value) => {
        if (active) setAssets(value);
      },
      (error: unknown) => {
        if (active) onError(error instanceof Error ? error.message : String(error));
      }
    );
    return () => {
      active = false;
    };
  }, [onError]);

  return assets ? <CelebrationWorld {...props} assets={assets} /> : null;
}
