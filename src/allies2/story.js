// "Side by Side, Part 2: The Iron Fortress" (38.5 s): a MADE-UP war story, not real history.
// The Iron King sends tanks and drones; Nigeria takes cover; with America they charge across the savanna,
// jets bomb the tanks, and at the gate a rocket into the red core brings the whole fortress down. Sunrise: both flags on the rubble.
// Layout: sandbags at z = -2.6, the line at z = 0 facing -z; the fortress keep spans z -135..-121 (front face -121), core at (0, 22, -130).
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, easeIn, V, lerpV, yawTo, lerpAng, shake, pose, P, bez } from '../common/acting.js';

export const DURATION = 38.5;
window.FLASHES = [8.42, 19.0, 25.0, 25.6];

export const CAST = {
  hero: { ph: 0.3 }, npc_red: { ph: 2.0 }, npc_white: { ph: 0.7 },
  npc_yellow: { ph: 1.4 }, npc_pink: { ph: 2.6 }, npc_orange: { ph: 0.2 }, npc_stranger: { ph: 1.9 },
};
// our line: Nigeria (9) and America (4)
const LINE = [['npc_orange', -17.0], ['troop0', -13.6], ['npc_yellow', -10.2], ['troop1', -6.8], ['npc_pink', -3.4], ['hero', 0], ['npc_white', 3.4],
  ['troop2', 6.8], ['npc_stranger', 10.2], ['troop3', 13.6], ['us0', 17.0], ['us1', 20.4], ['us2', 23.8]];
const CHARGE = 13.2, GATE = 20.4, HIT = 25.0, FALL = 25.4, DAWN = 28.6, GZ = -96;
const TANK_X = [-16, 0, 16], TANK_FIRE = [8.2, 8.7, 9.3, 9.8], TANK_BOMB = [19.0, 19.4, 19.8];
const DRONE_X = [-12, -6, 0, 6, 12], DRONE_DOWN = [15.6, 16.2, 16.8, 17.3, 17.8];
const GATE_X = [-10, -6, -2, 2, 6, 10], GATE_DIE = [21.4, 21.7, 22.0, 22.3, 22.6, 22.9];
const runZ = (t) => -7.5 * Math.max(0, t - CHARGE);
const tankZ = (t) => lerp(-118, -70, ease(clamp01((t - 5.2) / 4.3)));
const droneP = (i, t) => { const k = ease(clamp01((t - 5.6 - i * 0.15) / 3.4));
  return V(DRONE_X[i] + Math.sin(t * 1.3 + i) * 0.8, 10 + (i % 2) * 2 + Math.sin(t * 2.1 + i * 2) * 0.4, lerp(-115, -28 - (i % 3) * 3, k)); };
const keepY = (t) => lerp(1, 0.22, easeIn(clamp01((t - FALL) / 2.2)));
const BOOMS = [
  [8.42, -9, 1, -6, 2.2], [8.92, 4, 1, -6.5, 2.2], [9.52, -3, 1, -6, 2.2], [10.02, 11, 1, -6.5, 2.2],
  ...DRONE_DOWN.map((t0, i) => [t0 + 0.6, DRONE_X[i], 0.8, -32 - (i % 3) * 3, 2.0]),
  ...TANK_BOMB.map((t0, i) => [t0, TANK_X[i], 1.5, -70, 4.2]),
  [21.8, -4, 4, -119, 3], [22.6, 6, 5, -119, 3],
  [HIT, 0, 22, -130, 9], [25.6, -19, 20, -128, 5.5], [26.2, 19, 16, -128, 5.5], [26.8, -8, 8, -122, 5], [27.4, 9, 6, -122, 5], [28.0, 0, 3, -120, 6],
];

const sh = (z = -20, s = 34) => ({ center: [0, 0, z], size: s });
export const SHOTS = [
  // 1. incoming! down onto the Iron Fortress
  { start: 0, end: 2.8, tod: 'warstorm', shadow: sh(-120, 40),
    camera(c, u) { const k = ease(u); c.fov = lerp(60, 50, k); c.position.copy(bez(V(40, 70, -20), V(20, 30, -70), V(7, 9, -90), k)); c.lookAt(lerpV(V(0, 0, -110), V(0, 16, -126), k)); } },
  // 2. the Iron King: "Destroy them... ALL!"
  { start: 2.8, end: 5.2, tod: 'warstorm', shadow: sh(-124, 20),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(4, 25, -103), V(3, 25.5, -106), ease(u))); c.lookAt(V(0, 27.5, -123.5)); } },
  // 3. tanks roll out, drones fly
  { start: 5.2, end: 8.0, tod: 'warstorm', shadow: sh(-90, 40),
    camera(c, u, s) { const t = 5.2 + s; c.fov = 52; c.position.copy(lerpV(V(7, 9, -76), V(6, 8.5, -68), ease(u))).add(shake(t * 2, 0.03)); c.lookAt(V(0, 4, tankZ(t) - 10)); } },
  // 4. "Take cover!" (from the side: shells burst in front of the sandbags)
  { start: 8.0, end: 10.4, tod: 'warstorm', shadow: sh(-3, 30),
    camera(c, u, s) { const t = 8 + s; c.fov = 48; c.position.copy(lerpV(V(26, 4.5, -10), V(24, 4.2, -9), ease(u))).add(shake(t * 3, 0.05)); c.lookAt(V(3, 2.6, -2)); } },
  // 5. "Don't worry, friend. We go together!"
  { start: 10.4, end: 12.6, tod: 'warstorm', shadow: sh(0, 12),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(5.2, 4.8, -10.6), V(4.9, 4.8, -9.6), ease(u))); c.lookAt(V(3.4, 4.3, 0)); } },
  // 6. "CHARGE!" over the sandbags
  { start: 12.6, end: 15.0, tod: 'warstorm', shadow: sh(-8, 36),
    camera(c, u) { c.fov = 52; c.position.copy(lerpV(V(20, 5, -26), V(18, 4.6, -28), ease(u))); c.lookAt(V(2, 3, -8)); } },
  // 7. running and firing, drones falling
  { start: 15.0, end: 18.0, tod: 'warstorm', shadow: sh(-30, 40),
    camera(c, u, s) { const t = 15 + s, z = runZ(t); c.fov = 54; c.position.copy(V(-26, 5.5, z - 4)).add(shake(t * 2.5, 0.03)); c.lookAt(V(0, 4.5, z - 6)); } },
  // 8. "Air support... NOW!" jets bomb the tanks
  { start: 18.0, end: 20.4, tod: 'warstorm', shadow: sh(-66, 30),
    camera(c, u, s) { const t = 18 + s; c.fov = 54; c.position.copy(V(-30, 7, -48)).add(shake(t * 3, t > 18.95 ? 0.06 : 0)); c.lookAt(lerpV(V(-4, 9, -62), V(0, 4, -70), ease(u))); } },
  // 9. the gate battle: "Stop them!"
  { start: 20.4, end: 23.0, tod: 'warstorm', shadow: sh(-108, 34),
    camera(c, u, s) { const t = 20.4 + s; c.fov = 52; c.position.copy(lerpV(V(-7, 6, -84), V(-6, 6.4, -87), ease(u))).add(shake(t * 3, 0.03)); c.lookAt(V(0, 10, -120)); } },
  // 10. "Together... FIRE!" the rocket
  { start: 23.0, end: 25.0, tod: 'warstorm', shadow: sh(GZ, 14),
    camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(1.7, 5.0, -106.5), V(1.7, 5.0, -105.5), ease(u))); c.lookAt(V(1.7, 4.6, GZ)); } },
  // 11. BOOM: the core blows and the fortress falls
  { start: 25.0, end: 28.6, tod: 'warstorm', shadow: sh(-124, 40),
    camera(c, u, s) { const t = 25 + s; c.fov = 54; c.position.copy(lerpV(V(-34, 9, -76), V(-36, 10, -72), ease(u))).add(shake(t * 3, 0.1 * Math.max(0, 1 - s / 2.5))); c.lookAt(V(0, 13, -126)); } },
  // 12. sunrise: rubble, both flags go up
  { start: 28.6, end: 31.2, tod: 'battle', shadow: sh(-110, 30),
    camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(7, 4.2, -84), V(6, 4.6, -87), ease(u))); c.lookAt(V(0, 6, -120)); } },
  // 13. "We did it, brother!" "Side by side... always!"
  { start: 31.2, end: 35.0, tod: 'battle', shadow: sh(GZ, 14),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(1.8, 5.0, -108.5), V(1.8, 5.0, -107.4), ease(u))); c.lookAt(V(1.8, 4.3, GZ)); } },
  // 14. crane up: "Follow for Part 3!"
  { start: 35.0, end: 38.5, tod: 'battle', shadow: sh(-104, 34),
    camera(c, u) { const k = ease(u); c.fov = 52; c.position.copy(lerpV(V(4, 6, -84), V(10, 18, -64), k)); c.lookAt(lerpV(V(1, 5, -104), V(0, 4, -114), k)); } },
];

// ---------------------------------------------------------------- poses
const attention = (t, ph = 0) => ({ ...P.idle(t, ph), Torso: [0, 0, 0], Head: [-2, 0, 0], LeftArm: [0, 0, 4], RightArm: [-30, 0, -4] });
const aim = (t, recoil = 0) => ({ Torso: [4, 0, 0], Head: [-2, 0, 0], RightArm: [-90 + recoil * 6, 0, 0], LeftArm: [-86 + recoil * 4, 0, -30], LeftLeg: [-6, 0, 4], RightLeg: [6, 0, -4] });
const runAim = (t, ph, recoil = 0) => { const w = P.walk(t, ph, 2.3); const a = aim(t, recoil); return { ...w, Torso: [10, 0, 0], RightArm: a.RightArm, LeftArm: a.LeftArm }; };
const crouch = (t, ph = 0) => ({ Torso: [18, 0, 0], Head: [-14 + 3 * Math.sin(t * 9 + ph), 0, 0], RightArm: [-60, 0, 0], LeftArm: [-70, 0, -24], LeftLeg: [-70, 0, 0], RightLeg: [-70, 0, 0], drop: 1.2 });
const cheer = (t, ph = 0) => { const h = Math.abs(Math.sin(t * 5 + ph));
  return { Torso: [0, 0, 4 * Math.sin(t * 2.5 + ph)], Head: [-10, 0, 0], LeftArm: [-150 + 20 * h, 0, 28], RightArm: [-160 + 20 * h, 0, -22], drop: 0.2 * h }; };
const flagCheer = (t, ph = 0) => ({ ...cheer(t, ph), LeftArm: [-160 + 10 * Math.sin(t * 3 + ph), 0, 14] });
const shout = (t) => ({ ...P.idle(t), Head: [-8, 0, 0], RightArm: [-120 + 20 * Math.sin(t * 6), 0, -10], LeftArm: [-120 - 20 * Math.sin(t * 6), 0, 10] });
const shakeHands = (t) => ({ ...P.idle(t), Head: [-4, 0, 0], RightArm: [-78 + 8 * Math.sin(t * 14), 0, 0], LeftArm: [-160, 0, 20] });

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); }
const firing = (t, t0, t1, rate, off) => (t >= t0 && t < t1 ? (t - t0 + off) % rate : -1);

// ---------------------------------------------------------------- per-frame
const tmpA = new THREE.Vector3(), tmpD = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0), up = new THREE.Vector3(0, 0, 1);
export function direct(t, { actors, fx, grade, bloom }) {
  fx.field.visible = true; fx.camp.visible = false;
  grade.uniforms.red.value = 0; grade.uniforms.dark.value = 0;
  bloom.strength = 0.22;
  fx.wave(fx.campNG, t, 0.8); fx.wave(fx.plantFlag, t, 0.8); fx.wave(fx.plantUSFlag, t + 0.6, 0.8);
  if (actors.npc_red) actors.npc_red.model.visible = false;   // the Iron King (fx.boss) leads this time

  const shots = [];          // { from, side: 'y'|'r', since, target }
  const fromRifle = (a) => { a.model.updateMatrixWorld(true); return a.rifle.userData.tip.getWorldPosition(new THREE.Vector3()); };

  // ---- the fortress, its core, the King, the rubble
  const ky = keepY(t), fallK = clamp01((t - FALL) / 2.2);
  fx.fort.visible = t < DAWN - 0.6; fx.rubble.visible = t >= DAWN - 0.6;
  fx.keep.scale.y = ky;
  fx.towers.forEach((tw, i) => { tw.rotation.z = (i ? -1 : 1) * 0.5 * easeIn(fallK); tw.position.y = -10 * easeIn(fallK); });
  fx.core.visible = t < HIT + 0.15; fx.core.position.y = 18 * ky;
  fx.coreBall.scale.setScalar(1 + 0.12 * Math.sin(t * 6) + (t > HIT - 0.3 ? (t - HIT + 0.3) * 1.5 : 0));
  fx.coreRing.rotation.set(Math.PI / 2 + 0.3 * Math.sin(t), t * 1.5, 0);
  fx.coreLight.intensity = t < HIT ? 120 + 40 * Math.sin(t * 6) : 0;
  const K = fx.boss; K.model.rotation.order = 'YXZ';
  place(K, V(0, 18 * ky, -123.5), 0, t >= HIT ? { ...P.shocked(t), drop: 0 } : t >= 20.6 ? shout(t) : t >= 3.0 && t < 5.2 ? shout(t) : { ...P.idle(t), RightArm: [-60, 0, -10], LeftArm: [-20, 0, 8] });
  if (t >= FALL) K.model.rotation.x = -1.3 * easeIn(fallK);
  K.model.visible = t < DAWN - 0.6;

  // ---- tanks
  fx.tanks.forEach((tk, i) => {
    tk.visible = t >= 5.2 && t < DAWN;
    tk.position.set(TANK_X[i], 0, tankZ(t)); tk.rotation.set(0, 0, 0);
    const fl = tk.userData.flash; fl.visible = false;
    TANK_FIRE.forEach((tf, k) => { if (k % 3 === i && t >= tf && t < tf + 0.07) fl.visible = true; });
    const wreck = t >= TANK_BOMB[i];
    tk.userData.hull.color.setHex(wreck ? 0x15100d : 0x30333a); tk.userData.dark.color.setHex(wreck ? 0x0c0a08 : 0x1c1e23);
    if (wreck) { const k = easeOut(clamp01((t - TANK_BOMB[i]) / 0.4)); tk.rotation.set(-0.12 * k, 0.3 * k * (i - 1 || 1), 0.16 * k * (i ? 1 : -1)); }
  });

  // ---- drones
  fx.drones.forEach((d, i) => {
    const down = DRONE_DOWN[i];
    let p = droneP(i, Math.min(t, down));
    if (t >= down) { const k = clamp01((t - down) / 0.6); p = V(p.x, lerp(p.y, 0.6, easeIn(k)), p.z - 3 * k); d.rotation.set(k * 2.5, t * 6, k * 1.2); }
    else d.rotation.set(0.12, 0, Math.sin(t * 1.7 + i) * 0.1);
    d.position.copy(p);
    d.visible = t >= 5.6 && t < down + 0.62;
    for (const r of d.userData.rotors) r.rotation.y = t * 40 + i;
    const since = t < down ? (firing(t, 9.0, 10.3, 0.22, i * 0.07) >= 0 ? firing(t, 9.0, 10.3, 0.22, i * 0.07) : firing(t, 13.6, 17.8, 0.24, i * 0.09)) : -1;
    if (since >= 0 && d.visible) shots.push({ from: p.clone().add(V(0, -0.3, 0.9)), side: 'r', since, target: V(DRONE_X[i] * 0.8 + Math.sin(i * 7) * 3, 0.4, t < CHARGE ? -3 : runZ(t) + 2) });
  });

  // ---- the Iron Army at the gate
  const gateAlive = [];
  fx.enemies.forEach((e, i) => {
    e.model.rotation.order = 'YXZ';
    if (i >= GATE_X.length || t < GATE || t >= DAWN - 0.6) { e.model.visible = false; return; }
    const pos = V(GATE_X[i], 0, -116 + (i % 2) * 1.2), die = GATE_DIE[i];
    if (t >= die) { place(e, pos, 0, { ...attention(t), RightArm: [-140, 0, -30], LeftArm: [-140, 0, 30], Head: [-20, 0, 0] }); e.model.rotation.x = -Math.PI / 2 * 0.96 * ease(clamp01((t - die) / 0.45)); return; }
    const since = firing(t, GATE + 0.1, die, 0.34, i * 0.1);
    place(e, pos, 0, aim(t, since >= 0 && since < 0.06 ? 1 : 0));
    gateAlive.push(e);
    if (since >= 0) shots.push({ a: e, side: 'r', since, target: V(GATE_X[i] * 1.4, 2 + (i % 3), GZ) });
  });

  // ---- Nigeria and America
  const crew = { hero: actors.hero, npc_yellow: actors.npc_yellow, npc_pink: actors.npc_pink, npc_orange: actors.npc_orange, npc_stranger: actors.npc_stranger, npc_white: actors.npc_white,
    troop0: fx.troops[0], troop1: fx.troops[1], troop2: fx.troops[2], troop3: fx.troops[3], us0: fx.usTroops[0], us1: fx.usTroops[1], us2: fx.usTroops[2] };
  LINE.forEach(([id, x], k) => {
    const a = crew[id]; if (!a) return;
    a.model.rotation.order = 'YXZ';
    let pos, yaw = Math.PI, p;
    if (t < GATE) {
      const z = runZ(t + k * 0.03 - 0.03 * 6);
      const hop = z < -0.8 && z > -4.4 ? 1.8 * Math.sin(Math.PI * (-0.8 - z) / 3.6) : 0;
      pos = V(x, hop, Math.min(0, z));
      if (t < 8.0) p = attention(t, k);
      else if (t < CHARGE) p = id === 'hero' && t >= 12.6 ? shout(t) : crouch(t, k);
      else {
        const ph = k * 0.9, since = firing(t, 13.6, GATE, 0.16 + (k % 3) * 0.02, k * 0.05);
        p = runAim(t, ph, since >= 0 && since < 0.06 ? 1 : 0);
        const live = fx.drones.map((d, i) => (t < DRONE_DOWN[i] && d.visible ? d.position : null)).filter(Boolean);
        if (since >= 0 && live.length) shots.push({ a, side: 'y', since, target: live[k % live.length].clone() });
      }
    } else {
      pos = V(x, 0, GZ + (k % 2) * 0.8);
      if (t < HIT + 0.2) {
        const since = firing(t, GATE, 23.1, 0.15 + (k % 3) * 0.02, k * 0.05);
        const tgt = gateAlive.length ? gateAlive[k % gateAlive.length].model.position.clone().add(V(0, 3.4, 0)) : V(0, 22, -130);
        yaw = yawTo(pos, tgt);
        p = since >= 0 ? aim(t, since < 0.06 ? 1 : 0) : aim(t, 0);
        if (since >= 0) shots.push({ a, side: 'y', since, target: tgt });
      } else if (t < DAWN) p = { ...P.shocked(t, k), drop: 0 };
      else p = (id === 'hero' || id === 'npc_white') ? flagCheer(t, k) : cheer(t, k * 0.9);
      if (id === 'hero' && t >= 31.0) { const hk = ease(clamp01((t - 31.0) / 0.4)); yaw = lerpAng(Math.PI, Math.PI / 2, hk); p = t < 35 ? shakeHands(t) : flagCheer(t); }
      if (id === 'npc_white' && t >= 31.0) { const hk = ease(clamp01((t - 31.0) / 0.4)); pos = lerpV(pos, V(3.64, 0, GZ), hk); yaw = lerpAng(Math.PI, -Math.PI / 2, hk); p = t < 35 ? shakeHands(t) : flagCheer(t, 1); }
    }
    place(a, pos, yaw, p);
  });
  if (actors.hero) { fx.radio.visible = false; fx.heroFlag.visible = t >= DAWN; actors.hero.rifle.visible = !(t >= 30.9 && t < 35); }
  if (actors.npc_white) { fx.usRadio.visible = false; fx.usFlag.visible = t >= DAWN; actors.npc_white.rifle.visible = !(t >= 30.9 && t < 35); }
  for (const h of fx.held) { const arm = h.a.b[h.arm || 'RightArm']; h.f.rotation.set(-arm.rotation.x, 0, -arm.rotation.z); fx.wave(h.f.userData.flag, t + h.f.id * 0.37, 0.7); }

  // ---- flags on the rubble
  const fk = easeOut(clamp01((t - 28.9) / 0.6));
  fx.plant.visible = fx.plantUS.visible = t >= 28.9;
  fx.plant.position.set(-2.6, lerp(-4, 3.4, fk), -121); fx.plantUS.position.set(2.6, lerp(-4, 3.4, easeOut(clamp01((t - 29.2) / 0.6))), -121);

  // ---- muzzle flashes and tracers
  let ny = 0, nr = 0;
  for (const s of [...Object.values(crew), ...fx.enemies]) if (s?.rifle) s.rifle.userData.flash.visible = false;
  for (const s of shots) {
    let from = s.from;
    if (s.a) { if (!s.a.rifle || !s.a.model.visible) continue; from = fromRifle(s.a); const fl = s.a.rifle.userData.flash; fl.visible = s.since < 0.05; fl.rotation.y = s.since * 40; }
    if (s.since > 0.16) continue;
    tmpD.copy(s.target).sub(from);
    const pos = from.clone().addScaledVector(tmpD, s.since / 0.16);
    q.setFromUnitVectors(up, tmpD.clone().normalize());
    m4.compose(pos, q, sc.set(1, 1, 1));
    if (s.side === 'y' && ny < 120) fx.tracersY.setMatrixAt(ny++, m4);
    else if (s.side === 'r' && nr < 80) fx.tracersR.setMatrixAt(nr++, m4);
  }
  for (let i = ny; i < 120; i++) fx.tracersY.setMatrixAt(i, zero);
  for (let i = nr; i < 80; i++) fx.tracersR.setMatrixAt(i, zero);
  fx.tracersY.instanceMatrix.needsUpdate = fx.tracersR.instanceMatrix.needsUpdate = true;

  // ---- the rocket into the core
  const rk = clamp01((t - 23.9) / (HIT - 23.9));
  fx.rocket.visible = t >= 23.9 && t < HIT;
  if (fx.rocket.visible) { const a = V(1.7, 5.4, GZ - 1.5), b = V(0, 22, -130), mid = V(1, 20, -108);
    fx.rocket.position.copy(bez(a, mid, b, rk)); fx.rocket.lookAt(bez(a, mid, b, Math.min(1, rk + 0.02))); }

  // ---- jets (start 18.2)
  fx.jets.forEach((j, i) => { const k = (t - 18.2 - i * 0.15) / 1.8;
    j.visible = k >= 0 && k <= 1;
    if (j.visible) { j.position.set(-6 + i * 10, lerp(22, 18, k), lerp(60, -180, k)); j.rotation.set(0, Math.PI, i ? -0.15 : 0.15); } });

  // ---- explosions
  let nf = 0, nc = 0, ns = 0, li = 0;
  for (const l of fx.boomLights) l.intensity = 0;
  BOOMS.forEach(([t0, x, y, z, size], b) => {
    const age = t - t0;
    if (age < 0 || age > 3.2) return;
    const r = fx.rand;
    for (let k = 0; k < 14 && age <= 0.75; k++) {
      const o = b * 97 + k * 5, rad = size * (0.25 + 0.75 * easeOut(Math.min(1, age / 0.28)));
      const s = size * (0.35 + 0.2 * r[o]) * Math.max(0, 1 - age / 0.75);
      m4.compose(tmpA.set(x + (r[o + 1] - 0.5) * rad * 1.6, y + r[o + 2] * rad * 1.1, z + (r[o + 3] - 0.5) * rad * 1.6), q.identity(), sc.set(s, s, s));
      if (nf < fx.fire.count) fx.fire.setMatrixAt(nf++, m4);
    }
    for (let k = 0; k < 6 && age < 0.4; k++) {
      const o = b * 97 + 70 + k * 3, s = size * 0.3 * (1 - age / 0.4);
      m4.compose(tmpA.set(x + (r[o] - 0.5) * size * 0.6, y + r[o + 1] * size * 0.5, z + (r[o + 2] - 0.5) * size * 0.6), q.identity(), sc.set(s, s, s));
      if (nc < fx.fireCore.count) fx.fireCore.setMatrixAt(nc++, m4);
    }
    for (let k = 0; k < 10; k++) {
      const o = b * 97 + 40 + k * 3, s = size * (0.26 + 0.16 * r[o]) * Math.sin(Math.PI * Math.min(1, age / 3.2));
      m4.compose(tmpA.set(x + (r[o + 1] - 0.5) * size * (1 + age * 0.4), y + 0.4 * size + age * (1.0 + r[o + 2]) * size * 0.55, z + (r[o + 2] - 0.5) * size * (1 + age * 0.4)), q.identity(), sc.set(s, s, s));
      if (ns < fx.smoke.count) fx.smoke.setMatrixAt(ns++, m4);
    }
    if (age < 0.6 && li < 3) { const l = fx.boomLights[li++]; l.position.set(x, y + 2, z); l.intensity = 260 * size * (1 - age / 0.6); }
  });
  for (let i = nf; i < fx.fire.count; i++) fx.fire.setMatrixAt(i, zero);
  for (let i = nc; i < fx.fireCore.count; i++) fx.fireCore.setMatrixAt(i, zero);
  for (let i = ns; i < fx.smoke.count; i++) fx.smoke.setMatrixAt(i, zero);
  fx.fire.instanceMatrix.needsUpdate = fx.fireCore.instanceMatrix.needsUpdate = fx.smoke.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (t >= DAWN) return 'happy';
  if (t >= HIT) return 'shock';
  if (id === 'hero' && t >= 8.0 && t < 10.4) return 'shock';
  if (t >= 12.6 && t < HIT) return 'angry';
  if (id === 'npc_white') return t >= 10.4 ? 'happy' : 'base';
  return t >= 8.0 ? 'shock' : 'base';
}
