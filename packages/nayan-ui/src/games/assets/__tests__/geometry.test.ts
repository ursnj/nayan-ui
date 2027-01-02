import { expect, mock, test } from 'bun:test';
import { createTestCore } from '../../../native/__tests__/core';

const native = { ...(await createTestCore()), geometryOptimize: undefined };
mock.module('../../../native/NativeNayanEngine', () => ({ default: native }));

mock.module('react-native', () => ({
  AssetRegistry: { getAssetByID: () => undefined },
  TurboModuleRegistry: { get: () => null },
  Image: { resolveAssetSource: () => null }
}));
const { optimizeGeometry, createGeometryLods } = await import('../geometry');

test('mesh optimization reports missing native support and rejects invalid LOD ratios', () => {
  expect(() =>
    optimizeGeometry({
      vertices: new Float32Array(),
      indices: new Uint32Array()
    })
  ).toThrow('rebuild');
  expect(() => createGeometryLods({ vertices: new Float32Array(), indices: new Uint32Array() }, [0.5, 1])).toThrow('decrease');
});
