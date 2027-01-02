import type { Geometry } from '../games/assets/shape';
import type { Shape } from '../games/types';
import type { Color } from '../games/world/types';
import { tessellateModel, tessellateOutline } from './recipe';
import { recolor } from './GeometryBuffers';
import { Path } from './Path';

const primitiveRecipes: Record<Exclude<Shape, 'none' | 'puff' | 'flame'>, string> = {
  cube: 'box(1,1,1)',
  roundedBox:
    'loft([(-0.5,rect2d(0.86,0.86,r=0.12)),(-0.43,rect2d(1,1,r=0.16)),(0.43,rect2d(1,1,r=0.16)),(0.5,rect2d(0.86,0.86,r=0.12))],exact=true) | smooth(48)',
  sphere: 'sphere(0.5,segs=24,rings=16) | smooth(180)',
  cylinder: 'cyl(0.5,1,z0=-0.5,segs=32) | smooth(40)',
  cone: 'revolve([(0,-0.5),(0.5,-0.5),(0,0.5)],segs=24) | smooth(40)',
  capsule: 'capsule(0.25,0.5) | smooth(180)',
  torus: 'torus(0.375,0.125) | smooth(180)',
  plane: 'box(1,0.0002,1)'
};

const primitives = new Map<keyof typeof primitiveRecipes, Geometry>();

/** Editable unit geometry for composing a procedural asset. Entities can still use built-in shape names directly. */
export function shapeGeometry(shape: keyof typeof primitiveRecipes, { color }: { color?: Color } = {}): Geometry {
  let base = primitives.get(shape);
  if (!base) {
    base = tessellateModel(`shape = ${primitiveRecipes[shape]}`, { center: true });
    primitives.set(shape, base);
  }
  const geometry = { vertices: base.vertices.slice(), indices: base.indices.slice() };
  return color ? recolor(geometry, color) : geometry;
}

export type ExtrudeOptions = { depth?: number; fillRule?: 'nonzero' | 'evenodd'; color?: Color };

/** Fills an SVG outline with the selected winding rule and extrudes it around Z = 0. */
export function extrude(path: Path, options: ExtrudeOptions = {}): Geometry {
  const outline = path.toContours().map((contour) => contour.map(([x, y]): [number, number] => [x, -y]));
  const geometry = tessellateOutline(outline, Math.max(0, options.depth ?? 0.2), options.fillRule === 'evenodd');
  return options.color ? recolor(geometry, options.color) : geometry;
}
