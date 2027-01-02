import { quat, type Entity, type World } from "nayan-ui/games";
import { type LogoPart, type Piece } from "../scultaAssets";

type Point = [number, number, number];
type RGB = [number, number, number];

function rgb(hex: string): RGB {
  return [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

function gradient(points: Point[], colors: [string, string, string]): LogoPart {
  const radius = 0.21;
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = (Math.min(...ys) + Math.max(...ys)) / 2;
  const rail = points.map(([px, py]) => `(${px - x},${py - y},0)`);
  const [top, middle, bottom] = colors.map((color) => `(${rgb(color).join(",")})`);
  const paint = `vcolor(axis=y,ramp=[(${-1.175 - y},${bottom}),(${-y},${middle}),(${1.175 - y},${top})]) | rot(90,0,0)`;
  return {
    recipe: `rail = [${rail}]
body = tube(rail,r=${radius},segs=24) | smooth(72) | ${paint}
tips = [sphere(${radius},segs=24,rings=12,at=p) for p in [rail[0],rail[len(rail)-1]]] | smooth(72) | ${paint}`,
    color: "#FFFFFF",
    x,
    y,
    z: 0,
    shine: 0.6,
  };
}

export function logoParts(): LogoPart[] {
  // Match the gradient brackets and slash in public/nayan-ui.png (also public/logo.webp).
  const left: Point[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    left.push([-0.78 - 0.44 * t, 0.72 - 0.44 * t, 0]);
  }
  for (let i = 1; i <= 16; i++) {
    const t = i / 16,
      u = 1 - t;
    left.push([u * u * -1.22 + 2 * u * t * -1.56 + t * t * -1.22, u * u * 0.28 - t * t * 0.28, 0]);
  }
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    left.push([-1.22 + 0.44 * t, -0.28 - 0.44 * t, 0]);
  }
  const slash: Point[] = Array.from({ length: 25 }, (_, i) => [
    0.28 - (i / 24) * 0.56,
    0.96 - (i / 24) * 1.92,
    0,
  ]);
  return [
    gradient(left, ["#00DDED", "#2578FF", "#9600F5"]),
    gradient(slash, ["#00DDEB", "#3157FF", "#9200F5"]),
    gradient(
      left.map(([x, y, z]) => [-x, y, z]),
      ["#FFCC21", "#FF522B", "#EC008F"],
    ),
  ];
}

// Code brackets close around a rising gradient slash to form the site's own mark.
export function drawLogo(world: World, entities: Entity[], pieces: Piece[], time: number) {
  const phase = time % 8;
  const ease = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  entities.forEach((entity, index) => {
    const part = pieces[index],
      delay = index === 1 ? 0.28 : 0;
    const p =
      ease((phase - 0.12 - delay) / 1.1) *
      (1 - ease((phase - 6.3 - Math.max(0, 0.35 - delay * 0.3)) / 0.75));
    const side = index === 0 ? -1 : 1;
    world.set(entity, {
      position: [
        part.x + (index === 1 ? 0 : side * (1 - p) * 0.5),
        part.y - (index === 1 ? (1 - p) * 0.9 : 0),
        part.z + (1 - p) * 0.22,
      ],
      rotation: index === 1 ? quat.z((1 - p) * -0.1) : quat.y(side * (1 - p) * 1.05),
      scale: index === 1 ? [p, p, p] : p,
    });
  });
}
