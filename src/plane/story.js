// "Flight 404" (funny): my little brother Leo finds the cockpit buttons. Everything is a pure function of time t.
//  1 incoming: the camera dives onto the plane          2 the attendant: "Peanuts? Pretzels? ...Peanuts?"
//  3 Leo walks to the cockpit: "Ooooh... BUTTONS!"      4 the pilot: "don't press the red one"   5 "This one?" boop. "NOOO!"
//  6 a barrel roll, ending upside down                   7 upside-down cabin: sandwich, grandma, "...Peanuts?"
//  8 upside-down cockpit: "Which button?" "...Yes."      9 Leo pulls the yellow lever   10 the plane rolls back
// 11 landing ("Mostly.") and "Kid... you're hired."    12 grandma: "Can we do it AGAIN?!"  "NO!"
// The cabin set sits at y CY. Passengers face -z (the front); the camera looks back (+z) to see faces.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, V, lerpV, lerpAng, shake, pose, mix, P, bez } from '../common/acting.js';

export const DURATION = 46.5;
const CY = 300;
const K = (x, y, z) => V(x, CY + y, z);                 // a point in the cabin set
const SEATX = [-8.0, -4.0, 4.0, 8.0], ROWS = [-14, -9.4, -4.8, -0.2, 4.4, 9.0];
const SEAT = (row, i) => K(SEATX[i], 0.62, ROWS[row] - 0.2);
const PRESS = 15.5, ROLL0 = 16.7, ROLL1 = 19.6, PULL = 32.3, BACK0 = 33.2, BACK1 = 35.0, TOUCH = 36.9, HAT = 39.2;
const UPSIDE = (t) => t >= 19.6 && t < 33.0;             // inside shots between these are upside down
window.FLASHES = [PRESS, TOUCH];

export const CAST = {
  hero: { ph: 0.3 }, npc_green: { ph: 1.1 }, npc_red: { ph: 2.0 }, npc_white: { ph: 0.7 }, npc_pink: { ph: 1.6 }, npc_stranger: { ph: 2.4 },
};

// ---------------------------------------------------------------- the plane outside
const cruise = (t) => V(0, 320, -60 * t);
function planeState(t) {
  if (t < 35.8) {
    let roll = 0;
    if (t >= ROLL0) roll = 3 * Math.PI * ease((t - ROLL0) / (ROLL1 - ROLL0));
    if (t >= BACK0) roll = 3 * Math.PI + Math.PI * ease((t - BACK0) / (BACK1 - BACK0));
    return { pos: cruise(t), roll, pitch: 0, gear: false };
  }
  // landing on the runway (far from town)
  const z = -1000 - 42 * (t - TOUCH);
  let y = 14.8;
  if (t < TOUCH) y += 16 * (TOUCH - t);
  else y += 3.2 * Math.abs(Math.sin((t - TOUCH) * 5.2)) * Math.exp(-(t - TOUCH) * 2.2);   // boing, boing
  return { pos: V(0, y, z), roll: 0.05 * Math.sin(t * 9) * Math.exp(-Math.max(0, t - TOUCH) * 2), pitch: t < TOUCH ? 0.07 : 0.07 * Math.exp(-(t - TOUCH) * 3), gear: true };
}
const roll = (c, a) => c.rotateZ(a);

export const SHOTS = [
  // 1. incoming! the camera dives from the sky onto the plane
  { start: 0, end: 4.5, out: true, tod: 'flight', shadow: { center: [0, 320, 0], size: 90 },
    camera(c, u, s) { const p = cruise(s), k = ease(u); c.fov = lerp(62, 46, k);
      c.position.copy(p).add(bez(V(220, 520, 420), V(170, 110, 220), V(62, 12, 78), k));
      c.lookAt(p.clone().add(V(0, lerp(-30, 0, k), lerp(-60, -12, k)))); } },
  // 2. the attendant and her cart
  { start: 4.5, end: 7.2, tod: 'flight', shadow: { center: [0, CY, -8], size: 26 },
    camera(c, u, s) { c.fov = 46;
      c.position.copy(lerpV(K(1.2, 7.4, -21.5), K(0.8, 7.0, -20.2), ease(u))).add(shake(s * 0.6, 0.02));
      c.lookAt(K(0, 3.6, -6)); } },
  // 3a. Leo stands up and heads for the cockpit door
  { start: 7.2, end: 9.6, tod: 'flight', shadow: { center: [0, CY, -16], size: 18 },
    camera(c, u, s) { c.fov = 48;
      c.position.copy(K(3.4, 6.6, -21.8)).add(shake(s * 0.6, 0.02));
      c.lookAt(lerpV(K(-3.0, 4.6, -14), K(-0.4, 5.2, -19), ease((s - 0.6) / 1.8))); } },
  // 3b. from inside the cockpit: Leo in the doorway — "Ooooh... BUTTONS!"
  { start: 9.6, end: 11.4, tod: 'flight', shadow: { center: [0, CY, -28], size: 16 },
    camera(c, u, s) { c.fov = lerp(44, 38, ease(u));
      c.position.copy(K(0.6, 5.6, -31.5)).add(shake(s * 0.6, 0.015));
      c.lookAt(K(0.4, 4.9, -24)); } },
  // 4. the pilot: "Kid, whatever you do... don't press the red one."
  { start: 11.4, end: 14.5, tod: 'flight', shadow: { center: [0, CY, -30], size: 14 },
    camera(c, u, s) { c.fov = 54;
      c.position.copy(lerpV(K(3.4, 8.0, -35.5), K(3.0, 7.6, -35.1), ease(u))).add(shake(s * 0.6, 0.012));
      c.lookAt(K(-1.6, 4.8, -29.4)); } },
  // 5. "This one?"  boop.  "NOOO!"
  { start: 14.5, end: 16.6, tod: 'flight', shadow: { center: [0, CY, -32], size: 14 },
    camera(c, u, s) { const t = 14.5 + s; c.fov = lerp(54, 44, ease(u));
      c.position.copy(K(4.6, 8.8, -28.8)).add(shake(t * 3, 0.01 + (t > PRESS ? 0.06 * Math.exp(-(t - PRESS) * 2) : 0)));
      c.lookAt(K(2.0, 5.2, -34.6)); } },
  // 6. a barrel roll... and a half
  { start: 16.6, end: 20.0, out: true, tod: 'flight', shadow: { center: [0, 320, -1100], size: 90 },
    camera(c, u, s) { const t = 16.6 + s, p = cruise(t); c.fov = 50;
      c.position.copy(p).add(V(46, 12, -150)).add(shake(t * 2, 0.4));
      c.lookAt(p.clone().add(V(0, 0, -10))); } },
  // 7a. upside down: "My SANDWICH!"
  { start: 20.0, end: 21.8, tod: 'flight', shadow: { center: [0, CY, -12], size: 18 },
    camera(c, u, s) { const t = 20 + s; c.fov = 46;
      c.position.copy(K(1.0, 8.6, -21.0)).add(shake(t * 2, 0.03));
      c.lookAt(K(4.0, 5.2, -14.0)); roll(c, Math.PI + 0.06 * Math.sin(t * 2.2)); } },
  // 7b. grandma: "Wheee! Best day since 1962!"
  { start: 21.8, end: 24.4, tod: 'flight', shadow: { center: [0, CY, -9], size: 18 },
    camera(c, u, s) { const t = 21.8 + s; c.fov = 44;
      c.position.copy(lerpV(K(6.4, 6.8, -15.8), K(6.6, 6.6, -15.3), ease(u))).add(shake(t * 2, 0.03));
      c.lookAt(K(8.0, 4.6, -9.8)); roll(c, Math.PI - 0.08 * Math.sin(t * 2.0)); } },
  // 7c. the attendant, standing on the ceiling: "...Peanuts?"
  { start: 24.4, end: 26.1, tod: 'flight', shadow: { center: [0, CY, 0], size: 18 },
    camera(c, u, s) { const t = 24.4 + s; c.fov = 46;
      c.position.copy(lerpV(K(-0.6, 9.2, -8.2), K(-0.4, 9.4, -7.2), ease(u))).add(shake(t * 2, 0.02));
      c.lookAt(K(0, 10.6, 2.0)); roll(c, Math.PI); } },
  // 8. upside-down cockpit: "Which button did you press?!" "...Yes."  "Leo! Pull the yellow lever!"
  { start: 26.1, end: 31.4, tod: 'flight', shadow: { center: [0, CY, -29], size: 14 },
    camera(c, u, s) { const t = 26.1 + s; c.fov = 68;
      c.position.copy(K(0.6, 7.0, -35.7)).add(shake(t * 2, 0.02));
      c.lookAt(lerpV(K(-2.6, 5.4, -29.0), K(0.4, 6.6, -27.4), ease((t - 30.2) / 0.7))); roll(c, Math.PI + 0.04 * Math.sin(t * 1.7)); } },
  // 9. Leo pulls the yellow lever
  { start: 31.4, end: 33.0, tod: 'flight', shadow: { center: [0, CY, -31], size: 12 },
    camera(c, u, s) { const t = 31.4 + s; c.fov = 44;
      c.position.copy(K(3.6, 7.0, -35.0)).add(shake(t * 3, 0.015 + (t > PULL ? 0.05 * Math.exp(-(t - PULL) * 3) : 0)));
      c.lookAt(K(0.2, 6.0, -30.6)); roll(c, Math.PI * (1 - ease((t - PULL - 0.15) / 0.55))); } },
  // 10. the plane rolls back over: "And just like that... we were fine."
  { start: 33.0, end: 35.8, out: true, tod: 'flight', shadow: { center: [0, 320, -2000], size: 90 },
    camera(c, u, s) { const t = 33 + s, p = cruise(t); c.fov = 50;
      c.position.copy(p).add(lerpV(V(-60, 18, -140), V(-70, 10, -120), ease(u))).add(shake(t * 2, 0.25));
      c.lookAt(p.clone().add(V(0, 0, -10))); } },
  // 11a. landing: "Mostly."  boing, boing
  { start: 35.8, end: 37.9, out: true, tod: 'flight', shadow: { center: [0, 0, -1010], size: 80 },
    camera(c, u, s) { const t = 35.8 + s, p = planeState(t).pos; c.fov = 48;
      c.position.set(66, 7, -1070).add(shake(t * 3, t > TOUCH ? 0.25 * Math.exp(-(t - TOUCH) * 2) : 0));
      c.lookAt(p.x, p.y * 0.8 + 2, p.z); } },
  // 11b. "Kid... you're hired."  (the captain's hat goes onto Leo)
  { start: 37.9, end: 40.1, tod: 'flight', shadow: { center: [0, CY, -30], size: 14 },
    camera(c, u, s) { c.fov = 42;
      c.fov = 54; c.position.copy(lerpV(K(3.4, 8.2, -35.5), K(3.1, 8.0, -35.1), ease(u))).add(shake(s * 0.6, 0.012));
      c.lookAt(K(-2.2, 4.8, -29.0)); } },
  // 12a. grandma: "Can we do it AGAIN?!"
  { start: 40.1, end: 42.1, tod: 'flight', shadow: { center: [0, CY, -9], size: 18 },
    camera(c, u, s) { c.fov = 46;
      c.position.copy(lerpV(K(6.4, 6.4, -16.0), K(6.7, 6.2, -15.2), ease(u))).add(shake(s * 0.6, 0.012));
      c.lookAt(K(8.0, 3.6, -9.8)); } },
  // 12b. everyone turns round: "NO!"  (over grandma's shoulder)
  { start: 42.1, end: 43.5, tod: 'flight', shadow: { center: [0, CY, -12], size: 18 },
    camera(c, u, s) { c.fov = 54;
      c.position.copy(K(8.4, 7.6, -6.4)).add(shake(s * 3, 0.02));
      c.lookAt(K(1.0, 4.6, -15.5)); } },
  // 12c. pull back down the aisle: "Follow for more!"
  { start: 43.5, end: 46.5, tod: 'flight', shadow: { center: [0, CY, -10], size: 24 },
    camera(c, u, s) { const t = 40.1 + s, back = ease((t - 43.4) / 2.8); c.fov = lerp(46, 52, back);
      c.position.copy(lerpV(K(1.6, 7.0, -20.6), K(0.0, 9.6, -22.6), back)).add(shake(t * 0.6, 0.015));
      c.lookAt(lerpV(K(3.6, 4.4, -10.5), K(0, 4.4, -6), back)); } },
];

// ---------------------------------------------------------------- poses
const sit = (t, ph) => P.sit(t, ph);
const dangle = (t, ph) => ({ ...P.sit(t, ph), Head: [-14 + 6 * Math.sin(t * 6 + ph), 0, 0],
  LeftArm: [-165 + 14 * Math.sin(t * 7 + ph), 0, 18], RightArm: [-165 + 14 * Math.sin(t * 7 + ph + 2), 0, -18] });
const wheee = (t, ph) => ({ ...P.sit(t, ph), Head: [-10 + 5 * Math.sin(t * 9), 10 * Math.sin(t * 3), 0],
  LeftArm: [-150 + 30 * Math.sin(t * 8), 0, 30], RightArm: [-150 + 30 * Math.sin(t * 8 + 1.6), 0, -30] });
const again = (t, ph) => ({ ...P.sit(t, ph), Torso: [-6, 0, 0], Head: [-12, 0, 0],
  LeftArm: [-165, 0, 22 + 6 * Math.sin(t * 10)], RightArm: [-165, 0, -22 - 6 * Math.sin(t * 10)] });
const sitTurn = (t, ph, turn) => ({ ...P.sit(t, ph), Torso: [2, turn * 0.4, 0], Head: [-4, turn * 0.6, 0], LeftArm: [-40, 0, 8], RightArm: [-40, 0, -8] });
const reach = (t) => ({ ...P.idle(t), Torso: [8, 0, 0], Head: [10, 0, 0], RightArm: [-118, 0, 6], LeftArm: [-10, 0, 8] });
const pullPose = (t, k) => ({ Torso: [4 - 14 * k, 0, 0], Head: [-6, 0, 0], LeftArm: [-120 + 50 * k, 0, -14], RightArm: [-120 + 50 * k, 0, 14],
  LeftLeg: [10 * k, 0, 4], RightLeg: [-10 * k, 0, -4] });
const salute = (t) => ({ ...P.idle(t), Head: [-6, 0, 0], RightArm: [-150, 0, 40] });
const no = (t, ph, dir = -1) => ({ ...P.sit(t, ph), Torso: [0, dir * 55, 0], Head: [-6, dir * (70 + 8 * Math.sin(t * 14)), 0], LeftArm: [-60, 0, 30], RightArm: [-60, 0, -30] });

function place(a, pos, yaw, p, flip = false) {
  a.model.visible = true;
  a.model.position.copy(pos);
  a.model.rotation.set(flip ? Math.PI : 0, flip ? Math.PI - yaw : yaw, 0);
  pose(a, p);
}

// ---------------------------------------------------------------- per-frame
const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
export function direct(t, { actors, fx, grade, bloom, hemi, shot }) {
  const out = !!shot.out, up = UPSIDE(t);
  fx.cabin.visible = !out;
  fx.plane.visible = out;
  if (out) {
    const st = planeState(t);
    fx.plane.position.copy(st.pos);
    fx.plane.rotation.set(st.pitch, 0, st.roll);
    fx.gear.visible = st.gear;
    for (const a of Object.values(actors)) a.model.visible = false;
    for (const e of fx.extras) e.model.visible = false;
    fx.cart.visible = fx.sandwich.visible = fx.nuts.visible = false;
    bloom.strength = 0.12; grade.uniforms.red.value = 0; grade.uniforms.dark.value = 0;
    return;
  }
  // ---- the cabin: lights, alarm, blinking buttons, door, lever
  for (const l of fx.cabLights) l.intensity = 22;
  fx.ckLight.intensity = 14;
  const panic = t > PRESS && t < PULL + 0.4;
  fx.alarm.intensity = panic ? 30 * (0.5 + 0.5 * Math.sin(t * 12)) : 0;
  fx.buttons.forEach((b, i) => { const on = panic ? Math.sin(t * 17 + i * 2.3) > 0 : (i % 3 !== 0); b.m.color.copy(b.c).multiplyScalar(on ? 1 : 0.12); });
  fx.bigButton.material.emissiveIntensity = t > PRESS && t < PRESS + 0.3 ? 3 : panic ? 1.2 + Math.sin(t * 12) : 0.6;
  fx.bigButton.position.y = 5.35 - (t > PRESS - 0.05 && t < PRESS + 0.25 ? 0.12 : 0);
  fx.door.rotation.y = t > 8.9 && t < 40 ? -1.6 * ease((t - 8.9) / 0.5) : 0;
  fx.lever.rotation.x = t > PULL - 0.2 ? 0.9 * easeOut((t - PULL + 0.2) / 0.3) : 0;
  bloom.strength = 0.1; grade.uniforms.red.value = panic ? 0.08 * (0.5 + 0.5 * Math.sin(t * 12)) : 0; grade.uniforms.dark.value = 0;

  // ---- Leo (npc_green)
  const L = actors.npc_green;
  if (L) {
    let pos = SEAT(0, 1), yaw = Math.PI, p = sit(t, 1.1), flip = false;
    if (t < 7.6) p = t > 4.5 ? sitTurn(t, 1.1, -30) : sit(t, 1.1);
    else if (t < 10.4) {                                               // up the aisle to the cockpit
      const k = clamp01((t - 7.6) / 2.6);
      pos = k < 0.25 ? lerpV(SEAT(0, 1), K(-0.3, 0, -14.4), ease(k / 0.25)) : lerpV(K(-0.3, 0, -14.4), K(0.4, 0, -24.4), ease((k - 0.25) / 0.75));
      pos.y = CY; p = P.walk(t, 1.1, 1.4); if (t > 9.6) p = mix(P.walk(t, 1.1, 1.4), { ...P.shocked(t, 1.1), LeftArm: [-150, 0, 30], RightArm: [-150, 0, -30] }, ease((t - 9.6) / 0.3));
    } else if (t < 14.5) {
      pos = lerpV(K(0.4, 0, -24.4), K(1.9, 0, -28.6), ease((t - 10.4) / 0.9)); yaw = Math.PI; p = t < 11.3 ? P.walk(t, 1.1, 1.4) : { ...P.idle(t, 1.1), Head: [-4, 20, 0] };
    } else if (t < 19.6) {
      pos = lerpV(K(1.9, 0, -28.6), K(1.9, 0, -32.4), ease((t - 14.5) / 0.6)); yaw = Math.PI;
      p = t < PRESS + 0.3 ? mix(P.idle(t), reach(t), ease((t - 14.8) / 0.5)) : { ...P.shocked(t, 1.1) };
      if (t > ROLL0) p = { ...P.shocked(t, 1.1), drop: 0.3 * Math.sin(t * 9) };
    } else if (t < 33.0) {                                             // standing on the ceiling, upside down
      flip = true; yaw = Math.PI; pos = K(0.2, 11.0, -29.6);
      p = { ...P.idle(t, 1.1), Head: [4, 0, 0], LeftArm: [-30, 0, 20], RightArm: [-30, 0, -20] };
      if (t > 28.0 && t < 29.0) p = { ...p, Head: [-6, 0, 10], LeftArm: [-10, 0, 40], RightArm: [-10, 0, -40] };     // "...Yes." (shrug)
      if (t > 31.4) p = pullPose(t, t > PULL ? easeOut((t - PULL) / 0.25) : 0);
    } else if (t < 40.1) {
      pos = K(-0.6, 0, -27.6); yaw = Math.PI - 0.6; p = { ...P.idle(t, 1.1), Head: [-8, 0, 0] };
      if (t > HAT) p = salute(t);
    } else { pos = K(-1.0, 0, -16.4); yaw = Math.PI; p = salute(t); }
    place(L, pos, yaw, p, flip);
  }
  if (fx.prop) fx.prop.rotation.y = t * (t > PRESS && t < 33 ? 40 : 14);
  if (fx.leoHat) fx.leoHat.visible = t > HAT && !(t >= 19.6 && t < 33);
  if (fx.pilotHat) fx.pilotHat.visible = !(t > HAT - 0.25 && t < 46.5) && true;

  // ---- me (hero), by the window in row 0
  const Hh = actors.hero;
  if (Hh) {
    let pos = SEAT(0, 0), yaw = Math.PI, p = sit(t, 0.3), flip = false;
    if (t > 4.5 && t < 7.6) p = sitTurn(t, 0.3, -20);
    if (t > 16.6 && t < 19.6) p = { ...P.sit(t, 0.3), LeftArm: [-150, 0, 20], RightArm: [-150, 0, -20] };
    if (up) p = dangle(t, 0.3);
    if (t > 30.0 && t < 33.0) { flip = true; pos = K(2.8, 11.0, -25.2); p = { ...P.idle(t, 0.3), RightArm: [-100, 0, -10], Head: [-4, 0, 0] }; }   // in the cockpit doorway (on the ceiling)
    if (t >= 40.1) p = t > 42.1 && t < 43.4 ? no(t, 0.3) : sit(t, 0.3);
    place(Hh, pos, yaw, p, flip);
  }
  // ---- passenger with the sandwich (npc_red), row 0 right aisle
  const R = actors.npc_red;
  if (R) {
    let p = { ...sit(t, 2.0), LeftArm: [-60, 0, -12], RightArm: [-60, 0, 12] };
    if (t > 16.6 && t < 19.6) p = { ...P.sit(t, 2), LeftArm: [-150, 0, 20], RightArm: [-150, 0, -20] };
    if (up) p = { ...dangle(t, 2.0), LeftArm: [-175, 0, 10], RightArm: [-175, 0, -10] };
    if (t >= 40.1) p = t > 42.1 && t < 43.4 ? no(t, 2.0) : sit(t, 2.0);
    place(R, SEAT(0, 2), Math.PI, p);
  }
  // the sandwich: in his hands, then it "falls" up to the ceiling
  {
    const hand = K(4.0, 3.5, -15.6), ceil = K(4.4, 13.4, -15.2);
    fx.sandwich.visible = t < 33 || t >= 40.1;
    if (t < 19.6) fx.sandwich.position.copy(hand);
    else if (t < 33) { const k = easeOut((t - 19.8) / 1.3); fx.sandwich.position.copy(lerpV(hand, ceil, k)); fx.sandwich.rotation.set(t * 2 * (1 - k), t * 3 * (1 - k), 0); }
    else { fx.sandwich.position.copy(K(4.0, 2.25, -16.6)); fx.sandwich.rotation.set(0, 0.4, 0); }    // on his lap after
  }
  // ---- grandma (npc_white), row 1 window right
  const G = actors.npc_white;
  if (G) {
    let p = { ...sit(t, 0.7), LeftArm: [-30, 0, 6], RightArm: [-30, 0, -6] };
    if (t > 16.6 && t < 19.6) p = wheee(t, 0.7);
    if (up) p = wheee(t, 0.7);
    if (t >= 40.1) p = t > 40.2 && t < 42.3 ? again(t, 0.7) : sit(t, 0.7);
    place(G, SEAT(1, 3), Math.PI, p);
  }
  // ---- the attendant (npc_pink) with the cart
  const A = actors.npc_pink;
  if (A) {
    let pos = K(0, 0, -2.6), yaw = Math.PI, p = { ...P.idle(t, 1.6), LeftArm: [-70, 0, -6], RightArm: [-70, 0, 6] }, flip = false;
    if (t < 7.2) { pos = lerpV(K(0, 0, -1.2), K(0, 0, -4.4), ease((t - 4.5) / 2.4)); p = t > 4.6 && t < 7 ? { ...P.walk(t, 1.6, 0.7), LeftArm: [-70, 0, -6], RightArm: [-70, 0, 6] } : p;
      if (t > 4.6 && t < 7) p = { ...p, RightArm: [-110 + 20 * Math.sin(t * 6), 0, 20] }; }
    if (t > 15.6 && t < 19.6) p = { ...P.shocked(t, 1.6), drop: 0.4 * Math.abs(Math.sin(t * 7)) };
    if (up) { flip = true; pos = K(0, 13.9, 2.0); yaw = Math.PI; p = { ...P.idle(t, 1.6), RightArm: [-80, 0, 10], LeftArm: [-10, 0, 6], Head: [6, 0, 0] }; }   // standing on the ceiling, offering peanuts
    if (t >= 33) { pos = K(0, 0, -2.6); p = { ...P.idle(t, 1.6), RightArm: [-80, 0, 10] }; if (t > 42.1 && t < 43.4) p = { ...P.idle(t, 1.6), Head: [-6, -40 - 8 * Math.sin(t * 14), 0], LeftArm: [-60, 0, 30], RightArm: [-60, 0, -30] }; }
    if (t >= 40.1) yaw = Math.PI;
    place(A, pos, yaw, p, flip);
  }
  // the cart
  fx.cart.visible = true;
  if (up) { fx.cart.position.copy(K(0, 14.0, 5.2)); fx.cart.rotation.set(Math.PI, 0.3, 0); }
  else if (t < 7.2) { fx.cart.position.copy(lerpV(K(0, 0, 1.6), K(0, 0, -1.6), ease((t - 4.5) / 2.4))); fx.cart.rotation.set(0, 0, 0); }
  else if (t < 19.6) { fx.cart.position.copy(K(0, 0, -1.6)); fx.cart.rotation.set(0, 0, t > ROLL0 ? 0.2 * Math.sin(t * 8) : 0); }
  else { fx.cart.position.copy(K(-0.6, 0, -6.4)); fx.cart.rotation.set(0, 0, Math.PI / 2); fx.cart.position.y += 1.2; }  // lying on its side after
  // ---- the pilot (npc_stranger), left seat
  const Pi = actors.npc_stranger;
  if (Pi) {
    const pos = K(-3.6, 0.62, -30.3);
    let p = { ...sit(t, 2.4), LeftArm: [-75, 0, -8], RightArm: [-75, 0, 8], Head: [0, 0, 0] };
    if (t > 11.4 && t < 14.5) p = { ...p, Torso: [0, -20, 0], Head: [-6, -40, 0], RightArm: [-130, 0, -10] };            // turns to Leo, finger up
    if (t > PRESS && t < 16.6) p = { ...p, Torso: [-10, -20, 0], Head: [-14, -40, 0], LeftArm: [-160, 0, 30], RightArm: [-160, 0, -30] };   // NOOO!
    if (up) p = { ...dangle(t, 2.4), Head: [-6, -30, 0] };
    if (t > 26.1 && t < 28.0) p = { ...dangle(t, 2.4), Head: [-10, -40, 0], RightArm: [-130, 0, -20] };
    if (t > 29.0 && t < 30.3) p = { ...dangle(t, 2.4), Head: [-10 + 6 * Math.sin(t * 14), -40, 0], RightArm: [-110 + 25 * Math.sin(t * 16), 0, -30] };   // "That was so DUMB!"
    if (t > 37.9) p = { ...sit(t, 2.4), Torso: [0, -20, 0], Head: [-4, -40, 0], LeftArm: [-75, 0, -8],
      RightArm: t > HAT - 0.7 && t < HAT + 0.2 ? [-170 + 60 * ease((t - HAT + 0.7) / 0.8), 0, -40] : [-75, 0, 8] };
    place(Pi, pos, Math.PI, p);
  }
  // ---- the other passengers
  for (const e of fx.extras) {
    const ph = e.row * 1.3 + e.seat;
    let p = sit(t, ph);
    if ((t > 16.6 && t < 19.6) || up) p = dangle(t, ph);
    if (t > 42.1 && t < 43.4) p = no(t, ph);
    e.model.visible = true;
    e.model.position.copy(SEAT(e.row, e.seat)); e.model.rotation.set(0, Math.PI, 0);
    pose(e, p);
    const f = fx.faces(e.base);
    if (e.skin && f) { const m = (t > 16.6 && t < 33) ? (f.shock || f.base) : (t > 42.1 && t < 43.4 ? (f.angry || f.base) : (f.happy || f.base)); if (e.skin.map !== m) { e.skin.map = m; e.skin.needsUpdate = true; } }
  }
  // ---- peanuts: none at first, on the ceiling (and floating) upside down, all over the floor after
  const nuts = fx.nuts, sd = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  nuts.visible = t > 19.6;
  for (let i = 0; i < nuts.count; i++) {
    const x = (sd(i, 1) - 0.5) * 4.4, z = -20 + sd(i, 2) * 30;
    if (up) { const fly = i % 3 === 0; ps.set(x, fly ? 7 + ((sd(i, 3) * 6 + (t - 19.6) * 0.8) % 6.8) : 13.75 - Math.abs(x) * 0.12, z); }
    else ps.set(x * 1.7, 0.16, z);
    ps.add(V(0, CY, 0));
    q.setFromAxisAngle(V(0.3, 1, 0.2).normalize(), i + t * (up ? 2 : 0));
    nuts.setMatrixAt(i, M4.compose(ps, q, sc.set(1, 0.75, 1)));
  }
  nuts.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  const panic = (t > 15.5 && t < 33);
  if (id === 'npc_green') { if (t > 9.6 && t < 11.4) return 'happy'; if (t > 15.6 && t < 20) return 'shock'; if (t > 28 && t < 29.4) return 'base'; return 'happy'; }
  if (id === 'npc_white') { if (t > 16.6 && t < 33) return 'happy'; return 'happy'; }
  if (id === 'npc_stranger') { if (t > 11.4 && t < 14.5) return 'angry'; if (t > 29.0 && t < 30.3) return 'angry'; if (panic) return 'shock'; if (t > 37.9) return 'happy'; return 'base'; }
  if (id === 'npc_pink') { if (t > 19.6 && t < 33) return 'base'; if (panic) return 'shock'; if (t > 42.1 && t < 43.4) return 'angry'; return 'happy'; }
  if (t > 42.1 && t < 43.4) return 'angry';
  if (panic) return 'shock';
  if (t > 29.2 && t < 31.5 && id === 'hero') return 'angry';
  return 'happy';
}
