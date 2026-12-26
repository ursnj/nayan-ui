import { quat, type Entity, type World } from "nayan-ui/games";
import { Outline } from "../Outline";
import { piece, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [
    piece(
      new Outline().addPolygon([
        [-0.85, -1.1],
        [1.05, -1.1],
        [1.05, 0.43],
        [0.31, 1.06],
        [-0.22, 1.06],
        [-0.68, 1.46],
        [-0.68, 1.06],
        [-1.05, 1.06],
        [-1.05, -0.75],
      ]),
      "#9146FF",
    ),
    piece(
      new Outline().addPolygon([
        [-0.65, -0.76],
        [0.73, -0.76],
        [0.73, 0.25],
        [0.17, 0.74],
        [-0.18, 0.74],
        [-0.48, 1],
        [-0.48, 0.74],
        [-0.65, 0.74],
      ]),
      "#FFFFFF",
      0.16,
    ),
    piece(new Outline().addRect(-0.18, -0.42, 0.18, 0.65), "#9146FF", 0.4),
    piece(new Outline().addRect(0.32, -0.42, 0.18, 0.65), "#9146FF", 0.4),
  ];
}

// A purple chat badge builds in layers, then its two eyes give a quick blink.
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
    const p = progress(index * 0.17, 0.8);
    const blink = phase > 4 && phase < 4.24 ? Math.sin(((phase - 4) / 0.24) * Math.PI) ** 2 : 0;
    world.set(entity, {
      position: [part.x, part.y + (index > 1 ? (1 - p) * 0.3 : 0), part.z + (1 - p) * 0.16],
      rotation: index === 0 ? quat.y((1 - p) * 0.7) : quat.x((1 - p) * -0.5),
      scale:
        index > 1
          ? [1, Math.max(0.001, p) * (1 - blink * 0.85), Math.max(0.001, p)]
          : [1, Math.max(0.001, p), index === 1 ? Math.max(0.001, p) : 1],
    });
  });
}
