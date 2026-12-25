// "The Pizza Man Came Back" (Part 2, 82 s): cartoon horror, scary-funny.
// Same house as Part 1. He gets up off the lawn, knocks, appears at the window with "dessert", cuts the power and pokes his long
// fingers through the mail slot. Pip calls the emergency line; Ozzie bonks the fingers with the frying pan; a police car arrives and
// he runs. He leaves a cake on the doormat: "SEE YOU SOON".
import * as THREE from 'three';
import { lerp, clamp01, ease, easeOut, easeIn, V, lerpV, yawTo, lerpAng, shake, pose, P, bez } from '../common/acting.js';

export const DURATION = 82.0;
const KNOCKS = [12.3, 12.9, 13.5], PM_WIN = 20.5, CUT = 28.2, POWER = 66.8, SLOT = 46.4, BONK = 54.8, CAR0 = 59.0, RUN = 63.6, OPEN = 67.0, LID = 70.4;
window.FLASHES = [BONK];
const D = Math.PI / 180;

const OZ_SEAT = V(0.15, 0, 0.9), PIP_SEAT = V(-1.4, 0, 0.9), OZ_DOOR = V(1.45, 0, -1.85), OZ_LOCK = V(1.35, 0, -3.35), OZ_SLOT = V(1.3, 0, -2.75);
const PIP_DOOR = V(1.55, 0, -3.35), PIP_ROOM = V(1.6, 0, -0.8), PIP_WIN = V(-0.6, 0, -3.0), PIP_END = V(-0.2, 0, -2.4), WIN = V(-1.6, 0, -4.0);
const PM_LAWN = V(1.55, 0, -6.5), PM_PORCH = V(2.0, 0, -5.0), PM_AWAY = V(10.5, 0, -9.5);
const tmp = new THREE.Vector3();
const wpos = (o) => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); };
const headPos = (fx) => { fx.pizza.model.updateMatrixWorld(true); return fx.pizza.headMesh.getWorldPosition(new THREE.Vector3()); };
const carX = (t) => lerp(-26, -2.0, easeOut(clamp01((t - CAR0) / 4.2)));
const flashOn = (t) => Math.sin(t * Math.PI * 4.4) > 0;    // red / blue swap

export const SHOTS = [
  // 1. incoming: fly down to the house, later that night
  { start: 0, end: 4.0, camera(c, u) { const k = ease(u); c.fov = lerp(56, 46, k); c.position.copy(bez(V(-2, 11, -26), V(0, 5.5, -16), V(1.6, 2.2, -9.6), k)); c.lookAt(lerpV(V(0, 2.2, -4), V(1.3, 1.5, -5.5), k)); } },
  // 2. on the lawn: his eyes open... and he rises
  { start: 4.0, end: 8.0, camera(c, u, s, fx) { const h = headPos(fx); c.fov = 48; c.position.copy(lerpV(V(3.0, 1.3, -4.5), V(2.9, 1.5, -4.7), ease(u))); c.lookAt(lerpV(V(1.55, 0.5, -8.0), h, ease(clamp01((u - 0.3) / 0.6)))); } },
  // 3. inside: "Do you think he's gone?" "He's gone."
  { start: 8.0, end: 12.0, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(-0.6, 1.75, 5.4), V(-0.6, 1.7, 4.9), ease(u))); c.lookAt(V(-0.6, 1.15, 0.8)); } },
  // 4. KNOCK. KNOCK. KNOCK.
  { start: 12.0, end: 15.0, camera(c, u, s) { const b = KNOCKS.reduce((m, x) => Math.max(m, s + 12 >= x ? Math.exp(-(s + 12 - x) * 10) : 0), 0);
    c.fov = 50; c.position.copy(lerpV(V(-0.2, 1.65, 3.6), V(-0.1, 1.65, 3.2), ease(u))).add(shake(12 + s, 0.03 * b)); c.lookAt(V(0.5, 1.3, -2)); } },
  // 5. the peephole: nobody there
  { start: 15.0, end: 19.0, camera(c, u) { c.fov = lerp(96, 90, ease(u)); c.position.set(1.55, 1.55, -4.13); c.lookAt(lerp(1.0, 2.1, ease(u)), 0.8, -6.5); } },
  // 6. "Pip... don't look at the window."
  { start: 19.0, end: 23.0, camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(0.35, 1.55, 3.1), V(0.3, 1.55, 2.8), ease(u))); c.lookAt(V(-1.6, 1.6, -4.0)); } },
  // 7. "Did somebody order... DESSERT?"
  { start: 23.0, end: 27.0, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(-1.15, 1.65, -1.5), V(-1.3, 1.65, -2.0), ease(u))); c.lookAt(V(-1.6, 1.65, -4.4)); } },
  // 8. Pip screams... the power goes out
  { start: 27.0, end: 31.0, camera(c, u, s) { c.fov = 46; c.position.copy(lerpV(V(2.6, 1.6, 1.7), V(2.5, 1.6, 1.3), ease(u))).add(shake(27 + s, s > 1.1 && s < 1.5 ? 0.02 : 0)); c.lookAt(V(-1.1, 1.55, -3.4)); } },
  // 9. Ozzie in the dark: "Okay. Now I'm a little worried."
  { start: 31.0, end: 34.2, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(0.3, 1.65, 2.7), V(0.25, 1.65, 2.4), ease(u))); c.lookAt(V(0.15, 1.5, 0.9)); } },
  // 10. Pip: "I'm calling for help!"
  { start: 34.2, end: 37.0, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(1.75, 1.4, 1.2), V(1.7, 1.4, 0.9), ease(u))); c.lookAt(V(1.6, 1.25, -0.8)); } },
  // 11. the phone: EMERGENCY
  { start: 37.0, end: 39.8, camera(c, u, s, fx) { const p = wpos(fx.phoneScreen); c.fov = 40; c.position.set(p.x + 0.04, p.y + 0.04, p.z + lerp(0.5, 0.4, ease(u))); c.lookAt(p); } },
  // 12. Pip, lit by the phone: "A pizza man is trying to get in!"
  { start: 39.8, end: 42.4, camera(c, u) { c.fov = 40; c.position.copy(lerpV(V(1.7, 1.4, 0.7), V(1.65, 1.4, 0.45), ease(u))); c.lookAt(V(1.6, 1.3, -0.8)); } },
  // 13. "Lock the door and stay inside." Ozzie locks it.
  { start: 42.4, end: 46.0, camera(c, u) { c.fov = 48; c.position.copy(lerpV(V(0.1, 1.45, -1.6), V(0.25, 1.45, -1.9), ease(u))); c.lookAt(V(1.4, 1.1, -3.7)); } },
  // 14. the mail slot opens... long grey fingers
  { start: 46.0, end: 50.0, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(0.25, 0.85, -2.9), V(0.45, 0.85, -3.2), ease(u))); c.lookAt(V(1.55, 0.8, -3.95)); } },
  // 15. "Not the pan AGAIN!" "It worked last time."
  { start: 50.0, end: 54.2, camera(c, u) { c.fov = 64; c.position.copy(lerpV(V(0.8, 1.4, -3.88), V(0.85, 1.4, -3.92), ease(u))); c.lookAt(V(1.3, 1.25, -2.75)); } },
  // 16. BONK! "OWWWW!"
  { start: 54.2, end: 57.0, camera(c, u, s) { c.fov = 48; c.position.copy(V(0.1, 1.0, -3.2)).add(shake(54.2 + s, s > 0.6 ? 0.05 * Math.exp(-(s - 0.6) * 4) : 0)); c.lookAt(V(1.4, 0.95, -3.4)); } },
  // 17. red and blue lights through the window: "The police! They're HERE!"
  { start: 57.0, end: 61.0, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(1.9, 1.5, 0.5), V(1.7, 1.5, 0.1), ease(u))); c.lookAt(V(-1.0, 1.5, -3.6)); } },
  // 18. on the porch: "Uh oh."
  { start: 61.0, end: 63.6, camera(c, u, s, fx) { const h = headPos(fx); c.fov = 50; c.position.copy(lerpV(V(5.2, 2.0, -7.2), V(4.9, 2.1, -6.9), ease(u))); c.lookAt(h.x, h.y - 0.35, h.z); } },
  // 19. from the street: the police car, and he runs for the trees
  { start: 63.6, end: 66.5, camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(-1.0, 3.6, -26.0), V(-0.8, 3.7, -25.5), ease(u))); c.lookAt(V(3.5, 0.9, -9)); } },
  // 20. the power comes back; Ozzie opens the door: something on the doormat
  { start: 66.5, end: 70.0, camera(c, u) { c.fov = 50; c.position.copy(lerpV(V(0.5, 1.45, -0.4), V(0.6, 1.45, -0.7), ease(u))); c.lookAt(V(1.55, 0.9, -5.0)); } },
  // 21. "Free cake." "Ozzie... read it."
  { start: 70.0, end: 73.6, camera(c, u) { c.fov = 46; c.position.copy(lerpV(V(1.0, 1.55, -0.2), V(1.05, 1.55, -0.5), ease(u))); c.lookAt(V(1.4, 1.15, -1.9)); } },
  // 22. the cake: SEE YOU SOON
  { start: 73.6, end: 75.6, camera(c, u, s, fx) { const p = wpos(fx.cakeBox); const q = fx.cakeBox.localToWorld(new THREE.Vector3(0, lerp(1.25, 1.05, ease(u)), 0.5)); c.fov = 40; c.position.copy(q); c.lookAt(p); } },
  // 23. pan from the kids in the doorway to the trees... two red eyes
  { start: 75.6, end: 82.0, camera(c, u) { const k = ease(clamp01((u - 0.12) / 0.4)); c.fov = lerp(48, 40, k); c.position.copy(lerpV(V(3.0, 1.6, -7.6), V(3.4, 1.7, -8.6), u)); c.lookAt(lerpV(V(1.3, 1.25, -2.6), V(-6.2, 1.9, -8.1), k)); } },
];

// ---------------------------------------------------------------- poses
const sit = (drop, o = {}) => ({ Torso: [-6, 0, 0], Head: [0, 0, 0], LeftLeg: [-88, 0, 4], RightLeg: [-88, 0, -4], LeftArm: [-36, 0, -4], RightArm: [-36, 0, 4], drop, ...o });
const ozGame = (t) => sit(0.16, { Head: [16, 0, 0], LeftArm: [-55 + 3 * Math.sin(t * 14), 0, -18], RightArm: [-55 + 3 * Math.sin(t * 17 + 1), 0, 18] });
const ozSit = (t, o = {}) => sit(0.16, { Head: [2 * Math.sin(t * 1.1), 6 * Math.sin(t * 0.5), 0], ...o });
const pipSit = (t, o = {}) => sit(0.15, { Head: [2 * Math.sin(t * 1.2), 4 * Math.sin(t * 0.6), 0], ...o });
const stand = (t) => ({ ...P.idle(t), RightArm: [-14, 0, -6], LeftArm: [-12, 0, 6] });
const pipScared = (t) => ({ ...P.idle(t), Torso: [-4, 0, 2 * Math.sin(t * 30)], LeftArm: [-60, 0, -24], RightArm: [-60, 0, 24] });
const pipShout = (t) => ({ ...P.idle(t), Head: [-6, 0, 0], LeftArm: [-120, 0, -30], RightArm: [-100 + 30 * Math.sin(t * 9), 0, -30] });
const pipPhone = (t) => ({ ...P.idle(t), Head: [8, 0, 0], RightArm: [-95, 0, 20], LeftArm: [-30, 0, 8] });

function place(a, pos, yaw, p) { a.model.visible = true; a.model.position.copy(pos); a.model.rotation.set(0, yaw, 0); pose(a, p); a.lastPose = p; }
function aimHead(a, tx, tz) { a.model.updateMatrixWorld(true); a.headMesh.getWorldPosition(tmp); a.model.position.x += tx - tmp.x; a.model.position.z += tz - tmp.z; }
function pm(torso, head, larm, rarm, o = {}) { const sp = o.splay || 0; return { Torso: [torso, 0, o.tz || 0], Head: [head, o.hy || 0, o.hz || 0], LeftArm: [larm - torso, 0, o.lz ?? -4], RightArm: [rarm - torso, 0, o.rz ?? 4],
  LeftLeg: o.ll || [0, 0, 2 + sp], RightLeg: o.rl || [0, 0, -2 - sp], drop: -1.75 * (1 - Math.cos(sp * D)) }; }
function mix2(p, q, k) { const o = {}; for (const key of new Set([...Object.keys(p), ...Object.keys(q)])) { const x = p[key] ?? (key === 'drop' ? 0 : [0, 0, 0]), y = q[key] ?? (key === 'drop' ? 0 : [0, 0, 0]); o[key] = typeof x === 'number' ? lerp(x, y, k) : x.map((v, i) => lerp(v, y[i], k)); } return o; }

const lampOn = new THREE.Color(0xfff1d0), lampOff = new THREE.Color(0x3a3530), tvOff = new THREE.Color(0x0c0e14);

export function direct(t, fx) {
  const st = {};
  const dark = t >= CUT && t < POWER;
  const knock = KNOCKS.reduce((m, x) => Math.max(m, t >= x ? Math.exp(-(t - x) * 10) : 0), 0);
  // ---- lights
  let lamp = dark ? 0 : 1;
  if (t >= 12.3 && t < 14.0 && knock > 0.5) lamp = 0.3;
  if (t >= CUT - 0.25 && t < CUT && Math.sin(t * 90) > 0) lamp = 0.2;
  if (t >= POWER && t < POWER + 0.4 && Math.sin(t * 80) < 0) lamp = 0.2;
  fx.lamp.intensity = 13 * lamp; fx.lampGlow.material.color.copy(lamp > 0.5 ? lampOn : lampOff);
  fx.floorLamp.intensity = dark ? 0 : 5;
  const tvk = 0.7 + 0.3 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1);
  fx.tv.intensity = dark ? 0 : 6 * tvk; if (dark) fx.tvScreen.material.color.copy(tvOff); else fx.tvScreen.material.color.setHSL(0.58 + 0.05 * Math.sin(t * 1.7), 0.7, 0.55 + 0.15 * tvk);
  fx.porch.intensity = dark ? 0 : 9; fx.porchBulb.material.color.setRGB(dark ? 0.2 : 1, dark ? 0.16 : 0.82, dark ? 0.1 : 0.48);
  fx.hemi.intensity = dark ? 0.45 : 0.6; fx.darkFill.intensity = dark ? 6 : 0;
  fx.winLight.intensity = t >= PM_WIN && t < 31 ? 4 : 1.2;
  // the police lights
  const siren = t >= 56.8 && t < 72;
  const on = flashOn(t);
  fx.car.visible = t >= CAR0; fx.car.position.set(carX(t), 0, -18.5);
  fx.barR.material.color.setHex(siren && on ? 0xff2020 : 0x501010); fx.barB.material.color.setHex(siren && !on ? 0x2050ff : 0x101850);
  fx.carR.intensity = siren && on ? 30 : 0; fx.carB.intensity = siren && !on ? 30 : 0;
  const spill = siren ? clamp01((t - 56.8) / 1.5) : 0;
  const outside = t >= 61 && t < 66.5;
  fx.spillR.position.set(outside ? 0.5 : -2.2, 2.0, outside ? -9 : -3.2); fx.spillB.position.set(outside ? 2.5 : 0.0, 2.0, outside ? -9 : -3.2);
  fx.spillR.intensity = on ? 7 * spill : 0; fx.spillB.intensity = on ? 0 : 7 * spill;

  // ---- the door, the lock and the mail slot
  let door = 0.03 * knock;
  if (t >= OPEN && t < OPEN + 0.6) door = lerp(0, 1.45, ease((t - OPEN) / 0.6)); else if (t >= OPEN + 0.6) door = 1.45;
  fx.door.rotation.y = door;
  const fIn = t >= SLOT && t < BONK + 0.2 ? ease(clamp01((t - SLOT - 0.4) / 1.2)) : t >= BONK + 0.2 && t < BONK + 0.45 ? 1 - easeIn((t - BONK - 0.2) / 0.25) : 0;
  fx.flap.rotation.x = -1.3 * Math.min(1, (t >= SLOT && t < BONK + 0.6 ? clamp01((t - SLOT) / 0.4) : 0));
  fx.fingers.visible = fIn > 0.01; fx.fingers.position.set(1.55, 0.83, lerp(-4.45, -3.95, fIn));
  fx.fingerList.forEach((f, i) => { const hurt = t >= BONK && t < BONK + 0.25; f.rotation.set(0.25 * Math.sin(t * 6 + i * 1.3) + (hurt ? 0.5 : 0), 0.18 * Math.sin(t * 4.3 + i * 2.1), 0); });

  // ---- Ozzie
  const O = fx.ozzie; fx.bag.visible = false;
  if (t < 34.2) place(O, OZ_SEAT, 0, t < 13.5 ? ozGame(t) : ozSit(t, { Head: [0, t < 21 ? 20 : 0, 0], LeftArm: [-40, 0, -10], RightArm: [-40, 0, 10] }));
  else if (t < 42.4) place(O, OZ_SEAT, 0, ozSit(t, { Head: [0, 25, 0] }));
  else if (t < 46.0) place(O, OZ_LOCK, Math.PI, t >= 44.6 && t < 45.6 ? { ...stand(t), LeftArm: [-90, 0, 4] } : stand(t));
  else if (t < 66.5) {
    let ra = -14, drop = 0;
    if (t >= 50.0) ra = lerp(-14, 32, ease(clamp01((t - 50.0) / 0.5)));
    if (t >= 52.0 && t < 53.8) ra = -60 + 6 * Math.sin(t * 5);        // shows the pan
    if (t >= 53.8 && t < BONK - 0.25) ra = lerp(-60, 160, easeOut(clamp01((t - 53.8) / (BONK - 0.25 - 53.8))));
    else if (t >= BONK - 0.25 && t < BONK) ra = lerp(160, 286, easeIn((t - BONK + 0.25) / 0.25));
    else if (t >= BONK && t < BONK + 0.5) ra = 286;
    else if (t >= BONK + 0.5) ra = lerp(286, 346, ease(clamp01((t - BONK - 0.5) / 0.5)));
    if (t >= BONK - 0.25 && t < BONK + 0.3) drop = -0.12;
    place(O, OZ_SLOT, Math.PI, { ...P.idle(t), Torso: [t >= BONK - 0.1 && t < BONK + 0.4 ? 18 : 0, 0, 0], RightArm: [ra, 0, -6], LeftArm: [-14, 0, 6], drop });
  }
  else if (t < 70.0) { const k = ease(clamp01((t - OPEN - 0.2) / 0.8)); place(O, lerpV(OZ_LOCK, OZ_DOOR, k), Math.PI, t < OPEN + 0.4 ? { ...stand(t), LeftArm: [-80, 0, 4] } : stand(t)); }
  else place(O, OZ_DOOR, yawTo(OZ_DOOR, V(1.0, 0, -0.3)), { ...P.idle(t), LeftArm: [-72, 0, -10], RightArm: [-72, 0, 10], Head: [14, 0, 0] });
  fx.console.visible = t < 13.5;
  fx.conScreen.material.color.setHSL((t * 0.4) % 1, 0.8, 0.6);
  fx.panCounter.visible = t < 46; fx.ozPan.visible = t >= 46 && t < 66.5; fx.panFloor.visible = false;
  fx.ozBox.visible = false; fx.tableBox.visible = true; fx.ozSlice.visible = false; fx.pipSlice.visible = t < 12.3;
  fx.cakeBox.visible = t >= 70.0; fx.cakeLid.rotation.x = -1.9 * ease(clamp01((t - LID) / 0.6));
  fx.matBox.visible = t >= 61 && t < 70.0;

  // ---- Pip
  const Pp = fx.pip;
  fx.phone.visible = t >= 34.6 && t < 46.0; fx.phoneScreen.material.map = t >= 37.4 ? fx.scrTalk : fx.scrCalling; fx.phoneLight.intensity = fx.phone.visible ? 1.2 : 0;
  fx.phone.rotation.set(Math.PI / 2, 0, 0);
  if (t < 15.0) place(Pp, PIP_SEAT, 0, pipSit(t, t >= 12.3 ? { Head: [-4, 30 * ease(clamp01((t - 12.5) / 0.4)), 0], LeftArm: [-60, 0, -20], RightArm: [-60, 0, 20] } : { LeftArm: [-104 + 10 * Math.max(0, Math.sin(t * 3)), 0, -24] }));
  else if (t < 19.0) place(Pp, PIP_DOOR, Math.PI, { ...P.idle(t), Head: [-4, t >= 17.6 ? 50 * ease(clamp01((t - 17.6) / 0.4)) : 0, 0], LeftArm: [-30, 0, -8], RightArm: [-40, 0, 8] });
  else if (t < 20.4) { const k = clamp01((t - 19.0) / 1.4); place(Pp, lerpV(PIP_DOOR, PIP_ROOM, ease(k)), yawTo(PIP_DOOR, PIP_ROOM), P.walk(t, 1, 2.0)); }
  else if (t < 27.0) place(Pp, PIP_ROOM, yawTo(PIP_ROOM, OZ_SEAT), t >= 21 ? pipScared(t) : stand(t));
  else if (t < 34.2) place(Pp, PIP_ROOM, lerpAng(yawTo(PIP_ROOM, OZ_SEAT), yawTo(PIP_ROOM, WIN), ease(clamp01((t - 27.0) / 0.3))), t < 31 ? pipShout(t) : pipScared(t));
  else if (t < 46.0) place(Pp, PIP_ROOM, 0.15, t >= 34.6 ? pipPhone(t) : pipScared(t));
  else if (t < 57.0) place(Pp, PIP_ROOM, yawTo(PIP_ROOM, OZ_SLOT), t >= 50.2 && t < 51.8 ? pipShout(t) : pipScared(t));
  else if (t < 66.5) { const k = clamp01((t - 57.0) / 0.9); place(Pp, lerpV(PIP_ROOM, PIP_WIN, ease(k)), k < 1 ? yawTo(PIP_ROOM, PIP_WIN) : yawTo(PIP_WIN, WIN), k < 1 ? P.walk(t, 1, 2.2) : { ...pipShout(t), Head: [-10, 0, 0] }); }
  else place(Pp, PIP_END, yawTo(PIP_END, OZ_DOOR), stand(t));

  // ---- the Pizza Man
  const M = fx.pizza;
  M.bump.scale.setScalar(1); M.stars.visible = false; M.headMesh.scale.set(1, 1.12, 0.95);
  M.pizzaBox.visible = false;
  let hide = false;
  if (t < 8.0) { const rise = ease(clamp01((t - 5.2) / 2.2)); place(M, V(PM_LAWN.x, 0.06 * (1 - rise), PM_LAWN.z), 0, pm(0, -8 * rise, -20, -20, { lz: -40 * (1 - rise), rz: 40 * (1 - rise) })); M.model.rotation.x = -1.47 * (1 - rise); }
  else if (t >= PM_WIN && t < 31.0) { const up = ease(clamp01((t - 23.0) / 0.5)); place(M, V(-1.6, 0, -6), 0, pm(95, -88, lerp(-20, -70, up), -20, { hz: 10 * Math.sin(t * 1.3), splay: 30 })); aimHead(M, -1.6, -4.5); }
  else if (t >= 61.0 && t < 66.5) {
    if (t < RUN) { const turn = ease(clamp01((t - 62.0) / 0.4)); place(M, PM_PORCH, lerpAng(0, yawTo(PM_PORCH, V(-2, 0, -18.5)), turn), pm(lerp(30, 0, turn), lerp(-20, -6, turn), -20, -20, { lz: -10 - 30 * turn, rz: 10 + 30 * turn })); }
    else { const k = clamp01((t - RUN) / 2.6); const w = P.walk(t, 0, 3.4); place(M, lerpV(PM_PORCH, PM_AWAY, k), yawTo(PM_PORCH, PM_AWAY), { ...w, Torso: [-8, 0, 0], LeftArm: [-150 + 30 * Math.sin(t * 20), 0, -30], RightArm: [-150 - 30 * Math.sin(t * 20), 0, 30] }); }
  }
  else hide = true;
  if (hide) M.model.visible = false;
  const lp = M.lastPose; if (lp) M.boxPivot.rotation.x = -(lp.LeftArm[0] + lp.Torso[0]) * D;
  fx.pmDessert.visible = t >= PM_WIN && t < 31.0;
  fx.pmEyes.visible = M.model.visible && t < 61.0;
  fx.treeEyes.visible = t >= 77.6 && Math.sin((t - 77.6) * 3.1) > -0.95;
  st.noBlob2 = t < 8.0 && M.model.rotation.x < -0.3;
  st.peep = t >= 15.0 && t < 19.0 ? 1 : 0;
  return st;
}

// ---------------------------------------------------------------- faces
export function mood(id, t) {
  if (id === 'ozzie') return (t >= 21 && t < 34.2) || (t >= 44.0 && t < 50.0) ? 'worry' : (t >= 50.0 && t < 57) || (t >= 70.0 && t < 72.0) ? 'smirk' : 'base';
  if (id === 'pip') return t < 12.3 ? 'base' : t >= 66.5 && t < 72.0 ? 'base' : 'shock';
  if (id === 'pizza') return t >= 61.6 ? 'scared' : t >= BONK ? 'hurt' : t >= 5.0 ? 'evil' : 'dizzy';
  return 'base';
}
