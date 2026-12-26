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
    piece(new Outline().addPolygon(circle(0, 0, 1.2)), "#1DB954"),
    piece(
      Outline.fromSVG(
        "M-.82 -.40 Q0 -.78 .82 -.34 Q.94 -.25 .81 -.15 Q0 -.55 -.75 -.21 Q-.9 -.17 -.82 -.40 Z",
      ),
      "#081C12",
      0.16,
    ),
    piece(
      Outline.fromSVG(
        "M-.70 -.02 Q0 -.32 .70 .04 Q.80 .14 .66 .21 Q0 -.10 -.64 .16 Q-.78 .18 -.70 -.02 Z",
      ),
      "#081C12",
      0.16,
    ),
    piece(
      Outline.fromSVG(
        "M-.58 .34 Q0 .10 .57 .40 Q.65 .48 .53 .55 Q0 .31 -.53 .49 Q-.65 .49 -.58 .34 Z",
      ),
      "#081C12",
      0.16,
    ),
  ];
}

// The green disc opens and sound waves expand from its center, then gently pulse.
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
    const p = progress(index === 0 ? 0 : 0.7 + index * 0.1, index === 0 ? 0.7 : 0.65);
    const pulse = phase > 3.4 && phase < 5.4 ? Math.sin(((phase - 3.4) * Math.PI) / 2) ** 2 : 0;
    if (index === 0) {
      world.set(entity, {
        position: [part.x, part.y, part.z + (1 - p) * 0.45],
        scale: Math.max(0.001, p),
      });
    } else {
      world.set(entity, {
        position: [part.x, part.y + pulse * Math.sin(index * 1.3) * 0.035, part.z + (1 - p) * 0.45],
        scale: [Math.max(0.001, p), Math.max(0.001, p) * (1 + pulse * 0.1 * Math.sin(index)), 1],
      });
    }
  });
}
