import { expect, test } from "bun:test";
import { readBundle } from "./projectBundle";
import { writeZip } from "./zip";

const settings = { name: "Legacy edit", width: 1920, height: 1080, fps: 30, backgroundColor: "#151515" };

async function projectFile(data: unknown) {
  const zip = await writeZip(new Map([["project.json", new Blob([JSON.stringify(data)])]]));
  return new File([zip], "test.nayanvid");
}

test("a legacy bundle without a background record still opens", async () => {
  const file = await projectFile({ version: 1, project: settings, tracks: [], assetRefs: [] });
  const restored = await readBundle(file);
  expect(restored.project.project.name).toBe(settings.name);
  expect(restored.project.clips).toEqual([]);
});

test("an invalid clip reference is rejected before loading project media", async () => {
  const file = await projectFile({
    version: 1,
    project: settings,
    tracks: [],
    clips: [{ id: "clip", trackId: "missing", kind: "text", text: "title", startUs: 0, durationUs: 100_000 }],
  });
  await expect(readBundle(file)).rejects.toThrow("corrupted");
});
