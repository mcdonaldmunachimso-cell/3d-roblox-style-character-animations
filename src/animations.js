// Procedural keyframe animations for the blocky rig.
// Each animation is a pose function: (t in 0..1) => { Bone: [x,y,z] degrees, pos: [x,y,z] root offset }.
// It is sampled into THREE.AnimationClip keyframe tracks, so clips can be blended,
// cross-faded, and exported (GLTFExporter) like any authored animation.
//
// Axes (bone rest rotation is identity): X = character's left, Y = up, Z = forward.
//  Arm/leg swing forward  -> negative X rotation
//  Left arm out sideways  -> positive Z rotation (right arm: negative Z)
import * as THREE from 'three';

const TAU = Math.PI * 2;
const s = (t, k = 1, p = 0) => Math.sin(TAU * (t * k + p));
const c = (t, k = 1, p = 0) => Math.cos(TAU * (t * k + p));
const ease = (x) => x * x * (3 - 2 * x);

export const ANIMS = {
  Idle: {
    duration: 3, loop: true,
    pose: (t) => ({
      Torso: [s(t) * 1.5, 0, 0],
      Head: [s(t, 1, 0.1) * 3, s(t, 0.5) * 6, 0],
      LeftArm: [s(t) * 3, 0, 4 + s(t) * 2],
      RightArm: [s(t, 1, 0.5) * 3, 0, -4 - s(t) * 2],
      pos: [0, s(t, 2) * 0.03, 0],
    }),
  },
  Walk: {
    duration: 1, loop: true,
    pose: (t) => ({
      LeftLeg: [s(t) * 35, 0, 0],
      RightLeg: [-s(t) * 35, 0, 0],
      LeftArm: [-s(t) * 35, 0, 3],
      RightArm: [s(t) * 35, 0, -3],
      Torso: [3, s(t) * 4, 0],
      Head: [-2, -s(t) * 3, 0],
      pos: [0, Math.abs(c(t)) * 0.12, 0],
    }),
  },
  Run: {
    duration: 0.6, loop: true,
    pose: (t) => ({
      LeftLeg: [s(t) * 60, 0, 0],
      RightLeg: [-s(t) * 60, 0, 0],
      LeftArm: [-s(t) * 70 - 10, 0, 6],
      RightArm: [s(t) * 70 - 10, 0, -6],
      Torso: [12, s(t) * 8, 0],
      Head: [-10, -s(t) * 5, 0],
      pos: [0, Math.abs(c(t)) * 0.35, 0],
    }),
  },
  Jump: {
    duration: 1.2, loop: true,
    pose: (t) => {
      // 0-.2 crouch, .2-.75 airborne arc, .75-1 land and recover
      const air = t > 0.2 && t < 0.75 ? Math.sin(Math.PI * (t - 0.2) / 0.55) : 0;
      const crouch = t < 0.2 ? Math.sin(Math.PI * t / 0.2) : t > 0.75 ? Math.sin(Math.PI * (t - 0.75) / 0.25) : 0;
      return {
        LeftLeg: [-20 * crouch - 25 * air, 0, 4 * air],
        RightLeg: [-20 * crouch + 15 * air, 0, -4 * air],
        LeftArm: [30 * crouch - 160 * air, 0, 20 * air],
        RightArm: [30 * crouch - 160 * air, 0, -20 * air],
        Torso: [15 * crouch - 5 * air, 0, 0],
        Head: [-10 * crouch + 8 * air, 0, 0],
        pos: [0, 2.2 * air - 0.35 * crouch, 0],
      };
    },
  },
  Wave: {
    duration: 1.6, loop: true,
    pose: (t) => ({
      RightArm: [-10, 0, -150 + s(t, 2) * 25],
      LeftArm: [0, 0, 4],
      Head: [0, -10, -6 + s(t, 2) * 3],
      Torso: [0, -6, s(t, 2) * 2],
      pos: [0, Math.abs(s(t, 2)) * 0.03, 0],
    }),
  },
  Dance: {
    duration: 1.6, loop: true,
    pose: (t) => {
      const b = s(t, 2);
      return {
        Torso: [0, s(t) * 25, b * 6],
        Head: [Math.abs(b) * 12, -s(t) * 15, -b * 8],
        LeftArm: [-90 + s(t, 2) * 40, 0, 30 + c(t) * 30],
        RightArm: [-90 - s(t, 2) * 40, 0, -30 + c(t) * 30],
        LeftLeg: [Math.max(0, s(t)) * -35, 0, 6],
        RightLeg: [Math.max(0, -s(t)) * -35, 0, -6],
        pos: [s(t) * 0.35, Math.abs(c(t, 2)) * 0.2, 0],
      };
    },
  },
  Cheer: {
    duration: 0.8, loop: true,
    pose: (t) => {
      const up = ease((s(t) + 1) / 2);
      return {
        LeftArm: [-20, 0, 120 + 50 * up],
        RightArm: [-20, 0, -120 - 50 * up],
        Head: [-15 * up, 0, 0],
        Torso: [-6 * up, 0, 0],
        LeftLeg: [0, 0, 8 * up],
        RightLeg: [0, 0, -8 * up],
        pos: [0, 0.7 * up, 0],
      };
    },
  },
};

const BONES = ['Root', 'Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg'];
const D = Math.PI / 180;

/** Sample a pose function into an AnimationClip. rest = { Root: Vector3 } rest position. */
export function makeClip(name, def, restRoot, fps = 30) {
  const n = Math.max(2, Math.round(def.duration * fps));
  const times = [], rot = Object.fromEntries(BONES.map((b) => [b, []])), pos = [];
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = def.pose(def.loop && i === n ? 0 : t); // make loops seamless
    times.push(t * def.duration);
    for (const b of BONES) {
      const [x, y, z] = p[b] || [0, 0, 0];
      q.setFromEuler(e.set(x * D, y * D, z * D, 'YXZ'));
      rot[b].push(q.x, q.y, q.z, q.w);
    }
    const [px, py, pz] = p.pos || [0, 0, 0];
    pos.push(restRoot.x + px, restRoot.y + py, restRoot.z + pz);
  }
  const tracks = BONES.map((b) => new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, rot[b]));
  tracks.push(new THREE.VectorKeyframeTrack('Root.position', times, pos));
  return new THREE.AnimationClip(name, def.duration, tracks);
}
