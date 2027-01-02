import NativeEngine from '../../native/NativeNayanEngine';
import { type MeshGeometry, registerMesh } from '../render/meshes';
import type { OptimizeOptions } from './geometry';
import { type Model, nativeGeometry } from './model';

/** Mesh data with 11 floats per vertex (position, normal, color, UV) and triangle indices. */
export type Geometry = MeshGeometry;

const native = () => {
  if (!NativeEngine) throw new Error('shapes: the native core is not linked into this build');
  if (typeof NativeEngine.meshCreate !== 'function') throw new Error("shapes: this app's native core predates custom shapes: rebuild it");
  return NativeEngine;
};

export type ShapeOptions = {
  /** Clean/optimize before upload, or simplify within an error bound. Built once, then shared. Default false. */
  optimize?: boolean | OptimizeOptions;
  /** Move the bounding box's center to the origin, so `position` is the middle. Default true. */
  center?: boolean;
  /** Scale so the largest side is this long (1 matches the built-in shapes). Default: keep the size. */
  fit?: number;
  /** How glossy, 0..1 (as for models): around 0.6 for a waxy apple, 0.85 for glass. Default 0. */
  shine?: number;
};

/**
 * Registers geometry as a mesh: pass the result as an entity's `mesh` (or a burst's), with any
 * `texture`, physics and picking. Colliders default to a box holding the shape. Mesh ids are
 * shared by models, fonts and shapes (about 4,080) and live for the whole app. Equal geometry/options
 * automatically reuse preparation and registration; input buffers may still be edited for a later
 * call. Material variants remain independent. Build geometry during scene setup, outside onUpdate.
 *
 * ```ts
 * const mesh = createShape(worldTerrain, { center: false });
 * world.spawn({ mesh, position: [0, 2, 0], physics: "dynamic" });
 * ```
 */
export function createShape(geometry: Geometry, options: ShapeOptions = {}): Model {
  const core = native();
  if (typeof core.shapePrepare !== 'function') throw new Error("createShape: rebuild the app with the engine's Rust asset preparation");
  const mesh = core.shapePrepare(
    geometry.vertices.byteOffset === 0 && geometry.vertices.byteLength === geometry.vertices.buffer.byteLength
      ? geometry.vertices.buffer
      : geometry.vertices.slice().buffer,
    geometry.indices.byteOffset === 0 && geometry.indices.byteLength === geometry.indices.buffer.byteLength
      ? geometry.indices.buffer
      : geometry.indices.slice().buffer,
    prepareOptions(options)
  );
  if (mesh < 0) throw new Error(`createShape: ${core.loadError()}`);
  return preparedModel(mesh, options.shine ?? 0);
}

/** Only small handle metadata stays in JS; native/WASM owns the expensive preparation cache. */
const preparedModels = new Map<number, Model>();
export function preparedModel(mesh: number, shine: number): Model {
  const cached = preparedModels.get(mesh);
  if (cached) return cached;
  let geometry: MeshGeometry | undefined;
  registerMesh(
    mesh,
    {
      // Only advanced CPU geometry queries materialize a JS/WASM copy; drawing stays in Rust.
      get geometry() {
        return (geometry ??= nativeGeometry(mesh));
      },
      shine: Math.max(0, Math.min(1, shine))
    },
    false
  );
  const [x, y, z] = native().modelSize(mesh);
  const model: Model = { id: mesh, size: [x!, y!, z!] };
  preparedModels.set(mesh, model);
  return model;
}
export function prepareOptions(options: ShapeOptions): string {
  const opt = options.optimize === true ? {} : options.optimize || null;
  return JSON.stringify({
    center: options.center ?? true,
    fit: options.fit ?? 0,
    shine: Math.max(0, Math.min(1, options.shine ?? 0)),
    optimize: opt && {
      ratio: opt.ratio ?? 1,
      error: opt.error ?? 0.001,
      lockBorders: opt.lockBorders ?? true
    }
  });
}
