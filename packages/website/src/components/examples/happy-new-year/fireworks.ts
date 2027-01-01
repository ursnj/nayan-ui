import { toColor, type Entity, type Vec3, type World } from 'nayan-ui/games';

const riseTime = 0.72;
const sparkLife = 2.65;
const showLength = 8.4;
const sparkCount = 56;
const gold = '#ffc970';

const palettes = [
  ['#ff328a', '#ff628f', '#ffb4dc'],
  ['#00e5ff', '#78faff', '#787aff'],
  ['#ffd43b', '#ff773d', '#fff6a2'],
  ['#a365ff', '#fc7dff', '#d8c0ff'],
  ['#17ecad', '#b5ff73', '#6fffe2']
].map((colors) => colors.map((color) => toColor(color)));

const choreography = [
  { position: [-5.15, 2.72, -0.8], time: -0.62, palette: 0, ring: false },
  { position: [4.95, 2.6, -0.9], time: -0.54, palette: 1, ring: true },
  { position: [-0.45, 3.5, -4.5], time: 1.45, palette: 2, ring: true },
  { position: [3.6, 1.0, -3], time: 2.25, palette: 3, ring: false },
  { position: [-4.1, 1.8, -3], time: 3.1, palette: 4, ring: true },
  { position: [4.9, 2.7, -2.2], time: 4.55, palette: 0, ring: false },
  { position: [-5.2, 2.5, -2.4], time: 5.35, palette: 1, ring: false },
  { position: [1.65, 3.6, -4.5], time: 6.2, palette: 3, ring: true }
] satisfies Firework[];

type Firework = { position: Vec3; time: number; palette: number; ring: boolean };
type Shell = { sparks: Entity[]; rocket: Entity; visible: boolean };

const traces = Array.from({ length: sparkCount }, (_, index) => {
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  const z = 1 - (2 * (index + 0.5)) / sparkCount;
  const radial = Math.sqrt(1 - z * z);
  return { x: Math.cos(angle), y: Math.sin(angle), z, radial, speed: 0.72 + ((index * 37) % 71) * 0.005 };
});

function createShell(world: World): Shell {
  const spark = () => world.spawn({ mesh: 'sphere', scale: 0, pickable: false });
  return { sparks: traces.map(spark), rocket: spark(), visible: false };
}

function hide(world: World, shell: Shell) {
  if (!shell.visible) return;
  for (const entity of shell.sparks) world.transforms.scale(entity, 0);
  world.transforms.scale(shell.rocket, 0);
  shell.visible = false;
}

function drawShell(world: World, shell: Shell, firework: Firework, age: number) {
  if (age < -riseTime || age >= sparkLife) {
    hide(world, shell);
    return;
  }

  const batch = world.transforms;
  const [x, y, z] = firework.position;
  shell.visible = true;
  if (age < 0) {
    const progress = 1 + age / riseTime;
    batch.position(shell.rocket, x - x * (1 - progress) * 0.23, -2.7 + (y + 2.7) * (1 - (1 - progress) ** 1.5), z);
    batch.scale(shell.rocket, 0.044, 0.48 * Math.sin(progress * Math.PI) + 0.09, 0.044);
    batch.set(shell.rocket, { color: gold });
    return;
  }

  batch.scale(shell.rocket, 0);
  const reach = (1 - Math.exp(-1.7 * age)) * (firework.ring ? 2.05 : 2.35);
  const drop = age * age * 0.36;
  const fade = (1 - age / sparkLife) ** 1.1;
  const palette = palettes[firework.palette]!;
  for (let index = 0; index < sparkCount; index++) {
    const entity = shell.sparks[index]!;
    const ray = traces[index]!;
    const radial = firework.ring ? 1 : ray.radial;
    const dx = ray.x * radial * ray.speed;
    const dy = ray.y * radial * ray.speed;
    const dz = firework.ring ? 0.4 * ray.x + 0.22 * ray.y : ray.z * ray.speed;
    const velocityY = dy * Math.exp(-1.4 * age) - age * 0.24;
    const length = Math.hypot(dx, velocityY, dz);
    const w = 1 + dz / length;
    const qNorm = Math.hypot(velocityY / length, dx / length, w);
    const flicker = 0.67 + 0.33 * Math.sin(age * 18 + index * 2.4) ** 2;
    const [r, g, b] = palette[index % palette.length]!;
    batch.transform(
      entity,
      x + dx * reach,
      y + dy * reach - drop,
      z + dz * reach,
      -velocityY / (length * qNorm),
      dx / (length * qNorm),
      0,
      w / qNorm
    );
    batch.scale(entity, 0.068 * fade + 0.014, 0.068 * fade + 0.014, (0.11 + 0.39 * Math.exp(-1.45 * age)) * fade);
    batch.color(entity, r * 1.75, g * 1.75, b * 1.75, fade * flicker);
  }
}

export function createFireworks(world: World) {
  const timed = choreography.map(() => createShell(world));
  const manual = Array.from({ length: 3 }, () => ({ shell: createShell(world), firework: null as Firework | null }));
  let next = 0;
  return {
    launch(position: Vec3, time: number) {
      const slot = manual[next]!;
      hide(world, slot.shell);
      slot.firework = { position, time: time + riseTime, palette: Math.floor(Math.random() * palettes.length), ring: next % 2 === 1 };
      next = (next + 1) % manual.length;
    },
    reset() {
      manual.forEach((slot) => {
        slot.firework = null;
        hide(world, slot.shell);
      });
    },
    draw(time: number) {
      choreography.forEach((firework, index) => {
        const elapsed = time - firework.time + riseTime;
        const age = (((elapsed % showLength) + showLength) % showLength) - riseTime;
        drawShell(world, timed[index]!, firework, age);
      });
      for (const { shell, firework } of manual) {
        if (firework) drawShell(world, shell, firework, time - firework.time);
      }
    }
  };
}
