import { type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    piece(
      new Outline().addPolygon([
        [-1.2, 0.85],
        [-0.8, 0.85],
        [-1.03, 0.45],
        [-1.33, 0.63],
      ]),
      "#FFFFFF",
    ),
    piece(
      new Outline().addPolygon([
        [-0.55, 0.85],
        [-0.12, 0.85],
        [-0.7, -0.16],
        [-1.02, 0.03],
      ]),
      "#FFFFFF",
    ),
    piece(
      new Outline().addPolygon([
        [0.16, 0.85],
        [0.62, 0.85],
        [-0.38, -0.88],
        [-0.72, -0.68],
      ]),
      "#FFFFFF",
    ),
  ];
}

// Three stripes grow diagonally from their baseline in ascending order.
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
    const p = progress(index * 0.22, 1);
    world.set(entity, {
      position: [
        part.x + (1 - p) * part.mesh.size[0] * 0.35,
        part.y - ((1 - p) * part.mesh.size[1]) / 2,
        part.z + (1 - p) * 0.6,
      ],
      scale: [Math.max(0.001, p), Math.max(0.001, p), 1],
    });
  });
}
