// The script: who stands where, what they do, where the camera is, and the captions.
// Everything is a pure function of time t (seconds) so any frame renders on its own.
//
// Story: in this town everyone has a guardian angel with 2 wings. One guy's angel is tiny,
// and everyone laughs. Nobody knew it had 4 wings: 2 angel, 2 demon.
import * as THREE from 'three';

export const DURATION = 20.0;
const REVEAL = 13.2;       // the flash
const D = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
const back = (x) => { x = clamp01(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; }; // overshoot
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, t) => a.clone().lerp(b, t);
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const noise = (t, s = 1) => Math.sin(t * 13.1 * s) * 0.5 + Math.sin(t * 7.3 * s + 2) * 0.3 + Math.sin(t * 21.7 * s + 5) * 0.2;
const shake = (t, amp) => V(noise(t), noise(t + 3.3), noise(t + 7.7)).multiplyScalar(amp);

// ---------------------------------------------------------------- cast
const HERO_START = V(-6.4, 0, 7), HERO_STOP = V(-6.4, 0, -3);
const CROWD_C = V(-8.4, 0, -14.5);
export const CAST = {
  hero: {},
  npc_red: { pos: V(-7.3, 0, -11.8), chat: -25, phase: 0.0 },
  npc_green: { pos: V(-7.8, 0, -15.2), chat: 10, phase: 1.3 },
  npc_pink: { pos: V(-9.9, 0, -10.6), chat: -50, phase: 2.1 },
  npc_yellow: { pos: V(-8.3, 0, -18.4), chat: 30, phase: 3.4 },
  npc_white: { walk: [V(6.4, 0, -46), V(6.4, 0, 6)], phase: 0.7 },
  npc_orange: { pos: V(9.6, 0, -22), face: V(0, 0, -20), phase: 4.2 },
};
const STREET_CAM = V(6, 3, -14.8);

// ---------------------------------------------------------------- captions
export const CAPTIONS = [
  { start: 0.15, end: 1.2, text: 'in this town,' },
  { start: 1.2, end: 2.4, text: 'EVERYONE' },
  { start: 2.4, end: 3.4, text: 'has an' },
  { start: 3.4, end: 4.6, text: 'ANGEL.' },
  { start: 4.6, end: 6.0, text: 'with 2 wings.' },
  { start: 6.0, end: 7.2, text: 'except him.' },
  { start: 7.2, end: 8.4, text: 'his angel' },
  { start: 8.4, end: 9.6, text: 'was TINY.' },
  { start: 9.6, end: 11.0, text: 'they laughed...' },
  { start: 11.0, end: 12.6, text: 'but nobody knew...' },
  { start: 12.6, end: 13.2, text: 'it had' },
  { start: 13.2, end: 15.8, text: '4 WINGS.', red: true },
  { start: 15.8, end: 17.6, text: 'half angel.' },
  { start: 17.6, end: 20.01, text: 'half DEMON.', red: true },
];

// ---------------------------------------------------------------- shots
export const SHOTS = [
  { start: 0, end: 2.4, shadow: { center: [-4, 0, -6], size: 90 }, // drone over the town
    camera(c, u) { const e = ease(u); c.fov = 52;
      c.position.copy(lerpV(V(10, 44, 62), V(4, 20, 6), e)); c.lookAt(lerpV(V(-2, 0, 6), V(-8, 1, -14), e)); } },
  { start: 2.4, end: 6.0, shadow: { center: [-8, 0, -14], size: 22 }, // the crowd and their angels
    camera(c, u, s) { const e = easeOut(u); c.fov = 46;
      c.position.copy(lerpV(V(7.2, 3.6, -12.6), V(5.4, 3.2, -15.6), e)).add(shake(s * 0.4, 0.03));
      c.lookAt(lerpV(V(-8.4, 4.6, -14.0), V(-8.4, 4.4, -14.8), e)); } },
  { start: 6.0, end: 7.2, shadow: { center: [-6, 0, 2], size: 22 }, // he walks in alone
    camera(c, u, s, a) { const p = a.hero.model.position; c.fov = 46;
      c.position.set(p.x + 2.6, 3.6, p.z - 9.5).add(shake(s * 0.4, 0.04)); c.lookAt(p.x, 3.4, p.z); } },
  { start: 7.2, end: 9.6, shadow: { center: [-6, 0, 0], size: 16 }, // close on the tiny angel
    camera(c, u, s, a) { const p = a.hero.model.position, e = easeOut(u); c.fov = 40;
      c.position.set(p.x + lerp(5.6, 4.6, e), 5.4, p.z - lerp(7.4, 6.2, e)).add(shake(s * 0.4, 0.025));
      c.lookAt(p.x + 0.7, 4.75, p.z); } },
  { start: 9.6, end: 11.0, shadow: { center: [-8, 0, -12], size: 18 }, // they laugh
    camera(c, u, s) { const e = easeOut(u); c.fov = 50;
      c.position.copy(lerpV(V(-2.6, 5.2, -0.8), V(-3.0, 5.0, -2.2), e)).add(shake(s * 0.5, 0.03));
      c.lookAt(V(-8.4, 3.2, -14.4)); } },
  { start: 11.0, end: 12.6, shadow: { center: [-6, 0, -4], size: 16 }, // low angle: something is wrong
    camera(c, u, s) { const e = ease(u); c.fov = 42;
      c.position.copy(lerpV(V(-4.6, 1.3, -13.2), V(-5.3, 1.2, -11.2), e)).add(shake(s, 0.02 + 0.04 * u));
      c.lookAt(V(-6.4, 4.8, -3)); } },
  { start: 12.6, end: 15.8, shadow: { center: [-6, 0, -4], size: 18 }, // the reveal
    camera(c, u, s) { const t = 12.6 + s; c.fov = 50;
      const kick = Math.max(0, 1 - Math.abs(t - REVEAL) * 1.4);
      c.position.copy(lerpV(V(-3.2, 1.0, -17.5), V(-3.8, 0.9, -15.8), easeOut(u))).add(shake(t, 0.03 + 0.28 * kick));
      c.lookAt(V(-6.4, lerp(5.0, 7.0, ease((t - REVEAL) / 1.2)), -3.4).add(shake(t + 9, 0.12 * kick))); } },
  { start: 15.8, end: 20.01, shadow: { center: [-7, 0, -9], size: 22 }, // over his shoulder: they are terrified
    camera(c, u, s) { const e = easeOut(u); c.fov = 50;
      c.position.copy(lerpV(V(0.6, 6.2, 9.0), V(-0.2, 5.6, 7.2), e)).add(shake(s * 0.6, 0.03));
      c.lookAt(lerpV(V(-8.2, 3.2, -15.5), V(-8.4, 3.4, -15.0), e)); } },
];

// ---------------------------------------------------------------- acting helpers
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
  walk: (t, ph = 0) => { const s = Math.sin(t * 2 * Math.PI * 1.15 + ph);
    return { LeftLeg: [s * 32, 0, 0], RightLeg: [-s * 32, 0, 0], LeftArm: [-s * 30, 0, 3], RightArm: [s * 30, 0, -3],
      Torso: [3, s * 4, 0], Head: [-2, -s * 3, 0], drop: Math.abs(Math.cos(t * 2 * Math.PI * 1.15 + ph)) * 0.1 }; },
  sad: (t) => ({ Head: [16, -6, 3], Torso: [5, 0, 0], LeftArm: [2, 0, 2], RightArm: [2, 0, -2], drop: -0.03 }),
  laugh: (t, ph = 0, point = false) => { const h = Math.abs(Math.sin(t * 9 + ph));
    return { Torso: [-6 + h * 8, 0, Math.sin(t * 4.5 + ph) * 3], Head: [-18 + h * 10, 0, Math.sin(t * 4.5 + ph) * 6],
      LeftArm: [-38, 0, 12], RightArm: point ? [-96 + h * 4, -6, -4] : [-38, 0, -12], LeftLeg: [0, 0, 3], RightLeg: [0, 0, -3], drop: -h * 0.06 }; },
  power: (t) => ({ Torso: [-5, 0, 0], Head: [-10, 0, 0], LeftArm: [-8, 0, 24 + noise(t, 2) * 2], RightArm: [-8, 0, -24 - noise(t + 1, 2) * 2],
    LeftLeg: [0, 0, 7], RightLeg: [0, 0, -7], drop: -0.08 }),
  boss: (t) => ({ Torso: [-3, -6, 0], Head: [-8, -14, 8], LeftArm: [-4, 0, 10], RightArm: [-4, 0, -10], LeftLeg: [0, 0, 5], RightLeg: [0, 0, -5],
    drop: Math.sin(t * 2) * 0.02 }),
  shocked: (t, ph = 0) => ({ Torso: [-12, 0, 0], Head: [-16, 0, Math.sin(t * 20 + ph) * 3], LeftArm: [-150, 0, 22], RightArm: [-150, 0, -22],
    LeftLeg: [-12, 0, 6], RightLeg: [10, 0, -6], drop: 0 }),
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

// ---------------------------------------------------------------- the performance
const tmp = new THREE.Vector3();
const GOLD = new THREE.Color(0xffcd5a), RED = new THREE.Color(0xff1a33), SKY = new THREE.Color(0x6474b8), BLOOD = new THREE.Color(0x9a4a6a);

export function direct(t, { actors, fx, hemi, fog, grade, bloom }) {
  const turnToHero = ease((t - 9.2) / 0.5);
  const scared = easeOut((t - REVEAL - 0.1) / 0.45);
  const heroPos = walkPos(t);

  // --- crowd
  for (const id of ['npc_red', 'npc_green', 'npc_pink', 'npc_yellow']) {
    const a = actors[id]; if (!a) continue;
    const c = CAST[id];
    const away = c.pos.clone().sub(HERO_STOP).setY(0).normalize();
    const pos = c.pos.clone().addScaledVector(away, 1.8 * scared);
    pos.y = Math.max(0, Math.sin(Math.PI * clamp01((t - REVEAL - 0.1) / 0.45))) * 0.9;
    a.model.position.copy(pos);
    const chatYaw = yawTo(c.pos, STREET_CAM) + c.chat * D;
    a.model.rotation.y = lerp(chatYaw, yawTo(c.pos, HERO_STOP), turnToHero);
    let p = P.chat(t, c.phase);
    if (t > 9.3) p = mix(p, P.laugh(t, c.phase, id === 'npc_red'), ease((t - 9.3) / 0.35));
    if (t > 12.4) p = mix(p, P.idle(t, c.phase), ease((t - 12.4) / 0.5));   // the laughing stops
    if (t > REVEAL) p = mix(p, P.shocked(t, c.phase), scared);
    pose(a, p);
    // their angels: calm, then they cower behind their owners
    const ag = a.angel;
    ag.scale.setScalar(lerp(1, 0.6, scared));
    ag.position.set(lerp(-1.8, -0.9, scared), lerp(4.6, 3.6, scared) + Math.sin(t * 2 + c.phase) * 0.15, lerp(-0.5, -1.6, scared));
    ag.rotation.y = Math.sin(t * 0.8 + c.phase) * 0.2;
    wings(a, t + c.phase, { rate: lerp(1.6, 5, scared), amp: lerp(20, 32, scared) });
  }

  // --- background people
  const w = actors.npc_white;
  if (w) {
    const c = CAST.npc_white;
    w.model.position.copy(lerpV(c.walk[0], c.walk[1], t / DURATION));
    w.model.rotation.y = yawTo(c.walk[0], c.walk[1]);
    pose(w, P.walk(t, c.phase));
    w.angel.position.set(-1.8, 4.6 + Math.sin(t * 2) * 0.15, -0.5);
    wings(w, t, { rate: 1.7, amp: 20 });
  }
  const o = actors.npc_orange;
  if (o) {
    const c = CAST.npc_orange;
    o.model.position.copy(c.pos);
    o.model.rotation.y = yawTo(c.pos, c.face);
    pose(o, P.chat(t, c.phase));
    o.angel.position.set(-1.8, 4.6 + Math.sin(t * 2 + 1) * 0.15, -0.5);
    wings(o, t + 0.4, { rate: 1.5, amp: 18 });
  }

  // --- the hero
  const h = actors.hero;
  if (h) {
    h.model.position.copy(heroPos);
    const walking = t > 6 && t < 9.1;
    h.model.rotation.y = lerp(Math.PI, yawTo(HERO_STOP, CROWD_C), ease((t - 9.0) / 0.6));
    let p = walking ? P.walk(t) : P.idle(t, 1);
    if (t >= 9.1) p = mix(P.idle(t, 1), P.sad(t), ease((t - 9.1) / 0.5));
    if (t >= 11.2) p = mix(p, mix(P.sad(t), P.power(t), ease((t - 11.2) / 1.4)), 1);
    if (t >= REVEAL) p = P.power(t);
    if (t >= 15.8) p = mix(P.power(t), P.boss(t), ease((t - 15.8) / 0.8));
    pose(h, p);

    // his angel: tiny... until it isn't
    const ag = h.angel;
    const grow = back((t - REVEAL) / 0.8);
    const rise = ease((t - 12.6) / 0.6);
    const jitter = t > 11.6 && t < REVEAL + 0.2 ? shake(t * 3, 0.05 * clamp01((t - 11.6) / 1.2)) : V(0, 0, 0);
    ag.scale.setScalar(lerp(0.32, 2.1, grow) * (1 + 0.15 * rise * (t < REVEAL ? 1 : 0)));
    ag.position.set(lerp(-1.15, 0, grow), lerp(4.85, 6.6, grow) + 0.6 * rise * (1 - grow) + Math.sin(t * 2.6) * lerp(0.08, 0.2, grow), lerp(-0.1, -1.9, grow)).add(jitter);
    ag.rotation.y = 0;
    wings(h, t, { rate: lerp(4.5, 0.9, grow), amp: lerp(26, 18, grow), demon: back((t - REVEAL - 0.05) / 0.9), demonAmp: 12 });
    // the halo burns red, the angel's light turns from white to red
    const heat = ease((t - 11.0) / 1.6);
    h.wings.Halo.traverse((m) => { if (m.material) { m.material.emissive.copy(GOLD).lerp(RED, heat); m.material.color.copy(GOLD).lerp(RED, heat); } });
    h.glow.color.set(0xdfe8ff).lerp(RED, heat);
    h.glow.intensity = lerp(1, 8, heat) * (t > REVEAL ? 2 : 1);
    h.glow.distance = lerp(8, 30, grow);

    // effects around him
    ag.getWorldPosition(tmp);
    fx.light.position.copy(tmp);
    const burst = Math.max(0, 1 - Math.abs(t - REVEAL) * 1.2);
    fx.light.intensity = t > 11 ? lerp(4, 45, ease((t - 12.2) / 1.0)) * (1 + 0.15 * noise(t, 3)) + 160 * burst : 0;
    const ru = (t - REVEAL) / 0.9;
    fx.ring.visible = ru > 0 && ru < 1;
    fx.ring.position.set(heroPos.x, 0.08, heroPos.z);
    fx.ring.scale.setScalar(1 + easeOut(ru) * 16);
    fx.ring.material.opacity = (1 - clamp01(ru)) * 0.9;
    const emb = clamp01((t - 11.0) / 1.5);
    fx.embers.material.opacity = emb;
    fx.embers.visible = emb > 0;
    const pos = fx.embers.geometry.attributes.position;
    const spread = lerp(1.2, 4.5, grow);
    for (let i = 0; i < pos.count; i++) {
      const [s0, s1, s2, s3] = fx.seeds.slice(i * 4, i * 4 + 4);
      const ang = s0 * Math.PI * 2 + t * (0.3 + s2 * 0.4), r = 0.6 + s1 * spread;
      const y = (t * (0.7 + s2 * 1.4) + s3 * 9) % 9;
      pos.setXYZ(i, heroPos.x + Math.cos(ang) * r, y, heroPos.z + Math.sin(ang) * r);
    }
    pos.needsUpdate = true;
    // the whole night turns red
    const red = ease((t - REVEAL) / 0.6);
    grade.uniforms.red.value = 0.22 * red + 0.25 * burst;
    hemi.color.copy(SKY).lerp(BLOOD, 0.45 * red);
    bloom.strength = 0.45 + 0.15 * red + 0.5 * burst;
  }
}

function walkPos(t) {
  const k = clamp01((t - 6.0) / 3.0);
  return lerpV(HERO_START, HERO_STOP, k);
}
