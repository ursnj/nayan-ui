import { finishModel, type LoadedModel, type ModelOptions } from '../games/assets/model';
import NativeEngine from '../native/NativeNayanEngine';
import { prepareEngine } from '../native/prepare';
import type { Geometry } from '../games/assets/shape';

export type ModelingOptions = Pick<ModelOptions, 'center' | 'fit' | 'shine'> & {
  dialect?: 'pipe' | 'compact';
  unit?: 'm' | 'cm' | 'mm' | 'um' | 'in' | 'ft';
  /** Named part to build. Defaults to the last part when scene is false. */
  part?: string;
  /** Include every part in one renderable model. Omit part when this is true. */
  scene?: boolean;
};

/** Evaluates a modeling recipe in the Rust core and registers the resulting mesh. */
export async function createModel(code: string, options: ModelingOptions = {}): Promise<LoadedModel> {
  await prepareEngine();
  if (!NativeEngine?.modelingCreate) throw new Error('createModel: rebuild Nayan Engine with the modeling feature');
  const { shine = 0, ...recipe } = options;
  const mesh = NativeEngine.modelingCreate(JSON.stringify({ ...recipe, code }));
  return finishModel(NativeEngine, mesh, Number.isFinite(shine) ? Math.max(0, Math.min(1, shine)) : 0);
}

function tessellate(recipe: object): Geometry {
  if (!NativeEngine?.modelingGeometry) throw new Error('tessellateModel: warm up Nayan Engine with geometry support first');
  const { vertices, indices } = NativeEngine.modelingGeometry(JSON.stringify(recipe));
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}

/** Builds editable geometry from a modeling recipe after the engine has been warmed up. */
export function tessellateModel(code: string, options: Omit<ModelingOptions, 'shine'> = {}): Geometry {
  return tessellate({ ...options, code });
}

export function tessellateOutline(outline: readonly (readonly (readonly [number, number])[])[], depth: number, evenOdd: boolean): Geometry {
  return tessellate({ outline, depth, even_odd: evenOdd });
}
