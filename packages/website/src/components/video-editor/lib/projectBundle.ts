import { openZip, writeZip } from "./zip";
import { getAssetFile, loadAsset } from "../media/library";
import { isMediaClip } from "../types";
import type { MediaAsset } from "../types";
import type { ProjectFile } from "../store/editor";

/** Extension (no dot) for a saved project — a zip of project.json plus its media. */
export const BUNDLE_EXTENSION = "nayanvid";

const PROJECT_ENTRY = "project.json";

export class BundleError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "BundleError";
  }
}

/** Bundles a project and every asset it references into one downloadable zip. */
export const writeBundle = async (data: ProjectFile): Promise<Blob> => {
  const entries = new Map([[PROJECT_ENTRY, new Blob([JSON.stringify(data)])]]);

  for (const ref of data.assetRefs) {
    const file = getAssetFile(ref.id);
    if (!file) continue; // Reconstructed on open as a "missing" asset — see readBundle.
    entries.set(ref.entry, file);
  }

  try {
    return await writeZip(entries);
  } catch (error) {
    throw new BundleError("The project could not be bundled.", { cause: error });
  }
};

export interface ReadBundleResult {
  project: ProjectFile;
  assets: MediaAsset[];
  /** Display names of referenced media that couldn't be restored. */
  missing: string[];
}

/** The reverse of `writeBundle`: unpacks a project and re-registers its media. */
export const readBundle = async (file: File): Promise<ReadBundleResult> => {
  let readEntry: Awaited<ReturnType<typeof openZip>>;
  try {
    readEntry = await openZip(file);
  } catch (error) {
    throw new BundleError("That file isn't a valid project bundle.", { cause: error });
  }

  let projectEntry: Blob | undefined;
  let data: ProjectFile | undefined;
  try {
    projectEntry = await readEntry(PROJECT_ENTRY);
    if (projectEntry) data = JSON.parse(await projectEntry.text()) as ProjectFile;
  } catch (error) {
    throw new BundleError("The project inside that file is corrupted.", { cause: error });
  }
  if (!data) throw new BundleError("That file doesn't contain a project.");

  if (data.version !== 1) {
    throw new BundleError("That project was saved by a newer, incompatible version of the editor.");
  }

  validateProject(data);

  const assets: MediaAsset[] = [];
  const assetIds = new Map<string, string>();
  const missing: string[] = [];

  for (const ref of data.assetRefs ?? []) {
    try {
      const blob = await readEntry(ref.entry);
      if (!blob) {
        missing.push(ref.name);
        continue;
      }
      const restored = new File([blob], ref.name, { type: ref.type });
      const asset = await loadAsset(restored);
      assets.push(asset);
      assetIds.set(ref.id, asset.id);
    } catch {
      missing.push(ref.name);
    }
  }

  const clips = (data.clips ?? []).map((clip) =>
    isMediaClip(clip) ? { ...clip, assetId: assetIds.get(clip.assetId) ?? clip.assetId } : clip,
  );
  const background = data.project.background;
  const backgroundId = background?.assetId && assetIds.get(background.assetId);
  const project = backgroundId
    ? { ...data.project, background: { ...background, assetId: backgroundId } }
    : data.project;

  return { project: { ...data, project, clips }, assets, missing };
};


function validateProject(data: ProjectFile) {
  const corrupt = () => new BundleError("The project inside that file is corrupted.");
  const { project, tracks, clips = [], assetRefs = [] } = data;
  if (!project || typeof project.name !== "string" ||
    !Number.isFinite(project.fps) || project.fps <= 0 ||
    !Number.isSafeInteger(project.width) || project.width < 1 ||
    !Number.isSafeInteger(project.height) || project.height < 1 ||
    !Array.isArray(tracks) || !Array.isArray(clips) || !Array.isArray(assetRefs)) throw corrupt();

  const trackIds = new Set<string>();
  for (const track of tracks) {
    if (!track || typeof track.id !== "string" || trackIds.has(track.id) ||
      (track.kind !== "video" && track.kind !== "audio") ||
      !Number.isFinite(track.height) || track.height <= 0) throw corrupt();
    trackIds.add(track.id);
  }

  const clipIds = new Set<string>();
  for (const clip of clips) {
    if (!clip || typeof clip.id !== "string" || clipIds.has(clip.id) || !trackIds.has(clip.trackId) ||
      !Number.isFinite(clip.startUs) || clip.startUs < 0 ||
      !Number.isFinite(clip.durationUs) || clip.durationUs <= 0 ||
      !Number.isSafeInteger(Math.round(clip.startUs + clip.durationUs))) throw corrupt();
    if (clip.kind === "text") {
      if (typeof clip.text !== "string") throw corrupt();
    } else if ((clip.kind !== "video" && clip.kind !== "audio" && clip.kind !== "image") ||
      typeof clip.assetId !== "string" || !Number.isFinite(clip.inUs) || clip.inUs < 0 ||
      !Number.isFinite(clip.speed) || clip.speed <= 0) throw corrupt();
    clipIds.add(clip.id);
  }

  const assetIds = new Set<string>();
  for (const ref of assetRefs) {
    if (!ref || typeof ref.id !== "string" || assetIds.has(ref.id) ||
      typeof ref.entry !== "string" || typeof ref.name !== "string") throw corrupt();
    assetIds.add(ref.id);
  }
}
