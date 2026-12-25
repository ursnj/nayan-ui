import { quat, type Entity, type Model, type World } from 'nayan-ui/games';
import type { AttachPenguinFace, PenguinAnim } from '../penguin-animation/PenguinScene';

type FaceMeshes = { eye: Model; eyelid: Model; lowerBill: Model; mouth: Model };
type BeakCue = [start: number, hold: number, amount: number, interval?: number];

const beakCues: Record<PenguinAnim, BeakCue> = {
  idle: [3.85, 0.07, 0.35, 5.6],
  walk: [0.46, 0.06, 0.23, 0.9],
  run: [0.09, 0.08, 0.65, 0.44],
  jump: [0.18, 0.18, 0.9],
  slide: [0.32, 0.26, 0.55],
  punch: [0.16, 0.08, 0.75],
  jab: [0.1, 0.07, 0.65],
  hit: [0.08, 0.18, 0.93],
  dance: [0.3, 0.13, 0.68, 1.1],
  dead: [0.45, 0.22, 0.48]
};

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function pulse(time: number, start: number, rise: number, hold: number, fall: number) {
  return ease((time - start) / rise) * (1 - ease((time - start - rise - hold) / fall));
}

export function attachScultaFace(world: World, body: Entity, meshes: FaceMeshes): ReturnType<AttachPenguinFace> {
  const eyeY = 0.502;
  const eyes = [-1, 1].map((side) => {
    const x = side * 0.087;
    return {
      side,
      x,
      eye: world.spawn({ mesh: meshes.eye, parent: body, position: [x, eyeY, 0.154], pickable: false }),
      lid: world.spawn({ mesh: meshes.eyelid, parent: body, scale: 0, pickable: false })
    };
  });
  const jaw = world.spawn({ mesh: meshes.lowerBill, parent: body, position: [0, 0.398, 0.167], pickable: false });
  const mouth = world.spawn({ mesh: meshes.mouth, parent: jaw, scale: 0, pickable: false });
  let clock = 0;
  let clip = 0;
  let blinkTime = Infinity;
  let beakTime = Infinity;

  return {
    cue(action) {
      if (action === 'blink') blinkTime = 0;
      else beakTime = 0;
    },
    step(action, seconds, cueSeconds, restarted) {
      clock += seconds;
      clip = restarted ? 0 : clip + seconds;
      blinkTime += cueSeconds;
      beakTime += cueSeconds;
      const cycle = clock % 7.2;
      const blink = Math.max(
        pulse(cycle, 1.4, 0.08, 0.035, 0.12),
        pulse(cycle, 4.6, 0.08, 0.045, 0.12),
        pulse(cycle, 4.92, 0.08, 0.025, 0.1),
        pulse(blinkTime, 0, 0.08, 0.11, 0.14),
        action === 'dead' ? ease((clip - 0.73) / 0.21) : 0
      );
      const gaze = Math.sin(clock * 1.75) * 0.17 + Math.sin(clock * 0.62) * 0.1;

      for (const { side, x, eye, lid } of eyes) {
        const y = eyeY - 0.013 * blink;
        world.transforms.set(eye, {
          position: [x, y, 0.154],
          rotation: quat.fromEuler(Math.sin(clock * 1.24) * 0.085, side * 0.17 + gaze, 0),
          scale: blink > 0.96 ? 0 : [1, 1 - blink * 0.95, 1]
        });
        world.transforms.set(lid, {
          position: [x, y + 0.043 * (1 - blink), 0.186],
          rotation: quat.y(side * 0.17),
          scale: blink > 0.05 ? [1, blink, 1] : 0
        });
      }

      const [start, hold, amount, interval] = beakCues[action];
      const clipOpening = pulse(interval ? clip % interval : clip, start, 0.1, hold, 0.19) * amount;
      const opening = Math.max(clipOpening, pulse(beakTime, 0, 0.14, 0.45, 0.27));
      const angle = opening * 0.56;
      world.transforms.rotation(jaw, Math.sin(angle / 2), 0, 0, Math.cos(angle / 2));
      world.transforms.scale(mouth, Math.min(1, opening * 2));
    }
  };
}
