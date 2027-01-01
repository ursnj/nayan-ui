import { describe, expect, mock, test } from 'bun:test';
import { createTestCore } from '../../../native/__tests__/core';

const native = await createTestCore();
mock.module('../../../native/NativeNayanEngine', () => ({ default: native }));

mock.module('react-native', () => ({
  AssetRegistry: { getAssetByID: () => undefined },
  TurboModuleRegistry: { get: () => null },
  Image: { resolveAssetSource: () => null }
}));