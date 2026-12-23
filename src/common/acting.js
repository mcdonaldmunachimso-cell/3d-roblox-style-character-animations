// Shared acting kit for the story shorts: easing, poses, wing flaps, angel flights.
import * as THREE from 'three';

export const D = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
export const easeIn = (x) => clamp01(x) ** 2.4;
export const back = (x) => { x = clamp01(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerpV = (a, b, t) => a.clone().lerp(b, t);
export const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
export const lerpAng = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
export const noise = (t, s = 1) => Math.sin(t * 13.1 * s) * 0.5 + Math.sin(t * 7.3 * s + 2) * 0.3 + Math.sin(t * 21.7 * s + 5) * 0.2;
export const shake = (t, amp) => V(noise(t), noise(t + 3.3), noise(t + 7.7)).multiplyScalar(amp);
export const bez = (a, c, b, k) => a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(c, 2 * k * (1 - k)).addScaledVector(b, k * k);

const eu = new THREE.Euler();
export function pose(a, p) {
  const b = a.b;
  for (const n of ['Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg']) {
    const [x, y, z] = p[n] || [0, 0, 0];
    b[n].quaternion.setFromEuler(eu.set(x * D, y * D, z * D, 'YXZ'));
  }
  b.Root.position.set(a.rest.x, a.rest.y + (p.drop || 0), a.rest.z);
}
export const mix = (p, q, k) => {
  if (k <= 0) return p;
  if (k >= 1) return q;
  const o = {};
  for (const key of new Set([...Object.keys(p), ...Object.keys(q)])) {
    const x = p[key] ?? (key === 'drop' ? 0 : [0, 0, 0]), y = q[key] ?? (key === 'drop' ? 0 : [0, 0, 0]);
    o[key] = typeof x === 'number' ? lerp(x, y, k) : x.map((v, i) => lerp(v, y[i], k));
  }
  return o;
};
const KNEEL = { LeftLeg: [-88, 0, 4], RightLeg: [80, 0, -4], drop: -1.45 };
export const P = {
  idle: (t, ph = 0) => ({ Torso: [Math.sin(t * 1.3 + ph) * 1.5, 0, 0], Head: [Math.sin(t * 1.1 + ph) * 3, Math.sin(t * 0.5 + ph) * 8, 0],
    LeftArm: [Math.sin(t * 1.3 + ph) * 3, 0, 3], RightArm: [Math.sin(t * 1.3 + ph + 3) * 3, 0, -3], drop: Math.sin(t * 2.6 + ph) * 0.02 }),
  chat: (t, ph = 0) => ({ Torso: [0, Math.sin(t * 1.2 + ph) * 6, 0], Head: [Math.sin(t * 5 + ph) * 5, Math.sin(t * 0.9 + ph) * 14, Math.sin(t * 1.7) * 4],
    LeftArm: [-22 - 14 * Math.max(0, Math.sin(t * 2.4 + ph)), 0, 6], RightArm: [-8 + Math.sin(t * 3 + ph) * 6, 0, -4], drop: Math.sin(t * 2.6 + ph) * 0.02 }),
  talk: (t, ph = 0) => ({ Torso: [0, Math.sin(t * 1.4 + ph) * 4, 0], Head: [Math.sin(t * 6 + ph) * 4, Math.sin(t * 1.1 + ph) * 6, 0],
    LeftArm: [-10 - 25 * Math.max(0, Math.sin(t * 2.8 + ph)), 0, 10], RightArm: [-30 - 20 * Math.max(0, Math.sin(t * 2.2 + ph + 1)), 0, -12] }),
  walk: (t, ph = 0, rate = 1.15) => { const s = Math.sin(t * 2 * Math.PI * rate + ph);
    return { LeftLeg: [s * 32, 0, 0], RightLeg: [-s * 32, 0, 0], LeftArm: [-s * 30, 0, 3], RightArm: [s * 30, 0, -3],
      Torso: [3, s * 4, 0], Head: [-2, -s * 3, 0], drop: Math.abs(Math.cos(t * 2 * Math.PI * rate + ph)) * 0.1 }; },
  sad: (t, ph = 0) => ({ Head: [18 + Math.sin(t * 0.7 + ph) * 2, -6, 3], Torso: [6, 0, 0], LeftArm: [2, 0, 2], RightArm: [2, 0, -2], drop: -0.03 }),
  cry: (t, ph = 0) => ({ Head: [22 + Math.sin(t * 7 + ph) * 3, 0, 0], Torso: [10 + Math.sin(t * 7 + ph) * 2, 0, 0],
    LeftArm: [-92, 0, -26], RightArm: [-92, 0, 26], drop: -0.05 }),             // hands up near the face
  sit: (t, ph = 0) => ({ LeftLeg: [-88, 0, 5], RightLeg: [-88, 0, -5], Torso: [10, 0, 0], Head: [20 + Math.sin(t * 0.6 + ph) * 2, 0, 4],
    LeftArm: [-40, 0, 6], RightArm: [-40, 0, -6], drop: -1.5 }),
  kneel: () => ({ ...KNEEL, Torso: [8, 0, 0], Head: [-6, 0, 0], LeftArm: [-6, 0, 4], RightArm: [-6, 0, -4] }),
  hold: (t) => ({ Torso: [6, 0, 0], Head: [24 + Math.sin(t * 1.3) * 2, 0, 0], LeftArm: [-72, 0, -16], RightArm: [-72, 0, 16] }),
  kneelHold: (t) => ({ ...KNEEL, Torso: [12, 0, 0], Head: [26 + Math.sin(t * 1.3) * 2, 0, 0], LeftArm: [-72, 0, -16], RightArm: [-72, 0, 16] }),
  shoulder: (t) => ({ Torso: [4, 0, 0], Head: [6, 0, 0], LeftArm: [0, 0, 3], RightArm: [-78, -6, 4] }),     // hand on a friend's shoulder
  wave: (t, ph = 0) => ({ Torso: [-3, 0, 0], Head: [-8, 0, 6], LeftArm: [0, 0, 4], RightArm: [-165, 0, -18 + Math.sin(t * 9 + ph) * 22],
    drop: Math.abs(Math.sin(t * 4.5 + ph)) * 0.04 }),
  shocked: (t, ph = 0) => ({ Torso: [-12, 0, 0], Head: [-16, 0, Math.sin(t * 20 + ph) * 3], LeftArm: [-150, 0, 22], RightArm: [-150, 0, -22],
    LeftLeg: [-12, 0, 6], RightLeg: [10, 0, -6] }),
  cheer: (t, ph = 0) => { const h = Math.abs(Math.sin(t * 6 + ph));
    return { Torso: [-6, 0, 0], Head: [-20, 0, Math.sin(t * 3 + ph) * 6], LeftArm: [-165 + h * 15, 0, 25], RightArm: [-165 + h * 15, 0, -25],
      LeftLeg: [-h * 10, 0, 5], RightLeg: [-h * 10, 0, -5], drop: h * 0.6 }; },
  happy: (t, ph = 0) => ({ Torso: [-3, 0, Math.sin(t * 2 + ph) * 3], Head: [-12, Math.sin(t + ph) * 10, 0], LeftArm: [-10, 0, 18], RightArm: [-10, 0, -18],
    drop: Math.abs(Math.sin(t * 3 + ph)) * 0.06 }),
  laugh: (t, ph = 0) => { const h = Math.abs(Math.sin(t * 9 + ph));
    return { Torso: [-6 + h * 8, 0, Math.sin(t * 4.5 + ph) * 3], Head: [-18 + h * 10, 0, Math.sin(t * 4.5 + ph) * 6],
      LeftArm: [-38, 0, 12], RightArm: [-38, 0, -12], drop: -h * 0.06 }; },
  lookUp: (t, ph = 0) => ({ Torso: [-6, 0, 0], Head: [-38, Math.sin(t * 0.8 + ph) * 8, 0], LeftArm: [-20, 0, 10], RightArm: [-20, 0, -10] }),
  loom: (t) => ({ Torso: [6 + Math.sin(t * 0.8) * 2, Math.sin(t * 0.5) * 5, 0], Head: [10, Math.sin(t * 0.4) * 12, 0],
    LeftArm: [-10 + Math.sin(t * 0.9) * 6, 0, 18], RightArm: [-10 + Math.sin(t * 0.9 + 1) * 6, 0, -18], LeftLeg: [0, 0, 5], RightLeg: [0, 0, -5] }),
};

export function wings(a, t, { rate = 3.2, amp = 22, demon = 0, demonAmp = 14, fold = 0 }) {
  const w = a.wings, s = Math.sin(t * rate * 2 * Math.PI) * (1 - fold);
  w.WingL.rotation.set(0, 0.35 + fold * 0.9, amp * D * s - fold * 0.5);
  w.WingR.rotation.set(0, -0.35 - fold * 0.9, -amp * D * s + fold * 0.5);
  const open = Math.max(0.001, demon);
  const ds = Math.sin(t * rate * 0.6 * 2 * Math.PI + 1);
  for (const [n, sg] of [['DemonL', 1], ['DemonR', -1]]) {
    w[n].visible = demon > 0.002;
    w[n].scale.setScalar(open);
    w[n].rotation.set(0.15, sg * (0.25 + (1 - Math.min(1, demon)) * 1.2), sg * (demonAmp * D * ds - (1 - Math.min(1, demon)) * 0.9));
  }
}

// an angel flying on an arc between two world points, written into its owner's local space
export function flyAngel(a, from, to, k, s0, s1, lift = 5) {
  const c = from.clone().lerp(to, 0.5).add(V(0, lift, 0));
  const w = bez(from, c, to, k);
  a.model.updateMatrixWorld(true);
  a.angel.position.copy(a.model.worldToLocal(w));
  a.angel.scale.setScalar(lerp(s0, s1, k));
}
export function placeAngelWorld(a, w, scale) {
  a.model.updateMatrixWorld(true);
  a.angel.position.copy(a.model.worldToLocal(w.clone()));
  a.angel.scale.setScalar(scale);
}
