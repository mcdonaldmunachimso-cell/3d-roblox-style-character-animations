// "Side by Side, Part 2: The Iron Fortress" (a made-up war story): renderer, world, time of day, cast, effects.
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
  battle: {
    top: 0x3a6ab8, mid: 0xe2b27c, hor: 0xffd8a8, fog: 0xe6c8a0, fogDensity: 0.0024,
    dir: [0.78, 0.42, 0.46], sun: 0xfff0d8, sunI: 2.6, disc: 0xfff2d0, discSize: 50, glow: 0xffd8a0, moon: false,
    hemiSky: 0xd8e0f0, hemiGround: 0x8a7050, hemiI: 1.25, exposure: 0.95, stars: 0, lamps: 0, windows: 0,
  },
  warstorm: {
    top: 0x24161e, mid: 0x6e3428, hor: 0xc8643a, fog: 0x7a4232, fogDensity: 0.0032,
    dir: [0.78, 0.36, 0.5], sun: 0xffa878, sunI: 2.1, disc: 0xff9a60, discSize: 46, glow: 0xff7a40, moon: false,
    hemiSky: 0xc09090, hemiGround: 0x3a2a22, hemiI: 1.35, exposure: 1.02, stars: 0, lamps: 0, windows: 0,
  },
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
const HY = 300;                    // the American camp floats above the battlefield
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
  // ---- the savanna battlefield (the town is hidden in this film)
  const sandTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#c9a46a'; g.fillRect(0, 0, 512, 512); const r = mulberry(31);
    for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = v < 0.33 ? '#b8935a' : v < 0.66 ? '#d6b27a' : '#a98552'; g.fillRect(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 5); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,96,50,.18)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 16; return t; })();
  const field = new THREE.Group(); fx.field = field;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; field.add(ground);
  const r = mulberry(41);
  // far hills
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + r() * 0.3, d = 260 + r() * 160;
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), std(r() < 0.5 ? 0xa88a5a : 0x8f7a4e, { roughness: 1 }));
    h.scale.set(70 + r() * 60, 18 + r() * 26, 60 + r() * 40); h.position.set(Math.cos(a) * d, -4, Math.sin(a) * d - 40); field.add(h); }
  // the ridge the enemy comes over
  { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), std(0xb89462, { roughness: 1 })); h.scale.set(90, 7, 26); h.position.set(0, -2.6, -112); h.receiveShadow = true; h.visible = false; field.add(h); }
  // rocks, dry grass, acacia trees
  const rockG = new THREE.IcosahedronGeometry(1, 0), rockM = std(0x8a7a66, { roughness: 0.95, flatShading: true });
  for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(rockG, rockM); const s = 0.4 + r() * 1.6; m.scale.set(s * (1 + r()), s, s * (1 + r() * 0.6));
    m.position.set((r() - 0.5) * 160, s * 0.3, -150 + r() * 190); m.rotation.set(r(), r() * 6, r()); m.castShadow = m.receiveShadow = true;
    if (Math.abs(m.position.x) < 34 && m.position.z > -150 && m.position.z < 12) continue; field.add(m); }
  { const n = 900, grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.9, 4), std(0x9a8a3a, { roughness: 1 }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < n; i++) { p.set((r() - 0.5) * 220, 0.35, -170 + r() * 220); q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5)); const k = 0.6 + r() * 1.2; s.set(k, k, k); grass.setMatrixAt(i, m4.compose(p, q, s)); }
    grass.receiveShadow = true; field.add(grass); }
  const trunkM = std(0x5a4030, { roughness: 0.9 }), leafM = std(0x5f7a32, { roughness: 0.95, flatShading: true });
  for (const [x, z, s] of [[-40, -30, 1.2], [46, -50, 1.4], [-60, -90, 1.6], [70, -120, 1.8], [-34, 30, 1.0], [52, 26, 1.2], [-90, -40, 1.5], [96, -70, 1.6], [-20, -140, 1.7], [30, -150, 1.5]]) {
    const tr = new THREE.Group(); tr.position.set(x, 0, z); tr.scale.setScalar(s);
    const t1 = bx(0.6, 5, 0.6, trunkM, 0, 2.5, 0); tr.add(t1);
    for (const [dx, dz] of [[-1.4, 0.4], [1.6, -0.3]]) { const b = bx(0.35, 2.6, 0.35, trunkM, dx * 0.5, 5.6, dz * 0.5); b.rotation.z = -dx * 0.35; tr.add(b); }
    for (const [dx, dz, w] of [[0, 0, 6], [-2.0, 0.6, 4], [2.2, -0.4, 4.2]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2.2, 0.9, 10), leafM); c.position.set(dx, 7.0 + Math.abs(dx) * 0.15, dz); c.castShadow = true; tr.add(c); }
    tr.traverse((o) => { if (o.isMesh) o.castShadow = true; }); field.add(tr);
  }
  // the sandbag wall (Nigeria's line at z = -2.5) and a command tent with the flag
  { const bag = new THREE.CapsuleGeometry(0.34, 0.85, 4, 8); bag.rotateZ(Math.PI / 2); bag.scale(1, 0.75, 1);
    const n = 3 * 38, sb = new THREE.InstancedMesh(bag, std(0xb39a6a, { roughness: 0.95 }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    let i = 0; for (let row = 0; row < 3; row++) for (let k = 0; k < 38; k++) { p.set(-17.5 + k * 1.3 + (row % 2) * 0.65, 0.3 + row * 0.55, -2.6 + (r() - 0.5) * 0.1); q.setFromEuler(new THREE.Euler(0, (r() - 0.5) * 0.2, 0)); sb.setMatrixAt(i++, m4.compose(p, q, s)); }
    sb.castShadow = sb.receiveShadow = true; field.add(sb); }
  const tent = new THREE.Group(); tent.position.set(-24, 0, 10);
  { const g = new THREE.CylinderGeometry(0.01, 5, 4.5, 4, 1); const m = new THREE.Mesh(g, std(0x5a6a3a, { roughness: 0.95 })); m.position.y = 2.25; m.rotation.y = Math.PI / 4; m.scale.set(1.4, 1, 1); m.castShadow = true; tent.add(m); }
  field.add(tent);
  fx.campNG = makeFlag(flagTex.ng, 4.4, 2.2, 16); fx.campNG.position.set(-17.8, 9.5, 10); field.add(fx.campNG);
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 11, 10), std(0xeeeeee)); p.position.set(-18, 5.5, 10); p.castShadow = true; field.add(p); }
  // the flag planted on the sandbags after the first victory
  fx.plant = new THREE.Group(); fx.plant.position.set(5.1, 0, -2.6); field.add(fx.plant);
  { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 10), std(0x7a5230)); p.position.y = 3.5; p.castShadow = true; fx.plant.add(p);
    fx.plantFlag = makeFlag(flagTex.ng, 3.2, 1.6, 16); fx.plantFlag.position.set(0.05, 6.1, 0); fx.plant.add(fx.plantFlag); }
  scene.add(field);

  // ---- the American camp (a small set high above, for the radio call)
  const camp = new THREE.Group(); camp.position.set(0, HY, 0); fx.camp = camp;
  { const g = new THREE.Mesh(new THREE.CircleGeometry(120, 48), new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; camp.add(g);
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6, 5, 4, 1), std(0x6b6a3e, { roughness: 0.95 })); t2.position.set(-6, 2.5, -8); t2.rotation.y = Math.PI / 4; t2.castShadow = true; camp.add(t2);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 12, 10), std(0xeeeeee)); p.position.set(5, 6, -7); p.castShadow = true; camp.add(p);
    fx.campUS = makeFlag(flagTex.us, 5, 2.6, 18); fx.campUS.position.set(5.2, 10.4, -7); camp.add(fx.campUS);
    for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.85, 4, 8), std(0xb39a6a, { roughness: 0.95 })); b.rotation.z = Math.PI / 2; b.scale.y = 0.75; b.position.set(-4 + k * 1.3, 0.3 + (k % 2) * 0.01, 4.5); b.castShadow = true; camp.add(b); }
    // a radio table
    camp.add(bx(3, 0.2, 1.6, std(0x5a4a30), 2.6, 2.6, 0.4), bx(0.2, 2.5, 0.2, std(0x3a2a1a), 1.4, 1.3, 0.4), bx(0.2, 2.5, 0.2, std(0x3a2a1a), 3.8, 1.3, 0.4));
    camp.add(bx(1.2, 0.8, 0.8, std(0x3a3f2a), 2.6, 3.1, 0.3), bx(0.05, 1.4, 0.05, std(0x111111), 3.0, 3.9, 0.3)); }
  camp.visible = false; scene.add(camp);

  // ---- jets (two, with the US star)
  const star = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#5a6470'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#1f3a8a'; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.fillStyle = '#ffffff';
    g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 40 : 100; g.lineTo(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr); } g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const jetM = std(0x6a7480, { metalness: 0.6, roughness: 0.35 });
  fx.jets = [0, 1].map(() => { const j = new THREE.Group();
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 10, 16), jetM); f.rotation.x = Math.PI / 2; j.add(f);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3, 16), jetM); nose.rotation.x = Math.PI / 2; nose.position.z = 6.5; j.add(nose);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(11, 0.2, 3.2), [jetM, jetM, new THREE.MeshStandardMaterial({ map: star, metalness: 0.5, roughness: 0.4 }), jetM, jetM, jetM]); wing.position.z = -0.5; j.add(wing);
    j.add(bx(4.4, 0.16, 1.6, jetM, 0, 0, -4.4), bx(0.16, 2.4, 1.8, jetM, 0, 1.3, -4.4));
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 10), std(0x223344, { metalness: 0.9, roughness: 0.1 })); canopy.scale.set(1, 0.8, 2); canopy.position.set(0, 0.75, 2.8); j.add(canopy);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.3, 1.2, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.5), toneMapped: false })); glow.rotation.x = Math.PI / 2; glow.position.z = -5.4; j.add(glow);
    j.traverse((o) => { if (o.isMesh) o.castShadow = true; }); j.visible = false; scene.add(j); return j; });

  // ---- guns: tracers (yellow for Nigeria and America, red for the Iron Army), explosions, smoke
  const mkPool = (n, geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, z); scene.add(m); return m; };
  fx.tracersY = mkPool(120, new THREE.BoxGeometry(0.07, 0.07, 1.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 0.9), toneMapped: false }));
  fx.tracersR = mkPool(80, new THREE.BoxGeometry(0.09, 0.09, 1.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.4, 0.3), toneMapped: false }));
  fx.fire = mkPool(30 * 14, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.4, 0.35), toneMapped: false }));
  fx.fireCore = mkPool(30 * 6, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.8, 1.4), toneMapped: false }));
  fx.smoke = mkPool(30 * 10 + 80, new THREE.IcosahedronGeometry(1, 1), std(0x9a8c7c, { roughness: 1, flatShading: true }));
  fx.boomLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff9a40, 0, 60, 1.5); scene.add(l); return l; });
  fx.rocket = new THREE.Group();
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.8, 12), std(0x4a5a3a)); b.rotation.x = Math.PI / 2; fx.rocket.add(b);
    const n = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 12), std(0xb0182a)); n.rotation.x = Math.PI / 2; n.position.z = 1.2; fx.rocket.add(n);
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.0, 0.6), toneMapped: false })); g.position.z = -1.1; fx.rocket.add(g); }
  fx.rocket.visible = false; scene.add(fx.rocket);
  const rs = mulberry(57);
  fx.rand = Array.from({ length: 4000 }, rs);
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
  world.scene.visible = false; scene.add(world.scene);   // this film happens on a savanna, not in the town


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
  // a rifle held in the right fist; it runs along the arm (local -y), its top is local +z. muzzle flash at the tip.
  const makeRifle = (enemy) => { const g = new THREE.Group();
    const m = std(enemy ? 0x18181c : 0x2a2a24, { metalness: 0.55, roughness: 0.4 }), w = std(enemy ? 0x2a2a30 : 0x6b4423, { roughness: 0.8 });
    g.add(bx(0.24, 1.9, 0.4, m, 0, -2.3, 0.28), bx(0.11, 1.1, 0.11, m, 0, -3.75, 0.34), bx(0.2, 0.32, 0.6, m, 0, -2.2, -0.14), bx(0.22, 0.75, 0.34, w, 0, -1.25, 0.16));
    if (enemy) g.add(bx(0.26, 1.2, 0.06, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2), toneMapped: false }), 0, -2.4, 0.5));
    else g.add(bx(0.08, 0.5, 0.18, m, 0, -2.0, 0.56));
    const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: enemy ? new THREE.Color(3.4, 0.5, 0.3) : new THREE.Color(3.4, 2.6, 0.9), toneMapped: false }));
    f.scale.set(1, 1.9, 1); f.position.set(0, -4.6, 0.34); f.visible = false; g.add(f);
    const tip = new THREE.Object3D(); tip.position.set(0, -4.4, 0.34); g.add(tip);
    g.userData = { flash: f, tip }; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; };
  const arm = (a, rifle) => { a.model.getObjectByName('RightArm').add(rifle); a.rifle = rifle; return rifle; };
  const IRON = std(0x3c4048, { metalness: 0.75, roughness: 0.32 }), IRON_D = std(0x24262c, { metalness: 0.7, roughness: 0.4 });
  const RED_GLOW = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.3, 0.2), toneMapped: false });
  const ironSuit = (model, general) => { wear(model, IRON, IRON); hideHair(model); const h = headOf(model);
    h.add(bx(1.84, 1.5, 0.12, IRON_D, 0, 0.82, 0.86), bx(1.4, 0.16, 0.06, RED_GLOW, 0, 0.98, 0.94), bx(1.86, 0.46, 1.86, IRON, 0, 1.52, 0));
    if (general) h.add(bx(0.24, 0.8, 1.6, std(0xb0182a, { roughness: 0.6 }), 0, 2.1, -0.1));
    const t = model.getObjectByName('Torso');
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 6, 8), RED_GLOW); gear.position.set(0, 0.5, 0.56); t.add(gear);
    for (const s of ['LeftArm', 'RightArm']) model.getObjectByName(s).add(bx(1.2, 0.36, 1.24, IRON_D, 0, -0.05, 0)); };
  const usSoldier = (model) => { wear(model, texMat(US_CAMO), texMat(US_CAMO)); hideHair(model); helmet(model); patch(model, flagTex.us, -1); patch(model, flagTex.us, 1); belt(model); };
  for (const a of Object.values(actors)) if (a.angel) a.angel.visible = false;
  if (actors.hero) { ngSoldier(actors.hero.model); arm(actors.hero, makeRifle(false));
    fx.heroFlag = makeHandFlag(flagTex.ng, 0.8); actors.hero.model.getObjectByName('LeftArm').add(fx.heroFlag); fx.heroFlag.position.set(0, -1.85, 0.15); fx.held.push({ a: actors.hero, f: fx.heroFlag, arm: 'LeftArm' });
    fx.radio = new THREE.Group(); fx.radio.add(bx(0.4, 0.8, 0.3, std(0x2a2a24), 0, 0, 0), bx(0.04, 0.9, 0.04, std(0x111111), 0.1, 0.8, 0)); fx.radio.position.set(0, -1.9, 0.3);
    actors.hero.model.getObjectByName('LeftArm').add(fx.radio); }
  for (const id of ['npc_yellow', 'npc_pink', 'npc_orange', 'npc_stranger']) if (actors[id]) { ngSoldier(actors[id].model); arm(actors[id], makeRifle(false)); }
  if (actors.npc_white) { usSoldier(actors.npc_white.model); arm(actors.npc_white, makeRifle(false));
    fx.usFlag = makeHandFlag(flagTex.us, 0.8); actors.npc_white.model.getObjectByName('LeftArm').add(fx.usFlag); fx.usFlag.position.set(0, -1.85, 0.15); fx.held.push({ a: actors.npc_white, f: fx.usFlag, arm: 'LeftArm' });
    fx.usRadio = new THREE.Group(); fx.usRadio.add(bx(0.4, 0.8, 0.3, std(0x2a2a24), 0, 0, 0), bx(0.04, 0.9, 0.04, std(0x111111), 0.1, 0.8, 0)); fx.usRadio.position.set(0, -1.9, 0.3);
    actors.npc_white.model.getObjectByName('LeftArm').add(fx.usRadio); }
  if (actors.npc_red) { ironSuit(actors.npc_red.model, true); arm(actors.npc_red, makeRifle(true)); }
  if (actors.npc_green) actors.npc_green.model.visible = false;
  // ---- copies: Nigerian troops, American troops, the Iron Army and its giant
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
  fx.troops = Array.from({ length: 4 }, (_, i) => { const r = clone(bases[i % 7], 'troop' + i); ngSoldier(r.model); arm(r, makeRifle(false)); return r; });
  fx.usTroops = Array.from({ length: 3 }, (_, i) => { const r = clone(bases[(i + 3) % 7], 'us' + i); usSoldier(r.model); arm(r, makeRifle(false)); return r; });
  fx.enemies = Array.from({ length: 8 }, (_, i) => { const r = clone(bases[(i + 1) % 7], 'iron' + i); ironSuit(r.model, false); arm(r, makeRifle(true)); return r; });
  fx.boss = clone('npc_orange', 'boss'); ironSuit(fx.boss.model, true); fx.boss.model.scale.setScalar(3.2);
  { const h = headOf(fx.boss.model); for (const x of [-0.42, 0.42]) h.add(bx(0.36, 0.22, 0.08, RED_GLOW, x, 0.98, 0.95));
    for (const s of ['LeftArm', 'RightArm']) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 10), IRON_D); c.rotation.x = Math.PI / 2; c.position.set(0, 0.35, 0.4); fx.boss.model.getObjectByName(s).add(c); } }
  // ======== Part 2 props: the Iron Fortress, tanks, drones, the King's crown, a US flag for the rubble
  {
    const IRONF = std(0x30333a, { metalness: 0.6, roughness: 0.45 }), IRONF_D = std(0x1c1e23, { metalness: 0.55, roughness: 0.5 });
    const GLOW = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.35, 0.2), toneMapped: false });
    const fort = new THREE.Group(); fort.position.set(0, 0, -128); fx.fort = fort;
    const part = (w, h, d, m, x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); const b = bx(w, h, d, m, 0, h / 2, 0); b.castShadow = b.receiveShadow = true; g.add(b); fort.add(g); return g; };
    fx.keep = part(30, 18, 14, IRONF, 0, 0);
    for (let k = 0; k < 7; k++) fx.keep.add(bx(2.2, 1.6, 14.2, IRONF, -13.5 + k * 4.5, 18.8, 0));               // battlements
    fx.keep.add(bx(8, 9.5, 0.4, IRONF_D, 0, 4.75, 7.05));                                                       // the gate
    fx.keep.add(bx(8.6, 0.35, 0.3, GLOW, 0, 9.7, 7.15), bx(0.35, 9.6, 0.3, GLOW, -4.3, 4.8, 7.15), bx(0.35, 9.6, 0.3, GLOW, 4.3, 4.8, 7.15));
    for (const x of [-10, 10]) { fx.keep.add(bx(3, 7, 0.2, std(0x7a1018, { roughness: 0.7 }), x, 11, 7.1));     // banners with a gear
      const g = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.3, 6, 8), GLOW); g.position.set(x, 12, 7.25); fx.keep.add(g); }
    for (const x of [-7, 7]) fx.keep.add(bx(1.4, 1, 0.2, GLOW, x, 15, 7.1));                                   // windows
    fx.towers = [-19, 19].map((x) => { const t = part(7, 28, 7, IRONF, x, 0);
      t.add(bx(8, 1.6, 8, IRONF_D, 0, 28.8, 0), bx(1.6, 1.2, 0.2, GLOW, 0, 22, 3.6), bx(1.6, 1.2, 0.2, GLOW, 0, 14, 3.6)); return t; });
    // the core: a glowing red ball held up by four pillars on the roof
    fx.core = new THREE.Group(); fx.core.position.set(0, 18, -2); fort.add(fx.core);
    for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) fx.core.add(bx(0.8, 7, 0.8, IRONF_D, x, 3.5, z));
    fx.core.add(bx(7.6, 0.6, 7.6, IRONF_D, 0, 7.2, 0));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), GLOW); ball.position.y = 4; fx.core.add(ball); fx.coreBall = ball;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.22, 8, 32), IRONF_D); ring.position.y = 4; fx.core.add(ring); fx.coreRing = ring;
    fx.coreLight = new THREE.PointLight(0xff3020, 120, 60, 1.6); fx.coreLight.position.set(0, 22, -128); scene.add(fx.coreLight);
    fort.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(fort);
    // rubble, shown after the fall
    const rub = new THREE.Group(); fx.rubble = rub; rub.position.copy(fort.position);
    const rr = mulberry(77), rg = new THREE.IcosahedronGeometry(1, 0);
    for (let i = 0; i < 80; i++) { const m = new THREE.Mesh(rg, rr() < 0.5 ? IRONF : IRONF_D); const s = 1 + rr() * 3.2;
      m.scale.set(s * (1 + rr()), s * 0.7, s); const a = rr() * 6.28, d = Math.sqrt(rr()) * 22;
      m.position.set(Math.cos(a) * d, s * 0.35 + (22 - d) * 0.18, Math.sin(a) * d * 0.55); m.rotation.set(rr() * 3, rr() * 3, rr() * 3); m.castShadow = m.receiveShadow = true; rub.add(m); }
    rub.visible = false; scene.add(rub);
    // tanks (face +z, toward Nigeria's line)
    fx.tanks = [0, 1, 2].map(() => {
      const g = new THREE.Group(), hull = IRONF.clone(), dark = IRONF_D.clone();
      g.add(bx(5, 1.6, 7, hull, 0, 1.3, 0), bx(1.3, 1.5, 7.6, dark, -2.9, 0.75, 0), bx(1.3, 1.5, 7.6, dark, 2.9, 0.75, 0), bx(3.2, 1.3, 3.4, hull, 0, 2.75, -0.4));
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.4, 12), dark); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 2.85, 3.4); g.add(barrel);
      g.add(bx(1.6, 0.25, 0.1, GLOW, 0, 2.95, 1.36), bx(0.5, 0.3, 0.1, GLOW, -1.8, 1.6, 3.52), bx(0.5, 0.3, 0.1, GLOW, 1.8, 1.6, 3.52));
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.2, 0.8), toneMapped: false })); f.scale.set(1, 1, 1.8); f.position.set(0, 2.85, 6.0); f.visible = false; g.add(f);
      g.userData = { flash: f, hull, dark }; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.visible = false; scene.add(g); return g; });
    // drones
    fx.drones = [0, 1, 2, 3, 4].map(() => {
      const g = new THREE.Group(); g.add(bx(1.6, 0.5, 1.6, IRONF, 0, 0, 0), bx(0.7, 0.18, 0.06, GLOW, 0, 0, 0.82));
      g.userData.rotors = [];
      for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) { g.add(bx(0.2, 0.15, 1.9, IRONF_D, x / 2, 0.1, z / 2)); g.children.at(-1).rotation.y = Math.atan2(x, z);
        const r = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.18), IRONF_D); r.position.set(x, 0.35, z); g.add(r); g.userData.rotors.push(r); }
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.visible = false; scene.add(g); return g; });
    // the Iron King: the giant, smaller, with a crown
    fx.boss.model.scale.setScalar(2.2);
    { const h = headOf(fx.boss.model), gold = std(0xe0b030, { metalness: 0.8, roughness: 0.3 });
      h.add(bx(2.0, 0.5, 2.0, gold, 0, 1.95, 0)); for (const [x, z] of [[-0.8, 0.8], [0, 0.8], [0.8, 0.8], [-0.8, -0.8], [0.8, -0.8]]) h.add(bx(0.32, 0.6, 0.32, gold, x, 2.45, z)); }
    // a US flag to plant next to Nigeria's on the rubble
    fx.plantUS = new THREE.Group(); scene.add(fx.plantUS);
    { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 10), std(0x7a5230)); p.position.y = 3.5; p.castShadow = true; fx.plantUS.add(p);
      fx.plantUSFlag = makeFlag(flagTex.us, 3.2, 1.7, 16); fx.plantUSFlag.position.set(0.05, 6.1, 0); fx.plantUS.add(fx.plantUSFlag); }
    scene.add(fx.plant);   // move Nigeria's planted flag out of the field group so it can stand on the rubble
  }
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
