'use client';

import { useEffect, useRef, useState } from 'react';
import { NView } from 'nayan-ui/components';
import { GameView, loadFont, quat, useWorld, type Camera, type Font, type Model, type Vec3, type World } from 'nayan-ui/games';
import { createModel } from 'nayan-ui/modeling';
import { Outline } from '../logo-animation/Outline';
import { piece } from '../logo-animation/scultaAssets';
import { createFireworks } from './fireworks';

const background = '#0d0924';
const greeting = 'HAPPY NEW YEAR';
const colors = ['#ff459d', '#40daff', '#ffbf38', '#aa68fb', '#47ffb0', '#ff6b56'];
const numeralPaths = [
  'M0.08 0.92C0.08 0.34 0.52 0.05 1.15 0.05C1.82 0.05 2.24 0.42 2.24 0.99C2.24 1.43 1.98 1.73 1.53 2.07L0.97 2.5H2.25V3.0H0.09V2.49L1.32 1.45C1.59 1.22 1.66 1.09 1.66 0.92C1.66 0.71 1.47 0.59 1.15 0.59C0.84 0.59 0.66 0.72 0.65 0.99Z',
  'M1.16 0.03C1.94 0.03 2.29 0.59 2.29 1.53C2.29 2.47 1.94 3.04 1.16 3.04C0.38 3.04 0.03 2.47 0.03 1.53C0.03 0.59 0.38 0.03 1.16 0.03Z M1.16 0.57C0.77 0.57 0.65 0.89 0.65 1.53C0.65 2.17 0.77 2.49 1.16 2.49C1.55 2.49 1.67 2.17 1.67 1.53C1.67 0.89 1.55 0.57 1.16 0.57Z',
  'M0.02 0.08H2.2V0.57L1.03 3H0.36L1.55 0.63H0.02Z'
];

type SceneAssets = { font: Font; numerals: Model[]; star: Model; ring: Model };
type Controls = {
  playing: boolean;
  replay: number;
  launch: number;
  visible: boolean;
  onReady: () => void;
  onError: (message: string) => void;
};

function loadAssets(): Promise<SceneAssets> {
  const make = (outline: Outline, rim: number) => createModel(piece(outline, '#ffffff', 0, rim).recipe, { center: false, shine: 0.72 });
  const numerals = Promise.all(numeralPaths.map((path) => make(Outline.fromSVG(path), 0.09)));
  const star = make(new Outline().addStar(0, 0, 0.68, 0.31), 0.045);
  const ring = createModel('ring = torus(1,0.035,segs=72,rings=12) | smooth(75) | rot(90,0,0)', { shine: 0.7 });
  const font = loadFont('/playground/fonts/Inter-SemiBold.ttf', { chars: greeting, depth: 0.22 });
  return Promise.all([font, numerals, star, ring]).then(([font, numerals, star, ring]) => ({ font, numerals, star, ring }));
}

function sample(seed: number) {
  const value = Math.sin(seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function populate(world: World, { font, numerals, star, ring }: SceneAssets) {
  const spawn = (options: Parameters<World['spawn']>[0]) => world.spawn({ ...options, pickable: false });

  const title = spawn({ text: greeting, font, scale: 0.67, letterSpacing: 0.18, position: [0, 2.25, -0.05], color: '#fff1ba' });
  const digits = [0, 1, 0, 2].map((mesh, index) => spawn({ mesh: numerals[mesh]!, scale: 0.94, color: colors[index]! }));

  const podium = [
    { y: -2.06, scale: [11.6, 0.23, 5.15] as Vec3, color: '#150c43' },
    { y: -1.92, scale: [11.34, 0.12, 5.05] as Vec3, color: '#7a46f4' },
    { y: -1.79, scale: [11.1, 0.21, 4.95] as Vec3, color: '#301067' },
    { y: -1.67, scale: [10.94, 0.09, 4.85] as Vec3, color: '#34bdf3' },
    { y: -1.59, scale: [10.75, 0.13, 4.76] as Vec3, color: '#38216d' }
  ];
  podium.forEach(({ y, scale, color }) => spawn({ mesh: 'cylinder', position: [0, y, -0.25], scale, color }));
  for (let i = 0; i < 25; i++) {
    const angle = (i / 25) * Math.PI * 2;
    spawn({
      mesh: 'sphere',
      scale: 0.1,
      position: [5.52 * Math.cos(angle), -1.79, -0.24 + 2.51 * Math.sin(angle)],
      color: colors[i % colors.length]!
    });
  }

  const rings = [
    spawn({ mesh: ring, position: [0, 0.5, -2.2], scale: [6, 3.4, 0.65], color: '#5132a3' }),
    spawn({ mesh: ring, position: [0, 0.65, -2.7], scale: [6.45, 3.1, 0.72], color: '#86276f' })
  ];
  const ornaments = [
    { at: [-5.67, -0.55, 0.12] as Vec3, size: 0.72, color: '#23e6c7' },
    { at: [5.18, -0.5, 0.65] as Vec3, size: 0.78, color: '#ff9946' },
    { at: [-3.85, 2.94, -0.65] as Vec3, size: 0.37, color: '#ffd862' },
    { at: [3.7, 3.02, -0.63] as Vec3, size: 0.45, color: '#f15fff' },
    { at: [-5.35, 3.34, -2.1] as Vec3, size: 0.29, color: '#a685ff' },
    { at: [5.79, 2.8, -1.6] as Vec3, size: 0.26, color: '#63ffb9' }
  ].map((item) => ({ ...item, entity: spawn({ mesh: star, scale: item.size, color: item.color }) }));

  for (let index = 0; index < 88; index++) {
    const n = index * 7;
    spawn({
      mesh: 'sphere',
      position: [(sample(n + 1) - 0.5) * 29, (sample(n + 2) - 0.42) * 14, -4.9 - sample(n + 3) * 6],
      scale: 0.034 + sample(n + 4) * 0.07,
      color: ['#3b92eb', '#7b50ac', '#bf509c', '#efb479'][index % 4]!
    });
  }
  const confetti = Array.from({ length: 48 }, (_, index) => {
    const n = index * 7;
    const direction = index % 2 ? -1 : 1;
    const x = direction * (2.5 + sample(n + 5) * 5.2);
    const entity = spawn({ mesh: 'cube', scale: [0.16, 0.07, 0.022], color: colors[index % colors.length]! });
    return { entity, x, y: sample(n + 4) * 8, z: -3.5 + sample(n + 6) * 5.7, speed: 0.52 + sample(n + 7) * 0.83, phase: sample(n + 2) * 6 };
  });

  return { title, digits, rings, ornaments, confetti, fireworks: createFireworks(world) };
}

function CelebrationWorld({ assets, playing, replay, launch, visible, onReady, onError }: Controls & { assets: SceneAssets }) {
  const viewport = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof populate> | null>(null);
  const camera = useRef<Camera>({ eye: [0, 1.3, 13.8], target: [0, 0.45, 0], fov: 0.66 }).current;
  const playback = useRef({ time: 0, replay, launch, presented: false });
  const orbit = useRef({ yaw: -0.1, pitch: 0.12, startYaw: 0, startPitch: 0 });
  const scratch = useRef(quat.identity.slice() as ReturnType<typeof quat.y>).current;
  const world = useWorld(
    880,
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
          background={background}
          fog={0.025}
          light={{ direction: [-3, 5, 6], ambient: 0.67, color: [1.25, 1.2, 1.32], shadows: false }}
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

            const batch = world.transforms;
            const float = 0.085 * Math.sin(time * 1.6);
            world.set(actors.title, { position: [0, 2.25 + float * 0.4, -0.05] });
            actors.digits.forEach((digit, index) => {
              const tilt = (index - 1.5) * -0.085;
              const wave = Math.sin(time * 1.9 - index * 0.72);
              quat.fromEuler(-0.03 + wave * 0.07, tilt + wave * 0.13, tilt * 0.38 + wave * 0.035, scratch);
              batch.transform(digit, (index - 1.5) * 2.28, 0.13 + float + wave * 0.08, 0.43 - Math.abs(index - 1.5) * 0.17, ...scratch);
            });
            actors.rings.forEach((entity, index) => {
              quat.fromEuler(0.28 + 0.13 * Math.sin(time * 0.52 + index), 0.14 * Math.cos(time * 0.43 + index), index ? -0.21 : 0.22, scratch);
              batch.rotation(entity, ...scratch);
            });
            actors.ornaments.forEach(({ entity, at }, index) => {
              quat.fromEuler(0.14, time * (index % 2 ? -0.66 : 0.64) + index * 0.14 - 0.2, 0.28 + time * 0.19, scratch);
              batch.transform(entity, at[0], at[1] + 0.22 * Math.sin(time * 1.65 + index), at[2], ...scratch);
            });
            actors.confetti.forEach(({ entity, x, y, z, speed, phase }) => {
              const drift = time * speed + phase;
              const altitude = ((((y - time * speed) % 8) + 8) % 8) - 3.5;
              quat.fromEuler(drift * 2.3, phase + drift * 1.6, drift * 1.24, scratch);
              batch.transform(entity, x + Math.sin(drift) * 0.59, altitude, z + 0.34 * Math.cos(drift), ...scratch);
            });
            actors.fireworks.draw(time);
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
