import { quat, type Entity, type World } from 'nayan-ui/games';
import type { LogoPart, Piece } from '../scultaAssets';

// Match the inner and outer samples so the cap follows the color sectors.
export function logoParts(): LogoPart[] {
  const outer = 1.15;
  const inner = 0.72;
  const start = Math.asin(0.22 / inner);
  const end = (315 * Math.PI) / 180;
  const steps = 72;
  const polar = (radius: number, angle: number): [number, number] => [radius * Math.cos(angle), -radius * Math.sin(angle)];
  const points: [number, number][] = [];
  const front: number[][] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = start + ((end - start) * i) / steps;
    points.push(polar(outer, angle), polar(inner, angle));
    if (i < steps) front.push([2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2]);
  }

  // Join the right side and crossbar to the first strip segment.
  const bar = [0];
  for (let i = 1; i <= 8; i++) {
    bar.push(points.length);
    points.push(polar(outer, start * (1 - i / 8)));
  }
  for (const corner of [
    [outer, 0.18],
    [0, 0.18],
    [0, -0.22]
  ] as [number, number][]) {
    bar.push(points.length);
    points.push(corner);
  }
  for (let i = 0; i < bar.length - 1; i++) front.push([1, bar[i], bar[i + 1]]);

  const boundary = new Map<string, [number, number]>();
  for (const face of front) {
    for (const [i, a] of face.entries()) {
      const b = face[(i + 1) % face.length];
      if (!boundary.delete(`${b},${a}`)) boundary.set(`${a},${b}`, [a, b]);
    }
  }
  const n = points.length;
  const vertices = [0.24, -0.24].flatMap((z) => points.map(([x, y]) => `(${x.toFixed(7)},${y.toFixed(7)},${z})`));
  const faces = [
    ...front,
    ...front.map((face) => face.map((v) => v + n).reverse()),
    ...[...boundary.values()].map(([a, b]) => [b, a, a + n, b + n])
  ].map((face) => `[${face}]`);
  const recipe = `
blue = (0.259,0.522,0.957)
green = (0.204,0.659,0.325)
yellow = (0.984,0.737,0.020)
red = (0.918,0.263,0.208)
def mix_color(a,b,t) = (lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))
def band(a) = mix_color(blue,green,smoothstep(53,67,a)) if a < 67 else mix_color(green,yellow,smoothstep(133,147,a)) if a < 147 else mix_color(yellow,red,smoothstep(193,207,a)) if a < 207 else red
part = facets([${vertices}],[${faces}]) | smooth(58)
  | vcolor(fn=p -> (blue if p[0] >= 0 and -0.22 <= p[1] <= 0.18 else band((atan2(-p[1],p[0])*180/pi+360)%360)))
  | rot(90,0,0)
`;
  return [{ recipe, color: '#FFFFFF', x: 0, y: 0, z: 0, shine: 0.74 }];
}

// The continuous G rolls gently forward and rises into place as one polished object.
export function drawLogo(world: World, entities: Entity[], pieces: Piece[], time: number) {
  const phase = time % 8;
  const ease = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const p = ease((phase - 0.12) / 1.25) * (1 - ease((phase - 6.35) / 0.85));
  const part = pieces[0];
  world.set(entities[0], {
    position: [part.x, part.y - (1 - p) * 0.3, part.z + (1 - p) * 0.5],
    rotation: quat.y((1 - p) * -0.7),
    scale: p
  });
}
