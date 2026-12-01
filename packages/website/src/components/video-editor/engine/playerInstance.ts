import { readEditorState, timelineDurationUs, useEditor } from "../store/editor";
import { US, isMediaClip, type MediaClip } from "../types";
import { Player } from "./player";

const playbackEnd = (state: ReturnType<typeof readEditorState>) => {
  const duration = timelineDurationUs(state.clips);
  return Math.min(state.outPointUs ?? duration, duration);
};

export const player = new Player({
  getScene: () => {
    const state = readEditorState();
    return { project: state.project, tracks: state.tracks, clips: state.clips };
  },
  getDurationUs: () => playbackEnd(readEditorState()),
  getTimelineDurationUs: () => timelineDurationUs(readEditorState().clips),
  getLoopStartUs: () => {
    const state = readEditorState();
    const start = state.inPointUs ?? 0;
    return start < playbackEnd(state) ? start : 0;
  },
  onTime: (timeUs) => useEditor.setState({ playheadUs: timeUs }),
  onEnded: () => useEditor.setState({ isPlaying: false }),
});

export const togglePlayback = async () => {
  const state = readEditorState();
  if (player.isPlaying) {
    player.pause();
    useEditor.setState({ isPlaying: false });
    return;
  }
  if (playbackEnd(state) <= 0) return;
  useEditor.setState({ isPlaying: true });
  await player.play(state.playheadUs);
};

export const pausePlayback = () => {
  player.pause();
  if (readEditorState().isPlaying) useEditor.setState({ isPlaying: false });
};

export const seekTo = (timeUs: number) => {
  const duration = timelineDurationUs(readEditorState().clips);
  const clamped = Math.max(0, Math.min(timeUs, duration));
  useEditor.setState({ playheadUs: clamped, isPlaying: false });
  void player.seek(clamped);
};

/** Steps whole project frames; used by the arrow keys and transport buttons. */
export const stepFrames = (frames: number) => {
  const state = readEditorState();
  const frameUs = US / Math.max(1, state.project.fps);
  seekTo(Math.round((state.playheadUs + frames * frameUs) / frameUs) * frameUs);
};


// Web Audio sources are scheduled at playback start. Pause before an edit can leave an old
// audio schedule playing under a new picture. Visual-only property edits can continue live.
useEditor.subscribe((state, previous) => {
  if (!player.isPlaying) return;
  if (state.tracks !== previous.tracks) {
    const priorTracks = new Map(previous.tracks.map((track) => [track.id, track]));
    if (state.tracks.some((track) => {
      const prior = priorTracks.get(track.id);
      return prior && (track.muted !== prior.muted || track.volume !== prior.volume);
    })) {
      pausePlayback();
      return;
    }
  }
  if (state.clips === previous.clips) return;
  const audibleAssets = new Set([...state.assets, ...previous.assets].filter((asset) => asset.hasAudio).map((asset) => asset.id));
  if (!audibleAssets.size) return;
  const getAudioClips = (editor: typeof state) =>
    editor.clips.filter((clip): clip is MediaClip => isMediaClip(clip) && clip.kind !== "image" && audibleAssets.has(clip.assetId));
  const current = getAudioClips(state);
  const prior = getAudioClips(previous);
  if (current.length !== prior.length || current.some((clip, index) => {
    const before = prior[index];
    return clip !== before && (clip.id !== before.id || clip.assetId !== before.assetId ||
      clip.trackId !== before.trackId || clip.startUs !== before.startUs || clip.durationUs !== before.durationUs ||
      clip.inUs !== before.inUs || clip.speed !== before.speed || clip.reversed !== before.reversed ||
      clip.muted !== before.muted || clip.volume !== before.volume ||
      clip.fadeInUs !== before.fadeInUs || clip.fadeOutUs !== before.fadeOutUs);
  })) pausePlayback();
});
