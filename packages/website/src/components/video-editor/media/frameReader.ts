import type { VideoSample, VideoSampleSink } from "mediabunny";

/** Jump threshold: stepping forward reuses the decoder, seeking restarts from the preceding keyframe. */
const RESTART_THRESHOLD_SECONDS = 1;
const REVERSE_WINDOW_SECONDS = 0.35;
const REVERSE_FRAME_LIMIT = 24;
const REVERSE_BYTE_LIMIT = 32 * 1024 * 1024;

export class SequentialVideoReader {
  private readonly sink: VideoSampleSink;
  private iterator: AsyncGenerator<VideoSample, void, unknown> | null = null;
  /** The sample covering the last requested instant. Owned by this reader. */
  private current: VideoSample | null = null;
  /** Serialises overlapping calls; one iterator can't be advanced concurrently. */
  private chain: Promise<unknown> = Promise.resolve();
  private disposed = false;
  private reverseFrames: VideoSample[] = [];
  private reverseUntil = -Infinity;
  private closing: Promise<void> | null = null;

  constructor(sink: VideoSampleSink) {
    this.sink = sink;
  }

  async sampleAt(seconds: number, reversed = false): Promise<VideoSample | null> {
    if (this.disposed) return null;
    const run = this.chain.then(async () => {
      if (this.disposed) return null;
      if (reversed) return this.reverseSampleAt(seconds);
      this.clearReverse();
      await this.advanceTo(seconds);
      return this.current;
    }).catch(() => null);
    this.chain = run;
    const sample = await run;
    return this.disposed ? null : sample;
  }

  dispose() {
    this.disposed = true;
    this.closing ??= this.chain.then(async () => {
      this.clearReverse();
      await this.closeIterator();
    });
    return this.closing;
  }

  private clearReverse() {
    for (const frame of this.reverseFrames) frame.close();
    this.reverseFrames = [];
    this.reverseUntil = -Infinity;
  }

  private async reverseSampleAt(seconds: number): Promise<VideoSample | null> {
    if (this.reverseFrames.length && seconds <= this.reverseUntil) {
      const frame = this.reverseFrames.findLast((sample) => sample.timestamp <= seconds);
      if (frame) return frame;
    }
    this.clearReverse();
    await this.closeIterator();
    if (this.disposed) return null;

    let limit = REVERSE_FRAME_LIMIT;
    const start = Math.max(0, seconds - REVERSE_WINDOW_SECONDS);
    for await (const frame of this.sink.samples(start, Math.max(0, seconds) + 1e-6)) {
      if (this.disposed) {
        frame.close();
        return null;
      }
      const bytes = Math.max(1, frame.displayWidth * frame.displayHeight * 4);
      limit = Math.min(limit, Math.max(1, Math.floor(REVERSE_BYTE_LIMIT / bytes)));
      this.reverseFrames.push(frame);
      while (this.reverseFrames.length > limit) this.reverseFrames.shift()?.close();
    }
    this.reverseUntil = seconds;
    if (this.reverseFrames.length) return this.reverseFrames.at(-1) ?? null;

    const sample = await this.sink.getSample(Math.max(0, seconds));
    if (sample) this.reverseFrames.push(sample);
    return sample;
  }

  private covers(sample: VideoSample, seconds: number) {
    // Zero-duration samples (some single-frame files) should still match.
    const duration = Math.max(sample.duration, 1e-6);
    return seconds >= sample.timestamp && seconds < sample.timestamp + duration;
  }

  private async advanceTo(seconds: number) {
    if (this.disposed) return;
    if (this.current && this.covers(this.current, seconds)) return;

    const canStepForward =
      this.iterator !== null &&
      this.current !== null &&
      seconds >= this.current.timestamp &&
      seconds - this.current.timestamp < RESTART_THRESHOLD_SECONDS;

    if (!canStepForward) {
      await this.restart(seconds);
      return;
    }

    while (
      this.iterator &&
      this.current &&
      !this.covers(this.current, seconds) &&
      seconds > this.current.timestamp
    ) {
      const next = await this.iterator.next();
      if (next.done || !next.value) break;
      this.current.close();
      this.current = next.value;
    }
  }

  // Release the current sample before tearing the iterator down, and never hold one across that teardown.
  private async restart(seconds: number) {
    await this.closeIterator();
    if (this.disposed) return;
    this.iterator = this.sink.samples(Math.max(0, seconds));
    const first = await this.iterator.next();
    this.current = first.done ? null : first.value;
  }

  private async closeIterator() {
    const iterator = this.iterator;
    this.iterator = null;
    this.current?.close();
    this.current = null;
    if (iterator) await iterator.return().catch(() => undefined);
  }
}
