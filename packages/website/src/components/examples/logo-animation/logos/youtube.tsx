import { type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, roundedRect, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    piece(roundedRect(-1.3, -0.9, 2.6, 1.8, 0.4), "#FF0000"),
    piece(
      new Outline().addPolygon([
        [-0.3, -0.43],
        [-0.3, 0.43],
        [0.46, 0],
      ]),
      "#FFFFFF",
      0.16,
    ),
  ];
}

// The red badge expands like a button and its play triangle slides into place.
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
    const p = progress(index * 0.4, 1);
    const pulse = phase > 3.4 && phase < 4.6 ? Math.sin(((phase - 3.4) * Math.PI) / 1.2) ** 2 : 0;
    if (index === 0) {
      const pop = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
      world.set(entity, {
        position: [part.x, part.y, part.z + (1 - p) * 0.6],
        scale: [Math.max(0.001, pop), Math.max(0.001, p), 1],
      });
    } else {
      world.set(entity, {
        position: [part.x - (1 - p) * 0.6, part.y, part.z + (1 - p) * 0.6],
        scale: Math.max(0.001, p) * (1 + pulse * 0.08),
      });
    }
  });
}
