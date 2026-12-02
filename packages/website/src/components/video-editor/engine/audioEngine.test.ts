import { expect, test } from "bun:test";
import { makeMediaClip } from "../lib/factories";
import { US } from "../types";
import type { MediaAsset } from "../types";
import { scheduleClipAudio } from "./audioEngine";

test("a ranged audio mix starts at the current fade level and ends at the range boundary", () => {
  const source = {
    connect: () => ({ connect: () => undefined }),
    playbackRate: { value: 1 },
    start: (...args: number[]) => started.push(args),
  };
  const started: number[][] = [];
  const gainEvents: [string, number, number][] = [];
  const gain = {
    gain: {
      setValueAtTime: (value: number, time: number) => gainEvents.push(["set", value, time]),
      linearRampToValueAtTime: (value: number, time: number) => gainEvents.push(["ramp", value, time]),
    },
  };
  const context = {
    currentTime: 0,
    createBufferSource: () => source,
    createGain: () => gain,
  } as unknown as BaseAudioContext;
  const clip = {
    ...makeMediaClip({ id: "audio", kind: "audio", name: "tone.wav" } as MediaAsset, "audio-track", 0, 10 * US),
    fadeInUs: 8 * US,
    fadeOutUs: 8 * US,
  };
  scheduleClipAudio(context, {} as AudioNode, clip, { duration: 10 } as AudioBuffer, 6 * US, 0, 1, 8 * US);

  expect(started).toEqual([[0, 6, 2]]);
  expect(gainEvents).toEqual([["set", 0.5, 0], ["ramp", 0, 4]]);
});
