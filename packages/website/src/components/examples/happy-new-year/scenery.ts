import {
  createShape,
  FieldGraph,
  generateMesh,
  loadFont,
  quat,
  warmUpEngine,
  type Font,
  type Model,
  type MutableQuat,
  type Vec3,
  type World
} from 'nayan-ui/games';
import { createModel } from 'nayan-ui/modeling';
import { Outline } from '../logo-animation/Outline';
import { piece } from '../logo-animation/scultaAssets';
import { createFireworks, showDuration } from './fireworks';

export const skyColor = '#090a20';
const greeting = 'HAPPY NEW YEAR';
const foil = ['#ff5aab', '#5de8ff', '#ffce74', '#ae8bff', '#72f7c2'];
const digitPaths = [
  'M0.08 0.92C0.08 0.34 0.52 0.05 1.15 0.05C1.82 0.05 2.24 0.42 2.24 0.99C2.24 1.43 1.98 1.73 1.53 2.07L0.97 2.5H2.25V3.0H0.09V2.49L1.32 1.45C1.59 1.22 1.66 1.09 1.66 0.92C1.66 0.71 1.47 0.59 1.15 0.59C0.84 0.59 0.66 0.72 0.65 0.99Z',
  'M1.16 0.03C1.94 0.03 2.29 0.59 2.29 1.53C2.29 2.47 1.94 3.04 1.16 3.04C0.38 3.04 0.03 2.47 0.03 1.53C0.03 0.59 0.38 0.03 1.16 0.03Z M1.16 0.57C0.77 0.57 0.65 0.89 0.65 1.53C0.65 2.17 0.77 2.49 1.16 2.49C1.55 2.49 1.67 2.17 1.67 1.53C1.67 0.89 1.55 0.57 1.16 0.57Z',
  'M0.02 0.08H2.2V0.57L1.03 3H0.36L1.55 0.63H0.02Z'
];

const enamel = [
  ['(0.78,0.13,0.41)', '(1,0.32,0.59)', '(1,0.81,0.86)'],
  ['(0.035,0.48,0.91)', '(0.24,0.81,1)', '(0.77,1,1)'],
  ['(0.85,0.32,0.055)', '(1,0.67,0.23)', '(1,0.96,0.68)'],
  ['(0.42,0.17,0.9)', '(0.69,0.38,1)', '(0.93,0.83,1)']
];

export type SceneAssets = { font: Font; numerals: Model[]; star: Model; arcs: Model[]; sky: Model; deck: Model };
let assets: Promise<SceneAssets> | undefined;

function buildSky() {
  const fields = new FieldGraph();
  const u = fields.input('u');
  const v = fields.input('v');
  const x = fields.mul(fields.sub(u, 0.5), 52);
  const y = fields.mul(fields.sub(v, 0.5), 34);
  const halo = (cx: number, cy: number, sx: number, sy: number) =>
    fields.exp(fields.neg(fields.add(fields.square(fields.div(fields.sub(x, cx), sx)), fields.square(fields.div(fields.sub(y, cy), sy)))));
  const violet = halo(-6.2, 0.65, 7.5, 3.6);
  const blue = halo(6.1, 1.9, 7.4, 4.6);
  const horizon = halo(0, -3.95, 14, 2.45);

  const position = [fields.output('x', x), fields.output('y', y), fields.output('depth', -10.5)] as const;
  const normal = [fields.output('zero', 0), 'zero', fields.output('one', 1)] as const;
  const uv = [fields.output('u', u), fields.output('v', v)] as const;
  const color = [
    fields.output('red', fields.sum(0.012, fields.mul(violet, 0.27), fields.mul(horizon, 0.19))),
    fields.output('green', fields.sum(0.017, fields.mul(blue, 0.23), fields.mul(horizon, 0.1))),
    fields.output('blue', fields.sum(0.065, fields.mul(blue, 0.4), fields.mul(violet, 0.3), fields.mul(horizon, 0.34)))
  ] as const;
  return createShape(generateMesh({ fields, parts: [{ kind: 'surface', rows: 28, cols: 48, position, normal, uv, color, double: true }] }), {
    center: false
  });
}

function makeDigit(index: number) {
  const path = digitPaths[[0, 1, 0, 2][index]!]!;
  const [deep, middle, pale] = enamel[index]!;
  const outline = piece(Outline.fromSVG(path), '#fff', 0, 0.115, 4).recipe;
  const shape = outline.replace('part = ', '').replace(' | rot(90,0,0)', '');
  return createModel(
    `def mix(a,b,t) = (lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))
def enamel(p) = mix(mix(${deep},${middle},smoothstep(-1.45,0.95,p[1])),${pale},0.6*smoothstep(0.15,1.51,p[1])*smoothstep(-0.12,0.19,p[2]))
part = ${shape} | vcolor(fn=enamel) | scale(1,1,1.72) | rot(90,0,0)`,
    { center: false, shine: 0.9 }
  );
}

function makeArc(index: number) {
  const path = Array.from({ length: 68 }, (_, step) => {
    const angle = -0.47 + (3.86 * step) / 67;
    const x = Math.cos(angle) * (6.02 + index * 0.39);
    const z = -2.5 - Math.cos(angle + index * 0.28) * (0.73 + index * 0.18);
    const y = Math.sin(angle) * (3.2 + index * 0.32) + 0.18;
    return [x, -z, y];
  });
  return createModel(`arc = sweep(circle2d(${index === 1 ? 0.039 : 0.023},segs=7),${JSON.stringify(path)}) | smooth(65)`, {
    center: false,
    shine: 0.76
  });
}

export function loadAssets() {
  assets ??= warmUpEngine()
    .then(async () => {
      const sky = buildSky();
      const numerals = Promise.all([0, 1, 2, 3].map(makeDigit));
      const arcs = Promise.all([0, 1, 2].map(makeArc));
      const star = createModel(piece(new Outline().addStar(0, 0, 0.58, 0.16, 4), '#fff', 0, 0.035).recipe, { center: false, shine: 0.9 });
      const deck = createModel(
        `def enamel(p) = (0.064+0.095*smoothstep(-0.28,0.1,p[2]),0.049+0.085*smoothstep(-0.28,0.1,p[2]),0.17+0.22*smoothstep(-0.28,0.1,p[2]))
deck = revolve([(0,-0.28),(0.88,-0.28),(0.99,-0.18),(1,-0.07),(0.974,0.018),(0.936,0.062),(0,0.062)],segs=96) | smooth(48) | vcolor(fn=enamel)`,
        { center: false, shine: 0.8 }
      );
      const font = loadFont('/playground/fonts/Inter-SemiBold.ttf', { chars: greeting, depth: 0.23 });
      const [builtNumerals, builtArcs, builtStar, builtDeck, builtFont] = await Promise.all([numerals, arcs, star, deck, font]);
      return { font: builtFont, numerals: builtNumerals, star: builtStar, arcs: builtArcs, sky, deck: builtDeck };
    })
    .catch((error: unknown) => {
      assets = undefined;
      throw error;
    });
  return assets;
}

function sample(seed: number) {
  const value = Math.sin(seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

export function populate(world: World, { font, numerals, star, arcs, sky, deck }: SceneAssets) {
  const spawn = (options: Parameters<World['spawn']>[0]) => world.spawn({ ...options, pickable: false });
  spawn({ mesh: sky });

  const title = spawn({ text: greeting, font, scale: 0.62, letterSpacing: 0.22, position: [0, 2.22, 0.18], color: '#fff1da' });
  const digits = numerals.map((mesh) => spawn({ mesh, scale: 0.94 }));

  spawn({ mesh: deck, position: [0, -1.65, -0.32], scale: [5.64, 1, 2.23] });
  spawn({ mesh: deck, position: [0, -1.96, -0.32], scale: [5.92, 0.85, 2.48], color: '#7486de' });
  [
    { y: -1.84, size: [11.62, 0.036, 4.79] as Vec3, color: '#9b5bff' },
    { y: -1.675, size: [10.97, 0.03, 4.34] as Vec3, color: '#7deeff' },
    { y: -2.09, size: [11.95, 0.033, 5.02] as Vec3, color: '#d56dbe' }
  ].forEach(({ y, size, color }) => spawn({ mesh: 'cylinder', position: [0, y, -0.32], scale: size, color }));

  for (let i = 0; i < 56; i++) {
    const angle = (i / 56) * Math.PI * 2;
    spawn({
      mesh: 'cube',
      scale: [0.056, 0.09, 0.027],
      position: [5.67 * Math.cos(angle), -1.78, -0.32 + 2.3 * Math.sin(angle)],
      rotation: quat.y(-angle - Math.PI / 2),
      color: foil[i % foil.length]!
    });
  }

  const arcEntities = arcs.map((mesh, index) => spawn({ mesh, color: ['#a58cff', '#fe79ba', '#68defc'][index]! }));
  const jewels = [
    { at: [-5.55, -0.53, 0.32] as Vec3, size: 0.73, color: '#50ffe0' },
    { at: [5.4, -0.56, 0.58] as Vec3, size: 0.72, color: '#ffb251' },
    { at: [-3.98, 2.81, -0.65] as Vec3, size: 0.38, color: '#ffdc98' },
    { at: [3.92, 2.96, -0.82] as Vec3, size: 0.44, color: '#f59dff' },
    { at: [-5.85, 1.26, -1.5] as Vec3, size: 0.29, color: '#cfbbff' },
    { at: [6.05, 1.22, -1.6] as Vec3, size: 0.26, color: '#78ffca' }
  ].map((item) => ({ ...item, entity: spawn({ mesh: star, scale: item.size, color: item.color }) }));

  const stars = Array.from({ length: 96 }, (_, index) => {
    const n = index * 13;
    const mesh = index % 12 === 0 ? star : 'sphere';
    const size = mesh === 'sphere' ? 0.034 + sample(n + 4) * 0.095 : 0.135;
    const entity = spawn({
      mesh,
      scale: size,
      position: [(sample(n + 1) - 0.5) * 26, (sample(n + 2) - 0.39) * 13, -5.6 - sample(n + 3) * 4.6],
      color: ['#61a3ef', '#9a78ff', '#f082c0', '#ffca91'][index % 4]!
    });
    return { entity, size, phase: sample(n + 5) * Math.PI * 2 };
  });

  const confetti = Array.from({ length: 46 }, (_, index) => {
    const n = index * 7;
    const direction = index % 2 ? -1 : 1;
    const entity = spawn({ mesh: 'cube', color: foil[index % foil.length]! });
    return {
      entity,
      x: direction * (3.5 + sample(n + 5) * 3.6),
      y: sample(n + 4) * 8,
      z: -3.4 + sample(n + 6) * 4.8,
      speed: 0.48 + sample(n + 7) * 0.98,
      phase: sample(n + 2) * 6
    };
  });

  return { title, digits, arcEntities, jewels, stars, confetti, fireworks: createFireworks(world) };
}

export function drawScenery(world: World, scene: ReturnType<typeof populate>, time: number, scratch: MutableQuat) {
  const pulse = Math.sin(time * 1.7);
  const finale = Math.max(0, 1 - Math.abs((time % showDuration) - 10.8) / 2.1);
  const batch = world.transforms;
  world.set(scene.title, { position: [0, 2.22 + pulse * 0.025, 0.18] });

  scene.digits.forEach((entity, index) => {
    const phase = time * 1.57 - index * 0.76;
    const float = Math.sin(phase);
    const spread = index - 1.5;
    quat.fromEuler(-0.02 + float * 0.06, -spread * 0.075 + Math.cos(phase) * 0.11, -spread * 0.032 + float * 0.026, scratch);
    batch.transform(entity, spread * 2.25, 0.18 + float * 0.11 + finale * 0.13, 0.55 - Math.abs(spread) * 0.15, ...scratch);
  });
  scene.arcEntities.forEach((entity, index) => {
    quat.fromEuler(
      0.012 * Math.sin(time * 0.64 + index),
      0.04 * Math.cos(time * 0.49 + index),
      (index - 1) * 0.04 + 0.07 * Math.sin(time * 0.42 + index),
      scratch
    );
    batch.rotation(entity, ...scratch);
  });
  scene.jewels.forEach(({ entity, at }, index) => {
    quat.fromEuler(0.33 + time * 0.22, time * (index % 2 ? -0.53 : 0.52) - index * 0.1, 0.14 + time * 0.26, scratch);
    batch.transform(entity, at[0], at[1] + 0.25 * Math.sin(time * 1.32 + index), at[2], ...scratch);
  });
  scene.stars.forEach(({ entity, size, phase }, index) => {
    batch.scale(entity, size * (0.76 + 0.24 * Math.sin(time * (1.27 + (index % 5) * 0.19) + phase)));
  });
  scene.confetti.forEach(({ entity, x, y, z, speed, phase }) => {
    const drift = time * speed + phase;
    const altitude = ((((y - time * speed) % 8) + 8) % 8) - 3.5;
    const size = 0.95 + finale * 0.55;
    quat.fromEuler(drift * 2.3, phase + drift * 1.6, drift * 1.24, scratch);
    batch.transform(entity, x + Math.sin(drift) * 0.6, altitude, z + 0.42 * Math.cos(drift), ...scratch);
    batch.scale(entity, size * 0.18, size * 0.065, 0.018);
  });
  scene.fireworks.draw(time);
}
