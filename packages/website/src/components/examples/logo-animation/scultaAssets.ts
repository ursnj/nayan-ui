import { type Model } from 'nayan-ui/games';
import { Outline } from './Outline';
import { createModel } from 'nayan-ui/modeling';

export type Piece = { mesh: Model; color: string; x: number; y: number; z: number };
export type LogoPart = Omit<Piece, 'mesh'> & { recipe: string; shine?: number };
type SketchPoint = [number, number];

function roundedNumber(value: number) {
  return Number(value.toFixed(7));
}

function contourCode(points: readonly SketchPoint[]) {
  return `[${points.map(([x, y]) => `(${x},${y})`).join(',')}]`;
}

export function roundedRect(x: number, y: number, width: number, height: number, radius: number): Outline {
  const r = Math.min(radius, width / 2, height / 2);
  const corners = [
    [x + width - r, y + r],
    [x + width - r, y + height - r],
    [x + r, y + height - r],
    [x + r, y + r]
  ];
  const points: SketchPoint[] = [];
  corners.forEach(([cx, cy], corner) => {
    for (let step = 0; step <= 10; step++) {
      const angle = ((corner - 1 + step / 10) * Math.PI) / 2;
      points.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
    }
  });
  return new Outline().addPolygon(points);
}

function ellipse(points: readonly SketchPoint[]) {
  const xs = points.map(([x]) => x),
    ys = points.map(([, y]) => y);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    bottom = Math.min(...ys),
    top = Math.max(...ys);
  const x = (left + right) / 2,
    y = (bottom + top) / 2;
  const rx = (right - left) / 2,
    ry = (top - bottom) / 2;
  if (points.length < 24 || rx < 1e-5 || ry < 1e-5) return;
  if (points.every(([px, py]) => Math.abs(((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 - 1) < 0.002)) {
    return { x, y, rx, ry };
  }
}

export function piece(outline: Outline, color: string, z = 0, rim?: number, bevelSegments = 3): LogoPart {
  const bounds = outline.bounds();
  if (!bounds) throw new Error('The logo outline has no points.');
  const [left, top, right, bottom] = bounds;
  const x = (left + right) / 2,
    y = -(top + bottom) / 2;
  const foreground = z >= 0.1;
  const halfDepth = foreground ? 0.07 : 0.24;
  const contours = outline
    .toContours()
    .map((contour) => {
      const points: SketchPoint[] = [];
      for (const [px, py] of contour) {
        const next: SketchPoint = [roundedNumber(px - x), roundedNumber(-py - y)];
        const previous = points.at(-1);
        if (!previous || previous[0] !== next[0] || previous[1] !== next[1]) points.push(next);
      }
      if (points.length > 1 && points[0][0] === points.at(-1)![0] && points[0][1] === points.at(-1)![1]) points.pop();
      return points;
    })
    .filter((points) => points.length >= 3);
  if (!contours.length) throw new Error('The logo outline has no closed contours.');

  const oval = contours.length === 1 ? ellipse(contours[0]) : undefined;
  let shape: string;
  if (oval) {
    const radius = Math.max(oval.rx, oval.ry);
    const segments = Math.min(80, Math.max(32, Math.ceil(radius * 20) * 4));
    const rings = Math.min(24, Math.round(12 + radius * 8));
    shape = `sphere(1,segs=${segments},rings=${rings}) | scale(${oval.rx},${oval.ry},${halfDepth}) | move(${oval.x},${oval.y},0)`;
  } else {
    const [outer, ...loops] = contours;
    // Sculta classifies inner loops and additional islands by even-odd nesting.
    const holes = loops.length ? `,holes=[${loops.map(contourCode).join(',')}]` : '';
    shape = `extrude2d(${contourCode(outer)},${-halfDepth},${halfDepth}${holes})`;
    const width = rim ?? Math.min(foreground ? 0.022 : 0.06, (right - left) * 0.1, (bottom - top) * 0.1);
    if (width > 0)
      shape += ` | bevel(top_rim,${roundedNumber(width)},segs=${bevelSegments}) | bevel(bottom_rim,${roundedNumber(width)},segs=${bevelSegments})`;
  }
  return {
    recipe: `part = ${shape} | smooth(58) | rot(90,0,0)`,
    color,
    x,
    y,
    z: foreground ? 0.28 + z * 0.3 : z,
    shine: 0.72
  };
}

export function ring(radius: number, tubeRadius: number, color: string, x = 0): LogoPart {
  const segments = radius < 0.7 ? 80 : 112;
  return {
    recipe: `part = torus(${radius},${tubeRadius},segs=${segments},rings=14) | scale(1,1,2.2) | smooth(70) | rot(90,0,0)`,
    color,
    x,
    y: 0,
    z: 0,
    shine: 0.8
  };
}

const logoMeshes = new Map<string, Promise<Model>>();
const preparedLogos = new WeakMap<() => LogoPart[], Promise<Piece[]>>();

export function loadLogoParts(makeParts: () => LogoPart[]): Promise<Piece[]> {
  const cached = preparedLogos.get(makeParts);
  if (cached) return cached;
  const prepared = Promise.resolve()
    .then(() =>
      Promise.all(
        makeParts().map(async ({ recipe, shine = 0.65, ...part }) => {
          const key = `${shine}:${recipe}`;
          let mesh = logoMeshes.get(key);
          if (!mesh) {
            mesh = createModel(recipe, { scene: true, center: false, shine }).catch((error) => {
              logoMeshes.delete(key);
              throw error;
            });
            logoMeshes.set(key, mesh);
          }
          return { ...part, mesh: await mesh };
        })
      )
    )
    .catch((error) => {
      preparedLogos.delete(makeParts);
      throw error;
    });
  preparedLogos.set(makeParts, prepared);
  return prepared;
}
