import { type Entity, type World } from "nayan-ui/games";
import { piece, roundedRect, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  return [0.4, 0.75, 1.25, 0.8, 0.45, 0.8, 1.25, 0.75, 0.4].map((height, index) =>
    piece(roundedRect(-1.26 + index * 0.3, -height / 2, 0.12, height, 0.06), "#1BA0D7"),
  );
}

// Bridge bars grow in a wave, then respond like an audio equalizer.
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
    const p = progress(index * 0.07, 0.9);
    const pulse = phase > 3.4 && phase < 5.4 ? Math.sin(((phase - 3.4) * Math.PI) / 2) ** 2 : 0;
    const signal = 1 + pulse * 0.18 * Math.sin(phase * 6 - index * 0.7);
    world.set(entity, {
      position: [part.x, part.y, part.z + (1 - p) * 0.6],
      scale: [1, Math.max(0.001, p * signal), 1],
    });
  });
}
