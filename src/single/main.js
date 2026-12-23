// "Single in This Town": renderer, world, time of day, cast, effects.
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


// ---------- the block party in the street, my bedroom (a set high above the town), hearts, birds, a rain cloud ----------
const RY = 300;                    // my bedroom set floats above the town (hidden in town shots)
const PZ = -50;                    // the dance floor centre, in the street
{
  // ---- my bedroom
  const room = new THREE.Group(); room.position.set(0, RY, 0); fx.room = room;
  const wallM = std(0x8a9ad0, { roughness: 0.85 }), floorM = std(0x8a6038, { roughness: 0.8 }), wood = std(0x6b4423, { roughness: 0.7 });
  const fl = bx(16, 0.2, 16, floorM, 0, -0.1, 0); room.add(fl);
  room.add(bx(0.3, 12, 16, wallM, -8, 6, 0), bx(16, 12, 0.3, wallM, 0, 6, -8), bx(16, 12, 0.3, wallM, 0, 6, 8), bx(0.3, 12, 16, wallM, 8, 6, 0), bx(16, 0.3, 16, std(0xdfe4f4), 0, 12, 0));
  // the window above the desk: a painted night with the party lights
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#060b24'); gr.addColorStop(1, '#22306a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    const r = mulberry(5);
    for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.4 + r() * 0.6) + ')'; g.fillRect(r() * 512, r() * 200, 2, 2); }
    g.fillStyle = '#0a0f24'; for (let x = 0; x < 512; x += 90) { const h = 90 + r() * 60; g.fillRect(x, 384 - h, 80, h); g.beginPath(); g.moveTo(x - 6, 384 - h); g.lineTo(x + 40, 384 - h - 40); g.lineTo(x + 86, 384 - h); g.fill(); }
    for (let x = 0; x < 512; x += 90) for (let k = 0; k < 2; k++) { g.fillStyle = '#ffd27a'; g.fillRect(x + 14 + k * 34, 384 - 70, 18, 16); }
    const cols = ['#ff4fa3', '#4fd2ff', '#ffe14f', '#7dff6a', '#b06aff'];
    for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 5]; g.beginPath(); g.arc(20 + i * 19, 250 + Math.sin(i) * 10, 5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(0, 250); for (let i = 0; i < 27; i++) g.lineTo(20 + i * 19, 250 + Math.sin(i) * 10); g.stroke();
    for (const [x, y, col] of [[120, 90, '#ff4fa3'], [380, 70, '#4fd2ff'], [260, 120, '#ffe14f']]) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(7, 5.2), new THREE.MeshBasicMaterial({ map: tex })); win.position.set(-7.82, 7.4, 0); win.rotation.y = Math.PI / 2; room.add(win);
    const frameM = std(0xf4f0e6, { roughness: 0.6 });
    room.add(bx(0.3, 0.3, 7.6, frameM, -7.75, 10.1, 0), bx(0.3, 0.3, 7.6, frameM, -7.75, 4.7, 0), bx(0.3, 5.6, 0.3, frameM, -7.75, 7.4, -3.65), bx(0.3, 5.6, 0.3, frameM, -7.75, 7.4, 3.65), bx(0.3, 5.4, 0.18, frameM, -7.75, 7.4, 0));
    room.add(bx(1.2, 0.25, 7.8, frameM, -7.3, 4.6, 0));                    // the sill (the birds land here)
  }
  // desk with books, a lamp and a laptop (I sit at x -3.8, facing the window: -x)
  room.add(bx(3.4, 0.25, 7.0, wood, -6.0, 3.3, 0));
  for (const z of [-3.2, 3.2]) for (const x of [-7.4, -4.6]) room.add(bx(0.25, 3.2, 0.25, wood, x, 1.6, z));
  const bookC = [0xd8302a, 0x2a6ae8, 0x3ac05a, 0xf0c030, 0x9a5ad0];
  for (let i = 0; i < 7; i++) room.add(bx(1.2, 0.28, 0.9, std(bookC[i % 5]), -6.6, 3.57 + i * 0.28, -2.5 + (i % 2) * 0.1));
  for (let i = 0; i < 5; i++) room.add(bx(1.1, 0.26, 0.85, std(bookC[(i + 2) % 5]), -6.7, 3.57 + i * 0.26, 2.6));
  const openBook = bx(1.4, 0.1, 2.0, std(0xf8f4e8), -5.3, 3.48, 0.2); openBook.rotation.y = 0.1; room.add(openBook); fx.openBook = openBook;
  const laptop = new THREE.Group(); laptop.position.set(-5.6, 3.43, 0.2); room.add(laptop); fx.laptop = laptop;
  laptop.add(bx(1.4, 0.08, 2.0, std(0x9aa0aa, { metalness: 0.6, roughness: 0.3 }), 0, 0, 0));
  const scr = new THREE.Group(); scr.position.set(-0.7, 0.04, 0); scr.rotation.z = 0.25; laptop.add(scr);
  scr.add(bx(0.06, 1.4, 2.0, std(0x9aa0aa, { metalness: 0.6, roughness: 0.3 }), 0, 0.7, 0), bx(0.02, 1.25, 1.85, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.85, 1.3) }), 0.04, 0.7, 0));
  const lamp = new THREE.Group(); lamp.position.set(-6.8, 3.42, -1.0); room.add(lamp);
  lamp.add(bx(0.7, 0.12, 0.7, std(0x2a2a2a), 0, 0, 0)); const arm = bx(0.1, 1.8, 0.1, std(0x2a2a2a), 0, 0.9, 0); lamp.add(arm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.6, 16, 1, true), std(0x2a6ae8, { side: THREE.DoubleSide })); shade.position.set(0.3, 1.75, 0.3); shade.rotation.z = 0.6; lamp.add(shade);
  fx.deskLight = new THREE.PointLight(0xffd8a0, 0, 16, 1.4); fx.deskLight.position.set(-5.4, 5.0, -1.6); room.add(fx.deskLight);
  fx.hopeLight = new THREE.PointLight(0xffd59a, 0, 22, 1.2); fx.hopeLight.position.set(-6.6, 8.0, 0); room.add(fx.hopeLight);
  fx.roomLight = new THREE.PointLight(0xc8d4ff, 0, 30, 1.2); fx.roomLight.position.set(2, 10.5, 2); room.add(fx.roomLight);
  // chair
  room.add(bx(2.6, 0.4, 2.6, std(0xd03a3a), -3.6, 2.6, 0), bx(0.4, 3.0, 2.6, std(0xd03a3a), -2.3, 4.1, 0), bx(0.3, 2.5, 0.3, std(0x2a2a2a), -3.6, 1.25, 0));
  // bed, posters, a rug, the door (where Jay leans in)
  room.add(bx(5, 1.6, 8, std(0x3a4a8a), 5.4, 0.8, -3.6), bx(5, 0.5, 8, std(0xf2f2f2), 5.4, 1.85, -3.6), bx(4.6, 0.7, 1.8, std(0xffffff), 5.4, 2.4, -6.6));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), std(0xe8b040, { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0.8, 0.02, 1.5); room.add(rug);
  for (const [z, col] of [[-5, 0xff8a3a], [-1, 0x3ad0a0]]) room.add(bx(0.06, 3, 2.2, std(col), 7.8, 7, z));
  room.add(bx(3.6, 8.4, 0.2, std(0x7a4a28), 4.0, 4.2, 7.82));               // door (closed)
  fx.doorOpen = bx(0.2, 8.4, 3.6, std(0x7a4a28), 2.3, 4.2, 6.0); room.add(fx.doorOpen);  // door swung open
  room.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = o.parent === room && o.geometry.parameters?.height < 11; } });
  scene.add(room);

  // ---- the block party in the street: a glowing dance floor, DJ table, string lights, a disco ball
  const party = new THREE.Group(); fx.party = party;
  fx.tiles = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.4 });
    const tl = bx(1.9, 0.12, 1.9, m, -7 + i * 2, 0.07, PZ - 7 + j * 2); tl.castShadow = false; tl.receiveShadow = true; party.add(tl); fx.tiles.push({ m, i, j });
  }
  const dj = new THREE.Group(); dj.position.set(0, 0, PZ - 10.5); party.add(dj);
  dj.add(bx(6, 3.0, 1.8, std(0x1a1a22), 0, 1.5, 0), bx(6.2, 0.2, 2.0, std(0xff3aa0, { emissive: 0xff3aa0, emissiveIntensity: 1.2 }), 0, 3.05, 0));
  for (const x of [-4.2, 4.2]) dj.add(bx(1.6, 4.4, 1.6, std(0x111111), x, 2.2, 0), bx(1.0, 1.0, 0.1, std(0x333333), x, 3.2, 0.82), bx(1.2, 1.2, 0.1, std(0x333333), x, 1.4, 0.82));
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 2), std(0xdfe6ef, { metalness: 1, roughness: 0.15, flatShading: true, emissive: 0x8090a0, emissiveIntensity: 0.4 }));
  ball.position.set(0, 13, PZ); party.add(ball); fx.discoBall = ball;
  party.add(bx(0.06, 3.5, 0.06, std(0x888888), 0, 15.2, PZ));
  // string lights over the street
  const bulbCols = [0xff4fa3, 0x4fd2ff, 0xffe14f, 0x7dff6a, 0xb06aff];
  for (const z of [PZ - 9, PZ - 3, PZ + 3, PZ + 9]) for (let k = 0; k <= 16; k++) {
    const x = -12 + k * 1.5, y = 11.5 - 1.6 * Math.sin(Math.PI * k / 16);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(bulbCols[k % 5]).multiplyScalar(2.2) })); b.position.set(x, y, z); party.add(b);
  }
  fx.partyLights = [0xff3aa0, 0x3ad0ff, 0xffd23a, 0x7a5aff].map((c, i) => { const l = new THREE.PointLight(c, 0, 26, 1.3); l.position.set((i % 2 ? 6 : -6), 9, PZ + (i < 2 ? -5 : 5)); party.add(l); return l; });
  // balloons
  for (const [x, z, c] of [[-9, PZ - 9, 0xff4f6a], [-9.6, PZ - 8, 0x4fd2ff], [9, PZ - 9, 0xffe14f], [9.6, PZ - 8, 0xb06aff]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), std(c, { roughness: 0.3 })); b.scale.y = 1.2; b.position.set(x, 7, z); party.add(b);
    party.add(bx(0.03, 6.2, 0.03, std(0xffffff), x, 3.4, z));
  }
  party.traverse((o) => { if (o.isMesh && !fx.tiles.some((t) => t.m === o.material)) o.castShadow = true; });
  scene.add(party);

  // ---- hearts (sprites)
  const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hg = hc.getContext('2d');
  hg.fillStyle = '#ff3a6a'; hg.beginPath(); hg.moveTo(64, 112); hg.bezierCurveTo(-30, 50, 20, -10, 64, 34); hg.bezierCurveTo(108, -10, 158, 50, 64, 112); hg.fill();
  hg.fillStyle = 'rgba(255,255,255,.6)'; hg.beginPath(); hg.ellipse(40, 40, 10, 6, -0.6, 0, 7); hg.fill();
  const htex = new THREE.CanvasTexture(hc); htex.colorSpace = THREE.SRGBColorSpace;
  // hearts are real heart-shaped meshes (the old see-through sprites drew black squares)
  const hs = new THREE.Shape(); hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.95, 0.05, -0.55, 0.75, 0, 0.32); hs.bezierCurveTo(0.55, 0.75, 0.95, 0.05, 0, -0.5);
  const hgeo = new THREE.ShapeGeometry(hs, 24), hmat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.18, 0.36), side: THREE.DoubleSide });
  fx.hearts = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(hgeo, hmat); m.visible = false; scene.add(m); return m; });

  // ---- a little grey rain cloud (over my head when I'm sad)
  const cl = new THREE.Group(); fx.cloud = cl;
  const cm = std(0x8a8f9a, { roughness: 1, flatShading: true });
  for (const [x, y, z, r] of [[0, 0, 0, 0.9], [0.9, -0.1, 0.1, 0.7], [-0.9, -0.1, -0.1, 0.7], [0.4, 0.4, -0.2, 0.6], [-0.4, 0.35, 0.2, 0.6]]) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cm); p.position.set(x, y, z); cl.add(p); }
  const dropM = new THREE.MeshBasicMaterial({ color: 0x7ab8ff });
  cl.userData.drops = Array.from({ length: 10 }, (_, i) => { const d = bx(0.06, 0.4, 0.06, dropM, -0.9 + (i % 5) * 0.45, -1, (i < 5 ? -0.3 : 0.3)); d.castShadow = false; cl.add(d); return d; });
  cl.visible = false; scene.add(cl);
}

// ---------- the two birds (they land on my windowsill at the end) ----------
function makeBird(col) {
  const blue = std(col), white = std(0xf4f4f0), orange = std(0xff9a1f), black = std(0x111111, { roughness: 0.3 });
  const bird = new THREE.Group();
  bird.add(bx(0.9, 0.8, 1.1, blue, 0, 0.45, 0), bx(0.62, 0.5, 0.2, white, 0, 0.36, 0.5));
  const head = new THREE.Group(); head.position.set(0, 0.95, 0.35); head.add(bx(0.75, 0.7, 0.7, blue));
  for (const x of [-0.22, 0.22]) { head.add(bx(0.16, 0.2, 0.05, white, x, 0.08, 0.36)); head.add(bx(0.09, 0.12, 0.05, black, x, 0.07, 0.385)); }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 4), orange); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.06, 0.55); head.add(beak);
  bird.add(head);
  const wingL = new THREE.Group(), wingR = new THREE.Group(); wingL.position.set(0.45, 0.65, 0); wingR.position.set(-0.45, 0.65, 0);
  wingL.add(bx(0.9, 0.1, 0.75, blue, 0.45, 0, 0)); wingR.add(bx(0.9, 0.1, 0.75, blue, -0.45, 0, 0)); bird.add(wingL, wingR);
  bird.add(bx(0.5, 0.12, 0.6, blue, 0, 0.55, -0.75));
  bird.userData = { head, wingL, wingR };
  bird.visible = false; scene.add(bird);
  return bird;
}
fx.birds = [makeBird(0x2f86ff), makeBird(0xff6aa8)];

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
  // ---- clothes and hair for everyone
  const dress = (a, shirt, pants, sleeve) => a.model.traverse((o) => {
    if (!o.isMesh || o.parent?.name === 'OwnedAngel' || o.parent?.parent?.name === 'OwnedAngel') return;
    const n = o.material.name;
    if (n === 'Shirt' && shirt != null) o.material = std(shirt, { roughness: 0.6 });
    else if (/Pants/.test(n) && pants != null) o.material = std(pants, { roughness: 0.7 });
    else if (n === 'Sleeve' && (sleeve ?? shirt) != null) o.material = std(sleeve ?? shirt, { roughness: 0.6 });
  });
  const hairCol = (a, c) => a.model.traverse((o) => { if (o.isMesh && o.material.name === 'Hair') o.material = std(c, { roughness: 0.7 }); });
  const hide = (a, re) => a.model.traverse((o) => { if (o.isMesh && re.test(o.material.name)) o.visible = false; });
  const head = (a, ...parts) => parts.forEach((m) => a.b.Head.add(m));
  const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
  const glasses = (a, col = 0x1a1a1a) => { const f = std(col, { roughness: 0.4 });
    for (const x of [-0.36, 0.36]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 8, 24), f); r.position.set(x, 0.98, 0.84); head(a, r); }
    head(a, bx(0.22, 0.05, 0.05, f, 0, 1.0, 0.84)); };
  const shades = (a) => { const k = std(0x111111, { roughness: 0.3, metalness: 0.4 }); for (const x of [-0.34, 0.34]) head(a, bx(0.44, 0.26, 0.06, k, x, 0.95, 0.84)); head(a, bx(0.26, 0.05, 0.05, k, 0, 1.02, 0.84)); };
  const tache = (a, col) => head(a, bx(0.9, 0.2, 0.12, std(col === 0xf2f2f2 || col === 0xf0f0f0 ? 0xbdbdc2 : col, { roughness: 1 }), 0, 0.6, 0.84));
  for (const a of Object.values(actors)) if (a.angel) a.angel.visible = false;
  if (actors.hero) { const f = std(0x1a1a1a, { roughness: 0.4 });                            // me: my hoodie and beanie, plus study glasses (low, over my eyes)
    for (const x of [-0.36, 0.36]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 24), f); r.position.set(x, 0.76, 0.85); head(actors.hero, r); }
    head(actors.hero, bx(0.3, 0.04, 0.04, f, 0, 0.78, 0.85)); }                                                     // me: my hoodie and beanie, plus study glasses
  if (actors.npc_red) {                                                                       // Jay: party hat, shades, gold chain
    const j = actors.npc_red; shades(j); dress(j, 0x1a1a22, 0x2a2a3a, 0x1a1a22);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 20), std(0xff3aa0, { roughness: 0.4 })); hat.position.set(0.2, 2.1, 0); hat.rotation.z = -0.25; head(j, hat);
    head(j, sph(0.18, std(0xffe14f), 0.5, 2.75, 0));
    j.b.Torso.add(bx(1.4, 0.16, 1.1, std(0xe6b43c, { metalness: 0.9, roughness: 0.25 }), 0, 0.95, 0.05));
  }
  if (actors.npc_white) {                                                                     // grandma: grey bun, glasses, pink dress
    const g = actors.npc_white; hide(g, /^Hair$/); dress(g, 0xe87aa8, 0xe87aa8, 0xe87aa8);
    const gm = std(0xd8d8de, { roughness: 0.7 });
    head(g, bx(1.74, 0.36, 1.74, gm, 0, 1.5, -0.04), bx(1.74, 0.9, 0.3, gm, 0, 1.05, -0.78), sph(0.62, gm, 0, 2.0, -0.2));
    glasses(g); g.b.Torso.add(bx(1.2, 0.16, 1.12, std(0xf8f6ef, { roughness: 0.3 }), 0, 0.95, 0.02));
  }
  if (actors.npc_stranger) {                                                                  // grandma's boyfriend: silver hair, white moustache, bow tie
    const b = actors.npc_stranger; hairCol(b, 0xc8c8cc); tache(b, 0xf0f0f0); dress(b, 0x7a5a3a, 0x3a3a44, 0x7a5a3a);
    b.b.Torso.add(bx(0.7, 0.3, 0.12, std(0xd8263a), 0, 0.95, 0.56));
  }
  if (actors.npc_orange) {                                                                    // grandpa: white hair, big moustache, cool shades
    const g = actors.npc_orange; hairCol(g, 0xf2f2f2); tache(g, 0xf2f2f2); shades(g); dress(g, 0x4a6ad0, 0x6a4a2a, 0x4a6ad0);
    for (const x of [-0.55, 0.55]) g.b.Torso.add(bx(0.18, 2.0, 1.08, std(0xd8263a), x, 0, 0));      // suspenders
  }
  if (actors.npc_yellow) {                                                                    // grandpa's girlfriend: big red hair, red dress, pearls
    const y = actors.npc_yellow; hide(y, /^Hair$/); dress(y, 0xff3a6a, 0xff3a6a, 0xff3a6a);
    const rm = std(0xc8282a, { roughness: 0.8 });
    head(y, bx(1.76, 0.42, 1.76, rm, 0, 1.5, -0.03), bx(1.76, 1.3, 0.34, rm, 0, 0.9, -0.78), sph(0.85, rm, 0, 2.1, -0.15, 1.1, 0.8, 1.0));
    y.b.Torso.add(bx(1.2, 0.16, 1.12, std(0xf8f6ef, { roughness: 0.3 }), 0, 0.95, 0.02));
  }
  if (actors.npc_pink) dress(actors.npc_pink, 0x3ac0a0, 0x2a3a6a, 0x3ac0a0);                  // mom
  if (actors.npc_green) {                                                                     // dad: moustache, shirt and tie
    const d = actors.npc_green; hide(d, /^Cap$/); tache(d, 0x3a2414); dress(d, 0xbfd8ff, 0x2a2a3a, 0xbfd8ff);
    d.b.Torso.add(bx(0.36, 1.6, 0.08, std(0x1a2a6a), 0, 0.2, 0.56));
  }
  // ---- other couples (copies of the neighbours in new clothes)
  const tint = [0xe0a030, 0x4aa0d8, 0xd85a8a, 0x6ac07a, 0x9a6ad0, 0xe06a3a];
  const hairs = [0xff5ab0, 0x2a2a2a, 0xf0d040, 0x6a3a1a, 0x3a8aff, 0x2a2a2a];
  const fill = ['npc_yellow', 'npc_red', 'npc_pink', 'npc_orange', 'npc_white', 'npc_green'];
  fx.extras = fill.map((base, i) => {
    const model = skClone(pristine[base]);
    model.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      if (o.material.name === 'Shirt' || o.material.name === 'Sleeve') o.material = std(tint[i], { roughness: 0.6 });
      if (o.material.name === 'Hair') o.material = std(hairs[i], { roughness: 0.7 });
      if (o.material.name === 'Cap') o.visible = false; });
    const r = { id: 'extra' + i, base, model, b: {} };
    for (const n of ['Root', 'Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg']) r.b[n] = model.getObjectByName(n);
    r.rest = r.b.Root.position.clone();
    const ball = model.getObjectByName('Ball'); if (ball) ball.visible = false;
    scene.add(model);
    return r;
  });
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
  for (const h of fx.hearts) h.quaternion.copy(camera.quaternion);
  skyMesh.position.copy(camera.position);

  const c = captions.find((k) => t >= k.start && t < k.end);
  cap.textContent = c ? c.text : '';
  cap.className = c?.red ? 'red' : c && c.who && c.who !== 'narrator' ? 'say' : '';
  cap.style.fontSize = c && c.text.length > 12 ? '104px' : '132px';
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
