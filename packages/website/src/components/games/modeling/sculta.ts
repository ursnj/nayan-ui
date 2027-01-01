import { type Color, type Geometry, type Quat, type Vec3 } from 'nayan-ui/games';
import { tessellateModel } from 'nayan-ui/modeling';
import { Outline } from '@/components/examples/logo-animation/Outline';
import type { PaintField } from './fields';

export { Outline as Path };
export { faceColor, sectionColor, surfaceColor, surfaceDisplacement } from './fields';

type Point = readonly [number, number];
type SurfacePoint = { u: number; v: number; position: Vec3; normal: Vec3 };
type Paint = Color | PaintField | ((point: SurfacePoint) => Color);
type FacePaint = Color | PaintField | ((r: number, angle: number) => Color);

const stride = 11;
const tau = Math.PI * 2;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const scultaPoint = ([x, y, z]: Vec3) => [x, -z, y];
const empty = (): Geometry => ({ vertices: new Float32Array(0), indices: new Uint32Array(0) });

function toGeometry(recipe: string, scene = false) {
  return tessellateModel(recipe, { center: false, scene });
}

function paint(geometry: Geometry, color?: Paint) {
  if (!color) return geometry;
  const vertices = geometry.vertices;
  for (let i = 0; i < vertices.length; i += stride) {
    const x = vertices[i]!;
    const y = vertices[i + 1]!;
    const z = vertices[i + 2]!;
    const nx = vertices[i + 3]!;
    const ny = vertices[i + 4]!;
    const nz = vertices[i + 5]!;
    const u = vertices[i + 9]!;
    const v = vertices[i + 10]!;
    const rgb =
      typeof color === 'function'
        ? color({ u, v, position: [x, y, z], normal: [nx, ny, nz] })
        : 'sample' in color
          ? color.sample({ u, v, x, y, z, nx, ny, nz })
          : color;
    vertices.set(rgb.slice(0, 3), i + 6);
  }
  return geometry;
}

export function recolor(geometry: Geometry, color: Paint) {
  return paint({ vertices: geometry.vertices.slice(), indices: geometry.indices.slice() }, color);
}

const primitives = {
  cube: 'box(1,1,1)',
  roundedBox:
    'loft([(-0.5,rect2d(0.86,0.86,r=0.13)),(-0.43,rect2d(1,1,r=0.17)),(0.43,rect2d(1,1,r=0.17)),(0.5,rect2d(0.86,0.86,r=0.13))],exact=true) | smooth(48)',
  sphere: 'sphere(0.5,segs=24,rings=16) | smooth(75)',
  cylinder: 'cyl(0.5,1,z0=-0.5,segs=24)',
  cone: 'revolve([(0,-0.5),(0.5,-0.5),(0,0.5)],segs=16)',
  plane: 'box(1,1,0.00001)',
  capsule: 'capsule(0.25,0.5)',
  torus: 'torus(0.375,0.125)'
};
const shapes = new Map<string, Geometry>();

export function shapeGeometry(shape: keyof typeof primitives, options: { color?: Color } = {}) {
  let geometry = shapes.get(shape);
  if (!geometry) {
    const recipe = primitives[shape];
    if (!recipe) throw new Error(`No Sculta recipe for shape ${shape}`);
    geometry = toGeometry(recipe);
    shapes.set(shape, geometry);
  }
  return recolor(geometry, options.color ?? [1, 1, 1]);
}

function signedArea(points: readonly Point[]) {
  return (
    points.reduce((area, [x, y], index) => {
      const [px, py] = points[(index + points.length - 1) % points.length]!;
      return area + px * y - x * py;
    }, 0) / 2
  );
}

function contains(outline: readonly Point[], [x, y]: Point) {
  let inside = false;
  for (const [[ax, ay], [bx, by]] of outline.map((point, i) => [point, outline[(i + 1) % outline.length]!] as const)) {
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export function extrude(outline: Outline, options: { depth?: number; color?: Color; fillRule?: string } = {}) {
  const contours = outline
    .toContours()
    .map((points) =>
      points
        .map(([x, y]) => [Number(x.toFixed(8)), Number(y.toFixed(8))] as Point)
        .filter(([x, y], i, list) => {
          const previous = list[(i + list.length - 1) % list.length]!;
          return x !== previous[0] || y !== previous[1];
        })
    )
    .filter((points) => points.length > 2 && Math.abs(signedArea(points)) > 1e-13);
  const regions: { outer: Point[]; holes: Point[][] }[] = [];
  const parents: { points: Point[]; winding: number; region?: (typeof regions)[number] }[] = [];
  contours.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
  for (const points of contours) {
    const parent = parents.findLast(({ points: group }) => contains(group, points[0]!));
    const winding = (parent?.winding ?? 0) + (options.fillRule === 'evenodd' ? 1 : Math.sign(signedArea(points)));
    const filled = (value: number) => (options.fillRule === 'evenodd' ? value % 2 !== 0 : value !== 0);
    let region = parent?.region;
    if (!filled(parent?.winding ?? 0) && filled(winding)) {
      region = { outer: points, holes: [] };
      regions.push(region);
    } else if (!filled(winding) && filled(parent?.winding ?? 0)) {
      region?.holes.push(points);
    }
    parents.push({ points, winding, region });
  }
  if (!regions.length) return empty();

  const halfDepth = Math.max(0.00005, (options.depth ?? 0.1) / 2);
  return paint(
    toGeometry(
      regions
        .map(
          ({ outer, holes }, i) =>
            `region${i} = extrude2d(${JSON.stringify(outer)},${-halfDepth},${halfDepth},holes=${JSON.stringify(holes)}) | rot(90,0,0)`
        )
        .join('\n'),
      true
    ),
    options.color
  );
}

type TubeOptions = {
  radius?: number | ((t: number) => number);
  shape?: (u: number) => number;
  sides?: number;
  smoothness?: number;
  closed?: boolean;
  caps?: boolean;
  color?: Paint;
};

function removeSweepCaps(geometry: Geometry, path: readonly Vec3[]) {
  const caps = [
    [path[0]!, path[1]!],
    [path.at(-1)!, path.at(-2)!]
  ] as const;
  const indices = [];
  for (let i = 0; i < geometry.indices.length; i += 3) {
    const triangle = geometry.indices.subarray(i, i + 3);
    const onCap = caps.some(([end, next]) =>
      triangle.every((index) => {
        const offset = index * stride;
        return (
          Math.abs(end.reduce((dot, component, axis) => dot + (geometry.vertices[offset + axis]! - component) * (next[axis]! - component), 0)) < 1e-8
        );
      })
    );
    if (!onCap) indices.push(...triangle);
  }
  return { vertices: geometry.vertices, indices: new Uint32Array(indices) };
}

export function tube(points: readonly Vec3[], options: TubeOptions = {}) {
  const path = points.filter((p, i) => i === 0 || p.some((value, axis) => value !== points[i - 1]![axis]));
  if (path.length < 2) return empty();
  const repeated = path[0]!.every((value, axis) => Math.abs(value - path.at(-1)![axis]!) < 1e-9);
  const closed = options.closed ?? repeated;
  if (closed && repeated) path.pop();
  const distances = [0];
  for (let i = 1; i < path.length; i++) {
    distances.push(distances[i - 1]! + Math.hypot(...path[i]!.map((value, axis) => value - path[i - 1]![axis]!)));
  }

  const radius = options.radius ?? 0.1;
  const sides = clamp(Math.round(options.sides ?? 12), 3, 128);
  const scaleCount = Math.min(path.length, 256);
  const scale =
    typeof radius === 'function'
      ? `,scales=${JSON.stringify(
          Array.from({ length: scaleCount }, (_, index) => {
            const t = index / (scaleCount - 1);
            return Math.max(0.000001, radius(scaleCount === path.length ? distances[index]! / distances.at(-1)! : t));
          })
        )}`
      : '';
  const unitRadius = typeof radius === 'number' ? radius : 1;
  const profile = options.shape
    ? JSON.stringify(
        Array.from({ length: sides }, (_, index) => {
          const turn = index / sides;
          const r = options.shape!(turn) * unitRadius;
          return [r * Math.cos(turn * tau), r * Math.sin(turn * tau)];
        })
      )
    : `circle2d(${unitRadius},segs=${sides})`;
  const geometry = toGeometry(`sweep(${profile},${JSON.stringify(path.map(scultaPoint))},closed=${closed}${scale}) | smooth(65)`);
  return paint(!closed && options.caps === false ? removeSweepCaps(geometry, path) : geometry, options.color);
}

type LatheOptions = {
  segments?: number;
  sweep?: number;
  color?: Paint;
  capColor?: FacePaint;
  cutColor?: FacePaint;
  displace?: PaintField | ((u: number, v: number) => number);
};

export function lathe(profile: Outline | readonly Point[], options: LatheOptions = {}) {
  const points = (profile instanceof Outline ? (profile.toContours()[0] ?? []) : profile).filter(
    (p, index, list) => index === 0 || p[0] !== list[index - 1]![0] || p[1] !== list[index - 1]![1]
  );
  if (points.length < 2) return empty();
  const sweep = options.sweep ?? tau;
  const segments = clamp(Math.round(((options.segments ?? 32) * tau) / sweep), 3, 128);
  const radius = Math.max(...points.map(([r]) => Math.abs(r)));
  const minY = Math.min(...points.map(([, y]) => y));
  const maxY = Math.max(...points.map(([, y]) => y));
  const box = Math.max(radius, maxY - minY) * 4;
  const cut = sweep < tau - 0.0001 ? ` | intersect(box(${2 * box},${box},${2 * box}) | move(0,${box / 2},${(minY + maxY) / 2}))` : '';
  const geometry = toGeometry(`revolve(${JSON.stringify(points)},segs=${segments})${cut} | smooth(65)`);
  const vertices = geometry.vertices;
  for (let i = 0; i < vertices.length; i += stride) {
    const x = vertices[i]!;
    const y = vertices[i + 1]!;
    const z = vertices[i + 2]!;
    const nx = vertices[i + 3]!;
    const ny = vertices[i + 4]!;
    const nz = vertices[i + 5]!;
    const angle = (Math.atan2(-z, x) + tau) % tau;
    const u = angle / sweep;
    const v = maxY > minY ? (maxY - y) / (maxY - minY) : 0;
    const face = Math.abs(z) < 0.00001 && Math.abs(nz) > 0.999 && cut ? options.cutColor : Math.abs(ny) > 0.999 ? options.capColor : undefined;
    const r = Math.hypot(x, z) / radius;
    const color = options.color;
    const rgb = face
      ? typeof face === 'function'
        ? face(r, angle)
        : 'sample' in face
          ? face.sample({ r, angle, y })
          : face
      : typeof color === 'function'
        ? color({ u, v, position: [x, y, z], normal: [nx, ny, nz] })
        : color && 'sample' in color
          ? color.sample({ u, v, x, y, z, nx, ny, nz })
          : color;
    if (rgb) vertices.set(rgb.slice(0, 3), i + 6);
    if (options.displace && !face) {
      const d = typeof options.displace === 'function' ? options.displace(u, v) : options.displace.sample({ u, v })[0]!;
      vertices.set([x + nx * d, y + ny * d, z + nz * d], i);
    }
    vertices[i + 9] = u;
    vertices[i + 10] = v;
  }
  return options.displace ? smoothNormals(geometry) : geometry;
}

type LoftSection = { z: number; bottom: number; top: number; width: number; topWidth?: number; square?: number };
type LoftOptions = { around?: number; smoothness?: number; color?: Paint };

export function loft(sections: readonly LoftSection[], options: LoftOptions = {}) {
  const around = clamp(Math.round(options.around ?? 32), 8, 128);
  const stations = sections.map(({ z, bottom, top, width, topWidth = width, square = 4 }) => {
    const contour = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / square);
    return [
      z,
      Array.from({ length: around }, (_, i) => {
        const angle = (i * tau) / around - Math.PI / 2;
        const y = contour(Math.sin(angle));
        return [contour(Math.cos(angle)) * (y > 0 ? width + (topWidth - width) * y : width), (top + bottom + y * (top - bottom)) / 2];
      })
    ];
  });
  return paint(
    toGeometry(`loft(${JSON.stringify(stations)},exact=true,align=false,interp="pchip",steps=${options.smoothness ?? 4}) | smooth(65) | rot(90,0,0)`),
    options.color
  );
}

export function block(w: number, h: number, d: number, square = 6, color?: Paint) {
  const section = { bottom: -h / 2, top: h / 2, width: w / 2, square };
  return loft(
    [
      { ...section, z: -d / 2 },
      { ...section, z: d / 2 }
    ],
    { color, smoothness: 1 }
  );
}

export function ellipsoid([x, y, z]: Vec3, color?: Paint, around = 16) {
  return paint(toGeometry(`sphere(1,segs=${clamp(Math.round(around), 3, 128)}) | scale(${x},${z},${y}) | smooth(65)`), color);
}

/** Combines render-ready buffers after game-specific vertex edits. */
export function merge(parts: readonly { geometry: Geometry; position?: Vec3; rotation?: Quat; scale?: number | Vec3; color?: Color }[]): Geometry {
  const vertices = new Float32Array(parts.reduce((size, part) => size + part.geometry.vertices.length, 0));
  const indices = new Uint32Array(parts.reduce((size, part) => size + part.geometry.indices.length, 0));
  let vertexOffset = 0;
  let indexOffset = 0;
  for (const { geometry, position = [0, 0, 0], rotation = [0, 0, 0, 1], scale = 1, color = [1, 1, 1] } of parts) {
    const [sx, sy, sz] = typeof scale === 'number' ? [scale, scale, scale] : scale;
    const [x, y, z, w] = rotation;
    const rotate = (a: number, b: number, c: number): Vec3 => {
      const i = 2 * (y * c - z * b);
      const j = 2 * (z * a - x * c);
      const k = 2 * (x * b - y * a);
      return [a + w * i + y * k - z * j, b + w * j + z * i - x * k, c + w * k + x * j - y * i];
    };
    vertices.set(geometry.vertices, vertexOffset);
    for (let i = vertexOffset; i < vertexOffset + geometry.vertices.length; i += stride) {
      const point = rotate(vertices[i]! * sx, vertices[i + 1]! * sy, vertices[i + 2]! * sz);
      const normal = rotate(vertices[i + 3]! / (sx || 1), vertices[i + 4]! / (sy || 1), vertices[i + 5]! / (sz || 1));
      const length = Math.hypot(...normal) || 1;
      vertices.set(
        point.map((value, axis) => value + position[axis]!),
        i
      );
      vertices.set(
        normal.map((value) => value / length),
        i + 3
      );
      for (let channel = 0; channel < 3; channel++) vertices[i + 6 + channel] = vertices[i + 6 + channel]! * color[channel]!;
    }
    const first = vertexOffset / stride;
    const flip = sx * sy * sz < 0;
    for (let i = 0; i < geometry.indices.length; i += 3) {
      indices.set(
        [first + geometry.indices[i]!, first + geometry.indices[i + (flip ? 2 : 1)]!, first + geometry.indices[i + (flip ? 1 : 2)]!],
        indexOffset + i
      );
    }
    vertexOffset += geometry.vertices.length;
    indexOffset += geometry.indices.length;
  }
  return { vertices, indices };
}

export function smoothNormals(geometry: Geometry) {
  const { vertices, indices } = geometry;
  const normals = new Map<string, number[]>();
  const point = (index: number) => Array.from(vertices.subarray(index * stride, index * stride + 3));
  const key = (index: number) =>
    point(index)
      .map((value) => Math.round(value * 1e5))
      .join(',');
  for (let i = 0; i < indices.length; i += 3) {
    const triangle = indices.subarray(i, i + 3);
    const [a, b, c] = Array.from(triangle, point);
    const [x, y, z] = b!.map((value, axis) => value - a![axis]!) as [number, number, number];
    const [u, v, w] = c!.map((value, axis) => value - a![axis]!) as [number, number, number];
    const normal = [y * w - z * v, z * u - x * w, x * v - y * u];
    const length = Math.hypot(...normal);
    if (!length) continue;
    for (const index of triangle) {
      const position = key(index);
      const old = normals.get(position) ?? [0, 0, 0];
      normals.set(
        position,
        old.map((value, axis) => value + normal[axis]! / length)
      );
    }
  }
  for (let index = 0; index < vertices.length / stride; index++) {
    const normal = normals.get(key(index));
    const length = normal && Math.hypot(...normal);
    if (length)
      vertices.set(
        normal!.map((value) => value / length),
        index * stride + 3
      );
  }
  return geometry;
}

export function smoothCurve(points: readonly Point[]) {
  const slope = (index: number) => {
    const a = points[Math.max(0, index - 1)]!;
    const b = points[Math.min(points.length - 1, index + 1)]!;
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  return (value: number) => {
    if (value <= points[0]![0]) return points[0]![1];
    if (value >= points.at(-1)![0]) return points.at(-1)![1];
    const i = points.findIndex(([x]) => x >= value) - 1;
    const [x0, y0] = points[i]!;
    const [x1, y1] = points[i + 1]!;
    const width = x1 - x0;
    const t = (value - x0) / width;
    const mix = t ** 2 * (3 - 2 * t);
    return y0 * (1 - mix) + y1 * mix + width * t * (1 - t) * ((1 - t) * slope(i) - t * slope(i + 1));
  };
}
