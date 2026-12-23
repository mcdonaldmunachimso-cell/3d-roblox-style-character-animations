// "Nigeria: The Road to Independence": renderer, world, time of day, cast, effects.
// window.renderAt(t) draws the frame at time t; story.js holds the script.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import sceneUrl from '../models/scene.glb?url';
import heroUrl from '../models/character.glb?url';
import angelUrl from '../models/angel.glb?url';
import fontUrl from '../../assets/fonts/Montserrat.ttf?url';
import captions from './captions.json';
import { TOD as TOD0 } from '../story2/tod.js';
const TOD = {
  flight: {
    top: 0x2f6fe0, mid: 0x7fb2f0, hor: 0xd8ecff, fog: 0xc8def5, fogDensity: 0.0011,
    dir: [0.45, 0.62, 0.64], sun: 0xfff4e4, sunI: 2.6, disc: 0xffffff, discSize: 40, glow: 0xfff0d0, moon: false,
    hemiSky: 0xd8e8ff, hemiGround: 0x8a9a80, hemiI: 1.2, exposure: 0.9, stars: 0, lamps: 0, windows: 0,
  },
  ...TOD0,
  heaven: {
    top: 0x6f9ff0, mid: 0xf6d9a8, hor: 0xfde8c8, fog: 0xf1dcc0, fogDensity: 0.0014,
    dir: [0.0, 0.42, -0.91], sun: 0xfff0d4, sunI: 2.2, disc: 0xffffff, discSize: 70, glow: 0xffe2a8, moon: false,
    hemiSky: 0xdfe8ff, hemiGround: 0xb8a890, hemiI: 1.0, exposure: 0.78, stars: 0, lamps: 0, windows: 0,
  },
  storm: {
    top: 0x2a2140, mid: 0x6a4458, hor: 0xb0705a, fog: 0x6a5060, fogDensity: 0.004,
    dir: [0.0, 0.42, -0.91], sun: 0xffc8a0, sunI: 1.6, disc: 0xffd0a0, discSize: 50, glow: 0xff8a50, moon: false,
    hemiSky: 0xa08aa8, hemiGround: 0x4a3a40, hemiI: 1.2, exposure: 0.95, stars: 0, lamps: 0, windows: 0,
  },
  abyss: {
    top: 0x0c0204, mid: 0x3a0a0c, hor: 0x902210, fog: 0x2a0806, fogDensity: 0.006,
    dir: [0.3, 0.32, 0.9], sun: 0xff6a40, sunI: 1.5, disc: 0xff5a30, discSize: 36, glow: 0xff3a20, moon: true,
    hemiSky: 0x8a3a3a, hemiGround: 0x200808, hemiI: 1.3, exposure: 1.15, stars: 0.35, lamps: 0.15, windows: 0.2,
  },
};
import talk from './talk.json';
import { DURATION, SHOTS, CAST, direct, mood } from './story.js';
import { loadFaces, setFace, mouthOpen } from '../common/faces.js';

const npcUrls = import.meta.glob('../models/npc_*.glb', { query: '?url', import: 'default', eager: true });
const W = 1080, H = 1920;
const frame = document.getElementById('frame');
const cap = document.getElementById('cap');
const flash = document.getElementById('flash');
const C = (h) => new THREE.Color(h);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
frame.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x16224a, 0.0048);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 2500);

// ---------- sky ----------
const skyU = { top: { value: C(0) }, mid: { value: C(0) }, hor: { value: C(0) } };
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, mid, hor; varying vec3 p;
    void main(){ float h = clamp(p.y, 0., 1.);
      vec3 c = mix(hor, mid, smoothstep(0., .2, h)); c = mix(c, top, smoothstep(.2, .85, h));
      gl_FragColor = vec4(c, 1.); }`,
}));
scene.add(skyMesh);
const starU = { op: { value: 1 } };
{
  const rnd = mulberry(4), pts = [], sizes = [];
  for (let i = 0; i < 2600; i++) {
    const th = rnd() * Math.PI * 2, y = 0.04 + rnd() * 0.96, r = Math.sqrt(1 - y * y);
    pts.push(Math.cos(th) * r * 1700, y * 1700, Math.sin(th) * r * 1700);
    sizes.push(rnd() < 0.08 ? 3.4 : 1.6 + rnd() * 1.2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  scene.add(new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: starU,
    vertexShader: 'attribute float size; void main(){ gl_PointSize = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float op; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), smoothstep(.5, .15, d) * op); }',
  })));
}
const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
const discGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), transparent: true, opacity: 0.55, fog: false, depthWrite: false }));
scene.add(disc, discGlow);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x6474b8, 0x24321f, 1.5);
const sky = new THREE.DirectionalLight(0xffffff, 2);
sky.castShadow = true;
sky.shadow.mapSize.set(4096, 4096);
sky.shadow.bias = -0.0004;
sky.shadow.normalBias = 0.03;
scene.add(hemi, sky, sky.target);
const fill = new THREE.SpotLight(0xffd6a8, 220, 60, 0.6, 0.7, 1.5);
fill.position.set(4, 13, -150);
fill.target.position.set(10, 1.5, -159);
fill.castShadow = true;
fill.shadow.mapSize.set(2048, 2048);
scene.add(fill, fill.target);
const lampLights = [], emissives = [];
// the classroom's ceiling lights (on only for the classroom shots)
const classLights = [];
for (const [x, z] of [[-7.5, 54], [7.5, 54], [-7.5, 66], [7.5, 66]]) {
  const l = new THREE.PointLight(0xfff4e0, 0, 30, 1.2);
  l.position.set(x, -40 + 9.6, z);
  scene.add(l); classLights.push(l);
}
const windowKey = new THREE.DirectionalLight(0xdcecff, 0);   // daylight through the windows (no shadows: the walls would block it)
windowKey.position.set(-40, -20, 60); windowKey.target.position.set(4, -40, 62);
scene.add(windowKey, windowKey.target);

let todNow = null;
const tmpC = new THREE.Color();
function applyTod(name, center, size) {
  const p = TOD[name];
  const dir = new THREE.Vector3(...p.dir).normalize();
  if (todNow !== name) {
    todNow = name;
    skyU.top.value.set(p.top); skyU.mid.value.set(p.mid); skyU.hor.value.set(p.hor);
    scene.fog.color.set(p.fog); scene.fog.density = p.fogDensity;
    starU.op.value = p.stars;
    hemi.color.set(p.hemiSky); hemi.groundColor.set(p.hemiGround); hemi.intensity = p.hemiI;
    sky.color.set(p.sun); sky.intensity = p.sunI;
    renderer.toneMappingExposure = p.exposure;
    disc.material.color.set(p.disc);
    disc.scale.setScalar(p.discSize);
    discGlow.material.color.set(p.glow);
    discGlow.scale.setScalar(p.discSize * (p.moon ? 7 : 9));
    disc.position.copy(dir).multiplyScalar(1500);
    disc.lookAt(0, 0, 0);
    discGlow.position.copy(disc.position);
    for (const l of lampLights) l.intensity = 60 * p.lamps;
    for (const e of emissives) e.m.emissiveIntensity = e.base * (/Window/.test(e.m.name) ? p.windows * 0.45 : p.lamps);  // softer windows: no glare behind the kids
    fill.intensity = 220 * p.lamps;
  }
  sky.target.position.copy(center);
  sky.position.copy(center).addScaledVector(dir, 200);
  Object.assign(sky.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 10, far: 500 });
  sky.shadow.camera.updateProjectionMatrix();
  return p;
}

// ---------- post ----------
const target = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, target);
composer.setPixelRatio(1);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H);
gtao.updateGtaoMaterial({ radius: 0.8, distanceExponent: 1.2, thickness: 1.5, scale: 1.1, samples: 16 });
gtao.blendIntensity = 0.8;
composer.addPass(gtao);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.4, 0.3, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, red: { value: 0 }, dark: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float red, dark; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - .5; d.x *= .5625; float v = smoothstep(.8, .3, length(d));
      c.rgb *= mix(.74 - dark * .3, 1., v);
      float g = dot(c.rgb, vec3(.3, .59, .11)); c.rgb = mix(c.rgb, vec3(g) * vec3(.9, .9, 1.05), dark * .45);
      c.rgb = mix(c.rgb, c.rgb * vec3(1.25, .82, .86), red * (1. - v * .6));
      gl_FragColor = c; }`,
});
composer.addPass(grade);

// ---------- effects ----------
const fx = {};
{
  fx.ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 64), new THREE.MeshBasicMaterial({
    color: 0xff2a3a, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fx.ring.rotation.x = -Math.PI / 2;
  scene.add(fx.ring);
  const mkPoints = (n, color, size, blending, seed) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0, blending, depthWrite: false }));
    p.frustumCulled = false;
    const rnd = mulberry(seed);
    p.userData.seeds = Array.from({ length: n * 4 }, rnd);
    scene.add(p);
    return p;
  };
  fx.embers = mkPoints(400, 0xff5a3a, 0.16, THREE.AdditiveBlending, 9);
  fx.embers.material.map = radialTexture(); fx.embers.material.size = 0.2;  // soft round sparkles
  fx.smoke = mkPoints(700, 0x07040a, 1.1, THREE.NormalBlending, 11);
  fx.sparks = mkPoints(500, 0xfff0e0, 0.22, THREE.AdditiveBlending, 13);
  fx.light = new THREE.PointLight(0xff2244, 0, 40, 1.4);
  scene.add(fx.light);
  fx.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 1, 24, 1, true), new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.6, 0.5, 0.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  fx.beam.visible = false;
  scene.add(fx.beam);
  // gold beams: every angel shares its light
  fx.beams = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 1, 12, 1, true), new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.3, 0.95, 0.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.visible = false; scene.add(m); return m;
  });
  // fireworks: coloured points, each burst fades through its vertex colours
  {
    const n = 900, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    fx.fire = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    fx.fire.frustumCulled = false; fx.fire.visible = false;
    const rnd = mulberry(17);
    fx.fire.userData.seeds = Array.from({ length: n * 4 }, rnd);
    scene.add(fx.fire);
  }
}


// ---------- props: the hero's sword, shield and cape; the army's helmets, spears and torches ----------
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const MAT = {
  steel: std(0xdfe5ee, { metalness: 0.9, roughness: 0.2 }), gold: std(0xe6b43c, { metalness: 0.85, roughness: 0.28 }),
  leather: std(0x5a3418, { roughness: 0.85 }), shield: std(0x1f4fb0, { roughness: 0.45, metalness: 0.2 }), cape: std(0xb0182a, { roughness: 0.75, side: THREE.DoubleSide }),
  dark: std(0x2c3038, { metalness: 0.7, roughness: 0.35 }), darker: std(0x1b1d22, { metalness: 0.5, roughness: 0.5 }),
  red: std(0x8e1420, { roughness: 0.6 }), wood: std(0x6b4423, { roughness: 0.9 }), spear: std(0xaab2bd, { metalness: 0.8, roughness: 0.3 }),
  flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.5, 0.35), toneMapped: false }),
};
function makeSword(mat = MAT.steel) {        // grip at the origin, the blade along +z
  const g = new THREE.Group();
  g.add(bx(0.18, 0.18, 0.8, MAT.leather, 0, 0, -0.1), bx(1.05, 0.2, 0.2, MAT.gold, 0, 0, 0.38), bx(0.36, 0.09, 3.0, mat, 0, 0, 1.98));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.255, 0.5, 4), mat); tip.rotation.x = Math.PI / 2; tip.rotation.y = Math.PI / 4; tip.scale.set(1, 1, 0.35); tip.position.z = 3.72; g.add(tip);
  g.add(bx(0.26, 0.26, 0.26, MAT.gold, 0, 0, -0.55));
  return g;
}
function makeShield() {                      // a round shield; its front faces -y (out along the arm)
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.2, 40), MAT.shield); d.castShadow = true; g.add(d);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.1, 8, 40), MAT.gold); rim.rotation.x = Math.PI / 2; g.add(rim);
  g.add(bx(0.24, 0.06, 1.9, MAT.gold, 0, -0.12, 0), bx(1.9, 0.06, 0.24, MAT.gold, 0, -0.12, 0));
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), MAT.gold); boss.position.y = -0.14; boss.scale.y = 0.6; g.add(boss);
  return g;
}
function makeCape() {                        // hangs from its top edge; bends at the bottom
  const geo = new THREE.PlaneGeometry(2.5, 3.6, 4, 8); geo.translate(0, -1.8, 0);
  const m = new THREE.Mesh(geo, MAT.cape); m.castShadow = true; m.userData.base = geo.attributes.position.array.slice();
  return m;
}
function makeHelmet(plume) {                 // sits on the head (head pivot at the neck)
  const g = new THREE.Group();
  g.add(bx(1.62, 0.62, 1.62, MAT.dark, 0, 1.12, 0), bx(1.74, 0.14, 1.74, MAT.darker, 0, 0.82, 0), bx(0.16, 0.5, 0.12, MAT.darker, 0, 0.62, 0.86));
  if (plume) { g.add(bx(0.26, 0.7, 1.5, MAT.red, 0, 1.75, -0.1)); }
  else g.add(bx(0.18, 0.28, 1.2, MAT.red, 0, 1.55, 0));
  return g;
}
function makeSpear() {                       // held in the fist, standing up
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.0, 8), MAT.wood); shaft.position.y = 0.9; shaft.castShadow = true; g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.75, 4), MAT.spear); tip.position.y = 4.25; g.add(tip);
  return g;
}
function makeTorch() {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 1.6, 8), MAT.wood); s.position.y = 0.4; g.add(s);
  const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), MAT.flame); f.position.y = 1.35; f.scale.y = 1.5; g.add(f);
  const l = new THREE.PointLight(0xff8a3a, 0, 20, 1.6); l.position.y = 1.6; g.add(l);
  g.userData = { flame: f, light: l };
  return g;
}


// ---------- flags, the flagpole, the parade ground, the conference hall (a set high above the town), fireworks ----------
const HY = 300;                    // the conference hall floats above the town (hidden in town shots)
const PZ = -62;                    // the flagpole
const flagTex = {};
{
  const mk = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
  flagTex.ng = mk(600, 300, (g, w, h) => { g.fillStyle = '#008751'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(w / 3, 0, w / 3, h); });
  flagTex.uk = mk(600, 300, (g, w, h) => {
    g.fillStyle = '#012169'; g.fillRect(0, 0, w, h);
    g.lineCap = 'butt';
    g.strokeStyle = '#ffffff'; g.lineWidth = 60; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
    g.strokeStyle = '#c8102e'; g.lineWidth = 20; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(w / 2 - 50, 0, 100, h); g.fillRect(0, h / 2 - 50, w, 100);
    g.fillStyle = '#c8102e'; g.fillRect(w / 2 - 30, 0, 60, h); g.fillRect(0, h / 2 - 30, w, 60);
  });
  flagTex.us = mk(760, 400, (g, w, h) => {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b22234'; g.fillRect(0, i * h / 13, w, h / 13 + 1); }
    const cw = w * 0.4, ch = h * 7 / 13; g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, cw, ch);
    g.fillStyle = '#ffffff';
    const star = (x, y, r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
    for (let r = 0; r < 9; r++) { const n = r % 2 ? 5 : 6; for (let k = 0; k < n; k++) star(cw / 12 * (2 * k + 1 + (r % 2)), ch / 10 * (r + 1), 8.5); }
  });
}
// a cloth flag that waves; its left edge (x = 0) is the pole side
function makeFlag(tex, w, h, seg = 24) {
  const geo = new THREE.PlaneGeometry(w, h, seg, Math.round(seg / 2)); geo.translate(w / 2, 0, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide }));
  m.castShadow = true; m.userData = { base: geo.attributes.position.array.slice(), w };
  return m;
}
function waveFlag(f, t, amp = 1) {
  const p = f.geometry.attributes.position, b = f.userData.base, w = f.userData.w;
  for (let i = 0; i < p.count; i++) {
    const x = b[i * 3], y = b[i * 3 + 1], k = x / w;
    p.array[i * 3 + 2] = amp * k * (0.32 * Math.sin(x * 1.3 / Math.max(1, w / 5) - t * 5.5 + y * 0.3) + 0.12 * Math.sin(x * 3.1 / Math.max(1, w / 5) - t * 8.1));
  }
  p.needsUpdate = true; f.geometry.computeVertexNormals();
}
// a hand-held flag on a short pole (the pole stays upright: see holdUpright)
function makeHandFlag(tex, size = 1) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2 * size, 8), std(0x7a5230, { roughness: 0.8 })); pole.position.y = 1.4 * size; pole.castShadow = true; g.add(pole);
  { const _m = new THREE.Mesh(new THREE.SphereGeometry(0.11 * size, 12, 8), MAT.gold); _m.position.y = 3.55 * size; _m.castShadow = true; g.add(_m); }
  const f = makeFlag(tex, 2.4 * size, 1.4 * size, 16); f.position.set(0.04, 2.7 * size, 0); g.add(f);
  g.userData.flag = f;
  return g;
}
{
  // ---- the flagpole (with floodlights) and a stand
  const pole = new THREE.Group(); pole.position.set(0, 0, PZ); fx.pole = pole;
  { const _m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 20, 16), std(0xf2f2f2, { metalness: 0.3, roughness: 0.4 })); _m.position.y = 10; _m.castShadow = true; pole.add(_m); }
  { const _m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), MAT.gold); _m.position.y = 20.3; _m.castShadow = true; pole.add(_m); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.8, 32), std(0xd8d2c4, { roughness: 0.8 })); base.position.y = 0.4; pole.add(base);
  { const _m = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 0.5, 32), std(0xc8c0b0, { roughness: 0.8 })); _m.position.y = 1.05; _m.castShadow = true; pole.add(_m); }
  fx.bigUK = makeFlag(flagTex.uk, 7, 3.5); fx.bigNG = makeFlag(flagTex.ng, 7, 3.5);
  for (const f of [fx.bigUK, fx.bigNG]) { f.position.set(0.25, 18, 0); pole.add(f); }
  pole.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(pole);
  fx.flood = [new THREE.PointLight(0xfff0dc, 0, 40, 1.2), new THREE.PointLight(0xfff0dc, 0, 40, 1.2), new THREE.PointLight(0xdfe8ff, 0, 50, 1.2)];
  fx.flood[0].position.set(-7, 6, PZ + 8); fx.flood[1].position.set(7, 6, PZ + 8); fx.flood[2].position.set(0, 10, -40);
  for (const l of fx.flood) scene.add(l);
  // the podium (the leader speaks from it in the day shots)
  const pod = new THREE.Group(); pod.position.set(0, 0, -55); fx.podium = pod;
  pod.add(bx(7, 1.2, 4, std(0x7a5230, { roughness: 0.85 }), 0, 0.6, 0));
  pod.add(bx(7.2, 0.5, 0.1, std(0x008751), 0, 0.85, 2.02), bx(2.4, 0.5, 0.11, std(0xffffff), 0, 0.85, 2.03));
  pod.add(bx(1.2, 2.2, 0.9, std(0x5a3a20), 0, 2.3, 1.2), bx(1.5, 0.15, 1.1, std(0x5a3a20), 0, 3.45, 1.15));
  pod.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  scene.add(pod);
  // the parade ground: a big square of pale concrete on the street, with a white border
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(26, 34), std(0xcfc8b8, { roughness: 0.9 })); pg.rotation.x = -Math.PI / 2; pg.position.set(0, 0.04, -48); pg.receiveShadow = true; scene.add(pg);
  for (const [w, d, x, z] of [[26, 0.4, 0, -31], [26, 0.4, 0, -65], [0.4, 34, -13, -48], [0.4, 34, 13, -48]]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(0xffffff)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.05, z); scene.add(l); }
  // green-and-white bunting over the parade ground
  for (const z of [-40, -52]) for (let k = 0; k < 18; k++) {
    const x = -12 + k * 1.41, y = 10.5 - 1.4 * Math.sin(Math.PI * k / 17);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 3), std(k % 2 ? 0xffffff : 0x008751, { roughness: 0.7 })); tri.rotation.z = Math.PI; tri.position.set(x, y - 0.4, z); scene.add(tri);
  }

  // ---- the conference hall (London talks, and the 1914 map)
  const hall = new THREE.Group(); hall.position.set(0, HY, 0); fx.hall = hall;
  const wall = std(0xe8dcc0, { roughness: 0.9 }), wood = std(0x6b4423, { roughness: 0.7 });
  hall.add(bx(30, 0.2, 24, std(0x7a2a2a, { roughness: 0.9 }), 0, -0.1, 0));
  hall.add(bx(30, 14, 0.3, wall, 0, 7, -10), bx(0.3, 14, 24, wall, -15, 7, 0), bx(0.3, 14, 24, wall, 15, 7, 0), bx(30, 0.3, 24, std(0xf4eee0), 0, 14, 0));
  hall.add(bx(30, 1.2, 0.36, wood, 0, 0.6, -9.9));
  for (const x of [-12, 12]) { hall.add(bx(2.2, 9, 0.2, std(0x2a3a6a, { roughness: 0.8 }), x, 7, -9.8)); hall.add(bx(2.5, 0.4, 0.4, MAT.gold, x, 11.6, -9.75)); }   // curtains
  // the map board on the back wall: North and South slide together (1914)
  hall.add(bx(10.6, 7.6, 0.25, wood, 0, 7.4, -9.75), bx(10, 7, 0.1, std(0xf3e6c4, { roughness: 0.95 }), 0, 7.4, -9.6));
  {
    const pts = [[2.7, 6.4], [2.7, 9.0], [3.6, 10.0], [3.6, 11.7], [4.1, 13.0], [5.5, 13.8], [6.9, 13.1], [9.0, 12.8], [12.0, 13.1], [13.6, 13.7], [14.2, 12.6],
      [14.6, 11.5], [13.6, 10.9], [13.0, 9.0], [12.0, 7.4], [11.0, 6.5], [9.8, 6.6], [8.6, 4.9], [7.0, 4.4], [5.9, 4.3], [4.6, 6.0], [3.4, 6.4]];
    const line = (x) => 8.4 - (x - 2.7) * 0.11;        // roughly the Niger-Benue line: North above, South below
    const P = (lon, lat) => [(lon - 2.4) / 12.6 * 920 + 52, (14.0 - lat) / 10 * 920 + 40];
    const half = (north) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
      g.save(); g.beginPath(); pts.forEach(([a, b], i) => { const [x, y] = P(a, b); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.clip();
      g.beginPath(); for (let lon = 2; lon <= 15.2; lon += 0.2) { const [x, y] = P(lon, line(lon)); lon === 2 ? g.moveTo(x, y) : g.lineTo(x, y); }
      if (north) { g.lineTo(1024, 0); g.lineTo(0, 0); } else { g.lineTo(1024, 1024); g.lineTo(0, 1024); }
      g.closePath(); g.fillStyle = north ? '#d9a441' : '#3f9a52'; g.fill();
      g.restore();
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 7; g.beginPath(); pts.forEach(([a, b], i) => { const [x, y] = P(a, b); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
      g.save(); g.beginPath(); for (let lon = 2; lon <= 15.2; lon += 0.2) { const [x, y] = P(lon, line(lon) + (north ? -0.02 : 0.02)); lon === 2 ? g.moveTo(x, y) : g.lineTo(x, y); }
      if (north) { g.lineTo(1024, 0); g.lineTo(0, 0); } else { g.lineTo(1024, 1024); g.lineTo(0, 1024); } g.closePath(); g.clip();
      g.beginPath(); pts.forEach(([a, b], i) => { const [x, y] = P(a, b); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke(); g.restore();
      g.font = '800 92px Cap, Montserrat, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.strokeStyle = '#3a2a1a'; g.lineWidth = 10;
      const [tx, ty] = north ? P(8.6, 11.2) : P(6.6, 6.6); g.strokeText(north ? 'NORTH' : 'SOUTH', tx, ty); g.fillText(north ? 'NORTH' : 'SOUTH', tx, ty);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
    fx.mapN = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), new THREE.MeshBasicMaterial({ map: half(true), alphaTest: 0.5 }));
    fx.mapS = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), new THREE.MeshBasicMaterial({ map: half(false), alphaTest: 0.5 }));
    fx.mapN.position.set(-1.6, 7.6, -9.5); fx.mapS.position.set(1.6, 7.2, -9.49);
    hall.add(fx.mapN, fx.mapS);
    const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 160; const lg = lc.getContext('2d');
    lg.font = '800 120px Cap, Montserrat, sans-serif'; lg.textAlign = 'center'; lg.fillStyle = '#3a2a1a'; lg.fillText('NIGERIA · 1914', 512, 125);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    fx.mapLabel = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.0), new THREE.MeshBasicMaterial({ map: lt, alphaTest: 0.5 })); fx.mapLabel.position.set(0, 4.45, -9.48); hall.add(fx.mapLabel);
  }
  // the Union Jack hangs beside the map
  fx.hallUK = makeFlag(flagTex.uk, 3.6, 1.8, 12); fx.hallUK.position.set(-8.6, 9.6, -9.6); hall.add(fx.hallUK);
  { const _m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 8), MAT.gold); _m.position.set(-8.7, 7.0, -9.6); _m.castShadow = true; hall.add(_m); }
  // the long table, chairs and papers (table along x; the British sit at z -1.9 facing +z, the Nigerians at z +1.9 facing -z)
  hall.add(bx(11, 0.25, 2.8, wood, 0, 3.3, 0), bx(11.2, 0.1, 3.0, std(0x2f5a3a, { roughness: 0.95 }), 0, 3.47, 0));
  for (const x of [-5, 5]) for (const z of [-1.1, 1.1]) hall.add(bx(0.3, 3.2, 0.3, wood, x, 1.6, z));
  for (const x of [-3.4, 0, 3.4]) for (const s of [-1, 1]) {
    hall.add(bx(2.4, 0.4, 2.2, std(0x8a2a2a), x, 2.6, s * 2.9), bx(2.4, 3.2, 0.3, std(0x8a2a2a), x, 4.0, s * 4.0), bx(0.3, 2.4, 0.3, std(0x3a2a1a), x, 1.2, s * 2.9));
    const pap = bx(1.0, 0.04, 1.3, std(0xfbf8ee), x + 0.3, 3.54, s * 0.7); pap.rotation.y = 0.15 * s; hall.add(pap);
  }
  fx.treaty = bx(1.2, 0.05, 1.5, std(0xfff6d8), 0.4, 3.56, -0.55); hall.add(fx.treaty);        // the paper that is signed and passed across
  fx.pen = bx(0.08, 0.08, 0.8, MAT.gold, 0, 3.62, -0.9); hall.add(fx.pen);
  { const _m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.25, 16), MAT.gold); _m.position.set(-1.5, 3.62, 0); _m.castShadow = true; hall.add(_m); }
  fx.hallLights = [new THREE.PointLight(0xfff0d8, 0, 34, 1.2), new THREE.PointLight(0xfff0d8, 0, 34, 1.2)];
  fx.hallLights[0].position.set(-4, 11, 4); fx.hallLights[1].position.set(5, 11, 2); for (const l of fx.hallLights) hall.add(l);
  for (const x of [-6, 0, 6]) { hall.add(bx(1.6, 0.3, 1.6, MAT.gold, x, 13.7, 0)); { const _m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.8, 1.4) })); _m.position.set(x, 13.1, 0); _m.castShadow = true; hall.add(_m); } }
  hall.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } });
  scene.add(hall);

  // ---- fireworks: small bright opaque balls (no see-through sprites: they drew squares before)
  const N = 6 * 70;
  fx.fw = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  fx.fw.frustumCulled = false; fx.fw.castShadow = false;
  const cols = [[0.0, 2.4, 1.1], [2.6, 2.6, 2.6], [0.0, 2.4, 1.1], [2.8, 2.1, 0.6], [2.6, 2.6, 2.6], [0.0, 2.4, 1.1]];
  const rnd = mulberry(23);
  fx.fwSeeds = Array.from({ length: N }, (_, i) => { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u); return [r * Math.cos(a), u, r * Math.sin(a), 0.75 + 0.35 * rnd()]; });
  const c3 = new THREE.Color();
  for (let i = 0; i < N; i++) { const c = cols[Math.floor(i / 70)]; fx.fw.setColorAt(i, c3.setRGB(c[0], c[1], c[2])); }
  fx.fw.visible = false; scene.add(fx.fw);
}

// ---------- load ----------
const loader = new GLTFLoader();
const load = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
const actors = {};

async function init() {
  document.fonts.add(await new FontFace('Cap', `url(${fontUrl})`, { weight: '100 900' }).load());
  const entries = Object.entries(npcUrls).map(([p, u]) => [p.match(/(npc_\w+)\.glb/)[1], u]);
  const [world, hero, angel, ...npcs] = await Promise.all([load(sceneUrl), load(heroUrl), load(angelUrl), ...entries.map(([, u]) => load(u))]);
  world.scene.traverse((o) => { if (o.isMesh && /(^|M_)(Car|Headlight|Taillight|Tire)/.test((o.material?.name || '') + ' ' + o.name + ' ' + (o.parent?.name || ''))) o.visible = false; });   // no parked cars on the party street
  const pristine = {};
  entries.forEach(([name], i) => { pristine[name] = skClone(npcs[i].scene); });

  world.scene.traverse((o) => {
    if (o.isMesh) {
      const n = (o.material.name || '') + o.name;
      o.receiveShadow = true;
      o.castShadow = !/Ground|Street|Court|Yard|Hill|Sidewalk|Dash|Bulb|Glass|Window|Net/.test(n);
      if (o.material.map) o.material.map.anisotropy = 16;
      if (/WindowLit|LampBulb|PorchLamp|Headlight|Taillight/.test(o.material.name) && !emissives.some((e) => e.m === o.material))
        emissives.push({ m: o.material, base: o.material.emissiveIntensity });
    }
    if (/^Lamp_\d+/.test(o.name)) { const l = new THREE.PointLight(0xffc88a, 60, 26, 1.6); lampLights.push(l); o.add(l); }
  });
  scene.add(world.scene);


  const models = { hero: hero.scene };
  entries.forEach(([name], i) => { models[name] = npcs[i].scene; });
  const makeAngel = (forHero) => {
    const ag = angel.scene.clone(true);
    ag.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      if (forHero) o.material = o.material.clone();
      o.material.emissiveIntensity *= /Halo/.test(o.material.name) ? 0.35 : /Demon/.test(o.material.name) ? 0.6 : 0.12;
    });
    return ag;
  };
  for (const [id, model] of Object.entries(models)) {
    if (!CAST[id]) continue;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 16; } });
    const ball = model.getObjectByName('Ball');
    if (ball) ball.visible = false;
    scene.add(model);
    const a = { id, model, b: {} };
    for (const n of ['Root', 'Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg']) a.b[n] = model.getObjectByName(n);
    a.rest = a.b.Root.position.clone();
    a.angel = makeAngel(true);
    a.angel.visible = false;
    for (const n of ['AngelBody', 'DemonL', 'DemonR']) { const o = a.angel.getObjectByName(n); if (o) o.visible = false; }
    a.angel.name = 'OwnedAngel';
    a.wings = ['WingL', 'WingR', 'DemonL', 'DemonR', 'Halo'].reduce((m, n) => ((m[n] = a.angel.getObjectByName(n)), m), {});
    a.glow = new THREE.PointLight(0xdfe8ff, 1.2, 7, 1.6);
    a.glow.position.set(0, -1.6, 0.8);
    a.angel.add(a.glow);
    model.add(a.angel);
    actors[id] = a;
  }
  fx.heroBeanie = [];
  actors.hero?.model.traverse((o) => { if (o.isMesh) for (const mt of [].concat(o.material)) if (/Beanie/.test(mt.name) && !fx.heroBeanie.includes(mt)) fx.heroBeanie.push(mt); });
  await loadFaces(actors);
  // ---- uniforms, hats and flags
  const camo = (base, cols, seed) => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 512, 512); const r = mulberry(seed);
    for (let i = 0; i < 140; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 16 + r() * 34, 8 + r() * 18, r() * 3.14, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 16; return t; };
  const NG_CAMO = camo('#4f6b34', ['#2f4220', '#6f8a46', '#3b3a22'], 3);
  const US_CAMO = camo('#6b6a3e', ['#4a4a2a', '#8a7a50', '#3a3424'], 7);
  const print = (cols, seed) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');   // a bright wax print for the crowd
    g.fillStyle = cols[0]; g.fillRect(0, 0, 256, 256); const r = mulberry(seed);
    for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.fillStyle = cols[1]; g.beginPath(); g.arc(x + 32, y + 32, 22, 0, 7); g.fill(); g.fillStyle = cols[2]; g.beginPath(); g.arc(x + 32, y + 32, 10, 0, 7); g.fill();
      g.strokeStyle = cols[2]; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 16, y + 12); g.lineTo(x + 32, y + 4); g.lineTo(x + 48, y + 12); g.lineTo(x + 64, y + 4); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const PRINTS = [print(['#e8a020', '#1f5aa8', '#ffffff'], 1), print(['#b0283a', '#f2c230', '#2a1a10'], 2), print(['#2a8a5a', '#f6e8c8', '#d8502a'], 3), print(['#5a2a8a', '#f2a030', '#ffffff'], 4)];
  const texMat = (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const wear = (model, shirt, pants) => model.traverse((o) => {
    if (!o.isMesh || o.parent?.name === 'OwnedAngel' || o.parent?.parent?.name === 'OwnedAngel') return;
    const n = o.material.name;
    if ((n === 'Shirt' || n === 'Sleeve') && shirt) o.material = shirt;
    else if (/Pants/.test(n) && pants) o.material = pants;
    else if (/Beanie|Drawstring|Aglet|^Cap$/.test(n)) o.visible = false;
  });
  const hairOf = (model, c) => model.traverse((o) => { if (o.isMesh && o.material.name === 'Hair') o.material = std(c, { roughness: 0.8 }); });
  const hideHair = (model) => model.traverse((o) => { if (o.isMesh && o.material.name === 'Hair') o.visible = false; });
  const headOf = (model) => model.getObjectByName('Head');
  const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
  const shortHair = (model) => headOf(model).add(bx(1.78, 0.22, 1.78, std(0x161210, { roughness: 0.9 }), 0, 1.58, -0.01));
  const beret = (model, col = 0x1e3a1a) => { const h = headOf(model);
    const b = sph(0.98, std(col, { roughness: 0.9 }), 0.22, 1.7, -0.08, 1.0, 0.24, 0.96); b.rotation.z = -0.22; h.add(b);
    h.add(bx(1.82, 0.16, 1.82, std(0x141414, { roughness: 0.7 }), 0, 1.6, 0));
    const badge = sph(0.16, MAT.gold, -0.42, 1.75, 0.86, 1, 1, 0.4); h.add(badge); };
  const helmet = (model) => { const h = headOf(model), m = std(0x4f5532, { roughness: 0.8 });
    h.add(sph(1.12, m, 0, 1.45, 0, 1.0, 0.72, 1.0)); h.add(bx(2.3, 0.1, 2.3, m, 0, 1.18, 0));
    h.add(bx(0.06, 0.8, 0.06, std(0x2a2a1a), 0.86, 0.75, 0.3), bx(0.06, 0.8, 0.06, std(0x2a2a1a), -0.86, 0.75, 0.3)); };
  const peakCap = (model) => { const h = headOf(model);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.9, 0.42, 24), std(0x8a7a50, { roughness: 0.8 })); top.position.set(0, 1.42, 0); top.castShadow = true; h.add(top);
    h.add(bx(1.84, 0.12, 0.1, std(0xb0182a), 0, 1.24, 0.88));
    const visor = bx(1.3, 0.05, 0.5, std(0x141414, { roughness: 0.3 }), 0, 1.17, 1.0); visor.rotation.x = 0.22; h.add(visor);
    h.add(sph(0.12, MAT.gold, 0, 1.45, 0.92, 1, 1, 0.4)); };
  const fila = (model) => { const h = headOf(model);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.92, 0.7, 24), std(0x008751, { roughness: 0.8 })); c.position.set(0, 1.85, 0); c.rotation.z = 0.12; c.castShadow = true; h.add(c);
    h.add(bx(1.95, 0.14, 0.12, std(0xffffff), 0, 1.6, 0.88)); };
  const patch = (model, tex, side = 1) => { const arm = model.getObjectByName(side > 0 ? 'LeftArm' : 'RightArm');
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.72), [std(0xffffff), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), std(0xffffff), std(0xffffff), std(0xffffff), std(0xffffff)]);
    p.material[0] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 });
    p.position.set(side * 0.53, -0.55, 0); arm.add(p); };
  const belt = (model) => model.getObjectByName('Torso').add(bx(2.06, 0.26, 1.08, std(0x2a2418, { roughness: 0.6 }), 0, -0.9, 0), bx(0.34, 0.3, 0.06, MAT.gold, 0, -0.9, 0.55));
  const ngSoldier = (model) => { wear(model, texMat(NG_CAMO), texMat(NG_CAMO)); hideHair(model); shortHair(model); beret(model); patch(model, flagTex.ng, 1); patch(model, flagTex.ng, -1); belt(model); };
  const MAT_KHAKI = std(0xa8915e, { roughness: 0.8 });
  const hold = (model, flag, arm = 'RightArm') => { model.getObjectByName(arm).add(flag); flag.position.set(0, -1.85, 0.15); return flag; };
  fx.held = [];
  for (const a of Object.values(actors)) if (a.angel) a.angel.visible = false;
  if (actors.hero) { ngSoldier(actors.hero.model); fx.heroFlag = hold(actors.hero.model, makeHandFlag(flagTex.ng, 0.8)); fx.held.push({ a: actors.hero, f: fx.heroFlag }); }
  for (const id of ['npc_yellow', 'npc_pink', 'npc_orange', 'npc_stranger']) if (actors[id]) { ngSoldier(actors[id].model); }
  if (actors.npc_white) {                                            // the American soldier
    const m = actors.npc_white.model; wear(m, texMat(US_CAMO), texMat(US_CAMO)); hideHair(m); helmet(m); patch(m, flagTex.us, -1); patch(m, flagTex.us, 1); belt(m);
    fx.usFlag = hold(m, makeHandFlag(flagTex.us, 0.8), 'LeftArm'); fx.held.push({ a: actors.npc_white, f: fx.usFlag, arm: 'LeftArm' });
  }
  if (actors.npc_red) { const m = actors.npc_red.model; wear(m, MAT_KHAKI, MAT_KHAKI); hairOf(m, 0x6a4a2a); peakCap(m); patch(m, flagTex.uk, 1); patch(m, flagTex.uk, -1); belt(m); }
  if (actors.npc_green) { const m = actors.npc_green.model; wear(m, std(0xf6f2e8, { roughness: 0.8 }), std(0xf6f2e8, { roughness: 0.8 })); hideHair(m); fila(m);
    m.getObjectByName('Torso').add(bx(0.3, 1.8, 0.06, MAT.gold, 0, 0.1, 0.56), bx(1.1, 0.12, 0.06, MAT.gold, 0, 0.85, 0.56)); }
  // ---- the crowd (day) and the soldiers (night): copies of the neighbours
  const clone = (base, id) => {
    const model = skClone(pristine[base]);
    model.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const r = { id, base, model, b: {} };
    for (const n of ['Root', 'Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg']) r.b[n] = model.getObjectByName(n);
    r.rest = r.b.Root.position.clone();
    const ball = model.getObjectByName('Ball'); if (ball) ball.visible = false;
    scene.add(model);
    return r;
  };
  const bases = ['npc_yellow', 'npc_red', 'npc_pink', 'npc_orange', 'npc_white', 'npc_green', 'npc_stranger'];
  fx.crowd = Array.from({ length: 9 }, (_, i) => { const r = clone(bases[i % bases.length], 'crowd' + i);
    wear(r.model, texMat(PRINTS[i % 4]), std([0x2a2a3a, 0xf2ece0, 0x3a2a1a][i % 3], { roughness: 0.8 })); hairOf(r.model, 0x161210);
    if (i % 3 === 1) { const h = headOf(r.model); const g = sph(1.05, texMat(PRINTS[(i + 1) % 4]), 0, 1.8, -0.1, 1.0, 0.55, 1.0); h.add(g); }   // a head wrap
    return r; });
  fx.troops = Array.from({ length: 10 }, (_, i) => { const r = clone(bases[i % bases.length], 'troop' + i); ngSoldier(r.model); return r; });
  fx.bearers = [fx.troops[8], fx.troops[9]].map((r) => { const f = hold(r.model, makeHandFlag(flagTex.ng, 1.25)); fx.held.push({ a: r, f }); return r; });
  fx.wave = waveFlag;
  fx.faces = (base) => actors[base]?.faces;
  window.ready = true;
}

// ---------- per-frame ----------
const v3 = new THREE.Vector3();
window.renderAt = (t) => {
  const shot = SHOTS.find((s) => t >= s.start && t < s.end) || SHOTS[SHOTS.length - 1];
  const u = (t - shot.start) / (shot.end - shot.start);
  applyTod(shot.tod, v3.set(...shot.shadow.center), shot.shadow.size);
  direct(t, { actors, fx, grade, bloom, hemi, tod: TOD[shot.tod], todName: shot.tod, shot });
  for (const l of classLights) l.intensity = 0;
  windowKey.intensity = 0;
  if (shot.room) { bloom.strength = 0.1; hemi.intensity = 0.9; renderer.toneMappingExposure = 1.0; }
  else { hemi.intensity = TOD[shot.tod].hemiI; renderer.toneMappingExposure = TOD[shot.tod].exposure; }
  sky.intensity = shot.room ? 0 : TOD[shot.tod].sunI;
  for (const [id, a] of Object.entries(actors)) if (id !== 'shadow') setFace(a, mood(id, t), mouthOpen(talk, id, t));
  shot.camera(camera, u, t - shot.start, actors);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  skyMesh.position.copy(camera.position);

  const c = captions.find((k) => t >= k.start && t < k.end);
  cap.textContent = c ? c.text : '';
  cap.className = c?.red ? 'red' : c && c.who && c.who !== 'narrator' ? 'say' : '';
  cap.style.fontSize = !c ? '132px' : c.text.length > 16 ? '86px' : c.text.length > 12 ? '104px' : '132px';
  if (c) {
    const a = Math.min(1, (t - c.start) / 0.12);
    const s = a < 1 ? 0.55 + 0.6 * a - 0.15 * a * a : 1;
    cap.style.transform = `scale(${s.toFixed(3)}) rotate(${((1 - a) * -4).toFixed(2)}deg)`;
  }
  const fl = (window.FLASHES || []).reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / (t < f ? 0.08 : 0.35)), 0);
  flash.style.opacity = String((Math.max(0, fl) * 0.3).toFixed(3));   // a soft flash at each hit
  composer.render();
};
window.DURATION = DURATION;

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  frame.style.transform = new URLSearchParams(location.search).has('capture') ? '' : `scale(${s})`;
}
addEventListener('resize', fit);
fit();
init().then(() => {
  window.renderAt(0);
  if (new URLSearchParams(location.search).has('play')) {
    const t0 = performance.now();
    const loop = () => { window.renderAt(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); };
    loop();
  }
}).catch((e) => { cap.textContent = 'load error'; console.error(e); });

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function radialTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
