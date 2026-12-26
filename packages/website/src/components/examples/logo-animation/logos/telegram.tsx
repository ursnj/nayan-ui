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
    piece(new Outline().addPolygon(circle(0, 0, 1.2)), "#2AABEE"),
    piece(
      Outline.fromSVG(
        "M-.92 -.12 L.94 -.83 Q1.03 -.87 .98 -.65 L.66 .91 Q.63 1.02 .5 .92 L.05 .59 L-.22 .84 L-.18 .29 L.66 -.48 L-.4 .16 Z",
      ).transform(0.88),
      "#FFFFFF",
      0.16,
    ),
    piece(
      new Outline()
        .addPolygon([
          [-0.4, 0.16],
          [-0.18, 0.29],
          [0.05, 0.59],
          [-0.22, 0.84],
        ])
        .transform(0.88),
      "#C8DAEA",
      0.25,
      0.008,
    ),
  ];
}

// A paper plane banks into a blue disc and settles with its folded wing.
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
    const p = progress(index === 0 ? 0 : 0.32, index === 0 ? 0.8 : 1.1);
    const flight = 1 - p;
    world.set(entity, {
      position: [
        part.x - (index ? flight * 0.85 : 0),
        part.y - (index ? flight * 0.3 : 0),
        part.z + flight * (index ? 0.24 : 0.4),
      ],
      rotation:
        index === 0
          ? quat.y(flight * 0.55)
          : quat.multiply(quat.z(flight * -0.28), quat.x(flight * 0.2)),
      scale: index === 0 ? 0.98 + 0.02 * p : Math.max(0.001, p),
    });
  });
}
