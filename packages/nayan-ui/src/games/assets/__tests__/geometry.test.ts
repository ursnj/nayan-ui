import { expect, mock, test } from 'bun:test';
import { createTestCore } from '../../../native/__tests__/core';

const native = { ...(await createTestCore()), geometryOptimize: undefined };
mock.module('../../../native/NativeNayanEngine', () => ({ default: native }));

mock.module('react-native', () => ({
  AssetRegistry: { getAssetByID: () => undefined },
  TurboModuleRegistry: { get: () => null },
  Image: { resolveAssetSource: () => null }
}));
const { optimizeGeometry, createGeometryLods, getGeometryStats, deformGeometry } = await import('../geometry');
const { loft, ellipsoid, smoothCurve } = await import('../loft');
const { parametricSurface } = await import('../surface');

test('mesh optimization reports missing native support and rejects invalid LOD ratios', () => {
  expect(() =>
    optimizeGeometry({
      vertices: new Float32Array(),
      indices: new Uint32Array()
    })
  ).toThrow('rebuild');
  expect(() => createGeometryLods({ vertices: new Float32Array(), indices: new Uint32Array() }, [0.5, 1])).toThrow('decrease');
});

test('parametric surfaces orient triangles and normals consistently', () => {
  const geometry = parametricSurface((u, v) => [u * 2, v * 3, 0], {
    uSegments: 3,
    vSegments: 2
  });
  expect(getGeometryStats(geometry)).toMatchObject({
    vertices: 12,
    triangles: 12,
    bounds: { min: [0, 0, 0], max: [2, 3, 0] }
  });
  for (let i = 0; i < geometry.vertices.length; i += 11) expect(geometry.vertices[i + 5]).toBeCloseTo(1, 6);
  const changed = deformGeometry(geometry, ([x, y]) => [x, y, x * 0.5]);
  expect(getGeometryStats(geometry).bounds!.size[2]).toBe(0);
  expect(getGeometryStats(changed).bounds!.size[2]).toBe(1);
  expect(changed.vertices[3]).toBeCloseTo(-1 / Math.sqrt(5), 6);
  expect(() => parametricSurface(() => [NaN, 0, 0])).toThrow('non-finite');
});

test('lofts have welded smooth seams, flat caps and usable UVs', () => {
  const g = loft(
    [
      { z: -1, bottom: -0.5, top: 0.5, width: 0.5, square: 2 },
      { z: 1, bottom: -0.5, top: 0.5, width: 0.5, square: 2 }
    ],
    { around: 16, smoothness: 1 }
  );
  expect(g.vertices.every(Number.isFinite)).toBe(true);
  for (const row of [0, 1]) for (let k = 0; k < 6; k++) expect(g.vertices[row * 17 * 11 + k]).toBeCloseTo(g.vertices[(row * 17 + 16) * 11 + k]!, 5);
  const firstCap = 2 * 17 * 11,
    secondCap = firstCap + 17 * 11;
  expect(g.vertices[firstCap + 5]).toBe(-1);
  expect(g.vertices[secondCap + 5]).toBe(1);
  expect(g.vertices[9]).toBe(0);
  expect(g.vertices[16 * 11 + 9]).toBe(1);
  expect(() => loft([])).toThrow('cross sections');
});

test('ellipsoids retain exact dimensions and smooth curves reject unordered knots', () => {
  const stats = getGeometryStats(ellipsoid([2, 3, 4]));
  expect(stats.bounds!.size).toEqual([4, 6, 8]);
  const curve = smoothCurve([
    [0, 2],
    [1, 3],
    [2, 1]
  ]);
  expect(curve(-1)).toBe(2);
  expect(curve(1)).toBe(3);
  expect(curve(3)).toBe(1);
  expect(() =>
    smoothCurve([
      [1, 0],
      [1, 1]
    ])
  ).toThrow('increasing');
});
