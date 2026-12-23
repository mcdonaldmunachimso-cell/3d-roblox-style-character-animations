// "The Craziest Town": a funny short. Everything is a pure function of time t.
// The hero tells it to the camera: "Everybody here is crazy... except us."
//  1 intro, a neighbour mows with no mower     2 the bird on his head: "He's my friend." OW!
//  3 Mike runs round a lamp post: late for 3 years   4 Lily walks her pet rock
//  5 "It's a car!" "It's a cat!" ... a cat drives past in a car
//  6 the bird steals his beanie, he chases it screaming   7 the whole town stares: "HE's the crazy one."
//  8 "...except us." The bird lands back on his head, wearing the beanie.
// Spacing rule: kids side by side stay >= 4 apart; nobody walks through anyone or the camera.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, back, V, lerpV, yawTo, lerpAng, shake, pose, mix, P, bez } from '../common/acting.js';

export const DURATION = 60.0;
window.FLASHES = [];

// ---------------------------------------------------------------- places (Three.js coords; the hero's big house front is x 13.5, z 0)
const SPOT = V(6.4, 0, 8.4);                 // the hero's spot on the sidewalk, beside his lawn
const FACE_ST = -Math.PI / 2;                  // facing the street (-x)
const LAMP = V(8.6, 0, -8);                    // lamp post Mike runs around
const MOW = (t) => V(11.0, 0, 8.7 + 2.1 * Math.sin(t * 1.1));
const ARGUE_Y = V(6.6, 0, -30.0), ARGUE_W = V(6.6, 0, -34.2);
const LINE = { npc_green: -22, npc_pink: -26, npc_red: -30, npc_yellow: -34, npc_orange: -38, npc_white: -42 };
const STOP = V(1.4, 0, -36.0);                 // where the chase ends
const CAM_END = V(-3.6, 5.0, -30.0);

export const CAST = {
  hero: {}, npc_green: { ph: 0.4 }, npc_red: { ph: 4.0 }, npc_pink: { ph: 1.7 },
  npc_yellow: { ph: 2.3 }, npc_white: { ph: 3.1 }, npc_orange: { ph: 1.1 },
};

const C = V;
const look = (c, p, y = 3.6) => c.lookAt(p.x, y, p.z);
export const SHOTS = [
  // 1. "Welcome to our town."  (slow push in, then a punch-in on "except us")
  // 1a. incoming! the camera dives from high over the town down to him while he talks
  { start: 0, end: 2.8, tod: 'morning', shadow: { center: [0, 0, -10], size: 90 },
    camera(c, u, s) { const k = ease(u); c.fov = lerp(62, 54, k);
      c.position.copy(bez(C(-34, 88, -70), C(-30, 34, 20), C(-2.6, 5.6, 9.6), k));
      c.lookAt(lerpV(C(4, 0, -20), C(9.0, 3.6, 8.8), ease(Math.min(1, u * 1.15)))); } },
  { start: 2.8, end: 5.2, tod: 'morning', shadow: { center: [8, 0, 8], size: 16 },
    camera(c, u, s) { s += 2.8; u = s / 5.2; const punch = ease((s - 4.0) / 0.25); c.fov = lerp(lerp(54, 46, ease(u / 0.75)), 34, punch);
      c.position.copy(lerpV(C(-2.6, 5.6, 9.6), C(-1.2, 5.2, 9.2), ease((s - 2.8) / 2.4))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(C(9.0, 3.6, 8.8), C(6.6, 4.6, 8.4), punch)); } },
  // 2. the bird
  { start: 5.2, end: 11.6, tod: 'morning', shadow: { center: [7, 0, 8], size: 12 },
    camera(c, u, s) { const ow = Math.max(0, 1 - Math.abs(s - 3.9) * 4); c.fov = 40;
      c.position.copy(lerpV(C(0.6, 5.6, 6.0), C(0.9, 5.4, 7.4), ease(u))).add(shake(s * 0.4, 0.015 + 0.12 * ow));
      c.lookAt(6.4, lerp(6.0, 5.4, ease((s - 1.4) / 1.0)), 8.4); } },
  // 3. Mike, late for three years
  { start: 11.6, end: 17.4, tod: 'morning', shadow: { center: [8, 0, -8], size: 12 },
    camera(c, u, s) { c.fov = 54;
      c.position.copy(lerpV(C(-1.6, 6.4, -1.0), C(-0.6, 6.0, -3.6), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(8.6, 3.0, -8.0); } },
  // 4. Lily and her pet rock (camera walks backwards in front of her)
  { start: 17.4, end: 23.4, tod: 'morning', shadow: { center: [6, 0, -19], size: 14 },
    camera(c, u, s, a) { const p = a.npc_pink.model.position; c.fov = 58;
      c.position.set(lerp(1.2, 1.8, u), 4.2, p.z - 7.6).add(shake(s * 0.4, 0.015));
      c.lookAt(7.2, 2.2, p.z + 0.8); } },
  // 5. "It's a car!" "It's a cat!"
  { start: 23.4, end: 32.6, tod: 'noon', shadow: { center: [5, 0, -32], size: 14 },
    camera(c, u, s) { const scream = ease((s - 7.0) / 0.3); c.fov = lerp(62, 52, scream);
      c.position.copy(lerpV(C(-2.6, 3.9, -31.6), C(-2.2, 3.8, -32.4), ease(u))).add(shake(s * 0.4, 0.015 + 0.08 * Math.max(0, 1 - Math.abs(s - 7.2) * 2)));
      c.lookAt(6.6, 3.0, -32.1); } },
  // 6a. "Anyway... where was I?" ... the bird takes his beanie
  { start: 32.6, end: 37.4, tod: 'noon', shadow: { center: [6, 0, 8], size: 12 },
    camera(c, u, s) { c.fov = 46;
      c.position.copy(lerpV(C(-0.8, 5.4, 10.6), C(-0.2, 5.6, 10.0), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(6.4, lerp(4.4, 6.0, ease((s - 2.4) / 1.2)), 8.4); } },
  // 6b. the chase: the camera runs backwards in front of him
  { start: 37.4, end: 41.0, tod: 'noon', shadow: { center: [1, 0, -10], size: 18 },
    camera(c, u, s, a) { const p = a.hero.model.position; c.fov = 54;
      c.position.set(p.x - 1.2, 5.4, p.z - 10.5).add(shake(s * 2, 0.06));
      c.lookAt(p.x, 5.0, p.z); } },
  // 7a. *record scratch* ... the whole town is watching
  { start: 41.0, end: 43.8, tod: 'noon', shadow: { center: [4, 0, -32], size: 18 },
    camera(c, u, s) { c.fov = 52;
      c.position.copy(lerpV(C(-2.4, 6.8, -12.0), C(-2.0, 6.4, -14.0), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(5.0, 3.0, -34.0); } },
  // 7b. "See? HE's the crazy one."
  { start: 43.8, end: 47.0, tod: 'noon', shadow: { center: [5, 0, -37], size: 10 },
    camera(c, u, s) { const punch = ease((s - 1.4) / 0.25); c.fov = lerp(44, 32, punch);
      c.position.copy(lerpV(C(1.6, 5.0, -31.8), C(1.8, 5.0, -32.4), u)).add(shake(s * 0.4, 0.015));
      c.lookAt(7.0, 4.3, -38.0); } },
  // 7c. everyone nods
  { start: 47.0, end: 50.0, tod: 'noon', shadow: { center: [6, 0, -30], size: 18 },
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(0.2, 5.2, -48.5), C(0.6, 5.0, -47.0), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(7.0, 3.8, -28.0); } },
  // 8. "...except us."
  { start: 50.0, end: 60.01, tod: 'noon', shadow: { center: [1, 0, -34], size: 12 },
    camera(c, u, s) { const punch = ease((s - 0.7) / 0.3) * (1 - ease((s - 2.2) / 0.5)); c.fov = lerp(48, 30, punch);
      c.position.copy(lerpV(CAM_END, C(-3.0, 4.8, -31.4), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(1.4, lerp(4.6, 5.0, ease((s - 2.0) / 1.0)), -36.0); } },
];

// ---------------------------------------------------------------- helpers
const nod = (t, ph = 0) => ({ ...P.idle(t, ph), Head: [8 + 12 * Math.max(0, Math.sin(t * 9 + ph)), 0, 0] });
const run = (t, ph = 0) => { const s = Math.sin(t * 2 * Math.PI * 2.2 + ph);
  return { LeftLeg: [s * 50, 0, 0], RightLeg: [-s * 50, 0, 0], LeftArm: [-150 + s * 25, 0, 20], RightArm: [-150 - s * 25, 0, -20],
    Torso: [10, s * 6, 0], Head: [-14, 0, s * 5], drop: Math.abs(Math.cos(t * 2 * Math.PI * 2.2 + ph)) * 0.35 }; };
const jog = (t, ph = 0) => { const s = Math.sin(t * 2 * Math.PI * 1.9 + ph);
  return { LeftLeg: [s * 45, 0, 0], RightLeg: [-s * 45, 0, 0], LeftArm: [-s * 50, 0, 6], RightArm: [s * 50, 0, -6], Torso: [8, 0, 0], Head: [-10, 0, 0], drop: Math.abs(s) * 0.25 }; };
const pant = (t) => ({ Torso: [24 + Math.sin(t * 8) * 4, 0, 0], Head: [-10, 0, 0], LeftArm: [-10, 0, 28], RightArm: [-10, 0, -28], LeftLeg: [-6, 0, 6], RightLeg: [6, 0, -6] });
const mowPose = (t) => ({ ...P.walk(t, 0, 0.8), LeftArm: [-70, 0, -10], RightArm: [-70, 0, 10], Torso: [10, 0, 0] });
const shout = (t, ph = 0) => ({ Torso: [-8, 0, 0], Head: [-14 + Math.sin(t * 14 + ph) * 4, 0, 0], LeftArm: [-40, 0, 30], RightArm: [-100 - 20 * Math.abs(Math.sin(t * 7 + ph)), 0, -10] });
const tmp = new THREE.Vector3(), q = new THREE.Quaternion();

function heroPos(t) {
  if (t < 37.4) return SPOT.clone();
  if (t < 38.2) return lerpV(SPOT, V(1.4, 0, 4.0), ease((t - 37.4) / 0.8));
  if (t < 43.2) return lerpV(V(1.4, 0, 4.0), STOP, (t - 38.2) / 5.0);
  return STOP.clone();
}
// the bird's world position (when it is not on his head)
function birdFly(t, hp) {
  if (t < 6.6) return bez(V(-10, 16, 30), V(-2, 12, 14), hp.clone().add(V(0, 5.9, 0)), ease((t - 5.4) / 1.2));
  if (t < 35.0) return null;                                                     // sitting on his head (until it flies away at 13)
  if (t < 35.6) return hp.clone().add(V(0, 6.2 + 1.2 * ease((t - 35.0) / 0.6), 0));
  if (t < 37.4) return bez(hp.clone().add(V(0, 7.4, 0)), V(3, 10, 4), V(1.0, 9.5, -2.0), ease((t - 35.6) / 1.8));
  if (t < 43.4) { const h = heroPos(t); return V(h.x + Math.sin(t * 3) * 1.2, 8.6 + Math.sin(t * 5) * 0.6, h.z - 5.5); }
  if (t < 52.3) return V(1.4 + Math.sin(t * 2) * 2.5, 12 + Math.sin(t * 3), -44 + Math.cos(t * 2) * 2);       // circling up high
  if (t < 53.3) return bez(V(1.4, 12, -42), V(-2, 10, -38), STOP.clone().add(V(0, 5.6, 0)), ease((t - 52.3) / 1.0));
  return null;
}
const onHead = (t) => (t >= 6.6 && t < 12.6) || t >= 53.3;
const hasBeanie = (t) => t >= 35.35;                 // the bird has it from here on

export function direct(t, { actors, fx, grade, bloom, hemi, tod }) {
  const hp = heroPos(t);
  const show = (id, on) => { if (actors[id]) actors[id].model.visible = on; };
  for (const id of Object.keys(actors)) if (actors[id].angel) actors[id].angel.visible = false;

  // ---------------- the hero
  const H = actors.hero;
  if (H) {
    H.model.position.copy(hp);
    let yaw = FACE_ST, p = P.idle(t, 1);
    if (t < 5.2) { p = t > 0.3 && t < 1.9 ? P.wave(t) : P.talk(t, 1); if (t > 3.9) p = { ...P.happy(t, 1), Head: [-6, 0, 0] }; }
    else if (t < 11.6) {
      p = t < 6.6 ? P.idle(t, 1) : P.talk(t, 1);
      if (t > 5.6 && t < 6.6) p = { ...P.idle(t, 1), Head: [-30, 0, 0] };                        // looks up
      if (t > 8.9 && t < 9.9) p = { ...P.shocked(t, 1), Head: [10 + 8 * Math.sin(t * 40), 0, 0] }; // OW
      if (t > 10.0) p = { ...P.idle(t, 1), Head: [6, 0, -8], LeftArm: [-20, 0, 10], RightArm: [-150, 0, -30] }; // rubs his head
    } else if (t < 32.6) { p = P.idle(t, 1); }                                                    // off camera
    else if (t < 37.4) {
      p = P.talk(t, 1);
      if (t > 34.9) p = mix(P.talk(t, 1), { ...P.shocked(t, 1), Head: [-26, 0, 0], LeftArm: [-170, 0, 10], RightArm: [-170, 0, -10] }, ease((t - 34.9) / 0.3));
    } else if (t < 43.2) {
      yaw = t < 38.2 ? yawTo(SPOT, V(1.4, 0, 4)) : Math.PI;
      p = run(t);
    } else {
      yaw = lerpAng(Math.PI, Math.PI / 2, ease((t - 43.4) / 0.5));                               // turns to the crowd
      p = mix(pant(t), P.shocked(t, 1), ease((t - 43.8) / 0.3));
      if (t > 45.0) p = P.idle(t, 1);
      if (t > 50.0) { yaw = lerpAng(Math.PI / 2, yawTo(STOP, CAM_END), ease((t - 50.0) / 0.4)); p = { ...P.idle(t, 1), Head: [4, 0, 0] }; }
      if (t > 53.2 && t < 54.4) p = { ...P.idle(t, 1), Head: [-28, 0, 0] };                       // looks up at the bird
      if (t > 54.4) p = P.talk(t, 1);
      if (t > 56.7) p = P.wave(t);
    }
    H.model.rotation.y = yaw;
    pose(H, p);
    for (const m of fx.heroBeanie || []) m.visible = !hasBeanie(t);
  }

  // ---------------- the neighbours
  const kids = ['npc_green', 'npc_red', 'npc_pink', 'npc_yellow', 'npc_white', 'npc_orange'];
  for (const id of kids) {
    const a = actors[id]; if (!a) continue;
    const ph = CAST[id].ph;
    let pos = null, yaw = 0, p = P.idle(t, ph);
    if (t < 11.6 && id === 'npc_green') {                         // mowing with no mower
      pos = MOW(t); yaw = Math.cos(t * 1.1) > 0 ? 0 : Math.PI; p = mowPose(t);
    } else if (t >= 11.6 && t < 17.4 && id === 'npc_red') {       // late for three years
      const ang = (t - 11.6) * 2.5;
      pos = V(LAMP.x + Math.cos(ang) * 2.6, 0, LAMP.z + Math.sin(ang) * 2.6);
      yaw = yawTo(V(0, 0, 0), V(-Math.sin(ang), 0, Math.cos(ang)));
      p = { ...jog(t, ph), LeftArm: [-160, 0, 30 + 20 * Math.sin(t * 12)], RightArm: [-160, 0, -30 - 20 * Math.sin(t * 12)] };
    } else if (t >= 17.4 && t < 23.4 && id === 'npc_pink') {      // Lily and her rock
      pos = V(6.0, 0, lerp(-14, -22, (t - 17.4) / 6.0)); yaw = Math.PI;
      p = { ...P.walk(t, ph, 0.8), RightArm: [24, 0, -10], Head: [-6, 150 * ease(clamp01((t - 18.0) / 0.4)) * (t < 20.0 ? 1 : 0), 0] };
      if (t > 22.3) p = { ...p, Head: [-6, 150, 0] };
    } else if (t >= 23.4 && t < 32.6 && (id === 'npc_yellow' || id === 'npc_white')) {
      const isY = id === 'npc_yellow';
      pos = (isY ? ARGUE_Y : ARGUE_W).clone(); yaw = yawTo(pos, isY ? ARGUE_W : ARGUE_Y);
      const mine = isY ? [[23.8, 24.9], [26.4, 27.1], [27.8, 28.4]] : [[25.0, 26.3], [27.1, 27.8]];
      p = mine.some(([a0, a1]) => t > a0 && t < a1) ? shout(t, ph) : { ...P.idle(t, ph), LeftArm: [-10, 0, 30], RightArm: [-10, 0, -30] };
      if (t > 28.5) { yaw = lerpAng(yaw, FACE_ST, ease((t - 28.5) / 0.3)); p = P.idle(t, ph); }   // they turn: a car...
      if (t > 30.4) p = { ...P.shocked(t, ph), drop: 0.5 * Math.abs(Math.sin(t * 10)) };          // AAAH
      if (t > 31.8) p = { ...P.shocked(t, ph), LeftLeg: [-30, 0, 8], RightLeg: [10, 0, -8] };
    } else if (t >= 41.0 && t < 50.0) {                           // the whole town stops and stares
      pos = V(7.0, 0, LINE[id]); yaw = yawTo(pos, hp);
      p = { ...P.idle(t, ph), Head: [6, 0, 0] };
      if (id === 'npc_orange' && t > 44.0 && t < 46.6) p = { ...P.talk(t, ph), RightArm: [-90, 0, -10] };   // points at him
      if (t > 46.6) p = nod(t, ph);
    } else if (t >= 50.0 && (id === 'npc_orange' || id === 'npc_red')) {
      pos = V(7.0, 0, LINE[id]); yaw = yawTo(pos, hp); p = nod(t * 0.4, ph);
    }
    a.model.visible = !!pos;
    if (!pos) continue;
    a.model.position.copy(pos);
    a.model.rotation.y = yaw;
    pose(a, p);
  }
  show('npc_stranger', false);

  // ---------------- the bird
  const B = fx.bird, bu = B.userData;
  const flying = birdFly(t, hp);
  B.visible = t > 5.4;
  B.scale.setScalar(0.55);
  if (B.visible && H) {
    H.model.updateMatrixWorld(true);
    if (onHead(t) || !flying) {
      H.b.Head.localToWorld(tmp.set(0, hasBeanie(t) ? 1.3 : 1.62, 0));
      B.position.copy(tmp);
      H.b.Head.getWorldQuaternion(q);
      B.quaternion.copy(q);
      if (t > 7.0 && t < 8.8) B.rotateY(Math.sin(t * 3) * 0.6);          // looking around
    } else {
      B.position.copy(flying);
      const ahead = birdFly(t + 0.05, hp) || flying;
      B.quaternion.identity(); B.rotation.set(0, yawTo(flying, ahead.distanceTo(flying) > 1e-3 ? ahead : flying.clone().add(V(0, 0, 1))), 0);
    }
    const fly = !onHead(t) && flying;
    const f = Math.sin(t * (fly ? 38 : 5));
    bu.wingL.rotation.z = fly ? 0.9 * f : -1.25;
    bu.wingR.rotation.z = fly ? -0.9 * f : 1.25;
    // pecks: OW
    const peck = [9.0, 9.35, 9.7].reduce((m, p0) => Math.max(m, 1 - Math.abs(t - p0) / 0.12), 0);
    bu.head.rotation.x = 0.9 * Math.max(0, peck) + (t > 53.6 && t < 54.2 ? -0.4 : 0);
    // the beanie: carried under it, then worn on its head at the end
    bu.bean.visible = hasBeanie(t);
    if (t >= 53.3) { bu.bean.position.set(0, 1.22, 0.35); bu.bean.scale.setScalar(0.5); }
    else { bu.bean.position.set(0, -0.6, 0.2); bu.bean.scale.setScalar(1.1); }
  }

  // ---------------- the cat in its car
  const car = fx.catcar;
  car.visible = t > 28.3 && t < 31.6;
  if (car.visible) {
    car.position.set(3.0, 0, lerp(-46, -16, (t - 28.3) / 3.3));
    car.rotation.y = 0;
    car.userData.cat.rotation.y = t > 29.2 && t < 30.4 ? 1.2 : 0;             // the cat looks at them... "Meow."
  }

  // ---------------- the pet rock
  const pk = actors.npc_pink;
  const rockOn = t >= 17.4 && t < 23.4 && pk;
  fx.rock.visible = fx.leash.visible = !!rockOn;
  if (rockOn) {
    const z = pk.model.position.z - 1.4;
    fx.rock.position.set(3.9, 0.42 + Math.abs(Math.sin(t * 9)) * 0.06, z);
    fx.rock.rotation.set(0, t * 0.3, Math.sin(t * 9) * 0.05);
    pk.model.updateMatrixWorld(true);
    pk.b.RightArm.localToWorld(tmp.set(0, -1.9, 0));
    const r0 = fx.rock.position.clone().add(V(0, 0.35, -0.1));
    fx.leash.position.copy(tmp).lerp(r0, 0.5);
    fx.leash.quaternion.setFromUnitVectors(V(0, 1, 0), r0.clone().sub(tmp).normalize());
    fx.leash.scale.set(1, tmp.distanceTo(r0), 1);
  }

  for (const k of ['ring', 'embers', 'smoke', 'sparks', 'beam']) if (fx[k]) fx[k].visible = false;
  if (fx.light) fx.light.intensity = 0;
  if (fx.fire) fx.fire.visible = false;
  grade.uniforms.dark.value = 0;
  grade.uniforms.red.value = 0;
  hemi.color.set(tod.hemiSky);
  bloom.strength = 0.22;
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'hero') {
    if (t < 8.9) return 'happy';
    if (t < 10.0) return 'shock';
    if (t < 11.6) return 'base';
    if (t < 34.9) return 'happy';
    if (t < 35.6) return 'shock';
    if (t < 43.2) return 'angry';
    if (t < 50.0) return 'shock';
    if (t < 56.6) return 'base';
    return 'happy';
  }
  if (t < 41.0) {
    if (id === 'npc_red') return 'shock';
    if (id === 'npc_yellow' || id === 'npc_white') return t > 30.3 ? 'shock' : 'angry';
    return 'happy';
  }
  if (t < 46.6) return 'base';
  return 'happy';
}
