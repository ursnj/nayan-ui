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
    piece(Outline.fromSVG("M0 -1.2 H-.4 A.4 .4 0 0 0 -.4 -.4 H0 Z"), "#F24E1E"),
    piece(Outline.fromSVG("M0 -1.2 H.4 A.4 .4 0 0 1 .4 -.4 H0 Z"), "#FF7262"),
    piece(Outline.fromSVG("M0 -.4 H-.4 A.4 .4 0 0 0 -.4 .4 H0 Z"), "#A259FF"),
    piece(new Outline().addPolygon(circle(0.4, 0, 0.4)), "#1ABCFE"),
    piece(Outline.fromSVG("M0 .4 H-.4 A.4 .4 0 1 0 0 .8 Z"), "#0ACF83"),
  ];
}

// Five modules drop into their slots with a gentle snap and bounce.
export function drawLogo(world: World, entities: Entity[], pieces: Piece[], time: number) {
  const phase = time % 8;
  const smooth = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  const progress = (delay: number, duration: number) =>
    smooth((phase - 0.1 - delay) / duration) * (1 - smooth((phase - 6.1 - delay * 0.25) / 0.9));
  entities.forEach((entity, index) => {
    const part = pieces[index];
    const p = progress(index * 0.16, 0.95);
    const snap = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
    world.set(entity, {
      position: [part.x, part.y + (1 - snap) * 1.1, part.z + (1 - p) * 0.75],
      scale: Math.max(0.001, snap),
    });
  });
}
