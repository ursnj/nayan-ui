import type { createModel } from 'nayan-ui/modeling';
import { assemblyParts, pumpRecipe } from './assembly';

type Build = typeof createModel;
type Model = Awaited<ReturnType<Build>>;

const box = 'part = box(2, 3, 4)';
const longest = ({ size }: Model) => Math.max(...size);
const near = (actual: number, expected: number) => Math.abs(actual - expected) < Math.max(1e-8, Math.abs(expected) * 1e-5);

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

async function expectError(result: Promise<Model>, message: RegExp) {
  try {
    await result;
  } catch (error) {
    if (error instanceof Error && message.test(error.message)) return;
    throw error;
  }
  throw new Error('The engine accepted a recipe that should fail.');
}

export const modelingChecks: { label: string; run: (build: Build) => Promise<void> }[] = [
  {
    label: 'Assembly and nine named parts',
    async run(build) {
      const assembly = await build(pumpRecipe, { scene: true });
      check(near(longest(assembly), 7.8), 'The assembly does not span the mounting plate.');
      const parts = await Promise.all(assemblyParts.map(({ name }) => build(pumpRecipe, { part: name })));
      check(
        parts.every(({ id, size }) => id !== assembly.id && size.every((extent) => extent > 0)),
        'A named part was absent or empty.'
      );
      check(new Set(parts.map(({ id }) => id)).size === assemblyParts.length, 'Distinct parts resolved to the same mesh.');
    }
  },
  {
    label: 'Last-part selection and mesh reuse',
    async run(build) {
      const last = await build(pumpRecipe);
      const fasteners = await build(pumpRecipe, { part: 'fasteners' });
      check(last.id === fasteners.id, 'The default selection differs from the last named part.');
      check((await build(pumpRecipe)).id === last.id, 'Rebuilding the recipe did not reuse the mesh.');
    }
  },
  {
    label: 'Union, intersection, bevel and shell',
    async run(build) {
      const shell = await build('part = box(3,2.4,1.4) | bevel(vertical,0.18,segs=2) | shell(0.17)');
      const union = await build('part = box(3,2.5,0.6) | add(cyl(0.45,1.2),at=(0.95,0,0.5))');
      const intersection = await build('part = sphere(1) | intersect(box(1,1.2,1.4))');
      check(near(longest(shell), 3), 'The beveled shell changed its outer dimensions.');
      check(near(union.size[1], 1.4), 'The union is missing the raised cylinder.');
      check(near(longest(intersection), 1.4), 'The intersecting box did not clip the sphere.');
    }
  },
  {
    label: 'Sculta-Pipe and Compact dialects',
    async run(build) {
      const pipe = await build(box, { dialect: 'pipe' });
      const compact = await build('new part box 2 3 4', { dialect: 'compact' });
      check(
        pipe.size.every((extent, axis) => near(extent, compact.size[axis]!)),
        'The dialects disagree on box dimensions.'
      );
    }
  },
  {
    label: 'All six units and script unit override',
    async run(build) {
      const units = { m: 1, cm: 0.01, mm: 0.001, um: 0.000001, in: 0.0254, ft: 0.3048 } as const;
      for (const unit of Object.keys(units) as (keyof typeof units)[]) {
        const mesh = await build(box, { unit });
        check(near(longest(mesh), 4 * units[unit]), `Unexpected size in ${unit}.`);
      }
      const override = await build(`units("cm")\n${box}`, { unit: 'm' });
      check(near(longest(override), 0.04), 'The script did not override the initial unit.');
    }
  },
  {
    label: 'Centered, authored origin and fitted meshes',
    async run(build) {
      const shifted = `${box} | move(12,0,0)`;
      const centered = await build(shifted, { center: true });
      const authored = await build(shifted, { center: false });
      check(centered.id !== authored.id, 'The centered and authored-origin meshes have the same positions.');
      check(
        centered.size.every((value, index) => near(value, authored.size[index]!)),
        'Centering changed the mesh dimensions.'
      );
      const fitted = await build(shifted, { fit: 1 });
      check(
        centered.size.every((value, index) => near(value / 4, fitted.size[index]!)),
        'Fit did not preserve the proportions.'
      );
    }
  },
  {
    label: 'Invalid script, failed assertion and recovery',
    async run(build) {
      await expectError(build('part = unknown_operation()'), /unknown function/i);
      await expectError(build(`${box}\nassert size_x(part) > 5, "Test assertion"`), /Test assertion/i);
      await expectError(build('part = box(1,1,1) | cut(box(3,3,3))'), /empty result/i);
      check(near(longest(await build(box)), 4), 'A valid recipe failed after a rejected build.');
    }
  },
  {
    label: 'Unknown part and conflicting selection',
    async run(build) {
      await expectError(build(box, { part: 'absent' }), /absent/i);
      await expectError(build(box, { scene: true, part: 'part' }), /either a named part or the full scene/i);
    }
  },
  {
    label: 'Empty model and blocked filesystem import',
    async run(build) {
      await expectError(build('# No geometry'), /no .*(mesh|part)|empty/i);
      await expectError(build('part = load("not-bundled.obj")'), /filesystem|file system|in.memory|disabled/i);
    }
  },
  {
    label: 'Invalid unit and dialect options',
    async run(build) {
      await expectError(build(box, { unit: 'invalid' as never }), /unit/i);
      await expectError(build(box, { dialect: 'invalid' as never }), /dialect/i);
    }
  }
];
