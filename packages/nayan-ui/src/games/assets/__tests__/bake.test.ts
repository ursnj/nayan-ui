import { describe, expect, mock, test } from 'bun:test';
import { createTestCore } from '../../../native/__tests__/core';

const native = await createTestCore();
mock.module('../../../native/NativeNayanEngine', () => ({ default: native }));

mock.module('react-native', () => ({
  AssetRegistry: { getAssetByID: () => undefined },
  TurboModuleRegistry: { get: () => null },
  Image: { resolveAssetSource: () => null }
}));

describe('baked models', () => {
  test('a model bakes into an anti-aliased picture framed around it, shaded as under its light', async () => {
    const { createModel } = await import('../../../modeling');
    const { bakeModel, textureImage } = await import('../texture');
    const ball = await createModel('part = sphere(0.5,segs=48,rings=24)', { center: false });
    const ambient = 0.5;
    const k = 1 / (ambient * 0.8 + (1 - ambient));
    const light = { direction: [0, 0, 1] as [number, number, number], ambient, color: [k, k, k] as [number, number, number] };
    const baked = bakeModel(null, { size: 32, light, padding: 0.1, parts: [{ model: ball, color: [1, 0.5, 0.25] }] });
    expect(baked.texture).toMatchObject({ width: 32, height: 32 });
    expect(Math.abs(baked.center[0]) + Math.abs(baked.center[1])).toBeLessThan(1e-3);
    expect(baked.extent).toBeCloseTo(0.5 * 1.2, 3);
    const { pixels } = textureImage(baked.texture.id);
    const at = (x: number, y: number) => Array.from(pixels.subarray((y * 32 + x) * 4, (y * 32 + x) * 4 + 4));
    // The middle faces the light: its own color, opaque.
    const [r, g, b, a] = at(16, 16);
    expect(a).toBe(255);
    expect(Math.abs(r! - 255) + Math.abs(g! - 128) + Math.abs(b! - 64)).toBeLessThan(16);
    // Corners are empty; the rim is partly covered (smooth edges).
    expect(at(0, 0)[3]).toBe(0);
    expect(pixels.some((v, i) => i % 4 === 3 && v > 0 && v < 255)).toBe(true);
  });
});
