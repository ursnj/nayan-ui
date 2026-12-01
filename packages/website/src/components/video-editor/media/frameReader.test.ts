import { expect, test } from "bun:test";
import type { VideoSample, VideoSampleSink } from "mediabunny";
import { SequentialVideoReader } from "./frameReader";

function sample(timestamp: number, close: () => void): VideoSample {
  return { timestamp, close, duration: 0.1, displayWidth: 320, displayHeight: 180 } as VideoSample;
}

test("reverse playback decodes adjacent samples in one window and frees them on disposal", async () => {
  const closed: number[] = [];
  let windows = 0;
  const sink = {
    async *samples(start: number, end: number) {
      windows++;
      for (const timestamp of [0.6, 0.7, 0.8, 0.9, 1]) {
        if (timestamp >= start && timestamp < end) yield sample(timestamp, () => closed.push(timestamp));
      }
    },
  } as unknown as VideoSampleSink;
  const reader = new SequentialVideoReader(sink);
  expect((await reader.sampleAt(1, true))?.timestamp).toBe(1);
  expect((await reader.sampleAt(0.91, true))?.timestamp).toBe(0.9);
  expect((await reader.sampleAt(0.81, true))?.timestamp).toBe(0.8);
  expect(windows).toBe(1);
  await reader.dispose();
  expect(closed).toEqual([0.7, 0.8, 0.9, 1]);
});

test("disposing a reader during a decode closes the late frame exactly once", async () => {
  const wait = Promise.withResolvers<void>();
  const started = Promise.withResolvers<void>();
  let closed = 0;
  const sink = {
    async *samples() {
      started.resolve();
      await wait.promise;
      yield sample(0, () => closed++);
    },
  } as unknown as VideoSampleSink;
  const reader = new SequentialVideoReader(sink);
  const decoding = reader.sampleAt(0);
  await started.promise;
  const closing = reader.dispose();
  wait.resolve();
  expect(await decoding).toBeNull();
  await closing;
  expect(closed).toBe(1);
  await reader.dispose();
  expect(closed).toBe(1);
});
