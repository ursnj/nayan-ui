import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

function circle(cx: number, cy: number, radiusX: number, radiusY = radiusX): [number, number][] {
  return Array.from({ length: 192 }, (_, index) => {
    const angle = (index / 192) * Math.PI * 2;
    return [cx + Math.cos(angle) * radiusX, cy + Math.sin(angle) * radiusY];
  });
}

// Round the ends to meet the disc without protruding beyond its silhouette.
function crossBand(angle: number): Outline {
  const radius = 1.16;
  const halfAngle = Math.asin(0.14 / radius);
  const points: [number, number][] = [];
  for (const center of [angle, angle + Math.PI]) {
    for (let step = 0; step <= 32; step++) {
      const t = center - halfAngle + (step / 32) * halfAngle * 2;
      points.push([Math.cos(t) * radius, Math.sin(t) * radius]);
    }
  }
  return new Outline().addPolygon(points);
}

export function logoParts(): LogoPart[] {
  return [
    piece(new Outline().addPolygon(circle(0, 0, 1.2)), "#107C10"),
    piece(crossBand(Math.PI / 4), "#FFFFFF", 0.16),
    piece(crossBand(-Math.PI / 4), "#FFFFFF", 0.18),
  ];
}

// A green disc turns forward as two white blades cross into the Xbox mark.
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
    const p = progress(index === 0 ? 0 : 0.42 + index * 0.08, 1);
    if (index === 0) {
      world.set(entity, {
        position: [part.x, part.y, part.z + (1 - p) * 0.4],
        rotation: quat.y((1 - p) * 0.6),
        scale: 1,
      });
    } else {
      const side = index === 1 ? -1 : 1;
      world.set(entity, {
        position: [part.x + side * (1 - p) * 0.45, part.y + (1 - p) * 0.2, part.z + (1 - p) * 0.16],
        rotation: quat.z(side * (1 - p) * 0.18),
        scale: Math.max(0.001, p),
      });
    }
  });
}
