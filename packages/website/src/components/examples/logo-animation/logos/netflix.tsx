import { type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    piece(new Outline().addRect(-0.77, -1.15, 0.45, 2.3), "#B20710"),
    piece(new Outline().addRect(0.32, -1.15, 0.45, 2.3), "#B20710"),
    piece(
      new Outline().addPolygon([
        [-0.77, -1.15],
        [-0.28, -1.15],
        [0.77, 1.15],
        [0.28, 1.15],
      ]),
      "#E50914",
      0.15,
    ),
  ];
}

// Two upright ribbons extend upward before the diagonal ribbon stretches across.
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
    const p = progress(index === 2 ? 0.45 : index * 0.18, 1.1);
    const grow = Math.max(0.001, p);
    world.set(entity, {
      position: [
        part.x + (index === 2 ? (1 - p) * 0.55 : 0),
        part.y - (1 - p) * 1.15,
        part.z + (1 - p) * 0.75,
      ],
      scale: index === 2 ? [grow, grow, 1] : [1, grow, 1],
    });
  });
}
