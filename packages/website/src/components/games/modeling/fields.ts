import { FieldGraph, type FieldInput } from 'nayan-ui/games';

type Inputs<K extends string> = Record<K, FieldInput>;
type Sample = Record<string, number>;
type Result = FieldInput | readonly FieldInput[];

const fract = (x: number) => x - Math.floor(x);
const blend = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
function noise(x: number, z: number, period: number) {
  const a = Math.floor(x);
  const b = Math.floor(z);
  const hash = (i: number, j: number) => fract(Math.sin((period ? ((i % period) + period) % period : i) * 127.1 + j * 311.7) * 43758.5453);
  const u = smooth(fract(x));
  return blend(blend(hash(a, b), hash(a + 1, b), u), blend(hash(a, b + 1), hash(a + 1, b + 1), u), smooth(fract(z)));
}

export type PaintField = { sample: (point: Sample) => number[] };

function makeField<K extends string>(names: readonly K[], build: (graph: FieldGraph, point: Inputs<K>) => Result): PaintField {
  const graph = new FieldGraph();
  const inputs = Object.fromEntries(names.map((name) => [name, graph.input(name)])) as Inputs<K>;
  const result = build(graph, inputs);
  const outputs = Array.isArray(result) ? (result as readonly FieldInput[]) : [result as FieldInput];
  const { nodes } = graph.toJSON();
  const values = new Float64Array(nodes.length);
  return {
    sample(point) {
      for (const [index, node] of nodes.entries()) {
        const a = values[node.a as number]!;
        const b = values[node.b as number]!;
        const at = (key: string) => values[node[key] as number]!;
        switch (node.op) {
          case 'const':
            values[index] = node.value as number;
            break;
          case 'var':
            values[index] = point[node.name as string] ?? 0;
            break;
          case 'add':
            values[index] = a + b;
            break;
          case 'sub':
            values[index] = a - b;
            break;
          case 'mul':
            values[index] = a * b;
            break;
          case 'div':
            values[index] = b === 0 ? 0 : a / b;
            break;
          case 'abs':
            values[index] = Math.abs(a);
            break;
          case 'neg':
            values[index] = -a;
            break;
          case 'sqrt':
            values[index] = Math.sqrt(Math.max(0, a));
            break;
          case 'square':
            values[index] = a * a;
            break;
          case 'floor':
            values[index] = Math.floor(a);
            break;
          case 'fract':
            values[index] = fract(a);
            break;
          case 'sin':
            values[index] = Math.sin(a);
            break;
          case 'cos':
            values[index] = Math.cos(a);
            break;
          case 'exp':
            values[index] = Math.exp(a);
            break;
          case 'pow':
            values[index] = a ** b;
            break;
          case 'smooth':
            values[index] = smooth(a);
            break;
          case 'clamp':
            values[index] = Math.max(at('lo'), Math.min(at('hi'), a));
            break;
          case 'select':
            values[index] = at('test') <= 0 ? at('le') : at('gt');
            break;
          case 'noise':
            values[index] = noise(at('x'), at('z'), node.period as number);
            break;
          case 'min':
          case 'max':
          case 'hypot':
            values[index] = Math[node.op](...(node.args as number[]).map((id) => values[id]!));
            break;
          default:
            throw new Error(`Unsupported paint field operation: ${node.op}`);
        }
      }
      return outputs.map((output) => (typeof output === 'number' ? output : values[output.id]!));
    }
  };
}

const surfaceInputs = ['u', 'v', 'x', 'y', 'z', 'nx', 'ny', 'nz'] as const;
export const surfaceColor = (build: (graph: FieldGraph, point: Inputs<(typeof surfaceInputs)[number]>) => Result) => makeField(surfaceInputs, build);
export const surfaceDisplacement = (build: (graph: FieldGraph, point: Inputs<'u' | 'v'>) => Result) => makeField(['u', 'v'], build);
export const faceColor = (build: (graph: FieldGraph, point: Inputs<'r' | 'angle'>) => Result) => makeField(['r', 'angle'], build);
export const sectionColor = (build: (graph: FieldGraph, point: Inputs<'r' | 'y'>) => Result) => makeField(['r', 'y'], build);
