import { type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, roundedRect, type LogoPart, type Piece } from "../scultaAssets";

// Dense contours keep circular silhouettes smooth at high pixel densities.
function circle(cx: number, cy: number, radius: number): [number, number][] {
  return Array.from({ length: 192 }, (_, index) => {
    const angle = (index / 192) * Math.PI * 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });
}

export function logoParts(): LogoPart[] {
  return [
    piece(roundedRect(-1.15, -1.15, 2.3, 2.3, 0.16), "#0A66C2"),
    piece(new Outline().addPolygon(circle(-0.65, -0.62, 0.16)), "#FFFFFF", 0.16),
    piece(new Outline().addRect(-0.8, -0.26, 0.3, 1.03), "#FFFFFF", 0.16),
    piece(
      Outline.fromSVG(
        "M-.22 .77 V-.26 H.08 V-.12 C.26 -.4 .78 -.36 .78 .16 V.77 H.47 V.23 C.47 -.05 .08 -.05 .08 .23 V.77 Z",
      ),
      "#FFFFFF",
      0.16,
    ),
  ];
}

// The blue badge grows upward and the white letterforms lift from its baseline.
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
    const p = progress(index === 0 ? 0 : 0.35 + index * 0.12, 1);
    world.set(entity, {
      position: [
        part.x,
        part.y - (1 - p) * (index === 0 ? part.mesh.size[1] / 2 : 0.35),
        part.z + (1 - p) * 0.5,
      ],
      scale: [1, Math.max(0.001, p), 1],
    });
  });
}
