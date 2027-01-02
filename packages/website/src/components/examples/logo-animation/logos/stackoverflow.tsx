import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

function bar(cx: number, cy: number, angle: number): Outline {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return new Outline().addPolygon(
    [
      [-0.57, -0.1],
      [0.57, -0.1],
      [0.57, 0.1],
      [-0.57, 0.1],
    ].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]),
  );
}

export function logoParts(): LogoPart[] {
  return [
    piece(
      new Outline().addPolygon([
        [-0.92, 0.56],
        [-0.7, 0.56],
        [-0.7, 1.04],
        [0.7, 1.04],
        [0.7, 0.56],
        [0.92, 0.56],
        [0.92, 1.26],
        [-0.92, 1.26],
      ]),
      "#BBC0C4",
    ),
    ...[0, 1, 2, 3, 4].map((index) =>
      piece(bar(index * 0.08, 0.77 - index * 0.37, (-index * 12 * Math.PI) / 180), "#F48024"),
    ),
  ];
}

// Five orange bars fan upward from a stack while a gray bracket anchors the mark.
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
    const p = progress(index === 0 ? 0 : (index - 1) * 0.12 + 0.15, 1.05);
    if (index === 0) {
      world.set(entity, {
        position: [part.x, part.y - (1 - p) * 0.2, part.z],
        scale: [1, Math.max(0.001, p), 1],
      });
    } else {
      const angle = ((index - 1) * 12 * Math.PI) / 180;
      world.set(entity, {
        position: [part.x * p, -0.77 + (part.y + 0.77) * p, part.z + (1 - p) * 0.12],
        rotation: quat.z(-angle * (1 - p)),
        scale: 0.96 + p * 0.04,
      });
    }
  });
}
