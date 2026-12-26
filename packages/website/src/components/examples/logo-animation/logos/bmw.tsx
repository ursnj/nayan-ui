import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, ring, type LogoPart, type Piece } from "../scultaAssets";

function arc(start: number, end: number, outer = 1.15, inner = 0.72) {
  const points: [number, number][] = [];
  for (const [radius, from, to] of [
    [outer, start, end],
    [inner, end, start],
  ]) {
    for (let step = 0; step <= 48; step++) {
      const angle = ((from + ((to - from) * step) / 48) * Math.PI) / 180;
      points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
    }
  }
  return new Outline().addPolygon(points);
}

export function logoParts(): LogoPart[] {
  return [
    ring(1.16, 0.04, "#E6E8ED"),
    piece(arc(0, 90, 0.99, 0), "#FFFFFF"),
    piece(arc(90, 180, 0.99, 0), "#0066B1"),
    piece(arc(180, 270, 0.99, 0), "#FFFFFF"),
    piece(arc(270, 360, 0.99, 0), "#0066B1"),
  ];
}

// The rim turns forward while four colored quadrants rotate into their slots.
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
    const p = progress(index === 0 ? 0 : index * 0.12, 1.2);
    const angle = ((1 - p) * Math.PI) / 2;
    if (index === 0) {
      world.set(entity, {
        position: [part.x, part.y, part.z + (1 - p) * 0.7],
        rotation: quat.y(angle),
        scale: 1,
      });
    } else {
      world.set(entity, {
        position: [
          part.x * Math.cos(angle) - part.y * Math.sin(angle),
          part.x * Math.sin(angle) + part.y * Math.cos(angle),
          part.z + (1 - p) * 0.7,
        ],
        rotation: quat.z(angle),
        scale: Math.max(0.001, p),
      });
    }
  });
}
