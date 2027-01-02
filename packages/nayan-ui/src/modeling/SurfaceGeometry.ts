import { FieldGraph, type FieldInput, generateMesh } from '../games/assets/procedural';
import type { Geometry } from '../games/assets/shape';
import type { Vec3 } from '../games/types';
import type { Color } from '../games/world/types';
import { tessellateModel } from './recipe';
import { merge, recolor, smoothNormals, type VertexColor, VERTEX_FLOATS } from './GeometryBuffers';
import { Path, type Point2 } from './Path';

const TAU = 2 * Math.PI;
type Fields<K extends string> = Readonly<Record<K, FieldInput>>;
type ColorFields = readonly [FieldInput, FieldInput, FieldInput];
type SurfaceKeys = 'u' | 'v' | 'x' | 'y' | 'z' | 'nx' | 'ny' | 'nz';
type Field<K extends string, T> = { build: (graph: FieldGraph, inputs: Fields<K>) => T };
type ColorField<K extends string> = Field<K, ColorFields>;
type SurfaceColor = Color | VertexColor | ColorField<SurfaceKeys>;
type CapColor = Color | ((radius: number, radians: number) => Color) | ColorField<'r' | 'angle'>;
type CutColor = Color | ((radius: number, height: number) => Color) | ColorField<'r' | 'y'>;
type Displacement = ((u: number, v: number) => number) | Field<'u' | 'v', FieldInput>;

export const surfaceColor = (build: ColorField<SurfaceKeys>['build']): ColorField<SurfaceKeys> => ({ build });
export const faceColor = (build: ColorField<'r' | 'angle'>['build']): ColorField<'r' | 'angle'> => ({ build });
export const sectionColor = (build: ColorField<'r' | 'y'>['build']): ColorField<'r' | 'y'> => ({ build });
export const surfaceDisplacement = (build: Field<'u' | 'v', FieldInput>['build']): Field<'u' | 'v', FieldInput> => ({ build });

const isField = <K extends string, T>(value: unknown): value is Field<K, T> => typeof value === 'object' && value !== null && 'build' in value;
const flat = (color: unknown): Color | undefined => (Array.isArray(color) ? (color as unknown as Color) : undefined);

/** Inputs are immutable samples of a profile, centerline, or cross-section, never a JS triangle mesh. */
function sample(graph: FieldGraph, index: FieldInput, values: readonly number[]): FieldInput {
  const lookup = (first: number, last: number): FieldInput => {
    if (first === last) return values[first]!;
    const middle = (first + last) >> 1;
    return graph.select(graph.sub(index, middle), lookup(first, middle), lookup(middle + 1, last));
  };
  return lookup(0, values.length - 1);
}

type Surface = { position: ColorFields; normal: ColorFields; uv?: readonly [FieldInput, FieldInput]; color?: ColorFields };

function surface(rows: number, cols: number, flip: boolean, build: (graph: FieldGraph) => Surface): Geometry {
  const graph = new FieldGraph();
  const { position, normal, uv = [graph.input('u'), graph.input('v')], color = [1, 1, 1] } = build(graph);
  const fields = (name: string, values: ColorFields): [string, string, string] => [
    graph.output(name + 'x', values[0]),
    graph.output(name + 'y', values[1]),
    graph.output(name + 'z', values[2])
  ];
  return generateMesh({
    fields: graph,
    parts: [
      {
        kind: 'surface',
        rows,
        cols,
        flip,
        position: fields('position', position),
        normal: fields('normal', normal),
        uv: [graph.output('texU', uv[0]), graph.output('texV', uv[1])],
        color: fields('color', color)
      }
    ]
  });
}

const rgb = (color: Color | undefined): ColorFields => (color ? [color[0], color[1], color[2]] : [1, 1, 1]);

function sideColor(f: FieldGraph, color: SurfaceColor | undefined, position: ColorFields, normal: ColorFields): ColorFields {
  return isField<SurfaceKeys, ColorFields>(color)
    ? color.build(f, {
        u: f.input('u'),
        v: f.input('v'),
        x: position[0],
        y: position[1],
        z: position[2],
        nx: normal[0],
        ny: normal[1],
        nz: normal[2]
      })
    : rgb(flat(color));
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scale = (p: Vec3, amount: number): Vec3 => [p[0] * amount, p[1] * amount, p[2] * amount];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const magnitude = (a: Vec3) => Math.hypot(...a);
const unit = (a: Vec3) => scale(a, 1 / (magnitude(a) || 1));
const cProduct = (f: FieldGraph, a: ColorFields, b: FieldInput): ColorFields => [f.mul(a[0], b), f.mul(a[1], b), f.mul(a[2], b)];
const cSum = (f: FieldGraph, a: ColorFields, b: ColorFields): ColorFields => [f.add(a[0], b[0]), f.add(a[1], b[1]), f.add(a[2], b[2])];

function cap(
  center: Vec3,
  x: Vec3,
  y: Vec3,
  normal: Vec3,
  radii: number | readonly number[],
  sweep: number,
  sides: number,
  rings: number,
  color?: CapColor
) {
  const geometry = surface(rings, sides, dot(cross(x, y), normal) > 0, (f) => {
    const r = f.input('v');
    const angle = f.mul(f.input('u'), sweep);
    const radius = typeof radii === 'number' ? radii : sample(f, f.input('col'), radii);
    const cos = f.mul(f.cos(angle), r);
    const sin = f.mul(f.sin(angle), r);
    const local = cSum(f, cProduct(f, x, f.mul(cos, radius)), cProduct(f, y, f.mul(sin, radius)));
    return {
      position: cSum(f, center, local),
      normal,
      uv: [f.mix(0.5, 1, cos), f.mix(0.5, 1, sin)],
      color: isField<'r' | 'angle', ColorFields>(color) ? color.build(f, { r, angle }) : rgb(flat(color))
    };
  });
  return typeof color === 'function'
    ? recolor(geometry, ({ u, v }) => color(Math.hypot(u - 0.5, v - 0.5) * 2, (Math.atan2(v - 0.5, u - 0.5) + TAU) % TAU))
    : geometry;
}

type LatheOptions = {
  segments?: number;
  sweep?: number;
  displace?: Displacement;
  color?: SurfaceColor;
  capColor?: CapColor;
  capRings?: number;
  cutColor?: CutColor;
  cutSteps?: number;
};

/** The profile, field-driven skin, and the separate colored cut faces share one native surface description. */
export function lathe(profile: Path | readonly (readonly [number, number])[], options: LatheOptions = {}): Geometry {
  const outline =
    profile instanceof Path
      ? (profile.toContours()[0] ?? []).map(([x, y]): Point2 => [Math.abs(x), -y])
      : profile.map(([r, y]): Point2 => [Math.abs(r), y]);
  const points = outline.filter(([r, y], i) => !i || Math.hypot(r - outline[i - 1]![0], y - outline[i - 1]![1]) > 1e-9);
  if (points.length < 2 || points.some((point) => !point.every(Number.isFinite))) throw new Error('A lathe needs two distinct finite profile points');
  const last = points.length - 1;
  if (points[0]![1] < points[last]![1]) points.reverse();
  const segments = Math.max(3, Math.round(options.segments ?? 32));
  const sweep = Math.min(TAU, Math.max(0.001, options.sweep ?? TAU));
  const full = sweep >= TAU - 1e-6;
  const edges = points.slice(1).map(([r, y], i): Point2 => {
    const [r0, y0] = points[i]!;
    const length = Math.hypot(r - r0, y - y0);
    return [(y0 - y) / length, (r - r0) / length];
  });
  const normals = points.map(([r], i): Point2 => {
    if (r < 1e-6 && (!i || i === last)) return [0, i ? -1 : 1];
    const [a, b] = edges[Math.max(0, i - 1)]!;
    const [c, d] = edges[Math.min(last - 1, i)]!;
    const length = Math.hypot(a + c, b + d) || 1;
    return [(a + c) / length, (b + d) / length];
  });
  const side = surface(last, segments, true, (f) => {
    const u = f.input('u');
    const v = f.input('v');
    const row = f.input('row');
    const a = f.mul(u, sweep);
    const cosine = f.cos(a);
    const sine = f.neg(f.sin(a));
    const r = sample(
      f,
      row,
      points.map((p) => p[0])
    );
    const y = sample(
      f,
      row,
      points.map((p) => p[1])
    );
    const nr = sample(
      f,
      row,
      normals.map((p) => p[0])
    );
    const ny = sample(
      f,
      row,
      normals.map((p) => p[1])
    );
    const normal: ColorFields = [f.mul(nr, cosine), ny, f.mul(nr, sine)];
    let position: ColorFields = [f.mul(r, cosine), y, f.mul(r, sine)];
    if (isField<'u' | 'v', FieldInput>(options.displace)) {
      const around = f.select(f.sub(r, 1e-6), 0, full ? f.select(f.sub(1, u), 0, u) : u);
      position = cSum(f, position, cProduct(f, normal, options.displace.build(f, { u: around, v })));
    }
    return { position, normal, color: sideColor(f, options.color, position, normal) };
  });
  if (typeof options.displace === 'function') {
    for (let at = 0; at < side.vertices.length; at += VERTEX_FLOATS) {
      const u = side.vertices[at + 9]!;
      const v = side.vertices[at + 10]!;
      const r = points[Math.round(v * last)]![0];
      const offset = options.displace(r < 1e-6 || (full && u === 1) ? 0 : u, v);
      for (let axis = 0; axis < 3; axis++) {
        side.vertices[at + axis] = side.vertices[at + axis]! + side.vertices[at + axis + 3]! * offset;
      }
    }
  }
  if (options.displace) smoothNormals(side);
  if (typeof options.color === 'function') recolor(side, options.color);
  const parts = [{ geometry: side }];
  const capColor = options.capColor ?? flat(options.color);
  const capRings = options.capRings ?? (flat(capColor) || !capColor ? 1 : 12);
  for (const index of [0, last]) {
    const [r, y] = points[index]!;
    if (r >= 1e-6) parts.push({ geometry: cap([0, y, 0], [1, 0, 0], [0, 0, -1], [0, index ? -1 : 1, 0], r, sweep, segments, capRings, capColor) });
  }
  if (!full) {
    const cutColor = options.cutColor ?? flat(options.color);
    const cutSteps = options.cutSteps ?? (flat(cutColor) || !cutColor ? 1 : 12);
    const cut = cutProfile(points);
    parts.push({ geometry: crossSection(cut, 0, cutSteps, true, cutColor) }, { geometry: crossSection(cut, sweep, cutSteps, false, cutColor) });
  }
  return parts.length === 1 ? side : merge(parts);
}

function cutProfile(points: Point2[]): Point2[] {
  if (points.every((p, i) => i === 0 || p[1] <= points[i - 1]![1] + 1e-9)) return points;
  const heights = [...new Set(points.map((p) => p[1]))].sort((a, b) => b - a);
  return heights.map((height) => {
    let radius = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, low] = points[i - 1]!;
      const [b, high] = points[i]!;
      if ((height - low) * (height - high) <= 0)
        radius = Math.max(radius, high === low ? Math.max(a, b) : a + ((b - a) * (height - low)) / (high - low));
    }
    return [radius, height];
  });
}

function crossSection(points: Point2[], angle: number, steps: number, first: boolean, color?: CutColor): Geometry {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const geometry = surface(points.length - 1, steps, first, (f) => {
    const row = f.input('row');
    const r = f.input('u');
    const radius = f.mul(
      r,
      sample(
        f,
        row,
        points.map((p) => p[0])
      )
    );
    const y = sample(
      f,
      row,
      points.map((p) => p[1])
    );
    return {
      position: [f.mul(radius, cosine), y, f.mul(radius, -sine)],
      normal: first ? [0, 0, 1] : [-sine, 0, -cosine],
      color: isField<'r' | 'y', ColorFields>(color) ? color.build(f, { r, y }) : rgb(flat(color))
    };
  });
  return typeof color === 'function' ? recolor(geometry, ({ u, position }) => color(u, position[1])) : geometry;
}

type TubeOptions = {
  radius?: number | ((t: number) => number);
  shape?: (around: number) => number;
  sides?: number;
  smoothness?: number;
  caps?: boolean;
  closed?: boolean;
  color?: SurfaceColor;
  capColor?: CapColor;
};

function sampleCurve(path: readonly Vec3[], closed: boolean, steps: number): Vec3[] {
  const size = path.length;
  const point = (i: number) => path[closed ? (i + size) % size : Math.max(0, Math.min(size - 1, i))]!;
  const rings = (size - (closed ? 0 : 1)) * steps;
  return Array.from({ length: rings + 1 }, (_, index) => {
    if (index === rings) return point(closed ? 0 : size - 1);
    const i = Math.floor(index / steps);
    const t = (index % steps) / steps;
    const [a, b, c, d] = [point(i - 1), point(i), point(i + 1), point(i + 2)];
    const axis = (k: 0 | 1 | 2) =>
      (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t ** 3) / 2;
    return [axis(0), axis(1), axis(2)];
  });
}

function frames(curve: readonly Vec3[], closed: boolean) {
  const last = curve.length - 1;
  const tangents = curve.map((center, i) => {
    const before = curve[closed && !i ? last - 1 : Math.max(0, i - 1)]!;
    const after = curve[closed && i === last ? 1 : Math.min(last, i + 1)]!;
    const delta = sub(after, before);
    return unit(magnitude(delta) > 1e-9 ? delta : i ? sub(center, before) : sub(after, center));
  });
  const initial = tangents[0]!;
  if (closed) tangents[last] = initial;
  let normal = unit(cross(initial, Math.abs(initial[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  let previous = initial;
  const result = tangents.map((t) => {
    const axis = cross(previous, t);
    const cosine = Math.min(1, Math.max(-1, dot(previous, t)));
    if (cosine > -1 + 1e-8) {
      const turn = cross(axis, normal);
      normal = add(add(normal, turn), scale(cross(axis, turn), 1 / (1 + cosine)));
    }
    normal = unit(sub(normal, scale(t, dot(normal, t))));
    previous = t;
    return { tangent: t, normal, binormal: cross(t, normal) };
  });
  if (closed) {
    const end = result[last]!.normal;
    const start = result[0]!.normal;
    const correction = Math.atan2(dot(initial, cross(end, start)), dot(end, start));
    let length = 0;
    const distances = curve.map((point, i) => (i ? (length += magnitude(sub(point, curve[i - 1]!))) : 0));
    result.forEach((frame, i) => {
      const angle = (correction * distances[i]!) / length;
      frame.normal = add(scale(frame.normal, Math.cos(angle)), scale(frame.binormal, Math.sin(angle)));
      frame.binormal = cross(frame.tangent, frame.normal);
    });
    result[last] = result[0]!;
  }
  return result;
}

/** Frame the sampled rail once. The engine expands the cross-section and both end caps. */
export function tube(points: readonly Vec3[], options: TubeOptions = {}): Geometry {
  const closed = options.closed ?? false;
  if (points.some((p) => !p.every(Number.isFinite))) throw new Error('Tube coordinates must be finite');
  const path = points.filter((p, i) => !i || magnitude(sub(p, points[i - 1]!)) > 1e-9);
  if (closed && path.length > 1 && magnitude(sub(path[0]!, path.at(-1)!)) <= 1e-9) path.pop();
  if (path.length < (closed ? 3 : 2)) throw new Error('Tube needs distinct rail points');
  const steps = Math.max(1, Math.round(options.smoothness ?? 8));
  const sides = Math.max(3, Math.round(options.sides ?? 12));
  const curve = sampleCurve(path, closed, steps);
  const frame = frames(curve, closed);
  const last = curve.length - 1;
  const radius = options.radius ?? 0.1;
  const radii = curve.map((_, i) => Math.max(0, typeof radius === 'function' ? radius(closed && i === last ? 0 : i / last) : radius));
  const outline = options.shape && Array.from({ length: sides + 1 }, (_, i) => options.shape!(i === sides ? 0 : i / sides));
  const body = surface(last, sides, false, (f) => {
    const row = f.input('row');
    const angle = f.mul(f.fract(f.input('u')), TAU);
    const direction = (values: readonly Vec3[]): ColorFields =>
      [0, 1, 2].map((axis) =>
        sample(
          f,
          row,
          values.map((p) => p[axis]!)
        )
      ) as unknown as ColorFields;
    const normal = cSum(
      f,
      cProduct(f, direction(frame.map((p) => p.normal)), f.cos(angle)),
      cProduct(f, direction(frame.map((p) => p.binormal)), f.sin(angle))
    );
    const ringRadius = sample(f, row, radii);
    const localRadius = outline ? f.mul(ringRadius, sample(f, f.input('col'), outline)) : ringRadius;
    const position = cSum(f, direction(curve), cProduct(f, normal, localRadius));
    return { position, normal, color: sideColor(f, options.color, position, normal) };
  });
  if (outline || typeof radius === 'function') smoothNormals(body);
  if (typeof options.color === 'function') recolor(body, options.color);
  const parts = [{ geometry: body }];
  if (!closed && (options.caps ?? true)) {
    const color = options.capColor ?? flat(options.color);
    const rings = flat(color) || !color ? 1 : 8;
    for (const i of [0, last]) {
      const radius = radii[i]!;
      if (radius < 1e-6) continue;
      const { normal, binormal, tangent } = frame[i]!;
      parts.push({
        geometry: cap(
          curve[i]!,
          normal,
          binormal,
          scale(tangent, i ? 1 : -1),
          outline ? outline.map((s) => s * radius) : radius,
          TAU,
          sides,
          rings,
          color
        )
      });
    }
  }
  return parts.length === 1 ? body : merge(parts);
}

export interface LoftSection {
  z: number;
  bottom: number;
  top: number;
  width: number;
  topWidth?: number;
  square?: number;
}
type SculptColor = Color | ((position: Vec3, normal: Vec3) => Color);
type LoftOptions = { around?: number; smoothness?: number; color?: SculptColor };

function sculptColor(geometry: Geometry, color?: SculptColor): Geometry {
  return typeof color === 'function'
    ? recolor(geometry, ({ position, normal }) => color(position, normal))
    : color
      ? recolor(geometry, color)
      : geometry;
}

/** Loft stations are in the game's Z direction, so rotate the modeling coordinates before export. */
export function loft(sections: readonly LoftSection[], options: LoftOptions = {}): Geometry {
  const around = options.around ?? 32;
  const ordered = sections[0]!.z > sections.at(-1)!.z ? [...sections].reverse() : sections;
  const stations = ordered.map(({ z, bottom, top, width, topWidth = width, square = 4 }) => [
    z,
    Array.from({ length: around }, (_, i) => {
      const angle = -Math.PI / 2 + (i * TAU) / around;
      const contour = (axis: number) => Math.sign(axis) * Math.abs(axis) ** (2 / square);
      const y = contour(Math.sin(angle));
      return [contour(Math.cos(angle)) * (y > 0 ? width + (topWidth - width) * y : width), (bottom + top + y * (top - bottom)) / 2];
    })
  ]);
  return sculptColor(
    tessellateModel(
      `shape = loft(${JSON.stringify(stations)},interp="pchip",steps=${options.smoothness ?? 4},exact=true,align=false) | smooth(65) | rot(90,0,0)`,
      { center: false }
    ),
    options.color
  );
}

export function block(w: number, h: number, d: number, square = 6, color?: SculptColor): Geometry {
  return loft(
    [
      { z: -d / 2, bottom: -h / 2, top: h / 2, width: w / 2, square },
      { z: d / 2, bottom: -h / 2, top: h / 2, width: w / 2, square }
    ],
    { around: 16, smoothness: 1, color }
  );
}

export function ellipsoid([x, y, z]: Vec3, color?: SculptColor, around = 16): Geometry {
  return sculptColor(tessellateModel(`shape = ellipsoid(${x},${z},${y},segs=${around},rings=8) | smooth(180)`, { center: true }), color);
}

/** Smooth Hermite interpolation through increasing [x,value] points; clamped beyond the ends. */
export function smoothCurve(points: readonly (readonly [number, number])[]): (x: number) => number {
  if (points.length < 2 || points.some((p, i) => !p.every(Number.isFinite) || (i > 0 && p[0] <= points[i - 1]![0])))
    throw new Error('smoothCurve: needs increasing finite points');
  const n = points.length;
  const slope = (i: number) => {
    const a = points[Math.max(0, i - 1)]!,
      b = points[Math.min(n - 1, i + 1)]!;
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  return (x) => {
    if (x <= points[0]![0]) return points[0]![1];
    if (x >= points[n - 1]![0]) return points[n - 1]![1];
    let i = 0;
    while (points[i + 1]![0] < x) i++;
    const [x0, y0] = points[i]!,
      [x1, y1] = points[i + 1]!,
      h = x1 - x0,
      t = (x - x0) / h;
    return (
      (2 * t * t * t - 3 * t * t + 1) * y0 +
      (t * t * t - 2 * t * t + t) * h * slope(i) +
      (-2 * t * t * t + 3 * t * t) * y1 +
      (t * t * t - t * t) * h * slope(i + 1)
    );
  };
}
