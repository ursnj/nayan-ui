import { finishModel, type LoadedModel, type ModelOptions } from '../games/assets/model';
import NativeEngine from '../native/NativeNayanEngine';
import { prepareEngine } from '../native/prepare';

export type ModelingOptions = Pick<ModelOptions, 'center' | 'fit' | 'shine'> & {
  dialect?: 'pipe' | 'compact';
  unit?: 'm' | 'cm' | 'mm' | 'um' | 'in' | 'ft';
  /** Named part to build. Defaults to the last part when scene is false. */
  part?: string;
  /** Include every part in one renderable model. Omit part when this is true. */
  scene?: boolean;
};

/** Evaluates a Sculta recipe in the Rust core and registers a new model without a file. */
export async function createModel(code: string, options: ModelingOptions = {}): Promise<LoadedModel> {
  await prepareEngine();
  if (!NativeEngine?.modelingCreate) throw new Error('createModel: rebuild Nayan Engine with the modeling feature');
  const { shine = 0, ...recipe } = options;
  const mesh = NativeEngine.modelingCreate(JSON.stringify({ ...recipe, code }));
  return finishModel(NativeEngine, mesh, Number.isFinite(shine) ? Math.max(0, Math.min(1, shine)) : 0);
}
