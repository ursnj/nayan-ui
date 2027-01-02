import { type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    piece(
      Outline.fromSVG(
        "M-1.35 -.15 C-1.65 .7 -1.08 .72 -.54 .48 L1.5 -.55 L-.58 .06 C-1 .2 -1.25 .15 -1.35 -.15 Z",
      ),
      "#FFFFFF",
    ),
  ];
}

// The swoosh draws across the screen from its heel to its tip.
export function drawLogo(
  world: World,
  entities: Entity[],
  pieces: Piece[],
  time: number,
  surface?: HTMLDivElement | null,
) {
  const phase = time % 8;
  const smooth = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  const progress = (delay: number, duration: number) =>
    smooth((phase - 0.1 - delay) / duration) * (1 - smooth((phase - 6.1 - delay * 0.25) / 0.9));
  entities.forEach((entity, index) => {
    const part = pieces[index];
    const p = progress(0.1, 1.5);
    if (surface) {
      // Reveal the actual silhouette without stretching its proportions.
      const frontDepth = part.z + (1 - p) * 0.35 + 0.21;
      const pixelsPerUnit = surface.clientHeight / (2 * (6.5 - frontDepth) * Math.tan(0.8 / 2));
      const edge = (0.5 - p) * (part.mesh.size[0] + 0.04) * pixelsPerUnit;
      surface.style.clipPath = p === 1 ? "none" : `inset(0 calc(50% + ${edge}px) 0 0)`;
    }
    world.set(entity, {
      position: [part.x, part.y, part.z + (1 - p) * 0.35],
      scale: 1,
    });
  });
}
