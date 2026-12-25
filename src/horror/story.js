// "The Night Janitor... Picked the Wrong Kid" v2 (54 s): cartoon horror with a funny twist.
// Hallway runs along z (lights at z 6 .. -29.5); lockers on both walls; Pip's big locker on the right wall at z -1.
// Ozzie leans on the left lockers at (-2.0, 0.3) eating chips. Pip runs in, hides in her locker at midnight.
// The Janitor walks up the hall and stops at (0.2, -3.0). Ozzie dumps the chips; the bulb overheats and pops.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, V, lerpV, yawTo, lerpAng, shake, pose, P, bez } from '../common/acting.js';

export const DURATION = 54.0;
const MIDNIGHT = 17.05, JIN = 21.4, DUMP = 29.6, SPRINKLE = 35.4, POP = 39.4, BACK = 50.3;
window.FLASHES = [POP];

const OZ = V(-2.0, 0, 0.3), JAN = V(0.2, 0, -3.0), PIP_IN = V(2.4, 0, -1.0), PIP_BY = V(-0.5, 0, -0.6), PIP_OUT = V(-0.3, 0, -1.3);
const janZ = (t) => lerp(-17, JAN.z, clamp01((t - JIN) / 4.4));
const CHIP0 = V(-1.15, 2.7, -0.6), CHIP1 = V(-1.3, 1.6, -0.3);
const pipRunIn = (t) => lerpV(V(0.4, 0, -12), PIP_BY, ease(clamp01((t - 11.4) / 1.4)));
const pipToLocker = (t) => { const k = clamp01((t - 19.6) / 0.9); return k < 0.6 ? lerpV(PIP_BY, V(1.2, 0, -1.0), ease(k / 0.6)) : lerpV(V(1.2, 0, -1.0), PIP_IN, ease((k - 0.6) / 0.4)); };

export const SHOTS = [
  // 1. incoming: glide down the dark hallway
  { start: 0, end: 3.2, camera(c, u) { const k = ease(u); c.fov = lerp(58, 50, k); c.position.copy(bez(V(0.3, 5.6, 11), V(0.6, 4.0, 7), V(1.0, 2.4, 4.4), k)); c.lookAt(lerpV(V(0, 2.4, -14), V(-1.9, 1.9, 0.3), k)); } },
  // 2. the clock, almost midnight
  { start: 3.2, end: 6.0, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(0.4, 3.2, 3.4), V(0.9, 3.15, 3.0), ease(u))); c.lookAt(V(2.95, 3.15, 2.4)); } },
  // 3. the sign: NO MESS AFTER MIDNIGHT
  { start: 6.0, end: 9.0, camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(0.3, 2.2, 3.6), V(0.8, 2.1, 3.0), ease(u))); c.lookAt(V(2.97, 2.0, 2.4)); } },
  // 4. Ozzie, eating chips
  { start: 9.0, end: 11.4, camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(0.8, 2.15, 1.6), V(0.4, 2.15, 1.2), ease(u))); c.lookAt(V(-2.0, 1.9, 0.3)); } },
  // 5. Pip runs in: "Ozzie! It's midnight! We have to GO!"
  { start: 11.4, end: 14.8, camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(1.6, 2.4, 3.8), V(1.3, 2.3, 3.3), ease(u))); c.lookAt(lerpV(V(-0.2, 1.9, -5), V(-1.0, 1.9, -0.3), ease(clamp01(u * 1.3)))); } },
  // 6. Ozzie: "Relax. Five more chips."
  { start: 14.8, end: 17.0, camera(c, u) { c.fov = 42; c.position.copy(lerpV(V(0.2, 2.3, 1.7), V(0.0, 2.3, 1.4), ease(u))); c.lookAt(V(-2.0, 2.15, 0.3)); } },
  // 7. midnight: the bells, the lights die one by one. "Too late... HIDE!"
  { start: 17.0, end: 19.6, camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(-1.0, 1.9, 3.2), V(-0.9, 1.8, 2.8), ease(u))); c.lookAt(V(0.2, 2.6, -16)); } },
  // 8. Pip dives into her locker
  { start: 19.6, end: 21.6, camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(-1.6, 2.2, 3.4), V(-1.4, 2.2, 3.0), ease(u))); c.lookAt(V(1.6, 1.7, -1.0)); } },
  // 9. out of the dark: "Who... made... this... MESS?"
  { start: 21.6, end: 24.6, camera(c, u, s) { const z = janZ(21.6 + s); c.fov = 46; c.position.set(0.9, 3.2 + 0.4 * u, z + 6.4); c.lookAt(0.2, lerp(3.0, 4.5, ease(u)), z); } },
  // 10. Pip, peeking from the locker: "Ozzie... run..."
  { start: 24.6, end: 26.6, camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(0.5, 1.95, -3.6), V(0.7, 1.95, -3.2), ease(u))); c.lookAt(V(2.3, 1.95, -0.9)); } },
  // 11. Ozzie, unbothered: "A mess? You mean... this?"
  { start: 26.6, end: 29.4, camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(-0.4, 2.25, -1.5), V(-0.6, 2.25, -1.2), ease(u))); c.lookAt(V(-2.0, 2.15, 0.3)); } },
  // 12. he dumps the whole bag
  { start: 29.4, end: 31.6, camera(c, u) { c.fov = 58; c.position.copy(lerpV(V(1.6, 3.2, 6.6), V(1.4, 3.2, 6.0), ease(u))); c.lookAt(V(-0.7, 2.9, -1.4)); } },
  // 13. "NOOOO!" "Must... CLEAN!"
  { start: 31.6, end: 35.0, camera(c, u, s) { c.fov = 56; c.position.copy(lerpV(V(2.0, 3.0, 4.2), V(1.7, 3.0, 3.6), ease(u))).add(shake(31.6 + s, 0.02)); c.lookAt(V(0, 2.8, -2.4)); } },
  // 14. "Oops. Missed a spot."
  { start: 35.0, end: 37.4, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(-0.3, 1.9, -2.0), V(-0.5, 1.9, -1.7), ease(u))); c.lookAt(V(-1.6, 1.5, 0.1)); } },
  // 15. the bulb overheats... POP! "My FLOOOOR!"
  { start: 37.4, end: 40.4, camera(c, u, s) { c.fov = 48; c.position.copy(V(1.4, 4.4, 2.6)).add(shake(37.4 + s, s > 2.0 ? 0.06 : 0.012 * s)); c.lookAt(V(0.2, 4.6, -2.4)); } },
  // 16. lights out. Pip: "Did you just beat him... with CHIPS?"
  { start: 40.4, end: 43.6, camera(c, u) { c.fov = 48; c.position.copy(lerpV(V(1.0, 2.2, 3.2), V(0.8, 2.2, 2.9), ease(u))); c.lookAt(V(-1.1, 1.9, -0.5)); } },
  // 17. "He started it." "Want a chip?"
  { start: 43.6, end: 46.6, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(1.0, 2.35, 1.8), V(0.8, 2.35, 1.5), ease(u))); c.lookAt(V(-2.0, 2.15, 0.3)); } },
  // 18. Pip: "...Yes."
  { start: 46.6, end: 48.2, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(-1.7, 2.3, 1.9), V(-1.6, 2.3, 1.6), ease(u))); c.lookAt(V(-0.3, 2.0, -1.3)); } },
  // 19. pull back: the janitor sobbing at the far end... then his bulb comes back on
  { start: 48.2, end: 54.0, camera(c, u) { const k = ease(clamp01(u * 1.6)); c.fov = lerp(50, 40, ease(clamp01((u - 0.45) / 0.55))); c.position.copy(lerpV(V(0.6, 2.4, 4.2), V(0.2, 3.0, 7.5), k)); c.lookAt(lerpV(V(-0.8, 1.9, -1), V(0.3, 2.0, -27.5), k)); } },
];

// ---------------------------------------------------------------- poses
const lean = (t) => ({ ...P.idle(t), Torso: [-3, 0, 2], Head: [2, 0, 0] });
const eat = (t) => { const k = Math.max(0, Math.sin(t * 2.4)); return { ...lean(t), RightArm: [-55, 0, 6], LeftArm: [-40 - 72 * k, 0, -8 - 16 * k], Head: [4 - 6 * k, 0, 0] }; };
const stand = (t) => ({ ...P.idle(t), RightArm: [-22, 0, -6], LeftArm: [-18, 0, 6] });
const shrug = (t, k) => ({ ...P.idle(t), Head: [0, 0, 10 * k], RightArm: [-30 - 20 * k, 0, -10 - 40 * k], LeftArm: [-30 - 20 * k, 0, 10 + 40 * k], Torso: [0, 0, 0] });
const offer = (t) => ({ ...P.idle(t), RightArm: [-78, 0, 4], LeftArm: [-18, 0, 6], Head: [-2, 0, 6] });
const dump = (t) => ({ ...P.idle(t), Torso: [-4, 0, 0], RightArm: [-158 + 8 * Math.sin(t * 22), 0, 12], LeftArm: [-20, 0, 8], Head: [-10, 0, 0] });
const sprinkle = (t) => ({ ...P.idle(t), RightArm: [-80 + 6 * Math.sin(t * 18), 0, 30], LeftArm: [-18, 0, 6], Head: [14, 0, 0], Torso: [8, 0, 0] });
const janWalk = (t) => { const w = P.walk(t, 0, 0.75); return { ...w, Torso: [16, 0, 0], Head: [8 + 4 * Math.sin(t * 1.5), 0, 0], RightArm: [-28 + (w.RightArm?.[0] || 0) * 0.3, 0, -4] }; };
const janLoom = (t) => ({ Torso: [24, 0, 0], Head: [18, 0, 6 * Math.sin(t * 0.8)], LeftArm: [-40, 0, 18], RightArm: [-25, 0, -6], LeftLeg: [-4, 0, 3], RightLeg: [4, 0, -3] });
const janMop = (t) => { const s = Math.sin(t * 15), c = Math.cos(t * 15);
  return { Torso: [38, 0, 6 * s], Head: [10, 12 * s, 0], RightArm: [-30 + 18 * c, 0, -8 + 28 * s], LeftArm: [-55 + 14 * c, 0, -30 + 20 * s], LeftLeg: [-12 * s, 0, 6], RightLeg: [12 * s, 0, -6], drop: -0.15 }; };
const janHot = (t) => ({ ...janLoom(t), Torso: [10, 0, 0], Head: [-6, 0, 0], RightArm: [-120 + 20 * Math.sin(t * 20), 0, -30], LeftArm: [-120 - 20 * Math.sin(t * 20), 0, 30] });
const janSob = (t) => ({ Torso: [30, 0, 0], Head: [30, 0, 0], LeftArm: [-150, 0, -38], RightArm: [-150, 0, 38], LeftLeg: [-82, 0, 10], RightLeg: [-82, 0, -10], drop: -1.9 + 0.05 * Math.sin(t * 9) });
const janRise = (t, k) => ({ Torso: [30 - 30 * k, 0, 0], Head: [30 - 40 * k, 0, 0], LeftArm: [-150 + 120 * k, 0, -38 + 50 * k], RightArm: [-150 + 120 * k, 0, 38 - 50 * k], LeftLeg: [-82 * (1 - k), 0, 10], RightLeg: [-82 * (1 - k), 0, -10], drop: -1.9 * (1 - k) });
const pipShout = (t) => ({ ...P.idle(t), Head: [-6, 0, 0], LeftArm: [-120, 0, -30], RightArm: [-100 + 30 * Math.sin(t * 9), 0, -30] });
const pipPeek = (t) => ({ ...P.idle(t), Torso: [6, 0, 0], LeftArm: [-70, 0, -20], RightArm: [-70, 0, 20] });
const pipCheeks = (t) => ({ ...P.idle(t), Head: [-4, 0, 6 * Math.sin(t * 2)], LeftArm: [-150, 0, -42], RightArm: [-150, 0, 42] });
const pipTug = (t) => ({ ...P.idle(t), Head: [-4, 0, 0], RightArm: [-70 + 14 * Math.sin(t * 8), 0, -10], LeftArm: [-40, 0, 10] });

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); }
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), tmp = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
const warm = new THREE.Color(0xfff6c0), hot = new THREE.Color(0xff3a1a), dim = new THREE.Color(0x2a2f2c), tubeOn = new THREE.Color(0xeaffef), evil = new THREE.Color(0xff5030);

export function direct(t, fx) {
  // ---- lights: the far ones die at midnight; the near ones flicker; everything goes out at the POP
  const out = t >= POP;
  fx.lights.forEach((l, i) => {
    const z = l.position.z;
    const deadAt = z < -10 ? MIDNIGHT + 0.45 + (29.5 + z) * 0.05 : 99;
    let on = t < deadAt ? 1 : 0;
    if (t < MIDNIGHT && Math.sin(t * 5.1 + i * 2.3) > 0.985) on = 0.3;
    if (t >= MIDNIGHT + 0.4 && t < POP && z > -10) on = (Math.sin(t * 37 + i * 3) > -0.85 && Math.sin(t * 13.3 + i) > -0.9) ? 1 : 0.15;
    if (out) on = 0;
    l.intensity = 16 * on; fx.tubes[i].material.color.copy(on > 0.5 ? tubeOn : dim);
  });
  fx.hemi.intensity = out ? 0.75 : 0.7; fx.moon.intensity = out ? 7 : 0; fx.farLight.intensity = t >= 48.2 ? 10 : 0;
  fx.exitLight.intensity = out ? 9 : 6;

  // ---- Ozzie
  const O = fx.ozzie;
  const toJan = yawTo(OZ, JAN), toPipBy = yawTo(OZ, PIP_BY), toPip = yawTo(OZ, PIP_OUT);
  if (t < 12.8) place(O, OZ, Math.PI / 2, t < 11.4 ? eat(t) : lean(t));
  else if (t < 17.0) place(O, OZ, lerpAng(Math.PI / 2, toPipBy, ease(clamp01((t - 12.8) / 0.5))), t >= 15.4 ? eat(t) : stand(t));
  else if (t < 26.6) place(O, OZ, lerpAng(toPipBy, Math.PI / 2 + 0.6, ease(clamp01((t - 17.2) / 0.6))), t > 22 ? stand(t) : lean(t));
  else if (t < 29.4) place(O, OZ, lerpAng(Math.PI / 2 + 0.6, toJan, ease(clamp01((t - 26.6) / 0.5))), { ...P.idle(t), RightArm: [-40, 0, 6], LeftArm: [-35 - 20 * Math.max(0, Math.sin(t * 4)), 0, 14] });
  else if (t < 31.4) place(O, OZ, toJan, dump(t));
  else if (t < 35.2) place(O, OZ, toJan, stand(t));
  else if (t < 36.6) place(O, OZ, toJan, sprinkle(t));
  else if (t < 40.8) place(O, OZ, toJan, stand(t));
  else { const yaw = lerpAng(toJan, toPip, ease(clamp01((t - 41.0) / 0.6)));
    place(O, OZ, yaw, t >= 43.8 && t < 45.1 ? shrug(t, ease(clamp01((t - 43.8) / 0.3))) : t >= 45.1 && t < 48.2 ? offer(t) : stand(t)); }

  // ---- Pip
  const Pp = fx.pip;
  let door = 0;
  if (t < 11.4) Pp.model.visible = false;
  else if (t < 12.8) place(Pp, pipRunIn(t), yawTo(V(0.4, 0, -12), PIP_BY), P.walk(t, 1, 2.2));
  else if (t < 19.6) place(Pp, PIP_BY, yawTo(PIP_BY, OZ), t >= 18.0 ? pipShout(t) : pipTug(t));
  else if (t < 20.5) { const k = clamp01((t - 19.6) / 0.9); place(Pp, pipToLocker(t), k < 0.8 ? yawTo(PIP_BY, PIP_IN) : -Math.PI / 2, P.walk(t, 1, 2.4)); }
  else if (t < 40.6) place(Pp, PIP_IN, -Math.PI / 2, t >= 24.6 && t < 26.6 ? pipShout(t) : pipPeek(t));
  else { const k = clamp01((t - 40.5) / 0.9); const pos = lerpV(PIP_IN, PIP_OUT, ease(k));
    place(Pp, pos, k < 1 ? yawTo(PIP_IN, PIP_OUT) : yawTo(PIP_OUT, OZ), k < 1 ? P.walk(t, 1, 1.6) : t >= 46.6 ? { ...P.idle(t), RightArm: [-70, 0, -10], LeftArm: [-20, 0, 8] } : pipCheeks(t)); }
  if (t >= 19.5 && t < 20.8) door = 1.7;
  else if (t >= 20.8 && t < 21.1) door = lerp(1.7, 0, easeOut((t - 20.8) / 0.3));
  else if (t >= 24.5 && t < 26.8) door = lerp(0, 0.75, easeOut(clamp01((t - 24.5) / 0.3)));
  else if (t >= 26.8 && t < 40.4) door = 0.4;
  else if (t >= 40.4) door = lerp(0.4, 1.7, easeOut(clamp01((t - 40.4) / 0.4)));
  fx.pipDoor.rotation.y = door;

  // ---- the Night Janitor
  const J = fx.janitor;
  J.mop.rotation.set(0.95, 0, 0);
  let heat = 0;
  if (t < JIN) J.model.visible = false;
  else if (t < JIN + 4.4) place(J, V(0.2, 0, janZ(t)), 0, janWalk(t));
  else if (t < 31.6) place(J, JAN, 0, janLoom(t));
  else if (t < 37.4) place(J, V(JAN.x + 0.6 * Math.sin(t * 1.7), 0, JAN.z + 0.6 + 0.3 * Math.sin(t * 2.3)), 0.4 * Math.sin(t * 1.7), t < 32.2 ? janHot(t) : janMop(t));
  else if (t < POP) { heat = clamp01((t - 37.4) / 1.9); place(J, V(JAN.x, 0, JAN.z + 0.6), 0, janHot(t)); }
  else if (t < 40.4) { const k = t - POP - 0.15; place(J, V(JAN.x, 0, JAN.z + 0.6 - Math.max(0, k) * 7), lerpAng(0, Math.PI, clamp01(k / 0.15)), P.walk(t, 0, 2.6)); }
  else if (t < 48.2) J.model.visible = false;
  else place(J, V(0.4, 0, -27.5), 0, t < BACK + 0.6 ? janSob(t) : janRise(t, ease(clamp01((t - BACK - 0.6) / 1.4))));
  const back = t >= BACK && Math.sin(t * 40) > (t < BACK + 0.6 ? 0.2 : -2);
  const popped = t >= POP && !back;
  J.bulb.visible = J.halo.visible = !popped; J.shards.visible = popped;
  const bc = t >= BACK ? evil.clone() : warm.clone().lerp(hot, heat);
  J.bulb.material.color.copy(bc).multiplyScalar(1 + heat * 0.4);
  J.bulb.scale.set(1 + heat * 0.08 * Math.sin(t * 60), 1.15 + heat * 0.1 * Math.sin(t * 47), 1);
  J.halo.material.color.copy(bc); J.halo.scale.setScalar(1 + heat * 0.6 + (t >= BACK ? 0.5 : 0));
  J.bulbLight.color.copy(bc); J.bulbLight.intensity = popped ? 0 : 10 + heat * 30 + (t >= BACK ? 20 : 0);

  // ---- chips: crumbs while eating, the whole bag, then a sprinkle; the Janitor mops them up
  const C = fx.chips, R = fx.chipRand, N = C.count;
  for (let i = 0; i < N; i++) {
    const o = i * 8, crumb = i < 9, wave2 = i >= 125;
    const ts = crumb ? [9.65, 10.45, 11.25][i % 3] + (i / 3 | 0) * 0.04 : wave2 ? SPRINKLE + (i - 125) * 0.045 : DUMP + (i - 9) * 0.011;
    const tc = wave2 ? 36.9 + R[o + 6] * 1.9 : 32.4 + R[o + 6] * 2.4;
    if (t < ts || t >= tc) { C.setMatrixAt(i, zero); continue; }
    const p0 = crumb ? V(-1.75, 2.05, 0.3) : wave2 ? CHIP1 : CHIP0;
    const v = crumb ? V((R[o] - 0.5) * 0.5, 0.2, (R[o + 1] - 0.5) * 0.5) : wave2 ? V((R[o] - 0.3) * 1.2, 0.3, (R[o + 2] - 0.6) * 1.2) : V((R[o] - 0.5) * 2.4, -0.2 + R[o + 1] * 1.4, (R[o + 2] - 0.4) * 2.2);
    const tl = (v.y + Math.sqrt(v.y * v.y + 2 * 9.8 * (p0.y - 0.03))) / 9.8;
    const dt = Math.min(t - ts, tl);
    tmp.set(p0.x + v.x * dt, Math.max(0.03, p0.y + v.y * dt - 4.9 * dt * dt), p0.z + v.z * dt);
    const landed = t - ts >= tl;
    q.setFromEuler(new THREE.Euler(landed ? (R[o + 3] - 0.5) * 0.3 : (t - ts) * 9 + R[o + 3] * 6, R[o + 4] * 6, landed ? 0 : (t - ts) * 7));
    const s = crumb ? 0.6 : 1 + R[o + 5] * 0.4;
    C.setMatrixAt(i, m4.compose(tmp, q, sc.set(s, s, s)));
  }
  C.instanceMatrix.needsUpdate = true;
  return { dark: 0 };
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'ozzie') return (t >= 9.0 && t < 11.4 && Math.sin(t * 2.4) < 0) || (t >= 15.4 && t < 17 && Math.sin(t * 2.4) < 0) ? 'chew' : (t >= 28.0 && t < 40.4) || t >= 44.4 ? 'smirk' : 'base';
  if (id === 'pip') return t >= 46.6 ? 'happy' : t >= 40.4 ? 'shock' : t >= 17.0 && t < 24.6 ? 'shock' : t >= 29.6 && t < 40.4 ? 'shock' : 'base';
  if (id === 'janitor') return t >= BACK ? 'angry' : t < 22.6 ? 'base' : t < 31.6 ? 'angry' : 'scream';
  return 'base';
}
