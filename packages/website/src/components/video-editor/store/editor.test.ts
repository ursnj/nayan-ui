import { beforeEach, expect, test } from "bun:test";
import { US, isMediaClip } from "../types";
import type { MediaAsset } from "../types";
import { canSplitAt, readEditorState, useEditor } from "./editor";

const asset: MediaAsset = {
  id: "fixture",
  kind: "video",
  name: "fixture.webm",
  type: "video/webm",
  size: 1,
  url: "",
  durationUs: 6 * US,
  width: 320,
  height: 240,
  hasVideo: true,
  hasAudio: false,
  fps: 30,
  thumbnail: null,
  webCodecs: true,
};

beforeEach(() => {
  useEditor.setState(useEditor.getInitialState(), true);
});

test("a locked track protects its clips from split, delete and property edits", () => {
  const editor = readEditorState();
  editor.addAsset(asset);
  const id = editor.addClipFromAsset(asset.id)!;
  const clip = readEditorState().clips[0];
  editor.updateTrack(clip.trackId, { locked: true });
  editor.setPlayhead(US);
  expect(canSplitAt(readEditorState())).toBe(false);
  editor.splitAt(US);
  editor.deleteSelection();
  editor.updateClip(id, { opacity: 0 });
  editor.removeAsset(asset.id);
  expect(readEditorState().clips).toEqual([clip]);
  expect(readEditorState().assets).toEqual([asset]);
});

test("undo restores both a removed asset and its timeline clips", () => {
  const editor = readEditorState();
  editor.addAsset(asset);
  editor.addClipFromAsset(asset.id);
  editor.removeAsset(asset.id);
  expect(readEditorState().clips).toHaveLength(0);
  expect(readEditorState().assets).toHaveLength(0);
  editor.undo();
  expect(readEditorState().clips).toHaveLength(1);
  expect(readEditorState().assets).toEqual([asset]);
  editor.redo();
  expect(readEditorState().clips).toHaveLength(0);
  expect(readEditorState().assets).toHaveLength(0);
});

test("a click without an edit leaves redo intact", () => {
  const editor = readEditorState();
  editor.addAsset(asset);
  const id = editor.addClipFromAsset(asset.id)!;
  const clip = readEditorState().clips[0];
  editor.updateClip(id, { opacity: 0.5 });
  editor.undo();
  editor.beginInteraction();
  editor.moveClips([{ clipId: id, trackId: clip.trackId, startUs: 0 }]);
  editor.endInteraction();
  editor.redo();
  expect(readEditorState().clips[0].opacity).toBe(0.5);
});

test("splitting and trimming a reversed clip preserve the source range", () => {
  const editor = readEditorState();
  editor.addAsset(asset);
  const id = editor.addClipFromAsset(asset.id)!;
  editor.updateClip(id, { reversed: true });
  editor.splitAt(2 * US);
  const [left, right] = readEditorState().clips.filter(isMediaClip);
  expect([left.inUs, left.durationUs]).toEqual([4 * US, 2 * US]);
  expect([right.inUs, right.durationUs]).toEqual([0, 4 * US]);
  editor.setClipEdge(left.id, "end", US);
  editor.setClipEdge(right.id, "start", 3 * US);
  const [trimmedLeft, trimmedRight] = readEditorState().clips.filter(isMediaClip);
  expect([trimmedLeft.inUs, trimmedLeft.durationUs]).toEqual([5 * US, US]);
  expect([trimmedRight.inUs, trimmedRight.durationUs]).toEqual([0, 3 * US]);
});

test("ripple delete closes overlapping intervals only once", () => {
  const editor = readEditorState();
  editor.addAsset(asset);
  const first = editor.addClipFromAsset(asset.id, 0)!;
  const second = editor.addClipFromAsset(asset.id, 6 * US)!;
  const later = editor.addClipFromAsset(asset.id, 15 * US)!;
  const trackId = readEditorState().clips[0].trackId;
  editor.moveClips([{ clipId: second, startUs: 3 * US, trackId }]);
  editor.setSelection([first, second]);
  editor.deleteSelection(true);
  expect(readEditorState().clips.map(({ id, startUs }) => [id, startUs])).toEqual([[later, 6 * US]]);
});

test("removing a track cannot delete a locked clip", () => {
  const editor = readEditorState();
  editor.addAsset(asset);
  const id = editor.addClipFromAsset(asset.id)!;
  const trackId = readEditorState().clips[0].trackId;
  editor.addTrack("video");
  editor.updateClip(id, { locked: true });
  editor.removeTrack(trackId);
  expect(readEditorState().clips).toHaveLength(1);
  expect(readEditorState().tracks.map((track) => track.id)).toContain(trackId);
});
