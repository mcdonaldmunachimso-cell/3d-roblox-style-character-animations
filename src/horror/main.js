// Cartoon-horror renderer: flat toon shading plus thick ink outlines (edges found from a normal + depth pass).
// Original cast: Ozzie (calm kid), Pip (scared girl), and the Night Janitor (a tall monster with a light-bulb head).
// window.renderAt(t) draws the frame at time t; story.js holds the script.
import * as THREE from 'three';
import fontUrl from '../../assets/fonts/Montserrat.ttf?url';
import captions from './captions.json';
import talk from './talk.json';
import { DURATION, SHOTS, direct, mood } from './story.js';
import { mouthOpen } from '../common/faces.js';

const W = 1080, H = 1920, SS = 2.0;                       // render inside at 1.5x, ink and downsample to 1080x1920
const frame = document.getElementById('frame');
const cap = document.getElementById('cap');
const flash = document.getElementById('flash');
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.NoToneMapping;
frame.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070a);
scene.fog = new THREE.Fog(0x0b120f, 14, 56);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 120);
camera.layers.enable(2);

// ---- render targets: color (MSAA), normals + depth (for ink lines)
const IW = Math.round(W * SS), IH = Math.round(H * SS);
const rtColor = new THREE.WebGLRenderTarget(IW, IH, { samples: 4, type: THREE.HalfFloatType });
const rtNormal = new THREE.WebGLRenderTarget(IW, IH, { depthTexture: new THREE.DepthTexture(IW, IH, THREE.FloatType) });
rtNormal.depthTexture.format = THREE.DepthFormat;
const normalMat = new THREE.MeshNormalMaterial();
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture },
    texel: { value: new THREE.Vector2(1 / IW, 1 / IH) }, near: { value: 0.1 }, far: { value: 120 }, seed: { value: 0 }, dark: { value: 0 }, ink: { value: 3.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform sampler2D tColor, tNormal, tDepth; uniform vec2 texel; uniform float near, far, seed, dark, ink; varying vec2 vUv;
    float lin(vec2 uv){ float d = texture2D(tDepth, uv).x; return near * far / (far - d * (far - near)); }
    vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz * 2. - 1.; }
    float edgeAt(vec2 uv){
      vec2 ox = vec2(texel.x * ink, 0.), oy = vec2(0., texel.y * ink);
      float z0 = lin(uv), zl = lin(uv - ox), zr = lin(uv + ox), zd = lin(uv - oy), zu = lin(uv + oy);
      float lap = max(abs(zl + zr - 2. * z0), abs(zd + zu - 2. * z0)) / z0;
      float e = smoothstep(0.035, 0.08, lap);
      vec3 n0 = nrm(uv);
      float nd = max(max(1. - dot(n0, nrm(uv - ox)), 1. - dot(n0, nrm(uv + ox))), max(1. - dot(n0, nrm(uv - oy)), 1. - dot(n0, nrm(uv + oy))));
      return max(e, smoothstep(0.22, 0.42, nd));
    }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    vec3 toSRGB(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec2 s = texel * 0.5;
      float e = 0.25 * (edgeAt(vUv + vec2(-s.x, -s.y)) + edgeAt(vUv + vec2(s.x, -s.y)) + edgeAt(vUv + vec2(-s.x, s.y)) + edgeAt(vUv + vec2(s.x, s.y)));
      vec3 col = toSRGB(texture2D(tColor, vUv).rgb);
      col = mix(col, vec3(0.06, 0.06, 0.07), e * 0.94);
      vec2 q = vUv - 0.5; float v = 1. - dot(q * vec2(1.1, 0.8), q * vec2(1.1, 0.8)) * 1.25;
      col *= mix(1., clamp(v, 0., 1.), 0.85) * (1. - dark);
      col = mix(col, col * vec3(0.92, 1.04, 0.96), 0.5);          // a sickly green cast
      col += (hash(vUv * 1000.) - 0.5) * 0.035;                    // film grain
      gl_FragColor = vec4(col, 1.);
    }`,
  depthTest: false, depthWrite: false,
}));
const postScene = new THREE.Scene(); postScene.add(post);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---- toon materials
const grad = (() => { const d = new Uint8Array([70, 150, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o });
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
const D = Math.PI / 180;
const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
function mulberry(a) { return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
const cap3 = (r, len, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len), 8, 16), m);

export const fx = {};

// ================================================================ the hallway
const HALL = { x: 3, y: 6.4, z0: 12, z1: -34 };
{
  const L = HALL.z0 - HALL.z1, mid = (HALL.z0 + HALL.z1) / 2;
  const floorT = canvasTex(512, 512, (g, w) => { const r = mulberry(5);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#2f4a3d' : '#c9cfb8'; g.fillRect(i * 128, j * 128, 128, 128); }
    g.strokeStyle = 'rgba(20,30,25,.35)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 12); g.stroke(); }
    g.fillStyle = 'rgba(40,50,30,.15)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(r() * w, r() * w, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 7); g.fill(); } }, [6 / 1.5, L / 1.5]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, L), toon(0xffffff, { map: floorT })); floor.rotation.x = -Math.PI / 2; floor.position.z = mid; scene.add(floor);
  const wallT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8fa392'; g.fillRect(0, 0, w, h); g.fillStyle = '#3e5a49'; g.fillRect(0, h * 0.7, w, h * 0.3);
    g.fillStyle = '#b8663a'; g.fillRect(0, h * 0.665, w, h * 0.035); const r = mulberry(9);
    g.fillStyle = 'rgba(60,70,55,.25)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * w, r() * h * 0.6, 8 + r() * 22, 4 + r() * 10, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,40,35,.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { let x = r() * w, y = r() * h * 0.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += 8 + r() * 10; g.lineTo(x, y); } g.stroke(); } }, [L / 6, 1]);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(L, HALL.y), toon(0xffffff, { map: wallT })); m.rotation.y = -s * Math.PI / 2; m.position.set(s * HALL.x, HALL.y / 2, mid); scene.add(m); }
  const ceilT = canvasTex(256, 256, (g, w) => { g.fillStyle = '#6f7f74'; g.fillRect(0, 0, w, w); g.strokeStyle = '#3b463f'; g.lineWidth = 6; g.strokeRect(0, 0, w, w); g.fillStyle = 'rgba(90,70,40,.35)'; g.beginPath(); g.ellipse(170, 80, 40, 26, 0.4, 0, 7); g.fill(); }, [6 / 1.5, L / 1.5]);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, L), toon(0xffffff, { map: ceilT })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HALL.y, mid); scene.add(ceil);
  // end walls: the far end has double doors and a green EXIT sign
  const endM = toon(0x7f9383);
  scene.add(box(6, HALL.y, 0.2, endM, 0, HALL.y / 2, HALL.z1 - 0.1), box(6, HALL.y, 0.2, endM, 0, HALL.y / 2, HALL.z0 + 0.1));
  const doorM = toon(0x34463d);
  for (const x of [-0.62, 0.62]) { scene.add(box(1.2, 2.6, 0.1, doorM, x, 1.3, HALL.z1 + 0.05)); scene.add(box(0.3, 0.6, 0.04, toon(0x9fb8c0), x, 1.9, HALL.z1 + 0.11)); }
  const exitT = canvasTex(256, 96, (g) => { g.fillStyle = '#16a34a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#eafff0'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.fillText('EXIT', 128, 72); });
  fx.exit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.12), [glow(0x16a34a), glow(0x16a34a), glow(0x16a34a), glow(0x16a34a), new THREE.MeshBasicMaterial({ map: exitT }), glow(0x16a34a)]);
  fx.exit.position.set(0, 3.2, HALL.z1 + 0.1); scene.add(fx.exit);
  fx.exitLight = new THREE.PointLight(0x30ff70, 6, 10, 1.4); fx.exitLight.position.set(0, 3, HALL.z1 + 1); scene.add(fx.exitLight);
  // ceiling lights: fixture + tube + point light
  fx.tubes = []; fx.lights = [];
  for (const z of [6, 0.5, -5.5, -11.5, -17.5, -23.5, -29.5]) {
    scene.add(box(0.7, 0.12, 2.0, toon(0x9aa59c), 0, HALL.y - 0.06, z));
    const tube = box(0.42, 0.06, 1.8, glow(0xeaffef), 0, HALL.y - 0.14, z); scene.add(tube); fx.tubes.push(tube);
    const l = new THREE.PointLight(0xdfffe6, 16, 16, 1.2); l.position.set(0, HALL.y - 0.5, z); scene.add(l); fx.lights.push(l);
  }
  fx.hemi = new THREE.HemisphereLight(0x9fc0b0, 0x2b3a30, 0.7); scene.add(fx.hemi);
  fx.moon = new THREE.PointLight(0x7f9cff, 0, 12, 1.2); fx.moon.position.set(0.6, 3.6, 1.2); scene.add(fx.moon);
  fx.farLight = new THREE.PointLight(0x9fb0ff, 0, 10, 1.2); fx.farLight.position.set(0.4, 3.4, -25.5); scene.add(fx.farLight);
  // lockers
  const ventT = (c) => canvasTex(128, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.45)';
    for (let i = 0; i < 6; i++) g.fillRect(24, 40 + i * 18, 80, 7); for (let i = 0; i < 6; i++) g.fillRect(24, 400 + i * 14, 80, 6);
    g.fillStyle = '#c8cfc9'; g.fillRect(92, 230, 16, 54); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); });
  const lockT = ventT('#4f8088'), lockSide = toon(0x416c73);
  const locker = (side, z, w = 0.62, d = 0.5, h = 2.5) => { const front = toon(0xffffff, { map: lockT });
    const mats = side < 0 ? [front, lockSide, lockSide, lockSide, lockSide, lockSide] : [lockSide, front, lockSide, lockSide, lockSide, lockSide];
    const m = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), mats); m.position.set(side * (HALL.x - d / 2), h / 2, z); scene.add(m); return m; };
  for (let z = 3; z > -16; z -= 0.66) locker(-1, z);
  for (let z = -2.15; z > -16; z -= 0.66) locker(1, z);
  for (let z = 7.6; z > 3.4; z -= 0.66) locker(1, z);
  for (let z = 7.6; z > 3.4; z -= 0.66) locker(-1, z);
  // Pip's big locker (right wall, z = -1) with a door on a hinge
  { const g = new THREE.Group(); g.position.set(HALL.x - 0.5, 0, -1.0); scene.add(g); fx.pipLocker = g;
    const dark = toon(0x18221f), side = toon(0x416c73);
    g.add(box(1.0, 2.9, 0.06, side, 0, 1.45, -0.78), box(1.0, 2.9, 0.06, side, 0, 1.45, 0.78), box(1.0, 0.06, 1.62, side, 0, 2.9, 0), box(0.06, 2.9, 1.56, dark, 0.47, 1.45, 0));
    const hinge = new THREE.Group(); hinge.position.set(-0.5, 0, 0.78); g.add(hinge); fx.pipDoor = hinge;
    const bigT = ventT('#4f8088'); const df = toon(0xffffff, { map: bigT });
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.86, 1.54), [side, df, side, side, side, side]); door.position.set(0, 1.45, -0.77); hinge.add(door); }
  // the sign and the clock (right wall, in the gap)
  const signT = canvasTex(512, 384, (g, w, h) => { g.fillStyle = '#f2d34a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#b3121a'; g.font = '900 86px sans-serif'; g.textAlign = 'center'; g.fillText('NO MESS', w / 2, 140); g.fillStyle = '#1a1a1a'; g.font = '900 58px sans-serif'; g.fillText('AFTER', w / 2, 220); g.fillText('MIDNIGHT', w / 2, 290);
    g.font = 'italic 700 30px sans-serif'; g.fillText('- the janitor', w / 2, 345); });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 1.2), [toon(0xf2d34a), toon(0xffffff, { map: signT }), toon(0xf2d34a), toon(0xf2d34a), toon(0xf2d34a), toon(0xf2d34a)]);
  sign.position.set(HALL.x - 0.03, 2.0, 2.4); scene.add(sign);
  const clockT = canvasTex(256, 256, (g) => { g.fillStyle = '#f4f0e2'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#1a1a1a'; g.stroke();
    g.fillStyle = '#1a1a1a'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.fillRect(128 + Math.sin(a) * 96 - 5, 128 - Math.cos(a) * 96 - 5, 10, 10); }
    g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(131, 34); g.stroke(); });
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 32), [toon(0x2a2a2a), new THREE.MeshBasicMaterial({ map: clockT }), toon(0x2a2a2a)]);
  clock.rotation.z = Math.PI / 2; clock.rotation.y = 0; clock.position.set(HALL.x - 0.05, 3.15, 2.4);
  scene.add(clock);
  // the bench by the left lockers
  const wood = toon(0x8a5a34);
  scene.add(box(0.55, 0.1, 2.4, wood, -HALL.x + 0.75, 0.6, 0));
  for (const z of [-1.0, 1.0]) scene.add(box(0.45, 0.55, 0.1, toon(0x3a3a3a), -HALL.x + 0.75, 0.28, z));
  // a trash can and a bucket for texture
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.9, 20), toon(0x5c6a63)); c.position.set(HALL.x - 0.45, 0.45, 5.2); scene.add(c); }
}

// ================================================================ characters
// rig: Root(at hips height) > Torso > Head ; arms at the shoulders ; legs at the hips. Bones named like acting.js.
function rig({ legLen, torsoLen, shoulderX, hipX, armLen }) {
  const model = new THREE.Group();
  const Root = new THREE.Group(); Root.position.y = legLen; model.add(Root);
  const Torso = new THREE.Group(); Root.add(Torso);
  const Head = new THREE.Group(); Head.position.y = torsoLen; Torso.add(Head);
  const LeftArm = new THREE.Group(); LeftArm.position.set(shoulderX, torsoLen - 0.1, 0); Torso.add(LeftArm);
  const RightArm = new THREE.Group(); RightArm.position.set(-shoulderX, torsoLen - 0.1, 0); Torso.add(RightArm);
  const LeftLeg = new THREE.Group(); LeftLeg.position.set(hipX, 0, 0); Root.add(LeftLeg);
  const RightLeg = new THREE.Group(); RightLeg.position.set(-hipX, 0, 0); Root.add(RightLeg);
  scene.add(model);
  return { model, b: { Root, Torso, Head, LeftArm, RightArm, LeftLeg, RightLeg }, rest: Root.position.clone(), legLen, armLen };
}
const limbMesh = (len, r, m, from = 0) => { const c = cap3(r, len - 2 * r, m); c.position.y = -from - len / 2; return c; };

// faces: an equirect canvas; the face sits at u = 0.25 (x = 256), which is the +z side of a SphereGeometry
function faceSet(skin, variants) {
  const out = {};
  for (const [name, draw] of Object.entries(variants)) out[name] = canvasTex(1024, 512, (g) => { g.fillStyle = skin; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round'; draw(g); });
  return out;
}
const INK = '#151515';
function eye(g, x, y, rx, ry, { px = 0, py = 0, pr = 0.42, lid = 0, white = '#fbfbf5', iris = null } = {}) {
  g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = white; g.fill(); g.clip();
  if (iris) { g.fillStyle = iris; g.beginPath(); g.arc(x + px * rx, y + py * ry, rx * pr * 1.55, 0, 7); g.fill(); }
  g.fillStyle = INK; g.beginPath(); g.arc(x + px * rx, y + py * ry, rx * pr, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px * rx - rx * pr * 0.35, y + py * ry - rx * pr * 0.4, rx * pr * 0.32, 0, 7); g.fill();
  if (lid > 0) { g.fillStyle = g.__skin; g.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 2 * lid + 2); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - rx, y - ry + ry * 2 * lid); g.lineTo(x + rx, y - ry + ry * 2 * lid); g.stroke(); }
  g.restore(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke();
}
const line = (g, pts, w = 8, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); };
const curve = (g, a, c, b, w = 8, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...c, ...b); g.stroke(); };
const openMouth = (g, x, y, w, h, tongue = true) => { g.fillStyle = '#3a1010'; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); if (tongue) { g.save(); g.clip(); g.fillStyle = '#d9575b'; g.beginPath(); g.ellipse(x, y + h * 0.8, w * 0.7, h * 0.6, 0, 0, 7); g.fill(); g.restore(); } g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.stroke(); };

// ---- Ozzie: calm kid; curly black hair, round glasses, orange puffer vest, green tee, khaki shorts, red sneakers
{
  const SK = '#8a5a3c';
  const r = rig({ legLen: 0.78, torsoLen: 0.86, shoulderX: 0.42, hipX: 0.16, armLen: 0.8 });
  const skin = toon(SK), tee = toon(0x3f8f4f), vest = toon(0xf08a24), shorts = toon(0xb9a06a), sock = toon(0xf2f2ee), shoe = toon(0xd23a2e), hair = toon(0x1c1410);
  const body = cap3(0.34, 0.42, tee); body.scale.set(1.2, 1, 0.9); body.position.y = 0.42; r.b.Torso.add(body);
  const v = cap3(0.37, 0.34, vest); v.scale.set(1.2, 1, 0.95); v.position.y = 0.46; r.b.Torso.add(v);
  for (const y of [0.3, 0.55]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.035, 8, 32), vest); ring.rotation.x = Math.PI / 2; ring.scale.set(1.04, 0.82, 1); ring.position.y = y; r.b.Torso.add(ring); }
  const hips = cap3(0.3, 0.1, shorts); hips.scale.set(1.25, 1, 0.9); hips.position.y = 0.02; r.b.Root.add(hips);
  for (const L of [r.b.LeftLeg, r.b.RightLeg]) { L.add(limbMesh(0.34, 0.15, shorts)); L.add(limbMesh(0.5, 0.1, skin, 0.28)); L.add(limbMesh(0.16, 0.105, sock, 0.56));
    const s = cap3(0.13, 0.16, shoe); s.rotation.x = Math.PI / 2; s.position.set(0, -0.72, 0.08); L.add(s); }
  for (const A of [r.b.LeftArm, r.b.RightArm]) { A.add(limbMesh(0.32, 0.12, tee)); A.add(limbMesh(0.56, 0.085, skin, 0.24));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), skin); h.position.y = -0.8; A.add(h); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 12), skin); neck.position.y = 0.06; r.b.Head.add(neck);
  const headMat = toon(0xffffff);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), headMat); head.scale.set(1, 1.05, 0.95); head.position.y = 0.66; r.b.Head.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin); e.scale.set(0.6, 1, 0.8); e.position.set(s * 0.58, 0.62, 0); r.b.Head.add(e); }
  // curly hair: a crown of spheres
  const hr = mulberry(21);
  for (let i = 0; i < 26; i++) { const a = hr() * 6.283, el = 0.25 + hr() * 1.0, rr = 0.62;
    const p = new THREE.Vector3(Math.cos(a) * Math.cos(el) * rr, Math.sin(el) * rr * 1.05, Math.sin(a) * Math.cos(el) * rr * 0.95);
    if (p.z > 0.2 && p.y < 0.42) continue;          // keep the forehead clear
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.17 + hr() * 0.08, 14, 10), hair); s.position.copy(p).add(new THREE.Vector3(0, 0.7, -0.02)); r.b.Head.add(s); }
  // glasses frames are drawn on the face; a tiny 3D bridge gives them depth
  const gx = 256, gy = 236;
  const base = (g) => { g.__skin = SK; line(g, [[gx - 150, gy - 6], [gx - 108, gy]], 7); line(g, [[gx + 150, gy - 6], [gx + 108, gy]], 7); curve(g, [gx - 16, gy - 4], [gx, gy - 14], [gx + 16, gy - 4], 7);
    g.fillStyle = '#6e4430'; g.beginPath(); g.ellipse(gx, gy + 52, 10, 7, 0, 0, 7); g.fill(); };
  const frames = (g) => { g.strokeStyle = INK; g.lineWidth = 9; for (const s of [-1, 1]) { g.beginPath(); g.arc(gx + s * 62, gy, 46, 0, 7); g.stroke(); } };
  const brows = (g, k = 0) => { curve(g, [gx - 96, gy - 60 + k], [gx - 62, gy - 70 + k], [gx - 30, gy - 62 + k], 10); curve(g, [gx + 30, gy - 62 - k * 0.3], [gx + 62, gy - 72 - k * 0.3], [gx + 96, gy - 64 - k * 0.3], 10); };
  const calmEyes = (g) => { for (const s of [-1, 1]) eye(g, gx + s * 62, gy + 4, 30, 30, { px: 0.05, py: 0.15, pr: 0.45, lid: 0.46 }); };
  const mouthLine = (g) => line(g, [[gx - 26, gy + 92], [gx + 22, gy + 90]], 8);
  r.faces = faceSet(SK, {
    base: (g) => { base(g); calmEyes(g); frames(g); brows(g); mouthLine(g); },
    talk: (g) => { base(g); calmEyes(g); frames(g); brows(g); openMouth(g, gx, gy + 94, 26, 16); },
    smirk: (g) => { base(g); calmEyes(g); frames(g); brows(g, 8); curve(g, [gx - 28, gy + 92], [gx + 6, gy + 100], [gx + 34, gy + 80], 8); },
    chew: (g) => { base(g); for (const s of [-1, 1]) eye(g, gx + s * 62, gy + 4, 30, 30, { pr: 0.45, lid: 0.62 }); frames(g); brows(g); curve(g, [gx - 22, gy + 92], [gx, gy + 84], [gx + 22, gy + 92], 8); g.fillStyle = '#7a4a30'; g.beginPath(); g.ellipse(gx + 62, gy + 70, 22, 14, 0, 0, 7); g.fill(); },
  });
  r.headMat = headMat; headMat.map = r.faces.base;
  fx.ozzie = r;
  // the chips bag in his right hand
  const bagT = canvasTex(256, 360, (g, w, h) => { g.fillStyle = '#d9262c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(w / 2, h * 0.55, 100, 70, -0.2, 0, 7); g.fill();
    g.fillStyle = '#d9262c'; g.font = '900 52px sans-serif'; g.textAlign = 'center'; g.save(); g.translate(w / 2, h * 0.58); g.rotate(-0.2); g.fillText('CRUNCH', 0, 0); g.restore();
    g.fillStyle = '#fff'; g.font = '900 34px sans-serif'; g.fillText('MEGA BAG', w / 2, 70); g.fillStyle = '#9a1418'; g.fillRect(0, 0, w, 22); g.fillRect(0, h - 22, w, 22); });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.14), [toon(0xd9262c), toon(0xd9262c), toon(0x9a1418), toon(0x9a1418), toon(0xffffff, { map: bagT }), toon(0xffffff, { map: bagT })]);
  bag.position.set(0, -0.98, 0.1); r.b.RightArm.add(bag); fx.bag = bag;
}

// ---- Pip: short purple bob with a yellow clip, freckles, yellow raincoat, navy tights, blue boots
{
  const SK = '#f3c9a8';
  const r = rig({ legLen: 0.74, torsoLen: 0.82, shoulderX: 0.38, hipX: 0.15, armLen: 0.76 });
  const skin = toon(SK), coat = toon(0xf4c430), tights = toon(0x2c335c), boot = toon(0x3a7bd5), hair = toon(0x7b4fb8), clip = toon(0xffe14d);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.44, 0.95, 24), coat); body.position.y = 0.36; r.b.Torso.add(body);
  const sh = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 12), coat); sh.scale.set(1.15, 0.6, 0.95); sh.position.y = 0.8; r.b.Torso.add(sh);
  for (const y of [0.55, 0.35, 0.15]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), toon(0x2b2b2b)); b.position.set(0, y, 0.37 + (0.55 - y) * 0.18); r.b.Torso.add(b); }
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.09, 10, 20), coat); hood.position.set(0, 0.9, -0.2); hood.rotation.x = 0.4; r.b.Torso.add(hood);
  for (const L of [r.b.LeftLeg, r.b.RightLeg]) { L.add(limbMesh(0.6, 0.1, tights)); const s = cap3(0.13, 0.22, boot); s.position.y = -0.6; L.add(s);
    const f = cap3(0.12, 0.12, boot); f.rotation.x = Math.PI / 2; f.position.set(0, -0.7, 0.08); L.add(f); }
  for (const A of [r.b.LeftArm, r.b.RightArm]) { A.add(limbMesh(0.64, 0.11, coat)); const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), skin); h.position.y = -0.74; A.add(h); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), skin); neck.position.y = 0.06; r.b.Head.add(neck);
  const headMat = toon(0xffffff);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 48, 32), headMat); head.scale.set(1, 1.04, 0.95); head.position.y = 0.64; r.b.Head.add(head);
  // bob: a shell open at the face, plus a fringe cap
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.64, 40, 24, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0, Math.PI * 0.68), hair); shell.material.side = THREE.DoubleSide; shell.position.y = 0.66; r.b.Head.add(shell);
  const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.635, 40, 16, 0, Math.PI * 2, 0, 0.62), hair); fringe.position.y = 0.68; fringe.rotation.x = 0.28; r.b.Head.add(fringe);
  const cl = box(0.22, 0.07, 0.08, clip, 0.34, 1.02, 0.36); cl.rotation.z = -0.5; r.b.Head.add(cl);
  const gx = 256, gy = 244;
  const base = (g) => { g.__skin = SK; g.fillStyle = '#c98a6a'; for (const [x, y] of [[-70, 54], [-56, 62], [-82, 64], [70, 54], [56, 62], [82, 64]]) { g.beginPath(); g.arc(gx + x, gy + y, 4.5, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(240,120,120,.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(gx + s * 80, gy + 66, 26, 14, 0, 0, 7); g.fill(); }
    curve(g, [gx - 10, gy + 40], [gx, gy + 48], [gx + 10, gy + 40], 6); };
  const bigEyes = (g, pr = 0.36, py = 0) => { for (const s of [-1, 1]) eye(g, gx + s * 64, gy - 2, 40, 46, { pr, py, iris: '#2f8f9d' }); };
  const scaredBrows = (g) => { curve(g, [gx - 104, gy - 56], [gx - 70, gy - 84], [gx - 34, gy - 74], 10); curve(g, [gx + 34, gy - 74], [gx + 70, gy - 84], [gx + 104, gy - 56], 10); };
  r.faces = faceSet(SK, {
    base: (g) => { base(g); bigEyes(g); scaredBrows(g); curve(g, [gx - 22, gy + 90], [gx, gy + 80], [gx + 22, gy + 90], 7); },
    talk: (g) => { base(g); bigEyes(g); scaredBrows(g); openMouth(g, gx, gy + 92, 26, 20); },
    shock: (g) => { base(g); bigEyes(g, 0.2); scaredBrows(g); openMouth(g, gx, gy + 96, 20, 26, false); },
    shocktalk: (g) => { base(g); bigEyes(g, 0.2); scaredBrows(g); openMouth(g, gx, gy + 96, 28, 30); },
    happy: (g) => { base(g); for (const s of [-1, 1]) curve(g, [gx + s * 64 - 34, gy + 4], [gx + s * 64, gy - 30], [gx + s * 64 + 34, gy + 4], 10); curve(g, [gx - 40, gy + 80], [gx, gy + 118], [gx + 40, gy + 80], 8); },
    happytalk: (g) => { base(g); for (const s of [-1, 1]) curve(g, [gx + s * 64 - 34, gy + 4], [gx + s * 64, gy - 30], [gx + s * 64 + 34, gy + 4], 10); openMouth(g, gx, gy + 92, 30, 22); },
  });
  r.headMat = headMat; headMat.map = r.faces.base;
  fx.pip = r;
}

// ---- the Night Janitor: very tall and thin, grey jumpsuit, yellow rubber gloves, a mop, and a light-bulb head with a stitched grin
{
  const r = rig({ legLen: 2.35, torsoLen: 1.85, shoulderX: 0.5, hipX: 0.2, armLen: 2.3 });
  const suit = toon(0x5b6a72), suitD = toon(0x3f4a50), glove = toon(0xf1d23a), boot = toon(0x222222), metal = toon(0x9da3a6);
  const body = cap3(0.32, 1.3, suit); body.scale.set(1.15, 1, 0.8); body.position.y = 0.95; r.b.Torso.add(body);
  r.b.Torso.add(box(0.36, 0.2, 0.04, toon(0xf2f2ee), 0.18, 1.45, 0.27));                        // name patch
  const patchT = canvasTex(128, 64, (g) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#b3121a'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('MR. K', 64, 44); });
  r.b.Torso.children.at(-1).material = toon(0xffffff, { map: patchT });
  r.b.Torso.add(box(0.85, 0.12, 0.6, suitD, 0, 0.12, 0));                                          // belt
  { const k = new THREE.Group(); k.position.set(-0.42, 0.06, 0.12); r.b.Torso.add(k); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), metal); t.position.set(-0.02 * i, -0.08 - i * 0.03, 0.02 * i); k.add(t); } }  // keys
  for (const L of [r.b.LeftLeg, r.b.RightLeg]) { L.add(limbMesh(2.25, 0.13, suit)); const f = cap3(0.15, 0.3, boot); f.rotation.x = Math.PI / 2; f.position.set(0, -2.25, 0.16); L.add(f); }
  for (const A of [r.b.LeftArm, r.b.RightArm]) { A.add(limbMesh(1.6, 0.1, suit)); A.add(limbMesh(0.6, 0.12, glove, 1.55));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), glove); h.scale.set(1, 1.3, 0.8); h.position.y = -2.25; A.add(h); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 10), suit); neck.position.y = 0.2; r.b.Head.add(neck);
  const screw = new THREE.Group(); screw.position.y = 0.48; r.b.Head.add(screw);
  screw.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.42, 20), metal));
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.29 - i * 0.02, 0.03, 6, 24), toon(0x6d7275)); t.rotation.x = Math.PI / 2; t.position.y = -0.12 + i * 0.12; screw.add(t); }
  // the bulb: glowing glass with a face drawn inside
  const BX = 256, BY = 270;
  const bulbFace = (draw) => canvasTex(1024, 512, (g) => { g.fillStyle = '#fff6c0'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round'; draw(g); });
  const hollow = (g, x, y, rx, ry, tilt) => { g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = '#121212'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-rx * 0.2, -ry * 0.1, rx * 0.22, 0, 7); g.fill(); g.restore(); };
  const grin = (g, w, up = 26, stitches = 9) => { curve(g, [BX - w, BY + 40], [BX, BY + 40 + up * 2.4], [BX + w, BY + 40], 10);
    for (let i = 0; i <= stitches; i++) { const k = i / stitches, x = BX - w + 2 * w * k, y = BY + 40 + up * 2.4 * 2 * k * (1 - k); line(g, [[x - 3, y - 20], [x + 3, y + 20]], 7); } };
  r.faces = {
    base: bulbFace((g) => { hollow(g, BX - 70, BY - 40, 34, 46, 0.2); hollow(g, BX + 70, BY - 40, 34, 46, -0.2); grin(g, 110); }),
    talk: bulbFace((g) => { hollow(g, BX - 70, BY - 40, 34, 46, 0.2); hollow(g, BX + 70, BY - 40, 34, 46, -0.2); g.fillStyle = '#121212'; g.beginPath(); g.moveTo(BX - 110, BY + 40); g.quadraticCurveTo(BX, BY + 170, BX + 110, BY + 40); g.quadraticCurveTo(BX, BY + 90, BX - 110, BY + 40); g.fill(); grin(g, 110); }),
    angry: bulbFace((g) => { hollow(g, BX - 70, BY - 34, 36, 36, 0.6); hollow(g, BX + 70, BY - 34, 36, 36, -0.6); line(g, [[BX - 120, BY - 104], [BX - 30, BY - 70]], 14, '#121212'); line(g, [[BX + 120, BY - 104], [BX + 30, BY - 70]], 14, '#121212'); grin(g, 110, 16); }),
    scream: bulbFace((g) => { hollow(g, BX - 72, BY - 50, 30, 54, 0.1); hollow(g, BX + 72, BY - 50, 30, 54, -0.1); g.fillStyle = '#121212'; g.beginPath(); g.ellipse(BX, BY + 80, 56, 84, 0, 0, 7); g.fill(); }),
    cry: bulbFace((g) => { hollow(g, BX - 72, BY - 40, 30, 22, -0.3); hollow(g, BX + 72, BY - 40, 30, 22, 0.3); g.fillStyle = '#4aa8ff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(BX + s * 80, BY + 20, 14, 46, 0, 0, 7); g.fill(); }
      g.fillStyle = '#121212'; g.beginPath(); g.ellipse(BX, BY + 96, 60, 42, 0, Math.PI, 0); g.fill(); }),
  };
  r.faces.screamtalk = r.faces.scream;
  const bulbMat = new THREE.MeshBasicMaterial({ map: r.faces.base, color: 0xffffff });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.78, 48, 32), bulbMat); bulb.scale.set(1, 1.15, 1); bulb.position.y = 1.32; r.b.Head.add(bulb);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = 1.32; halo.layers.set(2); r.b.Head.add(halo);
  const bl = new THREE.PointLight(0xffe2a0, 10, 9, 1.4); bl.position.y = 1.3; r.b.Head.add(bl);
  // shards (shown after it pops)
  const shards = new THREE.Group(); shards.position.y = 0.75; r.b.Head.add(shards);
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4 + (i % 3) * 0.12, 4), toon(0xcfd8c8)); const a = i / 7 * 6.283; s.position.set(Math.cos(a) * 0.22, 0.15, Math.sin(a) * 0.22); s.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); shards.add(s); }
  shards.visible = false;
  r.headMat = bulbMat; r.bulb = bulb; r.halo = halo; r.bulbLight = bl; r.shards = shards;
  // the mop, held in the right glove
  const mop = new THREE.Group(); mop.position.set(0, -2.2, 0.05); r.b.RightArm.add(mop);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.0, 8), toon(0x9b6b3c)); stick.rotation.x = Math.PI / 2; stick.position.z = 0.3; mop.add(stick);
  const head = new THREE.Group(); head.position.z = 1.8; mop.add(head);
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.6, 6), toon(0xc9c3b0)); s.rotation.x = Math.PI / 2; s.position.set((i % 3 - 1) * 0.09, (Math.floor(i / 3) - 1) * 0.09, 0.25); head.add(s); }
  r.mop = mop;
  r.model.scale.setScalar(0.85);
  fx.janitor = r;
}

// ---- chips (an instanced pile)
{
  const N = 150, g = new THREE.SphereGeometry(0.075, 10, 6); g.scale(1, 0.28, 0.82);
  fx.chips = new THREE.InstancedMesh(g, toon(0xf0c040), N); fx.chips.frustumCulled = false; scene.add(fx.chips);
  const r = mulberry(33); fx.chipRand = Array.from({ length: N * 8 }, r);
}
// soft blob shadows under the three characters
fx.blobs = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(i === 2 ? 0.8 : 0.5, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.layers.set(2); scene.add(m); return m; });

// ---------------------------------------------------------------- per-frame
function setFace(a, m, open) { const f = a.faces[open && a.faces[m + 'talk'] ? m + 'talk' : open ? 'talk' : m] || a.faces.base; if (a.headMat.map !== f) { a.headMat.map = f; a.headMat.needsUpdate = true; } }
let ready = false;
(async () => {
  document.fonts.add(await new FontFace('Cap', `url(${fontUrl})`, { weight: '100 900' }).load());
  ready = true; window.ready = true;
})();

window.renderAt = (t) => {
  const shot = SHOTS.find((s) => t >= s.start && t < s.end) || SHOTS[SHOTS.length - 1];
  const u = (t - shot.start) / (shot.end - shot.start);
  const st = direct(t, fx) || {};
  for (const [id, a] of [['ozzie', fx.ozzie], ['pip', fx.pip], ['janitor', fx.janitor]]) setFace(a, mood(id, t), mouthOpen(talk, id, t));
  [fx.ozzie, fx.pip, fx.janitor].forEach((a, i) => { fx.blobs[i].position.x = a.model.position.x; fx.blobs[i].position.z = a.model.position.z; fx.blobs[i].visible = a.model.visible; });
  shot.camera(camera, u, t - shot.start, fx);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();

  // color pass (all layers), then normals + depth (layer 0 only: halos and blob shadows draw no ink)
  renderer.setRenderTarget(rtColor); renderer.render(scene, camera);
  camera.layers.disable(2); scene.overrideMaterial = normalMat; const bg = scene.background; scene.background = null; const fog = scene.fog; scene.fog = null;
  renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; camera.layers.enable(2);
  renderer.setRenderTarget(null);
  post.material.uniforms.seed.value = (t * 30) % 97;
  post.material.uniforms.dark.value = st.dark || 0;
  renderer.render(postScene, postCam);

  const c = captions.find((k) => t >= k.start && t < k.end);
  cap.textContent = c ? c.text : '';
  cap.className = c?.red ? 'red' : c && c.who && c.who !== 'narrator' ? 'say' : '';
  cap.style.fontSize = !c ? '132px' : c.text.length > 16 ? '86px' : c.text.length > 12 ? '104px' : '132px';
  if (c) { const a = Math.min(1, (t - c.start) / 0.12); const s = a < 1 ? 0.55 + 0.6 * a - 0.15 * a * a : 1; cap.style.transform = `scale(${s.toFixed(3)}) rotate(${((1 - a) * -4).toFixed(2)}deg)`; }
  const fl = (window.FLASHES || []).reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / (t < f ? 0.06 : 0.3)), 0);
  flash.style.opacity = String((Math.max(0, fl) * 0.85).toFixed(3));
};
window.DURATION = DURATION;
function fit() { const s = Math.min(innerWidth / W, innerHeight / H); frame.style.transform = new URLSearchParams(location.search).has('capture') ? '' : `scale(${s})`; }
addEventListener('resize', fit); fit();
if (!new URLSearchParams(location.search).has('capture')) {
  const t0 = performance.now(); const loop = () => { if (ready) window.renderAt(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); }; loop();
}
