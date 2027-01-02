import { describe, expect, mock, test } from 'bun:test';

// Mock react-native so NativeEngine (TurboModuleRegistry) doesn't blow up outside RN.
mock.module('react-native', () => ({
  TurboModuleRegistry: { get: () => null },
  Image: { resolveAssetSource: () => null }
}));

const { VERTEX_FLOATS } = await import('../meshes');

describe('VERTEX_FLOATS', () => {
  test('is 11 (pos3 + normal3 + color3 + uv2)', () => {
    expect(VERTEX_FLOATS).toBe(11);
  });
});
