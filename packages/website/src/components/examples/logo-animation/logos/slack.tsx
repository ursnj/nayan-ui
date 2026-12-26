import { type Entity, type World } from "nayan-ui/games";
import { piece, roundedRect, type LogoPart, type Piece } from "../scultaAssets";

export function logoParts(): LogoPart[] {
  {
    const bar = (x: number, y: number, w: number, h: number, color: string) =>
      piece(
        roundedRect(x, y, w, h, Math.min(w, h) / 2).transform(0.025, 0.025, -1.25, -1.25),
        color,
      );
    return [
      bar(28, 0, 20, 48, "#36C5F0"),
      bar(0, 28, 20, 20, "#36C5F0"),
      bar(52, 28, 48, 20, "#2EB67D"),
      bar(52, 0, 20, 20, "#2EB67D"),
      bar(52, 52, 20, 48, "#ECB22E"),
      bar(80, 52, 20, 20, "#ECB22E"),
      bar(0, 52, 48, 20, "#E01E5A"),
      bar(28, 80, 20, 20, "#E01E5A"),
    ];
  }
}

// Capsules slide along their axes while dots pop into the gaps.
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
    const p = progress(index * 0.065, 0.9);
    const directions = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];
    const direction = directions[(Math.floor(index / 2) + (index % 2 ? 3 : 0)) % 4];
    const horizontal = part.mesh.size[0] > part.mesh.size[1];
    const dot = index % 2 === 1;
    const grow = Math.max(0.001, p);
    world.set(entity, {
      position: [
        part.x + direction[0] * (1 - p) * 0.65,
        part.y + direction[1] * (1 - p) * 0.65,
        part.z + (1 - p) * 0.5,
      ],
      scale: dot ? grow : horizontal ? [grow, 1, 1] : [1, grow, 1],
    });
  });
}
