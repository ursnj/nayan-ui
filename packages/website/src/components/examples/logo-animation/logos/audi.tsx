import { type Entity, type World } from "nayan-ui/games";
import { ring, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [-0.96, -0.32, 0.32, 0.96].map((x) => ring(0.44, 0.04, "#E6E8ED", x));
}

// Silver rings glide in from alternating sides and interlock.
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
    const p = progress(index * 0.12, 1.4);
    const side = index % 2 === 0 ? -1 : 1;
    world.set(entity, {
      position: [part.x + side * (1 - p) * 3, part.y, part.z + (1 - p) * 0.5],
      scale: 0.85 + 0.15 * p,
    });
  });
}
