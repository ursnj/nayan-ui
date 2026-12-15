import { expect, mock, test } from 'bun:test';
import { effects } from '../effects';
import type { BurstOptions, Entity } from '../types';
import type { World } from '../World';

function recorder() {
  const bursts: BurstOptions[] = [];
  const animations: unknown[][] = [];
  const world = {
    burst: mock((o: BurstOptions) => {
      bursts.push(o);
      return o.count ?? 0;
    }),
    animate: mock((...args: unknown[]) => {
      animations.push(args);
      return Promise.resolve();
    }),
    stopAnimation: mock(() => {})
  } as unknown as World;
  return { world, bursts, animations };
}

test('dust fades a single color by default and keeps several colors', () => {
  const { world, bursts } = recorder();
  effects.dust(world, { position: [1, 2, 3], color: [0.8, 0.7, 0.6, 0.5], size: 0.4, speed: 2, count: 6, lifetime: 0.5, spread: 1.2 });
  expect(bursts[0]).toEqual({
    position: [1, 2, 3],
    count: 6,
    mesh: 'puff',
    size: 0.4,
    speed: 2,
    lifetime: 0.5,
    gravity: 0,
    direction: undefined,
    spread: 1.2,
    color: [0.8, 0.7, 0.6, 0.5],
    endSize: 2,
    endColor: [0.8, 0.7, 0.6, 0]
  });
  effects.dust(world, {
    position: [0, 0, 0],
    color: [
      [2, 2, 2, 1],
      [1, 1, 0, 0.5]
    ],
    size: 1,
    speed: 1,
    count: 3,
    lifetime: 0.1,
    endSize: 1.8
  });
  expect(bursts[1]!.endColor).toBeUndefined();
  expect(bursts[1]!.endSize).toBe(1.8);
});

test('flash is one still glow that fades out', () => {
  const { world, bursts } = recorder();
  effects.flash(world, { position: [0, 1, 0], color: [2, 1.5, 0.5, 0.9], size: 3 });
  expect(bursts).toEqual([
    {
      position: [0, 1, 0],
      count: 1,
      mesh: 'flame',
      size: 3,
      speed: 0,
      lifetime: 0.22,
      gravity: 0,
      color: [2, 1.5, 0.5, 0.9],
      endSize: 2.2,
      endColor: [2, 1.5, 0.5, 0]
    }
  ]);
});

test('layered effects keep their composition', () => {
  const { world, bursts } = recorder();
  const base = { position: [0, 0, 0] as const, colors: [1, 0, 0] as const, size: 0.2, speed: 4, count: 20, lifetime: 1 };
  effects.confetti(world, base);
  expect(bursts.map((b) => b.mesh)).toEqual(['cube', 'cube', 'flame', 'flame']);
  bursts.length = 0;
  effects.shatter(world, { ...base, flash: false, dust: false });
  expect(bursts.map((b) => b.count)).toEqual([11, 12]);
  bursts.length = 0;
  effects.explosion(world, { position: [0, 0, 0], size: 1, speed: 2, count: 10, lifetime: 1, debris: [[0.3, 0.3, 0.3]] });
  expect(bursts.map((b) => b.mesh)).toEqual(['flame', 'puff', 'flame', 'puff', 'flame', 'cube']);
  for (const fx of [effects.sparkle, effects.splash, effects.sparks]) {
    bursts.length = 0;
    fx(world, base);
    expect(bursts.length).toBeGreaterThanOrEqual(3);
    expect(bursts.every((b) => b.position === base.position)).toBe(true);
  }
});

test('confetti and explosion accept a position and keep their default layers', () => {
  const { world, bursts } = recorder();
  const position = [1, 2, 3] as const;
  effects.confetti(world, { position });
  expect(bursts.map((b) => [b.mesh, b.count])).toEqual([
    ['cube', 18],
    ['cube', 10],
    ['flame', 5],
    ['flame', 1]
  ]);
  expect(bursts[0]!.color).toHaveLength(4);
  bursts.length = 0;
  effects.explosion(world, { position, flash: false });
  expect(bursts.map((b) => [b.mesh, b.count])).toEqual([
    ['puff', 12],
    ['flame', 5],
    ['puff', 6],
    ['flame', 10]
  ]);
  expect(bursts.every((b) => b.position === position)).toBe(true);
});

test('fire divides its count among flames, embers and smoke', () => {
  const { world, bursts } = recorder();
  const position = [1, 2, 3] as const;
  expect(effects.fire(world, { position, count: 10, lifetime: 1, smoke: '#4768' })).toBe(10);
  expect(bursts.map((b) => [b.mesh, b.count, b.lifetime])).toEqual([
    ['flame', 6, 1],
    ['flame', 2, 1.3],
    ['puff', 2, 2.6]
  ]);
  expect(bursts[2]!.color).toEqual([[0x44 / 255, 0x77 / 255, 0x66 / 255, 0x88 / 255]]);
  bursts.length = 0;
  expect(effects.fire(world, { position, count: 10, smoke: false })).toBe(10);
  expect(bursts.map((b) => [b.mesh, b.count])).toEqual([
    ['flame', 8],
    ['flame', 2]
  ]);
  bursts.length = 0;
  expect(effects.fire(world, { position, count: 0 })).toBe(0);
  expect(effects.smoke(world, { position, lifetime: 0 })).toBe(0);
  expect(bursts).toHaveLength(0);
});

test('layered presets skip empty effects and accept an empty debris list', () => {
  const { world, bursts } = recorder();
  const position = [0, 0, 0] as const;
  for (const effect of [effects.fire, effects.confetti, effects.explosion]) {
    effect(world, { position, colors: [] });
    effect(world, { position, count: 0 });
    effect(world, { position, lifetime: 0 });
  }
  expect(bursts).toHaveLength(0);
  effects.explosion(world, { position, debris: [] });
  expect(bursts).toHaveLength(5);
});

test('presets forward motion overrides and fade colors in the native burst', () => {
  const { world, bursts } = recorder();
  const options = {
    position: [1, 2, 3],
    colors: ['#f00', '#00f'],
    direction: [1, 0, 0],
    spread: 0,
    count: 3,
    speed: 4,
    gravity: 0,
    lifetime: 0.6,
    size: 0.5
  } as const;
  expect(effects.steam(world, options)).toBe(3);
  const { colors, ...motion } = options;
  expect(bursts[0]).toEqual({
    ...motion,
    mesh: 'puff',
    color: [
      [1, 0, 0, 1],
      [0, 0, 1, 1]
    ],
    endColor: [0.5, 0, 0.5, 0],
    endSize: 3.6
  });
});

test('pop swells, flashes and shrinks the piece away', async () => {
  const { world, animations } = recorder();
  await effects.pop(world, 7 as Entity, { scale: 2, color: [1, 0, 0] });
  expect(animations).toHaveLength(2);
  const shrink = animations[1]!;
  expect(shrink[1]).toEqual([{ scale: 2.7, at: 0.15 }, { scale: 1.8, at: 0.25 }, { scale: 2, at: 0.35 }, { scale: 0 }]);
  expect(shrink[2]).toEqual({ duration: effects.POP_TIME, delay: 0 });
});

test('color helpers glow and pale', () => {
  expect(effects.hot([0.5, 0.25, 0], 2)).toEqual([2, 1, 0, 1]);
  expect(effects.pale([0, 0.5, 1], 0.5, 0.4)).toEqual([0.5, 0.75, 1, 0.4]);
});
