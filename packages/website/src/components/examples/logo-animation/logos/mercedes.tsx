import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, ring, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    ring(1.15, 0.05, "#DDE2E8"),
    piece(
      new Outline().addPolygon([
        [0, -1.12],
        [-0.15, 0.08],
        [-0.97, 0.56],
        [0, 0.18],
        [0.97, 0.56],
        [0.15, 0.08],
      ]),
      "#DDE2E8",
      0.08,
    ),
  ];
}

// A silver ring turns toward the viewer as the star rotates into alignment.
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
    const p = progress(index * 0.25, index === 0 ? 1 : 1.4);
    world.set(entity, {
      position: [part.x, part.y, part.z + (1 - p) * 0.65],
      rotation: index === 0 ? quat.y(((1 - p) * Math.PI) / 2) : quat.z(((1 - p) * Math.PI * 2) / 3),
      scale: index === 0 ? 0.9 + p * 0.1 : Math.max(0.001, p),
    });
  });
}
