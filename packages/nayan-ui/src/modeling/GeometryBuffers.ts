import type { Geometry } from '../games/assets/shape';
import type { Vec3 } from '../games/types';
import type { Color, Quat } from '../games/world/types';

export const VERTEX_FLOATS = 11;

export type SurfacePoint = { u: number; v: number; position: Vec3; normal: Vec3 };
export type VertexColor = (point: SurfacePoint) => Color;

/** Edits vertex colors on a model prepared by the engine. */
export function recolor(geometry: Geometry, color: Color | VertexColor): Geometry {
  const vertices = geometry.vertices;
  for (let at = 0; at < vertices.length; at += VERTEX_FLOATS) {
    const rgb =
      typeof color === 'function'
        ? color({
            u: vertices[at + 9]!,
            v: vertices[at + 10]!,
            position: [vertices[at]!, vertices[at + 1]!, vertices[at + 2]!],
            normal: [vertices[at + 3]!, vertices[at + 4]!, vertices[at + 5]!]
          })
        : color;
    vertices.set([rgb[0], rgb[1], rgb[2]], at + 6);
  }
  return geometry;
}

export type GeometryPart = {
  geometry: Geometry;
  position?: Vec3;
  /** A quaternion [x, y, z, w], as entities use. */
  rotation?: Quat;
  scale?: Vec3 | number;
  /** Multiplies the part's vertex colors: an apple's red body, brown stem and green leaf in one mesh. */
  color?: Color;
};

/**
 * Bakes parts into one geometry, each scaled, rotated, moved and colored. One mesh draws in one
 * instanced call and moves, spins and slices as one entity.
 */
export function merge(parts: readonly GeometryPart[]): Geometry {
  const vertexCount = parts.reduce((n, p) => n + p.geometry.vertices.length, 0);
  const indexCount = parts.reduce((n, p) => n + p.geometry.indices.length, 0);
  const vertices = new Float32Array(vertexCount);
  const indices = new Uint32Array(indexCount);
  let vo = 0;
  let io = 0;
  for (const part of parts) {
    const [px, py, pz] = part.position ?? [0, 0, 0];
    const s = part.scale ?? 1;
    const [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s;
    const [qx, qy, qz, qw] = part.rotation ?? [0, 0, 0, 1];
    const rotate = (x: number, y: number, z: number): Vec3 => {
      // v + 2w(q x v) + 2(q x (q x v))
      const tx = 2 * (qy * z - qz * y);
      const ty = 2 * (qz * x - qx * z);
      const tz = 2 * (qx * y - qy * x);
      return [x + qw * tx + (qy * tz - qz * ty), y + qw * ty + (qz * tx - qx * tz), z + qw * tz + (qx * ty - qy * tx)];
    };
    const src = part.geometry.vertices;
    const first = vo / VERTEX_FLOATS;
    for (let v = 0; v < src.length; v += VERTEX_FLOATS) {
      const p = rotate(src[v]! * sx, src[v + 1]! * sy, src[v + 2]! * sz);
      // Normals scale inversely (a squashed sphere's normals tilt toward its flat sides).
      const n = rotate(src[v + 3]! / sx, src[v + 4]! / sy, src[v + 5]! / sz);
      const len = Math.hypot(n[0], n[1], n[2]);
      const o = vo + v;
      vertices[o] = p[0] + px;
      vertices[o + 1] = p[1] + py;
      vertices[o + 2] = p[2] + pz;
      // Zero normals (camera-facing sprites) stay zero.
      vertices[o + 3] = len > 0 ? n[0] / len : 0;
      vertices[o + 4] = len > 0 ? n[1] / len : 0;
      vertices[o + 5] = len > 0 ? n[2] / len : 0;
      const c = part.color ?? [1, 1, 1];
      vertices[o + 6] = src[v + 6]! * c[0];
      vertices[o + 7] = src[v + 7]! * c[1];
      vertices[o + 8] = src[v + 8]! * c[2];
      vertices[o + 9] = src[v + 9]!;
      vertices[o + 10] = src[v + 10]!;
    }
    const mirrored = sx * sy * sz < 0; // turns triangles inside out: flip them back
    const si = part.geometry.indices;
    for (let t = 0; t < si.length; t += 3) {
      indices[io + t] = si[t]! + first;
      indices[io + t + 1] = si[t + (mirrored ? 2 : 1)]! + first;
      indices[io + t + 2] = si[t + (mirrored ? 1 : 2)]! + first;
    }
    vo += src.length;
    io += si.length;
  }
  return { vertices, indices };
}

/**
 * Recomputes corner-angle-weighted normals in place, welding UV seams and poles at 1e-5 units.
 * Call on a sculpted surface before merging caps or other hard edges:
 * coincident vertices share a normal. Degenerate faces leave the original normals intact.
 */
export function smoothNormals(g: Geometry): Geometry {
  const v = g.vertices;
  const key = (i: number) =>
    `${Math.round(v[i * VERTEX_FLOATS]! * 1e5)},${Math.round(v[i * VERTEX_FLOATS + 1]! * 1e5)},${Math.round(v[i * VERTEX_FLOATS + 2]! * 1e5)}`;
  const sums = new Map<string, [number, number, number]>();
  const keys: string[] = [];
  for (let i = 0; i < v.length / VERTEX_FLOATS; i++) keys.push(key(i));
  const idx = g.indices;
  for (let t = 0; t + 2 < idx.length; t += 3) {
    if (idx[t]! >= keys.length || idx[t + 1]! >= keys.length || idx[t + 2]! >= keys.length) continue;
    const [a, b, c] = [idx[t]! * VERTEX_FLOATS, idx[t + 1]! * VERTEX_FLOATS, idx[t + 2]! * VERTEX_FLOATS];
    const e1 = [v[b]! - v[a]!, v[b + 1]! - v[a + 1]!, v[b + 2]! - v[a + 2]!];
    const e2 = [v[c]! - v[a]!, v[c + 1]! - v[a + 1]!, v[c + 2]! - v[a + 2]!];
    const f = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const length = Math.hypot(f[0]!, f[1]!, f[2]!);
    if (length === 0 || !Number.isFinite(length)) continue;
    for (let corner = 0; corner < 3; corner++) {
      const i = idx[t + corner]!;
      const next = idx[t + ((corner + 1) % 3)]! * VERTEX_FLOATS;
      const previous = idx[t + ((corner + 2) % 3)]! * VERTEX_FLOATS;
      let dot = 0;
      for (let axis = 0; axis < 3; axis++) {
        const origin = v[i * VERTEX_FLOATS + axis]!;
        dot += (v[next + axis]! - origin) * (v[previous + axis]! - origin);
      }
      const weight = Math.atan2(length, dot) / length;
      const k = keys[i]!;
      const sum = sums.get(k) ?? [0, 0, 0];
      sum[0] += f[0]! * weight;
      sum[1] += f[1]! * weight;
      sum[2] += f[2]! * weight;
      sums.set(k, sum);
    }
  }
  for (let i = 0; i < keys.length; i++) {
    const n = sums.get(keys[i]!);
    const len = n ? Math.hypot(n[0], n[1], n[2]) : 0;
    if (len > 1e-12) v.set([n![0] / len, n![1] / len, n![2] / len], i * VERTEX_FLOATS + 3);
  }
  return g;
}
