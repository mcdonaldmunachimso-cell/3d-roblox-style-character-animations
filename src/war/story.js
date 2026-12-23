// "The One Who Stood": a short story about life. Everything is a pure function of time t.
//  1 the camera dives from the sky into a small happy town (sunset)      2 a kind, simple man and his neighbours
//  3 night: an army marches in with torches                               4 everyone runs
//  5 "...except one man." "This is my home. I will not run."             6 the captain laughs: "One man? Against all of us?"
//  7 CHARGE: wave after wave, he holds; the captain falls last            8 morning: the army runs away
//  9 the town comes back and cheers: "Life will send you battles. You just have to stand."
// Spacing rule: people side by side stay >= 4 apart; nobody walks through anyone or the camera.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, V, lerpV, yawTo, lerpAng, shake, pose, mix, P, bez, D } from '../common/acting.js';

export const DURATION = 50.5;

// ---------------------------------------------------------------- places (Three.js coords: street along z, x in [-5, 5])
const SPOT = V(6.4, 0, 8.4);                   // in front of his house (the big blue house, front at x 13.5)
const FACE_ST = -Math.PI / 2;
const HERO = V(0, 0, 4);                       // where he stands, in the middle of the street, facing -z
const CAPT = V(0, 0, -6), CAPT_SIDE = V(-6.6, 0, -6);
const COLX = [-2.6, 2.6];
const ROWZ = (r) => -11 - 4.6 * r;
const CONTACT_Z = HERO.z - 3.4;
const CHARGE_T = 28.6, RUN_V = 6.5;
const HIT = (r) => CHARGE_T + (CONTACT_Z - ROWZ(r)) / RUN_V;            // 30.38, 31.09, 31.80, 32.51, 33.21
const LAND = (r, c) => V(c === 0 ? -7.2 : 7.2, 0, -1 - 6 * r);
const CAP_RUN = 33.55, CAP_HIT = 34.25, CAP_LAND = V(-1.6, 0, -6.0);
const FLEE = 36.6;
window.FLASHES = [0, 1, 2, 3, 4].map(HIT).concat([CAP_HIT]);
const HOME = {                                  // where the neighbours stand at the end, around him (>= 4 apart)
  npc_green: V(-4.6, 0, 5.6), npc_pink: V(4.6, 0, 5.6), npc_red: V(-8.8, 0, 7.6),
  npc_yellow: V(8.8, 0, 7.6), npc_white: V(-4.3, 0, 10.0), npc_orange: V(4.3, 0, 10.0),
};
const RUNAWAY = {                               // night: they run away along the sidewalks (one behind another)
  npc_pink: [-4.0, -4], npc_red: [-4.0, -9], npc_orange: [-4.0, -14],
  npc_green: [4.0, -5], npc_yellow: [4.0, -10], npc_white: [4.0, -15],
};

export const CAST = {
  hero: {}, npc_stranger: { ph: 0.6 }, npc_green: { ph: 0.4 }, npc_red: { ph: 4.0 }, npc_pink: { ph: 1.7 },
  npc_yellow: { ph: 2.3 }, npc_white: { ph: 3.1 }, npc_orange: { ph: 1.1 },
};

const C = V;
const march = (t) => -26 * (1 - clamp01((t - 10) / 9));                 // the army's approach

export const SHOTS = [
  // 1. incoming: from high over the town down to him
  { start: 0, end: 3.0, tod: 'sunset', shadow: { center: [0, 0, -10], size: 90 },
    camera(c, u) { const k = ease(u); c.fov = lerp(62, 50, k);
      c.position.copy(bez(C(-34, 88, -70), C(-30, 34, 20), C(-2.6, 5.6, 9.8), k));
      c.lookAt(lerpV(C(4, 0, -20), C(6.4, 4.0, 8.4), ease(Math.min(1, u * 1.15)))); } },
  { start: 3.0, end: 5.6, tod: 'sunset', shadow: { center: [6, 0, 8], size: 16 },
    camera(c, u, s) { c.fov = lerp(50, 42, ease(u));
      c.position.copy(lerpV(C(-2.6, 5.6, 9.8), C(-1.6, 5.2, 9.4), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(6.4, 4.0, 8.4); } },
  // 2. a kind man in a small happy town
  { start: 5.6, end: 10.0, tod: 'sunset', shadow: { center: [2, 0, 2], size: 18 },
    camera(c, u, s) { c.fov = 58;
      c.position.copy(lerpV(C(-8.4, 4.8, 7.8), C(-7.4, 4.9, 7.4), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(4.0, 3.0, 7.4); } },
  // 3. night: an army comes
  { start: 10.0, end: 15.0, tod: 'night', shadow: { center: [0, 0, -18], size: 24 },
    camera(c, u, s) { c.fov = lerp(44, 38, u);
      c.position.copy(lerpV(C(3.8, 1.7, 1.0), C(3.2, 2.1, -1.5), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(0, lerp(3.0, 3.6, u), -28); } },
  // 4. everyone runs
  { start: 15.0, end: 19.0, tod: 'night', shadow: { center: [0, 0, 0], size: 22 },
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(0.0, 6.5, 20.0), C(0.0, 6.8, 21.5), u)).add(shake(s * 0.6, 0.03));
      c.lookAt(0, 2.5, -6); } },
  // 5. "...except one man."
  { start: 19.0, end: 24.8, tod: 'night', shadow: { center: [0, 0, 2], size: 12 },
    camera(c, u, s) { c.fov = lerp(46, 36, ease(u));
      c.position.copy(lerpV(C(1.9, 1.3, -2.2), C(1.1, 1.9, -0.6), ease(u))).add(shake(s * 0.4, 0.012));
      c.lookAt(0, lerp(4.2, 4.8, u), 4); } },
  // 6. the captain laughs
  { start: 24.8, end: 28.4, tod: 'night', shadow: { center: [0, 0, -6], size: 18 },
    camera(c, u, s) { c.fov = lerp(40, 34, u);
      c.position.copy(lerpV(C(4.2, 7.2, 13.0), C(3.8, 7.0, 12.0), u)).add(shake(s * 0.4, 0.012));
      c.lookAt(0, 3.4, -8); } },
  // 7a. the charge (behind him)
  { start: 28.4, end: 30.2, tod: 'night', shadow: { center: [0, 0, -6], size: 22 },
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(3.6, 4.4, 12.5), C(3.0, 4.2, 11.2), u)).add(shake(s * 2, 0.05));
      c.lookAt(0, 3.4, -6); } },
  // 7b. wave after wave (high, from the side)
  { start: 30.2, end: 33.4, tod: 'night', shadow: { center: [0, 0, -6], size: 24 },
    camera(c, u, s) { const t = this.start + s; c.fov = 52;
      c.position.copy(lerpV(C(-6.5, 8.8, 10.5), C(-6.0, 8.2, 9.0), u)).add(shake(t * 2, hitShake(t)));
      c.lookAt(0, 2.4, -1.5); } },
  // 7c. the captain, last of all (high, over his right shoulder)
  { start: 33.4, end: 34.9, tod: 'night', shadow: { center: [-2, 0, 0], size: 18 },
    camera(c, u, s) { const t = this.start + s; c.fov = 50;
      c.position.copy(lerpV(C(4.4, 6.6, 11.0), C(3.8, 6.2, 9.8), ease(u))).add(shake(t * 2, hitShake(t)));
      c.lookAt(-2.4, 2.4, -2.5); } },
  // 7d. he raises his sword
  { start: 34.9, end: 36.2, tod: 'night', shadow: { center: [0, 0, 3], size: 12 },
    camera(c, u, s) { c.fov = 50;
      c.position.copy(lerpV(C(2.6, 2.4, -6.4), C(2.0, 2.6, -5.4), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(0, lerp(5.0, 5.8, ease(u)), 4); } },
  // 8. morning: the army is gone
  { start: 36.2, end: 40.5, tod: 'morning', shadow: { center: [0, 0, -8], size: 30 },
    camera(c, u, s) { c.fov = 48;
      c.position.copy(lerpV(C(2.0, 6.5, 14.0), C(1.4, 7.6, 16.5), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(0, 2.4, -12); } },
  // 9. the town comes back; the camera rises over them
  { start: 40.5, end: 50.5, tod: 'morning', shadow: { center: [0, 0, 6], size: 20 },
    camera(c, u, s) { c.fov = 50; const up = ease((s - 5.0) / 5.0);
      c.position.copy(lerpV(C(0.0, 4.4, -6.2), C(0.0, 22, -17), up)).add(shake(s * 0.4, 0.015 * (1 - up)));
      c.lookAt(lerpV(C(0, 3.8, 6), C(0, 1.0, 5), up)); } },
];
function hitShake(t) {
  return 0.015 + window.FLASHES.reduce((m, f) => Math.max(m, t > f ? 0.22 * Math.max(0, 1 - (t - f) / 0.35) : 0), 0);
}

// ---------------------------------------------------------------- poses
const run = (t, ph = 0, rate = 2.2) => { const s = Math.sin(t * 2 * Math.PI * rate + ph);
  return { LeftLeg: [s * 52, 0, 0], RightLeg: [-s * 52, 0, 0], LeftArm: [-s * 50, 0, 4], RightArm: [s * 50, 0, -4], Torso: [10, s * 5, 0], Head: [-6, 0, 0],
    drop: Math.abs(Math.cos(t * 2 * Math.PI * rate + ph)) * 0.25 }; };
const scared = (t, ph) => ({ ...run(t, ph), LeftArm: [-150, 0, 30 + 15 * Math.sin(t * 12)], RightArm: [-150, 0, -30 - 15 * Math.sin(t * 12)], Head: [-14, 0, 0] });
const breathe = (t) => Math.sin(t * 2.2) * 2;
// the hero, armed: shield up in front, sword ready
const guard = (t) => ({ Torso: [4 + breathe(t), 0, 0], Head: [2, 0, 0], LeftArm: [-62, -12, 18], RightArm: [-38, 0, -14],
  LeftLeg: [-10, 0, 6], RightLeg: [12, 0, -6], drop: -0.25 + Math.sin(t * 2.2) * 0.03 });
const SW_GUARD = 4;   // sword pitch in the hand (90 = straight on from the arm)
// ---------------------------------------------------------------- per-frame
const tmp = new THREE.Vector3();
let sparkBursts = [];

export function direct(t, { actors, fx, grade, bloom, hemi, tod }) {
  for (const id of Object.keys(actors)) if (actors[id].angel) actors[id].angel.visible = false;
  for (const m of fx.heroBeanie || []) m.visible = true;
  const night = t >= 10 && t < 36.2;

  // ---------------- the hero
  const H = actors.hero;
  const armed = t >= 19.0;
  if (H) {
    let pos = SPOT.clone(), yaw = FACE_ST, p = P.idle(t, 1), sw = SW_GUARD;
    H.model.visible = t < 15.0 || t >= 19.0;
    if (t < 5.6) { p = t > 3.3 ? P.wave(t) : P.happy(t, 1); }
    else if (t < 10.0) { p = t > 7.2 && t < 8.6 ? P.wave(t, 1) : P.happy(t, 1); yaw = lerpAng(FACE_ST, -Math.PI * 0.75, 0.5); }
    else if (t >= 19.0) {
      pos = HERO.clone(); yaw = Math.PI; p = guard(t);
      if (t > 22.3 && t < 24.7) p = { ...guard(t), Head: [2 + Math.sin(t * 5) * 3, Math.sin(t * 1.6) * 4, 0] };
      // the battle: a swing at every hit
      const hits = [0, 1, 2, 3, 4].map(HIT).concat([CAP_HIT]);
      for (const th of hits) {
        if (t > th - 0.34 && t < th + 0.45) {
          const k = clamp01((t - (th - 0.32)) / 0.32), rel = clamp01((t - th) / 0.45);
          const wind = { ...guard(t), RightArm: [-155, 0, -42], LeftArm: [-40, -10, 30], Torso: [-4, -16, 0] };
          const hit = { ...guard(t), RightArm: [-70, 0, 42], LeftArm: [-96, -6, 2], Torso: [12, 20, 0], drop: -0.45 };
          p = t < th ? mix(guard(t), wind, ease(k * 1.6)) : mix(hit, guard(t), ease(rel));
          if (t >= th - 0.08 && t < th) p = mix(wind, hit, (t - (th - 0.08)) / 0.08);
          sw = t < th ? lerp(SW_GUARD, 30, k) : lerp(30, SW_GUARD, ease(rel));
        }
      }
      // sword raised: "...gave up."
      if (t > 34.9 && t < 36.2) { const k = ease((t - 34.9) / 0.5); p = mix(guard(t), { ...guard(t), RightArm: [-172, 0, -8], Head: [-14, 0, 0], Torso: [-4, 0, 0] }, k); sw = lerp(SW_GUARD, 92, k); }
      if (t >= 36.2 && t < 40.5) { p = { ...guard(t), LeftArm: [-30, 0, 14], RightArm: [-14, 0, -12], Torso: [8 + Math.sin(t * 3) * 3, 0, 0], Head: [6, 0, 0], drop: -0.1 }; sw = 30; }   // tired, it's over
      if (t >= 40.5) {
        p = { ...P.happy(t, 1), LeftArm: [-30, 0, 14], RightArm: [-14, 0, -12] }; sw = 30;
        if (t > 42.0) { const k = ease((t - 42.0) / 0.5); p = mix(p, { ...P.cheer(t, 1), LeftArm: [-40, 0, 20], RightArm: [-168, 0, -12] }, k); sw = lerp(30, 92, k); }
        if (t > 43.4 && t < 44.6) p = { ...p, Head: [-8 + Math.sin(t * 6) * 3, 0, 0] };
      }
    }
    H.model.position.copy(pos);
    H.model.rotation.y = yaw;
    pose(H, p);
    fx.sword.visible = fx.shield.visible = fx.cape.visible = armed;
    fx.sword.rotation.set(sw * D, 0, 0);   // sw 90: the blade carries on along the arm; smaller: it tips forward
    // the cape moves in the wind
    const cp = fx.cape.geometry.attributes.position, base = fx.cape.userData.base;
    const wind = t >= 28.4 && t < 36.2 ? 1.6 : 1.0;
    for (let i = 0; i < cp.count; i++) {
      const y = base[i * 3 + 1], x = base[i * 3], d = -y / 3.6;
      cp.setZ(i, base[i * 3 + 2] - d * d * (0.55 * wind + 0.25 * Math.sin(t * 3.1 * wind + x * 1.3 + y)));
    }
    cp.needsUpdate = true;
    fx.cape.rotation.x = 0.18;
    // golden light when he raises the sword
    const glow = t > 35.0 && t < 36.2 ? ease((t - 35.0) / 0.5) : 0;
    fx.heroGlow.intensity = 45 * glow;
  }

  // ---------------- the army
  const army = fx.army || [];
  army.forEach((s, i) => {
    const r = Math.floor(i / 2), c = i % 2;
    s.model.visible = t >= 10.0 && t < 40.5;
    if (!s.model.visible) return;
    const ph = i * 0.9;
    let pos = V(COLX[c], 0, ROWZ(r)), yaw = 0, p = P.idle(t, ph), fall = 0, face = 'angry';
    const th = HIT(r);
    if (t < 19.0) { pos.z += march(t); p = { ...P.walk(t, ph * 0.2, 0.9), RightArm: [-18, 0, -4] }; if (s.torch) p.LeftArm = [-50, 0, 8]; }
    else if (t < CHARGE_T) {
      p = { ...P.idle(t, ph), RightArm: [-10, 0, -4] };
      if (s.torch) p.LeftArm = [-50, 0, 8];
      if (t > 26.5 && t < 27.9) { p = { ...P.laugh(t, ph), RightArm: [-20, 0, -4] }; face = 'happy'; }
    } else if (t < th) {
      pos.z += RUN_V * (t - CHARGE_T);
      p = { ...run(t, ph), RightArm: [-165, 0, -10] };
      if (s.torch) p.LeftArm = [-120, 0, 20];
    } else if (t < FLEE) {
      const k = clamp01((t - th) / 0.6), land = LAND(r, c), from = V(COLX[c], 0, CONTACT_Z);
      pos = lerpV(from, land, easeOut(k)); pos.y = 3.2 * Math.sin(Math.PI * k);
      fall = easeOut(k); face = 'shock';
      p = { LeftArm: [-160, 0, 30], RightArm: [-160, 0, -30], LeftLeg: [-20, 0, 6], RightLeg: [14, 0, -6], Head: [-20, 0, 0] };
      if (k >= 1) p = { LeftArm: [-170, 0, 40], RightArm: [-170, 0, -40], LeftLeg: [0, 0, 8], RightLeg: [0, 0, -8], Head: [-10, Math.sin(t * 2 + ph) * 20, 0] };
    } else {
      // morning: up, and away
      const land = LAND(r, c);
      const up = clamp01((t - FLEE) / 0.5);
      fall = 1 - ease(up);
      pos = land.clone();
      face = 'shock';
      p = { LeftArm: [-150, 0, 30], RightArm: [-150, 0, -30], Head: [-10, 0, 0] };
      if (t > FLEE + 0.5) {
        const run0 = FLEE + 0.5 + (i % 3) * 0.12;
        yaw = lerpAng(0, Math.PI, ease((t - (FLEE + 0.5)) / 0.3));
        pos.z -= 8.5 * Math.max(0, t - run0);
        p = scared(t, ph);
      }
    }
    s.model.position.copy(pos);
    s.model.position.y += 0.75 * fall;
    s.model.rotation.set(-fall * Math.PI / 2, yaw, 0, 'YXZ');
    pose(s, p);
    s.spear.visible = t < th + 0.15 || t >= 41;            // he knocks it away
    if (s.torch) {
      s.torch.visible = t < th + 0.15;
      s.torch.userData.light.intensity = night && s.torch.visible ? 32 + 8 * Math.sin(t * 23 + i) + 5 * Math.sin(t * 37 + i * 2) : 0;
      s.torch.userData.flame.scale.set(1 + 0.1 * Math.sin(t * 29 + i), 1.5 + 0.25 * Math.sin(t * 19 + i), 1);
    }
    const F = fx.faces(s.base);
    if (F && s.skin) { const tx = F[face] || F.angry; if (s.skin.map !== tx) { s.skin.map = tx; s.skin.needsUpdate = true; } }
  });

  // ---------------- the captain
  const Cp = actors.npc_stranger;
  if (Cp) {
    Cp.model.visible = t >= 10.0 && t < 40.5;
    let pos = CAPT.clone(), yaw = 0, p = P.idle(t, 0.6), fall = 0;
    if (t < 19.0) { pos.z += march(t); p = { ...P.walk(t, 0.6, 0.9), RightArm: [-30, 0, -6] }; }
    else if (t < 27.2) {
      p = { ...P.idle(t, 0.6), RightArm: [-20, 0, -6] };
      if (t > 25.0 && t < 26.75) p = { ...P.talk(t, 0.6), RightArm: [-90, 0, -6] };            // points at him with the sword
      if (t > 26.75 && t < 27.2) p = { ...P.laugh(t, 0.6), RightArm: [-24, 0, -6] };
    } else if (t < 27.9) {
      const k = ease((t - 27.2) / 0.7); pos = lerpV(CAPT, CAPT_SIDE, k); yaw = lerpAng(0, -Math.PI / 2, Math.sin(Math.PI * k)); p = P.walk(t, 0.6, 1.4);
    } else if (t < CAP_RUN) {
      pos = CAPT_SIDE.clone(); yaw = yawTo(CAPT_SIDE, HERO) * 0.3;
      p = t < 29.0 ? { ...P.idle(t, 0.6), RightArm: [-170, 0, -10], Head: [-12, 0, 0] } : { ...P.idle(t, 0.6), RightArm: [-40, 0, -6] };
    } else if (t < CAP_HIT) {
      const k = (t - CAP_RUN) / (CAP_HIT - CAP_RUN), to = V(-1.3, 0, CONTACT_Z - 0.2);
      pos = lerpV(CAPT_SIDE, to, k); yaw = yawTo(CAPT_SIDE, to); p = { ...run(t, 0.6), RightArm: [-165, 0, -10] };
    } else if (t < FLEE) {
      const k = clamp01((t - CAP_HIT) / 0.65), from = V(-1.3, 0, CONTACT_Z - 0.2);
      pos = lerpV(from, CAP_LAND, easeOut(k)); pos.y = 2.2 * Math.sin(Math.PI * k);
      yaw = yawTo(CAPT_SIDE, from); fall = easeOut(k);
      p = { LeftArm: [-160, 0, 30], RightArm: [-160, 0, -30], LeftLeg: [-20, 0, 6], RightLeg: [14, 0, -6], Head: [-20, 0, 0] };
    } else {
      const up = clamp01((t - FLEE) / 0.5); fall = 1 - ease(up); pos = CAP_LAND.clone(); yaw = yawTo(CAPT_SIDE, V(-1.3, 0, CONTACT_Z));
      p = { LeftArm: [-150, 0, 30], RightArm: [-150, 0, -30] };
      if (t > FLEE + 0.5) { yaw = lerpAng(yaw, Math.PI, ease((t - FLEE - 0.5) / 0.3)); pos.z -= 9 * (t - FLEE - 0.5); p = scared(t, 0.6); }
    }
    Cp.model.position.copy(pos);
    Cp.model.position.y += 0.75 * fall;
    Cp.model.rotation.set(-fall * Math.PI / 2, yaw, 0, 'YXZ');
    pose(Cp, p);
    fx.capSword.visible = t < CAP_HIT + 0.1;
  }

  // ---------------- the neighbours
  for (const id of Object.keys(HOME)) {
    const a = actors[id]; if (!a) continue;
    const ph = CAST[id].ph;
    let pos = null, yaw = 0, p = P.idle(t, ph);
    if (t < 10.0) {
      if (id === 'npc_green') { pos = V(0.5, 0, 5.0); yaw = yawTo(pos, SPOT); p = P.cheer(t, ph); }
      if (id === 'npc_pink') { pos = V(2.0, 0, 10.6); yaw = yawTo(pos, V(0.5, 0, 5.0)); p = P.cheer(t + 0.4, ph); }
      if (id === 'npc_red' || id === 'npc_yellow') {          // two friends walk by on the far sidewalk
        const z0 = id === 'npc_red' ? -9 : -13.8;
        pos = V(-6.6, 0, z0 + 1.6 * (t - 5.6)); yaw = 0; p = P.walk(t, ph);
      }
    } else if (t >= 15.0 && t < 19.0) {                         // they run away
      const [x, z0] = RUNAWAY[id];
      pos = V(x, 0, z0 + 4.2 * (t - 15.0)); yaw = 0; p = scared(t, ph);
    } else if (t >= 40.5) {                                     // they come back
      const home = HOME[id], from = V(home.x, 0, home.z + 18);
      const k = clamp01((t - 40.5 - (ph % 1) * 0.3) / 1.6);
      pos = lerpV(from, home, k); yaw = Math.PI;
      p = k < 1 ? run(t, ph) : P.cheer(t, ph);
      if (k >= 1) yaw = lerpAng(Math.PI, yawTo(home, HERO), 0.6);
      if (id === 'npc_green' && t > 40.9 && t < 41.9 && k >= 1) p = P.talk(t, ph);
    }
    a.model.visible = !!pos;
    if (!pos) continue;
    a.model.position.copy(pos);
    a.model.rotation.y = yaw;
    pose(a, p);
  }

  // ---------------- sparks at every hit
  const S = fx.sparks;
  if (S) {
    const hits = [];
    [0, 1, 2, 3, 4].forEach((r) => { for (const c of [0, 1]) hits.push([HIT(r), V(COLX[c] * 0.55, 3.6, CONTACT_Z + 1.2)]); });
    hits.push([CAP_HIT, V(-0.9, 3.8, CONTACT_Z + 1.0)]);
    const live = hits.filter(([th]) => t >= th && t < th + 0.7);
    const pa = S.geometry.attributes.position, sd = S.userData.seeds;
    for (let i = 0; i < pa.count; i++) {
      const h = live[i % Math.max(1, live.length)];
      if (!h || i >= 90 * live.length) { pa.setXYZ(i, 0, -50, 0); continue; }   // about 90 sparks per hit
      const [th, c0] = h, age = t - th;
      const a1 = sd[i * 4] * Math.PI * 2, a2 = sd[i * 4 + 1] * Math.PI - Math.PI / 2, sp = 6 + sd[i * 4 + 2] * 10;
      pa.setXYZ(i, c0.x + Math.cos(a1) * Math.cos(a2) * sp * age, c0.y + Math.sin(a2) * sp * age - 9 * age * age, c0.z + Math.sin(a1) * Math.cos(a2) * sp * age);
    }
    pa.needsUpdate = true;
    const fresh = live.reduce((m, [th]) => Math.max(m, 1 - (t - th) / 0.7), 0);
    S.material.opacity = fresh * 0.8; S.material.color.setRGB(1.6, 1.2, 0.6); S.visible = live.length > 0;
  }
  // embers in the night air
  const E = fx.embers;
  if (E) {
    E.visible = t >= 19.0 && t < 36.2;
    if (E.visible) {
      const pa = E.geometry.attributes.position, sd = E.userData.seeds;
      for (let i = 0; i < pa.count; i++) {
        const y = (sd[i * 4 + 1] * 12 + t * (0.6 + sd[i * 4 + 2])) % 12;
        pa.setXYZ(i, (sd[i * 4] - 0.5) * 30 + Math.sin(t * 0.7 + i) * 0.5, y, -18 + sd[i * 4 + 3] * 30);
      }
      pa.needsUpdate = true; E.material.opacity = 0.8;
    }
  }
  for (const k of ['ring', 'smoke', 'beam']) if (fx[k]) fx[k].visible = false;
  if (fx.beams) for (const b of fx.beams) b.visible = false;
  if (fx.fire) fx.fire.visible = false;
  if (fx.light) {   // the torches' glow on the street, and a warm flash at each hit
    const f = window.FLASHES.reduce((m, x) => Math.max(m, t > x ? Math.max(0, 1 - (t - x) / 0.3) : 0), 0);
    fx.light.color.set(0xff9a4a); fx.light.position.set(0, 5, 0); fx.light.intensity = night ? 18 * f : 0;
  }
  grade.uniforms.dark.value = night ? 0.15 : 0;
  grade.uniforms.red.value = t >= 28.4 && t < 36.2 ? 0.25 : 0;
  hemi.color.set(tod.hemiSky);
  bloom.strength = t > 35.0 && t < 36.2 ? 0.5 : 0.24;
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'hero') {
    if (t < 19.0) return 'happy';
    if (t < 36.2) return t > 34.9 ? 'happy' : 'angry';
    if (t < 40.5) return 'base';
    return 'happy';
  }
  if (id === 'npc_stranger') {
    if (t > 26.75 && t < 27.2) return 'happy';
    if (t > CAP_HIT - 0.2) return 'shock';
    return 'angry';
  }
  if (t < 10.0) return 'happy';
  if (t < 40.5) return 'shock';
  return 'happy';
}
