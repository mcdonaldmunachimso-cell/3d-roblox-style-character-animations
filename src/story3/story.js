// "The tiny angel — Part 3": the script. Everything is a pure function of time t.
//
// Morning: the town cheers for him. The stranger stays alone.
// Noon:    he goes to the stranger. "That shadow... it was mine." Everyone says sorry.
// Sunset:  a party. Then his little angel falls: it used all its light.
// Night:   everyone shares their angel's light, and it wakes up. Far away, red eyes open.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, back, V, lerpV, yawTo, lerpAng, noise, shake, pose, mix, P, wings, flyAngel, placeAngelWorld } from '../common/acting.js';

export const DURATION = 62.0;
const FLASH = 51.0;
window.FLASHES = [FLASH];

// ---------------------------------------------------------------- places
const ST = V(-6.6, 0, -7);                   // where the stranger stands alone
const HERO_N1 = V(-3.7, 0, -6.3);            // the hero beside him
const HN = V(1.0, 0, -6);                    // night: the hero kneels in the street
const SH_FAR = V(0, 0, -128);                // something far away...
const TABLE = V(-11, 0, -16);
const IDS = ['npc_red', 'npc_pink', 'npc_orange', 'npc_green', 'npc_yellow', 'npc_white'];
export const CAST = {
  hero: {},
  npc_red: { morning: V(4.4, 0, -5.0), gather: V(-2.2, 0, -4.0), party: V(-13.6, 0, -17.2), ph: 0.0 },
  npc_pink: { morning: V(4.0, 0, -2.6), gather: V(-3.6, 0, -9.6), party: V(-13.6, 0, -14.4), ph: 2.1 },
  npc_orange: { morning: V(2.8, 0, -0.6), gather: V(-8.8, 0, -9.8), party: V(-13.2, 0, -11.8), ph: 4.2 },
  npc_green: { morning: V(4.0, 0, 1.4), gather: V(-1.6, 0, -7.6), party: V(-11.0, 0, -11.4), ph: 1.3 },
  npc_yellow: { morning: V(4.4, 0, 3.6), gather: V(-5.2, 0, -3.2), party: V(-11.0, 0, -20.6), ph: 3.4 },
  npc_white: { morning: V(5.2, 0, 5.8), gather: V(-8.2, 0, -4.0), party: V(-8.8, 0, -18.4), ph: 0.7 },
  npc_stranger: { party: V(-8.4, 0, -17.0), ph: 2.7 },
};
const HERO_PARTY = V(-8.4, 0, -14.2);
const RING = ['npc_red', 'npc_pink', 'npc_orange', 'npc_green', 'npc_stranger', 'npc_yellow', 'npc_white'];
// a circle around him with an open side toward the cameras (angle 0.82)
const ringPos = (id) => { const i = RING.indexOf(id), a = 1.71 + i * 0.75; return V(HN.x + Math.cos(a) * 4.6, 0, HN.z + Math.sin(a) * 4.6); };
const ANGEL_HOME = V(-1.8, 4.6, -0.5);
const STRANGER_ANGEL = V(-1.6, 4.4, -0.3);

function heroPos(t) {
  if (t < 15) { const k = clamp01((t - 4.4) / 1.7); const x = lerp(15.2, 9.9, k); return V(x, 0.5, 0); }
  if (t < 30) return lerpV(V(6.6, 0, -1), HERO_N1, ease((t - 15.2) / 3.1));
  if (t < 42.4) return HERO_PARTY.clone();
  return HN.clone();
}

// ---------------------------------------------------------------- shots
const C = V;
const tracked = (a, id) => a[id].model.position;
export const SHOTS = [
  // MORNING
  { start: 0, end: 3.6, tod: 'morning', shadow: { center: [6, 0, -2], size: 60 },
    camera(c, u) { const e = ease(u); c.fov = 50;
      c.position.copy(lerpV(C(-24, 22, -26), C(-6, 10, -6), e)); c.lookAt(lerpV(C(16, 4, 6), C(10, 3, 0), e)); } },
  { start: 3.6, end: 8.4, tod: 'morning', shadow: { center: [7, 0, 0], size: 18 }, // they cheer for him
    camera(c, u, s) { c.fov = 52;
      c.fov = 46;
      c.position.copy(lerpV(C(-5.0, 10.0, 3.0), C(-3.6, 9.2, 2.2), ease(u))).add(shake(s * 0.4, 0.03));
      c.lookAt(lerpV(C(11.0, 4.0, -0.2), C(9.4, 3.6, -0.3), ease(u))); } },
  { start: 8.4, end: 11.5, tod: 'morning', shadow: { center: [9, 0, 0], size: 10 }, // "it was my little buddy"
    camera(c, u, s) { c.fov = 42;
      c.fov = 44;
      c.position.copy(lerpV(C(6.0, 5.7, -3.4), C(6.4, 5.6, -3.0), u)).add(shake(s * 0.4, 0.02));
      c.lookAt(C(9.9, 5.0, -0.5)); } },
  { start: 11.5, end: 15.0, tod: 'morning', shadow: { center: [-6, 0, -7], size: 10 }, // one person stayed alone
    camera(c, u, s) { c.fov = 44;
      c.position.copy(lerpV(C(-2.2, 4.4, -3.6), C(-2.9, 4.2, -4.2), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(C(-6.6, 3.9, -7.0)); } },
  // NOON
  { start: 15.0, end: 18.8, tod: 'noon', shadow: { center: [1, 0, -4], size: 16 }, // he goes to him
    camera(c, u, s, a) { const p = tracked(a, 'hero'); c.fov = 50;
      c.position.copy(lerpV(C(1.6, 6.4, 6.8), C(0.6, 5.8, 5.4), ease(u))).add(shake(s * 0.4, 0.03));
      c.lookAt(lerpV(V(p.x, 3.0, p.z), C(-4.8, 3.2, -6.4), 0.45)); } },
  { start: 18.8, end: 21.2, tod: 'noon', shadow: { center: [-5, 0, -7], size: 10 }, // "it was mine"
    camera(c, u, s) { c.fov = 46;
      c.fov = 50;
      c.position.copy(lerpV(C(-5.2, 4.6, 3.2), C(-5.1, 4.5, 2.4), u)).add(shake(s * 0.4, 0.02));
      c.lookAt(C(-5.1, 3.9, -6.7)); } },
  { start: 21.2, end: 24.6, tod: 'noon', shadow: { center: [-5, 0, -7], size: 10 }, // "I was so sad... it grew"
    camera(c, u, s) { c.fov = 40;
      c.position.copy(lerpV(C(-2.4, 4.7, -3.2), C(-2.8, 4.6, -3.6), u)).add(shake(s * 0.4, 0.02));
      c.lookAt(C(-6.6, 4.3, -7.0)); } },
  { start: 24.6, end: 30.0, tod: 'noon', shadow: { center: [-4, 0, -6], size: 16 }, // not alone anymore
    camera(c, u, s) { c.fov = 54;
      c.position.copy(lerpV(C(2.2, 9.6, 5.0), C(1.6, 8.8, 3.6), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(C(-4.8, 3.2, -7.0), C(-5.2, 3.4, -7.0), u)); } },
  // SUNSET
  { start: 30.0, end: 34.2, tod: 'sunset', shadow: { center: [-11, 0, -16], size: 14 }, // friends at last
    camera(c, u, s) { c.fov = 52;
      c.position.copy(lerpV(C(-5.6, 10.0, -6.4), C(-6.2, 9.2, -7.4), ease(u))).add(shake(s * 0.3, 0.02));
      c.lookAt(C(-11, 2.2, -16)); } },
  { start: 34.2, end: 38.4, tod: 'sunset', shadow: { center: [-8, 0, -14], size: 10 }, // his angel falls
    camera(c, u, s, a) { const g = a.hero.angel.getWorldPosition(new THREE.Vector3()); c.fov = 46;
      c.position.copy(lerpV(C(-4.4, 5.4, -11.6), C(-4.9, 5.0, -12.6), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(C(-8.4, 4.6, -14.4), g, 0.5)); } },
  { start: 38.4, end: 42.4, tod: 'sunset', shadow: { center: [-8, 0, -14], size: 10 }, // "please wake up"
    camera(c, u, s) { c.fov = 40;
      c.position.copy(lerpV(C(-4.4, 4.3, -13.4), C(-4.9, 4.1, -13.7), u)).add(shake(s * 0.4, 0.02));
      c.lookAt(C(-8.1, 3.4, -14.2)); } },
  // NIGHT
  { start: 42.4, end: 44.3, tod: 'night', shadow: { center: [1, 0, -6], size: 14 }, // everyone around him
    camera(c, u, s) { c.fov = 54;
      c.position.copy(lerpV(C(7.6, 9.4, 2.4), C(7.0, 9.0, 1.6), u)).add(shake(s * 0.4, 0.02));
      c.lookAt(C(1.0, 1.6, -6.2)); } },
  { start: 44.3, end: 47.9, tod: 'night', shadow: { center: [-2, 0, -7], size: 12 }, // "now we give him our light"
    camera(c, u, s, a) { const p = tracked(a, 'npc_stranger'); const d = HN.clone().sub(p).setY(0).normalize(); const side = V(-d.z, 0, d.x); c.fov = 42;
      c.position.copy(p).addScaledVector(d, lerp(4.4, 4.0, u)).addScaledVector(side, 1.4).add(V(0, 4.6, 0)).add(shake(s * 0.4, 0.02));
      c.lookAt(p.x, 4.1, p.z); } },
  { start: 47.9, end: 51.0, tod: 'night', shadow: { center: [1, 0, -6], size: 14 }, // the angels share their light
    camera(c, u, s) { c.fov = 58;
      c.position.copy(lerpV(C(8.6, 2.0, 2.2), C(7.6, 1.8, 1.0), ease(u))).add(shake(s, 0.01 + 0.04 * u));
      c.lookAt(C(1.0, 5.4, -6.0)); } },
  { start: 51.0, end: 54.0, tod: 'night', shadow: { center: [1, 0, -6], size: 12 }, // it wakes up
    camera(c, u, s) { const kick = Math.max(0, 1 - s * 1.5); c.fov = 52;
      c.position.copy(lerpV(C(4.8, 1.6, -1.8), C(5.2, 1.4, -1.0), easeOut(u))).add(shake(51 + s, 0.02 + 0.2 * kick));
      c.lookAt(C(1.0, lerp(3.6, 6.4, ease(s / 1.4)), -5.6)); } },
  { start: 54.0, end: 58.2, tod: 'night', shadow: { center: [0, 0, -7], size: 18 }, // the town saved him
    camera(c, u, s) { c.fov = 54;
      c.position.copy(lerpV(C(5.6, 8.6, 8.4), C(6.4, 9.8, 11.0), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(C(0.5, 3.5, -7), C(0, 8.5, -13), ease(u))); } },
  { start: 58.2, end: 62.01, tod: 'night', shadow: { center: [0, 0, -126], size: 18 }, // far away...
    camera(c, u, s) { c.fov = 44;
      c.position.copy(lerpV(C(1.6, 3.2, -103), C(1.2, 3.7, -110), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(C(0, 8.6, -128)); } },
];

// ---------------------------------------------------------------- the performance
const GOLD = new THREE.Color(0xffcd5a), WARM = new THREE.Color(0xffe2a0), RED = new THREE.Color(0xff1a33);
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), UP = V(0, 1, 0);
const ringSlot = (i, t) => { const a = i * (2 * Math.PI / RING.length) + t * 0.7; return HN.clone().add(V(Math.cos(a) * 3.0, 7.4 + Math.sin(t * 2 + i) * 0.2, Math.sin(a) * 3.0)); };
const shareAt = (i) => 47.9 + i * 0.15, homeAt = (i) => 54.0 + i * 0.12;

function heroLight(t) {
  // 1 = normal; dims after the battle; the town lights it back up
  if (t < 34.4) return 1;
  if (t < 48.0) return lerp(1, 0.12, ease((t - 34.4) / 2.4)) * (t < 36.8 ? (Math.sin(t * 37) > 0 ? 1 : 0.35) : 1);
  if (t < FLASH) return lerp(0.12, 0.9, ease((t - 48.0) / 3.0));
  return lerp(1.7, 1.0, ease((t - FLASH) / 1.2));
}

export function direct(t, { actors, fx, grade, bloom, hemi, tod }) {
  const hp = heroPos(t);
  if (fx.door) fx.door.rotation.y = 2.0 * back((t - 3.9) / 0.55) * (1 - ease((t - 7.2) / 0.7));

  // ---------------- neighbours + the stranger
  for (const id of [...IDS, 'npc_stranger']) {
    const a = actors[id]; if (!a) continue;
    const c = CAST[id], ph = c.ph;
    let pos, yaw, p;
    const isS = id === 'npc_stranger';
    if (t < 15) {
      if (isS) { pos = ST.clone(); yaw = Math.PI / 2 - 0.5; p = P.sad(t, ph); }
      else {
        pos = c.morning.clone(); yaw = yawTo(pos, hp);
        p = t < 8.4 ? mix(P.idle(t, ph), P.cheer(t, ph), ease((t - 4.6 - ph * 0.05) / 0.4)) : P.happy(t, ph);
        if (t > 11.5) { p = P.chat(t, ph); yaw = yawTo(pos, V(4.0, 0, 0)) + (ph - 2) * 0.5; }
      }
    } else if (t < 30) {
      if (isS) {
        pos = ST.clone(); yaw = lerpAng(Math.PI / 2 - 0.5, yawTo(ST, hp), ease((t - 16.6) / 0.8));
        p = P.sad(t, ph);
        if (t > 18.8 && t < 24.4) p = mix(P.sad(t, ph), P.talk(t, ph), 0.6);
        if (t > 22.6 && t < 24.4) p = P.cry(t, ph);
        if (t > 29.2) p = P.happy(t, ph);
      } else {
        const k = ease((t - 24.8 - ph * 0.06) / 2.4);
        pos = lerpV(c.morning, c.gather, k);
        const walking = k > 0.01 && k < 0.99;
        yaw = walking ? yawTo(c.morning, c.gather) : k >= 0.99 ? yawTo(c.gather, ST) : yawTo(pos, V(4, 0, 0)) + (ph - 2) * 0.5;
        p = walking ? P.walk(t, ph) : k >= 0.99 ? P.sad(t, ph) : P.chat(t, ph);
        if (id === 'npc_pink' && t > 26.9 && t < 29.0) p = P.talk(t, ph);
        if (id === 'npc_green' && t > 28.9) p = P.wave(t, ph);
        if (t > 29.3 && id !== 'npc_green') p = P.happy(t, ph);
      }
    } else if (t < 42.4) {
      pos = c.party.clone(); yaw = yawTo(pos, TABLE);
      p = (ph * 10 | 0) % 2 ? P.laugh(t, ph) : P.chat(t, ph);
      if (t > 35.9) { const k = ease((t - 35.9 - ph * 0.05) / 0.5); yaw = lerpAng(yaw, yawTo(pos, hp), k); p = mix(p, P.shocked(t, ph), k); }
      if (t > 38.2) p = mix(p, P.sad(t, ph), ease((t - 38.2) / 0.6));
    } else {
      pos = ringPos(id); yaw = yawTo(pos, HN);
      p = P.sad(t, ph);
      if (id === 'npc_pink' && t > 42.9 && t < 44.2) p = P.talk(t, ph);
      if (isS && t > 44.3 && t < 47.9) p = P.talk(t, ph);
      if (t > 47.9) p = mix(p, P.lookUp(t, ph), ease((t - 47.9) / 0.6));
      if (t > FLASH) p = mix(p, P.shocked(t, ph), ease((t - FLASH) / 0.25));
      if (t > 52.2) p = mix(p, P.cheer(t, ph), ease((t - 52.2 - ph * 0.05) / 0.4));
      if (t > 56.0) p = mix(p, P.happy(t, ph), ease((t - 56.0) / 0.8));
    }
    a.model.position.copy(pos);
    a.model.rotation.y = yaw;
    pose(a, p);
    a.model.updateMatrixWorld(true);

    // their angel: at home, except at night when it shares its light
    const ag = a.angel, home = (isS ? STRANGER_ANGEL : ANGEL_HOME).clone().add(V(0, Math.sin(t * 2 + ph) * 0.15, 0));
    const s0 = isS ? 0.7 : 1.0;
    ag.visible = true; ag.rotation.set(0, Math.sin(t * 0.8 + ph) * 0.2, 0);
    const i = RING.indexOf(id);
    if (t < shareAt(i) || t < 42.4) {
      ag.position.copy(home); ag.scale.setScalar(s0);
      wings(a, t + ph, { rate: t > 35.9 && t < 42.4 ? 3 : 1.8, amp: 22 });
    } else if (t < shareAt(i) + 1.2) {
      flyAngel(a, a.model.localToWorld(home.clone()), ringSlot(i, t), ease((t - shareAt(i)) / 1.2), s0, 0.8, 2);
      wings(a, t + ph, { rate: 4, amp: 30 });
    } else if (t < homeAt(i)) {
      placeAngelWorld(a, ringSlot(i, t), 0.8);
      ag.rotation.y = yawTo(ringSlot(i, t), HN);
      wings(a, t + ph, { rate: 2.4, amp: 28 });
    } else if (t < homeAt(i) + 1.4) {
      flyAngel(a, ringSlot(i, homeAt(i)), a.model.localToWorld(home.clone()), ease((t - homeAt(i)) / 1.4), 0.8, s0, 2);
      wings(a, t + ph, { rate: 4, amp: 30 });
    } else {
      ag.position.copy(home); ag.scale.setScalar(s0);
      wings(a, t + ph, { rate: 2.2, amp: 24 });
    }
  }

  // ---------------- the hero
  const h = actors.hero;
  if (h) {
    h.model.position.copy(hp);
    let yaw, p;
    if (t < 15) {
      yaw = -Math.PI / 2;
      p = t > 4.4 && t < 6.1 ? P.walk(t) : P.idle(t, 1);
      if (t > 6.1) p = mix(p, P.wave(t, 1), ease((t - 6.1) / 0.3));
      if (t > 8.4) p = P.talk(t, 1);
      if (t > 11.0) { p = P.idle(t, 1); yaw = lerpAng(yaw, yawTo(hp, ST), ease((t - 12.4) / 0.8)); }
    } else if (t < 30) {
      yaw = yawTo(hp, ST);
      p = t < 18.3 ? P.walk(t) : P.idle(t, 1);
      if (t > 16.6 && t < 18.0) p = mix(p, P.wave(t, 1), 0.5);
      if (t > 18.3) p = P.sad(t, 1);
      if (t > 24.7) p = mix(p, P.shoulder(t), ease((t - 24.7) / 0.4));
      if (t > 29.3) p = mix(p, P.happy(t, 1), ease((t - 29.3) / 0.6));
    } else if (t < 42.4) {
      yaw = yawTo(hp, TABLE);
      p = P.laugh(t, 1);
      if (t > 34.6) { p = mix(p, { ...P.idle(t, 1), Head: [-14, 30, 0] }, ease((t - 34.6) / 0.5)); }
      if (t > 35.8) { yaw = lerpAng(yaw, Math.PI / 2, ease((t - 35.8) / 0.5)); p = mix(p, P.hold(t), ease((t - 35.8) / 0.4)); }
    } else {
      yaw = 0.75;
      p = P.kneelHold(t);
      if (t > FLASH) p = mix(p, { ...P.kneel(), Head: [-40, 0, 0], LeftArm: [-120, 0, 20], RightArm: [-120, 0, -20] }, ease((t - FLASH) / 0.4));
      if (t > 53.6) p = mix(p, P.cheer(t, 1), ease((t - 53.6) / 0.5));
      if (t > 56.0) p = mix(p, P.happy(t, 1), ease((t - 56.0) / 0.8));
    }
    h.model.rotation.y = yaw;
    pose(h, p);

    // his little angel
    const ag = h.angel;
    const hover = V(-1.15, 4.85 + Math.sin(t * 2.6) * 0.08, -0.1);
    const kneeling = t >= 42.4;
    const hands = V(0, kneeling ? 2.0 : 3.4, 1.95);
    let pos = hover, sc = 0.32, lie = 0, flap = { rate: 4.5, amp: 26 };
    if (t > 8.4 && t < 11.0) ag.rotation.y = Math.sin((t - 8.4) * 3) * 0.6;          // a happy little wiggle
    else ag.rotation.y = 0;
    if (t > 34.4 && t < 35.9) { pos = hover.clone().add(shake(t * 3, 0.06)).add(V(0, -0.4 * ease((t - 34.4) / 1.5), 0)); flap = { rate: lerp(4.5, 1.2, ease((t - 34.4) / 1.5)), amp: 18 }; }
    if (t >= 35.9 && t < FLASH) {
      const k = ease((t - 35.9) / 0.9);
      pos = lerpV(hover.clone().add(V(0, -0.4, 0)), hands, k);
      if (kneeling) pos = hands.clone();
      lie = kneeling ? 1 : k;
      flap = { rate: 0.5, amp: 4, fold: lie * 0.8 };
      if (t > 49.5) flap = { rate: 1.5, amp: 8, fold: 0.8 * (1 - ease((t - 49.5) / 1.5)) };
    }
    if (t >= FLASH) {
      const k = back((t - FLASH) / 0.9), sh = ease((t - 54.0) / 1.0);
      const orbit = t * 2.2;
      const ring = V(Math.cos(orbit) * 1.8, 5.6 + Math.sin(t * 3) * 0.2, Math.sin(orbit) * 1.8);
      pos = lerpV(lerpV(hands, V(0, 6.0, 0.6), k), ring, sh);
      sc = lerp(lerp(0.32, 0.95, k), 0.32, sh);
      lie = 1 - ease((t - FLASH) / 0.4);
      flap = { rate: lerp(1.2, 3.5, sh), amp: 24, demon: lerp(back((t - FLASH - 0.1) / 0.8), 0, sh), demonAmp: 12 };
      if (sh > 0) ag.rotation.y = -orbit + Math.PI;
    }
    ag.position.copy(pos);
    ag.scale.setScalar(sc);
    ag.rotation.x = -1.35 * lie;
    wings(h, t, flap);
    // light: dim, then golden
    const L = heroLight(t);
    const goldK = t > FLASH ? 1 - 0.6 * ease((t - 55) / 2) : 0;
    ag.traverse((o) => {
      if (!o.material) return;
      const m = o.material;
      m.userData.base ??= m.emissiveIntensity;
      m.userData.col ??= m.emissive.clone();
      m.emissiveIntensity = m.userData.base * L * (m.name === 'Halo' ? 1 : 1 + 0.6 * goldK);
      m.emissive.copy(m.userData.col).lerp(GOLD, m.name === 'Halo' ? 0 : goldK * (m.name === 'DemonMembrane' ? 0.85 : 0.5));
      if (m.name === 'Halo') { const red = t > 34.6 && t < 36.4 && Math.sin(t * 37) > 0 ? 1 : 0; m.emissive.copy(GOLD).lerp(RED, red); m.color.copy(GOLD).lerp(RED, red); }
    });
    h.glow.color.copy(WARM);
    h.glow.intensity = 1.2 * L;
    h.glow.distance = 7 + 10 * goldK;

    // gold beams from every angel into his
    h.model.updateMatrixWorld(true);
    ag.getWorldPosition(tmp);
    for (let i = 0; i < fx.beams.length; i++) {
      const b = fx.beams[i], id = RING[i];
      const k = id && actors[id] ? clamp01((t - shareAt(i) - 0.9) / 0.4) * (1 - ease((t - FLASH - 0.1) / 0.4)) : 0;
      b.visible = k > 0.001;
      if (!b.visible) continue;
      actors[id].angel.getWorldPosition(tmp2);
      const len = tmp2.distanceTo(tmp);
      b.position.copy(tmp).lerp(tmp2, 0.5);
      b.quaternion.setFromUnitVectors(UP, tmp2.clone().sub(tmp).normalize());
      b.scale.set(1 + 0.2 * noise(t + i, 3), len, 1 + 0.2 * noise(t + i, 3));
      b.material.opacity = k * (0.35 + 0.1 * noise(t * 1.3 + i, 4));
    }
    const burst = Math.max(0, 1 - Math.abs(t - FLASH) * 1.2);
    fx.light.color.set(0xffd27a);
    fx.light.position.copy(tmp);
    fx.light.intensity = t > 47.9 && t < 58 ? lerp(1, 5, ease((t - 48.4) / 2.6)) * (t > 55 ? 1 - ease((t - 55) / 2) : 1) + 30 * burst : 0;
    const ru = (t - FLASH) / 1.0;
    fx.ring.visible = ru > 0 && ru < 1;
    fx.ring.material.color.set(0xffc34a);
    fx.ring.position.set(HN.x, 0.08, HN.z);
    fx.ring.scale.setScalar(1 + easeOut(ru) * 14);
    fx.ring.material.opacity = (1 - clamp01(ru)) * 0.8;
    // golden sparkles around him after it wakes
    const emb = clamp01((t - FLASH) / 0.5) * (1 - ease((t - 56.5) / 1.5));
    fx.embers.visible = emb > 0;
    fx.embers.material.opacity = emb;
    fx.embers.material.color.set(0xffd36a);
    if (emb > 0) {
      const pos2 = fx.embers.geometry.attributes.position, sd = fx.embers.userData.seeds;
      for (let i = 0; i < pos2.count; i++) {
        const s0 = sd[i * 4], s1 = sd[i * 4 + 1], s2 = sd[i * 4 + 2], s3 = sd[i * 4 + 3];
        const ang = s0 * Math.PI * 2 + t * (0.3 + s2 * 0.4), r = 0.6 + s1 * 4.5;
        pos2.setXYZ(i, HN.x + Math.cos(ang) * r, (t * (0.7 + s2 * 1.4) + s3 * 9) % 9, HN.z + Math.sin(ang) * r);
      }
      pos2.needsUpdate = true;
    }
    fx.beam.visible = false;
    fx.sparks.visible = false;

    // fireworks
    const bursts = [[55.0, V(-6, 18, -18), [1.0, 0.45, 0.75]], [55.7, V(7, 21, -14), [1.0, 0.82, 0.35]], [56.5, V(0, 24, -26), [0.45, 0.85, 1.0]]];
    const fp = fx.fire.geometry.attributes.position, fc = fx.fire.geometry.attributes.color, fs = fx.fire.userData.seeds;
    let any = false;
    for (let i = 0; i < fp.count; i++) {
      const [t0, cen, col] = bursts[i % 3];
      const k = (t - t0) / 2.2;
      if (k <= 0 || k >= 1) { fc.setXYZ(i, 0, 0, 0); continue; }
      any = true;
      const th = fs[i * 4] * Math.PI * 2, cz = fs[i * 4 + 1] * 2 - 1, rr = Math.sqrt(1 - cz * cz), d = easeOut(k) * (5 + fs[i * 4 + 2] * 3);
      fp.setXYZ(i, cen.x + Math.cos(th) * rr * d, cen.y + cz * d - 3 * k * k, cen.z + Math.sin(th) * rr * d);
      const f = (1 - k) ** 1.5 * 2.5;
      fc.setXYZ(i, col[0] * f, col[1] * f, col[2] * f);
    }
    fx.fire.visible = any;
    fp.needsUpdate = true; fc.needsUpdate = true;

    // grade
    const dark = t >= 36 && t < 47.9 ? 0.22 * ease((t - 36) / 1.5) * (1 - ease((t - 47.9) / 2)) : 0;
    grade.uniforms.dark.value = dark;
    grade.uniforms.red.value = t > 59 ? 0.12 * ease((t - 59) / 0.8) : 0;
    hemi.color.set(tod.hemiSky);
    bloom.strength = (t >= 42.4 ? 0.4 : 0.3) + 0.25 * burst;
  }

  // ---------------- something far away
  const s = actors.shadow;
  if (s) {
    const on = t >= 58.0;
    s.model.visible = on;
    s.model.position.copy(SH_FAR);
    s.model.scale.setScalar(2.6);
    s.model.rotation.y = 0;
    pose(s, P.loom(t));
    for (const m of s.mats) m.opacity = 0.92;
    const eyes = ease((t - 59.0) / 0.5) * (1 + 0.2 * Math.sin(t * 9));
    s.eyeMat.color.setRGB(8 * eyes, 0.4 * eyes, 0.3 * eyes);
    const pts = fx.smoke, pos = pts.geometry.attributes.position, sd = pts.userData.seeds;
    pts.visible = on;
    pts.material.opacity = 0.7;
    if (on) {
      for (let i = 0; i < pos.count; i++) {
        const s0 = sd[i * 4], s1 = sd[i * 4 + 1], s2 = sd[i * 4 + 2], s3 = sd[i * 4 + 3];
        const ang = s0 * Math.PI * 2 + t * (0.25 + s2 * 0.3), r = 1.2 + s1 * 3.4, y = (t * (0.5 + s3 * 0.8) + s3 * 20) % 15;
        pos.setXYZ(i, SH_FAR.x + Math.cos(ang) * r, Math.max(0.1, y), SH_FAR.z + Math.sin(ang) * r);
      }
      pos.needsUpdate = true;
    }
  }
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'hero') {
    if (t < 11.4) return 'happy';
    if (t < 15) return 'base';
    if (t < 18.4) return 'base';
    if (t < 24.6) return 'sad';
    if (t < 34.5) return 'happy';
    if (t < 38.4) return 'shock';
    if (t < FLASH) return 'cry';
    if (t < 52.0) return 'shock';
    return 'happy';
  }
  if (id === 'npc_stranger') {
    if (t < 18.6) return 'sad';
    if (t < 24.4) return t > 21.0 ? 'cry' : 'sad';
    if (t < 29.2) return 'sad';
    if (t < 35.9) return 'happy';
    if (t < 38.2) return 'shock';
    if (t < FLASH) return 'sad';
    if (t < 52.2) return 'shock';
    return 'happy';
  }
  if (t < 24.8) return 'happy';
  if (t < 29.3) return 'sad';
  if (t < 35.9) return 'happy';
  if (t < 38.2) return 'shock';
  if (t < 47.9) return id === 'npc_pink' ? 'cry' : 'sad';
  if (t < FLASH) return 'base';
  if (t < 52.2) return 'shock';
  return 'happy';
}
