// "The Angel Who Fell": the four archangels and Lucifer. Everything is a pure function of time t.
//  1 the camera dives through the clouds into Heaven        2 the four: Michael, Gabriel, Raphael, Uriel
//  3 Lucifer, the brightest of all                          4 pride: "I will rise above the throne!" his light turns dark
//  5 a third of the angels follow him                       6 war in Heaven: "Who is like God?"
//  7 he falls like lightning, down to the earth             8 Heaven shines again: "Stay humble, and your light will never go out."
// God is never shown: only a great light. Spacing: winged angels stand >= 7 apart.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, easeIn, V, lerpV, yawTo, lerpAng, shake, pose, mix, P, bez, D, wings } from '../common/acting.js';

export const DURATION = 56.5;
const HY = 200;                                   // the platform floor (Heaven is high above the town)
const H = (x, y, z) => V(x, HY + y, z);

// ---------------------------------------------------------------- places
const ROW = { hero: -10.5, npc_pink: -3.5, npc_green: 3.5, npc_yellow: 10.5 };   // the four, at z 4
const ROW_Z = 4;
const DAIS = H(0, 1.2, -16);
const WAR = { hero: H(0, 0, 11), npc_pink: H(-7.5, 0, 7), npc_green: H(7.5, 0, 7), npc_yellow: H(0, 0, 3.5) };
const LUC_WAR = H(0, 0, 18);
const REB = [H(-7, 0, 23.5), H(7, 0, 23.5), H(0, 0, 26.5)];
const CLASH = [35.5, 36.1, 36.7], BEAM = [35.75, 36.4, 37.05], STRIKE = 37.8;
const EDGE = H(0, 2, 31), FALL0 = 38.3, IMPACT_T = 42.3, IMPACT = V(0, 0, 268);
const RISE = 43.6;
window.FLASHES = [23.9, 26.3, ...CLASH, STRIKE, IMPACT_T];

export const CAST = {
  hero: {}, npc_stranger: { ph: 0.6 }, npc_pink: { ph: 1.7 }, npc_green: { ph: 0.4 }, npc_yellow: { ph: 2.3 },
};

const C = V;
const lucFall = (t) => lerpV(EDGE, IMPACT, Math.pow(clamp01((t - FALL0) / (IMPACT_T - FALL0)), 1.7));

export const SHOTS = [
  // 1. through the clouds into Heaven
  { start: 0, end: 6.0, tod: 'heaven', shadow: { center: [0, HY, 0], size: 34 },
    camera(c, u) { const k = ease(u); c.fov = lerp(60, 46, k);
      c.position.copy(bez(H(70, 130, 190), H(36, 40, 90), H(0, 7.5, 30), k));
      c.lookAt(lerpV(H(0, 0, -40), H(0, 3.5, 0), k)); } },
  // 2. the four great angels
  { start: 6.0, end: 14.5, tod: 'heaven', shadow: { center: [0, HY, 4], size: 22 },
    camera(c, u, s) { const t = 6 + s, x = -10.5 + 4.375 * (t - 8.0); c.fov = 42;
      c.position.set(x, HY + 4.2, 14.5).add(shake(s * 0.4, 0.015));
      c.lookAt(x, HY + 4.0, ROW_Z); } },
  // 3. Lucifer, the brightest
  { start: 14.5, end: 20.5, tod: 'heaven', shadow: { center: [0, HY, -16], size: 14 },
    camera(c, u, s) { c.fov = lerp(46, 38, ease(u));
      c.position.copy(lerpV(H(3.0, 1.9, -5.0), H(1.6, 2.6, -8.2), ease(u))).add(shake(s * 0.4, 0.012));
      c.lookAt(0, HY + lerp(5.8, 6.4, u), -16); } },
  // 4. pride
  { start: 20.5, end: 28.0, tod: 'storm', shadow: { center: [0, HY, -16], size: 14 },
    camera(c, u, s) { const t = 20.5 + s; c.fov = lerp(48, 40, ease(u));
      c.position.copy(lerpV(H(0.6, 3.8, -5.5), H(0.3, 4.2, -8.5), ease(u))).add(shake(s * 0.4, 0.012 + flashShake(t)));
      c.lookAt(0, HY + 5.6, -16); } },
  // 5. a third of the angels follow him
  { start: 28.0, end: 31.5, tod: 'storm', shadow: { center: [0, HY, 12], size: 28 },
    camera(c, u, s) { c.fov = 48;
      c.position.copy(lerpV(H(-27, 13, 1), H(-25, 12, 4), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(0, HY + 3, 11); } },
  // 6a. "Who is like God?"
  { start: 31.5, end: 35.0, tod: 'storm', shadow: { center: [0, HY, 12], size: 14 },
    camera(c, u, s) { c.fov = lerp(42, 36, ease(u));
      c.position.copy(lerpV(H(5.6, 3.0, 14.6), H(4.8, 3.2, 14.2), ease(u))).add(shake(s * 0.4, 0.012));
      c.lookAt(0, HY + 4.4, 11.5); } },
  // 6b. war in Heaven (from the side)
  { start: 35.0, end: 38.6, tod: 'storm', shadow: { center: [0, HY, 16], size: 26 },
    camera(c, u, s) { const t = 35 + s; c.fov = 48;
      c.position.copy(lerpV(H(-18, 9.5, 10), H(-16, 9, 13), ease(u))).add(shake(t * 2, 0.015 + flashShake(t)));
      c.lookAt(0, HY + 3.2, lerp(15, 19, ease((s - 2.4) / 1.2))); } },
  // 7a. he falls like lightning
  { start: 38.6, end: 41.9, tod: 'abyss', shadow: { center: [0, 100, 150], size: 30 },
    camera(c, u, s, a) { const t = 38.6 + s, p = lucFall(t); c.fov = 52;
      c.position.copy(p).add(V(9, 1.5, -11)).add(shake(t * 3, 0.03));
      c.lookAt(p.x, p.y + 2.8, p.z); } },
  // 7b. down to the earth
  { start: 41.9, end: 46.4, tod: 'abyss', shadow: { center: [0, 0, 268], size: 18 },
    camera(c, u, s) { const t = 41.9 + s; c.fov = lerp(50, 40, ease((s - 1.6) / 2.5));
      c.position.copy(lerpV(V(15, 3.6, 278), V(11.5, 3.2, 275.5), ease(u))).add(shake(t * 3, 0.015 + 0.5 * Math.max(0, 1 - Math.abs(t - IMPACT_T - 0.1) * 2.5)));
      const ly = lerp(4, 3.4, ease(u)), tg = V(0, ly, 268);
      if (t < IMPACT_T + 0.25) tg.lerp(lucFall(Math.min(t, IMPACT_T)).add(V(0, 2, 0)), 1 - ease((t - IMPACT_T + 0.15) / 0.4));
      c.lookAt(tg); } },
  // 8. Heaven shines again
  { start: 46.4, end: 56.5, tod: 'heaven', shadow: { center: [0, HY, 4], size: 26 },
    camera(c, u, s) { c.fov = 48; const up = ease((s - 4.2) / 5.6);
      c.position.copy(lerpV(H(0, 3.8, 18), H(0, 34, 46), up)).add(shake(s * 0.4, 0.012));
      c.lookAt(lerpV(H(0, 3.8, ROW_Z), H(0, 8, -40), up)); } },
];
function flashShake(t) { return window.FLASHES.reduce((m, f) => Math.max(m, t > f ? 0.2 * Math.max(0, 1 - (t - f) / 0.35) : 0), 0); }

// ---------------------------------------------------------------- poses
const hover = (t, ph = 0) => ({ ...P.idle(t, ph), LeftLeg: [10, 0, 4], RightLeg: [16, 0, -4], LeftArm: [-12, 0, 18], RightArm: [-12, 0, -18] });
const proud = (t) => ({ Torso: [-6, 0, 0], Head: [-14, Math.sin(t * 0.6) * 6, 0], LeftArm: [-10, 0, 30], RightArm: [-10, 0, -30], drop: 0 });
const shout = (t) => ({ Torso: [-10, 0, 0], Head: [-22 + Math.sin(t * 7) * 3, 0, 0], LeftArm: [-150, 0, 40], RightArm: [-150, 0, -40] });
const guard = (t) => ({ Torso: [4, 0, 0], Head: [2, 0, 0], LeftArm: [-30, 0, 18], RightArm: [-40, 0, -14], LeftLeg: [-10, 0, 6], RightLeg: [12, 0, -6], drop: -0.2 });
const swing = (t, th, side = 1) => {
  const k = clamp01((t - (th - 0.3)) / 0.3), rel = clamp01((t - th) / 0.4);
  const wind = { ...guard(t), RightArm: [-160, 0, -40 * side], Torso: [-4, -14 * side, 0] };
  const hit = { ...guard(t), RightArm: [-80, 0, 30 * side], Torso: [10, 18 * side, 0], drop: -0.4 };
  return t < th ? mix(guard(t), wind, ease(k)) : mix(hit, guard(t), ease(rel));
};
const raise = (t) => ({ Torso: [-4, 0, 0], Head: [-16, 0, 0], LeftArm: [-10, 0, 20], RightArm: [-170, 0, -8] });
const blast = (t, tb) => ({ ...P.idle(t), Torso: [6, 0, 0], RightArm: [-95, 0, -4], LeftArm: [-95, 0, 4], drop: -0.1 * Math.max(0, 1 - Math.abs(t - tb) * 3) });

// ---------------------------------------------------------------- per-frame
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const WHITE = new THREE.Color(0xfbf6ea), BLACK = new THREE.Color(0x15101a), GOLDH = new THREE.Color(0xf0c850), DARKH = new THREE.Color(0x1a1016);
const FEATHER = new THREE.Color(0xffffff), CHAR = new THREE.Color(0x2a2228);

// wings and halo on one angel: k = angel wings open, demon = devil wings, halo 0..1, s = size
function setWings(a, t, { k = 1, demon = 0, halo = 1, s = 2.0, rate = 0.55, amp = 16, fold = 0, show = true }) {
  const ag = a.angel;
  ag.visible = show && a.model.visible;
  if (!ag.visible) return;
  ag.position.set(0, 1.9, -0.25);
  ag.scale.setScalar(s);
  for (const n of ['WingL', 'WingR']) { a.wings[n].visible = k > 0.002; a.wings[n].scale.setScalar(Math.max(0.001, k)); }
  if (a.wings.Halo) { a.wings.Halo.visible = halo > 0.002; a.wings.Halo.scale.setScalar(Math.max(0.001, halo) * 1.15); a.wings.Halo.position.set(0, (6.25 - 1.9) / s, 0.25 / s); }
  wings(a, t, { rate, amp, demon, fold });
}

export function direct(t, { actors, fx, grade, bloom, hemi, tod }) {
  const storm = t >= 20.5 && t < 38.6, abyss = t >= 38.6 && t < 46.4;
  const shotHeaven = !abyss;

  // ---------------- the four archangels
  for (const id of ['hero', 'npc_pink', 'npc_green', 'npc_yellow']) {
    const a = actors[id]; if (!a) continue;
    const ph = CAST[id].ph || 0;
    let pos = H(ROW[id], 0, ROW_Z), yaw = 0, p = P.idle(t, ph), lift = 0.25 + 0.12 * Math.sin(t * 1.6 + ph);
    const named = { hero: 8.0, npc_pink: 9.6, npc_green: 11.2, npc_yellow: 12.8 }[id];
    if (t < 20.5) {
      if (t > named - 0.1 && t < named + 1.4) {          // each one shows what they hold when named
        const k = Math.sin(Math.PI * clamp01((t - named + 0.1) / 1.5));
        const show = id === 'npc_pink' ? { LeftArm: [-120, 0, 10] } : { RightArm: [-150, 0, -10] };
        p = mix(p, { ...P.idle(t, ph), ...show, Head: [-8, 0, 0] }, k);
      }
      if (t >= 14.5) yaw = lerpAng(0, Math.PI, 0.0);
    } else if (t < 31.5) {
      p = t > 22.4 ? { ...P.shocked(t, ph), LeftArm: [-30, 0, 20], RightArm: [-30, 0, -20] } : P.idle(t, ph);
      if (t >= 28.0) { yaw = lerpAng(0, yawTo(pos, LUC_WAR), 0.6); p = P.idle(t, ph); }
    } else if (t < 46.4) {
      pos = WAR[id].clone(); yaw = 0; p = P.idle(t, ph);
      if (id === 'hero') {
        p = guard(t);
        if (t > 32.8 && t < 34.9) p = mix(guard(t), raise(t), ease((t - 32.8) / 0.4));          // the sword lights up
        if (t >= 34.0) pos = lerpV(WAR.hero, H(0, 0, 13.6), ease((t - 34.0) / 1.0));
        for (const th of CLASH) if (t > th - 0.32 && t < th + 0.42) p = swing(t, th, th === CLASH[1] ? -1 : 1);
        if (t > STRIKE - 0.35 && t < STRIKE + 0.7) { const k = clamp01((t - STRIKE + 0.35) / 0.35);
          p = mix(mix(guard(t), raise(t), ease(k * 1.4)), { ...guard(t), RightArm: [-90, 0, 0], Torso: [16, 0, 0], drop: -0.5 }, t > STRIKE ? 1 : 0); }
        if (t >= STRIKE + 0.7) p = { ...guard(t), RightArm: [-30, 0, -10] };
      } else {
        const i = { npc_pink: 0, npc_green: 1, npc_yellow: 2 }[id];
        if (t > BEAM[i] - 0.4 && t < BEAM[i] + 0.6) p = blast(t, BEAM[i]);
      }
    } else {
      pos = H(ROW[id], 0, ROW_Z); yaw = 0; p = P.idle(t, ph);
      if (t > 51.0) p = id === 'hero' ? raise(t) : { ...P.idle(t, ph), Head: [-10, 0, 0] };
    }
    a.model.visible = shotHeaven;
    a.model.position.copy(pos); a.model.position.y += lift;
    a.model.rotation.set(0, yaw, 0);
    pose(a, p);
    setWings(a, t + ph, { k: 1, demon: 0, halo: 1, s: 2.0, rate: 0.5, amp: storm ? 22 : 14 });
  }
  if (fx.michaelBlade) fx.michaelBlade.emissiveIntensity = t > 33.0 && t < 46.4 ? 2.2 * ease((t - 33.0) / 0.5) : t > 51 ? 1.4 * ease((t - 51) / 0.5) : 0;
  if (fx.staff) fx.staff.userData.gem.scale.setScalar(1 + 0.15 * Math.sin(t * 3));
  if (fx.flame) { fx.flame.userData.light.intensity = shotHeaven ? 5 + 1.5 * Math.sin(t * 21) : 0; fx.flame.userData.light.distance = 8; fx.flame.userData.flame.scale.set(1 + 0.1 * Math.sin(t * 27), 1.5 + 0.25 * Math.sin(t * 17), 1); }

  // ---------------- Lucifer
  const L = actors.npc_stranger;
  if (L) {
    let pos = DAIS.clone(), yaw = 0, p = proud(t), lift = 0.3 + 0.12 * Math.sin(t * 1.4);
    let k = 1, demon = 0, halo = 1, dark = 0, s = 2.4, show = true, fold = 0, rot = null;
    if (t < 20.5) { p = t > 14.6 ? { ...proud(t), LeftArm: [-20, 0, 60], RightArm: [-20, 0, -60] } : proud(t); }
    else if (t < 28.0) {
      p = proud(t);
      if (t > 22.5 && t < 26.0) p = shout(t);
      dark = ease((t - 25.8) / 1.8); demon = 1.15 * ease((t - 26.0) / 1.0); halo = 1 - ease((t - 26.4) / 0.9);
    } else if (t < 31.5) {
      dark = 1; demon = 1.15; halo = 0;
      const kk = ease((t - 28.3) / 2.0);
      pos = lerpV(DAIS, LUC_WAR, kk); pos.y += 9 * Math.sin(Math.PI * kk);
      yaw = t < 30.3 ? 0 : lerpAng(0, Math.PI, ease((t - 30.3) / 0.6));
      p = t < 30.4 && t > 28.3 ? hover(t) : { ...P.idle(t, 0.6), RightArm: [-30, 0, -10] };
    } else if (t < FALL0) {
      dark = 1; demon = 1.15; halo = 0; pos = LUC_WAR.clone(); yaw = Math.PI;
      p = { ...guard(t), Head: [-4, 0, 0] };
      if (t < 33.4) p = { ...shout(t), RightArm: [-60, 0, -10], LeftArm: [-60, 0, 10] };
      for (const th of CLASH) if (t > th - 0.32 && t < th + 0.42) p = swing(t, th, th === CLASH[1] ? 1 : -1);
      if (t >= STRIKE) {                                   // struck: thrown off the edge
        const kk = clamp01((t - STRIKE) / (FALL0 - STRIKE));
        pos = lerpV(LUC_WAR, EDGE, easeOut(kk)); pos.y += 2.5 * Math.sin(Math.PI * kk);
        p = { LeftArm: [-160, 0, 40], RightArm: [-160, 0, -40], LeftLeg: [-20, 0, 6], RightLeg: [20, 0, -6], Head: [-24, 0, 0] };
        rot = -0.9 * kk;
      }
    } else if (t < IMPACT_T) {                             // falling like lightning
      dark = 1; demon = 1.15; halo = 0; k = 0.8; fold = 0.8; pos = lucFall(t); yaw = Math.PI;
      p = { LeftArm: [-140, 0, 55], RightArm: [-140, 0, -55], LeftLeg: [-10, 0, 6], RightLeg: [10, 0, -6], Head: [-12, 0, 0] };
      rot = -0.15 * Math.sin((t - FALL0) * 2);
    } else {                                               // on the earth: he rises, with four wings
      dark = 1; demon = lerp(0.3, 1.3, ease((t - RISE) / 0.8)); halo = 0; k = lerp(0.35, 0.9, ease((t - RISE) / 0.8));
      pos = IMPACT.clone(); yaw = yawTo(IMPACT, V(11.5, 0, 275.5)); lift = 0;
      p = t < RISE ? P.kneel() : mix(P.kneel(), { ...P.idle(t, 0.6), LeftArm: [-20, 0, 40], RightArm: [-20, 0, -40], Head: [-6, 0, 0] }, ease((t - RISE) / 0.8));
      if (t > 44.6) p = { ...P.idle(t, 0.6), LeftArm: [-20, 0, 40], RightArm: [-60, 0, -20], Head: [4, 0, 0] };
      show = t < 46.4;
    }
    L.model.visible = show;
    L.model.position.copy(pos); L.model.position.y += lift;
    L.model.rotation.set(rot ?? 0, yaw, 0, 'YXZ');
    pose(L, p);
    setWings(L, t, { k, demon, halo, s, rate: dark > 0.5 ? 0.8 : 0.5, amp: dark > 0.5 ? 24 : 14, fold, show });
    // his light turns dark: robe, hair, feathers
    if (L.robe) { L.robe.body.color.copy(WHITE).lerp(BLACK, dark); L.robe.sleeve.color.copy(WHITE).multiplyScalar(0.9).lerp(BLACK, dark); L.robe.body.emissiveIntensity = 0.08 * (1 - dark); }
    if (L.hair) L.hair.color.copy(GOLDH).lerp(DARKH, dark);
    L.angel.traverse((o) => { if (o.material && o.material.name === 'Feather') { o.material.color.copy(FEATHER).lerp(CHAR, dark); o.material.userData.e0 ??= o.material.emissiveIntensity; o.material.emissiveIntensity = o.material.userData.e0 * (1 - dark) * (t < 20.5 ? 1.3 : 1); } });
    L.glow.color.set(dark > 0.5 ? 0xff3030 : 0xfff0c8); L.glow.intensity = t >= IMPACT_T ? 2.5 : 0.9; L.glow.distance = 10;
    fx.lucSword.visible = t >= 31.5 && t < STRIKE + 0.2;
    fx.lucBlade.emissiveIntensity = 1.2;
  }

  // ---------------- the rebel angels
  (fx.rebels || []).forEach((r, i) => {
    const show = t >= 28.0 && t < BEAM[i] + 1.2;
    r.model.visible = show;
    r.angel.visible = show;
    if (!show) return;
    const home = REB[i], from = home.clone().add(V(i === 0 ? -14 : i === 1 ? 14 : 0, 6, 22));
    let pos = lerpV(from, home, ease((t - 28.0) / 1.8)), yaw = Math.PI, p = hover(t, i), rot = 0;
    if (t > 29.8) p = { ...P.idle(t, i), LeftArm: [-30, 0, 20], RightArm: [-30, 0, -20] };
    if (t > 31.6) p = { ...shout(t), Head: [-10, 0, 0] };
    if (t > 33.4) p = { ...P.idle(t, i), RightArm: [-90, 0, -10] };
    if (t >= BEAM[i]) {                                   // struck by the light: thrown off into the clouds
      const kk = clamp01((t - BEAM[i]) / 1.2);
      pos = home.clone().add(V((i - 1) * 8 * kk, 4 * Math.sin(Math.PI * kk * 0.6) - 40 * kk * kk, 26 * kk));
      p = { LeftArm: [-160, 0, 40], RightArm: [-160, 0, -40], Head: [-24, 0, 0] }; rot = -2.2 * kk;
    }
    pos.y += 0.3 + 0.1 * Math.sin(t * 1.5 + i);
    r.model.position.copy(pos);
    r.model.rotation.set(rot, yaw, 0, 'YXZ');
    pose(r, p);
    wings(r, t + i, { rate: 0.8, amp: 24, demon: 1.1 });
  });

  // ---------------- light beams: the three angels strike the rebels
  if (fx.beams) fx.beams.forEach((b, i) => {
    const on = i < 3 && t >= BEAM[i] - 0.05 && t < BEAM[i] + 0.35;
    b.visible = on;
    if (!on) return;
    const src = actors[['npc_pink', 'npc_green', 'npc_yellow'][i]];
    src.model.updateMatrixWorld(true);
    src.b.RightArm.localToWorld(tmp.set(0, -2.2, 0));
    tmp2.copy(REB[i]).add(V(0, 3.4, 0));
    b.position.copy(tmp).lerp(tmp2, 0.5);
    b.quaternion.setFromUnitVectors(V(0, 1, 0), tmp2.clone().sub(tmp).normalize());
    b.scale.set(5, tmp.distanceTo(tmp2), 5);
    b.material.opacity = 0.9 * Math.max(0, 1 - Math.abs(t - BEAM[i] - 0.1) / 0.3);
  });

  // ---------------- his fall: a streak of fire
  const B = fx.beam;
  if (B) {
    const on = t >= FALL0 && t < IMPACT_T;
    B.visible = false;
    if (false) {
      const p0 = lucFall(t), p1 = lucFall(Math.max(FALL0, t - 0.45));
      B.position.copy(p0).lerp(p1, 0.5).add(V(0, 3, 0));
      B.quaternion.setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize());
      B.scale.set(1.3, Math.max(1, p0.distanceTo(p1)), 1.3);
      B.material.color.setRGB(1.8, 0.5, 0.12); B.material.opacity = 0.5;
    }
  }

  // ---------------- the crater
  if (fx.crater) {
    fx.crater.position.copy(IMPACT);
    fx.crater.visible = t >= 41.9 && t < 46.4;
    const k = Math.max(0, 1 - (t - IMPACT_T) / 3);
    fx.crater.userData.ring.material.opacity = 0.35 + 0.6 * k;
    fx.craterLight.intensity = fx.crater.visible ? (t < IMPACT_T ? 18 : 60 * (0.35 + k)) : 0;
  }
  if (fx.fallLight) {
    const falling = t >= 38.6 && t < IMPACT_T, crater = t >= IMPACT_T && t < 46.4;
    fx.fallLight.intensity = falling ? 55 : crater ? 45 : 0;
    if (falling) fx.fallLight.position.copy(lucFall(t)).add(V(5, 4, -7));
    else if (crater) fx.fallLight.position.set(IMPACT.x + 6, 5.5, IMPACT.z + 6);
  }
  // shockwave ring at the impact
  if (fx.ring) {
    const k = (t - IMPACT_T) / 0.9;
    fx.ring.visible = k >= 0 && k < 1;
    fx.ring.position.set(IMPACT.x, 0.2, IMPACT.z); fx.ring.scale.setScalar(2 + 30 * easeOut(k)); fx.ring.material.opacity = 0.9 * (1 - k);
    fx.ring.material.color.set(0xff6a2a);
  }

  // ---------------- particles: sparks at clashes, gold dust in Heaven, embers and smoke on the earth
  const S = fx.sparks;
  if (S) {
    const hits = CLASH.map((th) => [th, H(0, 4.6, 15.8)]).concat([[STRIKE, H(0, 4.2, 16.5)]]);
    const live = hits.filter(([th]) => t >= th && t < th + 0.7);
    const pa = S.geometry.attributes.position, sd = S.userData.seeds;
    for (let i = 0; i < pa.count; i++) {
      const h = live[i % Math.max(1, live.length)];
      if (!h || i >= 110 * live.length) { pa.setXYZ(i, 0, -50, 0); continue; }
      const [th, c0] = h, age = t - th;
      const a1 = sd[i * 4] * Math.PI * 2, a2 = sd[i * 4 + 1] * Math.PI - Math.PI / 2, sp = 6 + sd[i * 4 + 2] * 10;
      pa.setXYZ(i, c0.x + Math.cos(a1) * Math.cos(a2) * sp * age, c0.y + Math.sin(a2) * sp * age - 9 * age * age, c0.z + Math.sin(a1) * Math.cos(a2) * sp * age);
    }
    pa.needsUpdate = true;
    S.material.opacity = 0.85 * live.reduce((m, [th]) => Math.max(m, 1 - (t - th) / 0.7), 0);
    S.material.color.setRGB(1.6, 1.3, 0.8); S.visible = live.length > 0;
  }
  const E = fx.embers;
  if (E) {
    E.visible = true;
    const pa = E.geometry.attributes.position, sd = E.userData.seeds;
    for (let i = 0; i < pa.count; i++) {
      if (abyss) {                                       // embers rising from the crater / trailing the fall
        if (t < IMPACT_T) { const back = sd[i * 4] * 0.8, p = lucFall(Math.max(FALL0, t - back));
          pa.setXYZ(i, p.x + (sd[i * 4 + 1] - 0.5) * 3, p.y + 3 + (sd[i * 4 + 2] - 0.5) * 3, p.z + (sd[i * 4 + 3] - 0.5) * 3); }
        else { const y = (sd[i * 4 + 1] * 9 + (t - IMPACT_T) * (1 + sd[i * 4 + 2] * 2)) % 9;
          pa.setXYZ(i, IMPACT.x + (sd[i * 4] - 0.5) * 16, y, IMPACT.z + (sd[i * 4 + 3] - 0.5) * 16); }
      } else {                                           // gold dust drifting in Heaven
        const y = (sd[i * 4 + 1] * 14 + t * (0.3 + sd[i * 4 + 2] * 0.5)) % 14;
        pa.setXYZ(i, (sd[i * 4] - 0.5) * 50 + Math.sin(t * 0.4 + i) * 0.6, HY + y, (sd[i * 4 + 3] - 0.5) * 50);
      }
    }
    pa.needsUpdate = true;
    E.material.color.set(abyss ? 0xff5a2a : storm ? 0xff9a7a : 0xffd890);
    E.material.opacity = abyss ? 0.95 : 0.7;
  }
  const SM = fx.smoke;
  if (SM) {
    SM.visible = t >= IMPACT_T && t < 46.4;
    if (SM.visible) {
      const pa = SM.geometry.attributes.position, sd = SM.userData.seeds, age = t - IMPACT_T;
      for (let i = 0; i < pa.count; i++) {
        const r = sd[i * 4] * 9 * (0.4 + 0.6 * Math.min(1, age)), a = sd[i * 4 + 1] * Math.PI * 2;
        pa.setXYZ(i, IMPACT.x + Math.cos(a) * r, (sd[i * 4 + 2] * 3 + age * (1.5 + sd[i * 4 + 3] * 2)) % 12, IMPACT.z + Math.sin(a) * r);
      }
      pa.needsUpdate = true; SM.material.opacity = 0.5;
    }
  }

  // ---------------- the light of the throne
  if (fx.heaven) {
    const on = !abyss;
    fx.heaven.visible = !abyss;
    fx.throneLight.intensity = on ? (storm ? 40 : 55) : 0;
    fx.throneHalo.material.opacity = storm ? 0.14 : 0.2;
    for (const r of fx.rays) r.visible = false;
    if (fx.daisFill) fx.daisFill.intensity = t < 28.0 ? 45 : 0;
  }
  if (fx.light) {   // a flash of light at each strike, red at the impact
    const f = window.FLASHES.reduce((m, x) => Math.max(m, t > x ? Math.max(0, 1 - (t - x) / 0.35) : 0), 0);
    fx.light.color.set(abyss ? 0xff4a20 : 0xfff0d0);
    if (abyss) fx.light.position.set(IMPACT.x, 6, IMPACT.z); else fx.light.position.set(0, HY + 6, 15);
    fx.light.intensity = 60 * f; fx.light.distance = 60;
  }
  for (const id of Object.keys(actors)) if (actors[id].glow && id !== 'npc_stranger') { actors[id].glow.intensity = shotHeaven ? 0.4 : 0; actors[id].glow.color.set(0xfff0c8); }
  grade.uniforms.dark.value = storm ? 0.12 : 0;
  grade.uniforms.red.value = abyss ? 0.35 : storm ? 0.12 : 0;
  hemi.color.set(tod.hemiSky);
  bloom.strength = abyss ? 0.35 : storm ? 0.2 : 0.16;
  if (fx.fire) fx.fire.visible = false;
  for (const k of ['sword', 'shield', 'cape']) if (fx[k]) fx[k].visible = false;
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'npc_stranger') {
    if (t < 20.5) return 'happy';
    if (t >= STRIKE && t < IMPACT_T) return 'shock';
    return 'angry';
  }
  if (t < 20.5) return 'happy';
  if (t < 28.0) return t > 22.4 ? 'shock' : 'base';
  if (t < 38.6) return 'angry';
  if (t < 46.4) return 'base';
  return 'happy';
}
