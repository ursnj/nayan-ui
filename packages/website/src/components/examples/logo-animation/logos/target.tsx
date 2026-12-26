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
  return [
    piece(new Outline().addPolygon(circle(0, 0, 1.15)).addPolygon(circle(0, 0, 0.76)), "#CC0000"),
    piece(new Outline().addPolygon(circle(0, 0, 0.39)), "#CC0000"),
  ];
}

// The outer ring zooms into focus and the center lands with a small bounce.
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
    const p = progress(index * 0.35, 1.1);
    const landed = 1 + 2.3 * Math.pow(p - 1, 3) + 1.3 * Math.pow(p - 1, 2);
    world.set(entity, {
      position: [part.x, part.y, part.z + (1 - p) * 0.8],
      scale: index === 0 ? 1.7 - p * 0.7 : Math.max(0.001, landed),
    });
  });
}
