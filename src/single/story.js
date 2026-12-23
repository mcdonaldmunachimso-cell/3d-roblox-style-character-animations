// "Single in This Town" (funny): everybody in town has a girlfriend or boyfriend — even grandma and grandpa — except me.
//  1 incoming: the camera dives into the town at night, couples everywhere, hearts      2 "...except ME." (deadpan, BOOM)
//  3 the block party                       4 me in the house, studying           5 Jay: "Bro! Come to the party!" "I can't. I'm working."
//  6 "Life was not easy." (face down on the books)                                7 grandma and her boyfriend   8 grandpa and his girlfriend
//  9 mom and dad                           10 "I'm the only single person..." (a rain cloud over my head)
// 11 two birds land on my windowsill and kiss: "Even the BIRDS?!"                 12 "Follow if you're single too!"
// Spacing: partners stand 3.4 apart facing each other (turned toward the camera); pairs >= 4 apart.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, V, lerpV, yawTo, lerpAng, shake, pose, mix, P, bez } from '../common/acting.js';

export const DURATION = 56;
const RY = 300, PZ = -50;
const R = (x, y, z) => V(x, RY + y, z);            // a point in my bedroom set
window.FLASHES = [];

export const CAST = {
  hero: { ph: 0.3 }, npc_red: { ph: 2.0 }, npc_white: { ph: 0.7 }, npc_stranger: { ph: 1.4 },
  npc_orange: { ph: 2.6 }, npc_yellow: { ph: 0.2 }, npc_pink: { ph: 1.1 }, npc_green: { ph: 1.9 },
};

// the couples on the dance floor: [left partner, right partner] at a pair centre
const PAIRS = {
  grandma: { c: V(0, 0, -46.5), a: 'npc_white', b: 'npc_stranger' },
  grandpa: { c: V(-4.6, 0, -52.5), a: 'npc_orange', b: 'npc_yellow' },
  parents: { c: V(4.6, 0, -52.5), a: 'npc_pink', b: 'npc_green' },
};
const XPAIRS = [V(-6, 0, -58), V(0, 0, -58.5), V(6, 0, -58)];          // the other couples dance at the back
const WALK = [V(-3.4, 0, 30), V(3.4, 0, 40), V(-3.0, 0, 52)];         // ...and walk down the street at the start
const SEATED = R(-3.8, 1.32, 0);

const SHOTS_ROOM = new Set();
export const SHOTS = [
  // 1. incoming! down into the town at night: couples everywhere
  { start: 0, end: 3.9, tod: 'night', shadow: { center: [0, 0, 20], size: 40 },
    camera(c, u) { const k = ease(u); c.fov = lerp(60, 46, k);
      c.position.copy(bez(V(-60, 110, 110), V(-30, 40, 60), V(-7.5, 7.2, 34), k));
      c.lookAt(lerpV(V(0, 0, 0), V(0, 3.6, 20), k)); } },
  // 2. couples walking, holding hands
  { start: 3.9, end: 4.9, tod: 'night', shadow: { center: [0, 0, 20], size: 30 },
    camera(c, u, s) { c.fov = 46; c.position.set(-6.5, 6.8, 30 - 2 * s); c.lookAt(0, 3.8, 16 - 2 * s); } },
  // 2b. ...except me (deadpan at my desk)
  { start: 4.9, end: 6.2, room: true, tod: 'night', shadow: { center: [0, RY, 0], size: 12 },
    camera(c, u, s) { c.fov = lerp(46, 38, ease(u)); c.position.copy(lerpV(R(-7.7, 6.4, 1.5), R(-7.7, 6.3, 1.2), ease(u))); c.lookAt(R(-3.8, 4.4, 0)); } },
  // 3. the block party
  { start: 6.2, end: 8.2, tod: 'night', shadow: { center: [0, 0, PZ], size: 26 },
    camera(c, u, s) { c.fov = 52; const k = ease(u);
      c.position.copy(lerpV(V(-10, 16, -30), V(-4, 12, -34), k)); c.lookAt(V(0, 2.5, PZ - 3)); } },
  // 4. me in the house, studying
  { start: 8.2, end: 11.0, room: true, tod: 'night', shadow: { center: [0, RY, 0], size: 12 },
    camera(c, u, s) { c.fov = 50; c.position.copy(lerpV(R(-7.7, 7.0, 2.2), R(-7.7, 6.8, 1.6), ease(u))); c.lookAt(R(-4.2, 3.9, 0)); } },
  // 5. Jay at my door: "Bro! Come to the party!"
  { start: 11.0, end: 13.0, room: true, tod: 'night', shadow: { center: [0, RY, 3], size: 12 },
    camera(c, u, s) { c.fov = 48; c.position.copy(R(-2.4, 5.1, -2.6)); c.lookAt(R(3.0, 3.5, 5.2)); } },
  // 6. "I can't. I'm working."  ...  "Life was not easy."
  { start: 13.0, end: 17.0, room: true, tod: 'night', shadow: { center: [0, RY, 0], size: 12 },
    camera(c, u, s) { c.fov = 48; c.position.copy(lerpV(R(-7.7, 6.8, 1.8), R(-7.7, 6.6, 1.3), ease(u))); c.lookAt(R(-4.0, 3.8, 0)); } },
  // 7. grandma and her boyfriend
  { start: 17.0, end: 22.6, tod: 'night', shadow: { center: [0, 0, -46.5], size: 14 },
    camera(c, u, s) { c.fov = 44; c.position.copy(lerpV(V(4.0, 6.6, -32.6), V(3.4, 6.4, -33.8), ease(u))); c.lookAt(V(0, 3.6, -46.5)); } },
  // 8. grandpa and his girlfriend
  { start: 22.6, end: 27.2, tod: 'night', shadow: { center: [-4.6, 0, -52.5], size: 14 },
    camera(c, u, s) { c.fov = 44; c.position.copy(lerpV(V(-4.6, 7.2, -40.4), V(-4.6, 7.0, -41.4), ease(u))); c.lookAt(V(-4.6, 3.6, -52.5)); } },
  // 9. mom and dad
  { start: 27.2, end: 31.9, tod: 'night', shadow: { center: [4.6, 0, -52.5], size: 14 },
    camera(c, u, s) { c.fov = 44; c.position.copy(lerpV(V(7.0, 6.6, -38.8), V(6.6, 6.4, -40.0), ease(u))); c.lookAt(V(4.6, 3.6, -52.5)); } },
  // 10. "I'm the only single person in this town." (a little rain cloud over my head)
  { start: 31.9, end: 35.4, room: true, tod: 'night', shadow: { center: [0, RY, 0], size: 12 },
    camera(c, u, s) { c.fov = 58; c.position.copy(lerpV(R(-7.7, 6.0, 2.0), R(-7.7, 6.1, 1.5), ease(u))); c.lookAt(R(-3.8, 5.4, 0)); } },
  // 11. two birds land on my windowsill... and kiss. "Even the BIRDS?!"
  { start: 35.4, end: 38.2, room: true, tod: 'night', shadow: { center: [-4, RY, 0], size: 12 },
    camera(c, u, s) { const t = 35.4 + s; c.fov = 48; c.position.copy(R(-2.2, 5.4, 1.8)).add(shake(t * 3, t > 36.2 ? 0.04 : 0)); c.lookAt(R(-7.1, 4.8, 0)); } },
  // 12a. the message: "Even if you're single... you still have God." The cloud goes away, warm light comes in the window
  { start: 38.2, end: 43.9, room: true, tod: 'night', shadow: { center: [0, RY, 0], size: 12 },
    camera(c, u, s) { c.fov = lerp(56, 46, ease(u)); c.position.copy(lerpV(R(-7.7, 6.2, 1.8), R(-7.7, 6.4, 1.3), ease(u))); c.lookAt(R(-3.8, lerp(5.2, 4.5, ease(u)), 0)); } },
  // 12b. "For now, focus on your hard work. Believe in yourself." (back to work, smiling)
  { start: 43.9, end: 51.4, room: true, tod: 'night', shadow: { center: [0, RY, 0], size: 12 },
    camera(c, u, s) { c.fov = 50; c.position.copy(lerpV(R(-7.6, 7.2, 3.2), R(-7.7, 6.8, 2.0), ease(u))); c.lookAt(R(-4.2, 4.0, 0)); } },
  // 12c. "Okay! Back to work!"  "Follow if you're single too!"
  { start: 51.4, end: 56, room: true, tod: 'night', shadow: { center: [0, RY, 0], size: 12 },
    camera(c, u, s) { c.fov = lerp(46, 52, ease(u)); c.position.copy(lerpV(R(-7.7, 6.4, 1.3), R(-7.7, 6.8, 2.0), ease(u))); c.lookAt(R(-3.8, 4.4, 0)); } },
];

// ---------------------------------------------------------------- poses
const study = (t) => ({ ...P.sit(t), Torso: [6, 0, 0], Head: [0 + Math.sin(t * 0.7) * 2, 0, 0], LeftArm: [-64, 0, -8], RightArm: [-64 + 5 * Math.sin(t * 9), 0, 8] });
const type = (t) => ({ ...P.sit(t), Torso: [6, 0, 0], Head: [-2, 0, 0], LeftArm: [-64 + 4 * Math.sin(t * 22), 0, -12], RightArm: [-64 + 4 * Math.sin(t * 22 + 2), 0, 12] });
const faceDown = (t) => ({ ...P.sit(t), Torso: [30, 0, 0], Head: [30, 0, 0], LeftArm: [-96, 0, -30], RightArm: [-96, 0, 30] });
const deadpan = (t) => ({ ...P.sit(t), Torso: [0, 0, 0], Head: [-4, 0, 0], LeftArm: [-64, 0, -8], RightArm: [-64, 0, 8] });
const sadSit = (t) => ({ ...P.sit(t), Torso: [4, 0, 0], Head: [-4 + 2 * Math.sin(t * 0.8), 6, 0], LeftArm: [-64, 0, 4], RightArm: [-110, 0, -10] });   // chin on hand
const shockTurn = (t) => ({ ...P.sit(t), Torso: [-6, 30, 0], Head: [-10, 50 + 4 * Math.sin(t * 18), 0], LeftArm: [-140, 0, 30], RightArm: [-140, 0, -30] });
const sadWave = (t) => ({ ...P.sit(t), Torso: [4, 0, 0], Head: [-4, 0, 0], LeftArm: [-64, 0, 4], RightArm: [-150, 0, -10 + 16 * Math.sin(t * 6)] });
const lookUp = (t) => ({ ...P.sit(t), Torso: [-2, 0, 0], Head: [-14, 0, 0], LeftArm: [-64, 0, -8], RightArm: [-64, 0, 8] });
const yes = (t) => ({ ...P.sit(t), Torso: [-4, 0, 0], Head: [-8, 0, 0], LeftArm: [-64, 0, -8], RightArm: [-165, 0, -20 + 6 * Math.sin(t * 5)] });
const dance = (t, ph) => ({ Torso: [0, 0, 6 * Math.sin(t * 3.1 + ph)], Head: [-4, 0, 5 * Math.sin(t * 3.1 + ph + 1)],
  LeftArm: [-80, 0, -20], RightArm: [-80, 0, 20], LeftLeg: [10 * Math.sin(t * 3.1 + ph), 0, 4], RightLeg: [-10 * Math.sin(t * 3.1 + ph), 0, -4], drop: 0.12 * Math.abs(Math.sin(t * 3.1 + ph)) });
const party = (t, ph) => { const h = Math.abs(Math.sin(t * 6.3 + ph));
  return { Torso: [0, 12 * Math.sin(t * 3.1 + ph), 0], Head: [-6 + 8 * h, 0, 0], LeftArm: [-150 + 20 * h, 0, 30], RightArm: [-150 + 20 * h, 0, -30], drop: 0.25 * h }; };
const flex = (t) => ({ ...P.idle(t), Torso: [-4, 0, 0], Head: [-10, 0, 0], LeftArm: [-90, 0, 70 + 6 * Math.sin(t * 8)], RightArm: [-90, 0, -70 - 6 * Math.sin(t * 8)] });
const wave = (t) => ({ ...P.idle(t), Head: [-6, 0, 6], RightArm: [-165, 0, -18 + 20 * Math.sin(t * 9)] });
const disco = (t) => { const k = 0.5 + 0.5 * Math.sin(t * 4);
  return { Torso: [0, 0, lerp(-10, 10, k)], Head: [-8, 0, 0], RightArm: [lerp(-20, -170, k), 0, -40], LeftArm: [lerp(-170, -20, k), 0, 40],
    LeftLeg: [-14 * k, 0, 8], RightLeg: [-14 * (1 - k), 0, -8], drop: 0.1 }; };
const giggle = (t) => ({ ...P.idle(t), Torso: [8, 0, 0], Head: [10 + 6 * Math.sin(t * 16), 20, 0], LeftArm: [-120, 0, -30], RightArm: [-120, 0, 30] });
const hug = (t, ph, side) => ({ ...P.idle(t, ph), Torso: [0, 0, side * 4], Head: [-6, 0, side * 8], [side > 0 ? 'LeftArm' : 'RightArm']: [-80, 0, side * 70] });
const hold = (t, ph, side, walk) => ({ ...(walk ? P.walk(t, ph, 1.0) : P.idle(t, ph)), [side > 0 ? 'LeftArm' : 'RightArm']: [-6, 0, side * 34] });   // inner hand reaches to the partner

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); }

// ---------------------------------------------------------------- per-frame
export function direct(t, { actors, fx, grade, bloom, hemi, shot }) {
  const room = !!shot.room;
  fx.room.visible = room;
  fx.deskLight.intensity = room ? 20 : 0;
  fx.roomLight.intensity = room ? 22 : 0;
  // party lights
  for (const [i, l] of fx.partyLights.entries()) l.intensity = room ? 0 : 50 * (0.85 + 0.15 * Math.sin(t * 1.2 + i * 1.7));
  const cols = [[1, 0.2, 0.6], [0.2, 0.8, 1], [1, 0.85, 0.2], [0.5, 1, 0.4], [0.7, 0.4, 1]];
  for (const tl of fx.tiles) { const x = (tl.i + tl.j + t * 0.8) % 5, k = Math.floor(x), f = ease(x - k), a = cols[k], b = cols[(k + 1) % 5];
    tl.m.emissive.setRGB(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)); tl.m.emissiveIntensity = room ? 0 : 0.5; }
  fx.discoBall.rotation.y = t * 1.2;
  bloom.strength = room ? 0.12 : 0.3; grade.uniforms.red.value = 0; grade.uniforms.dark.value = 0;

  // ---- me
  const H = actors.hero;
  if (H) {
    let p = study(t);
    if (t >= 4.9 && t < 6.2) p = deadpan(t);
    else if (t >= 11.0 && t < 13.0) p = { ...P.sit(t), Torso: [4, 30, 0], Head: [0, 50, 0], LeftArm: [-60, 0, -8], RightArm: [-60, 0, 8] };   // turn to Jay
    else if (t >= 13.0 && t < 15.0) p = type(t);
    else if (t >= 15.0 && t < 17.0) p = mix(type(t), faceDown(t), ease((t - 15.0) / 0.4));
    else if (t >= 31.9 && t < 35.9) p = sadSit(t);
    else if (t >= 35.9 && t < 38.2) p = t < 36.1 ? sadSit(t) : shockTurn(t);
    else if (t >= 38.2 && t < 43.9) p = mix(sadSit(t), lookUp(t), ease((t - 38.4) / 0.8));
    else if (t >= 43.9 && t < 51.4) p = type(t);
    else if (t >= 51.4 && t < 53.2) p = yes(t);
    else if (t >= 53.2) p = sadWave(t);
    place(H, SEATED, -Math.PI / 2, p);
    H.model.visible = room;
  }
  const lap = (t >= 13.0 && t < 31.9) || t >= 43.9;
  fx.laptop.visible = lap;
  fx.openBook.visible = !lap;
  // warm hopeful light from the window when the message comes
  fx.hopeLight.intensity = room ? 28 * clamp01((t - 38.8) / 1.5) : 0;
  fx.doorOpen.visible = t >= 10.8 && t < 13.2;
  // Jay leans in at the door
  const J = actors.npc_red;
  if (J) {
    const on = t >= 10.9 && t < 13.2;
    place(J, R(4.8, 0, 5.7), -2.45, { ...P.idle(t, 2), Torso: [-6, 0, -6], Head: [-6, 0, -6], RightArm: [-150 + 20 * Math.sin(t * 10), 0, -30], LeftArm: [-10, 0, 8] });
    J.model.visible = on && room;
  }
  // the rain cloud over my head
  const cl = fx.cloud;
  cl.visible = room && t >= 32.2 && t < 39.6;
  if (cl.visible) {
    cl.position.copy(R(-3.9, 7.0 + 0.08 * Math.sin(t * 2), 0)).add(V(0, 0, 0));
    cl.scale.setScalar(Math.min(1, (t - 32.2) / 0.4) * (1 - ease(clamp01((t - 38.6) / 1.0))) * 0.7 + 0.001);
    for (const [i, d] of cl.userData.drops.entries()) { d.position.y = -0.7 - (((t * 3 + i * 0.37) % 1) * 1.6); d.visible = true; }
  }

  // ---- the couples
  const town = !room;
  for (const [name, pr] of Object.entries(PAIRS)) {
    const A = actors[pr.a], B = actors[pr.b];
    if (!A || !B) continue;
    const ca = pr.c.clone().add(V(-1.7, 0, 0)), cb = pr.c.clone().add(V(1.7, 0, 0));
    let ya = Math.PI / 2 - 0.75, yb = -Math.PI / 2 + 0.75;
    let pa = dance(t, CAST[pr.a].ph), pb = dance(t, CAST[pr.b].ph);
    if (name === 'grandma' && t > 19.4 && t < 22.6) {
      ya = lerpAng(ya, 0.25, ease((t - 19.4) / 0.3)); yb = lerpAng(yb, -0.25, ease((t - 19.4) / 0.3));
      pa = hug(t, 0.7, 1); pb = t < 21.1 ? flex(t) : wave(t);
    }
    if (name === 'grandpa' && t > 24.6 && t < 27.2) {
      ya = lerpAng(ya, 0.2, ease((t - 24.6) / 0.3)); yb = lerpAng(yb, -0.3, ease((t - 24.6) / 0.3));
      pa = disco(t); pb = t > 26.0 ? giggle(t) : dance(t, 0.2);
    }
    if (name === 'parents' && t > 29.0 && t < 31.9) {
      ya = lerpAng(ya, 0.25, ease((t - 29.0) / 0.3)); yb = lerpAng(yb, -0.25, ease((t - 29.0) / 0.3));
      pa = t < 30.3 ? wave(t) : hug(t, 1.1, 1); pb = t >= 30.3 ? { ...P.idle(t, 1.9), Head: [-6, 0, 0], RightArm: [-120, 0, -20] } : hug(t, 1.9, -1);
    }
    place(A, ca, ya, pa); place(B, cb, yb, pb);
    A.model.visible = B.model.visible = town && t >= 6.2;
  }
  // the other couples: walking down the street at first, then dancing at the back
  fx.extras.forEach((e, i) => {
    const k = Math.floor(i / 2), side = i % 2 ? 1 : -1, ph = i * 0.9;
    if (t < 6.2) {
      const c = WALK[k].clone().add(V(0, 0, -2.4 * t));
      place(e, c.add(V(side * 1.8, 0, 0)), Math.PI, hold(t, ph, -side, true));
    } else {
      const c = XPAIRS[k].clone().add(V(side * 1.7, 0, 0));
      place(e, c, side < 0 ? Math.PI / 2 - 0.6 : -Math.PI / 2 + 0.6, i === 2 || i === 3 ? party(t, ph) : dance(t, ph));
    }
    e.model.visible = town;
    const f = fx.faces(e.base);
    if (f && e.b.Head) { /* extras keep their own smiling face */ }
  });

  // ---- hearts: float up over the couples (and the birds)
  const src = [];
  if (town && t < 6.2) WALK.forEach((w, k) => src.push(w.clone().add(V(0, 6.4, -2.4 * t))));
  if (town && t >= 6.2) { for (const pr of Object.values(PAIRS)) src.push(pr.c.clone().add(V(0, 6.6, 0))); for (const x of XPAIRS) src.push(x.clone().add(V(0, 6.6, 0))); }
  if (room && t > 36.0 && t < 43.9) src.push(R(-7.2, 6.4, 0));
  fx.hearts.forEach((h, i) => {
    if (!src.length) { h.visible = false; return; }
    if (i >= src.length * 3) { h.visible = false; return; }
    const s0 = src[i % src.length], age = ((t * 0.7 + i * 0.37) % 1.6);
    h.visible = true;
    h.position.copy(s0).add(V(Math.sin(i * 3.1 + t) * 0.6, age * 2.2, Math.cos(i * 1.7) * 0.4));
    const sc = (room ? 0.55 : 0.62) * Math.sin(Math.PI * Math.min(1, age / 1.6)) + 0.05;
    h.scale.setScalar(sc);
  });

  // ---- the two birds: fly in, land on my windowsill, lean in... kiss
  fx.birds.forEach((b, i) => {
    const side = i ? 1 : -1, land = R(-7.25, 4.75, side * 0.62);
    b.visible = room && t >= 34.6;
    if (!b.visible) return;
    const k = clamp01((t - 34.6 - i * 0.25) / 0.9);
    b.position.copy(bez(R(-7.0, 10.5, side * 5), R(-6.0, 7.5, side * 2.4), land, easeOut(k)));
    b.rotation.set(0, side > 0 ? Math.PI : 0, 0);                      // they face each other (along z)
    const fl = k < 1 ? Math.sin(t * 30) * 0.9 : 0.1 * Math.sin(t * 4);
    b.userData.wingL.rotation.z = fl; b.userData.wingR.rotation.z = -fl;
    const kiss = t > 35.9 && t < 36.4 ? Math.sin(Math.PI * (t - 35.9) / 0.5) : 0;
    b.userData.head.position.z = 0.35 + 0.25 * kiss;
    b.scale.setScalar(0.85);
  });
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'hero') {
    if (t >= 36.1 && t < 38.2) return 'shock';
    if (t >= 40.0) return 'happy';
    if (t >= 4.9 && t < 6.2) return 'base';
    if (t >= 11.0 && t < 15.0) return 'base';
    return 'sad';
  }
  return 'happy';
}
