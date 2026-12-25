// "The Pizza Man... Picked the Wrong House" (56 s): cartoon horror, scary-funny. Episode 2.
// The room runs x -4..4, z -4 (back wall: window at x -1.6, front door at x 1.55) .. 4.5 (TV wall). The porch and lawn are outside (z < -4).
// Pip and her big brother Ozzie sit on the couch at z 0.9 facing the TV (+z). The Pizza Man rings the bell, stares through the
// peephole and the window, bangs on the door... and Ozzie answers it with a frying pan.
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, easeIn, V, lerpV, yawTo, lerpAng, shake, pose, P, bez } from '../common/acting.js';

export const DURATION = 56.0;
const BELL = 9.8, BANGS = [26.5, 27.1, 27.7, 28.5], OPEN = 35.3, BONK = 38.45, FALL = 41.4, CATCH = 42.3, SLAM = 45.0, WAKE = 52.6;
window.FLASHES = [BONK];
const D = Math.PI / 180;

const OZ_SEAT = V(0.15, 0, 0.9), PIP_SEAT = V(-1.4, 0, 0.9), OZ_CNT = V(2.75, 0, 1.15), OZ_DOOR = V(1.45, 0, -1.85), CAM_CNT = V(3.7, 1.4, 2.9);
const PIP_DOOR = V(1.55, 0, -3.35), PIP_ROOM = V(1.6, 0, -0.8), WIN = V(-1.6, 0, -4.0);
const PM_X = 1.55, HEAD_OUT = -4.95, HEAD_IN = -2.95, HEAD_BACK = -5.0;
const tmp = new THREE.Vector3();
const headPos = (fx) => { fx.pizza.model.updateMatrixWorld(true); return fx.pizza.headMesh.getWorldPosition(new THREE.Vector3()); };
const flyBox = (t) => { const k = clamp01((t - FALL - 0.1) / (CATCH - FALL - 0.1)); const a = V(1.5, 1.5, -5.6), b = V(1.45, 0.87, -2.22);
  const p = lerpV(a, b, k); p.y += 4 * 0.7 * k * (1 - k); return p; };

export const SHOTS = [
  // 1. incoming: fly down to the house at night
  { start: 0, end: 3.6, camera(c, u) { const k = ease(u); c.fov = lerp(56, 46, k); c.position.copy(bez(V(-2, 11, -26), V(0, 5.5, -16), V(1.6, 2.2, -9.4), k)); c.lookAt(lerpV(V(0, 2.2, -4), V(1.3, 1.8, -4.2), k)); } },
  // 2. Mom's note on the fridge
  { start: 3.6, end: 6.6, camera(c, u) { c.fov = 38; c.position.copy(lerpV(V(1.3, 1.55, -1.0), V(1.6, 1.52, -1.4), ease(u))); c.lookAt(V(3.12, 1.5, -2.45)); } },
  // 3. Pip watching TV, Ozzie gaming
  { start: 6.6, end: 9.6, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(-0.6, 1.75, 5.4), V(-0.6, 1.7, 4.9), ease(u))); c.lookAt(V(-0.6, 1.15, 0.8)); } },
  // 4. DING-DONG. "Who's that?"
  { start: 9.6, end: 12.0, camera(c, u, s) { c.fov = 40; c.position.copy(lerpV(V(-1.15, 1.65, 3.2), V(-1.2, 1.65, 2.9), ease(u))).add(shake(9.6 + s, s < 0.6 ? 0.01 : 0)); c.lookAt(V(-1.3, 1.45, 0.9)); } },
  // 5. through the peephole
  { start: 12.0, end: 14.8, camera(c, u, s, fx) { c.fov = lerp(100, 92, ease(u)); const h = headPos(fx); c.position.set(PM_X, h.y, -4.13); c.lookAt(h.x, h.y, h.z); } },
  // 6. Pip at the door: "We didn't order pizza."
  { start: 14.8, end: 17.4, camera(c, u) { c.fov = 48; c.position.copy(lerpV(V(-0.2, 1.4, -3.65), V(-0.05, 1.4, -3.7), ease(u))); c.lookAt(V(1.45, 1.25, -3.4)); } },
  // 7. outside: "It's free... just open the door."
  { start: 17.4, end: 20.4, camera(c, u, s, fx) { c.fov = 50; c.position.copy(lerpV(V(5.0, 2.0, -6.9), V(4.7, 2.1, -6.5), ease(u))).add(shake(17.4 + s, 0.006)); const h = headPos(fx); c.lookAt(h.x, h.y - 0.35, h.z - 0.2); } },
  // 8. Pip comes back: "There's a man outside!" Ozzie: "Tell him we don't want any."
  { start: 20.4, end: 23.4, camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(-0.2, 1.7, 4.8), V(-0.1, 1.7, 4.4), ease(u))); c.lookAt(V(0.7, 1.25, -0.4)); } },
  // 9. the window
  { start: 23.4, end: 26.4, camera(c, u, s) { c.fov = 46; c.position.copy(lerpV(V(2.6, 1.6, 1.7), V(2.5, 1.6, 1.3), ease(u))).add(shake(23.4 + s, s > 0.5 && s < 1.5 ? 0.02 : 0)); c.lookAt(V(-1.1, 1.55, -3.4)); } },
  // 10. BANG BANG BANG
  { start: 26.4, end: 29.6, camera(c, u, s) { const b = BANGS.reduce((m, x) => Math.max(m, s + 26.4 >= x ? Math.exp(-(s + 26.4 - x) * 9) : 0), 0);
    c.fov = 60; c.position.copy(lerpV(V(-0.3, 1.8, 5.7), V(-0.3, 1.8, 5.3), ease(u))).add(shake(26.4 + s, 0.05 * b)); c.lookAt(V(-0.2, 1.3, -1.0)); } },
  // 11. Ozzie: "Ugh. I was about to win."
  { start: 29.6, end: 32.0, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(0.3, 1.65, 2.7), V(0.25, 1.65, 2.4), ease(u))); c.lookAt(V(0.15, 1.5, 0.9)); } },
  // 12. the frying pan
  { start: 32.0, end: 35.0, camera(c, u) { c.fov = 52; c.position.copy(lerpV(CAM_CNT, V(3.6, 1.4, 2.6), ease(u))); c.lookAt(V(3.0, 1.05, 1.1)); } },
  // 13. Ozzie opens the door. "Hello, little boy..."
  { start: 35.0, end: 38.2, camera(c, u) { c.fov = 50; const k = ease(clamp01((u - 0.3) / 0.35)); c.position.copy(lerpV(V(-0.4, 1.5, -0.3), V(-0.4, 1.55, -2.3), k)); c.lookAt(lerpV(V(1.5, 1.45, -3.6), V(1.45, 1.5, -2.45), k)); } },
  // 14. BONK!
  { start: 38.2, end: 39.4, camera(c, u, s) { c.fov = 44; c.position.copy(V(-0.35, 1.6, -2.35)).add(shake(38.2 + s, s > 0.25 ? 0.07 * Math.exp(-(s - 0.25) * 4) : 0)); c.lookAt(V(1.45, 1.55, -2.45)); } },
  // 15. "Ooooh... pretty stars..." and down he goes
  { start: 39.4, end: 42.6, camera(c, u, s) { c.fov = 50; c.position.copy(lerpV(V(0.55, 0.9, -0.5), V(0.6, 0.9, -0.8), ease(u))).add(shake(39.4 + s, s > 2.5 && s < 2.9 ? 0.04 : 0)); c.lookAt(V(1.55, 2.1, -6.3)); } },
  // 16. from the porch floor: "Thanks for the pizza." SLAM.
  { start: 42.6, end: 45.6, camera(c, u, s) { c.fov = 50; c.position.copy(lerpV(V(1.6, 0.35, -5.7), V(1.6, 0.4, -5.5), ease(u))).add(shake(42.6 + s, s > 2.4 && s < 2.8 ? 0.03 : 0)); c.lookAt(V(1.45, 1.2, -1.85)); } },
  // 17. "Want a slice?" "...Is it pepperoni?"
  { start: 45.6, end: 49.0, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(-0.6, 1.7, 4.6), V(-0.6, 1.65, 4.2), ease(u))); c.lookAt(V(-0.6, 1.15, 1.2)); } },
  // 18. "Best brother ever."
  { start: 49.0, end: 51.0, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(-1.1, 1.65, 2.8), V(-1.15, 1.65, 2.5), ease(u))); c.lookAt(V(-1.4, 1.5, 0.9)); } },
  // 19. outside: the Pizza Man on the lawn... his eyes open
  { start: 51.0, end: 56.0, camera(c, u, s, fx) { const k = ease(clamp01((u - 0.45) / 0.55)); const h = headPos(fx);
    c.fov = lerp(44, 50, k); c.position.copy(lerpV(V(h.x + 1.6, 2.0, h.z + 1.7), V(5.0, 5.5, -18.0), k)); c.lookAt(lerpV(h, V(0.8, 1.6, -5), k)); } },
];

// ---------------------------------------------------------------- poses
const sit = (drop, o = {}) => ({ Torso: [-6, 0, 0], Head: [0, 0, 0], LeftLeg: [-88, 0, 4], RightLeg: [-88, 0, -4], LeftArm: [-36, 0, -4], RightArm: [-36, 0, 4], drop, ...o });
const ozGame = (t) => sit(0.16, { Head: [16, 0, 0], LeftArm: [-55 + 3 * Math.sin(t * 14), 0, -18], RightArm: [-55 + 3 * Math.sin(t * 17 + 1), 0, 18] });
const ozSit = (t, o = {}) => sit(0.16, { Head: [2 * Math.sin(t * 1.1), 6 * Math.sin(t * 0.5), 0], ...o });
const pipSit = (t, o = {}) => sit(0.15, { Head: [2 * Math.sin(t * 1.2), 4 * Math.sin(t * 0.6), 0], ...o });
const pipCower = (t) => sit(0.15, { Torso: [8, 0, 3 * Math.sin(t * 30)], Head: [6, 0, 0], LeftArm: [-150, 0, -40], RightArm: [-150, 0, 40] });
const stand = (t) => ({ ...P.idle(t), RightArm: [-14, 0, -6], LeftArm: [-12, 0, 6] });
const pipScared = (t) => ({ ...P.idle(t), Torso: [-4, 0, 0], LeftArm: [-60, 0, -24], RightArm: [-60, 0, 24] });
const pipShout = (t) => ({ ...P.idle(t), Head: [-6, 0, 0], LeftArm: [-120, 0, -30], RightArm: [-100 + 30 * Math.sin(t * 9), 0, -30] });
const holdBox = (t) => ({ ...P.idle(t), LeftArm: [-72, 0, -10], RightArm: [-72, 0, 10] });

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); a.lastPose = p; }
function aimHead(a, tx, tz) { a.model.updateMatrixWorld(true); a.headMesh.getWorldPosition(tmp); a.model.position.x += tx - tmp.x; a.model.position.z += tz - tmp.z; }
// the Pizza Man's arms are given relative to the world (degrees from hanging straight down, negative = forward), so leaning keeps them sensible
// splay: legs spread wide (degrees) so his hips, and his face, come down low
function pm(torso, head, larm, rarm, o = {}) { const sp = o.splay || 0; return { Torso: [torso, 0, o.tz || 0], Head: [head, o.hy || 0, o.hz || 0], LeftArm: [larm - torso, 0, o.lz ?? -4], RightArm: [rarm - torso, 0, o.rz ?? 4],
  LeftLeg: o.ll || [0, 0, 2 + sp], RightLeg: o.rl || [0, 0, -2 - sp], drop: -1.75 * (1 - Math.cos(sp * D)) }; }

const lampOn = new THREE.Color(0xfff1d0), lampOff = new THREE.Color(0x3a3530);

export function direct(t, fx) {
  const st = {};
  // ---- lights: the TV flickers; the lamp flickers at the doorbell and while he bangs; the porch light buzzes
  const bang = BANGS.reduce((m, x) => Math.max(m, t >= x ? Math.exp(-(t - x) * 9) : 0), 0);
  let lamp = 1;
  if (t >= BELL && t < BELL + 0.5 && Math.sin(t * 70) > 0.2) lamp = 0.25;
  if (t >= 26.4 && t < 29.6 && (bang > 0.35 || Math.sin(t * 23) > 0.75)) lamp = 0.1;
  fx.lamp.intensity = 13 * lamp; fx.lampGlow.material.color.copy(lamp > 0.5 ? lampOn : lampOff);
  const tvk = 0.7 + 0.3 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1);
  fx.tv.intensity = 5 * tvk; fx.tvScreen.material.color.setHSL(0.58 + 0.05 * Math.sin(t * 1.7), 0.7, 0.55 + 0.15 * tvk);
  const porch = t >= 17.4 && t < 20.4 && Math.sin(t * 41) > 0.6 ? 0.2 : 1;
  fx.porch.intensity = 9 * porch; fx.porchBulb.material.color.setRGB(porch, porch * 0.82, porch * 0.48);
  fx.winLight.intensity = t >= 23.4 && t < 26.4 ? 5 : 1.5;

  // ---- the door: shakes when he bangs, opens for Ozzie, slams after "thanks for the pizza"
  let door = 0.05 * bang;
  if (t >= OPEN && t < OPEN + 0.6) door = lerp(0, 1.45, ease((t - OPEN) / 0.6));
  else if (t >= OPEN + 0.6 && t < SLAM) door = 1.45;
  else if (t >= SLAM && t < SLAM + 0.28) door = lerp(1.45, 0, easeIn((t - SLAM) / 0.28));
  fx.door.rotation.y = door;

  // ---- Ozzie
  const O = fx.ozzie; fx.bag.visible = false;
  let ozp;
  if (t < 30.6) place(O, OZ_SEAT, 0, ozp = t >= 30.0 ? ozSit(t, { LeftArm: [-40, 0, -10], RightArm: [-40, 0, 10] }) : ozGame(t));
  else if (t < 32.0) { const k = ease(clamp01((t - 30.8) / 0.6)); place(O, OZ_SEAT, 0, mix2(ozSit(t), stand(t), k)); O.model.position.z = lerp(0.9, 1.6, k); }
  else if (t < 35.0) { const reach = t >= 32.2 && t < 32.8; const turn = ease(clamp01((t - 33.6) / 0.4));
    place(O, OZ_CNT, lerpAng(Math.PI / 2, yawTo(OZ_CNT, V(CAM_CNT.x, 0, CAM_CNT.z)), turn), reach ? { ...stand(t), RightArm: [-78, 0, -4] } : { ...stand(t), RightArm: [t >= 32.8 ? -38 : -14, 0, -6] }); }
  else if (t < 45.6) {
    let ra = 32, la = -12;
    if (t >= OPEN - 0.1 && t < OPEN + 0.5) la = -62;
    if (t >= BONK - 0.5 && t < BONK - 0.2) ra = lerp(32, 160, easeOut((t - BONK + 0.5) / 0.3));
    else if (t >= BONK - 0.2 && t < BONK) ra = lerp(160, 229, easeIn((t - BONK + 0.2) / 0.2));
    else if (t >= BONK && t < BONK + 0.5) ra = 229;
    else if (t >= BONK + 0.5) ra = lerp(229, 330, ease(clamp01((t - BONK - 0.5) / 0.5)));
    const hop = 0.3 * Math.max(0, Math.sin(clamp01((t - BONK + 0.35) / 0.6) * Math.PI));
    const p = t >= CATCH - 0.25 ? holdBox(t) : { ...P.idle(t), RightArm: [ra, 0, -6], LeftArm: [la, 0, 6], drop: hop };
    place(O, OZ_DOOR, Math.PI, p);
  }
  else { const offer = t >= 45.8 && t < 48.9; place(O, OZ_SEAT, 0, ozSit(t, offer ? { RightArm: [-68, 0, -30], Head: [0, -20, 0] } : t >= 48.9 ? { RightArm: [-95 + 10 * Math.sin(t * 3), 0, 18] } : {})); }
  fx.console.visible = t < 30.8;
  fx.conScreen.material.color.setHSL((t * 0.4) % 1, 0.8, 0.6);
  fx.panCounter.visible = t < 32.6; fx.ozPan.visible = t >= 32.6 && t < CATCH - 0.1; fx.panFloor.visible = t >= CATCH - 0.1 && t < 45.6;
  fx.ozBox.visible = t >= CATCH && t < 45.6; fx.tableBox.visible = t >= 45.6;
  fx.ozSlice.visible = (t >= 45.6 && t < 48.9) || t >= 49.6; fx.pipSlice.visible = t >= 48.9;

  // ---- Pip
  const Pp = fx.pip;
  if (t < 11.6) place(Pp, PIP_SEAT, 0, pipSit(t, t >= BELL ? { Head: [-4, 30 * ease(clamp01((t - BELL - 0.2) / 0.4)), 0], LeftArm: [-60, 0, -20], RightArm: [-60, 0, 20] } : {}));
  else if (t < 20.4) place(Pp, PIP_DOOR, Math.PI, t >= 15.0 && t < 17.3 ? { ...P.idle(t), Head: [-4, 50 * ease(clamp01((t - 15.0) / 0.4)), 0], LeftArm: [-30, 0, -8], RightArm: [-40, 0, 8] } : t >= 17.3 ? pipScared(t) : stand(t));
  else if (t < 22.0) { const k = clamp01((t - 20.4) / 1.4); place(Pp, lerpV(PIP_DOOR, PIP_ROOM, ease(k)), k < 1 ? yawTo(PIP_DOOR, PIP_ROOM) : yawTo(PIP_ROOM, OZ_SEAT), k < 1 ? P.walk(t, 1, 2.2) : pipScared(t)); }
  else if (t < 26.4) { const k = ease(clamp01((t - 23.6) / 0.3)); place(Pp, PIP_ROOM, lerpAng(yawTo(PIP_ROOM, OZ_SEAT), yawTo(PIP_ROOM, WIN), k), t >= 23.9 ? pipShout(t) : pipScared(t)); }
  else if (t < 45.6) place(Pp, PIP_SEAT, 0, t >= 28.0 && t < 29.5 ? pipSit(t, { LeftArm: [-120, 0, -30], RightArm: [-100 + 30 * Math.sin(t * 9), 0, -20], Head: [0, -25, 0] }) : pipCower(t));
  else place(Pp, PIP_SEAT, 0, pipSit(t, t >= 48.9 ? { LeftArm: [-104 + 10 * Math.max(0, Math.sin(t * 4)), 0, -24], Head: [-4, 10, 0] } : { Head: [0, 22, 0] }));

  // ---- the Pizza Man
  const M = fx.pizza;
  let fall = 0;
  M.stars.visible = t >= BONK; M.stars.rotation.y = t * 4; M.bump.scale.setScalar(t >= BONK ? Math.min(1, (t - BONK) * 8) : 0.001);
  M.headMesh.scale.set(1, t >= BONK && t < BONK + 0.15 ? 0.85 : 1.12, 0.95);
  if (t < 11.6) M.model.visible = false;
  else if (t < 17.4) { place(M, V(PM_X, 0, -6.5), 0, pm(66, -72, -75, -10, { hy: 6 * Math.sin(t * 0.9) })); aimHead(M, PM_X, -5.4); }
  else if (t < 23.4) { place(M, V(PM_X, 0, -6), 0, pm(34, -30, -75, -40 + 8 * Math.sin(t * 2), { hy: t > 18.4 ? 70 * ease(clamp01((t - 18.4) / 1.2)) : 0, hz: 6 * Math.sin(t * 0.7) })); aimHead(M, PM_X - 0.1, -4.55); }
  else if (t < 26.4) { place(M, V(-1.6, 0, -6), 0, pm(95, -88, -60, -20, { hz: 14 * Math.sin(t * 1.3), splay: 30 })); aimHead(M, -1.6, -4.5); }
  else if (t < OPEN) { const hit = Math.max(0, Math.sin((t - 26.5) * Math.PI / 0.6)); place(M, V(PM_X, 0, -5.9), 0, pm(20, -10, -75, -70 - 40 * hit)); }
  else if (t < BONK) { const k = ease(clamp01((t - OPEN - 0.4) / 0.9)); place(M, V(PM_X, 0, -6), 0, LEAN(t)); aimHead(M, PM_X - 0.05, lerp(HEAD_OUT, HEAD_IN, k)); }
  else if (t < BONK + 0.7) { const k = ease(clamp01((t - BONK - 0.15) / 0.55)); place(M, V(PM_X, 0, -6), 0, LEAN(t)); aimHead(M, PM_X - 0.05, lerp(HEAD_IN, HEAD_BACK, k)); }
  else if (t < BONK + 1.2) { const k2 = ease(clamp01((t - BONK - 0.7) / 0.4)); const z = backZ(M, t);
    place(M, V(PM_X, 0, z), 0, pm(lerp(95, 6, k2), lerp(-88, -8, k2), lerp(-75, -40, k2), lerp(-40, -120, k2), { splay: lerp(30, 0, k2) })); }
  else if (t < FALL) { const w = Math.sin(t * 3.2); place(M, V(PM_X + 0.15 * w, 0, backZ(M, t)), 0, pm(4, -6, -30 + 30 * w, -90 - 30 * w, { tz: 10 * w, hz: -14 * w, ll: [10 * w, 0, 6], rl: [-10 * w, 0, -6] })); }
  else { fall = easeIn(clamp01((t - FALL) / 0.55)); const wake = t >= WAKE ? ease(clamp01((t - WAKE - 0.4) / 0.6)) : 0;
    place(M, V(PM_X, 0.06 * fall, backZ(M, t)), 0, pm(0, lerp(-6, 0, fall) - 24 * wake, lerp(-40, -20, fall), lerp(-120, -170, fall), { lz: -60 * fall, rz: 60 * fall, hy: -55 * wake }));
    M.model.rotation.x = -1.47 * fall; }
  const lp = M.lastPose; if (lp) M.boxPivot.rotation.x = -(lp.LeftArm[0] + lp.Torso[0]) * D;
  M.pizzaBox.visible = t < FALL + 0.1;
  fx.flyBox.visible = t >= FALL + 0.1 && t < CATCH; if (fx.flyBox.visible) { fx.flyBox.position.copy(flyBox(t)); fx.flyBox.rotation.set((t - FALL) * 5, (t - FALL) * 3, 0); }
  st.noBlob2 = fall > 0.2;
  st.peep = t >= 12.0 && t < 14.8 ? 1 : 0;
  return st;
}
const LEAN = (t) => pm(95, -88, -75, -40 + 20 * Math.sin(t * 3), { splay: 30 });
let _backZ = null;   // where his feet end up after he staggers back (computed once)
function backZ(M, t) { if (_backZ === null) { place(M, V(PM_X, 0, -6), 0, LEAN(t)); aimHead(M, PM_X - 0.05, HEAD_BACK); _backZ = M.model.position.z; } return _backZ; }
function mix2(p, q, k) { const o = {}; for (const key of new Set([...Object.keys(p), ...Object.keys(q)])) { const x = p[key] ?? (key === 'drop' ? 0 : [0, 0, 0]), y = q[key] ?? (key === 'drop' ? 0 : [0, 0, 0]); o[key] = typeof x === 'number' ? lerp(x, y, k) : x.map((v, i) => lerp(v, y[i], k)); } return o; }

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'ozzie') return t >= 42.4 && t < 45.6 ? 'smirk' : t >= 49.6 ? 'chew' : t >= 46.0 ? 'smirk' : 'base';
  if (id === 'pip') return t >= 49.0 ? 'happy' : t >= 45.6 ? 'base' : t >= BELL && t < 11.6 ? 'shock' : t >= 17.3 ? 'shock' : 'base';
  if (id === 'pizza') return t >= WAKE ? 'evil' : t >= BONK ? 'dizzy' : t >= 25.0 && t < OPEN ? 'angry' : 'base';
  return 'base';
}
