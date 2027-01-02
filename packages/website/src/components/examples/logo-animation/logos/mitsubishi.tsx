import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [0, 1, 2].map((index) => {
    const angle = (index * Math.PI * 2) / 3;
    const diamond: [number, number][] = [
      [0, 0],
      [-0.36, -0.62],
      [0, -1.25],
      [0.36, -0.62],
    ];
    return piece(
      new Outline().addPolygon(
        diamond.map(([x, y]) => [
          x * Math.cos(angle) - y * Math.sin(angle),
          x * Math.sin(angle) + y * Math.cos(angle),
        ]),
      ),
      "#E60012",
    );
  });
}

// Three diamonds follow short circular paths and lock into a shared center.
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
    const p = progress(index * 0.13, 1.3);
    const angle = ((1 - p) * Math.PI) / 3;
    const radius = 1 + (1 - p) * 0.4;
    world.set(entity, {
      position: [
        (part.x * Math.cos(angle) - part.y * Math.sin(angle)) * radius,
        (part.x * Math.sin(angle) + part.y * Math.cos(angle)) * radius,
        part.z + (1 - p) * 0.7,
      ],
      rotation: quat.z(angle),
      scale: Math.max(0.001, p),
    });
  });
}
