import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  MkvOutputFormat,
  MovOutputFormat,
  Mp4OutputFormat,
  OggOutputFormat,
  Output,
  Quality,
  WavOutputFormat,
  WebMOutputFormat,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
} from "mediabunny";
import type { AudioCodec, OutputFormat, VideoCodec } from "mediabunny";
import { getAudioBuffer, releaseExportReaders } from "../media/library";
import { US, clipEndUs } from "../types";
import type { ExportSettings } from "../types";
import { audibleClips, scheduleClipAudio } from "./audioEngine";
import { releaseExportSurfaces, renderScene } from "./compositor";
import type { Scene } from "./compositor";
import { exportProcessor } from "./glProcessor";

export type ExportStage = "preparing" | "audio" | "video" | "finalizing" | "done";

export interface ExportProgress {
  stage: ExportStage;
  /** 0–1 across the whole job. */
  progress: number;
  message: string;
  /** Frames encoded per second, once there's enough data to estimate. */
  fps?: number;
  /** Seconds remaining, once there's enough data to estimate. */
  etaSeconds?: number;
}

export class ExportCanceledError extends Error {
  constructor() {
    super("Export canceled");
  }
}

export interface ExportFormat {
  id: string;
  label: string;
  detail: string;
  extension: string;
  /** `audio` formats hold no video track, for bouncing just the mix. */
  kind: "video" | "audio";
  create: () => OutputFormat;
}

export const EXPORT_FORMATS: ExportFormat[] = [
  {
    id: "mp4",
    label: "MP4",
    detail: "H.264 · plays everywhere",
    extension: "mp4",
    kind: "video",
    create: () => new Mp4OutputFormat({ fastStart: "in-memory" }),
  },
  {
    id: "mov",
    label: "MOV",
    detail: "QuickTime · for Final Cut and Premiere",
    extension: "mov",
    kind: "video",
    create: () => new MovOutputFormat({ fastStart: "in-memory" }),
  },
  {
    id: "mkv",
    label: "MKV",
    detail: "Matroska · archival",
    extension: "mkv",
    kind: "video",
    create: () => new MkvOutputFormat(),
  },
  {
    id: "webm",
    label: "WebM",
    detail: "VP9 · open web",
    extension: "webm",
    kind: "video",
    create: () => new WebMOutputFormat(),
  },
  {
    id: "m4a",
    label: "M4A",
    detail: "Audio only · AAC",
    extension: "m4a",
    kind: "audio",
    create: () => new Mp4OutputFormat({ fastStart: "in-memory" }),
  },
  {
    id: "wav",
    label: "WAV",
    detail: "Audio only · uncompressed",
    extension: "wav",
    kind: "audio",
    create: () => new WavOutputFormat(),
  },
  {
    id: "ogg",
    label: "OGG",
    detail: "Audio only · Opus",
    extension: "ogg",
    kind: "audio",
    create: () => new OggOutputFormat(),
  },
];

export const findFormat = (id: string) =>
  EXPORT_FORMATS.find((format) => format.id === id) ?? EXPORT_FORMATS[0];

// H.264 first because it plays everywhere; PCM first for audio because it needs no encoder.
const VIDEO_PREFERENCE: VideoCodec[] = ["avc", "vp9", "av1", "hevc", "vp8"];
const AUDIO_PREFERENCE: AudioCodec[] = ["aac", "opus", "pcm-s16", "vorbis", "flac"];

const candidates = <T extends string>(preference: T[], supported: readonly string[]): T[] =>
  preference.filter((codec) => supported.includes(codec));

/** Whether this browser can actually encode into the format at this size. */
export const isFormatSupported = async (
  format: ExportFormat,
  width: number,
  height: number,
): Promise<boolean> => {
  const container = format.create();
  const audio = await getFirstEncodableAudioCodec(
    candidates(AUDIO_PREFERENCE, container.getSupportedAudioCodecs()),
    {
      numberOfChannels: MIX_CHANNELS,
      sampleRate: MIX_SAMPLE_RATE,
    },
  ).catch(() => null);

  if (format.kind === "audio") return audio !== null;

  const video = await getFirstEncodableVideoCodec(
    candidates(VIDEO_PREFERENCE, container.getSupportedVideoCodecs()),
    {
      width,
      height,
    },
  ).catch(() => null);
  return video !== null;
};

const MIX_SAMPLE_RATE = 48_000;
const MIX_CHANNELS = 2;
const AUDIO_MIX_SECONDS = 8;
const PROGRESS_INTERVAL_MS = 100;

/** How long the end credit holds, when it is included. */
export const END_CREDIT_SECONDS = 2;
/** The card's two lines, under the logo. */
export const END_CREDIT_TITLE = "Nayan UI";
export const END_CREDIT_SUBTITLE = "Free Online Nayan Video Editor";
export const END_CREDIT_URL = "www.nayanui.com/video-editor";
const CREDIT_MOTION = {
  logo: { from: 0, to: 0.4 },
  title: { from: 0.12, to: 0.52 },
  subtitle: { from: 0.24, to: 0.64 },
  /** Last in, and early enough to leave a real hold behind it. */
  url: { from: 0.34, to: 0.74 },
  /** How far each element travels up as it arrives, as a fraction of height. */
  rise: 0.028,
  /** The logo's scale as its entrance begins. */
  logoFrom: 0.86,
  /** Peak opacity of the glow behind the stack. */
  glow: 0.26,
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
/** Fast off the mark, soft on the landing — the shape most motion wants. */
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** How far into its own entrance an element is at this point in the card. */
const stageAt = (progress: number, stage: { from: number; to: number }) =>
  easeOut(clamp01((progress - stage.from) / (stage.to - stage.from)));

const CREDIT_BACKDROP = {
  /** Blur radius as a fraction of frame height, applied once at capture. */
  blur: 0.014,
  zoom: 0.05,
  /** Scrim opacity at the cut, and once the card has assembled. */
  scrimFrom: 0.45,
  scrimTo: 0.82,
  /** Fraction of the card over which the scrim deepens. */
  scrimIn: 0.5,
};

/** Every measurement on the card, as a fraction of the frame height. */
const CREDIT_LAYOUT = {
  logoHeight: 0.1,
  logoGap: 0.015,
  titleSize: 0.042,
  titleGap: 0.03,
  subtitleSize: 0.022,
  urlSize: 0.024,
  /** Distance from the frame's bottom edge to the top of the URL. */
  urlBottom: 0.07,
};

let logoPromise: Promise<ImageBitmap | null> | null = null;

const loadCreditLogo = (): Promise<ImageBitmap | null> => {
  logoPromise ??= (async () => {
    try {
      const response = await fetch('/logo.webp');
      if (!response.ok) return null;
      return await createImageBitmap(await response.blob());
    } catch {
      return null;
    }
  })();
  return logoPromise;
};

const drawEndCredit = (
  context: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  logo: ImageBitmap | null,
  backdrop: OffscreenCanvas | HTMLCanvasElement | null,
) => {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  context.filter = "none";

  context.fillStyle = "#07090f";
  context.fillRect(0, 0, width, height);

  if (backdrop) {
    const zoom = 1 + CREDIT_BACKDROP.zoom * easeOut(progress);
    const drawWidth = width * zoom;
    const drawHeight = height * zoom;
    context.drawImage(
      backdrop,
      (width - drawWidth) / 2,
      (height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );

    const scrim =
      CREDIT_BACKDROP.scrimFrom +
      (CREDIT_BACKDROP.scrimTo - CREDIT_BACKDROP.scrimFrom) *
        easeOut(clamp01(progress / CREDIT_BACKDROP.scrimIn));
    context.fillStyle = `rgba(7, 9, 15, ${scrim})`;
    context.fillRect(0, 0, width, height);
  }

  const logoHeight = logo ? height * CREDIT_LAYOUT.logoHeight : 0;
  const logoWidth = logo ? logoHeight * (logo.width / logo.height) : 0;
  const logoGap = logo ? height * CREDIT_LAYOUT.logoGap : 0;
  const titleSize = Math.max(12, height * CREDIT_LAYOUT.titleSize);
  const titleGap = height * CREDIT_LAYOUT.titleGap;
  const subtitleSize = Math.max(10, height * CREDIT_LAYOUT.subtitleSize);

  const blockHeight = logoHeight + logoGap + titleSize + titleGap + subtitleSize;
  const blockTop = (height - blockHeight) / 2;
  const rise = height * CREDIT_MOTION.rise;

  const logoIn = stageAt(progress, CREDIT_MOTION.logo);
  const titleIn = stageAt(progress, CREDIT_MOTION.title);
  const subtitleIn = stageAt(progress, CREDIT_MOTION.subtitle);

  context.textAlign = "center";
  context.textBaseline = "top";

  const glowRadius = Math.max(width, height) * 0.42;
  const glow = context.createRadialGradient(
    width / 2,
    blockTop + blockHeight / 2,
    0,
    width / 2,
    blockTop + blockHeight / 2,
    glowRadius,
  );
  glow.addColorStop(0, `rgba(99, 102, 241, ${CREDIT_MOTION.glow * logoIn})`);
  glow.addColorStop(1, "rgba(99, 102, 241, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  let y = blockTop;

  if (logo) {
    const scale = CREDIT_MOTION.logoFrom + (1 - CREDIT_MOTION.logoFrom) * logoIn;
    const drawWidth = logoWidth * scale;
    const drawHeight = logoHeight * scale;
    context.globalAlpha = logoIn;
    context.drawImage(
      logo,
      (width - drawWidth) / 2,
      y + (logoHeight - drawHeight) / 2 + rise * (1 - logoIn),
      drawWidth,
      drawHeight,
    );
    y += logoHeight + logoGap;
  }

  context.globalAlpha = titleIn;
  context.font = `700 ${titleSize}px Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  context.fillStyle = "#f5f7fb";
  context.fillText(END_CREDIT_TITLE, width / 2, y + rise * (1 - titleIn));
  y += titleSize + titleGap;

  context.globalAlpha = subtitleIn;
  context.font = `400 ${subtitleSize}px Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  context.fillStyle = "#9aa3b2";
  context.fillText(END_CREDIT_SUBTITLE, width / 2, y + rise * (1 - subtitleIn));

  const urlSize = Math.max(9, height * CREDIT_LAYOUT.urlSize);
  const urlIn = stageAt(progress, CREDIT_MOTION.url);
  context.globalAlpha = urlIn;
  context.font = `400 ${urlSize}px Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  context.fillStyle = "#7f8899";
  context.fillText(
    END_CREDIT_URL,
    width / 2,
    height - height * CREDIT_LAYOUT.urlBottom - urlSize + rise * (1 - urlIn),
  );

  context.globalAlpha = 1;
  context.textBaseline = "alphabetic";
};

let exportChain: Promise<unknown> = Promise.resolve();

const exclusive = <T>(run: () => Promise<T>): Promise<T> => {
  const task = exportChain.then(run, run);
  // Swallowed so one failure doesn't reject every later caller in the queue.
  exportChain = task.catch(() => undefined);
  return task;
};

/** Windows sampled by the probe, and how long each one runs. */
const PROBE_WINDOWS = 3;
const PROBE_WINDOW_SECONDS = 0.5;

const runProbe = async (
  scene: Scene,
  settings: ExportSettings,
  durationUs: number,
  formatId: string,
  signal?: AbortSignal,
): Promise<number | null> => {
  if (signal?.aborted) return null;
  const format = findFormat(formatId);
  if (format.kind === "audio") return null;

  const container = format.create();
  const videoQuality = new Quality({ bitrate: settings.bitrate });
  const videoCodec = await getFirstEncodableVideoCodec(
    candidates(VIDEO_PREFERENCE, container.getSupportedVideoCodecs()),
    {
      width: settings.width,
      height: settings.height,
      quality: videoQuality,
    },
  );
  if (!videoCodec || signal?.aborted) return null;

  const startUs = settings.rangeUs?.startUs ?? 0;
  const endUs = settings.rangeUs?.endUs ?? durationUs;
  const spanSeconds = Math.max(0, endUs - startUs) / US;
  if (spanSeconds <= 0) return null;

  const creditSeconds = settings.endCredit ? END_CREDIT_SECONDS : 0;
  const windowSeconds = Math.min(PROBE_WINDOW_SECONDS, spanSeconds);
  const framesPerWindow = Math.max(2, Math.round(windowSeconds * settings.fps));

  const canvas = new OffscreenCanvas(settings.width, settings.height);
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return null;

  const output = new Output({ format: container, target: new BufferTarget() });
  const videoSource = new CanvasSource(canvas, {
    codec: videoCodec,
    quality: videoQuality,
    keyFrameInterval: 2,
  });
  output.addVideoTrack(videoSource, { frameRate: settings.fps });

  const exportScene: Scene = {
    ...scene,
    project: {
      ...scene.project,
      width: settings.width,
      height: settings.height,
      fps: settings.fps,
    },
  };

  let encoded = 0;
  try {
    await output.start();
    for (let window = 0; window < PROBE_WINDOWS; window++) {
      // Spread the windows over the range without ever running off its end.
      const at =
        PROBE_WINDOWS > 1
          ? (window / (PROBE_WINDOWS - 1)) * Math.max(0, spanSeconds - windowSeconds)
          : 0;
      for (let frame = 0; frame < framesPerWindow; frame++) {
        if (signal?.aborted) return null;
        const sceneTimeUs = Math.min(startUs + (at + frame / settings.fps) * US, endUs - 1);
        await renderScene(context, exportScene, sceneTimeUs, { target: "export" });
        await videoSource.add(encoded / settings.fps, 1 / settings.fps);
        encoded++;
      }
    }
    videoSource.close();
    await output.finalize();
  } catch {
    return null;
  } finally {
    if (output.state === "started" || output.state === "pending")
      await output.cancel().catch(() => undefined);
    canvas.width = 0;
    canvas.height = 0;
    await releaseExportReaders();
    releaseExportSurfaces();
    exportProcessor.dispose();
  }

  const buffer = output.target.buffer;
  if (!buffer || encoded === 0) return null;

  const videoBytesPerSecond = buffer.byteLength / (encoded / settings.fps);
  const audioBytesPerSecond = settings.includeAudio ? settings.audioBitrate / 8 : 0;
  return (videoBytesPerSecond + audioBytesPerSecond) * (spanSeconds + creditSeconds);
};

export const probeExportBytes = (
  scene: Scene,
  settings: ExportSettings,
  durationUs: number,
  formatId: string,
  signal?: AbortSignal,
): Promise<number | null> =>
  exclusive(() => runProbe(scene, settings, durationUs, formatId, signal));

const runExport = async (
  scene: Scene,
  settings: ExportSettings,
  durationUs: number,
  onProgress: (progress: ExportProgress) => void,
  signal?: AbortSignal,
  formatId = "mp4",
): Promise<Blob> => {
  const format = findFormat(formatId);
  const container = format.create();
  const videoOnlyAudioless = format.kind === "audio";
  const throwIfCanceled = () => {
    if (signal?.aborted) throw new ExportCanceledError();
  };

  onProgress({ stage: "preparing", progress: 0, message: "Checking codec support…" });
  throwIfCanceled();

  // An in/out range exports just that region, re-based to start at zero.
  const startUs = settings.rangeUs?.startUs ?? 0;
  const endUs = settings.rangeUs?.endUs ?? durationUs;
  const spanUs = Math.max(0, endUs - startUs);
  const durationSeconds = spanUs / US;
  if (durationSeconds <= 0) throw new Error("Nothing to export — the selected range is empty.");

  const creditSeconds = settings.endCredit && !videoOnlyAudioless ? END_CREDIT_SECONDS : 0;

  const videoQuality = new Quality({ bitrate: settings.bitrate });
  let videoCodec: VideoCodec | null = null;
  if (!videoOnlyAudioless) {
    videoCodec = await getFirstEncodableVideoCodec(
      candidates(VIDEO_PREFERENCE, container.getSupportedVideoCodecs()),
      {
        width: settings.width,
        height: settings.height,
        quality: videoQuality,
      },
    );
    if (!videoCodec)
      throw new Error(
        `This browser cannot encode video for ${format.label}. Try MP4, or a recent Chrome, Edge or Safari.`,
      );
  }

  let audioClips: Awaited<ReturnType<typeof prepareAudioMix>> = [];
  if (settings.includeAudio || videoOnlyAudioless) {
    onProgress({ stage: "audio", progress: 0.02, message: "Mixing audio…" });
    audioClips = await prepareAudioMix(scene, startUs, endUs, signal);
    throwIfCanceled();
  }
  if (videoOnlyAudioless && !audioClips.length)
    throw new Error("Nothing to export — the timeline has no audible clips.");

  const audioCodec = audioClips.length
    ? await getFirstEncodableAudioCodec(
        candidates(AUDIO_PREFERENCE, container.getSupportedAudioCodecs()),
        {
          numberOfChannels: MIX_CHANNELS,
          sampleRate: MIX_SAMPLE_RATE,
          quality: new Quality({ bitrate: settings.audioBitrate }),
        },
      )
    : null;
  if (audioClips.length && !audioCodec) {
    throw new Error(`This browser cannot encode audio for ${format.label}.`);
  }

  const output = new Output({ format: container, target: new BufferTarget() });

  const canvas = videoCodec ? new OffscreenCanvas(settings.width, settings.height) : null;
  const context = canvas?.getContext("2d", { alpha: false });
  if (videoCodec && !context) throw new Error("Could not create the export canvas.");

  const videoSource = videoCodec && canvas
    ? new CanvasSource(canvas, { codec: videoCodec, quality: videoQuality, keyFrameInterval: 2 })
    : null;
  if (videoSource) output.addVideoTrack(videoSource, { frameRate: settings.fps });

  const audioSource =
    audioCodec
      ? new AudioBufferSource({
          codec: audioCodec,
          quality: new Quality({ bitrate: settings.audioBitrate }),
        })
      : null;
  if (audioSource) output.addAudioTrack(audioSource);

  const exportScene: Scene = {
    ...scene,
    project: {
      ...scene.project,
      width: settings.width,
      height: settings.height,
      fps: settings.fps,
    },
  };

  try {
    await output.start();
    throwIfCanceled();

    if (audioSource) {
      onProgress({ stage: "audio", progress: 0.05, message: "Encoding audio…" });
      const audioFrames = Math.max(1, Math.ceil((durationSeconds + creditSeconds) * MIX_SAMPLE_RATE));
      const step = AUDIO_MIX_SECONDS * MIX_SAMPLE_RATE;
      for (let offset = 0; offset < audioFrames; offset += step) {
        throwIfCanceled();
        const fromUs = startUs + offset * US / MIX_SAMPLE_RATE;
        const length = Math.min(step, audioFrames - offset);
        const buffer = await mixAudioWindow(audioClips, fromUs, Math.min(endUs, fromUs + length * US / MIX_SAMPLE_RATE), length);
        throwIfCanceled();
        await audioSource.add(buffer);
        const progress = Math.min(audioFrames, offset + length) / audioFrames;
        onProgress({ stage: "audio", progress: 0.05 + progress * (videoSource ? 0.05 : 0.9), message: "Encoding audio…" });
      }
      audioSource.close();
    }

    if (videoSource && context && canvas) {
      const timelineFrames = Math.max(1, Math.ceil(durationSeconds * settings.fps));
      const creditFrames = Math.round(creditSeconds * settings.fps);
      const frameCount = timelineFrames + creditFrames;
      const creditLogo = creditFrames > 0 ? await loadCreditLogo() : null;
      let creditBackdrop: OffscreenCanvas | null = null;
      const began = performance.now();
      let lastProgress = began - PROGRESS_INTERVAL_MS;

      for (let frame = 0; frame < frameCount; frame++) {
        throwIfCanceled();
        if (frame < timelineFrames) {
          const sceneTimeUs = Math.min(startUs + (frame / settings.fps) * US, endUs - 1);
          await renderScene(context, exportScene, sceneTimeUs, { target: "export" });
        } else {
          // Past the timeline: the card, with its own progress across the hold.
          const creditFrame = frame - timelineFrames;
          drawEndCredit(
            context,
            settings.width,
            settings.height,
            creditFrames > 1 ? creditFrame / (creditFrames - 1) : 1,
            creditLogo,
            creditBackdrop,
          );
        }
        await videoSource.add(frame / settings.fps, 1 / settings.fps);

        if (creditFrames > 0 && frame === timelineFrames - 1) {
          creditBackdrop = new OffscreenCanvas(settings.width, settings.height);
          const backdropContext = creditBackdrop.getContext("2d");
          if (backdropContext) {
            backdropContext.filter = `blur(${Math.max(1, settings.height * CREDIT_BACKDROP.blur)}px)`;
            const bleed = 1 + CREDIT_BACKDROP.blur * 4;
            const bleedWidth = settings.width * bleed;
            const bleedHeight = settings.height * bleed;
            backdropContext.drawImage(
              canvas,
              (settings.width - bleedWidth) / 2,
              (settings.height - bleedHeight) / 2,
              bleedWidth,
              bleedHeight,
            );
            backdropContext.filter = "none";
          } else {
            creditBackdrop = null;
          }
        }

        const done = frame + 1;
        const now = performance.now();
        if (done < frameCount && now - lastProgress < PROGRESS_INTERVAL_MS) continue;
        lastProgress = now;
        const elapsed = (now - began) / 1000;
        const rate = elapsed > 0.5 ? done / elapsed : undefined;
        onProgress({
          stage: "video",
          // Video occupies 10%-95% of the reported progress.
          progress: 0.1 + (done / frameCount) * 0.85,
          message: `Encoding frame ${done} of ${frameCount}`,
          fps: rate,
          etaSeconds: rate ? (frameCount - done) / rate : undefined,
        });
      }
      videoSource.close();
    }

    onProgress({ stage: "finalizing", progress: 0.96, message: "Writing file…" });
    await output.finalize();
    throwIfCanceled();

    const buffer = output.target.buffer;
    if (!buffer) throw new Error("The muxer produced no output.");

    onProgress({ stage: "done", progress: 1, message: "Export complete" });
    return new Blob([buffer], { type: container.mimeType });
  } catch (error) {
    if (output.state === "started" || output.state === "pending")
      await output.cancel().catch(() => undefined);
    throw error;
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    await releaseExportReaders();
    releaseExportSurfaces();
    exportProcessor.dispose();
  }
};

export const exportProject = (
  scene: Scene,
  settings: ExportSettings,
  durationUs: number,
  onProgress: (progress: ExportProgress) => void,
  signal?: AbortSignal,
  formatId = "mp4",
): Promise<Blob> =>
  exclusive(() => runExport(scene, settings, durationUs, onProgress, signal, formatId));

const prepareAudioMix = async (scene: Scene, startUs: number, endUs: number, signal?: AbortSignal) => {
  const clips = audibleClips(scene.clips, scene.tracks, startUs, endUs);
  const trackVolumes = new Map(scene.tracks.map((track) => [track.id, track.volume]));
  const pending = Promise.all(
    clips.map(async (clip) => ({
      clip,
      buffer: await getAudioBuffer(clip.assetId),
      volume: trackVolumes.get(clip.trackId) ?? 1,
    })),
  );
  // Decoding source audio is shared with playback. A canceled export can stop waiting for it.
  const canceled = Promise.withResolvers<never>();
  const abort = () => canceled.reject(new ExportCanceledError());
  signal?.addEventListener("abort", abort);
  try {
    if (signal?.aborted) abort();
    const entries = await Promise.race([pending, canceled.promise]);
    return entries.filter((entry): entry is typeof entry & { buffer: AudioBuffer } => entry.buffer !== null);
  } finally {
    signal?.removeEventListener("abort", abort);
  }
};

const mixAudioWindow = async (
  entries: Awaited<ReturnType<typeof prepareAudioMix>>,
  startUs: number,
  endUs: number,
  length: number,
): Promise<AudioBuffer> => {
  const offline = new OfflineAudioContext({
    numberOfChannels: MIX_CHANNELS,
    length,
    sampleRate: MIX_SAMPLE_RATE,
  });
  for (const { clip, buffer, volume } of entries) {
    if (clip.startUs >= endUs || clipEndUs(clip) <= startUs) continue;
    scheduleClipAudio(offline, offline.destination, clip, buffer, startUs, 0, volume, endUs);
  }
  return offline.startRendering();
};

/** Sensible bitrate for a resolution/frame-rate pair, in bits per second. */
export const suggestBitrate = (width: number, height: number, fps: number) => {
  const pixels = width * height;
  const perPixel = 0.07; // bits per pixel per frame at a good quality/size balance
  return Math.round(Math.min(60_000_000, Math.max(1_000_000, pixels * fps * perPixel)));
};
