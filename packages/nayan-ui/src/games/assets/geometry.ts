import type { NativeGeometry } from '../../native/EngineBridge';
import NativeEngine from '../../native/NativeNayanEngine';
import type { Vec3 } from '../types';
import { type Geometry, smoothNormals } from './shape';

function unpack(buffers: NativeGeometry): Geometry {
  if (!(buffers.vertices instanceof ArrayBuffer) || !(buffers.indices instanceof ArrayBuffer))
    throw new Error('optimizeGeometry: invalid native geometry result');
  return {
    vertices: new Float32Array(buffers.vertices),
    indices: new Uint32Array(buffers.indices)
  };
}

export interface OptimizeOptions {
  /** Target triangle fraction in (0,1]. Default 1: lossless cleanup, welding and GPU cache ordering. */
  ratio?: number;
  /** Maximum relative error, 0..1, against the largest dimension, with attribute error included. Default 0.001. */
  error?: number;
  /** Keep open borders fixed, useful for separately generated terrain chunks. Default true. */
  lockBorders?: boolean;
}

const wholeBuffer = (array: Float32Array | Uint32Array): ArrayBuffer =>
  (array.byteOffset === 0 && array.byteLength === array.buffer.byteLength ? array.buffer : array.slice().buffer) as ArrayBuffer;

/**
 * Returns new geometry, preserving the input and its normal/color/UV seams. Removes degenerate
 * triangles and unused/identical vertices, simplifies within the error bound, then orders buffers
 * for GPU reuse. The error bound may prevent reaching the requested ratio. Opaque static meshes only:
 * do not use on skinning buffers or meshes whose vertex indices are used by external code.
 */
export function optimizeGeometry(geometry: Geometry, options: OptimizeOptions = {}): Geometry {
  if (typeof NativeEngine?.geometryOptimize !== 'function')
    throw new Error("optimizeGeometry: rebuild the app with the engine's native mesh optimizer");
  return unpack(
    NativeEngine.geometryOptimize(
      wholeBuffer(geometry.vertices),
      wholeBuffer(geometry.indices),
      options.ratio ?? 1,
      options.error ?? 0.001,
      options.lockBorders ?? true
    )
  );
}

/**
 * Independently simplifies the original at each requested ratio, avoiding accumulated error.
 * Cache/register the results once. The caller selects a level when camera distance changes.
 */
export function createGeometryLods(
  geometry: Geometry,
  ratios: readonly number[] = [1, 0.5, 0.25],
  options: Omit<OptimizeOptions, 'ratio'> = {}
): Geometry[] {
  if (ratios.length === 0 || ratios.some((r, i) => !Number.isFinite(r) || r <= 0 || r > 1 || (i > 0 && r >= ratios[i - 1]!)))
    throw new Error('createGeometryLods: ratios must strictly decrease within (0, 1]');
  return ratios.map((ratio) => optimizeGeometry(geometry, { ...options, ratio }));
}

export interface GeometryStats {
  vertices: number;
  triangles: number;
  /** CPU geometry bytes, excluding registration/driver copies. */
  bytes: number;
  bounds: { min: Vec3; max: Vec3; size: Vec3 } | null;
}

/** Cheap counts and bounds without registering a mesh. */
export function getGeometryStats(geometry: Geometry): GeometryStats {
  const v = geometry.vertices;
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i += 11)
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k]!, v[i + k]!);
      max[k] = Math.max(max[k]!, v[i + k]!);
    }
  return {
    vertices: v.length / 11,
    triangles: geometry.indices.length / 3,
    bytes: v.byteLength + geometry.indices.byteLength,
    bounds: v.length ? { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] } : null
  };
}

/** Copies/sculpts one smooth surface and updates its normals. Deform hard-edged parts separately. */
export function deformGeometry(geometry: Geometry, deform: (position: Vec3, uv: readonly [number, number]) => Vec3): Geometry {
  const vertices = geometry.vertices.slice();
  for (let i = 0; i < vertices.length; i += 11) {
    const point = deform([vertices[i]!, vertices[i + 1]!, vertices[i + 2]!], [vertices[i + 9]!, vertices[i + 10]!]);
    if (point.some((v) => !Number.isFinite(v))) throw new Error('deformGeometry: position must be finite');
    vertices.set(point, i);
  }
  return smoothNormals({ vertices, indices: geometry.indices.slice() });
}
