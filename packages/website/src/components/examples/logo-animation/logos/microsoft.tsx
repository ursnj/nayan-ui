import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    piece(new Outline().addRect(-1.04, -1.04, 1, 1), "#F25022"),
    piece(new Outline().addRect(0.04, -1.04, 1, 1), "#7FBA00"),
    piece(new Outline().addRect(-1.04, 0.04, 1, 1), "#00A4EF"),
    piece(new Outline().addRect(0.04, 0.04, 1, 1), "#FFB900"),
  ];
}

// Tiles glide inward from four corners and settle into the window.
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
    const p = progress(index * 0.09, 1.1);
    const settled = p === 1 ? 1 : 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
    const gap = (1 - settled) * 1.2;
    world.set(entity, {
      position: [part.x * (1 + gap), part.y * (1 + gap), part.z + (1 - p) * 0.65],
      rotation: quat.z((1 - p) * (index % 2 ? -0.12 : 0.12)),
      scale: Math.max(0.001, 0.65 + p * 0.35),
    });
  });
}
