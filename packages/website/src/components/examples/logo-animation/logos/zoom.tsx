import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, roundedRect, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    piece(roundedRect(-1.2, -1.05, 2.4, 2.1, 0.42), "#2D8CFF"),
    piece(roundedRect(-0.83, -0.5, 1.15, 1, 0.18), "#FFFFFF", 0.16),
    piece(
      new Outline().addPolygon([
        [0.48, -0.28],
        [0.93, -0.57],
        [0.93, 0.57],
        [0.48, 0.28],
      ]),
      "#FFFFFF",
      0.16,
    ),
  ];
}

// The blue badge opens, its camera body extends, and the lens folds into position.
export function drawLogo(world: World, entities: Entity[], pieces: Piece[], time: number) {
  const phase = time % 8;
  const ease = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const progress = (delay: number, duration: number) =>
    ease((phase - 0.12 - delay) / duration) *
    (1 - ease((phase - 6.3 - Math.max(0, 0.35 - delay * 0.3)) / 0.75));
  entities.forEach((entity, index) => {
    const part = pieces[index];
    const p = progress(index === 0 ? 0 : index === 1 ? 0.35 : 0.65, 0.9);
    if (index === 0) {
      world.set(entity, {
        position: [part.x, part.y, part.z + (1 - p) * 0.3],
        rotation: quat.x((1 - p) * 0.65),
        scale: [1, Math.max(0.001, p), 1],
      });
    } else if (index === 1) {
      world.set(entity, {
        position: [part.x - ((1 - p) * part.mesh.size[0]) / 2, part.y, part.z],
        scale: [Math.max(0.001, p), 1, 1],
      });
    } else {
      world.set(entity, {
        position: [part.x - (1 - p) * 0.18, part.y, part.z + (1 - p) * 0.18],
        rotation: quat.y((1 - p) * -1.25),
        scale: Math.max(0.001, p),
      });
    }
  });
}
