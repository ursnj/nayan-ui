import { toColor, type Entity, type TransformBatch, type Vec3, type World } from 'nayan-ui/games';

const rise = 0.8;
const life = 2.75;
const sparkCount = 52;
export const showDuration = 13.4;

const palettes = [
  ['#ff3e87', '#ff71bd', '#ffd1e3'],
  ['#269aff', '#28f5ff', '#b8fbff'],
  ['#ff8c3b', '#ffc955', '#fff3bc'],
  ['#783dff', '#cc71ff', '#f1c7ff'],
  ['#24d6a3', '#84ffbf', '#e3ffe6']
].map((colors) => colors.map((color) => toColor(color)));

type Firework = {
  position: Vec3;
  time: number;
  palette: number;
  shape: 'peony' | 'ring' | 'willow';
};

type Shell = { sparks: { head: Entity; trail: Entity }[]; rocket: Entity; flare: Entity; visible: boolean };

// Each row reuses one set of particles. Cues in the same row have enough room to fade and relaunch.
const choreography: Firework[][] = [
  [
    { position: [-5.15, 2.6, -1.2], time: -0.47, palette: 0, shape: 'peony' },
    { position: [-3.95, 3.2, -3.9], time: 3.7, palette: 4, shape: 'ring' },
    { position: [-5.1, 2.9, -1.9], time: 8.5, palette: 3, shape: 'ring' }
  ],
  [
    { position: [5.1, 2.8, -1.25], time: -0.62, palette: 1, shape: 'ring' },
    { position: [4.45, 1.7, -1.65], time: 4.65, palette: 2, shape: 'willow' },
    { position: [5.1, 2.9, -1.8], time: 9.0, palette: 1, shape: 'peony' }
  ],
  [
    { position: [0.1, 3.7, -5.2], time: 1.65, palette: 2, shape: 'willow' },
    { position: [0.15, 3.4, -4.4], time: 6.5, palette: 3, shape: 'ring' },
    { position: [0.1, 4.1, -5.5], time: 10.15, palette: 2, shape: 'willow' }
  ],
  [
    { position: [-2.8, 2.7, -4.7], time: 2.55, palette: 3, shape: 'ring' },
    { position: [-3.55, 1.6, -3.1], time: 7.3, palette: 2, shape: 'peony' },
    { position: [-3.5, 2.35, -3.9], time: 11.1, palette: 0, shape: 'willow' }
  ],
  [
    { position: [2.8, 2.7, -4.8], time: 2.85, palette: 0, shape: 'peony' },
    { position: [3.3, 2.5, -3.6], time: 7.8, palette: 4, shape: 'ring' },
    { position: [3.55, 2.35, -4.1], time: 11.6, palette: 4, shape: 'willow' }
  ]
];

const rays = Array.from({ length: sparkCount }, (_, index) => {
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  const z = 1 - (2 * (index + 0.5)) / sparkCount;
  return { x: Math.cos(angle), y: Math.sin(angle), z, ring: Math.sqrt(1 - z * z), speed: 0.68 + ((index * 37) % 71) * 0.006 };
});

function createShell(world: World): Shell {
  const dot = () => world.spawn({ mesh: 'sphere', scale: 0, pickable: false });
  return { sparks: rays.map(() => ({ head: dot(), trail: dot() })), rocket: dot(), flare: dot(), visible: false };
}

function hide(batch: TransformBatch, shell: Shell) {
  if (!shell.visible) return;
  for (const { head, trail } of shell.sparks) {
    batch.scale(head, 0);
    batch.scale(trail, 0);
  }
  batch.scale(shell.rocket, 0);
  batch.scale(shell.flare, 0);
  shell.visible = false;
}

function drawShell(batch: TransformBatch, shell: Shell, cue: Firework, age: number) {
  const [x, y, z] = cue.position;
  const palette = palettes[cue.palette]!;
  shell.visible = true;
  if (age < 0) {
    const progress = 1 + age / rise;
    batch.position(shell.rocket, x - x * (1 - progress) * 0.23, -2.65 + (y + 2.65) * (1 - (1 - progress) ** 1.35), z);
    batch.scale(shell.rocket, 0.042, 0.14 + 0.68 * Math.sin(progress * Math.PI), 0.042);
    batch.color(shell.rocket, 2, 1.6, 0.75, 0.95);
    return;
  }

  batch.scale(shell.rocket, 0);
  const flash = Math.max(0, 1 - age * 3.75);
  const [r0, g0, b0] = palette[2]!;
  batch.position(shell.flare, x, y, z);
  batch.scale(shell.flare, flash * 0.39);
  batch.color(shell.flare, r0 * 2, g0 * 2, b0 * 2, flash);

  const tailTime = Math.max(0, age - (cue.shape === 'willow' ? 0.38 : 0.24));
  const bloom = cue.shape === 'ring' ? 2.19 : 2.6;
  const gravity = cue.shape === 'willow' ? 0.46 : 0.28;
  const reach = (1 - Math.exp(-1.62 * age)) * bloom;
  const tailReach = (1 - Math.exp(-1.62 * tailTime)) * bloom;
  const opacity = (1 - age / life) ** 1.2;
  for (let index = 0; index < sparkCount; index++) {
    const { head, trail } = shell.sparks[index]!;
    const ray = rays[index]!;
    const radial = cue.shape === 'ring' ? 1 : ray.ring;
    const dx = ray.x * radial * ray.speed;
    const dy = ray.y * radial * ray.speed;
    const dz = cue.shape === 'ring' ? 0.46 * ray.x - 0.22 * ray.y : ray.z * ray.speed;
    const headX = x + dx * reach;
    const headY = y + dy * reach - age * age * gravity;
    const headZ = z + dz * reach;
    const tailX = x + dx * tailReach;
    const tailY = y + dy * tailReach - tailTime * tailTime * gravity;
    const tailZ = z + dz * tailReach;
    const tx = headX - tailX;
    const ty = headY - tailY;
    const tz = headZ - tailZ;
    const length = Math.hypot(tx, ty, tz);
    const w = length + tz;
    const q = Math.hypot(tx, ty, w);
    const glitter = 0.64 + 0.36 * Math.sin(age * 23 + index * 2.4) ** 2;
    const [r, g, b] = palette[index % palette.length]!;

    batch.position(head, headX, headY, headZ);
    batch.scale(head, (0.026 + 0.049 * opacity) * (index % 5 === 0 ? 1.37 : 1));
    batch.color(head, 0.31 + r * 1.8, 0.24 + g * 1.8, 0.19 + b * 1.8, opacity * glitter);
    if (q > 0.0001) {
      batch.transform(trail, (headX + tailX) / 2, (headY + tailY) / 2, (headZ + tailZ) / 2, -ty / q, tx / q, 0, w / q);
      batch.scale(trail, 0.015 + 0.031 * opacity, 0.015 + 0.031 * opacity, length);
      batch.color(trail, r * 1.52, g * 1.52, b * 1.52, opacity * (0.72 + 0.28 * glitter));
    } else batch.scale(trail, 0);
  }
}

export function createFireworks(world: World) {
  const batch = world.transforms;
  const timed = choreography.map((cues) => ({ cues, shell: createShell(world), previous: undefined as Firework | undefined }));
  const manual = Array.from({ length: 3 }, () => ({ shell: createShell(world), cue: undefined as Firework | undefined }));
  let next = 0;
  const ageFor = (time: number, cue: Firework) => {
    if (time < showDuration && time < cue.time - rise) return Infinity;
    const elapsed = time - cue.time + rise;
    return (((elapsed % showDuration) + showDuration) % showDuration) - rise;
  };

  return {
    launch(position: Vec3, time: number) {
      const slot = manual[next]!;
      hide(batch, slot.shell);
      slot.cue = { position, time: time + rise, palette: Math.floor(Math.random() * palettes.length), shape: next === 1 ? 'ring' : 'peony' };
      next = (next + 1) % manual.length;
    },
    reset() {
      for (const slot of timed) {
        slot.previous = undefined;
        hide(batch, slot.shell);
      }
      for (const slot of manual) {
        slot.cue = undefined;
        hide(batch, slot.shell);
      }
    },
    draw(time: number) {
      for (const slot of timed) {
        const active = slot.cues.find((cue) => ageFor(time, cue) < life);
        if (slot.previous !== active) {
          hide(batch, slot.shell);
          slot.previous = active;
        }
        if (active) drawShell(batch, slot.shell, active, ageFor(time, active));
      }
      for (const slot of manual) {
        if (!slot.cue) continue;
        const age = time - slot.cue.time;
        if (age < life) drawShell(batch, slot.shell, slot.cue, age);
        else {
          slot.cue = undefined;
          hide(batch, slot.shell);
        }
      }
    }
  };
}
