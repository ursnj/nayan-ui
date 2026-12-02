import { getAudioBuffer, hasAudioSource } from "../media/library";
import { US, clipEndUs, isAudibleKind, isMediaClip } from "../types";
import type { Clip, MediaClip, Track } from "../types";

/** Clips that produce sound at or after `fromUs`, honouring mutes and solos. */
export const audibleClips = (clips: Clip[], tracks: Track[], fromUs: number, toUs = Infinity): MediaClip[] => {
  const trackById = new Map(tracks.map((track) => [track.id, track]));

  return clips.filter((clip): clip is MediaClip => {
    if (!isMediaClip(clip) || !isAudibleKind(clip)) return false;
    if (clip.muted || clip.volume <= 0) return false;
    const track = trackById.get(clip.trackId);
    if (!track || track.muted || track.volume <= 0) return false;
    return clipEndUs(clip) > fromUs && clip.startUs < toUs;
  });
};

export const scheduleClipAudio = (
  context: BaseAudioContext,
  destination: AudioNode,
  clip: MediaClip,
  buffer: AudioBuffer,
  fromUs: number,
  originTime: number,
  trackVolume = 1,
  untilUs = Infinity,
): AudioBufferSourceNode | null => {
  const entryUs = Math.max(fromUs, clip.startUs);
  const endUs = clipEndUs(clip);
  const remainingUs = Math.min(endUs, untilUs) - entryUs;
  if (remainingUs <= 0) return null;

  const sourceStart = clip.inUs / US;
  const sourceEnd = Math.min(buffer.duration, (clip.inUs + clip.durationUs * clip.speed) / US);
  const clipOffset = (entryUs - clip.startUs) * clip.speed / US;
  const offsetSeconds = (clip.reversed ? buffer.duration - sourceEnd : sourceStart) + clipOffset;
  const sourceSeconds = Math.min(sourceEnd - sourceStart - clipOffset, remainingUs * clip.speed / US);
  if (sourceSeconds <= 0) return null;

  const source = context.createBufferSource();
  source.buffer = clip.reversed ? reversedBuffer(buffer) : buffer;
  source.playbackRate.value = clip.speed;

  const gain = context.createGain();
  source.connect(gain).connect(destination);

  const atTime = (timelineUs: number) => originTime + (timelineUs - fromUs) / US;
  const parameter = gain.gain;
  const baseVolume = clip.volume * trackVolume;

  const entryTime = Math.max(context.currentTime, atTime(entryUs));
  const envelope = (timeUs: number) => {
    const fadeIn = clip.fadeInUs > 0 ? (timeUs - clip.startUs) / clip.fadeInUs : 1;
    const fadeOut = clip.fadeOutUs > 0 ? (endUs - timeUs) / clip.fadeOutUs : 1;
    return baseVolume * Math.max(0, Math.min(1, fadeIn, fadeOut));
  };
  parameter.setValueAtTime(envelope(entryUs), entryTime);
  const fadeInEnd = clip.startUs + clip.fadeInUs;
  const fadeOutStart = endUs - clip.fadeOutUs;
  const points = [];
  if (clip.fadeInUs > 0 && clip.fadeOutUs > 0 && fadeInEnd > fadeOutStart) {
    points.push(clip.startUs + clip.durationUs * clip.fadeInUs / (clip.fadeInUs + clip.fadeOutUs));
  } else {
    if (clip.fadeInUs > 0) points.push(fadeInEnd);
    if (clip.fadeOutUs > 0) points.push(fadeOutStart);
  }
  if (clip.fadeOutUs > 0) points.push(endUs);
  for (const timeUs of points) {
    if (atTime(timeUs) > entryTime) parameter.linearRampToValueAtTime(envelope(timeUs), atTime(timeUs));
  }

  source.start(entryTime, offsetSeconds, sourceSeconds);
  return source;
};

const reversedCache = new WeakMap<AudioBuffer, AudioBuffer>();

const reversedBuffer = (buffer: AudioBuffer): AudioBuffer => {
  const cached = reversedCache.get(buffer);
  if (cached) return cached;

  const output = new AudioBuffer({
    length: buffer.length,
    sampleRate: buffer.sampleRate,
    numberOfChannels: buffer.numberOfChannels,
  });
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const source = buffer.getChannelData(channel);
    const target = new Float32Array(source.length);
    for (let i = 0; i < source.length; i++) target[i] = source[source.length - 1 - i];
    output.copyToChannel(target, channel);
  }
  reversedCache.set(buffer, output);
  return output;
};

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private active: AudioBufferSourceNode[] = [];
  /** Bumped on every start/stop so a slow decode can't schedule into a stale run. */
  private generation = 0;
  private volume = 1;

  /** Must be called from a user gesture the first time. */
  async ensureContext(): Promise<AudioContext> {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") await this.context.resume();
    return this.context;
  }

  get currentTime(): number | null {
    return this.context?.currentTime ?? null;
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master) this.master.gain.value = this.volume;
  }

  async start(clips: Clip[], tracks: Track[], fromUs: number, toUs: number): Promise<number | null> {
    this.stopSources();
    const generation = ++this.generation;
    const audible = audibleClips(clips, tracks, fromUs, toUs).filter((clip) => hasAudioSource(clip.assetId));
    if (!audible.length) return null;
    const context = await this.ensureContext();
    if (generation !== this.generation) return null;

    const decoded = await Promise.all(
      audible.map(async (clip) => ({
        clip,
        buffer: await getAudioBuffer(clip.assetId),
      })),
    );

    if (generation !== this.generation || !this.master) return null;

    const trackVolumes = new Map(tracks.map((track) => [track.id, track.volume]));
    // Small lead-in so the scheduling work below can't cause a late first note.
    const originTime = context.currentTime + 0.06;

    for (const { clip, buffer } of decoded) {
      if (!buffer) continue;
      const source = scheduleClipAudio(
        context,
        this.master,
        clip,
        buffer,
        fromUs,
        originTime,
        trackVolumes.get(clip.trackId) ?? 1,
        toUs,
      );
      if (!source) continue;
      source.addEventListener("ended", () => {
        source.disconnect();
        this.active = this.active.filter((node) => node !== source);
      });
      this.active.push(source);
    }

    return this.active.length > 0 ? originTime : null;
  }

  stop() {
    this.generation++;
    this.stopSources();
  }

  dispose() {
    this.stop();
    void this.context?.close();
    this.context = null;
    this.master = null;
  }

  private stopSources() {
    for (const source of this.active) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Already stopped or never started.
      }
    }
    this.active = [];
  }
}
