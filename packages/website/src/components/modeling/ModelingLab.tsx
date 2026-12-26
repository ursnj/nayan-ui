'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { GameView, useWorld, type DragEvent, type LoadedModel } from 'nayan-ui/games';
import { createModel } from 'nayan-ui/modeling';
import { BUTTON_PRIMARY, BUTTON_SMALL, CARD } from '@/design/system';
import { assemblyParts, pumpRecipe } from './assembly';
import { modelingChecks } from './checks';

const views = {
  Orbit: { azimuth: 0.64, elevation: 0.67 },
  Top: { azimuth: 0, elevation: 1.55 },
  Side: { azimuth: 0, elevation: 0.12 }
};

const modelSelections = [{ name: 'all', label: 'Full assembly' }, ...assemblyParts, { name: 'last', label: 'Last part in recipe' }];

function MeshViewport({ model }: { model: LoadedModel }) {
  const [orbit, setOrbit] = useState(views.Orbit);
  const [error, setError] = useState('');
  const start = useRef(orbit);
  const onError = (failure: Error) => setError(failure.message);
  const world = useWorld(
    1,
    (scene) => {
      scene.spawn({ mesh: model });
    },
    [model.id],
    onError
  );
  const radius = Math.max(...model.size) * 1.51;
  const horizontal = radius * Math.cos(orbit.elevation);
  const targetY = -model.size[1] * 0.24;

  function drag({ phase, dx, dy }: DragEvent) {
    if (phase === 'start') start.current = orbit;
    if (phase === 'move') {
      setOrbit({
        azimuth: start.current.azimuth - dx * 0.009,
        elevation: Math.max(-1.5, Math.min(1.55, start.current.elevation + dy * 0.008))
      });
    }
  }

  return (
    <>
      <div className="relative flex h-full" role="group" aria-label="Interactive 3D mesh">
        {world && (
          <GameView
            source={world}
            style={{ flex: 1 }}
            camera={{
              eye: [Math.sin(orbit.azimuth) * horizontal, targetY + Math.sin(orbit.elevation) * radius, Math.cos(orbit.azimuth) * horizontal],
              target: [0, targetY, 0],
              fov: 0.83
            }}
            light={{ direction: [0.45, 0.9, 0.65], ambient: 0.68, color: [1.36, 1.36, 1.36], shadows: false }}
            background="#15242D"
            onDrag={drag}
            onError={onError}
          />
        )}
        {error && (
          <p role="alert" className="absolute inset-x-3 bottom-3 rounded-lg bg-background p-3 text-sm text-foreground">
            {error}
          </p>
        )}
      </div>
      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Camera views">
        {Object.entries(views).map(([label, view]) => (
          <button
            key={label}
            type="button"
            aria-pressed={orbit === view}
            className="rounded-md border border-white/18 bg-[#15242D]/92 px-3 py-1.5 text-xs font-medium text-white hover:bg-[#314957] aria-pressed:border-cyan-200 aria-pressed:text-cyan-100"
            onClick={() => setOrbit(view)}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

type CheckResult = { error?: string };
const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

export default function ModelingLab() {
  const [code, setCode] = useState(pumpRecipe);
  const [selection, setSelection] = useState('all');
  const [preview, setPreview] = useState<{ model: LoadedModel; label: string }>();
  const [building, setBuilding] = useState(true);
  const [buildError, setBuildError] = useState('');
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<CheckResult[]>([]);
  const request = useRef(0);

  const build = useCallback(async (source: string, part: string) => {
    const generation = ++request.current;
    setBuildError('');
    setBuilding(true);
    try {
      const options = part === 'all' ? { scene: true } : part === 'last' ? {} : { part };
      const model = await createModel(source, options);
      if (request.current === generation) {
        setPreview({ model, label: modelSelections.find(({ name }) => name === part)?.label ?? part });
      }
    } catch (error) {
      if (request.current === generation) setBuildError(errorMessage(error));
    } finally {
      if (request.current === generation) setBuilding(false);
    }
  }, []);

  useEffect(() => {
    void build(pumpRecipe, 'all');
    return () => {
      request.current++;
    };
  }, [build]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void build(code, selection);
  }

  function reset() {
    setCode(pumpRecipe);
    setSelection('all');
    void build(pumpRecipe, 'all');
  }

  async function runChecks() {
    setChecking(true);
    setResults([]);
    const completed: CheckResult[] = [];
    for (const { run } of modelingChecks) {
      try {
        await run(createModel);
        completed.push({});
      } catch (error) {
        completed.push({ error: errorMessage(error) });
      }
      setResults([...completed]);
    }
    setChecking(false);
  }

  const passed = results.filter(({ error }) => error === undefined).length;

  return (
    <>
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className={`${CARD} min-w-0 overflow-hidden`} aria-labelledby="mesh-preview-title">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-4">
            <h2 id="mesh-preview-title" className="font-semibold">
              {preview?.label ?? 'Mesh preview'}
            </h2>
            <p className="font-mono text-xs text-muted" role="status">
              {building ? 'Building mesh…' : preview ? preview.model.size.map((size) => size.toFixed(2)).join(' × ') : 'No mesh built'}
            </p>
          </div>
          <div className="relative h-80 bg-[#15242D] sm:h-[min(65vh,35rem)] sm:min-h-[22rem]">
            {preview ? (
              <MeshViewport model={preview.model} />
            ) : (
              <p className="grid h-full place-items-center text-sm text-white/80">
                {building ? 'Starting the Rust engine…' : 'Build a valid recipe to preview it.'}
              </p>
            )}
          </div>
          <p className="px-4 py-3 text-xs text-muted">Drag to orbit the mesh.</p>
        </section>

        <form onSubmit={submit} className={`${CARD} grid min-w-0 content-start gap-3 p-4`}>
          <label htmlFor="model-part" className="text-sm font-semibold">
            Build target
          </label>
          <select
            id="model-part"
            className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm"
            value={selection}
            onChange={(event) => setSelection(event.target.value)}
          >
            {modelSelections.map(({ name, label }) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </select>
          <label className="pt-1 text-sm font-semibold" htmlFor="model-recipe">
            Sculta-Pipe recipe
          </label>
          <textarea
            id="model-recipe"
            className="h-[min(47vh,26rem)] min-h-52 w-full resize-y rounded-lg border border-border bg-background p-3 font-mono text-[13px] leading-relaxed"
            spellCheck={false}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={BUTTON_PRIMARY} disabled={building}>
              Build mesh
            </button>
            <button type="button" className={BUTTON_SMALL} disabled={building} onClick={reset}>
              Reset recipe
            </button>
          </div>
          {buildError && (
            <p role="alert" className="max-h-36 overflow-auto break-words rounded-lg border border-red-500/35 bg-red-500/8 p-3 text-sm">
              {buildError}
            </p>
          )}
        </form>
      </div>

      <section className={`${CARD} mt-4 p-4 sm:p-5`} aria-labelledby="model-checks-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="model-checks-title" className="font-semibold">
              Engine checks
            </h2>
            <p role="status" className="mt-1 text-sm text-muted">
              {checking
                ? `${results.length} of ${modelingChecks.length} checks complete`
                : results.length
                  ? `${passed} of ${results.length} passed`
                  : 'Run the reference cases against the browser Rust engine.'}
            </p>
          </div>
          <button type="button" className={BUTTON_SMALL} disabled={checking || building} onClick={() => void runChecks()}>
            Run checks
          </button>
        </div>
        <ul className="mt-4 grid gap-x-5 sm:grid-cols-2">
          {modelingChecks.map(({ label }, index) => {
            const result = results[index];
            return (
              <li key={label} className="border-t border-border py-2.5 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <span>{label}</span>
                  {result && (
                    <span className={result.error ? 'text-red-600 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}>
                      {result.error ? 'Failed' : 'Passed'}
                    </span>
                  )}
                </div>
                {result?.error && <p className="mt-1 break-words text-xs text-muted">{result.error}</p>}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
