// "Nigeria: The Road to Independence" (34.5 s, true history, blocky soldiers in army uniform)
//  1  incoming: down onto the parade ground, the Union Jack flying (1914)
//  2  the map: North and South slide together into one colony
//  3  the crowd and the leader: "Nigeria must be free!"
//  4  the talks: "No war. They won it with talks."  "Very well. You shall have it."
//  5  midnight, 1 October 1960: the troops on parade        6 the British flag comes down (the officer salutes)
//  7  the green-white-green goes up, fireworks                8 "NIGERIA is FREE!"
//  9  an American soldier walks up: "Welcome, friend!"  "Thank you!" (handshake)
// 10  crane up over the parade: "Happy Independence, Nigeria!"
// Spacing: soldiers stand >= 3.4 apart side by side (arms at +-1.5); rows 3.5 apart.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, V, lerpV, yawTo, lerpAng, shake, pose, mix, P, bez } from '../common/acting.js';

export const DURATION = 34.5;
const HY = 300, PZ = -62;
const R = (x, y, z) => V(x, HY + y, z);            // a point in the conference hall
window.FLASHES = [];

export const CAST = {
  hero: { ph: 0.3 }, npc_green: { ph: 1.0 }, npc_red: { ph: 2.0 }, npc_white: { ph: 0.7 },
  npc_yellow: { ph: 1.4 }, npc_pink: { ph: 2.6 }, npc_orange: { ph: 0.2 }, npc_stranger: { ph: 1.9 },
};
const FREE = 22.8;                                   // the green-white-green reaches the top
const HERO = V(0, 0, -49.5);
const ROW1 = [['npc_yellow', -5.1], ['npc_pink', -1.7], ['npc_orange', 1.7], ['npc_stranger', 5.1]];
const US_END = V(3.64, 0, -46.5);
const BURSTS = [[22.8, -8, 26, -82], [23.6, -12, 25, -16], [24.4, 12, 28, -18], [25.6, 10, 30, -80], [30.0, -6, 32, -84], [31.0, 8, 28, -82]];

const dayShadow = { center: [0, 0, -52], size: 24 };
const nightShadow = { center: [0, 0, -50], size: 22 };
const hallShadow = { center: [0, HY, 0], size: 14 };
export const SHOTS = [
  // 1. incoming! down onto the parade ground, the Union Jack flying
  { start: 0, end: 2.6, tod: 'morning', shadow: dayShadow,
    camera(c, u) { const k = ease(u); c.fov = lerp(60, 46, k);
      c.position.copy(bez(V(70, 95, 40), V(30, 40, -10), V(9, 9.5, -40), k)); c.lookAt(lerpV(V(0, 0, -50), V(0, 13.5, -62), k)); } },
  // 2. the map: North and South become one colony
  { start: 2.6, end: 6.4, room: true, tod: 'morning', shadow: hallShadow,
    camera(c, u) { c.fov = 50; c.position.copy(lerpV(R(0, 9.0, 2.8), R(0, 8.9, 1.8), ease(u))); c.lookAt(R(0, 8.6, -9.5)); } },
  // 3a. the crowd and the leader on the podium (the Union Jack behind)
  { start: 6.4, end: 9.0, tod: 'morning', shadow: dayShadow,
    camera(c, u) { c.fov = 48; c.position.copy(lerpV(V(6.0, 11.5, -33), V(5.0, 10.5, -35), ease(u))); c.lookAt(V(0, 4.2, -53)); } },
  // 3b. "Nigeria must be free!"
  { start: 9.0, end: 11.0, tod: 'morning', shadow: dayShadow,
    camera(c, u, s) { const t = 9 + s; c.fov = 40; c.position.copy(lerpV(V(1.8, 6.6, -46.8), V(1.4, 6.5, -47.6), ease(u))).add(shake(t * 3, t > 9.25 && t < 9.7 ? 0.03 : 0)); c.lookAt(V(0, 5.6, -55.5)); } },
  // 4a. the talks
  { start: 11.0, end: 13.7, room: true, tod: 'morning', shadow: hallShadow,
    camera(c, u) { c.fov = 46; c.position.copy(lerpV(R(9.5, 9.6, 3.6), R(8.6, 9.2, 3.2), ease(u))); c.lookAt(R(0, 4.2, 0)); } },
  // 4b. "Very well. You shall have it."
  { start: 13.7, end: 15.8, room: true, tod: 'morning', shadow: hallShadow,
    camera(c, u) { c.fov = 42; c.position.copy(lerpV(R(2.6, 7.2, 6.4), R(2.4, 7.0, 5.8), ease(u))); c.lookAt(R(0, 4.5, -2.9)); } },
  // 5. midnight, 1 October 1960: the troops on parade
  { start: 15.8, end: 18.7, tod: 'night', shadow: nightShadow,
    camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(10, 12, -20), V(7, 9.5, -27), ease(u))); c.lookAt(V(0, 7, -56)); } },
  // 6. the British flag comes down
  { start: 18.7, end: 20.7, tod: 'night', shadow: nightShadow,
    camera(c, u, s) { const t = 18.7 + s; c.fov = 50; c.position.set(7.5, 4.2, -51); c.lookAt(V(0, lerp(13.5, 6.5, ease(clamp01((t - 18.9) / 1.7))), -61)); } },
  // 7. the green-white-green goes up
  { start: 20.7, end: 23.3, tod: 'night', shadow: nightShadow,
    camera(c, u, s) { const t = 20.7 + s; c.fov = 54; c.position.set(-7.5, 3.2, -50); c.lookAt(V(0, lerp(6.5, 15.5, ease(clamp01((t - 20.8) / 2.0))), -61)); } },
  // 8. "NIGERIA is FREE!"
  { start: 23.3, end: 25.3, tod: 'night', shadow: nightShadow,
    camera(c, u, s) { const t = 23.3 + s; c.fov = 46; c.position.copy(lerpV(V(1.6, 6.0, -57.2), V(1.2, 5.8, -56.4), ease(u))).add(shake(t * 3, 0.02)); c.lookAt(V(0, 5.0, -46)); } },
  // 9a. an American soldier walks up: "Welcome, friend!"
  { start: 25.3, end: 28.5, tod: 'night', shadow: nightShadow,
    camera(c, u) { c.fov = 48; c.position.copy(lerpV(V(-2.6, 6.2, -58.5), V(-1.8, 6.0, -57.5), ease(u))); c.lookAt(V(3.4, 4.4, -47)); } },
  // 9b. "Thank you!" (handshake)
  { start: 28.5, end: 29.9, tod: 'night', shadow: nightShadow,
    camera(c, u) { c.fov = 42; c.position.copy(lerpV(V(1.9, 5.8, -56.5), V(1.9, 5.6, -55.6), ease(u))); c.lookAt(V(1.9, 4.4, -48)); } },
  // 10. crane up over the parade: "Happy Independence, Nigeria!"
  { start: 29.9, end: 34.5, tod: 'night', shadow: nightShadow,
    camera(c, u) { const k = ease(u); c.fov = 50; c.position.copy(lerpV(V(6, 6, -38), V(4, 19, -20), k)); c.lookAt(lerpV(V(0, 8, -56), V(0, 12, -62), k)); } },
];

// ---------------------------------------------------------------- poses
const attention = (t, ph = 0) => ({ ...P.idle(t, ph), Torso: [0, 0, 0], Head: [-2, 0, 0], LeftArm: [0, 0, 4], RightArm: [0, 0, -4] });
const salute = (t, ph = 0) => ({ ...attention(t, ph), RightArm: [-150, -30, 48], Head: [-4, 0, 0] });
const cheer = (t, ph = 0) => { const h = Math.abs(Math.sin(t * 5 + ph));
  return { Torso: [0, 0, 4 * Math.sin(t * 2.5 + ph)], Head: [-10, 0, 0], LeftArm: [-150 + 20 * h, 0, 28], RightArm: [-160 + 20 * h, 0, -22], drop: 0.18 * h }; };
const fist = (t, ph = 0) => ({ ...P.idle(t, ph), Head: [-6, 0, 0], RightArm: [-165 + 8 * Math.sin(t * 6 + ph), 0, -12], LeftArm: [-10, 0, 8] });
const speech = (t) => ({ ...P.idle(t), Torso: [-2, 0, 0], Head: [-6, 0, 3 * Math.sin(t * 2)], RightArm: [-70 + 10 * Math.sin(t * 3), 0, -20], LeftArm: [-30, 0, 14] });
const sitTalk = (t, ph = 0) => ({ ...P.sit(t, ph), Torso: [6, 0, 0], Head: [-2, 0, 0], LeftArm: [-64, 0, -8], RightArm: [-64 + 6 * Math.sin(t * 3 + ph), 0, 8] });
const shake2 = (t) => ({ ...P.idle(t), Head: [-4, 0, 0], RightArm: [-78 + 8 * Math.sin(t * 14), 0, 0], LeftArm: [0, 0, 4] });
const flagSide = (t, ph = 0) => ({ ...attention(t, ph), RightArm: [-24, 0, -6] });
const flagUp = (t, ph = 0) => ({ ...attention(t, ph), Head: [-10, 0, 0], RightArm: [-158 + 10 * Math.sin(t * 3 + ph), 0, -8], LeftArm: [-140, 0, 26] });

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); }
const hideA = (a) => { if (a) a.model.visible = false; };

// ---------------------------------------------------------------- per-frame
export function direct(t, { actors, fx, grade, bloom, hemi, shot }) {
  const hall = !!shot.room, night = shot.tod === 'night', day = !hall && !night;
  fx.hall.visible = hall;
  for (const l of fx.hallLights) l.intensity = hall ? 70 : 0;
  fx.flood[0].intensity = fx.flood[1].intensity = night ? 32 : 0; fx.flood[2].intensity = night ? 18 : 0;
  fx.podium.visible = day;
  grade.uniforms.red.value = 0; grade.uniforms.dark.value = 0;
  bloom.strength = night ? 0.2 : 0.12;

  // ---- the flags on the pole
  const ukY = t < 18.9 ? 18 : lerp(18, 3, ease(clamp01((t - 18.9) / 1.7)));
  fx.bigUK.visible = t < 20.7; fx.bigUK.position.y = ukY;
  fx.bigNG.visible = t >= 20.75; fx.bigNG.position.y = lerp(3, 18, ease(clamp01((t - 20.8) / 2.0)));
  fx.wave(fx.bigUK, t, 1); fx.wave(fx.bigNG, t, 1); fx.wave(fx.hallUK, t, 0.4);

  // ---- the map: North and South slide together (1914)
  const mk = ease(clamp01((t - 3.8) / 0.8));
  fx.mapN.position.set(0, lerp(11.0, 9.0, mk), -9.5); fx.mapS.position.set(0, lerp(7.0, 9.0, mk), -9.49);
  fx.mapLabel.position.y = 5.95;
  const lk = clamp01((t - 4.6) / 0.25); fx.mapLabel.scale.setScalar(Math.max(0.001, lk < 1 ? 0.5 + 0.6 * lk : 1));
  fx.mapLabel.visible = t >= 4.6;
  // the treaty is pushed across the table
  fx.treaty.position.z = lerp(-0.55, 0.7, ease(clamp01((t - 14.6) / 0.6)));

  // ---- the leader
  const L = actors.npc_green;
  if (L) {
    if (hall) place(L, R(0, 1.32, 2.9), Math.PI, sitTalk(t, 1));
    else if (day) place(L, V(0, 1.2, -56), 0, t >= 9.2 && t < 10.9 ? fist(t) : speech(t));
    else place(L, V(7.2, 0, -56.5), -0.6, t >= FREE ? cheer(t, 1) : attention(t, 1));
    L.model.visible = t >= 6.4;
  }
  // ---- the British officer
  const B = actors.npc_red;
  if (B) {
    if (hall) place(B, R(0, 1.32, -2.9), 0, t >= 14.4 && t < 15.2 ? { ...sitTalk(t), RightArm: [-80, 0, 6] } : sitTalk(t, 2));
    else place(B, V(-3.6, 0, -58.6), yawTo(V(-3.6, 0, -58.6), V(0, 0, PZ)) + 0.5, t >= 18.9 && t < 20.7 ? salute(t, 2) : attention(t, 2));
    B.model.visible = hall ? t >= 11 : night;
  }
  // delegates at the table (two of the crowd)
  fx.crowd.forEach((c, i) => {
    if (hall && i < 2) { place(c, R(i ? 3.4 : -3.4, 1.32, 2.9), Math.PI, sitTalk(t, i * 2)); c.model.visible = t >= 11; return; }
    if (day) {
      const k = i % 3, r = Math.floor(i / 3), p = V(-4.2 + k * 4.2 + (r % 2) * 0.8, 0, -49.5 + r * 3.6);
      place(c, p, Math.PI + (k - 1) * -0.12, t >= 9.0 ? cheer(t, i * 0.9) : { ...P.idle(t, i), Head: [-8, 0, 0] });
      c.model.visible = t >= 6.4;
    } else if (night) {
      const col = i % 2, p = V(col ? -12.6 : -10.0, 0, -33.5 - Math.floor(i / 2) * 3.4 - col * 1.7);
      place(c, p, Math.PI / 2 - 0.5, t >= FREE ? cheer(t, i * 0.9) : { ...P.idle(t, i), Head: [-12, 0, 0] });
    } else c.model.visible = false;
  });

  // ---- the troops on parade (night)
  const H = actors.hero;
  if (H) {
    let yaw = Math.PI, p = attention(t);
    if (t >= 18.9 && t < 20.7) p = salute(t);
    else if (t >= 20.8 && t < FREE) p = salute(t);
    else if (t >= FREE && t < 25.4) p = { ...flagUp(t), LeftArm: [-150, 0, 24] };
    else if (t >= 25.4) {
      yaw = lerpAng(Math.PI, Math.PI / 2, ease(clamp01((t - 25.6) / 0.6)));
      p = t >= 28.3 ? shake2(t) : t >= 27.0 ? { ...P.idle(t), Head: [-6, 0, 0] } : flagSide(t);
    }
    place(H, HERO, yaw, p); H.model.visible = night;
    fx.heroFlag.visible = t >= FREE - 0.2 && t < 28.2;
  }
  for (const [id, x] of ROW1) {
    const a = actors[id]; if (!a) continue;
    const ph = CAST[id].ph;
    place(a, V(x, 0, -43), Math.PI, t >= FREE ? cheer(t, ph) : (t >= 18.9 && t < FREE) ? salute(t, ph) : attention(t, ph));
    a.model.visible = night;
  }
  fx.troops.forEach((s, i) => {
    if (i >= 8) {                                      // the two flag bearers
      place(s, V(i === 8 ? -8.6 : 8.6, 0, -43), Math.PI, t >= FREE ? flagUp(t, i) : flagSide(t, i));
    } else {
      const r = Math.floor(i / 4), k = i % 4;
      place(s, V(-5.1 + k * 3.4, 0, -39.5 + r * -0 + r * 3.5), Math.PI, t >= FREE ? cheer(t, i * 0.7) : (t >= 18.9 && t < FREE) ? salute(t, i * 0.7) : attention(t, i));
    }
    s.model.visible = night;
  });
  // ---- the American soldier
  const U = actors.npc_white;
  if (U) {
    const k = clamp01((t - 25.4) / 1.6), walking = t >= 25.4 && t < 27.0;
    const pos = lerpV(V(11.5, 0, -46.5), US_END, k);
    place(U, pos, -Math.PI / 2, walking ? { ...P.walk(t, 0.7, 1.0), LeftArm: [-30, 0, 6] } : t >= 28.3 ? { ...shake2(t), LeftArm: [-30, 0, 6] } : t >= 27.0 ? { ...P.idle(t), Head: [-6, 0, 0], LeftArm: [-30, 0, 6], RightArm: [-40, 0, -10] } : { ...attention(t), LeftArm: [-30, 0, 6] });
    U.model.visible = night && t >= 25.3;
  }
  // hand flags stay upright, whatever the arm does; they wave
  for (const h of fx.held) {
    const arm = h.a.b[h.arm || 'RightArm'];
    h.f.rotation.set(-arm.rotation.x, 0, -arm.rotation.z);
    fx.wave(h.f.userData.flag, t + h.f.id * 0.37, 0.7);
  }
  // town shots only show the town people
  if (hall) for (const s of fx.troops) s.model.visible = false;

  // ---- fireworks
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  let any = false;
  for (let b = 0; b < BURSTS.length; b++) {
    const [t0, bx, by, bz] = BURSTS[b], age = t - t0;
    for (let j = 0; j < 70; j++) {
      const i = b * 70 + j, s = fx.fwSeeds[i];
      if (!night || age < 0 || age > 1.8) { m4.makeScale(0, 0, 0); fx.fw.setMatrixAt(i, m4); continue; }
      any = true;
      const r = 7.5 * s[3] * easeOut(Math.min(1, age / 0.9));
      ps.set(bx + s[0] * r, by + s[1] * r - 1.6 * age * age, bz + s[2] * r);
      const z = Math.max(0, 1 - age / 1.8) * 1.4;
      sc.set(z, z, z); m4.compose(ps, q, sc); fx.fw.setMatrixAt(i, m4);
    }
  }
  fx.fw.instanceMatrix.needsUpdate = true; fx.fw.visible = any;
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (t >= FREE) return 'happy';
  if (id === 'npc_green' && t >= 9.2 && t < 10.9) return 'angry';
  if (id === 'npc_white') return 'happy';
  return 'base';
}
