// "The Night Janitor... Picked the Wrong Kid" (29.5 s): cartoon horror with a funny twist.
// Hallway runs along z (lights at z 6 .. -29.5); lockers on both walls; Pip's big locker on the right wall at z -1.
// Ozzie leans on the left lockers at (-2.0, 0.3) eating chips. The Janitor walks up the hall and stops at (0.2, -3.0).
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, easeIn, V, lerpV, yawTo, lerpAng, shake, pose, P, bez } from '../common/acting.js';

export const DURATION = 29.5;
const POP = 21.8;
window.FLASHES = [POP];

const OZ = V(-2.0, 0, 0.3), JAN = V(0.2, 0, -3.0), PIP_IN = V(2.62, 0, -1.0), PIP_OUT = V(-0.3, 0, -1.3);
const janZ = (t) => lerp(-18, JAN.z, clamp01((t - 7.6) / 4.6));
const CHIP0 = V(-1.15, 2.7, -0.6);

export const SHOTS = [
  // 1. incoming: glide down the hallway to Ozzie
  { start: 0, end: 2.8, camera(c, u) { const k = ease(u); c.fov = lerp(58, 50, k); c.position.copy(bez(V(0.4, 3.9, 11), V(0.8, 3.2, 7), V(1.0, 2.3, 4.2), k)); c.lookAt(lerpV(V(0, 2.2, -12), V(-1.9, 1.9, 0.3), k)); } },
  // 2. the sign and the clock: NO MESS AFTER MIDNIGHT
  { start: 2.8, end: 5.0, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(0.2, 2.6, 3.9), V(0.6, 2.6, 3.4), ease(u))); c.lookAt(V(2.97, 2.5, 2.4)); } },
  // 3. Ozzie, eating chips
  { start: 5.0, end: 7.6, camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(0.8, 2.15, 1.6), V(0.4, 2.15, 1.2), ease(u))); c.lookAt(V(-2.0, 1.9, 0.3)); } },
  // 4a. down the hall: the lights go out one by one, something tall is coming
  { start: 7.6, end: 9.0, camera(c, u) { c.fov = 48; c.position.copy(lerpV(V(-1.1, 1.8, 3.0), V(-1.0, 1.7, 2.6), ease(u))); c.lookAt(V(0.2, 2.8, -16)); } },
  // 4b. the bulb head: "You... made... a MESS."
  { start: 9.0, end: 10.3, camera(c, u, s) { const z = janZ(9 + s); c.fov = 46; c.position.set(0.9, 4.5, z + 5.6); c.lookAt(0.2, 5.0, z); } },
  // 5. Pip in the locker: "Ozzie! RUN!"
  { start: 10.3, end: 12.4, camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(0.5, 1.95, 1.3), V(0.7, 1.95, 1.0), ease(u))); c.lookAt(V(2.5, 1.95, -1.0)); } },
  // 6. Ozzie, unbothered: "A mess? You mean... this?"
  { start: 12.4, end: 14.8, camera(c, u) { c.fov = 44; c.position.copy(lerpV(V(-0.4, 2.25, -1.5), V(-0.6, 2.25, -1.2), ease(u))); c.lookAt(V(-2.0, 2.15, 0.3)); } },
  // 7. he dumps the whole bag on the floor
  { start: 14.8, end: 17.0, camera(c, u) { c.fov = 58; c.position.copy(lerpV(V(1.6, 3.2, 6.6), V(1.4, 3.2, 6.0), ease(u))); c.lookAt(V(-0.7, 2.9, -1.4)); } },
  // 8. "NOOOO!" frantic mopping
  { start: 17.0, end: 20.0, camera(c, u, s) { c.fov = 56; c.position.copy(lerpV(V(2.0, 3.0, 4.2), V(1.8, 3.0, 3.7), ease(u))).add(shake(17 + s, 0.02)); c.lookAt(V(0, 2.8, -2.4)); } },
  // 9. the bulb overheats... POP!
  { start: 20.0, end: 22.4, camera(c, u, s) { c.fov = 48; c.position.copy(V(1.4, 4.4, 2.6)).add(shake(20 + s, s > 1.8 ? 0.06 : 0.012 * s)); c.lookAt(V(0.2, 4.6, -2.4)); } },
  // 10. lights out. Pip: "Did you just beat him... with CHIPS?"
  { start: 22.4, end: 25.2, camera(c, u) { c.fov = 48; c.position.copy(lerpV(V(1.0, 2.2, 3.2), V(0.8, 2.2, 2.9), ease(u))); c.lookAt(V(-1.1, 1.9, -0.5)); } },
  // 11. "He started it."
  { start: 25.2, end: 27.0, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(1.0, 2.35, 1.8), V(0.8, 2.35, 1.5), ease(u))); c.lookAt(V(-2.0, 2.15, 0.3)); } },
  // 12. pull back: the janitor sobbing at the far end
  { start: 27.0, end: 29.5, camera(c, u) { const k = ease(u); c.fov = 50; c.position.copy(lerpV(V(0.6, 2.4, 4.2), V(0.2, 3.4, 8.0), k)); c.lookAt(lerpV(V(-0.8, 1.9, -1), V(0, 1.8, -16), k)); } },
];

// ---------------------------------------------------------------- poses
const lean = (t) => ({ ...P.idle(t), Torso: [-3, 0, 2], Head: [2, 0, 0] });
const eat = (t) => { const k = Math.max(0, Math.sin(t * 2.4)); return { ...lean(t), RightArm: [-55, 0, 6], LeftArm: [-40 - 72 * k, 0, -8 - 16 * k], Head: [4 - 6 * k, 0, 0] }; };
const shrug = (t, k) => ({ ...P.idle(t), Head: [0, 0, 10 * k], RightArm: [-30 - 20 * k, 0, -10 - 40 * k], LeftArm: [-30 - 20 * k, 0, 10 + 40 * k], Torso: [0, 0, 0] });
const dump = (t) => ({ ...P.idle(t), Torso: [-4, 0, 0], RightArm: [-158 + 8 * Math.sin(t * 22), 0, 12], LeftArm: [-20, 0, 8], Head: [-10, 0, 0] });
const janWalk = (t) => { const w = P.walk(t, 0, 0.75); return { ...w, Torso: [16, 0, 0], Head: [8 + 4 * Math.sin(t * 1.5), 0, 0], RightArm: [-28 + (w.RightArm?.[0] || 0) * 0.3, 0, -4] }; };
const janLoom = (t) => ({ Torso: [24, 0, 0], Head: [18, 0, 6 * Math.sin(t * 0.8)], LeftArm: [-40, 0, 18], RightArm: [-25, 0, -6], LeftLeg: [-4, 0, 3], RightLeg: [4, 0, -3] });
const janMop = (t) => { const s = Math.sin(t * 15), c = Math.cos(t * 15);
  return { Torso: [38, 0, 6 * s], Head: [10, 12 * s, 0], RightArm: [-30 + 18 * c, 0, -8 + 28 * s], LeftArm: [-55 + 14 * c, 0, -30 + 20 * s], LeftLeg: [-12 * s, 0, 6], RightLeg: [12 * s, 0, -6], drop: -0.15 }; };
const janHot = (t) => ({ ...janLoom(t), Torso: [10, 0, 0], Head: [-6, 0, 0], RightArm: [-120 + 20 * Math.sin(t * 20), 0, -30], LeftArm: [-120 - 20 * Math.sin(t * 20), 0, 30] });
const janSob = (t) => ({ Torso: [30, 0, 0], Head: [30, 0, 0], LeftArm: [-150, 0, -38], RightArm: [-150, 0, 38], LeftLeg: [-82, 0, 10], RightLeg: [-82, 0, -10], drop: -1.9 + 0.05 * Math.sin(t * 9) });
const pipShout = (t) => ({ ...P.idle(t), Head: [-6, 0, 0], LeftArm: [-120, 0, -30], RightArm: [-100 + 30 * Math.sin(t * 9), 0, -30] });
const pipPeek = (t) => ({ ...P.idle(t), Torso: [6, 0, 0], LeftArm: [-70, 0, -20], RightArm: [-70, 0, 20] });
const pipCheeks = (t) => ({ ...P.idle(t), Head: [-4, 0, 6 * Math.sin(t * 2)], LeftArm: [-150, 0, -42], RightArm: [-150, 0, 42] });

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); }
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), tmp = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
const warm = new THREE.Color(0xfff6c0), hot = new THREE.Color(0xff3a1a), dim = new THREE.Color(0x2a2f2c), tubeOn = new THREE.Color(0xeaffef);

export function direct(t, fx) {
  // ---- lights: the far ones die as the Janitor arrives; the near ones flicker; everything goes out at the POP
  const out = t >= POP;
  fx.lights.forEach((l, i) => {
    const z = l.position.z;
    const deadAt = z < -10 ? 7.65 + (29.5 + z) * 0.05 : 99;
    let on = t < deadAt ? 1 : 0;
    if (t >= 7.6 && t < POP && z > -10) on = (Math.sin(t * 37 + i * 3) > -0.85 && Math.sin(t * 13.3 + i) > -0.9) ? 1 : 0.15;
    if (out) on = 0;
    l.intensity = 16 * on; fx.tubes[i].material.color.copy(on > 0.5 ? tubeOn : dim);
  });
  fx.hemi.intensity = out ? 0.75 : 0.7; fx.moon.intensity = out ? 7 : 0; fx.farLight.intensity = t >= 27 ? 10 : 0;
  fx.exitLight.intensity = out ? 9 : 6;

  // ---- Ozzie
  const O = fx.ozzie;
  const toJan = yawTo(OZ, JAN), toPip = yawTo(OZ, PIP_OUT);
  if (t < 12.4) place(O, OZ, Math.PI / 2, t < 7.6 ? eat(t) : lean(t));
  else if (t < 14.8) place(O, OZ, lerpAng(Math.PI / 2, toJan, ease(clamp01((t - 12.4) / 0.5))), { ...P.idle(t), RightArm: [-40, 0, 6], LeftArm: [-35 - 20 * Math.max(0, Math.sin(t * 4)), 0, 14] });
  else if (t < 16.8) place(O, OZ, toJan, dump(t));
  else if (t < 22.6) place(O, OZ, toJan, { ...P.idle(t), RightArm: [-22, 0, -6], LeftArm: [-18, 0, 6] });
  else place(O, OZ, lerpAng(toJan, toPip, ease(clamp01((t - 23.4) / 0.6))), t >= 25.3 && t < 26.8 ? shrug(t, ease(clamp01((t - 25.3) / 0.3))) : { ...P.idle(t), RightArm: [-22, 0, -6], LeftArm: [-18, 0, 6] });
  fx.bag.rotation.set(0, 0, 0);

  // ---- Pip
  const Pp = fx.pip;
  const door = t < 10.3 ? 0 : t < 12.4 ? lerp(0, 0.85, easeOut(clamp01((t - 10.3) / 0.3))) : t < 22.4 ? 0.45 : lerp(0.45, 1.7, easeOut(clamp01((t - 22.4) / 0.4)));
  fx.pipDoor.rotation.y = door;
  if (t < 22.6) place(Pp, PIP_IN, -Math.PI / 2, t >= 10.3 && t < 12.4 ? pipShout(t) : pipPeek(t));
  else { const k = clamp01((t - 22.5) / 0.9); const pos = lerpV(PIP_IN, PIP_OUT, ease(k));
    place(Pp, pos, k < 1 ? yawTo(PIP_IN, PIP_OUT) : yawTo(PIP_OUT, OZ), k < 1 ? P.walk(t, 1, 1.6) : pipCheeks(t)); }

  // ---- the Night Janitor
  const J = fx.janitor;
  J.mop.rotation.set(0.95, 0, 0);
  let heat = 0;
  if (t < 7.6) J.model.visible = false;
  else if (t < 12.2) place(J, V(0.2, 0, janZ(t)), 0, janWalk(t));
  else if (t < 17.0) place(J, JAN, 0, janLoom(t));
  else if (t < 20.0) place(J, V(JAN.x + 0.6 * Math.sin(t * 1.7), 0, JAN.z + 0.6 + 0.3 * Math.sin(t * 2.3)), 0.4 * Math.sin(t * 1.7), t < 17.5 ? janHot(t) : janMop(t));
  else if (t < POP) { heat = clamp01((t - 20.0) / 1.7); place(J, V(JAN.x, 0, JAN.z + 0.6), 0, janHot(t)); }
  else if (t < 22.4) { const k = t - POP - 0.1; place(J, V(JAN.x, 0, JAN.z + 0.6 - Math.max(0, k) * 7), lerpAng(0, Math.PI, clamp01(k / 0.15)), P.walk(t, 0, 2.6)); }
  else if (t < 27.0) J.model.visible = false;
  else place(J, V(0.4, 0, -27.5), 0, janSob(t));
  const popped = t >= POP;
  J.bulb.visible = J.halo.visible = !popped; J.shards.visible = popped;
  const bc = warm.clone().lerp(hot, heat);
  J.bulb.material.color.copy(bc).multiplyScalar(1 + heat * 0.4);
  J.bulb.scale.set(1 + heat * 0.08 * Math.sin(t * 60), 1.15 + heat * 0.1 * Math.sin(t * 47), 1);
  J.halo.material.color.copy(bc); J.halo.scale.setScalar(1 + heat * 0.6);
  J.bulbLight.color.copy(bc); J.bulbLight.intensity = popped ? 0 : 10 + heat * 30;

  // ---- chips: a few crumbs while eating, then the whole bag; the Janitor mops them up
  const C = fx.chips, R = fx.chipRand, N = C.count;
  for (let i = 0; i < N; i++) {
    const o = i * 8, crumb = i < 9;
    const ts = crumb ? [5.45, 6.25, 7.05][i % 3] + (i / 3 | 0) * 0.04 : 15.1 + (i - 9) * 0.011;
    const tc = 17.7 + R[o + 6] * 2.1;
    if (t < ts || t >= tc) { C.setMatrixAt(i, zero); continue; }
    const p0 = crumb ? V(-1.75, 2.05, 0.3) : CHIP0;
    const v = crumb ? V((R[o] - 0.5) * 0.5, 0.2, (R[o + 1] - 0.5) * 0.5) : V((R[o] - 0.5) * 2.4, -0.2 + R[o + 1] * 1.4, (R[o + 2] - 0.4) * 2.2);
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
  if (id === 'ozzie') return t >= 5.0 && t < 7.6 && Math.sin(t * 2.4) < 0 ? 'chew' : (t >= 13.8 && t < 22.4) || t >= 26.4 ? 'smirk' : 'base';
  if (id === 'pip') return t >= 10.3 && t < 12.4 ? 'base' : t >= 14.8 ? 'shock' : 'base';
  if (id === 'janitor') return t < 9.0 ? 'base' : t < 17.0 ? 'angry' : 'scream';
  return 'base';
}
