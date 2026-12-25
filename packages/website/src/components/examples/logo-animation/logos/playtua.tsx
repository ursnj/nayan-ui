import { Path, quat, type Entity, type World } from 'nayan-ui/games';
import type { LogoArtwork } from '../LogoScene';
import { piece, type LogoPart, type Piece } from '../scultaAssets';

const unit = 1 / 210;
const position = (x: number, y: number) => ({ x: (x - 400) * unit, y: (408 - y) * unit });

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

const phaseAt = (time: number) => time % 8;
const assemblyEnd = 2.18;
const badgeOutline = 'M354 231 C406 225 477 253 533 292 C584 326 612 359 612 401 C616 447 581 489 546 522 L327 678 C290 704 252 707 220 683 C190 662 175 626 175 578 L175 384 C175 317 209 276 266 255 Z';

// Trace the joins on the 800 × 800 artwork so all four layers share the same source pixels.
const crownOutline = [
  [128, 45], [526, 45], [526, 153], [495, 179], [495, 233], [498, 253], [475, 271],
  [451, 255], [424, 240], [391, 244], [352, 251], [310, 261], [270, 273], [237, 285], [211, 298], [128, 225]
];
const controllerOutline = [
  [328, 690], [333, 652], [343, 609], [359, 573], [379, 545], [399, 529], [421, 521], [443, 518],
  [469, 520], [495, 524], [521, 519], [548, 507], [571, 501], [592, 500], [614, 507], [638, 524],
  [655, 550], [675, 588], [705, 635], [711, 754], [320, 757]
];
const sparkleOutline = [[571, 152], [583, 152], [633, 208], [633, 222], [581, 273], [570, 273], [522, 223], [522, 212]];
const polygons = (outline: number[][]) => outline.map(([x, y]) => `${x / 8}% ${y / 8}%`);
const clip = (outline: number[][]) => `polygon(${polygons(outline).join(', ')})`;
const cutout = [crownOutline, controllerOutline, sparkleOutline].map((outline) => {
  const corners = polygons(outline);
  return [...corners, corners[0], '0 0'].join(', ');
}).join(', ');

function arrive(time: number, start: number, duration: number) {
  const phase = phaseAt(time);
  const t = Math.max(0, Math.min(1, (phase - start) / duration));
  const settle = 1 - t;
  return {
    opacity: phase < assemblyEnd ? ease(t * 3) : 0,
    offset: settle * settle * (2.7 * settle - 1.7)
  };
}

function badgeFrame(time: number) {
  const { opacity, offset } = arrive(time, 0.04, 0.95);
  return { opacity, transform: `translateY(${offset * 14}%) rotate(${offset * -23}deg) scale(${1 - offset * 0.42})` };
}

export const artwork: LogoArtwork = {
  src: '/examples/playtua-logo.png',
  alt: 'Playtua logo',
  frame: (time) => {
    const phase = phaseAt(time);
    const exit = ease((phase - 6.6) / 0.75);
    return {
      opacity: ease((phase - 2) / (assemblyEnd - 2)) * (1 - exit),
      transform: exit ? `translateY(${exit * -12}%) rotate(${exit * 8}deg) scale(${1 - exit * 0.25})` : undefined
    };
  },
  layers: [
    {
      // Complete the portions of the badge that the crown and controller cover in the PNG.
      clipPath: clip(Path.fromSVG(badgeOutline).toContours()[0]),
      background: [
        'radial-gradient(ellipse 29% 16% at 43% 27%, #b62cff 0%, #7416af 43%, #6312b5 72%, transparent 100%)',
        'radial-gradient(ellipse 29% 17% at 54% 72%, #380190 0%, #3d0397 46%, #5c12bf 76%, transparent 100%)'
      ].join(', '),
      origin: '49% 57%',
      frame: badgeFrame
    },
    {
      clipPath: `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${cutout})`,
      origin: '49% 57%',
      frame: badgeFrame
    },
    {
      clipPath: clip(crownOutline),
      origin: '42% 29%',
      frame: (time) => {
        const { opacity, offset } = arrive(time, 0.43, 1.03);
        return { opacity, transform: `translate(${-offset * 10}%, ${-offset * 31}%) rotate(${-offset * 33}deg) scale(${1 - offset * 0.2})` };
      }
    },
    {
      clipPath: clip(controllerOutline),
      origin: '64% 78%',
      frame: (time) => {
        const { opacity, offset } = arrive(time, 0.7, 1.08);
        return { opacity, transform: `translate(${offset * 24}%, ${offset * 16}%) rotate(${offset * 38}deg) scale(${1 - offset * 0.27})` };
      }
    },
    {
      clipPath: clip(sparkleOutline),
      origin: '72.25% 27%',
      frame: (time) => {
        const { opacity, offset } = arrive(time, 1.15, 0.8);
        return { opacity, transform: `rotate(${offset * -88}deg) scale(${1 - offset * 0.92})` };
      }
    }
  ]
};

function badge(path: string, color: string, z: number, rim: number): LogoPart {
  const outline = Path.fromSVG(path).transform(unit, unit, -400 * unit, -408 * unit);
  return { ...piece(outline, color, z, rim, 2), z };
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

function coat(part: LogoPart, ramp: string): LogoPart {
  return { ...part, recipe: `${part.recipe} | vcolor(axis=z,ramp=${ramp})`, color: '#FFFFFF' };
}

// Playtua's play badge, crown, orbit and controller are separate animated layers.
export function logoParts(): LogoPart[] {
  return [
    coat(
      badge(
        badgeOutline,
        '#8036EE',
        0,
        0.072
      ),
      '[(-1.4,(0.32,0.04,0.64)),(-0.25,(0.48,0.06,0.89)),(0.65,(0.73,0.12,0.96)),(1,(0.87,0.24,0.95))]'
    ),
    coat(
      badge(
        'M315 273 C368 261 445 287 508 339 C549 373 580 407 556 445 C537 480 480 508 421 539 L287 613 C253 631 220 604 218 561 L217 394 C217 330 252 289 315 273 Z',
        '#6322CB',
        0.22,
        0.05
      ),
      '[(-1,(0.35,0.06,0.72)),(0.25,(0.45,0.07,0.78)),(0.85,(0.76,0.18,0.96))]'
    ),
    badge('M309 347 C309 320 326 310 350 321 L443 375 C468 388 474 414 450 432 L355 496 C329 514 308 504 308 478 Z', '#FAF0FF', 0.39, 0.052),
    {
      x: 0,
      y: -0.27,
      z: -0.12,
      color: '#FFFFFF',
      shine: 0.8,
      recipe:
        'part = torus(1,0.062,segs=96,rings=12) | scale(1.64,0.87,1.15) | rot(-43,0,0) | rot(0,0,24) | vcolor(axis=z,ramp=[(-0.62,(0.46,0.08,0.84)),(0,(0.75,0.14,0.94)),(0.62,(1,0.39,0.94))]) | smooth(70) | rot(90,0,0)'
    },
    dot(188, 169, 0.14, 0.185, '#FFB820'),
    dot(337, 104, 0.16, 0.22, '#FFC32E'),
    dot(484, 122, 0.16, 0.17, '#FFA91C'),
    coat(
      badge(
        'M197 201 C201 177 207 163 222 172 C276 216 296 167 336 116 C350 99 364 111 379 129 C416 168 447 162 475 134 C490 121 493 137 485 158 L476 236 C394 222 305 243 219 290 Z',
        '#FFBA2B',
        0.26,
        0.043
      ),
      '[(-0.46,(0.78,0.31,0.04)),(0,(0.98,0.56,0.07)),(0.46,(1,0.82,0.24))]'
    ),
    badge('M211 266 C300 227 391 203 478 216 L485 240 C384 232 299 258 217 288 Z', '#FFD45B', 0.4, 0.028),
    coat(
      badge('M356 143 Q361 137 367 143 L404 174 Q411 179 405 187 L379 223 Q374 231 367 225 L329 194 Q323 190 329 182 Z', '#B739F3', 0.42, 0.027),
      '[(-0.21,(0.61,0.10,0.94)),(0.04,(0.83,0.28,0.97)),(0.21,(1,0.69,0.99))]'
    ),
    badge('M577 161 Q585 202 626 215 Q587 224 578 267 Q567 224 528 217 Q567 207 577 161 Z', '#E49CFF', 0.19, 0.024),
    badge(
      'M335 645 C348 588 378 537 414 524 C456 507 474 530 514 520 C555 509 582 493 618 511 C659 532 680 594 691 652 C708 737 656 763 614 732 C579 705 562 682 519 682 C478 678 453 700 425 726 C382 763 325 740 330 679 Z',
      '#792FDC',
      0.43,
      0.054
    ),
    badge(
      'M352 634 C367 578 388 547 420 533 C452 517 479 540 519 529 C555 519 581 506 608 518 C645 538 664 590 676 643 C689 706 655 723 624 705 C581 678 565 649 521 649 C482 647 451 673 425 696 C387 729 338 704 352 634 Z',
      '#EEE5FF',
      0.55,
      0.041
    ),
    badge(
      'M414 563 Q415 551 429 551 L444 551 Q458 551 458 565 L458 578 L473 578 Q489 578 489 591 L489 605 Q489 618 473 619 L459 619 L459 634 Q459 647 445 647 L430 647 Q416 647 416 634 L416 619 L400 619 Q384 619 384 607 L384 593 Q384 581 400 580 L414 580 Z',
      '#8229DF',
      0.69,
      0.023
    ),
    dot(584, 547, 0.69, 0.106, '#FFC628', 0.53),
    dot(547, 583, 0.69, 0.105, '#73CD28', 0.53),
    dot(622, 580, 0.69, 0.105, '#26AFF1', 0.53),
    dot(585, 617, 0.69, 0.105, '#F83A4F', 0.53)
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
