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

  if (!data.project || !Number.isFinite(data.project.fps) || data.project.fps <= 0 ||
    !Number.isSafeInteger(data.project.width) || data.project.width < 1 ||
    !Number.isSafeInteger(data.project.height) || data.project.height < 1 ||
    !Array.isArray(data.tracks) || data.tracks.some((track) => !track || typeof track.id !== "string") ||
    (data.clips !== undefined && (!Array.isArray(data.clips) || data.clips.some((clip) => !clip || typeof clip.id !== "string"))) ||
    (data.assetRefs !== undefined && (!Array.isArray(data.assetRefs) ||
      data.assetRefs.some((ref) => !ref || typeof ref.id !== "string" || typeof ref.entry !== "string")))) {
    throw new BundleError("The project inside that file is corrupted.");
  }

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
