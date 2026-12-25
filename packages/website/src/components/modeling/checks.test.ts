import { beforeAll, expect, test } from 'bun:test';
import { createBrowserEngine, type WasmCore } from '../../../../nayan-ui/src/native/BrowserEngine';
import { recipes } from '../examples/sculta-penguin/recipes';
import { modelingChecks } from './checks';

const wasm = Bun.file(new URL('../../../../nayan-ui/lib/web/engine_core_bg.wasm', import.meta.url));
const wasmModule = (await wasm.exists()) ? await WebAssembly.compile(await wasm.arrayBuffer()) : undefined;
const hasModeling = wasmModule && WebAssembly.Module.exports(wasmModule).some(({ name }) => name === 'engine_web_modeling_available');
let engine: ReturnType<typeof createBrowserEngine>;

beforeAll(async () => {
  if (!hasModeling) return;
  const { default: initialize } = await import('nayan-ui/wasm-runtime');
  engine = createBrowserEngine((await initialize({ module_or_path: wasmModule })) as unknown as WasmCore);
});

for (const { label, run } of modelingChecks) {
  test.skipIf(!hasModeling)(label, async () => {
    await run(async (code, options) => {
      const id = engine.modelingCreate!(JSON.stringify({ ...options, code }));
      return { id, size: engine.modelSize(id), animations: [], jointCount: 0 };
    });
  });
}

test.skipIf(!hasModeling)('the Sculta penguin meshes retain their rig origins', () => {
  const expected = {
    body: [-0.335, 0.72],
    eye: [-0.056, 0.056],
    eyelid: [-0.011, 0.01],
    lowerBill: [-0.019, 0.019],
    mouth: [-0.004, 0.033],
    flipperL: [-0.32, 0.045],
    flipperR: [-0.32, 0.045],
    foot: [0, 0.033],
    leg: [0, 1]
  };

  for (const part of Object.keys(recipes) as (keyof typeof recipes)[]) {
    const id = engine.modelingCreate!(JSON.stringify({ code: recipes[part], scene: true, center: false }));
    const vertices = new Float32Array(engine.modelVertices(id));
    let low = Infinity;
    let high = -Infinity;
    for (let i = 1; i < vertices.length; i += 11) {
      low = Math.min(low, vertices[i]!);
      high = Math.max(high, vertices[i]!);
    }
    expect(engine.modelIndices(id).byteLength, part).toBeGreaterThan(0);
    expect(low, part).toBeCloseTo(expected[part][0]!, 2);
    expect(high, part).toBeCloseTo(expected[part][1]!, 2);
  }
});
