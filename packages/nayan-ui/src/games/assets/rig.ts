import NativeEngine from '../../native/NativeNayanEngine';
import { prepareEngine } from '../../native/prepare';
import { meshInfo } from '../render/meshes';
import type { Vec3 } from '../types';
import type { Quat } from '../world/types';
import { finishModel, nativeGeometry, type LoadedModel, type Model } from './model';
import type { Geometry } from './shape';

export interface RigJoint {
  name: string;
  parent?: string;
  /** Pivot in the loaded model's Y-up coordinates, after centering and fitting. */
  position: Vec3;
}

export type RigTrack = {
  joint: string;
  /** Strictly increasing key times in seconds. */
  times: readonly number[];
  /** Hold each key until the next. Defaults to interpolation. */
  step?: boolean;
} & (
  { target: 'translation'; values: readonly Vec3[] } | { target: 'rotation'; values: readonly Quat[] } | { target: 'scale'; values: readonly Vec3[] }
);

export interface RigClip {
  name: string;
  /** Joint-local rotations and scales, or parent-space translations relative to the rest pivot. */
  tracks: readonly RigTrack[];
}

export interface ModelRig {
  joints: readonly RigJoint[];
  clips?: readonly RigClip[];
  /** Up to four influences per vertex in the registered mesh's vertex order. Defaults to distance-weighted nearby joints. */
  weights?: readonly (readonly { joint: string; weight: number }[])[];
}

/** Copies the registered vertex and index buffers in the order used by ModelRig.weights. */
export function getModelGeometry(model: Model): Geometry {
  if (!NativeEngine) throw new Error('getModelGeometry: the engine core is unavailable');
  const { vertices, indices } = nativeGeometry(model.id);
  if (!vertices.length) throw new Error('getModelGeometry: unknown model');
  return { vertices: vertices.slice(), indices: indices.slice() };
}

/** Adds a rig to a static model from createModel, loadModel, or createShape. Build once and reuse across entities. */
export async function rigModel(model: Model, rig: ModelRig): Promise<LoadedModel> {
  await prepareEngine();
  const native = NativeEngine;
  if (!native?.modelAttachRig) throw new Error('rigModel: rebuild Nayan Engine to enable procedural rigs');
  const mesh = native.modelAttachRig(model.id, JSON.stringify(rig));
  if (mesh < 0) throw new Error(`rigModel: ${native.loadError() || 'could not attach the rig'}`);
  return finishModel(native, mesh, meshInfo(model.id)?.shine ?? 0);
}
