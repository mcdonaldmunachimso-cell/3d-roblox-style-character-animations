// Cartoon-horror renderer: flat toon shading plus thick ink outlines (edges found from a normal + depth pass).
// Pizza Man Part 2: Ozzie (calm big brother), Pip (his little sister), and the Pizza Man; a power cut, an emergency call and a police car.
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
scene.background = new THREE.Color(0x0a1028);
scene.fog = new THREE.Fog(0x0a1028, 20, 70);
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
    texel: { value: new THREE.Vector2(1 / IW, 1 / IH) }, near: { value: 0.1 }, far: { value: 120 }, seed: { value: 0 }, dark: { value: 0 }, ink: { value: 3.0 }, peep: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform sampler2D tColor, tNormal, tDepth; uniform vec2 texel; uniform float near, far, seed, dark, ink, peep; varying vec2 vUv;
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
      vec2 s = texel * 0.5, uv = vUv;
      vec2 dq = (vUv - 0.5) * vec2(0.5625, 1.); float rr = dot(dq, dq);
      if (peep > 0.5) uv = 0.5 + (vUv - 0.5) * (0.62 + 2.2 * rr);           // peephole: fisheye
      float e = 0.25 * (edgeAt(uv + vec2(-s.x, -s.y)) + edgeAt(uv + vec2(s.x, -s.y)) + edgeAt(uv + vec2(-s.x, s.y)) + edgeAt(uv + vec2(s.x, s.y)));
      vec3 col = toSRGB(texture2D(tColor, uv).rgb);
      col = mix(col, vec3(0.06, 0.06, 0.07), e * 0.94);
      vec2 q = vUv - 0.5; float v = 1. - dot(q * vec2(1.1, 0.8), q * vec2(1.1, 0.8)) * 1.25;
      col *= mix(1., clamp(v, 0., 1.), 0.85) * (1. - dark);
      col = mix(col, col * vec3(0.95, 0.97, 1.07), 0.5);          // a cold night cast
      if (peep > 0.5) col *= smoothstep(0.205, 0.19, sqrt(rr)) * (1. - 1.6 * rr);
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

// ================================================================ the house: a living room at night, a front door with a peephole, a window, and the porch outside
const ROOM = { x: 4, y: 3.2, zb: -4, zf: 6.0 };
{
  // floor, walls, ceiling
  const woodT = canvasTex(512, 512, (g, w) => { const r = mulberry(4); g.fillStyle = '#8a5a3a'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.04)'; g.fillRect(0, i * 64, w, 64); g.fillStyle = '#4a2c1a'; g.fillRect(0, i * 64, w, 4); g.fillRect(r() * w, i * 64, 4, 64); }
    g.strokeStyle = 'rgba(60,30,15,.25)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const y = r() * w, x = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 60, y + (r() - 0.5) * 4); g.stroke(); } }, [4, 4]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), toon(0xffffff, { map: woodT })); floor.rotation.x = -Math.PI / 2; floor.position.z = 1.0; scene.add(floor);
  const paper = (rep) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6f5a78'; g.fillRect(0, 0, w, h); g.fillStyle = '#624e6b'; for (let i = 0; i < 8; i++) g.fillRect(i * 64 + 20, 0, 24, h * 0.64);
    g.fillStyle = 'rgba(230,200,140,.2)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(i * 64 + 8, j * 64 + 40, 5, 0, 7); g.fill(); }
    g.fillStyle = '#3f3346'; g.fillRect(0, h * 0.66, w, h * 0.34); g.fillStyle = '#d8cbb8'; g.fillRect(0, h * 0.64, w, h * 0.025); g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 4; i++) g.fillRect(i * 128 + 60, h * 0.7, 6, h * 0.3); }, rep);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10, ROOM.y), toon(0xffffff, { map: paper([5, 1]) })); m.rotation.y = -s * Math.PI / 2; m.position.set(s * ROOM.x, ROOM.y / 2, 1.0); scene.add(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, ROOM.y), toon(0xffffff, { map: paper([4, 1]) })); m.rotation.y = Math.PI; m.position.set(0, ROOM.y / 2, ROOM.zf); scene.add(m); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), toon(0xd9d0c2)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ROOM.y, 1.0); scene.add(ceil);
  // the back wall (inside face + outside facade), cut for a window (x -2.4..-0.8, y 1..2.3) and the front door (x 1..2.1, y 0..2.35)
  // the wall outline goes around the door opening (a notch at the bottom); the window is a hole
  const wallShape = (x0, x1, h, m) => { const s = new THREE.Shape(); const d0 = Math.min(m * 1.0, m * 2.1), d1 = Math.max(m * 1.0, m * 2.1);
    s.moveTo(x0, 0); s.lineTo(d0, 0); s.lineTo(d0, 2.35); s.lineTo(d1, 2.35); s.lineTo(d1, 0); s.lineTo(x1, 0); s.lineTo(x1, h); s.lineTo(x0, h); s.lineTo(x0, 0);
    const w0 = Math.min(m * -2.4, m * -0.8), w1 = Math.max(m * -2.4, m * -0.8); const p = new THREE.Path(); p.moveTo(w0, 1.0); p.lineTo(w0, 2.3); p.lineTo(w1, 2.3); p.lineTo(w1, 1.0); p.lineTo(w0, 1.0); s.holes.push(p); return s; };
  const inT = paper([0.5, 1 / ROOM.y]); inT.offset.set(0, 0);
  const inner = new THREE.Mesh(new THREE.ShapeGeometry(wallShape(-4, 4, ROOM.y, 1)), toon(0xffffff, { map: inT })); inner.position.z = -3.9; scene.add(inner);
  const sidingT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5d6f86'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = '#4a5a6f'; g.fillRect(0, i * 32 + 26, w, 6); } }, [0.5, 0.6]);
  const outer = new THREE.Mesh(new THREE.ShapeGeometry(wallShape(-6, 6, 3.4, -1)), toon(0xffffff, { map: sidingT })); outer.rotation.y = Math.PI; outer.position.z = -4.1; scene.add(outer);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 3.4), toon(0xffffff, { map: sidingT })); m.rotation.y = s * Math.PI / 2; m.position.set(s * 6, 1.7, 1.1); scene.add(m); }
  { const tri = new THREE.Shape(); tri.moveTo(-6.7, 0); tri.lineTo(6.7, 0); tri.lineTo(0, 2.5); tri.lineTo(-6.7, 0);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 11, bevelEnabled: false }), toon(0x3b3040)); roof.position.set(0, 3.4, -4.5); scene.add(roof); }
  const trim = toon(0xe9e0cf);
  // window frame, glass and curtains
  scene.add(box(1.76, 0.1, 0.34, trim, -1.6, 0.97, -4.0), box(1.7, 0.08, 0.28, trim, -1.6, 2.33, -4.0), box(0.08, 1.4, 0.28, trim, -2.44, 1.65, -4.0), box(0.08, 1.4, 0.28, trim, -0.76, 1.65, -4.0));
  scene.add(box(0.05, 1.3, 0.05, trim, -1.6, 1.65, -4.0), box(1.6, 0.05, 0.05, trim, -1.6, 1.65, -4.0));
  { const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.1, depthWrite: false })); gl.position.set(-1.6, 1.65, -4.0); gl.layers.set(2); scene.add(gl); }
  const curtain = toon(0x4b2d5c);
  for (const x of [-2.72, -0.48]) { const c = box(0.42, 2.0, 0.08, curtain, x, 1.85, -3.8); scene.add(c); }
  scene.add(box(2.4, 0.06, 0.06, toon(0x2a2a2a), -1.6, 2.86, -3.8));
  // the front door on a hinge (hinge on the right edge, x 2.08); opens inward with a positive rotation.y
  scene.add(box(0.1, 2.45, 0.3, trim, 0.95, 1.22, -4.0), box(0.1, 2.45, 0.3, trim, 2.15, 1.22, -4.0), box(1.3, 0.1, 0.3, trim, 1.55, 2.4, -4.0));
  { const hinge = new THREE.Group(); hinge.position.set(2.08, 0, -4.0); scene.add(hinge); fx.door = hinge;
    const doorT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#6a2c24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3e1712'; g.lineWidth = 10; g.strokeRect(36, 40, w - 72, h * 0.36); g.strokeRect(36, h * 0.5, w - 72, h * 0.42); });
    const dm = toon(0xffffff, { map: doorT }), de = toon(0x5a241d);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.33, 0.08), [de, de, de, de, dm, dm]); door.position.set(-0.53, 1.165, 0); hinge.add(door);
    for (const z of [-0.05, 0.05]) { const ph = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), toon(0x111111)); ph.rotation.x = Math.PI / 2; ph.position.set(-0.53, 1.55, z); hinge.add(ph);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 16), toon(0xd4a640)); ring.position.set(-0.53, 1.55, z * 1.1); hinge.add(ring);
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), toon(0xd4a640)); k.position.set(-0.94, 1.05, z * 1.8); hinge.add(k); }
  }
  // the porch, path, lawn, porch light, trees, mailbox and a moon
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(80, 70), toon(0x22352a)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, -0.01, -38); scene.add(lawn);
  const porch = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), toon(0x8d8a86)); porch.rotation.x = -Math.PI / 2; porch.position.set(1.55, 0.004, -5.3); scene.add(porch);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 10), toon(0x6f6c68)); path.rotation.x = -Math.PI / 2; path.position.set(1.55, 0.002, -11.4); scene.add(path);
  { const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), toon(0x7a4a2a)); mat.rotation.x = -Math.PI / 2; mat.position.set(1.55, 0.008, -4.55); scene.add(mat); }
  scene.add(box(0.22, 0.32, 0.18, toon(0x1d1d1d), 2.6, 2.55, -4.2));
  fx.porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), glow(0xffd27a)); fx.porchBulb.position.set(2.6, 2.48, -4.32); scene.add(fx.porchBulb);
  fx.porch = new THREE.PointLight(0xffc070, 9, 9, 1.3); fx.porch.position.set(2.6, 2.35, -4.7); scene.add(fx.porch);
  fx.winLight = new THREE.PointLight(0x9fb4ff, 4, 6, 1.3); fx.winLight.position.set(-1.6, 2.4, -6.0); scene.add(fx.winLight);
  const leaf = toon(0x1b2b22), bark = toon(0x3a2a20);
  for (const [x, z, s] of [[-8.5, -8, 1.2], [8.2, -9.5, 1.0], [-11.5, -14, 1.4], [11, -16, 1.3], [-4.5, -19, 1.1]]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 1.6 * s, 8), bark); tr.position.set(x, 0.8 * s, z); scene.add(tr);
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.6 - i * 0.35) * s, 1.8 * s, 9), leaf); c.position.set(x, (1.9 + i * 1.0) * s, z); scene.add(c); } }
  scene.add(box(0.1, 1.1, 0.1, toon(0x3a3a3a), 3.4, 0.55, -10), box(0.5, 0.34, 0.3, toon(0x2f4f7a), 3.4, 1.2, -10));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), glow(0xeef0ff)); moon.position.set(-16, 20, -46); scene.add(moon);
  fx.moonDir = new THREE.DirectionalLight(0x8aa0ff, 0.55); fx.moonDir.position.set(-4, 8, -10); scene.add(fx.moonDir);
  // the living room: couch, coffee table, rug, TV, floor lamp, kitchen counter, fridge with Mom's note, the frying pan
  const couch = toon(0x2e7d74), couchD = toon(0x24645d);
  scene.add(box(3.2, 0.4, 0.95, couchD, -0.6, 0.2, 0.85));
  for (const x of [-1.35, 0.15]) scene.add(box(1.45, 0.14, 0.85, couch, x, 0.47, 0.9), box(1.4, 0.55, 0.18, couch, x, 0.82, 0.52));
  scene.add(box(3.2, 0.75, 0.25, couchD, -0.6, 0.78, 0.32));
  for (const x of [-2.15, 0.95]) scene.add(box(0.25, 0.7, 0.95, couchD, x, 0.35, 0.85));
  { const p = box(0.42, 0.36, 0.14, toon(0xe58fb0), -1.95, 0.78, 0.66); p.rotation.set(-0.2, 0.3, 0.2); scene.add(p); }
  const tw = toon(0x6b4226);
  scene.add(box(1.6, 0.08, 0.8, tw, -0.6, 0.45, 2.35));
  for (const [x, z] of [[-1.3, 2.05], [0.1, 2.05], [-1.3, 2.65], [0.1, 2.65]]) scene.add(box(0.07, 0.42, 0.07, tw, x, 0.21, z));
  { const rugT = canvasTex(256, 256, (g, w) => { g.fillStyle = '#7d4b3a'; g.fillRect(0, 0, w, w); g.strokeStyle = '#d8b26a'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, w - 28); g.strokeStyle = '#5a2f24'; g.lineWidth = 6; g.strokeRect(36, 36, w - 72, w - 72); });
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.8), toon(0xffffff, { map: rugT })); rug.rotation.x = -Math.PI / 2; rug.position.set(-0.6, 0.006, 1.7); scene.add(rug); }
  scene.add(box(2.0, 0.55, 0.45, toon(0x3a2a24), -0.6, 0.27, 5.75), box(1.7, 1.0, 0.1, toon(0x111111), -0.6, 1.3, 5.86));
  fx.tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.86), glow(0x7fb0ff)); fx.tvScreen.rotation.y = Math.PI; fx.tvScreen.position.set(-0.6, 1.3, 5.8); scene.add(fx.tvScreen);
  fx.tv = new THREE.PointLight(0x6aa0ff, 6, 9, 1.2); fx.tv.position.set(-0.6, 1.4, 4.4); scene.add(fx.tv);
  scene.add(box(0.06, 1.6, 0.06, toon(0x2a2a2a), -3.35, 0.8, -2.9));
  { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.36, 16, 1, true), toon(0xf0dcb0, { side: THREE.DoubleSide })); sh.position.set(-3.35, 1.7, -2.9); scene.add(sh); }
  fx.floorLamp = new THREE.PointLight(0xffb070, 5, 7, 1.2); fx.floorLamp.position.set(-3.35, 1.55, -2.9); scene.add(fx.floorLamp);
  fx.lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glow(0xfff1d0)); fx.lampGlow.position.set(0, 3.18, 0.4); scene.add(fx.lampGlow);
  fx.lamp = new THREE.PointLight(0xffd9a0, 13, 14, 1.2); fx.lamp.position.set(0, 2.85, 0.4); scene.add(fx.lamp);
  fx.hemi = new THREE.HemisphereLight(0x9aa6d0, 0x2a2230, 0.6); scene.add(fx.hemi);
  scene.add(box(0.7, 0.9, 3.0, toon(0xd9cbb0), 3.62, 0.45, 0.0), box(0.78, 0.06, 3.06, toon(0x3a3a40), 3.6, 0.93, 0.0));
  for (let k = 0; k < 3; k++) scene.add(box(0.02, 0.7, 0.9, toon(0xc8b898), 3.26, 0.42, -1.0 + k * 1.0));
  scene.add(box(0.8, 2.0, 0.85, toon(0xe8e8ee), 3.55, 1.0, -2.3), box(0.04, 0.6, 0.05, toon(0x9a9aa2), 3.13, 1.3, -2.0), box(0.02, 0.02, 0.85, toon(0xb8b8c0), 3.14, 1.38, -2.3));
  { const noteT = canvasTex(320, 380, (g, w, h) => { g.fillStyle = '#fff7b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d33'; g.beginPath(); g.arc(w / 2, 18, 14, 0, 7); g.fill();
      g.fillStyle = '#1d2a6b'; g.textAlign = 'center'; g.font = 'italic 700 30px sans-serif'; g.fillText('Gone on a date!', w / 2, 74);
      g.font = '900 46px sans-serif'; g.fillStyle = '#b3121a'; g.fillText("DON'T OPEN", w / 2, 150); g.fillText('THE DOOR', w / 2, 202); g.font = '900 34px sans-serif'; g.fillText('FOR ANYONE!', w / 2, 250);
      g.fillStyle = '#1d2a6b'; g.font = 'italic 700 32px sans-serif'; g.fillText('Love, Mom', w / 2, 320); g.fillStyle = '#e0457b'; g.font = '40px sans-serif'; g.fillText('\u2665', w / 2 + 104, 324); });
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5), new THREE.MeshBasicMaterial({ map: noteT, color: 0xd8d8d0 })); note.rotation.y = -Math.PI / 2; note.position.set(3.125, 1.5, -2.45); scene.add(note); }
  // the frying pan on the counter
  const pan = (m) => { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.06, 24), m); g.add(d);
    const h = box(0.05, 0.04, 0.36, toon(0x3a2416), 0, 0.01, 0.38); g.add(h); return g; };
  const iron = toon(0x2b2b30);
  fx.panCounter = pan(iron); fx.panCounter.position.set(3.5, 0.99, 1.15); fx.panCounter.rotation.y = Math.PI / 2 + 0.4; scene.add(fx.panCounter);
  fx.panFloor = pan(iron); fx.panFloor.position.set(1.05, 0.03, -2.2); fx.panFloor.rotation.y = 0.8; fx.panFloor.visible = false; scene.add(fx.panFloor);
  fx.makePan = () => pan(iron);
  // pictures on the walls
  const photo = (draw, w, h, x, y, z, ry) => { const t = canvasTex(256, Math.round(256 * h / w), (g, W2, H2) => { g.fillStyle = '#2a1f1a'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#e8dcc0'; g.fillRect(16, 16, W2 - 32, H2 - 32); draw(g, W2, H2); });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), [toon(0x2a1f1a), toon(0x2a1f1a), toon(0x2a1f1a), toon(0x2a1f1a), toon(0xffffff, { map: t }), toon(0x2a1f1a)]); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  photo((g, w, h) => { g.fillStyle = '#7a3'; g.fillRect(16, h * 0.65, w - 32, h * 0.35 - 16); for (const [x, c, s] of [[60, '#c33', 1], [110, '#33c', 1], [160, '#c90', 0.7], [200, '#83c', 0.7]]) { g.fillStyle = c; g.fillRect(x - 12 * s, h * 0.65 - 60 * s, 24 * s, 50 * s); g.beginPath(); g.arc(x, h * 0.65 - 72 * s, 14 * s, 0, 7); g.fill(); } }, 0.9, 0.7, -3.97, 1.9, -0.6, Math.PI / 2);
  photo((g, w, h) => { g.fillStyle = '#1d2a6b'; g.font = 'italic 900 34px sans-serif'; g.textAlign = 'center'; g.fillText('Home', w / 2, h / 2 - 6); g.fillText('Sweet Home', w / 2, h / 2 + 34); }, 0.8, 0.5, 0.1, 1.85, -3.87, 0);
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
    worry: (g) => { base(g); for (const s of [-1, 1]) eye(g, gx + s * 62, gy + 4, 30, 32, { pr: 0.34, lid: 0.12 }); frames(g); brows(g, -14); curve(g, [gx - 24, gy + 96], [gx, gy + 86], [gx + 24, gy + 96], 8); },
    worrytalk: (g) => { base(g); for (const s of [-1, 1]) eye(g, gx + s * 62, gy + 4, 30, 32, { pr: 0.34, lid: 0.12 }); frames(g); brows(g, -14); openMouth(g, gx, gy + 96, 22, 16); },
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

// ---- the Pizza Man: very tall and thin, red-and-white striped shirt, an apron, a red cap, long grey fingers and a huge grin full of sharp teeth
{
  const SK = '#d9d4c6';
  const r = rig({ legLen: 1.75, torsoLen: 1.3, shoulderX: 0.44, hipX: 0.17, armLen: 1.95 });
  const skin = toon(SK), pants = toon(0x1f1f26), shoe = toon(0x111111), red = toon(0xc8262c), white = toon(0xf3efe6);
  const stripeT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f3efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8262c'; for (let i = 0; i < 8; i += 2) g.fillRect(i * 32, 0, 32, h); }, [3, 1]);
  const shirt = toon(0xffffff, { map: stripeT });
  const body = cap3(0.3, 0.95, shirt); body.scale.set(1.1, 1, 0.75); body.position.y = 0.72; r.b.Torso.add(body);
  r.b.Torso.add(box(0.5, 0.78, 0.04, white, 0, 0.46, 0.24));
  const tagT = canvasTex(160, 80, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 160, 80); g.fillStyle = '#c8262c'; g.fillRect(0, 0, 160, 26); g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('HELLO I AM', 80, 20); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.fillText('PETE', 80, 68); });
  r.b.Torso.add(box(0.22, 0.11, 0.02, toon(0xffffff, { map: tagT }), 0.15, 1.05, 0.27));
  for (const L of [r.b.LeftLeg, r.b.RightLeg]) { L.add(limbMesh(1.7, 0.11, pants)); const f = cap3(0.12, 0.26, shoe); f.rotation.x = Math.PI / 2; f.position.set(0, -1.7, 0.14); L.add(f); }
  for (const A of [r.b.LeftArm, r.b.RightArm]) { A.add(limbMesh(1.3, 0.1, shirt)); A.add(limbMesh(0.7, 0.07, skin, 1.22));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), skin); h.scale.set(1, 1.2, 0.7); h.position.y = -1.92; A.add(h);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.32, 6), skin); f.rotation.x = Math.PI; f.position.set((i - 1.5) * 0.045, -2.12, 0.02); A.add(f); } }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.5, 10), skin); neck.position.y = 0.22; r.b.Head.add(neck);
  const headMat = toon(0xffffff);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), headMat); head.scale.set(1, 1.12, 0.95); head.position.y = 0.85; r.b.Head.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skin); e.scale.set(0.5, 1.2, 0.8); e.position.set(s * 0.6, 0.85, 0); r.b.Head.add(e); }
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.58, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), red); crown.position.y = 1.2; r.b.Head.add(crown);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 24, 1, false, -Math.PI / 2, Math.PI), red); brim.scale.set(1.2, 1, 1); brim.position.set(0, 1.34, 0.42); brim.rotation.x = 0.12; r.b.Head.add(brim);
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), white); logo.position.set(0, 1.5, 0.5); logo.rotation.x = -0.6; r.b.Head.add(logo);
  const bump = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), toon(0xf29a9a)); bump.position.set(0, 1.68, 0.05); bump.scale.setScalar(0.001); r.b.Head.add(bump);
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 0.05 : 0.12; i ? starShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : starShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const stars = new THREE.Group(); stars.position.y = 1.85; r.b.Head.add(stars);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.03, bevelEnabled: false }), glow(0xffe24a)); const a = i / 5 * Math.PI * 2; s.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); s.scale.setScalar(1.3); stars.add(s); }
  stars.visible = false;
  // faces: tiny red-ringed eyes, dark circles, and a giant grin with two rows of pointed teeth
  const gx = 256, gy = 236;
  const darkCircles = (g) => { g.strokeStyle = 'rgba(90,80,100,.55)'; g.lineWidth = 9; for (const s of [-1, 1]) { g.beginPath(); g.arc(gx + s * 78, gy + 6, 40, 0.3, Math.PI - 0.3); g.stroke(); } };
  const smallEyes = (g, iris = '#b3121a', py = 0) => { for (const s of [-1, 1]) eye(g, gx + s * 78, gy - 14, 30, 34, { pr: 0.2, py, iris }); };
  const grin = (g, open = 0.25, wide = 1) => {
    const w = 172 * wide, cy = gy + 62, top = [gx, cy + 70], bot = [gx, cy + 70 + 200 * open];
    const path = () => { g.beginPath(); g.moveTo(gx - w, cy); g.quadraticCurveTo(...top, gx + w, cy); g.quadraticCurveTo(...bot, gx - w, cy); };
    path(); g.fillStyle = '#2a0b0b'; g.fill(); g.save(); path(); g.clip();
    const qa = (k, c) => { const x = (1 - k) * (1 - k) * (gx - w) + 2 * k * (1 - k) * c[0] + k * k * (gx + w), y = (1 - k) * (1 - k) * cy + 2 * k * (1 - k) * c[1] + k * k * cy; return [x, y]; };
    g.fillStyle = '#f7f3e3'; g.strokeStyle = INK; g.lineWidth = 3;
    for (let i = 0; i < 13; i++) { const [x0, y0] = qa(i / 13, top), [x1, y1] = qa((i + 1) / 13, top), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.beginPath(); g.moveTo(x0, y0 - 2); g.lineTo(x1, y1 - 2); g.lineTo(mx, my + 34); g.closePath(); g.fill(); g.stroke(); }
    for (let i = 0; i < 12; i++) { const [x0, y0] = qa(i / 12, bot), [x1, y1] = qa((i + 1) / 12, bot), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.beginPath(); g.moveTo(x0, y0 + 2); g.lineTo(x1, y1 + 2); g.lineTo(mx, my - 28); g.closePath(); g.fill(); g.stroke(); }
    g.restore(); path(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
    for (const s of [-1, 1]) curve(g, [gx + s * (w + 4), cy - 22], [gx + s * (w + 18), cy], [gx + s * (w + 2), cy + 22], 7);
  };
  const brows = (g, k = 0) => { for (const s of [-1, 1]) curve(g, [gx + s * 40, gy - 64 + k * 26], [gx + s * 78, gy - 84 + k * 10], [gx + s * 118, gy - 70 - k * 12], 9); };
  const spiral = (g, x, y) => { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); for (let a = 0; a < 18; a += 0.2) { const rr = 2 + a * 1.9; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); };
  const redEyes = (g) => { for (const s of [-1, 1]) { g.fillStyle = '#ff2a1a'; g.beginPath(); g.ellipse(gx + s * 78, gy - 14, 30, 22, s * -0.3, 0, 7); g.fill(); g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(gx + s * 78, gy - 14, 8, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.ellipse(gx + s * 78, gy - 14, 30, 22, s * -0.3, 0, 7); g.stroke(); } };
  r.faces = faceSet(SK, {
    base: (g) => { g.__skin = SK; darkCircles(g); smallEyes(g); brows(g); grin(g, 0.12); },
    talk: (g) => { g.__skin = SK; darkCircles(g); smallEyes(g); brows(g); grin(g, 0.45); },
    angry: (g) => { g.__skin = SK; darkCircles(g); smallEyes(g, '#ff1a1a'); brows(g, 1); grin(g, 0.2); },
    angrytalk: (g) => { g.__skin = SK; darkCircles(g); smallEyes(g, '#ff1a1a'); brows(g, 1); grin(g, 0.6); },
    dizzy: (g) => { g.__skin = SK; spiral(g, gx - 78, gy - 14); spiral(g, gx + 78, gy - 14); grin(g, 0.3, 0.8); g.fillStyle = '#d9575b'; g.beginPath(); g.ellipse(gx + 40, gy + 150, 22, 30, 0.3, 0, 7); g.fill(); },
    evil: (g) => { g.__skin = SK; darkCircles(g); redEyes(g); brows(g, 1); grin(g, 0.18, 1.1); },
    eviltalk: (g) => { g.__skin = SK; darkCircles(g); redEyes(g); brows(g, 1); grin(g, 0.5, 1.1); },
    scared: (g) => { g.__skin = SK; for (const s of [-1, 1]) eye(g, gx + s * 78, gy - 14, 40, 46, { pr: 0.12 }); brows(g, -1); grin(g, 0.35, 0.75); },
    hurt: (g) => { g.__skin = SK; for (const s of [-1, 1]) { line(g, [[gx + s * 78 - 30, gy - 34], [gx + s * 78 + s * 0, gy - 14], [gx + s * 78 - 30, gy + 6]].map(([x, y]) => [s < 0 ? x : 2 * (gx + s * 78) - x, y]), 10); } grin(g, 0.7, 0.8); },
  });
  r.faces.dizzytalk = r.faces.dizzy; r.faces.scaredtalk = r.faces.scared; r.faces.hurttalk = r.faces.hurt;
  r.headMat = headMat; headMat.map = r.faces.base;
  // the pizza box, held flat on the left hand (a pivot keeps it level; story.js sets the pivot angle)
  const boxT = canvasTex(256, 256, (g, w) => { g.fillStyle = '#c9a272'; g.fillRect(0, 0, w, w); g.fillStyle = '#b3121a'; g.font = '900 64px sans-serif'; g.textAlign = 'center'; g.fillText('PIZZA', w / 2, 120); g.font = 'italic 700 30px sans-serif'; g.fillText('hot & fresh', w / 2, 170); g.strokeStyle = '#8a6a44'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, w - 20); });
  const kraft = toon(0xc9a272), top = toon(0xffffff, { map: boxT });
  fx.makePizzaBox = () => new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.62), [kraft, kraft, top, kraft, kraft, kraft]);
  const pivot = new THREE.Group(); pivot.position.y = -1.95; r.b.LeftArm.add(pivot);
  const pb = fx.makePizzaBox(); pb.position.set(0, 0.1, 0.2); pivot.add(pb);
  r.boxPivot = pivot; r.pizzaBox = pb; r.bump = bump; r.stars = stars; r.headMesh = head;
  r.model.scale.setScalar(0.72);
  fx.pizza = r;
}
// props that move between hands
{
  fx.ozPan = fx.makePan(); fx.ozPan.position.set(0, -0.86, 0.05); fx.ozPan.rotation.set(Math.PI / 2, 0, 0); fx.ozzie.b.RightArm.add(fx.ozPan);
  fx.ozPan.children[0].position.z = 0; fx.ozPan.children[1].position.z = -0.0;
  // pan held by the handle: disc beyond the hand along the arm
  fx.ozPan.clear(); { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.06, 24), toon(0x2b2b30)); d.rotation.x = Math.PI / 2; d.position.y = -0.42; fx.ozPan.add(d); fx.ozPan.add(box(0.05, 0.36, 0.04, toon(0x3a2416), 0, -0.08, 0)); }
  fx.ozPan.rotation.set(0, 0, 0); fx.ozPan.scale.setScalar(1.5);
  fx.ozzie.model.scale.setScalar(0.68); fx.pip.model.scale.setScalar(0.68);
  fx.flyBox = fx.makePizzaBox(); fx.flyBox.visible = false; scene.add(fx.flyBox);
  fx.ozBox = fx.makePizzaBox(); fx.ozBox.position.set(0, 1.28, 0.55); fx.ozBox.visible = false; fx.ozzie.model.add(fx.ozBox);
  // the console in Ozzie's hands
  const con = new THREE.Group(); con.position.set(0, 1.08, 0.5); con.rotation.x = -0.9; fx.ozzie.model.add(con); fx.console = con;
  con.add(box(0.52, 0.06, 0.24, toon(0x2b2f3a)));
  fx.conScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), glow(0x66ffcc)); fx.conScreen.rotation.x = -Math.PI / 2; fx.conScreen.position.y = 0.032; con.add(fx.conScreen);
  for (const x of [-0.19, 0.19]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), toon(x < 0 ? 0xe33 : 0x39f)); b.position.set(x, 0.04, 0); con.add(b); }
  // the open box on the coffee table, and slices
  const tb = new THREE.Group(); tb.position.set(-0.6, 0.54, 2.35); tb.rotation.y = 0.15; scene.add(tb); fx.tableBox = tb; tb.visible = false;
  const kraft = toon(0xc9a272);
  tb.add(box(0.62, 0.02, 0.62, kraft, 0, -0.04, 0)); for (const [x, z, w, d] of [[0, -0.3, 0.62, 0.02], [0, 0.3, 0.62, 0.02], [-0.3, 0, 0.02, 0.62], [0.3, 0, 0.02, 0.62]]) tb.add(box(w, 0.08, d, kraft, x, 0, z));
  const lid = new THREE.Group(); lid.position.set(0, 0.04, -0.31); tb.add(lid); const lt = fx.makePizzaBox(); lt.scale.set(1, 0.2, 1); lt.position.set(0, 0, 0.31); lid.add(lt); lid.rotation.x = -1.9;
  const crust = toon(0xd89a4a), cheese = toon(0xf2c14e), pep = toon(0xb3261e);
  const pz = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 32, 1, false, 0, Math.PI * 5 / 3), cheese); pz.position.y = 0.0; tb.add(pz);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 5 / 3 + 0.2, rr = 0.1 + (i % 3) * 0.06; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12), pep); p.position.set(Math.sin(a) * rr, 0.025, Math.cos(a) * rr); tb.add(p); }
  const slice = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.13, 0.3); s.quadraticCurveTo(0, 0.34, 0.13, 0.3); s.lineTo(0, 0);
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }), cheese));
    const c = cap3(0.025, 0.24, crust); c.rotation.z = Math.PI / 2; c.position.set(0, 0.31, 0.012); g.add(c);
    for (const [x, y] of [[0, 0.12], [-0.05, 0.22], [0.05, 0.21]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10), pep); p.rotation.x = Math.PI / 2; p.position.set(x, y, 0.03); g.add(p); } return g; };
  fx.ozSlice = slice(); fx.ozSlice.position.set(0, -0.84, 0.08); fx.ozSlice.rotation.set(Math.PI, 0, 0); fx.ozzie.b.RightArm.add(fx.ozSlice); fx.ozSlice.visible = false;
  fx.pipSlice = slice(); fx.pipSlice.position.set(0, -0.78, 0.08); fx.pipSlice.rotation.set(Math.PI, 0, 0); fx.pip.b.LeftArm.add(fx.pipSlice); fx.pipSlice.visible = false;
}
// ================================================================ Part 2 props: the street and police car, the mail slot and fingers, the phone, the dessert box and cake, glowing eyes
{
  // street in front of the house
  const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 4.2), toon(0x2a2c33)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.003, -18.5); scene.add(road);
  for (let x = -38; x < 40; x += 4) { const l = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.14), toon(0xd8c45a)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.006, -18.5); scene.add(l); }
  // the police car (long axis along x)
  const car = new THREE.Group(); scene.add(car); fx.car = car; car.visible = false;
  const sideT = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2a6c'; g.fillRect(150, 0, 220, h); g.fillStyle = '#fff'; g.font = '900 64px sans-serif'; g.textAlign = 'center'; g.fillText('POLICE', 260, 104); });
  const white = toon(0xf2f2f2), navy = toon(0x1a2a6c), glass = toon(0x1c2230), tire = toon(0x151515);
  const side = toon(0xffffff, { map: sideT });
  car.add(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.7, 1.9), [white, white, white, white, side, side])); car.children[0].position.y = 0.65;
  car.add(box(2.2, 0.55, 1.7, glass, -0.2, 1.27, 0)); car.add(box(2.0, 0.08, 1.72, navy, -0.2, 1.58, 0));
  for (const [x, z] of [[-1.35, 0.95], [1.35, 0.95], [-1.35, -0.95], [1.35, -0.95]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 18), tire); w.rotation.x = Math.PI / 2; w.position.set(x, 0.36, z); car.add(w); }
  fx.barR = box(0.5, 0.16, 0.5, glow(0xff2020), -0.5, 1.7, 0); fx.barB = box(0.5, 0.16, 0.5, glow(0x2050ff), 0.1, 1.7, 0); car.add(fx.barR, fx.barB);
  for (const x of [2.11]) { car.add(box(0.04, 0.16, 0.4, glow(0xfff4c0), x, 0.75, 0.6), box(0.04, 0.16, 0.4, glow(0xfff4c0), x, 0.75, -0.6)); }
  fx.carR = new THREE.PointLight(0xff2020, 0, 22, 1.1); fx.carR.position.set(-0.5, 2.2, 0); car.add(fx.carR);
  fx.carB = new THREE.PointLight(0x2050ff, 0, 22, 1.1); fx.carB.position.set(0.1, 2.2, 0); car.add(fx.carB);
  // red and blue light spilling in through the window (used while the car is close)
  fx.spillR = new THREE.PointLight(0xff2020, 0, 9, 1.2); fx.spillR.position.set(-2.2, 2.0, -3.2); scene.add(fx.spillR);
  fx.spillB = new THREE.PointLight(0x2050ff, 0, 9, 1.2); fx.spillB.position.set(0.0, 2.0, -3.2); scene.add(fx.spillB);
  fx.darkFill = new THREE.PointLight(0x6f86d8, 0, 12, 1.0); fx.darkFill.position.set(0, 2.6, 0.5); scene.add(fx.darkFill);
  // the mail slot on the door (both faces) with a flap on the inside, and the long grey fingers that come through it
  const brass = toon(0xd4a640);
  for (const z of [-0.05, 0.05]) fx.door.add(box(0.38, 0.12, 0.03, brass, -0.53, 0.82, z));
  const flap = new THREE.Group(); flap.position.set(-0.53, 0.88, 0.065); fx.door.add(flap); fx.flap = flap; flap.add(box(0.34, 0.11, 0.02, brass, 0, -0.055, 0));
  const fingers = new THREE.Group(); scene.add(fingers); fx.fingers = fingers; fingers.visible = false;
  const fskin = toon(0xd9d4c6);
  fx.fingerList = [];
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set((i - 1.5) * 0.055, 0, 0); fingers.add(f); fx.fingerList.push(f);
    const c = cap3(0.022, 0.42 - Math.abs(i - 1.5) * 0.05, fskin); c.rotation.x = Math.PI / 2; c.position.z = 0.22; f.add(c);
    const nail = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 6), toon(0x8a8a70)); nail.rotation.x = Math.PI / 2; nail.position.z = 0.46 - Math.abs(i - 1.5) * 0.05; f.add(nail); }
  // Pip's phone (in her right hand) with a glowing screen
  const scr = (lines, col) => canvasTex(240, 480, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = '700 26px sans-serif'; g.fillText(lines[0], w / 2, 90); g.font = '900 34px sans-serif'; g.fillText(lines[1], w / 2, 160); g.font = '700 26px sans-serif'; g.fillText(lines[2], w / 2, 210);
    g.fillStyle = '#e53935'; g.beginPath(); g.arc(w / 2, 390, 44, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(w / 2 - 24, 384, 48, 12); });
  fx.scrCalling = scr(['Calling...', 'EMERGENCY', ''], '#163a2a'); fx.scrTalk = scr(['Connected', 'EMERGENCY', '0:07'], '#1d5a3a');
  const ph = new THREE.Group(); ph.position.set(0, -0.84, 0.06); fx.pip.b.RightArm.add(ph); fx.phone = ph; ph.visible = false;
  ph.add(box(0.2, 0.38, 0.03, toon(0x1a1a1f)));
  fx.phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.33), new THREE.MeshBasicMaterial({ map: fx.scrCalling })); fx.phoneScreen.position.z = 0.017; ph.add(fx.phoneScreen);
  fx.phoneLight = new THREE.PointLight(0xe0fff0, 0, 2.5, 1.2); fx.phoneLight.position.z = 0.3; ph.add(fx.phoneLight);
  // the dessert box (he holds it; later it sits on the doormat; then Ozzie opens it) and the cake inside
  const dT = canvasTex(256, 256, (g, w) => { g.fillStyle = '#f4b6c8'; g.fillRect(0, 0, w, w); g.fillStyle = '#7a1f3d'; g.font = '900 52px sans-serif'; g.textAlign = 'center'; g.fillText('DESSERT', w / 2, 120); g.font = '700 30px sans-serif'; g.fillText('for you :)', w / 2, 170); g.strokeStyle = '#7a1f3d'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, w - 20); });
  const pink = toon(0xf4b6c8), dtop = toon(0xffffff, { map: dT });
  fx.makeDessertBox = () => new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.5), [pink, pink, dtop, pink, pink, pink]);
  fx.pmDessert = fx.makeDessertBox(); fx.pmDessert.position.set(0, 0.22, 0.2); fx.pizza.boxPivot.add(fx.pmDessert);
  fx.matBox = fx.makeDessertBox(); fx.matBox.position.set(1.55, 0.19, -4.6); scene.add(fx.matBox); fx.matBox.visible = false;
  const cb = new THREE.Group(); cb.position.set(0, 1.2, 0.5); fx.ozzie.model.add(cb); fx.cakeBox = cb; cb.visible = false;
  cb.add(box(0.5, 0.02, 0.5, pink, 0, -0.17, 0)); for (const [x, z, w, d] of [[0, -0.25, 0.5, 0.02], [0, 0.25, 0.5, 0.02], [-0.25, 0, 0.02, 0.5], [0.25, 0, 0.02, 0.5]]) cb.add(box(w, 0.34, d, pink, x, 0, z));
  const lid = new THREE.Group(); lid.position.set(0, 0.17, -0.25); cb.add(lid); fx.cakeLid = lid; const lt = box(0.5, 0.02, 0.5, dtop, 0, 0, 0.25); lid.add(lt);
  const topT = canvasTex(512, 512, (g, w) => { g.fillStyle = '#fbe3ea'; g.fillRect(0, 0, w, w); g.fillStyle = '#c4122f'; g.textAlign = 'center'; g.font = 'italic 900 92px sans-serif'; g.fillText('SEE YOU', w / 2, 230); g.fillText('SOON', w / 2, 340);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 225, w / 2 + Math.sin(a) * 225, 14, 0, 7); g.fill(); } });
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.2, 32), [toon(0xfbe3ea), new THREE.MeshBasicMaterial({ map: topT, color: 0xe8e8e8 }), toon(0xfbe3ea)]); cake.position.y = -0.05; cake.rotation.y = Math.PI / 2; cb.add(cake);
  // the Pizza Man's bandage and glowing red eyes (seen in the dark)
  const H = fx.pizza.b.Head;
  for (const r of [0.6, -0.6]) { const b = box(0.5, 0.06, 0.12, toon(0xf6f2e8), 0, 1.72, 0.05); b.rotation.set(0, r, 0); H.add(b); }
  fx.pmEyes = new THREE.Group(); H.add(fx.pmEyes);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), glow(0xff2a1a)); e.position.set(s * 0.27, 0.99, 0.52); e.layers.set(2); fx.pmEyes.add(e);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); h.position.copy(e.position); h.layers.set(2); fx.pmEyes.add(h); }
  // two red eyes in the trees at the very end
  fx.treeEyes = new THREE.Group(); fx.treeEyes.position.set(-6.2, 1.9, -8.1); fx.treeEyes.rotation.y = Math.PI / 2; scene.add(fx.treeEyes); fx.treeEyes.visible = false;
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), glow(0xff2a1a)); e.position.x = s * 0.24; e.layers.set(2); fx.treeEyes.add(e);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })); h.position.x = s * 0.24; h.layers.set(2); fx.treeEyes.add(h); }
}

// soft blob shadows under the three characters
fx.blobs = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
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
  for (const [id, a] of [['ozzie', fx.ozzie], ['pip', fx.pip], ['pizza', fx.pizza]]) setFace(a, mood(id, t), mouthOpen(talk, id, t));
  [fx.ozzie, fx.pip, fx.pizza].forEach((a, i) => { fx.blobs[i].position.x = a.model.position.x; fx.blobs[i].position.z = a.model.position.z; fx.blobs[i].visible = a.model.visible && !st['noBlob' + i]; });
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
  post.material.uniforms.peep.value = st.peep || 0;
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
