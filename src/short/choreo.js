// Shots, captions and the performer's animation for the 4-second short.
// Everything is a pure function of time t, so any frame can be rendered on its own.
import * as THREE from 'three';

export const DURATION = 4.0;

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const D = Math.PI / 180;
const v = (a) => new THREE.Vector3(...a);
const lerpV = (a, b, t) => v(a).lerp(v(b), t);

// subtle handheld drift (deterministic)
const shake = (t, amp) => new THREE.Vector3(
  Math.sin(t * 2.1) * 0.6 + Math.sin(t * 5.3 + 1) * 0.4,
  Math.sin(t * 1.7 + 2) * 0.6 + Math.sin(t * 4.1) * 0.4,
  Math.sin(t * 2.9 + 4) * 0.5).multiplyScalar(amp);

export const SHOTS = [
  { // 1: drone glide over the street at night
    start: 0, end: 1.6, shadow: { center: [0, 0, 5], size: 110 },
    camera(cam, u) {
      const e = ease(u * 0.9 + 0.05);
      cam.fov = 52;
      cam.position.copy(lerpV([-15, 37, 66], [-9, 28, 40], e));
      cam.lookAt(lerpV([7, 0, 2], [10, 0, -14], e));
      cam.updateProjectionMatrix();
    },
  },
  { // 2: low hero angle on the backyard court, slow push-in
    start: 1.6, end: 4.0, shadow: { center: [36, 0, 0], size: 20 },
    camera(cam, u, s) {
      const e = easeOut(u);
      cam.fov = 44;
      cam.position.copy(lerpV([24.2, 1.25, 3.6], [26.2, 1.0, 2.8], e)).add(shake(s, 0.04));
      cam.lookAt(lerpV([37.2, 3.6, 0.55], [37.2, 3.75, 0.85], e).add(shake(s + 7, 0.02)));
      cam.updateProjectionMatrix();
    },
  },
];

export const CAPTIONS = [
  { start: 0.05, end: 0.8, text: 'every' },
  { start: 0.8, end: 1.6, text: 'night,' },
  { start: 1.6, end: 2.45, text: 'same' },
  { start: 2.45, end: 4.01, text: 'COURT.' },
];

// ---------------------------------------------------------------- performer
const T = 0.5;          // dribble period (s)
const CATCH = 3.0;      // ball caught at the top of a bounce
const HOLD = 3.32;      // settled in the hold pose
const L = 1.55, R = 0.58, REACH = L + R;
const q = new THREE.Quaternion(), eu = new THREE.Euler();

function rot(bone, x = 0, y = 0, z = 0) {
  bone.quaternion.setFromEuler(eu.set(x * D, y * D, z * D, 'YXZ'));
}

/** world-space (model-local) shoulder position given root drop and forward torso lean (deg) */
function shoulder(drop, lean) {
  const up = 3.55 - 2.0;
  return new THREE.Vector3(1.5, 2.0 + drop + up * Math.cos(lean * D), up * Math.sin(lean * D));
}
const armDir = (phi) => new THREE.Vector3(0, -Math.cos(phi * D), -Math.sin(phi * D));

/** ball centre while dribbling, plus the arm angle (deg, about X, in model space) */
function dribble(t, sh) {
  const p = t / T, f = p - Math.floor(p);
  const s = f < 0.5 ? f : f - 1;                    // -0.5..0.5, 0 = top of bounce (hand on ball)
  const W = 0.13;                                     // contact window
  const phiTop = -57, phiRel = -45;
  if (Math.abs(s) <= W) {
    const phi = lerp(phiTop, phiRel, (s / W) ** 2);
    return { ball: sh.clone().addScaledVector(armDir(phi), REACH), phi, spin: p };
  }
  const rel = sh.clone().addScaledVector(armDir(phiRel), REACH);
  const qn = (f - W) / (1 - 2 * W);                  // 0..1 through the free flight
  const y = R + (rel.y - R) * Math.abs(1 - 2 * qn) ** 0.85;
  // hand waits low, then rises to meet the ball
  const phi = lerp(phiRel, -38, Math.sin(qn * Math.PI) ** 0.7);
  return { ball: new THREE.Vector3(rel.x, y, rel.z), phi, spin: p };
}

export function posePerformer(a, t) {
  if (!a.Root) return;
  const k = ease((t - CATCH) / (HOLD - CATCH));      // 0 dribbling -> 1 holding
  const beat = Math.cos(2 * Math.PI * t / T);
  const drop = lerp(-0.16 - 0.05 * beat, 0.02 * Math.sin(t * 3), k);
  const lean = lerp(9 + 1.5 * beat, 1, k);
  const sh = shoulder(drop, lean).add(new THREE.Vector3(0.06, 0, 0));

  a.Root.position.set(a.rest.root.x, a.rest.root.y + drop, a.rest.root.z);
  rot(a.Torso, lean, lerp(-4, 4, k), lerp(-2, 0, k));
  const settle = easeOut((t - HOLD) / 0.5);
  rot(a.Head, lerp(-5 + 3 * beat, -9 + 2 * Math.sin(t * 4), k), lerp(-6, 6 * settle, k), lerp(3, 9 * settle, k));
  rot(a.LeftLeg, lerp(-5, -2, k), 0, lerp(7, 4, k));
  rot(a.RightLeg, lerp(6, 3, k), 0, lerp(-7, -4, k));
  rot(a.RightArm, lerp(-18 + 6 * Math.sin(2 * Math.PI * t / T + 1), -6, k), 0, lerp(-14, -7, k));

  // ball + dribbling arm
  const d = dribble(Math.min(t, CATCH), sh);
  const holdPhi = -16;
  const holdBall = sh.clone().addScaledVector(armDir(holdPhi), 1.12).add(new THREE.Vector3(0.6, 0.05, 0.42));
  const phi = lerp(d.phi, holdPhi + 2 * Math.sin(t * 3), k);
  rot(a.LeftArm, phi - lean, 0, lerp(4, 7, k));
  const ball = d.ball.clone().lerp(holdBall, k);
  a.Ball.position.copy(ball);
  a.Ball.rotation.set(-d.spin * Math.PI * 1.1, 0.3, 0);
}
