import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    [
      [-0.6, -1.0],
      [-1.2, -0.6],
      [-0.6, -0.2],
      [0, -0.6],
    ],
    [
      [0.6, -1.0],
      [0, -0.6],
      [0.6, -0.2],
      [1.2, -0.6],
    ],
    [
      [-0.6, -0.2],
      [-1.2, 0.2],
      [-0.6, 0.6],
      [0, 0.2],
    ],
    [
      [0.6, -0.2],
      [0, 0.2],
      [0.6, 0.6],
      [1.2, 0.2],
    ],
    [
      [-0.6, 0.8],
      [0, 0.4],
      [0.6, 0.8],
      [0, 1.2],
    ],
  ].map((points) => piece(new Outline().addPolygon(points as [number, number][]), "#0061FF"));
}

// Four box flaps unfold in 3D and the base drops underneath them.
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
    const p = progress(index === 4 ? 0.5 : index * 0.1, 1.2);
    const fold = (1 - p) * 1.35;
    world.set(entity, {
      position: [
        part.x * (0.4 + 0.6 * p),
        part.y * (0.4 + 0.6 * p),
        part.z + (1 - p) * 0.6 + (1 - p) * 0.2,
      ],
      rotation: index === 4 ? quat.x(-fold) : index % 2 ? quat.y(fold) : quat.x(-fold),
      scale: Math.max(0.001, 0.2 + 0.8 * p),
    });
  });
}
