import { quat, type Entity, type World } from 'nayan-ui/games';
import { Outline } from '../Outline';
import type { LogoArtwork } from '../LogoScene';
import type { LogoPart, Piece } from '../scultaAssets';

const unit = 1 / 210;
const position = (x: number, y: number) => ({ x: (x - 400) * unit, y: (408 - y) * unit });

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

const phaseAt = (time: number) => time % 8;

export const artwork: LogoArtwork = {
  src: '/examples/playtua-logo.png',
  alt: 'Playtua logo',
  frame: (time) => {
    const phase = phaseAt(time);
    const lift = ease(phase / 0.85) * (1 - ease((phase - 0.85) / 1.15));
    return { opacity: 1, transform: lift ? `translateY(${-lift * 4}%)` : undefined };
  },
  layers: []
};

const badgeOutline = 'M354 231 C406 225 477 253 533 292 C584 326 612 359 612 401 C616 447 581 489 546 522 L327 678 C290 704 252 707 220 683 C190 662 175 626 175 578 L175 384 C175 317 209 276 266 255 C298 241 328 230 354 231 Z';
const badgeFace = 'M308 274 C356 260 419 290 475 327 C519 356 537 387 519 423 C501 461 460 483 420 504 L288 574 C244 600 211 579 205 542 L202 385 C202 334 228 296 271 282 C285 277 296 274 308 274 Z';
const playButton = 'M330 317 C344 315 353 322 362 328 L447 382 C463 392 469 405 467 419 C466 431 457 444 443 452 L349 508 C326 521 303 508 302 487 L302 352 C302 334 313 320 330 317 Z';
const crown = 'M192 199 C196 175 205 163 221 168 C246 182 269 176 289 159 C309 143 319 125 335 113 C346 103 358 106 373 120 C389 135 408 152 424 155 C448 163 467 131 479 132 C494 132 491 156 487 172 L477 240 C421 235 369 241 327 254 C284 264 249 278 218 295 C210 270 197 219 192 199 Z';
const crownBand = 'M209 270 C256 247 301 233 342 225 C393 215 445 208 476 219 C488 223 492 235 486 245 L477 263 C459 247 433 243 405 245 C338 250 267 269 214 294 Z';
const controller = 'M334 633 C346 581 373 538 410 524 C448 510 478 528 506 524 C542 520 567 495 596 505 C646 514 676 569 688 624 C705 688 688 732 654 737 C619 746 597 728 571 704 C554 688 534 680 514 681 C477 681 452 701 426 726 C399 750 368 748 347 730 C325 708 326 669 334 633 Z';
const controllerFace = 'M346 630 C359 581 384 542 416 524 C451 510 478 530 508 525 C543 521 567 497 594 507 C635 516 661 555 675 604 C691 657 682 683 659 694 C630 706 609 685 589 669 C568 652 545 646 519 648 C488 649 463 665 441 684 C415 706 387 707 368 692 C348 675 341 654 346 630 Z';

const rgb = (hex: string) => `(${[0, 2, 4].map((index) => (Number.parseInt(hex.slice(index, index + 2), 16) * 1.13 / 255).toFixed(3)).join(',')})`;

function simplifyTrace(points: [number, number][], first = 0, last = points.length - 1): [number, number][] {
  const [x, y] = points[first];
  const dx = points[last][0] - x;
  const dy = points[last][1] - y;
  const lengthSquared = dx * dx + dy * dy || 1;
  let split = first;
  let maxError = 0.55 ** 2;
  for (let index = first + 1; index < last; index++) {
    const [px, py] = points[index];
    const t = Math.max(0, Math.min(1, ((px - x) * dx + (py - y) * dy) / lengthSquared));
    const error = (px - x - t * dx) ** 2 + (py - y - t * dy) ** 2;
    if (error > maxError) {
      maxError = error;
      split = index;
    }
  }
  if (split === first) return [points[first]];
  return [...simplifyTrace(points, first, split), ...simplifyTrace(points, split, last)];
}

function relief(outline: string, depth: number, z: number, colors: readonly [string, string, string], roundness = 0.13): LogoPart {
  const path = Outline.fromSVG(outline);
  const [left, top, right, bottom] = path.bounds()!;
  const centerX = (left + right) / 2;
  const centerY = (top + bottom) / 2;
  const contour = path.toContours()[0];
  const closed = [...contour, contour[0]];
  const points = simplifyTrace(closed).map(([x, y]) => [(x - centerX) * unit, (centerY - y) * unit]);
  const sections = [
    [-0.5, 1 - roundness],
    [-0.37, 1 - roundness * 0.32],
    [-0.13, 1],
    [0.17, 1],
    [0.37, 1 - roundness * 0.38],
    [0.5, 1 - roundness]
  ].map(([section, scale]) => {
    const ring = points.map(([x, y]) => `(${(x * scale).toFixed(5)},${(y * scale).toFixed(5)})`);
    return `(${(section * depth).toFixed(5)},[${ring.join(',')}])`;
  });
  const halfHeight = (bottom - top) * unit / 2;
  const [shadow, middle, highlight] = colors.map(rgb);
  return {
    ...position(centerX, centerY),
    z,
    color: '#FFFFFF',
    shine: 0.79,
    recipe: `def tint(a,b,t) = (lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))
def shade(p) = tint(tint(${shadow},${middle},smoothstep(${-halfHeight},${halfHeight * 0.45},p[1])),${highlight},0.62*smoothstep(0,${depth / 2},p[2]))
part = loft([${sections.join(',')}],exact=true) | smooth(75) | vcolor(fn=shade) | rot(90,0,0)`
  };
}

function dot(x: number, y: number, z: number, radius: number, color: string, depth = 1): LogoPart {
  return {
    ...position(x, y),
    z,
    color,
    shine: 0.74,
    recipe: `part = sphere(${radius},segs=28,rings=12) | scale(1,1,${depth}) | smooth(70) | rot(90,0,0)`
  };
}

export function logoParts(): LogoPart[] {
  return [
    relief(badgeOutline, 0.64, 0, ['5505AC', '9C16F5', 'F66EFD'], 0.19),
    relief(badgeFace, 0.25, 0.27, ['8D1CE6', '4502BD', 'B537FB'], 0.12),
    relief(playButton, 0.13, 0.43, ['DDCBF8', 'EFE5FC', 'FFFFFF'], 0.10),
    {
      x: 0,
      y: -0.27,
      z: 0.04,
      color: '#FFFFFF',
      shine: 0.87,
      recipe:
        'part = torus(1,0.061,segs=96,rings=12) | scale(1.64,1.03,1.12) | rot(-56,0,0) | rot(0,0,26) | scale(1,1,0.8) | vcolor(axis=z,ramp=[(-0.68,(0.40,0.04,0.79)),(0,(0.71,0.15,0.97)),(0.68,(1.11,0.48,1.20))]) | smooth(78) | rot(90,0,0)'
    },
    dot(186, 169, 0.20, 0.202, '#FFBD20'),
    dot(337, 103, 0.22, 0.22, '#FFCE38'),
    dot(484, 122, 0.20, 0.176, '#FFB322'),
    relief(crown, 0.21, 0.29, ['C66406', 'F7AD22', 'FBE96C'], 0.08),
    relief(crownBand, 0.13, 0.43, ['DE780A', 'FFDD4E', 'FFF1A2'], 0.08),
    relief(
      'M356 141 Q361 137 367 143 L405 172 Q412 179 406 187 L379 222 Q374 231 367 225 L328 195 Q322 189 329 181 Z',
      0.14, 0.53, ['6106BA', 'A01BF0', 'F98AF9'], 0.22
    ),
    relief(
      'M577 158 Q584 200 630 215 Q585 225 578 271 Q568 225 523 216 Q567 205 577 158 Z',
      0.09, 0.22, ['A834EE', 'DE7AFA', 'FFE0FC'], 0.21
    ),
    relief(controller, 0.31, 0.63, ['631BAE', 'A82DEA', 'E953FC'], 0.13),
    relief(controllerFace, 0.16, 0.80, ['C3AAF5', 'E4D4FA', 'FFF4FC'], 0.09),
    relief(
      'M414 563 Q415 551 429 551 L444 551 Q458 551 458 565 L458 578 L473 578 Q489 578 489 591 L489 605 Q489 618 473 619 L459 619 L459 634 Q459 647 445 647 L430 647 Q416 647 416 634 L416 619 L400 619 Q384 619 384 607 L384 593 Q384 581 400 580 L414 580 Z',
      0.11, 0.92, ['5114BE', '8C29ED', 'C856FF'], 0.11
    ),
    dot(583, 546, 0.92, 0.11, '#FCCA11', 0.59),
    dot(546, 582, 0.92, 0.105, '#44D605', 0.59),
    dot(621, 581, 0.92, 0.107, '#0689FB', 0.59),
    dot(585, 616, 0.92, 0.108, '#F92032', 0.59)
  ];
}

export function drawLogo(world: World, entities: Entity[], pieces: Piece[], time: number) {
  const phase = phaseAt(time);
  const pulse = (start: number, duration: number) => ease((phase - start) / duration) * (1 - ease((phase - 6.5) / 0.85));
  entities.forEach((entity, index) => {
    const part = pieces[index];
    const crown = index >= 4 && index <= 9;
    const controller = index >= 11;
    const sparkle = index === 10;
    const orbit = index === 3;
    const delay = orbit ? 0.26 : crown ? 0.72 : sparkle ? 1.55 : controller ? 1 + Math.max(0, index - 12) * 0.055 : index * 0.16;
    const appear = pulse(delay, orbit ? 1.1 : 0.72);
    const float = 0.05 * (Math.cos((phase - 3) * Math.PI) - 1) * appear;
    const twinkle = sparkle ? 0.84 + 0.16 * Math.cos((phase - 3) * Math.PI * 2) : 1;
    world.set(entity, {
      position: [part.x, part.y + float + (1 - appear) * (crown ? 0.62 : controller ? -0.42 : -0.1), part.z + (1 - appear) * 0.15],
      rotation: orbit ? quat.y((1 - appear) * -1.4) : quat.z((1 - appear) * (crown ? -0.32 : controller ? 0.2 : 0)),
      scale: Math.max(0.001, appear * twinkle)
    });
  });
}
