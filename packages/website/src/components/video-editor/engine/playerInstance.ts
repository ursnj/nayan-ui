import { readEditorState, timelineDurationUs, useEditor } from "../store/editor";
import { US } from "../types";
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
  useEditor.setState({ isPlaying: false });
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
