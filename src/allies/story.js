// "Side by Side" (37.5 s): a MADE-UP war story on a savanna battlefield, not real history.
// Part 1: the Iron Army (a made-up robot enemy) marches in; Nigeria holds the sandbag line and fires; the robots fall and retreat.
// Part 2: the Iron Army comes back with a giant; Nigeria radios America; jets and US soldiers arrive; side by side they win.
// Layout: Nigeria's sandbag wall runs along x at z = -2.6; soldiers stand at z = 0 facing -z, 3.4 apart.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, V, lerpV, yawTo, lerpAng, shake, pose, mix, P, bez } from '../common/acting.js';

export const DURATION = 37.5;
const HY = 300;
const R = (x, y, z) => V(x, HY + y, z);            // a point in the American camp
window.FLASHES = [7.4, 8.1, 8.9, 29.7, 31.0];

export const CAST = {
  hero: { ph: 0.3 }, npc_red: { ph: 2.0 }, npc_white: { ph: 0.7 },
  npc_yellow: { ph: 1.4 }, npc_pink: { ph: 2.6 }, npc_orange: { ph: 0.2 }, npc_stranger: { ph: 1.9 },
};
const P2 = 15.2;                                     // part 2 starts
const LINE1 = [['troop0', -13.6], ['npc_yellow', -10.2], ['troop1', -6.8], ['npc_pink', -3.4], ['hero', 0], ['npc_orange', 3.4], ['troop2', 6.8], ['npc_stranger', 10.2], ['troop3', 13.6]];
const US_X = { npc_white: 3.4, us0: 17.0, us1: 20.4, us2: 23.8 };
const EX = [-14, -10, -6, -2, 2, 6, 10, 14];
const DIE1 = { 1: 7.4, 5: 7.8, 2: 8.1, 6: 8.5, 3: 8.9 };
const DIE2 = { 0: 24.0, 4: 24.4, 2: 24.9, 6: 25.3, 1: 25.8, 5: 26.3, 3: 26.7, 7: 27.2 };
const BOSS_Z = -78, BOSS_HIT = 29.7;
const BOOMS = [[7.4, -10, 1.2, -44, 2.6], [8.1, -6, 1.2, -43, 2.6], [8.9, 6, 1.2, -45, 2.6], [8.3, 8, 1.0, -3.8, 1.5],
  [23.8, -8, 1, -46, 2.8], [24.6, 6, 1, -45, 2.8], [25.5, -2, 1, -47, 2.8], [26.4, 10, 1, -44, 2.6], [27.0, -12, 1, -45, 2.6],
  [BOSS_HIT, 0, 10.5, BOSS_Z, 6.5], [31.0, 0, 1.5, BOSS_Z - 15, 5]];
const enemyZ = (i, t) => t < P2 ? Math.min(-44, -62 + 4.2 * (t - 2.6)) + (i % 2) * 1.6 : Math.min(-44, -70 + 3.4 * (t - P2)) + (i % 2) * 1.6;

const sh = (z = -20, s = 34) => ({ center: [0, 0, z], size: s });
export const SHOTS = [
  // 1. incoming! down onto Nigeria's sandbag line on the savanna
  { start: 0, end: 2.6, tod: 'battle', shadow: sh(-6, 26),
    camera(c, u) { const k = ease(u); c.fov = lerp(60, 50, k); c.position.copy(bez(V(40, 70, 70), V(14, 24, 30), V(5, 6.5, 9), k)); c.lookAt(lerpV(V(0, 0, -10), V(0, 3.2, -30), k)); } },
  // 2. the Iron Army marches in
  { start: 2.6, end: 5.2, tod: 'battle', shadow: sh(-50, 26),
    camera(c, u, s) { const t = 2.6 + s; c.fov = 50; c.position.copy(lerpV(V(5, 2.2, -27), V(4, 2.4, -29), ease(u))).add(shake(t * 2, 0.02)); c.lookAt(V(0, 4.6, -55)); } },
  // 3. "Hold the line... FIRE!"
  { start: 5.2, end: 6.6, tod: 'battle', shadow: sh(-2, 12),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(1.6, 5.0, -8.6), V(1.2, 4.9, -7.8), ease(u))); c.lookAt(V(0, 4.5, 0)); } },
  // 4a. firing over the sandbags
  { start: 6.6, end: 8.0, tod: 'battle', shadow: sh(-20, 30),
    camera(c, u, s) { const t = 6.6 + s; c.fov = 50; c.position.copy(lerpV(V(-2.4, 5.8, 5.6), V(-2.0, 5.6, 4.6), ease(u))).add(shake(t * 3, 0.03)); c.lookAt(V(2, 3.4, -40)); } },
  // 4b. on the enemy side: robots hit and falling
  { start: 8.0, end: 9.6, tod: 'battle', shadow: sh(-42, 22),
    camera(c, u, s) { const t = 8 + s; c.fov = 50; c.position.copy(lerpV(V(-22, 4.2, -30), V(-21, 4.0, -32), ease(u))).add(shake(t * 3, 0.04)); c.lookAt(V(-3, 3.2, -43)); } },
  // 5. the general: "Retreat! RETREAT!"
  { start: 9.6, end: 11.4, tod: 'battle', shadow: sh(-46, 16),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(2.2, 5.2, -38.4), V(1.8, 5.0, -39.6), ease(u))); c.lookAt(V(0, 4.8, -47)); } },
  // 6a. victory: the flag planted on the sandbags
  { start: 11.4, end: 13.5, tod: 'battle', shadow: sh(-2, 20),
    camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(-1, 2.0, -13), V(0, 2.4, -11.5), ease(u))); c.lookAt(V(3.4, 5.4, 0)); } },
  // 6b. "VICTORY!"
  { start: 13.5, end: 15.2, tod: 'battle', shadow: sh(-2, 12),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(-8.6, 5.0, -8.4), V(-9.0, 5.0, -7.6), ease(u))); c.lookAt(V(-10.2, 4.6, 0)); } },
  // 7. the Iron Army comes back... BIGGER
  { start: 15.2, end: 18.3, tod: 'warstorm', shadow: sh(-40, 46),
    camera(c, u, s) { const t = 15.2 + s; c.fov = 52; c.position.copy(lerpV(V(3, 2.4, 8), V(2.4, 2.6, 5.5), ease(u))).add(shake(t * 2.5, 0.05 * Math.max(0, Math.sin(t * 10.1)))); c.lookAt(V(0, 11, -78)); } },
  // 8. "We need help!" (radio)
  { start: 18.3, end: 19.8, tod: 'warstorm', shadow: sh(-2, 12),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(1.8, 5.0, -8.4), V(1.4, 5.0, -7.6), ease(u))); c.lookAt(V(0, 4.6, 0)); } },
  // 9. the American camp: "America is coming, friend!"
  { start: 19.8, end: 21.6, camp: true, tod: 'warstorm', shadow: { center: [0, HY, 0], size: 14 },
    camera(c, u) { c.fov = 46; c.position.copy(lerpV(R(1.2, 5.0, 9.0), R(1.6, 5.0, 8.0), ease(u))); c.lookAt(R(2.8, 5.0, 2.2)); } },
  // 10. jets roar over; American soldiers run in
  { start: 21.6, end: 23.2, tod: 'warstorm', shadow: sh(-6, 40),
    camera(c, u, s) { const t = 21.6 + s; c.fov = 58; c.position.set(-14, 3.5, -18); const k = clamp01((t - 21.6) / 1.8); c.lookAt(V(-1, lerp(26, 20, k) - 2, lerp(70, -170, Math.min(k, 0.62)))); c.position.add(shake(t * 3, t > 22.0 && t < 22.8 ? 0.06 : 0)); } },
  // 11a. side by side: both lines firing
  { start: 23.2, end: 25.4, tod: 'warstorm', shadow: sh(-20, 40),
    camera(c, u, s) { const t = 23.2 + s; c.fov = 52; c.position.copy(lerpV(V(14, 10, 15), V(11, 8.5, 12), ease(u))).add(shake(t * 3, 0.03)); c.lookAt(V(2, 3, -38)); } },
  // 11b. the commander and the American, firing together
  { start: 25.4, end: 27.6, tod: 'warstorm', shadow: sh(-2, 14),
    camera(c, u, s) { const t = 25.4 + s; c.fov = 46; c.position.copy(lerpV(V(1.9, 4.8, -9.6), V(1.7, 4.8, -8.6), ease(u))).add(shake(t * 3, 0.025)); c.lookAt(V(1.7, 4.4, 0)); } },
  // 12. "Together... FIRE!" the rocket flies at the giant
  { start: 27.6, end: 29.6, tod: 'warstorm', shadow: sh(-30, 50),
    camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(1.7, 8.6, 10.5), V(1.7, 8.8, 9.2), ease(u))); c.lookAt(V(0.5, 7, -60)); } },
  // 13. BOOM: the giant falls
  { start: 29.6, end: 31.0, tod: 'warstorm', shadow: sh(-80, 40),
    camera(c, u, s) { const t = 29.6 + s; c.fov = 52; c.position.copy(V(-24, 6, -44)).add(shake(t * 3, 0.08 * Math.max(0, 1 - s / 0.8))); c.lookAt(V(0, 9, -80)); } },
  // 14a. "And together, they won!"
  { start: 31.0, end: 33.0, tod: 'battle', shadow: sh(-2, 22),
    camera(c, u) { c.fov = 52; c.position.copy(lerpV(V(6, 2.2, -13), V(5, 2.6, -11.5), ease(u))); c.lookAt(V(2, 4.8, 0)); } },
  // 14b. "Brothers forever!" (handshake, both flags)
  { start: 33.0, end: 35.0, tod: 'battle', shadow: sh(0, 12),
    camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(1.8, 5.0, -12.5), V(1.8, 5.0, -11.0), ease(u))); c.lookAt(V(1.8, 4.2, 0)); } },
  // 15. crane up: "Follow for Part 2!"
  { start: 35.0, end: 37.5, tod: 'battle', shadow: sh(-4, 30),
    camera(c, u) { const k = ease(u); c.fov = 52; c.position.copy(lerpV(V(4, 6, -12), V(8, 22, -30), k)); c.lookAt(lerpV(V(1, 4.4, 0), V(1, 2, 4), k)); } },
];

// ---------------------------------------------------------------- poses
const attention = (t, ph = 0) => ({ ...P.idle(t, ph), Torso: [0, 0, 0], Head: [-2, 0, 0], LeftArm: [0, 0, 4], RightArm: [-30, 0, -4] });
const aim = (t, recoil = 0) => ({ Torso: [4, 0, 0], Head: [-2, 0, 0], RightArm: [-90 + recoil * 6, 0, 0], LeftArm: [-86 + recoil * 4, 0, -30], LeftLeg: [-6, 0, 4], RightLeg: [6, 0, -4] });
const cheer = (t, ph = 0) => { const h = Math.abs(Math.sin(t * 5 + ph));
  return { Torso: [0, 0, 4 * Math.sin(t * 2.5 + ph)], Head: [-10, 0, 0], LeftArm: [-150 + 20 * h, 0, 28], RightArm: [-160 + 20 * h, 0, -22], drop: 0.2 * h }; };
const radioPose = (t) => ({ ...P.idle(t), Head: [-4, 0, 14], LeftArm: [-150, 0, -42], RightArm: [-30, 0, -4] });
const shout = (t) => ({ ...P.idle(t), Head: [-8, 0, 0], RightArm: [-30, 0, -4], LeftArm: [-165 + 10 * Math.sin(t * 7), 0, 18] });
const wave2 = (t) => ({ ...P.idle(t), Head: [-6, 0, 0], RightArm: [-170 + 14 * Math.sin(t * 8), 0, -20], LeftArm: [-20, 0, 8] });
const shakeHands = (t) => ({ ...P.idle(t), Head: [-4, 0, 0], RightArm: [-78 + 8 * Math.sin(t * 14), 0, 0], LeftArm: [-160, 0, 20] });
const flagCheer = (t, ph = 0) => ({ ...cheer(t, ph), LeftArm: [-160 + 10 * Math.sin(t * 3 + ph), 0, 14] });

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); }
const firing = (t, t0, t1, rate, off) => t >= t0 && t < t1 ? ((t - t0 + off) % rate) : -1;   // time since this gun's last shot (or -1)

// ---------------------------------------------------------------- per-frame
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpD = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0), up = new THREE.Vector3(0, 0, 1);
export function direct(t, { actors, fx, grade, bloom, shot }) {
  const camp = !!shot.camp;
  fx.field.visible = !camp; fx.camp.visible = camp;
  grade.uniforms.red.value = 0; grade.uniforms.dark.value = 0;
  bloom.strength = 0.22;
  fx.wave(fx.campNG, t, 0.8); fx.wave(fx.campUS, t, 0.8); fx.wave(fx.plantFlag, t, 0.8);
  // the flag goes up on the sandbags after the first win
  fx.plant.visible = t >= 11.6; fx.plant.position.y = lerp(-5, 0, easeOut(clamp01((t - 11.6) / 0.4)));

  const all = [];            // shooters this frame: { a, side: 'y'|'r', since, target }
  const enemiesAlive = [];
  // ---- the Iron Army
  fx.enemies.forEach((e, i) => {
    e.model.rotation.order = 'YXZ';
    const part2 = t >= P2, die = part2 ? DIE2[i] : DIE1[i];
    const z = enemyZ(i, t), pos = V(EX[i], 0, z);
    const marching = part2 ? t < 23.2 : t < 7.0;
    const retreat = !part2 && die === undefined && t >= 9.9;
    if (retreat) {
      const k = t - 9.9; place(e, V(EX[i], 0, -44 - 9 * k + (i % 2) * 1.6), Math.PI, P.walk(t, i, 2.2));
      e.model.visible = t < 11.4;
      return;
    }
    if (die !== undefined && t >= die) {
      const k = clamp01((t - die) / 0.45);
      place(e, pos, 0, { ...attention(t), RightArm: [-140, 0, -30], LeftArm: [-140, 0, 30], Head: [-20, 0, 0] });
      e.model.rotation.x = -Math.PI / 2 * ease(k) * 0.96;
      return;
    }
    const since = firing(t, part2 ? 23.4 : 6.9, part2 ? 27.4 : 9.6, 0.36, i * 0.11);
    place(e, pos, 0, marching ? { ...P.walk(t, i * 0.7, 1.3), RightArm: [-50, 0, 0] } : aim(t, since >= 0 && since < 0.06 ? 1 : 0));
    enemiesAlive.push(e);
    if (since >= 0) all.push({ a: e, side: 'r', since, target: tmpB.set(EX[(i * 3) % 8] * 0.9, 1.4 + (i % 3) * 0.9, -2.6).clone() });
  });
  fx.enemies.forEach((e) => { if (t < 2.6) e.model.visible = false; if (camp) e.model.visible = false; });
  // the general
  const G = actors.npc_red;
  if (G) {
    if (t < 9.9) place(G, V(0, 0, enemyZ(0, t) - 4), 0, t >= 9.6 ? shout(t) : t >= 7.0 ? { ...P.idle(t), Head: [-4, 0, 0], RightArm: [-40, 0, 0] } : { ...P.walk(t, 2, 1.3), RightArm: [-50, 0, 0] });
    else place(G, V(0, 0, -48 - 10 * (t - 9.9)), lerpAng(0, Math.PI, clamp01((t - 9.9) / 0.25)), P.walk(t, 2, 2.4));
    G.model.visible = t >= 2.6 && t < 11.4;
  }
  // the giant
  const B = fx.boss;
  B.model.rotation.order = 'YXZ';
  const bz = lerp(-92, BOSS_Z, clamp01((t - 15.4) / 3.6));
  place(B, V(0, 0, bz), 0, t < 19 ? P.walk(t, 0.5, 0.7) : { ...P.idle(t), RightArm: [-70, 0, -10], LeftArm: [-70, 0, 10], Head: [-6, 0, 0] });
  if (t >= BOSS_HIT) { const k = clamp01((t - BOSS_HIT - 0.1) / 1.2); B.model.rotation.x = -Math.PI / 2 * k * k * 0.97; }
  B.model.visible = t >= P2 && !camp;

  // ---- Nigeria's line (and America's, in part 2)
  const nig = { hero: actors.hero, npc_yellow: actors.npc_yellow, npc_pink: actors.npc_pink, npc_orange: actors.npc_orange, npc_stranger: actors.npc_stranger,
    troop0: fx.troops[0], troop1: fx.troops[1], troop2: fx.troops[2], troop3: fx.troops[3] };
  const win1 = t >= 9.9 && t < P2, win2 = t >= 31.0;
  LINE1.forEach(([id, x0], k) => {
    const a = nig[id]; if (!a) return;
    const x = t >= P2 && id === 'npc_orange' ? -17.0 : x0;
    const pos = V(x, 0, 0);
    const since = firing(t, 6.6, 9.6, 0.15 + (k % 3) * 0.02, k * 0.05) >= 0 ? firing(t, 6.6, 9.6, 0.15 + (k % 3) * 0.02, k * 0.05) : firing(t, 23.2, 27.4, 0.14 + (k % 3) * 0.02, k * 0.05);
    const tgt = enemiesAlive.length ? enemiesAlive[(k * 3) % enemiesAlive.length].model.position.clone().add(V(0, 3.4, 0)) : V(0, 10.5, BOSS_Z);
    let yaw = Math.PI, p = attention(t, k);
    if (since >= 0) { yaw = yawTo(pos, tgt); p = aim(t, since < 0.06 ? 1 : 0); all.push({ a, side: 'y', since, target: tgt }); }
    else if ((t >= 5.2 && t < 6.6) || (t >= 27.6 && t < 29.6)) { p = aim(t, 0); }
    else if (win1 || win2) p = id === 'hero' && win2 ? flagCheer(t, k) : cheer(t, k * 0.9);
    if (id === 'hero') {
      if (t >= 18.3 && t < 19.8) p = radioPose(t);
      if (t >= 33.0) { yaw = lerpAng(Math.PI, Math.PI / 2, ease(clamp01((t - 32.8) / 0.4))); p = t < 35 ? shakeHands(t) : flagCheer(t); }
    }
    place(a, pos, yaw, p);
    a.model.visible = !camp;
  });
  // America
  const usNow = (id, x) => {
    const a = id === 'npc_white' ? actors.npc_white : fx.usTroops[+id.slice(2)];
    if (!a) return;
    if (camp) { if (id === 'npc_white') place(a, R(2.8, 0, 2.2), 0.15, radioPose(t)); else a.model.visible = false; return; }
    if (t < 21.6) { a.model.visible = false; return; }
    const k = clamp01((t - 21.6) / 1.5), pos = V(lerp(x + 36, x, k), 0, lerp(6, 0, k));
    const since = firing(t, 23.2, 27.4, 0.13 + x * 0.001, x * 0.013);
    const tgt = enemiesAlive.length ? enemiesAlive[Math.round(x) % enemiesAlive.length].model.position.clone().add(V(0, 3.4, 0)) : V(0, 10.5, BOSS_Z);
    let yaw = -Math.PI / 2, p = P.walk(t, x, 2.2);
    if (k >= 1) { yaw = Math.PI; p = win2 ? (id === 'npc_white' ? flagCheer(t, 1) : cheer(t, x)) : attention(t, x); }
    if (since >= 0) { yaw = yawTo(pos, tgt); p = aim(t, since < 0.06 ? 1 : 0); all.push({ a, side: 'y', since, target: tgt }); }
    if (t >= 27.6 && t < 29.6) p = aim(t, 0);
    if (id === 'npc_white' && t >= 32.8) {
      const hk = ease(clamp01((t - 32.8) / 0.4));
      place(a, lerpV(V(3.4, 0, 0), V(3.64, 0, 0), hk), lerpAng(Math.PI, -Math.PI / 2, hk), t < 35 ? shakeHands(t) : flagCheer(t, 1));
      return;
    }
    place(a, pos, yaw, p);
  };
  for (const [id, x] of Object.entries(US_X)) usNow(id, x);

  // props in hands
  if (actors.hero) { fx.radio.visible = t >= 18.3 && t < 19.8; fx.heroFlag.visible = t >= 31.0; actors.hero.rifle.visible = !(t >= 32.9 && t < 35); }
  if (actors.npc_white) { fx.usRadio.visible = camp; fx.usFlag.visible = t >= 31.0; actors.npc_white.rifle.visible = !(t >= 32.9 && t < 35) && !camp; }
  for (const h of fx.held) { const arm = h.a.b[h.arm || 'RightArm']; h.f.rotation.set(-arm.rotation.x, 0, -arm.rotation.z); fx.wave(h.f.userData.flag, t + h.f.id * 0.37, 0.7); }

  // ---- muzzle flashes and tracers
  let ny = 0, nr = 0;
  for (const s of [...Object.values(nig), ...fx.enemies, actors.npc_white, ...fx.usTroops]) if (s?.rifle) s.rifle.userData.flash.visible = false;
  for (const s of all) {
    if (!s.a.rifle || !s.a.model.visible) continue;
    s.a.model.updateMatrixWorld(true);
    const fl = s.a.rifle.userData.flash;
    fl.visible = s.since < 0.05; fl.rotation.y = s.since * 40;
    if (s.since > 0.16) continue;
    s.a.rifle.userData.tip.getWorldPosition(tmpA);
    const f = s.since / 0.16;
    tmpD.copy(s.target).sub(tmpA);
    const pos = tmpA.clone().addScaledVector(tmpD, f);
    q.setFromUnitVectors(up, tmpD.clone().normalize());
    m4.compose(pos, q, sc.set(1, 1, 1));
    if (s.side === 'y' && ny < 120) fx.tracersY.setMatrixAt(ny++, m4);
    else if (s.side === 'r' && nr < 80) fx.tracersR.setMatrixAt(nr++, m4);
  }
  for (let i = ny; i < 120; i++) fx.tracersY.setMatrixAt(i, zero);
  for (let i = nr; i < 80; i++) fx.tracersR.setMatrixAt(i, zero);
  fx.tracersY.instanceMatrix.needsUpdate = fx.tracersR.instanceMatrix.needsUpdate = true;

  // ---- the rocket
  const rk = clamp01((t - 28.6) / 1.1);
  fx.rocket.visible = t >= 28.6 && t < BOSS_HIT && !camp;
  if (fx.rocket.visible) { const a = V(1.7, 4.6, -3), b = V(0, 10.5, BOSS_Z), mid = V(1, 9, -40);
    fx.rocket.position.copy(bez(a, mid, b, rk)); fx.rocket.lookAt(bez(a, mid, b, Math.min(1, rk + 0.02))); }

  // ---- jets
  fx.jets.forEach((j, i) => { const k = (t - 21.6 - i * 0.15) / 1.8;
    j.visible = k >= 0 && k <= 1 && !camp;
    if (j.visible) { j.position.set(-5 + i * 9, lerp(26, 20, k), lerp(70, -170, k)); j.rotation.set(0, Math.PI, i ? -0.15 : 0.15); } });

  // ---- explosions: fireballs, hot cores, rising smoke; the nearest ones light the field
  let nf = 0, nc = 0, ns = 0, li = 0;
  for (const l of fx.boomLights) l.intensity = 0;
  BOOMS.forEach(([t0, x, y, z, size], b) => {
    const age = t - t0;
    if (age < 0 || age > 3.2 || camp) return;
    for (let k = 0; k < 14; k++) {
      const r = fx.rand, o = b * 97 + k * 5;
      if (age > 0.75) break;
      const rad = size * (0.25 + 0.75 * easeOut(Math.min(1, age / 0.28)));
      const s = size * (0.35 + 0.2 * r[o]) * Math.max(0, 1 - age / 0.75);
      m4.compose(tmpA.set(x + (r[o + 1] - 0.5) * rad * 1.6, y + r[o + 2] * rad * 1.1, z + (r[o + 3] - 0.5) * rad * 1.6), q.identity(), sc.set(s, s, s));
      fx.fire.setMatrixAt(nf++, m4);
    }
    for (let k = 0; k < 6 && age < 0.4; k++) {
      const r = fx.rand, o = b * 97 + 70 + k * 3, s = size * 0.3 * (1 - age / 0.4);
      m4.compose(tmpA.set(x + (r[o] - 0.5) * size * 0.6, y + r[o + 1] * size * 0.5, z + (r[o + 2] - 0.5) * size * 0.6), q.identity(), sc.set(s, s, s));
      fx.fireCore.setMatrixAt(nc++, m4);
    }
    for (let k = 0; k < 10; k++) {
      const r = fx.rand, o = b * 97 + 40 + k * 3;
      const s = size * (0.26 + 0.16 * r[o]) * Math.sin(Math.PI * Math.min(1, age / 3.2));
      m4.compose(tmpA.set(x + (r[o + 1] - 0.5) * size * (1 + age * 0.4), y + 0.4 * size + age * (1.0 + r[o + 2]) * size * 0.55, z + (r[o + 2] - 0.5) * size * (1 + age * 0.4)), q.identity(), sc.set(s, s, s));
      fx.smoke.setMatrixAt(ns++, m4);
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
  const fight = (t >= 5.2 && t < 9.9) || (t >= 23.2 && t < 29.7);
  if (id === 'npc_red') return t >= 9.6 ? 'shock' : 'angry';
  if (id === 'hero' && t >= P2 && t < 19.8) return 'shock';
  if (fight) return 'angry';
  if ((t >= 9.9 && t < P2) || t >= 31.0) return 'happy';
  if (id === 'npc_white') return 'happy';
  return 'base';
}
