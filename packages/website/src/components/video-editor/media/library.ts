import {
  ALL_FORMATS,
  AudioBufferSink,
  BlobSource,
  CanvasSink,
  Input,
  VideoSampleSink,
} from "mediabunny";
import type { InputAudioTrack, InputVideoTrack } from "mediabunny";
import { reportOnce } from "../lib/diagnostics";
import { uid } from "../lib/utils";
import { US } from "../types";
import type { AssetKind, MediaAsset } from "../types";
import { SequentialVideoReader } from "./frameReader";

interface AssetResources {
  file: File;
  durationSeconds: number;
  input: Input | null;
  videoTrack: InputVideoTrack | null;
  audioTrack: InputAudioTrack | null;
  videoSink: VideoSampleSink | null;
  bitmap: ImageBitmap | null;
  audioBuffer: AudioBuffer | null;
  audioPromise: Promise<AudioBuffer | null> | null;
  peaks: Float32Array | null;
  peaksPromise: Promise<Float32Array | null> | null;
  startPromise: Promise<number> | null;
  objectUrl: string;
}

const resources = new Map<string, AssetResources>();

/** One decoder per on-screen clip. Capped so a busy timeline can't exhaust GPU memory. */
const MAX_READERS = 8;
const readers = new Map<
  string,
  { reader: SequentialVideoReader; assetId: string; usedAt: number }
>();

export class UnsupportedMediaError extends Error {}

// Extensions spelled out: a video/* wildcard expands differently per platform and drops .wav from the picker.
export const MEDIA_ACCEPT = [
  // ISOBMFF / QuickTime
  ".mp4",
  ".m4v",
  ".m4a",
  ".mov",
  // Matroska
  ".mkv",
  ".mka",
  ".webm",
  // WAVE
  ".wav",
  ".wave",
  // Ogg
  ".ogg",
  ".oga",
  ".ogv",
  ".opus",
  // Everything else mediabunny demuxes
  ".flac",
  ".mp3",
  ".aac",
  ".ts",
  ".m2ts",
  ".mts",
  ".m3u8",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".bmp",
  ".avif",
  "video/*",
  "audio/*",
  "image/*",
].join(",");

const IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "bmp",
  "avif",
  "apng",
  "ico",
]);
const AUDIO_EXTENSIONS = new Set([
  "wav",
  "wave",
  "mp3",
  "m4a",
  "aac",
  "flac",
  "ogg",
  "oga",
  "opus",
  "mka",
  "aiff",
  "aif",
]);

const extensionOf = (name: string) => name.slice(name.lastIndexOf(".") + 1).toLowerCase();

const kindForFile = (file: File): AssetKind => {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";

  const extension = extensionOf(file.name);
  if (IMAGE_EXTENSIONS.has(extension)) return "image";
  if (AUDIO_EXTENSIONS.has(extension)) return "audio";
  return "video";
};

export const loadAsset = async (file: File): Promise<MediaAsset> => {
  const id = uid("asset");

  const objectUrl = URL.createObjectURL(file);
  const declaredKind = kindForFile(file);

  const bitmap = declaredKind === "image" ? await createImageBitmap(file).catch(() => null) : null;

  if (bitmap) {
    resources.set(id, {
      file,
      durationSeconds: 5,
      input: null,
      videoTrack: null,
      audioTrack: null,
      videoSink: null,
      bitmap,
      audioBuffer: null,
      audioPromise: null,
      peaks: null,
      peaksPromise: null,
      startPromise: null,
      objectUrl,
    });
    return {
      id,
      kind: "image",
      name: file.name,
      type: file.type,
      size: file.size,
      url: objectUrl,
      // Stills have no intrinsic length; 5s matches what CapCut drops in.
      durationUs: 5 * US,
      width: bitmap.width,
      height: bitmap.height,
      hasVideo: true,
      hasAudio: false,
      fps: 0,
      thumbnail: await bitmapToDataUrl(bitmap),
      webCodecs: false,
    };
  }

  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    if (!(await input.canRead())) {
      throw new UnsupportedMediaError(
        declaredKind === "image"
          ? `${file.name} is not a readable image, or any media format this editor knows`
          : `${file.name} is not a supported media format`,
      );
    }

    const videoTrack = await input.getPrimaryVideoTrack();
    const audioTrack = await input.getPrimaryAudioTrack();
    if (!videoTrack && !audioTrack) {
      throw new UnsupportedMediaError(`${file.name} contains no playable tracks`);
    }

    // A "video" file whose video track can't be decoded here is still useful as audio.
    const decodableVideo = videoTrack && (await videoTrack.canDecode()) ? videoTrack : null;
    const decodableAudio = audioTrack && (await audioTrack.canDecode()) ? audioTrack : null;
    if (!decodableVideo && !decodableAudio) {
      throw new UnsupportedMediaError(`${file.name} uses a codec this browser can't decode`);
    }

    const durationSeconds = await input.computeDuration();
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      throw new UnsupportedMediaError(`${file.name} has no usable media duration`);
    }
    const kind: AssetKind = decodableVideo ? "video" : "audio";

    let width = 0;
    let height = 0;
    let fps = 0;
    if (decodableVideo) {
      width = await decodableVideo.getDisplayWidth();
      height = await decodableVideo.getDisplayHeight();
      const metrics = await decodableVideo.computeFrameRateMetrics({ targetPacketCount: 120 }).catch(() => null);
      fps = metrics?.bestGuessFrameRate ?? 30;
    }

    resources.set(id, {
      file,
      durationSeconds,
      input,
      videoTrack: decodableVideo,
      audioTrack: decodableAudio,
      videoSink: decodableVideo ? new VideoSampleSink(decodableVideo) : null,
      bitmap: null,
      audioBuffer: null,
      audioPromise: null,
      peaks: null,
      peaksPromise: null,
      startPromise: null,
      objectUrl,
    });

    const asset: MediaAsset = {
      id,
      kind,
      name: file.name,
      type: file.type,
      size: file.size,
      url: objectUrl,
      durationUs: Math.max(0, Math.round(durationSeconds * US)),
      width,
      height,
      hasVideo: !!decodableVideo,
      hasAudio: !!decodableAudio,
      fps,
      thumbnail: null,
      webCodecs: true,
    };

    return asset;
  } catch (error) {
    input.dispose();
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
};

const MAX_QUEUED_STRIPS = 12;

interface Job {
  key: string;
  /** Callers still interested. At zero the job is abandoned. */
  waiters: number;
  controller: AbortController;
  run: (signal: AbortSignal) => Promise<unknown>;
  fallback: unknown;
  resolve: (value: unknown) => void;
  promise: Promise<unknown>;
}

const jobsByKey = new Map<string, Job>();
/** Taken from the front: one frame each, first come first served. */
const posterJobs: Job[] = [];
/** Taken from the back: the newest request is the one on screen. */
const stripJobs: Job[] = [];
let draining = false;

const dropJob = (job: Job) => {
  jobsByKey.delete(job.key);
  for (const queue of [posterJobs, stripJobs]) {
    const index = queue.indexOf(job);
    if (index >= 0) queue.splice(index, 1);
  }
  // Tells a job already under way to stop between frames.
  job.controller.abort();
  job.resolve(job.fallback);
};

const drain = async () => {
  if (draining) return;
  draining = true;
  try {
    while (posterJobs.length > 0 || stripJobs.length > 0) {
      const job = posterJobs.shift() ?? stripJobs.pop();
      if (!job) break;
      if (job.controller.signal.aborted) continue;
      try {
        job.resolve(await job.run(job.controller.signal));
      } catch {
        job.resolve(job.fallback);
      } finally {
        if (jobsByKey.get(job.key) === job) jobsByKey.delete(job.key);
      }
    }
  } finally {
    draining = false;
  }
};

const schedule = <T>(
  key: string,
  kind: "poster" | "strip",
  signal: AbortSignal | undefined,
  run: (signal: AbortSignal) => Promise<T>,
  fallback: T,
): Promise<T> => {
  if (signal?.aborted) return Promise.resolve(fallback);

  let job = jobsByKey.get(key);
  if (!job) {
    let resolve!: (value: unknown) => void;
    const promise = new Promise<unknown>((settle) => (resolve = settle));
    job = {
      key,
      waiters: 0,
      controller: new AbortController(),
      run: run as Job["run"],
      fallback,
      resolve,
      promise,
    };
    jobsByKey.set(key, job);

    if (kind === "poster") {
      posterJobs.push(job);
    } else {
      stripJobs.push(job);
      while (stripJobs.length > MAX_QUEUED_STRIPS) dropJob(stripJobs[0]);
    }
    void drain();
  }

  const joined = job;
  joined.waiters++;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    joined.waiters--;
    if (joined.waiters === 0) dropJob(joined);
  };
  signal?.addEventListener("abort", release, { once: true });

  return joined.promise.then((value) => {
    released = true;
    signal?.removeEventListener("abort", release);
    return value as T;
  });
};

// Both APIs resolve to the frame at or before the timestamp, and return null when there is none.
const videoStartSeconds = async (entry: AssetResources): Promise<number> => {
  if (!entry.videoTrack) return 0;
  entry.startPromise ??= entry.videoTrack.getFirstTimestamp().catch(() => 0);
  return Math.max(0, await entry.startPromise);
};

/** Wide enough for the media panel card and for a tall timeline row. */
const POSTER_WIDTH = 320;

/** Poster frame for the media panel. Generated after import so it never blocks it. */
export const generateThumbnail = async (assetId: string, timeUs = 0): Promise<string | null> => {
  const entry = resources.get(assetId);
  if (!entry) return null;
  if (entry.bitmap) return bitmapToDataUrl(entry.bitmap);
  if (!entry.videoTrack) return null;
  return schedule<string | null>(
    `poster:${assetId}:${Math.round(timeUs)}`,
    "poster",
    undefined,
    () => buildThumbnail(entry, timeUs),
    null,
  );
};

const buildThumbnail = async (entry: AssetResources, timeUs: number): Promise<string | null> => {
  const track = entry.videoTrack;
  if (!track) return null;

  try {
    const sink = new CanvasSink(track, { width: POSTER_WIDTH, poolSize: 0 });
    const startSeconds = await videoStartSeconds(entry);
    const wrapped = await sink.getCanvas(Math.max(startSeconds, timeUs / US));
    if (wrapped) return canvasToDataUrl(wrapped.canvas);

    for await (const first of sink.canvases()) {
      return canvasToDataUrl(first.canvas);
    }
    return null;
  } catch {
    return null;
  }
};

export interface FilmstripRequest {
  /** The caller's cache key; also the identity two callers are deduped on. */
  key: string;
  assetId: string;
  fromUs: number;
  toUs: number;
  count: number;
  /** Tile width in device pixels, so a wide clip isn't upscaled from a thumbnail. */
  tilePx: number;
}

const STRIP_CACHE_LIMIT = 120;
const strips = new Map<string, { assetId: string; frames: string[] }>();

const revokeFrames = (frames: string[]) => {
  for (const frame of frames) if (frame) URL.revokeObjectURL(frame);
};

const rememberStrip = (key: string, assetId: string, frames: string[]) => {
  strips.set(key, { assetId, frames });
  // Map iteration is insertion order, so the front is the oldest strip.
  while (strips.size > STRIP_CACHE_LIMIT) {
    const oldest = strips.keys().next().value;
    if (oldest === undefined || oldest === key) break;
    const evicted = strips.get(oldest);
    strips.delete(oldest);
    if (evicted) revokeFrames(evicted.frames);
  }
};

/** Drops every strip made from an asset, on the way to releasing it. */
const forgetStrips = (assetId: string) => {
  for (const [key, entry] of strips) {
    if (entry.assetId !== assetId) continue;
    strips.delete(key);
    revokeFrames(entry.frames);
  }
};

/** A strip that has already been generated, for reading during render. */
export const getFilmstrip = (key: string): string[] | null => strips.get(key)?.frames ?? null;

export const requestFilmstrip = (
  request: FilmstripRequest,
  signal?: AbortSignal,
): Promise<string[] | null> => {
  const cached = strips.get(request.key);
  if (cached) return Promise.resolve(cached.frames);
  return schedule<string[] | null>(
    request.key,
    "strip",
    signal,
    (jobSignal) => buildFilmstrip(request, jobSignal),
    null,
  );
};

const buildFilmstrip = async (
  { key, assetId, fromUs, toUs, count, tilePx }: FilmstripRequest,
  signal: AbortSignal,
): Promise<string[] | null> => {
  const entry = resources.get(assetId);
  if (!entry?.videoTrack || count <= 0) return [];

  const ready = strips.get(key);
  if (ready) return ready.frames;

  const startSeconds = await videoStartSeconds(entry);
  if (signal.aborted) return null;

  const span = Math.max(0, toUs - fromUs);
  const timestamps = Array.from({ length: count }, (_, index) =>
    Math.max(startSeconds, (fromUs + (span * (index + 0.5)) / count) / US),
  );

  const sink = new CanvasSink(entry.videoTrack, { width: tilePx, poolSize: 0 });
  const encoding: Promise<string>[] = [];
  let failure: unknown = null;

  try {
    for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
      if (signal.aborted) break;
      encoding.push(wrapped ? canvasToUrl(wrapped.canvas) : Promise.resolve(""));
    }
  } catch (error) {
    failure = error;
  }

  const frames = await Promise.all(encoding);

  if (signal.aborted || resources.get(assetId) !== entry) {
    revokeFrames(frames);
    return null;
  }

  if (frames.some((frame) => frame !== "")) {
    while (frames.length < count) frames.push("");
    if (failure) reportOnce("filmstrip", failure);

    const winner = strips.get(key);
    if (winner) {
      revokeFrames(frames);
      return winner.frames;
    }

    rememberStrip(key, assetId, frames);
    return frames;
  }

  reportOnce(
    "filmstrip",
    failure ?? new Error(`no frames could be decoded from ${entry.file.name}`),
  );
  return [];
};

export const getReader = (
  clipId: string,
  assetId: string,
  target: "preview" | "export" = "preview",
): SequentialVideoReader | null => {
  const key = `${target}:${clipId}`;
  const existing = readers.get(key);
  if (existing && existing.assetId === assetId) {
    existing.usedAt = performance.now();
    return existing.reader;
  }
  if (existing) void releaseReader(key);

  const sink = resources.get(assetId)?.videoSink;
  if (!sink) return null;

  if (readers.size >= MAX_READERS) {
    // Evict the reader that hasn't rendered for the longest.
    let oldestId: string | null = null;
    let oldestAt = Infinity;
    for (const [id, entry] of readers) {
      if (entry.usedAt < oldestAt) {
        oldestAt = entry.usedAt;
        oldestId = id;
      }
    }
    if (oldestId) void releaseReader(oldestId);
  }

  const reader = new SequentialVideoReader(sink);
  readers.set(key, { reader, assetId, usedAt: performance.now() });
  return reader;
};

/** Accepts either a bare clip id (releases both targets) or a `target:clipId` key. */
export const releaseReader = async (keyOrClipId: string) => {
  const keys = keyOrClipId.includes(":")
    ? [keyOrClipId]
    : [`preview:${keyOrClipId}`, `export:${keyOrClipId}`];
  await Promise.all(
    keys.map(async (key) => {
      const entry = readers.get(key);
      if (!entry) return;
      readers.delete(key);
      await entry.reader.dispose();
    }),
  );
};

/** Frees the decoders an export spun up, leaving the preview's alone. */
export const releaseExportReaders = async () => {
  await Promise.all(
    [...readers.keys()].filter((key) => key.startsWith("export:")).map(releaseReader),
  );
};

export const releaseAllReaders = async () => {
  const entries = [...readers.values()];
  readers.clear();
  await Promise.all(entries.map((entry) => entry.reader.dispose()));
};

export const getImageBitmap = (assetId: string): ImageBitmap | null =>
  resources.get(assetId)?.bitmap ?? null;

export const hasAudioSource = (assetId: string): boolean => Boolean(resources.get(assetId)?.audioTrack);

export const getAudioBuffer = async (assetId: string): Promise<AudioBuffer | null> => {
  const entry = resources.get(assetId);
  if (!entry) return null;
  if (entry.audioBuffer) return entry.audioBuffer;
  if (entry.audioPromise) return entry.audioPromise;
  if (!entry.audioTrack) return null;

  entry.audioPromise = decodeFullAudio(entry.audioTrack)
    .then((buffer) => {
      if (resources.get(assetId) === entry) {
        entry.audioBuffer = buffer;
        if (buffer && !entry.peaks) {
          const peaks = new Float32Array(2048);
          addPeaks(peaks, buffer, 0, entry.durationSeconds);
          entry.peaks = peaks;
        }
      }
      return buffer;
    })
    .catch(() => null)
    .finally(() => {
      entry.audioPromise = null;
    });

  return entry.audioPromise;
};

/** Absolute peaks across the asset timeline. Null until audio is decoded. */
export const getPeaks = (assetId: string): Float32Array | null =>
  resources.get(assetId)?.peaks ?? null;


// Timeline thumbnails keep only their small peak array, even for long audio files.
let peakChain: Promise<unknown> = Promise.resolve();

export const requestWaveformPeaks = (assetId: string): Promise<Float32Array | null> => {
  const entry = resources.get(assetId);
  if (!entry?.audioTrack) return Promise.resolve(null);
  if (entry.peaks) return Promise.resolve(entry.peaks);
  const track = entry.audioTrack;
  entry.peaksPromise ??= peakChain.then(async () => {
    if (resources.get(assetId) !== entry) return null;
    if (entry.audioPromise) await entry.audioPromise;
    if (entry.peaks) return entry.peaks;
    const peaks = new Float32Array(2048);
    for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
      if (resources.get(assetId) !== entry) return null;
      addPeaks(peaks, buffer, timestamp, entry.durationSeconds);
    }
    entry.peaks = peaks;
    return peaks;
  }).catch(() => null).finally(() => { entry.peaksPromise = null; });
  peakChain = entry.peaksPromise;
  return entry.peaksPromise;
};

export const releaseAsset = async (assetId: string) => {
  const entry = resources.get(assetId);
  if (!entry) return;
  resources.delete(assetId);
  forgetStrips(assetId);
  await Promise.all([...readers]
    .filter(([, reader]) => reader.assetId === assetId)
    .map(([key]) => releaseReader(key)));
  entry.bitmap?.close();
  entry.input?.dispose();
  URL.revokeObjectURL(entry.objectUrl);
};

/** The file an asset was imported from, for writing it into a project bundle. */
export const getAssetFile = (assetId: string): File | null => resources.get(assetId)?.file ?? null;

const decodeFullAudio = async (track: InputAudioTrack): Promise<AudioBuffer | null> => {
  const endSeconds = await track.computeDuration();
  let output: AudioBuffer | null = null;
  for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
    output ??= new AudioBuffer({
      length: Math.max(1, Math.ceil(endSeconds * buffer.sampleRate)),
      sampleRate: buffer.sampleRate,
      numberOfChannels: buffer.numberOfChannels,
    });
    const offset = Math.round(timestamp * output.sampleRate);
    const from = Math.max(0, -offset);
    const to = Math.min(buffer.length, output.length - offset);
    if (to <= from) continue;
    for (let channel = 0; channel < output.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1));
      output.copyToChannel(samples.subarray(from, to), channel, Math.max(0, offset));
    }
  }
  return output;
};

const addPeaks = (peaks: Float32Array, buffer: AudioBuffer, timestamp: number, duration: number) => {
  const data = buffer.getChannelData(0);
  const bucketSeconds = duration / peaks.length;
  const start = Math.max(0, Math.floor(timestamp / bucketSeconds));
  const end = Math.min(peaks.length, Math.ceil((timestamp + buffer.duration) / bucketSeconds));
  for (let bucket = start; bucket < end; bucket++) {
    const from = Math.max(0, Math.ceil((bucket * bucketSeconds - timestamp) * buffer.sampleRate));
    const to = Math.min(data.length, Math.ceil(((bucket + 1) * bucketSeconds - timestamp) * buffer.sampleRate));
    let maximum = peaks[bucket];
    for (let i = from; i < to; i++) maximum = Math.max(maximum, Math.abs(data[i]));
    peaks[bucket] = maximum;
  }
};

const JPEG_QUALITY = 0.7;

const canvasToBlob = (canvas: HTMLCanvasElement | OffscreenCanvas): Promise<Blob | null> => {
  if (!(canvas instanceof HTMLCanvasElement)) {
    return canvas.convertToBlob({ type: "image/jpeg", quality: JPEG_QUALITY }).catch(() => null);
  }
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", JPEG_QUALITY);
    } catch {
      resolve(null);
    }
  });
};

/** An empty string for a frame that could not be encoded; the caller tiles around it. */
const canvasToUrl = async (canvas: HTMLCanvasElement | OffscreenCanvas): Promise<string> => {
  const blob = await canvasToBlob(canvas);
  return blob ? URL.createObjectURL(blob) : "";
};

const canvasToDataUrl = async (
  canvas: HTMLCanvasElement | OffscreenCanvas,
): Promise<string | null> => {
  try {
    if (canvas instanceof HTMLCanvasElement) return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: JPEG_QUALITY });
    return blobToDataUrl(blob);
  } catch {
    return null;
  }
};

const bitmapToDataUrl = async (bitmap: ImageBitmap): Promise<string | null> => {
  const scale = Math.min(1, 320 / Math.max(1, bitmap.width));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvasToDataUrl(canvas);
};

const blobToDataUrl = (blob: Blob) =>
  new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.addEventListener(
      "load",
      () => resolve(typeof reader.result === "string" ? reader.result : null),
      { once: true },
    );
    reader.addEventListener("error", () => resolve(null), { once: true });
    reader.readAsDataURL(blob);
  });
