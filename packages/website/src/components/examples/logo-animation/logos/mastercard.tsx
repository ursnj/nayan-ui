import { type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

// Dense contours keep circular silhouettes smooth at high pixel densities.
function circle(cx: number, cy: number, radius: number): [number, number][] {
  return Array.from({ length: 192 }, (_, index) => {
    const angle = (index / 192) * Math.PI * 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });
}

export function logoParts(): LogoPart[] {
  {
    const lens: [number, number][] = [];
    const angle = Math.acos(0.48);
    for (let i = 0; i <= 48; i++) {
      const theta = -angle + (i / 48) * 2 * angle;
      lens.push([-0.48 + Math.cos(theta), Math.sin(theta)]);
    }
    for (let i = 0; i <= 48; i++) {
      const theta = Math.PI - angle + (i / 48) * 2 * angle;
      lens.push([0.48 + Math.cos(theta), Math.sin(theta)]);
    }
    return [
      piece(new Outline().addPolygon(circle(-0.48, 0, 1)), "#EB001B"),
      piece(new Outline().addPolygon(circle(0.48, 0, 1)), "#F79E1B", 0.01),
      piece(new Outline().addPolygon(lens), "#FF5F00", 0.16),
    ];
  }
}

// Two circles slide together and their orange intersection opens between them.
export function drawLogo(world: World, entities: Entity[], pieces: Piece[], time: number) {
  const phase = time % 8;
  const smooth = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  const progress = (delay: number, duration: number) =>
    smooth((phase - 0.1 - delay) / duration) *
    (1 - smooth((phase - 6.1 - Math.max(0, 0.35 - delay * 0.3)) / 0.9));
  entities.forEach((entity, index) => {
    const part = pieces[index];
    const p = progress(index === 2 ? 0.75 : 0, 1.15);
    if (index < 2) {
      world.set(entity, {
        position: [
          part.x + (index === 0 ? -1 : 1) * (1 - p) * 1.3,
          part.y,
          part.z + (1 - p) * 0.55,
        ],
        scale: 0.75 + 0.25 * p,
      });
    } else {
      world.set(entity, {
        position: [part.x, part.y, part.z + (1 - p) * 0.55],
        scale: Math.max(0.001, p),
      });
    }
  });
}
