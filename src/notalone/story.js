// "Not Alone — Part 1": the script. Everything is a pure function of time t.
//
// Morning: Leo has no friends. In class they laugh at him. Everyone has someone, except Leo.
// Sunset:  he sits alone on the bench and cries. A boy his size sits by him: "You're not alone."
// Noon:    Leo and Gabe, always together. The kids who laughed can't believe it.
// Night:   "I have to go now." Gabe opens his wings: he was an angel all along.
//          "And so are you, Leo." Leo's own wings open. He was never alone.
//
// Spacing rule (the user saw bodies "joined"): two kids side by side stay >= 4 units apart
// (a body with its arms is 4 wide), and no walk path passes through anyone or the camera.
import * as THREE from 'three';
import { clamp01, ease, easeOut, back, V, lerpV, yawTo, lerpAng, shake, pose, mix, P, wings, D } from '../common/acting.js';

export const DURATION = 47.0;
const FLASH1 = 33.4, FLASH2 = 39.2;
window.FLASHES = [FLASH1, FLASH2];

// ---------------------------------------------------------------- places
// school front at x = 15, door at z = -169; the long bench (7 wide) is centred at (12.6, -150)
const SEAT = V(12.25, 0.62, -148.0);           // Leo on the bench, facing the street (-x)
const SEAT2 = V(12.25, 0.62, -152.0);          // Gabe sits beside him, 4 apart
const GABE_STAND = V(9.6, 0, -154.6);          // where Gabe stops to talk before he sits
const FACE_ST = -Math.PI / 2;                   // yaw that faces -x
const NIGHT_L = V(9.4, 0, -157.1), NIGHT_G = V(9.4, 0, -161.5);
const END_L = V(9.4, 0, -156.3), END_G = V(9.4, 0, -162.3);   // they step apart at the end: wings have room
// the classroom: a closed set below the town (built in blender/build_scene.py, classroom())
const FL = -40.0, SIT_Y = FL + 0.62;
const DESK = (x, z) => V(x, SIT_Y, z);
const CLASS = { hero: DESK(8, 68), npc_pink: DESK(-8, 56), npc_red: DESK(0, 56), npc_white: DESK(-8, 62), npc_green: DESK(0, 62), npc_yellow: DESK(8, 56) };
const LEO_HEAD = V(8, FL + 4.2, 68);

export const CAST = {
  hero: {},
  npc_orange: { ph: 1.1 },                      // Gabe
  npc_green: { ph: 0.4 },
  npc_yellow: { ph: 2.3 },
  npc_white: { ph: 3.1 },
  npc_red: { ph: 4.0 },                         // with pink: a couple
  npc_pink: { ph: 1.7 },
};
const BULLIES = ['npc_green', 'npc_yellow', 'npc_white'];
export const WING_IDS = ['hero', 'npc_orange'];
const WING_S = 2.0;

const wrapDeg = (r) => { let d = r; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d / D; };
// sitting at a desk, twisting round to look at Leo (legs stay under the desk)
const sitTurn = (t, ph, turn, arms) => { const h = Math.abs(Math.sin(t * 9 + ph));
  return { ...P.sit(t, ph), Torso: [-4 + h * 5, turn * 0.45, Math.sin(t * 4.5 + ph) * 3], Head: [-12 + h * 6, turn * 0.5, 0],
    LeftArm: arms === 'point' ? [-30, 0, 12] : [-42, 0, 12], RightArm: arms === 'point' ? [-95, 0, -4] : [-42, 0, -12], drop: -1.5 - h * 0.04 }; };
const sitDesk = (t) => ({ ...P.sit(t), Torso: [14, 0, 0], Head: [24 + Math.sin(t * 0.7) * 2, 0, 0], LeftArm: [-70, 0, -8], RightArm: [-70, 0, 8] });
const sitDeskTalk = (t) => ({ ...sitDesk(t), Torso: [8, 0, 0], Head: [6 + Math.sin(t * 6) * 3, -8, 0] });
const sitCry = (t) => ({ ...P.sit(t), Torso: [18, 0, 0], Head: [16 + Math.sin(t * 7) * 3, 0, 0], LeftArm: [-100, 0, -22], RightArm: [-100, 0, 22] });
const sitSad = (t) => ({ ...P.sit(t), Torso: [18, 0, 0], Head: [26 + Math.sin(t * 0.7) * 2, 0, 0], LeftArm: [-58, 0, 4], RightArm: [-58, 0, -4] });
// Gabe is on Leo's right (-z): Leo turns his head right (negative), Gabe turns left (positive)
const sitUp = (t) => ({ ...P.sit(t), Torso: [2, -10, 0], Head: [-6, -30, 0] });
const sitTalk = (t, ph = 0) => ({ ...P.sit(t, ph), Torso: [4, 10, 0], Head: [Math.sin(t * 6 + ph) * 3, 30, 0], LeftArm: [-50, 0, 6], RightArm: [-75 - 10 * Math.max(0, Math.sin(t * 2.4)), 0, -10] });

// ---------------------------------------------------------------- shots
const C = V;
const orbit = (c, center, r, h, a) => c.position.set(center.x + Math.sin(a) * r, center.y + h, center.z + Math.cos(a) * r);
export const SHOTS = [
  // MORNING
  { start: 0, end: 3.6, tod: 'morning', shadow: { center: [12, 0, -165], size: 40 }, // the school
    camera(c, u) { const e = ease(u); c.fov = 50;
      c.position.copy(lerpV(C(-16, 16, -128), C(-5, 9.5, -146), e)); c.lookAt(lerpV(C(14, 7, -168), C(14, 9, -169), e)); } },
  { start: 3.6, end: 8.4, tod: 'morning', room: true, shadow: { center: [0, -40, 62], size: 20 }, // in class: they laugh at him
    camera(c, u, s) { c.fov = 58;          // glides along the back of the room: their faces turned to laugh at Leo
      c.position.copy(lerpV(V(13.0, FL + 7.0, 72.6), V(3.4, FL + 6.6, 72.6), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(V(0.0, FL + 2.4, 58.0), V(1.5, FL + 2.6, 59.0), ease(u))); } },
  { start: 8.4, end: 11.4, tod: 'morning', room: true, shadow: { center: [6, -40, 66], size: 12 }, // "I have no friends..."
    camera(c, u, s) { c.fov = 42;          // slowly circles in front of Leo
      orbit(c, V(8, FL, 68), 6.2, 4.6, Math.PI - 0.75 + 1.25 * ease(u)); c.position.add(shake(s * 0.4, 0.012));
      c.lookAt(LEO_HEAD.x, LEO_HEAD.y - 0.4, LEO_HEAD.z); } },
  { start: 11.4, end: 15.2, tod: 'morning', shadow: { center: [10, 0, -152], size: 16 }, // everyone had someone
    camera(c, u, s) { c.fov = 52;
      c.position.copy(lerpV(C(2.4, 5.0, -166.0), C(4.6, 4.6, -165.0), ease(u))).add(shake(s * 0.4, 0.015));
      c.lookAt(lerpV(C(8.2, 3.0, -150.0), C(9.6, 3.0, -151.0), ease(u))); } },
  // SUNSET
  { start: 15.2, end: 19.4, tod: 'sunset', shadow: { center: [12, 0, -150], size: 10 }, // alone on the bench
    camera(c, u, s) { c.fov = 42;
      orbit(c, V(12.2, 0, -148.0), 8.6, 3.6, Math.PI + 0.75 + 0.5 * ease(u)); c.position.add(shake(s * 0.4, 0.015));
      c.lookAt(12.2, 2.6, -148.0); } },
  { start: 19.4, end: 22.2, tod: 'sunset', shadow: { center: [11, 0, -152], size: 14 }, // a boy his size
    camera(c, u, s) { c.fov = 54;
      c.position.copy(lerpV(C(3.6, 5.0, -141.0), C(4.4, 4.8, -142.4), u)).add(shake(s * 0.4, 0.015));
      c.lookAt(lerpV(C(10.6, 3.0, -152.0), C(11.0, 3.0, -151.0), u)); } },
  { start: 22.2, end: 25.2, tod: 'sunset', shadow: { center: [12, 0, -150], size: 12 }, // "I'm Gabe"
    camera(c, u, s) { c.fov = 54;
      orbit(c, V(12.25, 0, -150.0), 10.0, 4.4, -Math.PI / 2 - 0.25 + 0.5 * ease(u)); c.position.add(shake(s * 0.4, 0.015));
      c.lookAt(12.2, 3.0, -150.0); } },
  // NOON
  { start: 25.2, end: 29.2, tod: 'noon', shadow: { center: [10, 0, -158], size: 18 }, // never alone again
    camera(c, u, s) { c.fov = 52;
      c.position.copy(lerpV(C(8.0, 5.4, -169.5), C(9.0, 5.0, -168.0), ease(u))).add(shake(s * 0.4, 0.02));
      c.lookAt(lerpV(C(9.6, 3.2, -150.0), C(9.6, 3.2, -154.0), ease(u))); } },
  // NIGHT
  { start: 29.2, end: 33.4, tod: 'night', shadow: { center: [9, 0, -159], size: 12 }, // "I have to go now"
    camera(c, u, s) { c.fov = 48;
      orbit(c, V(9.4, 0, -159.3), 13.0, 4.6, -Math.PI / 2 - 0.3 + 0.4 * ease(u)); c.position.add(shake(s * 0.4, 0.015));
      c.lookAt(9.4, 3.8, -159.3); } },
  { start: FLASH1, end: 37.0, tod: 'night', shadow: { center: [9, 0, -160], size: 12 }, // he was an angel
    camera(c, u, s) { const kick = Math.max(0, 1 - s * 1.5); c.fov = 52;
      orbit(c, V(9.4, 0, -161.5), 10.5, 3.2, -Math.PI / 2 + 0.75 - 0.3 * easeOut(u)); c.position.add(shake(FLASH1 + s, 0.015 + 0.12 * kick));
      c.lookAt(9.4, 5.0, -161.5); } },
  { start: 37.0, end: 41.0, tod: 'night', shadow: { center: [9, 0, -158], size: 12 }, // "and so are you"
    camera(c, u, s) { const d = s - (FLASH2 - 37.0), kick = d > 0 ? Math.max(0, 1 - d * 1.5) : 0; c.fov = 50;
      orbit(c, V(9.4, 0, -157.1), 8.2, 3.8, -Math.PI / 2 - 0.65 + 0.3 * ease(u)); c.position.add(shake(37 + s, 0.015 + 0.1 * kick));
      c.lookAt(9.4, 4.4, -157.1); } },
  { start: 41.0, end: 47.01, tod: 'night', shadow: { center: [9, 0, -159], size: 16 }, // never alone
    camera(c, u, s) { c.fov = 56;
      orbit(c, V(9.4, 0, -159.3), 18.5 - 2.0 * ease(u), 5.0, -Math.PI / 2 + 0.18 - 0.36 * ease(u)); c.position.add(shake(s * 0.4, 0.015));
      c.lookAt(9.4, 5.0, -159.3); } },
];

// ---------------------------------------------------------------- the performance
const WARM = new THREE.Color(0xfff0c8);
const hide = V(0, -200, -400);

function leoPos(t) {
  if (t < 3.6) return hide.clone();
  if (t < 11.4) return CLASS.hero.clone();
  if (t < 25.2) return SEAT.clone();
  if (t < 29.2) return lerpV(V(7.4, 0, -146.5), V(7.4, 0, -155.5), (t - 25.2) / 4.0);
  if (t < 41.0) return NIGHT_L.clone();
  return lerpV(NIGHT_L, END_L, ease((t - 41.0) / 0.8));
}
function gabePos(t) {
  if (t < 19.4) return hide.clone();
  if (t < 25.2) {
    if (t < 23.2) return lerpV(V(8.8, 0, -164.0), GABE_STAND, ease((t - 19.4) / 1.9));
    return lerpV(GABE_STAND, SEAT2, ease((t - 23.2) / 0.7));
  }
  if (t < 29.2) return lerpV(V(11.4, 0, -146.5), V(11.4, 0, -155.5), (t - 25.2) / 4.0);
  if (t < 41.0) return NIGHT_G.clone();
  return lerpV(NIGHT_G, END_G, ease((t - 41.0) / 0.8));
}

// how open the wings are (0 = hidden)
const gabeWings = (t) => (t < FLASH1 - 0.05 ? 0 : back((t - FLASH1 + 0.05) / 0.8));
const leoWings = (t) => (t < FLASH2 - 0.05 ? 0 : back((t - FLASH2 + 0.05) / 0.9));

export function direct(t, { actors, fx, grade, bloom, hemi, tod }) {
  const lp = leoPos(t), gp = gabePos(t);

  // ---------------- the other kids
  for (const id of ['npc_green', 'npc_yellow', 'npc_white', 'npc_red', 'npc_pink']) {
    const a = actors[id]; if (!a) continue;
    const ph = CAST[id].ph;
    let pos, yaw, p = P.idle(t, ph), vis = true;
    const bully = BULLIES.includes(id);
    if (t < 3.6) vis = false;
    else if (t < 11.4) {                                    // in class, at their desks
      pos = CLASS[id].clone(); yaw = Math.PI;               // facing the board (-z)
      if (bully) {                                          // they turn round in their chairs to laugh at him
        const k = ease((t - 3.9 - ph * 0.06) / 0.4), turn = wrapDeg(yawTo(pos, LEO_HEAD) - Math.PI) * k;
        yaw = Math.PI + turn * D * 0.55;
        p = sitTurn(t, ph, turn * 0.5, id === 'npc_green' || (id === 'npc_yellow' && t > 6.4) ? 'point' : 'laugh');
        if (t > 8.4) p = sitTurn(t * 0.6, ph, turn * 0.5, 'laugh');
      } else {                                              // the couple whisper to each other
        p = { ...P.sit(t, ph), Head: [Math.sin(t * 5 + ph) * 3, id === 'npc_red' ? -35 : 35, 0] };
      }
    } else if (t < 15.2) {
      if (bully) vis = false;
      else { // the couple walks along the sidewalk past Leo's bench, side by side, 4 apart
        const k = (t - 11.4) / 3.8;
        pos = lerpV(V(3.8, 0, -141.0), V(3.8, 0, -157.0), k).add(V(id === 'npc_red' ? 0 : 4.0, 0, 0));
        yaw = Math.PI;
        p = P.walk(t, ph * 0.2, 1.0);
        if (t > 12.4 && t < 14.6) p = { ...p, Head: [-6, id === 'npc_red' ? -34 : 34, 0] }; // they look at each other
      }
    } else if (t < 25.2) vis = false;
    else if (t < 29.2) {
      if (id !== 'npc_green' && id !== 'npc_white') vis = false;
      else {                                                // by the school wall, watching them go by
        pos = id === 'npc_green' ? V(13.4, 0, -160.0) : V(13.2, 0, -164.4);
        yaw = yawTo(pos, lp);
        p = mix(P.chat(t, ph), P.shocked(t, ph), ease((t - 26.4 - ph * 0.05) / 0.4));
        if (t > 27.6) p = mix(P.shocked(t, ph), P.sad(t, ph), ease((t - 27.6) / 0.6));
      }
    } else vis = false;
    a.model.visible = vis;
    if (!vis) continue;
    a.model.position.copy(pos);
    a.model.rotation.y = yaw;
    pose(a, p);
  }

  // ---------------- Leo
  const L = actors.hero;
  if (L) {
    L.model.visible = t >= 3.6;
    L.model.position.copy(lp);
    let yaw = 0, p = P.idle(t, 1);
    if (t < 11.4) {
      yaw = Math.PI;
      p = t < 8.6 ? sitDesk(t) : sitDeskTalk(t);
      if (t > 4.4 && t < 8.4) p = { ...sitDesk(t), Head: [12, Math.sin(t * 0.8) * 10, 0] };   // he hears them laugh
    } else if (t < 25.2) {
      yaw = FACE_ST;
      p = t < 15.2 ? sitSad(t) : sitCry(t);
      if (t > 13.0 && t < 15.2) p = { ...sitSad(t), Head: [10, 36 * ease((t - 13.0) / 0.5), 0] };   // he watches them go
      if (t > 20.2) p = mix(sitCry(t), sitUp(t), ease((t - 20.2) / 0.5));
      if (t > 24.0) p = mix(sitUp(t), { ...sitUp(t), Head: [-8, -26, 0], LeftArm: [-40, 0, 6], RightArm: [-40, 0, -6] }, ease((t - 24.0) / 0.5));
    } else if (t < 29.2) {
      yaw = Math.PI;
      p = { ...P.walk(t, 0, 1.05), Head: [-8, -16 + Math.sin(t * 2) * 8, 0] };
    } else {
      yaw = yawTo(NIGHT_L, NIGHT_G);
      if (t > 31.3 && t < FLASH1) p = P.sad(t, 1);
      if (t > FLASH1) p = mix(p, P.shocked(t, 1), ease((t - FLASH1) / 0.3));
      if (t > 36.4) p = mix(P.shocked(t, 1), P.idle(t, 1), ease((t - 36.4) / 0.6));
      if (t > FLASH2) p = mix(p, { ...P.lookUp(t, 1), Head: [-20, 70, 0], LeftArm: [-30, 0, 30], RightArm: [-30, 0, -30] }, ease((t - FLASH2) / 0.4)); // looks back at his wings
      if (t > 41.0) { yaw = lerpAng(yaw, FACE_ST, ease((t - 41.0) / 0.6)); p = mix(p, P.happy(t, 1), ease((t - 41.0) / 0.6)); }
      if (t > 43.0) p = { ...P.happy(t, 1), Head: [-10, -30, 0] };
    }
    L.model.rotation.y = yaw;
    pose(L, p);
  }

  // ---------------- Gabe
  const G = actors.npc_orange;
  if (G) {
    G.model.visible = t >= 19.4;
    G.model.position.copy(gp);
    let yaw, p;
    if (t < 25.2) {
      if (t < 21.3) { yaw = yawTo(V(8.8, 0, -164), GABE_STAND); p = P.walk(t, 1.1, 1.0); }
      else if (t < 23.2) { yaw = yawTo(gp, SEAT); p = mix(P.idle(t, 1.1), P.talk(t, 1.1), t > 21.4 && t < 22.6 ? 0.7 : 0); }
      else { yaw = lerpAng(yawTo(GABE_STAND, SEAT), FACE_ST, ease((t - 23.2) / 0.7)); p = mix(P.idle(t), sitTalk(t, 1.1), ease((t - 23.2) / 0.7)); }
    } else if (t < 29.2) {
      yaw = Math.PI;
      p = { ...P.walk(t, 0.3, 1.05), Head: [-8, 16 + Math.sin(t * 2 + 1) * 8, 0] };
    } else {
      yaw = yawTo(NIGHT_G, NIGHT_L);
      p = t < 31.3 ? P.talk(t, 1.1) : P.sad(t, 1.1);
      if (t > FLASH1) p = mix(p, { ...P.idle(t, 1.1), LeftArm: [-20, 0, 30], RightArm: [-20, 0, -30], Head: [-10, 0, 0] }, ease((t - FLASH1) / 0.4));
      if (t > 37.0 && t < 39.0) p = P.talk(t, 1.1);
      if (t > 41.0) { yaw = lerpAng(yaw, FACE_ST, ease((t - 41.0) / 0.6)); p = mix(p, P.happy(t, 1.1), ease((t - 41.0) / 0.6)); }
      if (t > 43.0) p = { ...P.happy(t, 1.1), Head: [-10, 30, 0] };
    }
    // floating a little once the wings are open
    const lift = 0.5 * ease((t - FLASH1 - 0.3) / 1.2) + 0.12 * Math.sin(t * 2) * clamp01(t - FLASH1);
    if (t > FLASH1) G.model.position.y += lift;
    G.model.rotation.y = yaw;
    pose(G, p);
  }
  if (L && t > FLASH2) L.model.position.y += 0.5 * ease((t - FLASH2 - 0.6) / 1.4) + 0.12 * Math.sin(t * 2 + 1) * clamp01(t - FLASH2 - 0.6);

  // ---------------- wings, halos, glow
  for (const [id, k, t0] of [['npc_orange', gabeWings(t), FLASH1], ['hero', leoWings(t), FLASH2]]) {
    const a = actors[id]; if (!a) continue;
    const ag = a.angel;
    ag.visible = k > 0.002 && a.model.visible;
    ag.position.set(0, 1.9, -0.25);
    ag.scale.setScalar(WING_S);
    for (const n of ['WingL', 'WingR']) a.wings[n].scale.setScalar(Math.max(0.001, k));
    a.wings.Halo.scale.setScalar(Math.max(0.001, ease((t - t0 - 0.2) / 0.6)) * 1.15);
    a.wings.Halo.position.set(0, (6.25 - 1.9) / WING_S, 0.25 / WING_S);
    wings(a, t, { rate: 0.55, amp: 16 });
    const bright = 1 + 1.2 * Math.max(0, 1 - (t - t0) / 1.0);
    ag.traverse((o) => {
      if (!o.material) return;
      const m = o.material;
      m.userData.base ??= m.emissiveIntensity;
      m.emissiveIntensity = m.userData.base * (m.name === 'Halo' ? 1.0 : 1.6) * bright;
      if (m.name !== 'Halo') m.emissive.copy(WARM);
    });
    a.glow.color.copy(WARM);
    a.glow.intensity = k > 0 ? 0.7 * bright : 0;
    a.glow.distance = 9;
  }

  // ---------------- light bursts
  const burst1 = Math.max(0, 1 - Math.abs(t - FLASH1) * 1.2), burst2 = Math.max(0, 1 - Math.abs(t - FLASH2) * 1.2);
  const g = actors.npc_orange?.model.position, l = actors.hero?.model.position;
  fx.light.color.set(0xffe3a0);
  if (t > FLASH1 - 0.3 && g) {
    fx.light.position.copy(burst2 > burst1 && l ? l : g).add(V(0, 4.0, -1.0));
    fx.light.intensity = 2 + 18 * Math.max(burst1, burst2);
  } else fx.light.intensity = 0;
  const ringAt = t > FLASH2 ? FLASH2 : FLASH1, ru = (t - ringAt) / 1.0, rc = ringAt === FLASH2 ? NIGHT_L : NIGHT_G;
  fx.ring.visible = ru > 0 && ru < 1;
  fx.ring.material.color.set(0xffd86a);
  fx.ring.position.set(rc.x, 0.1, rc.z);
  fx.ring.scale.setScalar(1 + easeOut(ru) * 10);
  fx.ring.material.opacity = (1 - clamp01(ru)) * 0.8;
  // soft sparkles drifting down after the wings open
  const emb = clamp01((t - FLASH1) / 0.5);
  fx.embers.visible = emb > 0;
  fx.embers.material.opacity = emb * 0.7;
  fx.embers.material.color.set(0xfff2c8);
  if (emb > 0) {
    const pos2 = fx.embers.geometry.attributes.position, sd = fx.embers.userData.seeds, cen = V(9.4, 0, -159.3);
    for (let i = 0; i < pos2.count; i++) {
      const s0 = sd[i * 4], s1 = sd[i * 4 + 1], s2 = sd[i * 4 + 2], s3 = sd[i * 4 + 3];
      const ang = s0 * Math.PI * 2 + t * (0.2 + s2 * 0.3), r = 0.8 + s1 * 5.5;
      pos2.setXYZ(i, cen.x + Math.cos(ang) * r, 10 - ((t * (0.4 + s2 * 0.6) + s3 * 10) % 10), cen.z + Math.sin(ang) * r);
    }
    pos2.needsUpdate = true;
  }
  fx.beam.visible = false;
  fx.sparks.visible = false;
  fx.smoke.visible = false;

  // grade: a little grey while he is lonely
  grade.uniforms.dark.value = t < 25.2 ? 0.14 * ease((t - 3.6) / 2) : 0;
  grade.uniforms.red.value = 0;
  hemi.color.set(tod.hemiSky);
  bloom.strength = (t >= 29.2 ? 0.36 : 0.26) + 0.2 * Math.max(burst1, burst2);
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'hero') {
    if (t < 8.4) return 'sad';
    if (t < 15.2) return t < 11.4 ? 'cry' : 'sad';
    if (t < 20.4) return 'cry';
    if (t < 23.8) return 'shock';
    if (t < 29.2) return 'happy';
    if (t < 31.3) return 'base';
    if (t < FLASH1) return 'sad';
    if (t < 37.0) return 'shock';
    if (t < FLASH2) return 'base';
    if (t < 41.4) return 'shock';
    return 'happy';
  }
  if (id === 'npc_orange') {
    if (t < 29.2) return 'happy';
    if (t < FLASH1) return t > 31.3 ? 'sad' : 'base';
    return 'happy';
  }
  if (BULLIES.includes(id)) {
    if (t < 25.2) return 'happy';                      // laughing at him
    if (t < 26.4) return 'base';
    return t < 27.6 ? 'shock' : 'sad';
  }
  return 'happy';                                        // the couple
}
