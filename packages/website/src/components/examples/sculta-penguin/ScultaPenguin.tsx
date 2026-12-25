'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { Model } from 'nayan-ui/games';
import { createModel } from 'nayan-ui/modeling';
import { BUTTON_PRIMARY, BUTTON_SMALL, CARD } from '@/design/system';
import { PenguinPreview } from './PenguinPreview';
import type { AttachPenguinFace, PenguinMeshes } from './PenguinScene';
import { heelHeight, penguinParts, recipes, type PenguinPart } from './recipes';
import { attachScultaFace } from './face';

export default function ScultaPenguin() {
  const [drafts, setDrafts] = useState(recipes);
  const [part, setPart] = useState<PenguinPart>('body');
  const [preview, setPreview] = useState<{ id: number; meshes: PenguinMeshes; attachFace: AttachPenguinFace }>();
  const [building, setBuilding] = useState(true);
  const [error, setError] = useState('');
  const request = useRef(0);
  const lastBuild = useRef<{ source: typeof recipes; models: Record<PenguinPart, Model> } | undefined>(undefined);

  const build = useCallback(async (source: typeof recipes) => {
    const id = ++request.current;
    const previous = lastBuild.current;
    setBuilding(true);
    setError('');
    try {
      async function load(name: PenguinPart) {
        if (previous?.source[name] === source[name]) return previous.models[name];
        try {
          return await createModel(source[name], { scene: true, center: false });
        } catch (cause) {
          const label = penguinParts.find(({ part: candidate }) => candidate === name)?.label ?? name;
          throw new Error(`${label} could not build. ${cause instanceof Error ? cause.message : String(cause)}`);
        }
      }
      const [body, flipperL, flipperR, foot, leg, eye, eyelid, lowerBill] = await Promise.all([
        load('body'),
        load('flipperL'),
        load('flipperR'),
        load('foot'),
        load('leg'),
        load('eye'),
        load('eyelid'),
        load('lowerBill')
      ]);
      if (request.current === id) {
        lastBuild.current = { source, models: { body, flipperL, flipperR, foot, leg, eye, eyelid, lowerBill } };
        setPreview({
          id,
          meshes: { body, flipperL, flipperR, foot, leg, heelHeight },
          attachFace: (world, parent) => attachScultaFace(world, parent, { eye, eyelid, lowerBill })
        });
      }
    } catch (cause) {
      if (request.current === id) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (request.current === id) setBuilding(false);
    }
  }, []);

  useEffect(() => {
    void build(recipes);
    return () => {
      request.current++;
    };
  }, [build]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void build(drafts);
  }

  function reset() {
    setDrafts(recipes);
    setPart('body');
    void build(recipes);
  }

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @[53rem]:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
        <section className={`${CARD} min-w-0 overflow-hidden`} aria-label="Animated Sculta penguin">
          {preview ? (
            <PenguinPreview key={preview.id} meshes={preview.meshes} attachFace={preview.attachFace} />
          ) : (
            <p role="status" className="grid min-h-[23rem] place-items-center px-4 text-center text-sm text-muted">
              {building ? 'Building the penguin in the Rust engine…' : 'Edit the recipe and build the penguin again.'}
            </p>
          )}
        </section>
        <form onSubmit={submit} className={`${CARD} grid min-w-0 gap-3 p-4`}>
          <label className="text-sm font-semibold" htmlFor="penguin-part">
            Mesh recipe
          </label>
          <select
            id="penguin-part"
            value={part}
            className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm"
            onChange={(event) => {
              const selected = penguinParts.find(({ part: name }) => name === event.target.value);
              if (selected) setPart(selected.part);
            }}
          >
            {penguinParts.map(({ part: name, label }) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="penguin-recipe">
            Editable Sculta recipe
          </label>
          <textarea
            id="penguin-recipe"
            className="h-[23rem] w-full resize-y rounded-lg border border-border bg-background p-3 font-mono text-[13px] leading-relaxed sm:h-[27rem]"
            value={drafts[part]}
            spellCheck={false}
            onChange={(event) => {
              const code = event.target.value;
              setDrafts((current) => ({ ...current, [part]: code }));
            }}
          />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={BUTTON_PRIMARY} disabled={building}>
              Rebuild penguin
            </button>
            <button type="button" className={BUTTON_SMALL} disabled={building} onClick={reset}>
              Reset recipes
            </button>
          </div>
          {error && (
            <p role="alert" className="max-h-32 overflow-auto break-words rounded-lg border border-red-500/35 bg-red-500/8 p-3 text-sm">
              {error}
            </p>
          )}
          {building && preview && (
            <p role="status" className="text-xs text-muted">
              Building meshes…
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
