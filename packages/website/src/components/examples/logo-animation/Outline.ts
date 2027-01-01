const TAU = Math.PI * 2;

type P2 = [number, number];

/** Line segments per curve, arc or circle quarter when a path is flattened. */
const CURVE_STEPS = 12;

/** A 2D artwork outline sampled into points for modeling recipes. */
export class Outline {
  private contours: { points: P2[]; closed: boolean }[] = [];
  private start: P2 = [0, 0];
  private last: P2 = [0, 0];

  private get current() {
    let c = this.contours[this.contours.length - 1];
    if (!c || c.closed) {
      c = { points: [[...this.last]], closed: false };
      this.start = [...this.last];
      this.contours.push(c);
    }
    return c;
  }

  private add(x: number, y: number) {
    this.current.points.push([x, y]);
    this.last = [x, y];
  }

  /** Starts a new contour at (x, y). */
  moveTo(x: number, y: number): this {
    const c = this.contours[this.contours.length - 1];
    if (c && !c.closed && c.points.length === 1) this.contours.pop(); // a moveTo replaces a lone point
    this.contours.push({ points: [[x, y]], closed: false });
    this.start = [x, y];
    this.last = [x, y];
    return this;
  }

  lineTo(x: number, y: number): this {
    this.add(x, y);
    return this;
  }

  /** A quadratic Bézier through control point (cx, cy) to (x, y). */
  quadraticTo(cx: number, cy: number, x: number, y: number): this {
    const [x0, y0] = this.last;
    for (let i = 1; i <= CURVE_STEPS; i++) {
      const t = i / CURVE_STEPS;
      const u = 1 - t;
      this.add(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y);
    }
    return this;
  }

  /** A cubic Bézier through control points (c1x, c1y) and (c2x, c2y) to (x, y). */
  cubicTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): this {
    const [x0, y0] = this.last;
    for (let i = 1; i <= CURVE_STEPS; i++) {
      const t = i / CURVE_STEPS;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      this.add(a * x0 + b * c1x + c * c2x + d * x, a * y0 + b * c1y + c * c2y + d * y);
    }
    return this;
  }

  /**
   * An elliptical arc to (x, y), as in SVG's `A` command: radii rx, ry, the ellipse turned `rotation`
   * radians, and the flags choosing which of the four possible arcs.
   */
  arcTo(rx: number, ry: number, rotation: number, largeArc: boolean, sweep: boolean, x: number, y: number): this {
    const [x0, y0] = this.last;
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    if (rx < 1e-9 || ry < 1e-9 || (x0 === x && y0 === y)) return this.lineTo(x, y);
    // Endpoint to center parameterization (SVG implementation notes, F.6.5).
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const dx = (x0 - x) / 2;
    const dy = (y0 - y) / 2;
    const x1 = cos * dx + sin * dy;
    const y1 = -sin * dx + cos * dy;
    const grow = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
    if (grow > 1) {
      rx *= Math.sqrt(grow);
      ry *= Math.sqrt(grow);
    }
    const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
    const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
    const k = (largeArc === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
    const cx1 = (k * rx * y1) / ry;
    const cy1 = (-k * ry * x1) / rx;
    const cx = cos * cx1 - sin * cy1 + (x0 + x) / 2;
    const cy = sin * cx1 + cos * cy1 + (y0 + y) / 2;
    const angle = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const start = angle(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
    let delta = angle((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
    if (!sweep && delta > 0) delta -= TAU;
    if (sweep && delta < 0) delta += TAU;
    const steps = Math.max(2, Math.ceil((Math.abs(delta) / (Math.PI / 2)) * CURVE_STEPS));
    for (let i = 1; i <= steps; i++) {
      const t = start + (delta * i) / steps;
      const ex = rx * Math.cos(t);
      const ey = ry * Math.sin(t);
      if (i === steps) this.add(x, y);
      else this.add(cos * ex - sin * ey + cx, sin * ex + cos * ey + cy);
    }
    return this;
  }

  /** Closes the current contour back to its first point. */
  close(): this {
    const c = this.contours[this.contours.length - 1];
    if (c && !c.closed) {
      c.closed = true;
      this.last = [...this.start];
    }
    return this;
  }

  /** A closed polygon through `points`. */
  addPolygon(points: readonly (readonly [number, number])[], close = true): this {
    if (!points.length) return this;
    this.moveTo(points[0]![0], points[0]![1]);
    for (let i = 1; i < points.length; i++) this.lineTo(points[i]![0], points[i]![1]);
    return close ? this.close() : this;
  }

  addRect(x: number, y: number, width: number, height: number): this {
    return this.addPolygon([
      [x, y],
      [x + width, y],
      [x + width, y + height],
      [x, y + height]
    ]);
  }

  addRoundedRect(x: number, y: number, width: number, height: number, radius: number): this {
    const r = Math.min(radius, width / 2, height / 2);
    if (r <= 0) return this.addRect(x, y, width, height);
    const corners = [[x + width - r, y + r], [x + width - r, y + height - r], [x + r, y + height - r], [x + r, y + r]];
    return this.addPolygon(corners.flatMap(([cx, cy], corner) =>
      Array.from({ length: CURVE_STEPS + 1 }, (_, step): P2 => {
        const angle = (corner - 1 + step / CURVE_STEPS) * Math.PI / 2;
        return [cx! + r * Math.cos(angle), cy! + r * Math.sin(angle)];
      })
    ));
  }

  addCircle(x: number, y: number, radius: number): this {
    return this.addPolygon(Array.from({ length: 4 * CURVE_STEPS }, (_, step): P2 => {
      const angle = step * TAU / (4 * CURVE_STEPS);
      return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
    }));
  }

  addStar(x: number, y: number, outer: number, inner: number, points = 5): this {
    return this.addPolygon(Array.from({ length: 2 * points }, (_, step): P2 => {
      const angle = Math.PI * step / points - Math.PI / 2;
      const radius = step % 2 ? inner : outer;
      return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
    }));
  }

  /**
   * Samples SVG path data using fixed steps so artwork recipes stay deterministic.
   */
  static fromSVG(d: string): Outline {
    const path = new Outline();
    const token = /[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
    if (d.replace(token, '').replace(/[\s,]/g, '')) throw new Error('Outline.fromSVG: invalid character in path data');
    const tokens = d.match(token) ?? [];
    let i = 0;
    let command = '';
    let [x, y] = [0, 0];
    let control: P2 | null = null; // the last curve's second control point, for S and T
    let lastType = '';
    const num = () => {
      const t = tokens[i++];
      if (t === undefined || /^[a-zA-Z]$/.test(t) || !Number.isFinite(Number(t)))
        throw new Error(`Outline.fromSVG: expected a number near "${t ?? 'the end'}"`);
      return parseFloat(t);
    };
    const flag = () => num() !== 0;
    while (i < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[i]!)) command = tokens[i++]!;
      else if (!command) throw new Error('Outline.fromSVG: the path must start with a command');
      const rel = command === command.toLowerCase();
      const ox = rel ? x : 0;
      const oy = rel ? y : 0;
      switch (command.toUpperCase()) {
        case 'M':
          x = ox + num();
          y = oy + num();
          path.moveTo(x, y);
          command = rel ? 'l' : 'L'; // further pairs are lines
          control = null;
          break;
        case 'L':
          x = ox + num();
          y = oy + num();
          path.lineTo(x, y);
          control = null;
          break;
        case 'H':
          x = ox + num();
          path.lineTo(x, y);
          control = null;
          break;
        case 'V':
          y = oy + num();
          path.lineTo(x, y);
          control = null;
          break;
        case 'C': {
          const c1: P2 = [ox + num(), oy + num()];
          const c2: P2 = [ox + num(), oy + num()];
          x = ox + num();
          y = oy + num();
          path.cubicTo(c1[0], c1[1], c2[0], c2[1], x, y);
          control = c2;
          break;
        }
        case 'S': {
          const c1: P2 = control && 'CS'.includes(lastType) ? [2 * x - control[0], 2 * y - control[1]] : [x, y];
          const c2: P2 = [ox + num(), oy + num()];
          x = ox + num();
          y = oy + num();
          path.cubicTo(c1[0], c1[1], c2[0], c2[1], x, y);
          control = c2;
          break;
        }
        case 'Q': {
          const c: P2 = [ox + num(), oy + num()];
          x = ox + num();
          y = oy + num();
          path.quadraticTo(c[0], c[1], x, y);
          control = c;
          break;
        }
        case 'T': {
          const c: P2 = control && 'QT'.includes(lastType) ? [2 * x - control[0], 2 * y - control[1]] : [x, y];
          x = ox + num();
          y = oy + num();
          path.quadraticTo(c[0], c[1], x, y);
          control = c;
          break;
        }
        case 'A': {
          const rx = num();
          const ry = num();
          const rotation = (num() * Math.PI) / 180;
          const large = flag();
          const sweep = flag();
          x = ox + num();
          y = oy + num();
          path.arcTo(rx, ry, rotation, large, sweep, x, y);
          control = null;
          break;
        }
        case 'Z':
          path.close();
          [x, y] = path.last;
          control = null;
          break;
        default:
          throw new Error(`Outline.fromSVG: unknown command "${command}"`);
      }
      lastType = command.toUpperCase();
      // Z takes no arguments. A following number must fail instead of repeating Z forever.
      if (lastType === 'Z') command = '';
    }
    return path;
  }

  /** A copy moved by (dx, dy) and scaled by sx, sy (about the origin, before moving). */
  transform(sx: number, sy = sx, dx = 0, dy = 0): Outline {
    const out = new Outline();
    out.contours = this.contours.map((c) => ({
      closed: c.closed,
      points: c.points.map(([x, y]) => [x * sx + dx, y * sy + dy] as P2)
    }));
    out.start = [this.start[0] * sx + dx, this.start[1] * sy + dy];
    out.last = [this.last[0] * sx + dx, this.last[1] * sy + dy];
    return out;
  }

  /** The flattened contours (curves turned into points), y down as drawn. */
  toContours(): P2[][] {
    return this.contours.filter((c) => c.points.length > 1).map((c) => c.points.map((p) => [p[0], p[1]] as P2));
  }

  /** [minX, minY, maxX, maxY], or undefined for an empty path. */
  bounds(): [number, number, number, number] | undefined {
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    let found = false;
    for (const contour of this.contours)
      for (const [x, y] of contour.points) {
        found = true;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    return found ? [minX, minY, maxX, maxY] : undefined;
  }
}
