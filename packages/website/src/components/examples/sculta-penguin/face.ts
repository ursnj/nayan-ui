import { quat, type Entity, type Model, type World } from 'nayan-ui/games';
import type { AttachPenguinFace } from './PenguinScene';

type FaceMeshes = { eye: Model; eyelid: Model; lowerBill: Model };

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
  world.spawn({ mesh: meshes.lowerBill, parent: body, position: [0, 0.398, 0.167], pickable: false });
  let clock = 0;
  let clip = 0;
  let blinkTime = Infinity;

  return {
    cueBlink() {
      blinkTime = 0;
    },
    step(action, seconds, cueSeconds, restarted) {
      clock += seconds;
      clip = restarted ? 0 : clip + seconds;
      blinkTime += cueSeconds;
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
    }
  };
}
