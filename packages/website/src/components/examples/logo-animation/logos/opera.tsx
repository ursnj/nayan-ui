import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

function circle(cx: number, cy: number, radiusX: number, radiusY = radiusX): [number, number][] {
  return Array.from({ length: 192 }, (_, index) => {
    const angle = (index / 192) * Math.PI * 2;
    return [cx + Math.cos(angle) * radiusX, cy + Math.sin(angle) * radiusY];
  });
}

export function logoParts(): LogoPart[] {
  return [
    piece(
      new Outline().addPolygon(circle(0, 0, 0.95, 1.2)).addPolygon(circle(0, 0, 0.56, 0.89)),
      "#FF1B2D",
    ),
  ];
}

// An extruded red O turns smoothly onto its face like a polished ring.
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
    const p = progress(0, 1.35);
    world.set(entity, {
      position: [part.x, part.y, part.z + (1 - p) * 0.55],
      rotation: quat.y((1 - p) * 1.1),
      scale: 0.97 + p * 0.03,
    });
  });
}
