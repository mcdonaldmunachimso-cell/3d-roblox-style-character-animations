// "The tiny angel — Part 2": the script. Everything is a pure function of time t.
//
// Morning: nobody will look at him, his angel is tiny again.
// Noon:    a stranger with no angel arrives; his giant shadow eats the town's angels.
// Sunset:  every angel is gone... except one.
// Night:   the shadow comes for him. Four wings. The angels come home,
//          and the stranger gets his own angel back.
import * as THREE from 'three';

export const DURATION = 62.0;
const FLASH = 44.0;
const BEAM0 = 46.2, BEAM1 = 48.0, DISS0 = 47.0, DISS1 = 49.0;
window.FLASHES = [FLASH];

const D = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const easeIn = (x) => clamp01(x) ** 2.4;
const back = (x) => { x = clamp01(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, t) => a.clone().lerp(b, t);
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const lerpAng = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
const noise = (t, s = 1) => Math.sin(t * 13.1 * s) * 0.5 + Math.sin(t * 7.3 * s + 2) * 0.3 + Math.sin(t * 21.7 * s + 5) * 0.2;
const shake = (t, amp) => V(noise(t), noise(t + 3.3), noise(t + 7.7)).multiplyScalar(amp);
const bez = (a, c, b, k) => a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(c, 2 * k * (1 - k)).addScaledVector(b, k * k);

// ---------------------------------------------------------------- cast
const HERO_SPOT = V(3.5, 0, -4);           // where he stands from noon on
const STRANGER_END = V(-2, 0, -20);
export const CAST = {
  hero: {},
  //            where they stand        sit at sunset   theft    return
  npc_red: { pos: V(-6.4, 0, 1.5), phase: 0.0, sit: true, T: 22.5, R: 49.5 },
  npc_green: { pos: V(-7.2, 0, -1.8), phase: 1.3, sit: false, T: 23.1, R: 49.75 },
  npc_pink: { pos: V(-6.0, 0, -4.8), phase: 2.1, sit: true, T: 25.5, R: 50.0 },
  npc_yellow: { pos: V(-7.6, 0, -7.6), phase: 3.4, sit: false, T: 26.4, R: 50.25 },
  npc_orange: { pos: V(-5.6, 0, -11), phase: 4.2, sit: true, T: 23.7, R: 50.5 },
  npc_white: { pos: V(5.8, 0, -13), phase: 0.7, sit: false, T: 24.3, R: 50.75 },
  npc_stranger: {},
};
const NEIGHBOURS = ['npc_red', 'npc_green', 'npc_pink', 'npc_yellow', 'npc_orange', 'npc_white'];
const GROUP_C = V(-6.6, 0, -4.5);
const ANGEL_HOME = V(-1.8, 4.6, -0.5);
const FLIGHT = 1.5, RETURN = 1.6;

// morning: he opens his front door (big blue house, door at x = 13.4) and walks out to the sidewalk
const DOOR_OPEN = 4.35, WALK0 = 4.95, WALK1 = 8.0;
function heroPos(t) {
  if (t >= 14) return HERO_SPOT.clone();
  const k = clamp01((t - WALK0) / (WALK1 - WALK0));
  const x = lerp(15.2, 6.6, k);
  return V(x, 0.5 * ease((x - 8.75) / 0.5), lerp(-0.45, 0, ease((k - 0.6) / 0.4)));
}
function doorAngle(t) {
  const open = 2.0 * back((t - DOOR_OPEN) / 0.55);
  return open * (1 - ease((t - 7.0) / 0.7));
}
function strangerPos(t) {
  const k = clamp01((t - 14) / 8);
  return V(-2, 0, lerp(-48, -20, k));
}
// the shadow: follows the stranger, rises from the ground, lunges at night, recoils, dissolves
function shadowState(t) {
  const st = strangerPos(t);
  let pos = V(st.x + 2, 0, st.z - 5);
  const lunge = easeIn((t - 40.8) / 3.0);
  if (t > 40.8) pos = lerpV(V(0, 0, -25), V(1.6, 0, -12.5), lunge);
  if (t > FLASH) pos = lerpV(V(1.6, 0, -12.5), V(1.4, 0, -15), easeOut((t - FLASH) / 0.8));
  const rise = easeOut((t - 17.8) / 2.0);
  const diss = ease((t - DISS0) / (DISS1 - DISS0));
  const vis = t < 17.8 ? 0 : (0.15 + 0.85 * rise) * (1 - diss);
  pos.y = lerp(-15, 0, rise) + diss * 3;
  const scale = 2.6 * (1 + 0.18 * Math.sin(Math.PI * diss));
  return { pos, vis, scale, diss };
}
const chestOf = (s) => s.pos.clone().add(V(0, 3.4 * s.scale, 0));
const DISS_POINT = chestOf(shadowState(DISS0 + 0.2));

// ---------------------------------------------------------------- shots
const C = (x, y, z) => V(x, y, z);
const angelW = (a) => a.angel.getWorldPosition(new THREE.Vector3());
export const SHOTS = [
  // MORNING
  { start: 0, end: 4.0, tod: 'morning', shadow: { center: [6, 0, -2], size: 60 }, // sunrise over the town
    camera(c, u) { const e = ease(u); c.fov = 50;
      c.position.copy(lerpV(C(-26, 24, -30), C(-5, 10, -7), e)); c.lookAt(lerpV(C(16, 4, 6), C(12, 3, 0), e)); } },
  { start: 4.0, end: 8.0, tod: 'morning', shadow: { center: [9, 0, 0], size: 16 }, // he steps outside
    camera(c, u, s, a) { const p = a.hero.model.position; c.fov = 50;
      c.position.copy(lerpV(C(-4.5, 6.2, 13.5), C(0.6, 4.2, 7.6), ease(u))).add(shake(s * 0.4, 0.03));
      c.lookAt(lerpV(C(14, 7.6, 0), C(p.x, 3.6, p.z), ease((s - 1.0) / 2.0))); } },
  { start: 8.0, end: 10.6, tod: 'morning', shadow: { center: [-2, 0, -3], size: 22 }, // they turn away
    camera(c, u, s) { c.fov = 56;
      c.position.copy(lerpV(C(9.6, 4.6, 2.8), C(9.1, 4.4, 2.2), easeOut(u))).add(shake(s * 0.4, 0.03));
      c.lookAt(lerpV(C(-6.8, 3.0, -2.6), C(-6.8, 3.0, -3.2), u)); } },
  { start: 10.6, end: 14.0, tod: 'morning', shadow: { center: [6, 0, 0], size: 10 }, // the tiny angel
    camera(c, u, s, a) { const g = angelW(a.hero), e = easeOut(u); c.fov = 40;
      c.position.set(g.x - lerp(3.6, 2.7, e), g.y + 0.5, g.z - lerp(1.8, 1.2, e)).add(shake(s * 0.4, 0.02 + (s > 2.6 ? 0.04 : 0)));
      c.lookAt(g.x + 0.4, g.y - 0.15, g.z + 0.3); } },
  // NOON
  { start: 14.0, end: 18.0, tod: 'noon', shadow: { center: [-1, 0, -30], size: 24 }, // a stranger walks in
    camera(c, u, s, a) { const p = a.npc_stranger.model.position; c.fov = 44;
      c.position.copy(lerpV(C(1.2, 1.5, -18), C(0.6, 1.7, -19.5), u)).add(shake(s * 0.4, 0.02));
      c.lookAt(p.x, 3.4, p.z); } },
  { start: 18.0, end: 22.0, tod: 'noon', shadow: { center: [0, 0, -28], size: 26 }, // only a shadow
    camera(c, u, s, a) { const p = a.npc_stranger.model.position, k = ease((s - 0.3) / 2.4); c.fov = 54;
      c.position.copy(lerpV(C(6.5, 2.0, -15.5), C(5.6, 1.6, -14.4), u)).add(shake(s, 0.02 + 0.05 * k * (1 - u)));
      c.lookAt(lerpV(V(p.x, 3.4, p.z), V(0.5, 8.5, -27), k)); } },
  { start: 22.0, end: 25.2, tod: 'noon', shadow: { center: [-2, 0, -12], size: 28 }, // one by one
    camera(c, u, s) { c.fov = 58;
      c.position.copy(lerpV(C(3.0, 13.5, 14), C(2.4, 12.5, 12), u)).add(shake(s * 0.5, 0.03));
      c.lookAt(lerpV(C(-3.2, 4.0, -11), C(-3.0, 4.6, -12), u)); } },
  { start: 25.2, end: 28.0, tod: 'noon', shadow: { center: [-5, 0, -6], size: 14 }, // her angel is taken
    camera(c, u, s, a) { const k = ease((s - 0.4) / 1.6); c.fov = 48;
      c.position.copy(lerpV(C(-2.4, 4.7, -9.8), C(-2.9, 4.6, -9.2), u)).add(shake(s * 0.6, 0.03));
      c.lookAt(lerpV(C(-6.0, 4.4, -5.0), C(-5.4, 5.6, -6.0), k)); } },
  // SUNSET
  { start: 28.0, end: 34.0, tod: 'sunset', shadow: { center: [-4, 0, -6], size: 24 }, // every angel was gone
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(3.8, 3.2, 9.5), C(3.0, 2.9, 7.0), ease(u))).add(shake(s * 0.3, 0.02));
      c.lookAt(lerpV(C(-4.2, 2.4, -8), C(-4.6, 2.2, -9), u)); } },
  { start: 34.0, end: 37.0, tod: 'sunset', shadow: { center: [0, 0, -20], size: 24 }, // it turns
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(3.2, 1.5, -12.5), C(3.0, 1.3, -13.4), easeOut(u))).add(shake(s, 0.015));
      c.lookAt(lerpV(C(0.4, 10.5, -25), C(0.2, 11.6, -25), ease(u))); } },
  { start: 37.0, end: 40.0, tod: 'sunset', shadow: { center: [3, 0, -8], size: 16 }, // except one
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(5.9, 5.0, -0.4), C(5.6, 5.0, -1.0), u)).add(shake(s, 0.02));
      c.lookAt(lerpV(C(3.1, 6.4, -10.2), C(3.0, 6.6, -11.0), u)); } },
  // NIGHT
  { start: 40.0, end: 44.0, tod: 'night', shadow: { center: [2, 0, -10], size: 20 }, // it came for him
    camera(c, u, s, a) { const g = a.shadow.model.position; const t = 40 + s; c.fov = 50;
      c.fov = 54;
      c.position.copy(lerpV(C(1.4, 2.8, 3.2), C(1.2, 2.4, 1.8), ease(u))).add(shake(t, 0.02 + 0.12 * easeIn((t - 41.5) / 2.5)));
      c.lookAt(lerpV(C(0.4, 7.5, -22), C(g.x - 0.6, 7.5, g.z), 0.7)); } },
  { start: 44.0, end: 47.6, tod: 'night', shadow: { center: [3, 0, -8], size: 18 }, // four wings
    camera(c, u, s) { const t = 44 + s; const kick = Math.max(0, 1 - Math.abs(t - FLASH) * 1.4); c.fov = 52;
      c.position.copy(lerpV(C(-3.8, 1.5, -12.2), C(-3.2, 1.3, -11.4), easeOut(u))).add(shake(t, 0.03 + 0.3 * kick + (t > BEAM0 ? 0.06 : 0)));
      c.lookAt(V(3.2, lerp(5.2, 6.8, ease(s / 1.2)), -5.2).add(shake(t + 9, 0.12 * kick))); } },
  { start: 47.6, end: 49.4, tod: 'night', shadow: { center: [2, 0, -10], size: 20 }, // the shadow breaks apart
    camera(c, u, s) { const t = 47.6 + s; c.fov = 58;
      c.position.copy(lerpV(C(3.6, 2.2, -25.5), C(3.3, 2.5, -24.3), u)).add(shake(t, 0.05 * (1 - u)));
      c.lookAt(C(2.8, 6.4, -8.0)); } },
  { start: 49.4, end: 52.4, tod: 'night', shadow: { center: [-2, 0, -10], size: 28 }, // the angels come home
    camera(c, u, s) { c.fov = 58;
      c.position.copy(lerpV(C(2.4, 12.5, 12), C(3.2, 13.5, 14.5), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(C(-3.0, 5.4, -12), C(-3.4, 4.0, -10), ease(u))); } },
  { start: 52.4, end: 58.6, tod: 'night', shadow: { center: [-2, 0, -19], size: 12 }, // the stranger's angel
    camera(c, u, s) { const t = 52.4 + s; const up = ease((t - 53.2) / 0.8) * (1 - ease((t - 54.6) / 0.9)); c.fov = 50;
      c.position.copy(lerpV(C(1.4, 3.2, -12.6), C(0.6, 3.1, -14.4), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(V(-2, lerp(3.0, 5.2, up), -20)); } },
  { start: 58.6, end: 62.01, tod: 'night', shadow: { center: [2, 0, -6], size: 20 }, // part three?
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(7.0, 5.0, 3.6), C(9.4, 7.0, 9.0), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(C(3.4, 5.0, -4.5), C(2.0, 4.4, -6.5), ease(u))); } },
];

// ---------------------------------------------------------------- acting
const eu = new THREE.Euler();
function pose(a, p) {
  const b = a.b;
  for (const n of ['Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg']) {
    const [x, y, z] = p[n] || [0, 0, 0];
    b[n].quaternion.setFromEuler(eu.set(x * D, y * D, z * D, 'YXZ'));
  }
  b.Root.position.set(a.rest.x, a.rest.y + (p.drop || 0), a.rest.z);
}
const mix = (p, q, k) => {
  if (k <= 0) return p;
  if (k >= 1) return q;
  const o = {};
  for (const key of new Set([...Object.keys(p), ...Object.keys(q)])) {
    const x = p[key] ?? (key === 'drop' ? 0 : [0, 0, 0]), y = q[key] ?? (key === 'drop' ? 0 : [0, 0, 0]);
    o[key] = typeof x === 'number' ? lerp(x, y, k) : x.map((v, i) => lerp(v, y[i], k));
  }
  return o;
};
const P = {
  idle: (t, ph = 0) => ({ Torso: [Math.sin(t * 1.3 + ph) * 1.5, 0, 0], Head: [Math.sin(t * 1.1 + ph) * 3, Math.sin(t * 0.5 + ph) * 8, 0],
    LeftArm: [Math.sin(t * 1.3 + ph) * 3, 0, 3], RightArm: [Math.sin(t * 1.3 + ph + 3) * 3, 0, -3], drop: Math.sin(t * 2.6 + ph) * 0.02 }),
  chat: (t, ph = 0) => ({ Torso: [0, Math.sin(t * 1.2 + ph) * 6, 0], Head: [Math.sin(t * 5 + ph) * 5, Math.sin(t * 0.9 + ph) * 14, Math.sin(t * 1.7) * 4],
    LeftArm: [-22 - 14 * Math.max(0, Math.sin(t * 2.4 + ph)), 0, 6], RightArm: [-8 + Math.sin(t * 3 + ph) * 6, 0, -4], drop: Math.sin(t * 2.6 + ph) * 0.02 }),
  walk: (t, ph = 0, rate = 1.15) => { const s = Math.sin(t * 2 * Math.PI * rate + ph);
    return { LeftLeg: [s * 32, 0, 0], RightLeg: [-s * 32, 0, 0], LeftArm: [-s * 30, 0, 3], RightArm: [s * 30, 0, -3],
      Torso: [3, s * 4, 0], Head: [-2, -s * 3, 0], drop: Math.abs(Math.cos(t * 2 * Math.PI * rate + ph)) * 0.1 }; },
  sad: (t, ph = 0) => ({ Head: [18 + Math.sin(t * 0.7 + ph) * 2, -6, 3], Torso: [6, 0, 0], LeftArm: [2, 0, 2], RightArm: [2, 0, -2], drop: -0.03 }),
  sit: (t, ph = 0) => ({ LeftLeg: [-88, 0, 5], RightLeg: [-88, 0, -5], Torso: [10, 0, 0], Head: [20 + Math.sin(t * 0.6 + ph) * 2, 0, 4],
    LeftArm: [-40, 0, 6], RightArm: [-40, 0, -6], drop: -1.5 }),
  kneel: (t) => ({ LeftLeg: [-88, 0, 4], RightLeg: [80, 0, -4], Torso: [8, 0, 0], Head: [-6, 0, 0], LeftArm: [-6, 0, 4], RightArm: [-6, 0, -4], drop: -1.45 }),
  shocked: (t, ph = 0) => ({ Torso: [-12, 0, 0], Head: [-16, 0, Math.sin(t * 20 + ph) * 3], LeftArm: [-150, 0, 22], RightArm: [-150, 0, -22],
    LeftLeg: [-12, 0, 6], RightLeg: [10, 0, -6] }),
  scared: (t, ph = 0) => ({ Torso: [8, 0, 0], Head: [-6 + noise(t + ph, 2) * 3, 0, 0], LeftArm: [-70, 0, -30], RightArm: [-70, 0, 30],
    LeftLeg: [0, 0, 4], RightLeg: [0, 0, -4], drop: -0.15 + noise(t * 2 + ph) * 0.02 }),
  reach: (t, ph = 0) => ({ Torso: [-8, 0, 0], Head: [-35, 0, 0], LeftArm: [-170, 0, 10 + Math.sin(t * 9 + ph) * 6], RightArm: [-40, 0, -12],
    drop: Math.max(0, Math.sin(t * 9 + ph)) * 0.15 }),
  cheer: (t, ph = 0) => { const h = Math.abs(Math.sin(t * 6 + ph));
    return { Torso: [-6, 0, 0], Head: [-20, 0, Math.sin(t * 3 + ph) * 6], LeftArm: [-165 + h * 15, 0, 25], RightArm: [-165 + h * 15, 0, -25],
      LeftLeg: [-h * 10, 0, 5], RightLeg: [-h * 10, 0, -5], drop: h * 0.6 }; },
  happy: (t, ph = 0) => ({ Torso: [-3, 0, Math.sin(t * 2 + ph) * 3], Head: [-12, Math.sin(t + ph) * 10, 0], LeftArm: [-10, 0, 18], RightArm: [-10, 0, -18],
    drop: Math.abs(Math.sin(t * 3 + ph)) * 0.06 }),
  power: (t) => ({ Torso: [-5, 0, 0], Head: [-10, 0, 0], LeftArm: [-8, 0, 24 + noise(t, 2) * 2], RightArm: [-8, 0, -24 - noise(t + 1, 2) * 2],
    LeftLeg: [0, 0, 7], RightLeg: [0, 0, -7], drop: -0.08 }),
  point: (t) => ({ Torso: [-5, -10, 0], Head: [-8, 0, 0], LeftArm: [-8, 0, 24], RightArm: [-92 + noise(t, 3) * 2, -4, -2],
    LeftLeg: [0, 0, 7], RightLeg: [0, 0, -7], drop: -0.08 }),
  boss: (t) => ({ Torso: [-3, -6, 0], Head: [-8, -14, 8], LeftArm: [-4, 0, 10], RightArm: [-4, 0, -10], LeftLeg: [0, 0, 5], RightLeg: [0, 0, -5],
    drop: Math.sin(t * 2) * 0.02 }),
  // the shadow
  loom: (t) => ({ Torso: [6 + Math.sin(t * 0.8) * 2, Math.sin(t * 0.5) * 5, 0], Head: [10, Math.sin(t * 0.4) * 12, 0],
    LeftArm: [-10 + Math.sin(t * 0.9) * 6, 0, 18], RightArm: [-10 + Math.sin(t * 0.9 + 1) * 6, 0, -18], LeftLeg: [0, 0, 5], RightLeg: [0, 0, -5] }),
  absorb: (t) => ({ Torso: [-10, 0, 0], Head: [-14, 0, 0], LeftArm: [-125 + Math.sin(t * 4) * 6, 0, 38], RightArm: [-125 + Math.sin(t * 4 + 1) * 6, 0, -38],
    LeftLeg: [0, 0, 6], RightLeg: [0, 0, -6] }),
  lunge: (t) => { const s = Math.sin(t * 2 * Math.PI * 1.4);
    return { Torso: [22, 0, 0], Head: [-14, 0, 0], LeftArm: [-100 + noise(t, 2) * 8, 0, 12], RightArm: [-100 + noise(t + 2, 2) * 8, 0, -12],
      LeftLeg: [s * 34, 0, 0], RightLeg: [-s * 34, 0, 0], drop: Math.abs(Math.cos(t * 2 * Math.PI * 1.4)) * 0.15 }; },
  recoil: (t) => ({ Torso: [-16, 0, noise(t, 3) * 4], Head: [-20, 0, noise(t + 1, 3) * 8], LeftArm: [-150 + noise(t, 4) * 10, 0, 30], RightArm: [-150 + noise(t + 3, 4) * 10, 0, -30],
    LeftLeg: [-10, 0, 8], RightLeg: [10, 0, -8] }),
};

function wings(a, t, { rate = 3.2, amp = 22, demon = 0, demonAmp = 14 }) {
  const w = a.wings, s = Math.sin(t * rate * 2 * Math.PI);
  w.WingL.rotation.set(0, 0.35, amp * D * s);
  w.WingR.rotation.set(0, -0.35, -amp * D * s);
  const open = Math.max(0.001, demon);
  const ds = Math.sin(t * rate * 0.6 * 2 * Math.PI + 1);
  for (const [n, sg] of [['DemonL', 1], ['DemonR', -1]]) {
    w[n].visible = demon > 0.002;
    w[n].scale.setScalar(open);
    w[n].rotation.set(0.15, sg * (0.25 + (1 - Math.min(1, demon)) * 1.2), sg * (demonAmp * D * ds - (1 - Math.min(1, demon)) * 0.9));
  }
}

// angel flying along an arc between two world points, written into its owner's local space
function flyAngel(a, from, to, k, s0, s1, lift = 5) {
  const c = from.clone().lerp(to, 0.5).add(V(0, lift, 0));
  const w = bez(from, c, to, k);
  a.model.updateMatrixWorld(true);
  a.angel.position.copy(a.model.worldToLocal(w));
  a.angel.scale.setScalar(lerp(s0, s1, k));
}

// ---------------------------------------------------------------- the performance
const GOLD = new THREE.Color(0xffcd5a), RED = new THREE.Color(0xff1a33), BLOOD = new THREE.Color(0x9a4a6a);
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const UP = V(0, 1, 0);

export function direct(t, { actors, fx, grade, bloom, hemi, tod }) {
  const sh = shadowState(t);
  const shChest = chestOf(sh);
  const hp = heroPos(t);
  const sp = strangerPos(t);
  if (fx.door) fx.door.rotation.y = doorAngle(t);

  // ---------------- neighbours
  for (const id of NEIGHBOURS) {
    const a = actors[id]; if (!a) continue;
    const c = CAST[id], ph = c.phase;
    a.model.position.copy(c.pos);
    let yaw = yawTo(c.pos, GROUP_C) + (ph - 2) * 0.4, p = P.chat(t, ph);
    if (id === 'npc_white') { yaw = yawTo(c.pos, V(8, 0, -16)); }
    if (t < 14) {
      const look = ease((t - 7.5 - ph * 0.08) / 0.5), away = ease((t - 8.7 - ph * 0.1) / 0.7);
      yaw = lerpAng(yaw, yawTo(c.pos, hp), look);
      yaw = lerpAng(yaw, yawTo(c.pos, hp) + Math.PI + (ph - 2) * 0.25, away);
      p = mix(p, P.idle(t, ph), look);
    } else if (t < 28) {
      yaw = yawTo(c.pos, hp) + Math.PI + (ph - 2) * 0.25;
      p = P.idle(t, ph);
      const see = ease((t - 16.2 - ph * 0.15) / 0.8);
      yaw = lerpAng(yaw, yawTo(c.pos, sp), see);
      const fear = ease((t - 19.4 - ph * 0.1) / 0.5);
      yaw = lerpAng(yaw, yawTo(c.pos, sh.pos), fear);
      p = mix(p, P.scared(t, ph), fear);
      p = mix(p, P.reach(t, ph), ease((t - c.T + 0.1) / 0.3) * (1 - ease((t - c.T - FLIGHT - 0.2) / 0.6)));
      p = mix(p, P.shocked(t, ph), ease((t - c.T - FLIGHT - 0.2) / 0.6) * (1 - ease((t - c.T - FLIGHT - 1.2) / 0.8)));
      p = mix(p, P.sad(t, ph), ease((t - c.T - FLIGHT - 1.2) / 0.8));
    } else {
      yaw = yawTo(c.pos, V(c.pos.x > 0 ? -2 : 4, 0, c.pos.z + 2)) + (ph - 2) * 0.2;
      p = c.sit ? P.sit(t, ph) : P.sad(t, ph);
      if (t > 41.5) { const k = ease((t - 41.5 - ph * 0.1) / 0.5); yaw = lerpAng(yaw, yawTo(c.pos, sh.pos), k); }
      if (t > FLASH - 0.1) {
        const k = ease((t - FLASH + 0.1) / 0.3);
        yaw = lerpAng(yaw, yawTo(c.pos, hp), k);
        p = mix(p, P.shocked(t, ph), k);
      }
      const home2 = c.R + RETURN;
      if (t > home2 - 0.3) {
        p = mix(p, P.cheer(t, ph), ease((t - home2 + 0.3) / 0.3));
        if (t > 53.5) p = mix(p, P.happy(t, ph), ease((t - 53.5 - ph * 0.1) / 0.8));
        yaw = lerpAng(yaw, yawTo(c.pos, t > 53.5 ? hp : V(c.pos.x, 0, c.pos.z + 6)), 0.6);
      }
    }
    a.model.rotation.y = yaw;
    pose(a, p);
    a.model.updateMatrixWorld(true);

    // their angel: home, stolen, gone, returned
    const ag = a.angel;
    const home = ANGEL_HOME.clone().add(V(0, Math.sin(t * 2 + ph) * 0.15 + (c.sit && t > 28 && t < c.R + RETURN ? -1.6 : 0), 0));
    ag.visible = true;
    ag.rotation.y = Math.sin(t * 0.8 + ph) * 0.2;
    if (t < c.T) {
      ag.position.copy(home); ag.scale.setScalar(1);
      const panic = ease((t - 19.6) / 0.6);
      wings(a, t + ph, { rate: lerp(1.6, 5, panic), amp: lerp(20, 32, panic) });
    } else if (t < c.T + FLIGHT) {
      const k = easeIn((t - c.T) / FLIGHT);
      flyAngel(a, a.model.localToWorld(home.clone()), shChest, k, 1, 0.2, 4);
      ag.rotation.y += k * 8;
      wings(a, t + ph, { rate: 7, amp: 36 });
    } else if (t < c.R) {
      ag.visible = false;
    } else if (t < c.R + RETURN) {
      const k = ease((t - c.R) / RETURN);
      flyAngel(a, DISS_POINT, a.model.localToWorld(home.clone()), k, 0.3, 1, 6);
      ag.rotation.y = (1 - k) * 6;
      wings(a, t + ph, { rate: 4, amp: 30 });
    } else {
      ag.position.copy(home); ag.scale.setScalar(1);
      wings(a, t + ph, { rate: 2, amp: 24 });
    }
  }

  // ---------------- the stranger
  const st = actors.npc_stranger;
  if (st) {
    st.model.position.copy(sp);
    let yaw = 0, p = P.walk(t, 0, 0.95);
    if (t >= 22) {
      p = mix(P.walk(t, 0, 0.95), P.sad(t, 1), ease((t - 22) / 0.4));
      yaw = 0;
      if (t > 40.8) { yaw = lerpAng(0, yawTo(sp, hp), ease((t - 41) / 1)); }
      if (t > FLASH - 0.1) p = mix(p, P.recoil(t), ease((t - FLASH + 0.1) / 0.3));
      if (t > 49) p = mix(p, P.idle(t, 2), ease((t - 49) / 0.8));
      if (t > 52.6) p = mix(p, P.kneel(t), ease((t - 52.6) / 0.7));
      if (t > 56.4) p = mix(p, P.happy(t, 1), ease((t - 56.4) / 0.9));
      if (t > 52.6) yaw = lerpAng(yawTo(sp, hp), 0.15, ease((t - 52.4) / 0.6));
    }
    st.model.rotation.y = yaw;
    pose(st, p);
    // his own angel was the first one taken: it comes back last
    const ag = st.angel;
    ag.visible = t > 53.4;
    if (ag.visible) {
      st.model.updateMatrixWorld(true);
      const perch = t < 56.4 ? V(-1.45, 3.1, 0.2) : lerpV(V(-1.45, 3.1, 0.2), V(-1.6, 4.4, -0.3), ease((t - 56.4) / 0.9));
      perch.y += Math.sin(t * 2.4) * 0.08;
      const k = ease((t - 53.4) / 1.8);
      if (k < 1) flyAngel(st, sp.clone().add(V(2.4, 9, 4)), st.model.localToWorld(perch.clone()), k, 0.2, 0.5, 1);
      else { ag.position.copy(perch); ag.scale.setScalar(lerp(0.5, 0.7, ease((t - 56.4) / 0.9))); }
      ag.rotation.y = 0.4;
      wings(st, t, { rate: 3.5, amp: 28 });
    }
  }

  // ---------------- the shadow
  const s = actors.shadow;
  if (s) {
    s.model.visible = sh.vis > 0.003;
    s.model.position.copy(sh.pos);
    s.model.scale.setScalar(sh.scale);
    let yaw = 0, p = P.loom(t);
    if (t < 22) yaw = 0;
    else if (t < 28) { p = mix(P.loom(t), P.absorb(t), ease((t - 22.1) / 0.5) * (1 - ease((t - 27.6) / 0.6))); yaw = yawTo(sh.pos, GROUP_C) * 0.6; }
    else if (t < 40.8) {
      yaw = lerpAng(yawTo(sh.pos, GROUP_C) * 0.6, yawTo(sh.pos, hp), ease((t - 35.0) / 1.4));
      const head = ease((t - 34.4) / 0.8) * (1 - ease((t - 35.0) / 1.4));
      p = { ...p, Head: [6, (yawTo(sh.pos, hp) - yawTo(sh.pos, GROUP_C) * 0.6) / D * head + p.Head[1] * (1 - head), 0] };
      if (t > 36.4) p = mix(p, { ...P.loom(t), Torso: [16, 0, 0], Head: [-4, 0, 0] }, ease((t - 36.4) / 1.2));
    } else {
      yaw = yawTo(sh.pos, hp);
      p = mix(P.loom(t), P.lunge(t), ease((t - 40.8) / 0.4));
      if (t > FLASH) p = mix(p, P.recoil(t), ease((t - FLASH) / 0.25));
    }
    s.model.rotation.y = yaw;
    pose(s, p);
    for (const m of s.mats) m.opacity = 0.92 * sh.vis;
    const eyes = sh.vis * (t > 40.8 && t < FLASH ? 1.6 : 1) * (t > 34.6 && t < 35.4 ? 1 + 2 * Math.sin(Math.PI * (t - 34.6) / 0.8) : 1);
    s.eyeMat.color.setRGB(8 * eyes, 0.4 * eyes, 0.3 * eyes);
  }
  // smoke curling off the shadow
  {
    const pts = fx.smoke, pos = pts.geometry.attributes.position, sd = pts.userData.seeds, sc = sh.scale / 2.6;
    pts.visible = sh.vis > 0.003 || (t > DISS0 && t < DISS1 + 1);
    pts.material.opacity = 0.7 * Math.max(sh.vis, t > DISS0 ? 1 - ease((t - DISS0) / 2.8) : 0);
    for (let i = 0; i < pos.count; i++) {
      const s0 = sd[i * 4], s1 = sd[i * 4 + 1], s2 = sd[i * 4 + 2], s3 = sd[i * 4 + 3];
      const ang = s0 * Math.PI * 2 + t * (0.25 + s2 * 0.3);
      const r = (1.2 + s1 * 3.4) * sc * (1 + 3 * sh.diss);
      const y = ((t * (0.5 + s3 * 0.8) + s3 * 20) % 15) * sc + sh.diss * 6 * s2 + Math.min(0, sh.pos.y);
      pos.setXYZ(i, sh.pos.x + Math.cos(ang) * r, Math.max(0.1, y), sh.pos.z + Math.sin(ang) * r);
    }
    pos.needsUpdate = true;
  }

  // ---------------- the hero
  const h = actors.hero;
  if (h) {
    h.model.position.copy(hp);
    let yaw, p;
    if (t < 14) {
      yaw = -Math.PI / 2;
      const walking = t > WALK0 && t < WALK1 - 0.05;
      p = walking ? P.walk(t) : P.idle(t, 1);
      if (t > 8.9) { p = mix(P.idle(t, 1), P.sad(t), ease((t - 8.9) / 0.6)); }
      if (t > 10.6) { p = { ...p, Head: [-8, -28, -4] }; }               // looks at his little angel
    } else {
      yaw = yawTo(hp, t < 22 ? sp : sh.pos);
      p = P.idle(t, 1);
      if (t > 19.5) p = mix(p, P.scared(t, 1), ease((t - 19.5) / 0.6) * 0.5);
      if (t > 34.8) p = mix(p, P.scared(t, 1), ease((t - 34.8) / 0.5));
      if (t > 43.2) p = mix(p, P.power(t), ease((t - 43.2) / 0.5));
      if (t > BEAM0 - 0.3) p = mix(p, P.point(t), ease((t - BEAM0 + 0.3) / 0.3) * (1 - ease((t - 48.2) / 0.5)));
      if (t > 48.2) p = mix(P.power(t), P.boss(t), ease((t - 48.2) / 0.8));
      if (t > 52.4) yaw = lerpAng(yaw, yawTo(hp, STRANGER_END), ease((t - 52.4) / 0.8));
      if (t > 58.6) { yaw = lerpAng(yaw, yawTo(hp, V(9.4, 0, 9)), ease((t - 58.6) / 0.8)); }
    }
    h.model.rotation.y = yaw;
    pose(h, p);

    // his angel: tiny, trembling... then four wings
    const ag = h.angel;
    const grow = back((t - FLASH) / 0.8) * (1 - ease((t - 59.2) / 0.7));
    const rise = ease((t - 43.2) / 0.6) * (t < FLASH ? 1 : 0);
    const tremble = (t > 10.6 && t < 14 ? 0.015 : 0) + (t > 35 && t < FLASH ? 0.035 + 0.05 * ease((t - 40) / 3) : 0);
    ag.scale.setScalar(lerp(0.32, 2.1, grow) * (1 + 0.15 * rise));
    ag.position.set(lerp(-1.15, 0, grow), lerp(4.85, 6.6, grow) + 0.6 * rise + Math.sin(t * 2.6) * lerp(0.08, 0.2, grow), lerp(-0.1, -1.9, grow)).add(shake(t * 3, tremble));
    ag.rotation.y = 0;
    const demon = t < 59.2 ? back((t - FLASH - 0.05) / 0.9) : back((t - FLASH - 0.05) / 0.9) * (1 - ease((t - 59.2) / 0.5));
    wings(h, t, { rate: lerp(t > 35 && t < FLASH ? 6.5 : 4.5, 0.9, grow), amp: lerp(26, 18, grow), demon, demonAmp: 12 });
    // the halo: gold, a red flicker in the morning (it's hiding something), red at night
    const flick = t > 13.0 && t < 13.9 ? (Math.sin((t - 13.0) * 40) > 0 ? 1 : 0.2) * (1 - ease((t - 13.5) / 0.4)) : 0;
    const heat = Math.max(flick, ease((t - 42.4) / 1.6), t > 59.2 ? 0.8 : 0);
    h.wings.Halo.traverse((m) => { if (m.material) { m.material.emissive.copy(GOLD).lerp(RED, heat); m.material.color.copy(GOLD).lerp(RED, heat); } });
    h.glow.color.set(0xdfe8ff).lerp(RED, heat);
    h.glow.intensity = lerp(1, 6, heat) * (t > FLASH ? 1.3 : 1);
    h.glow.distance = lerp(8, 30, grow);

    // effects
    h.model.updateMatrixWorld(true);
    ag.getWorldPosition(tmp);
    const burst = Math.max(0, 1 - Math.abs(t - FLASH) * 1.2);
    const pop = Math.max(0, 1 - Math.abs(t - DISS0 - 0.4) * 1.0);
    fx.light.color.set(0xff2244);
    fx.light.position.copy(tmp);
    fx.light.intensity = t > 42.4 && t < 59.5 ? lerp(4, 16, ease((t - 43.0) / 1.0)) * (1 + 0.15 * noise(t, 3)) + 90 * burst : 0;
    if (pop > 0) { fx.light.position.copy(shChest); fx.light.color.set(0xffb0a0); fx.light.intensity = 30 + 120 * pop; }
    const ru = (t - FLASH) / 0.9;
    fx.ring.visible = ru > 0 && ru < 1;
    fx.ring.position.set(hp.x, 0.08, hp.z);
    fx.ring.scale.setScalar(1 + easeOut(ru) * 16);
    fx.ring.material.opacity = (1 - clamp01(ru)) * 0.9;
    // embers around him from the moment it begins
    const emb = clamp01((t - 42.6) / 1.2) * (1 - ease((t - 59.2) / 0.8));
    fx.embers.visible = emb > 0;
    fx.embers.material.opacity = emb;
    if (emb > 0) {
      const pos = fx.embers.geometry.attributes.position, sd = fx.embers.userData.seeds;
      const spread = lerp(1.2, 4.5, grow);
      for (let i = 0; i < pos.count; i++) {
        const s0 = sd[i * 4], s1 = sd[i * 4 + 1], s2 = sd[i * 4 + 2], s3 = sd[i * 4 + 3];
        const ang = s0 * Math.PI * 2 + t * (0.3 + s2 * 0.4), r = 0.6 + s1 * spread;
        pos.setXYZ(i, hp.x + Math.cos(ang) * r, (t * (0.7 + s2 * 1.4) + s3 * 9) % 9, hp.z + Math.sin(ang) * r);
      }
      pos.needsUpdate = true;
    }
    // the beam: from his angel into the shadow's chest
    const bk = clamp01((t - BEAM0) / 0.15) * (1 - ease((t - BEAM1 + 0.3) / 0.3));
    fx.beam.visible = bk > 0.001;
    if (fx.beam.visible) {
      const len = tmp2.copy(shChest).sub(tmp).length();
      fx.beam.position.copy(tmp).lerp(shChest, 0.5);
      fx.beam.quaternion.setFromUnitVectors(UP, tmp2.normalize());
      const w = (1 + 0.25 * noise(t, 4)) * lerp(0.3, 0.55, bk);
      fx.beam.scale.set(w, len, w);
      fx.beam.material.opacity = bk * (0.6 + 0.15 * noise(t, 5));
    }
    // sparks when the shadow breaks apart
    const sk = (t - DISS0 - 0.1) / 2.5;
    fx.sparks.visible = sk > 0 && sk < 1;
    if (fx.sparks.visible) {
      fx.sparks.material.opacity = 1 - sk;
      const pos = fx.sparks.geometry.attributes.position, sd = fx.sparks.userData.seeds;
      for (let i = 0; i < pos.count; i++) {
        const th = sd[i * 4] * Math.PI * 2, cz = sd[i * 4 + 1] * 2 - 1, rr = Math.sqrt(1 - cz * cz), d = easeOut(sk) * (4 + sd[i * 4 + 2] * 12);
        pos.setXYZ(i, DISS_POINT.x + Math.cos(th) * rr * d, Math.max(0.1, DISS_POINT.y + cz * d - 5 * sk * sk), DISS_POINT.z + Math.sin(th) * rr * d);
      }
      pos.needsUpdate = true;
    }

    // ---------------- grade
    const night = t >= 40;
    const red = (night ? ease((t - 43.0) / 1.0) * 0.2 * (1 - 0.75 * ease((t - 49.4) / 1.5)) : 0) + 0.25 * burst + flick * 0.06;
    const dark = t < 14 ? 0 : t < 28 ? 0.22 * ease((t - 19.4) / 1.0) : t < 40 ? 0.12 : 0.15 * (1 - ease((t - 49.4) / 1.5));
    grade.uniforms.red.value = red;
    grade.uniforms.dark.value = dark;
    hemi.color.set(tod.hemiSky).lerp(BLOOD, 0.45 * red);
    bloom.strength = (night ? 0.45 : 0.3) + 0.15 * red + 0.35 * burst + 0.2 * pop + 0.1 * bk;
  }
}

// ---------------------------------------------------------------- faces: how everyone feels, moment by moment
export function mood(id, t) {
  if (id === 'hero') {
    if (t < 9.2) return 'base';
    if (t < 14) return 'sad';
    if (t < 19.5) return 'base';
    if (t < 22) return 'shock';
    if (t < 34.8) return 'sad';
    if (t < 43.2) return 'shock';
    if (t < 49.4) return 'angry';
    return 'happy';
  }
  if (id === 'npc_stranger') {
    if (t < 52.6) return 'base';
    if (t < 54.8) return 'cry';
    return 'happy';
  }
  const c = CAST[id];
  if (!c || !c.T) return 'base';
  if (t < 8.5) return 'base';
  if (t < 14) return 'angry';
  if (t < 19.4) return 'base';
  if (t < c.T + 0.2) return 'shock';
  if (t < 28) return 'cry';
  if (t < 41.5) return c.sit ? 'cry' : 'sad';
  if (t < c.R + RETURN - 0.3) return 'shock';
  return 'happy';
}
