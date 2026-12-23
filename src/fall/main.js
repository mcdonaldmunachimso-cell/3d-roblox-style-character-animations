// "The Angel Who Fell": renderer, world, time of day, cast, effects.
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
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 top, mid, hor; varying vec3 p;
    void main(){ float h = clamp(p.y, 0., 1.);
      vec3 c = mix(hor, mid, smoothstep(0., .2, h)); c = mix(c, top, smoothstep(.2, .85, h));
      gl_FragColor = vec4(c, 1.); }`,
})));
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


// ---------- heaven: a marble platform on a sea of clouds, high above the town ----------
const HY = 200;
{
  const marble = std(0xe6dfd2, { roughness: 0.35 }), marble2 = std(0xd6cdbc, { roughness: 0.4 });
  const gold = MAT.gold;
  const g = new THREE.Group(); fx.heaven = g;
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(30, 28.5, 3, 96), marble); plat.position.y = HY - 1.5; plat.receiveShadow = true; plat.castShadow = true; g.add(plat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(30, 0.28, 10, 120), gold); rim.rotation.x = Math.PI / 2; rim.position.y = HY; g.add(rim);
  for (const r of [12, 12.6]) { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.25, 96), gold); ring.rotation.x = -Math.PI / 2; ring.position.y = HY + 0.02; g.add(ring); }
  for (let i = 0; i < 8; i++) { const ray = bx(0.25, 0.03, 11.6, gold, 0, HY + 0.02, 0); ray.geometry.translate(0, 0, 6.2); ray.rotation.y = i * Math.PI / 4 + Math.PI / 8; ray.castShadow = false; g.add(ray); }
  // the dais where Lucifer stands, near the light
  for (const [r, h] of [[9.5, 0.6], [8, 1.2]]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), marble2); d.position.set(0, HY + h / 2, -16); d.receiveShadow = d.castShadow = true; g.add(d); }
  // pillars
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12, x = Math.sin(a) * 26.5, z = Math.cos(a) * 26.5;
    if (z > 18 && Math.abs(x) < 9) continue;       // keep the edge open where Lucifer falls
    const p = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 17, 20), marble); p.position.set(x, HY + 8.5, z); p.castShadow = p.receiveShadow = true; g.add(p);
    g.add(bx(2.8, 0.7, 2.8, gold, x, HY + 17.3, z), bx(2.8, 0.7, 2.8, marble2, x, HY + 0.35, z));
  }
  // the great light of the throne (God is never shown: only light)
  const core = new THREE.Mesh(new THREE.SphereGeometry(4.5, 48, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.25, 0.85), toneMapped: false, fog: false }));
  core.position.set(0, HY + 24, -110); g.add(core); fx.throne = core;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xffd890, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
  halo.scale.setScalar(46); halo.position.copy(core.position); g.add(halo); fx.throneHalo = halo;
  fx.rays = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 5.5, 160, 12, 1, true), new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.0, 0.85, 0.55), transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.geometry.translate(0, 80, 0);
    m.position.copy(core.position);
    m.rotation.set(Math.PI / 2 + (Math.random() - 0.5) * 0, 0, 0);
    const a = (i / 14) * Math.PI * 2;
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * 0.75, Math.sin(a) * 0.55 + 0.2, 0.45).normalize());
    m.userData.a = a; g.add(m); fx.rays.push(m);
  }
  fx.daisFill = new THREE.PointLight(0xfff0e0, 0, 22, 1.2); fx.daisFill.position.set(0, HY + 6.5, -8.5); g.add(fx.daisFill);   // lights Lucifer's face
  fx.throneLight = new THREE.PointLight(0xffe2b0, 120, 140, 1.2); fx.throneLight.position.set(0, HY + 18, -55); g.add(fx.throneLight);
  // the sea of clouds
  const cloudMat = std(0xeef1f8, { roughness: 1, emissive: 0xfff6ea, emissiveIntensity: 0.04, flatShading: true });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(900, 64), cloudMat); floor.rotation.x = -Math.PI / 2; floor.position.y = HY - 6; g.add(floor);
  const puff = new THREE.IcosahedronGeometry(1, 2);
  const rnd = mulberry(31), N = 420, im = new THREE.InstancedMesh(puff, cloudMat, N), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const high = i >= 330, a = rnd() * Math.PI * 2;
    const r = high ? 90 + rnd() * 260 : 33 + rnd() * rnd() * 380;
    const s = high ? 6 + rnd() * 14 : 4 + rnd() * 12 * (0.5 + r / 380);
    ps.set(Math.cos(a) * r, high ? HY + 15 + rnd() * 45 : HY - 6 + rnd() * 3, Math.sin(a) * r);
    sc.set(s * (1 + rnd() * 0.8), s * (0.5 + rnd() * 0.3), s * (1 + rnd() * 0.6));
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    im.setMatrixAt(i, M4.compose(ps, q, sc));
  }
  im.receiveShadow = true; g.add(im);
  // a cloud bank under the platform
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, s = 7 + (i % 4) * 2;
    const c = new THREE.Mesh(puff, cloudMat); c.position.set(Math.cos(a) * 27, HY - 6 + (i % 3), Math.sin(a) * 27); c.scale.set(s * 1.4, s * 0.6, s); g.add(c); }
  scene.add(g);
  // the crater where he lands, far outside the town (hidden until then)
  const cr = new THREE.Group(); fx.crater = cr;
  const pit = new THREE.Mesh(new THREE.CircleGeometry(7, 48), std(0x140806, { roughness: 1 })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.06; cr.add(pit);
  const glowRing = new THREE.Mesh(new THREE.RingGeometry(5.6, 7.2, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.7, 0.2), toneMapped: false, transparent: true, opacity: 0.9 }));
  glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = 0.08; cr.add(glowRing); cr.userData.ring = glowRing;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + (i % 3) * 0.35, 0), std(0x2a1a14, { roughness: 1 }));
    rk.position.set(Math.cos(a) * 7.8, 0.3, Math.sin(a) * 7.8); rk.rotation.set(i, i * 2, 0); rk.castShadow = true; cr.add(rk); }
  fx.craterLight = new THREE.PointLight(0xff4a20, 0, 40, 1.4); fx.craterLight.position.set(0, 3, 0); cr.add(fx.craterLight);
  fx.fallLight = new THREE.PointLight(0xffc48a, 0, 30, 1.3); scene.add(fx.fallLight);   // keeps Lucifer readable while he falls and in the crater
  cr.visible = false; scene.add(cr);
}

// ---------- load ----------
const loader = new GLTFLoader();
const load = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
const actors = {};

async function init() {
  document.fonts.add(await new FontFace('Cap', `url(${fontUrl})`, { weight: '100 900' }).load());
  const entries = Object.entries(npcUrls).map(([p, u]) => [p.match(/(npc_\w+)\.glb/)[1], u]);
  const [world, hero, angel, ...npcs] = await Promise.all([load(sceneUrl), load(heroUrl), load(angelUrl), ...entries.map(([, u]) => load(u))]);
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
  fx.door = world.scene.getObjectByName('HeroDoor');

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
  // ---- robes: the angels wear long robes in their own colour
  const robe = (a, col, trim, opts = {}) => {
    const body = std(col, { roughness: 0.55, ...opts }), sleeve = std(new THREE.Color(col).multiplyScalar(0.9), { roughness: 0.55, ...opts });
    a.model.traverse((o) => {
      if (!o.isMesh || o.parent?.name === 'OwnedAngel' || o.parent?.parent?.name === 'OwnedAngel') return;
      const n = o.material.name;
      if (n === 'Shirt' || /Pants/.test(n)) o.material = body;
      else if (n === 'Sleeve') o.material = sleeve;
      else if (/Beanie|Drawstring|Aglet/.test(n)) o.visible = false;
    });
    a.b.Torso.add(bx(2.08, 0.32, 1.1, std(trim, { metalness: 0.8, roughness: 0.3 }), 0, 0.15, 0));   // belt
    a.robe = { body, sleeve };
  };
  const ang = {
    hero: { col: 0x2c5fd6, trim: 0xd9dfe8 },        // Michael: blue, silver
    npc_pink: { col: 0xf4f4f6, trim: 0xe6b43c },    // Gabriel: white, gold
    npc_green: { col: 0x2f9a58, trim: 0xe6b43c },   // Raphael: green, gold
    npc_yellow: { col: 0xe8882a, trim: 0xffd060 },  // Uriel: orange, gold
    npc_stranger: { col: 0xfbf6ea, trim: 0xffcf4a }, // Lucifer: shining white and gold
  };
  for (const [id, r] of Object.entries(ang)) if (actors[id]) robe(actors[id], r.col, r.trim, id === 'npc_stranger' ? { emissive: 0xfff0c8, emissiveIntensity: 0.08 } : {});
  // Lucifer's golden hair (it darkens when he falls)
  const L = actors.npc_stranger;
  if (L) L.model.traverse((o) => { if (o.isMesh && o.material.name === 'Hair') { o.material = std(0xf0c850, { roughness: 0.45 }); L.hair = o.material; } });
  // ---- what each one holds
  const glowBlade = new THREE.MeshStandardMaterial({ color: 0xcfe6ff, emissive: 0x9fd0ff, emissiveIntensity: 0, metalness: 0.6, roughness: 0.2 });
  fx.michaelSword = makeSword(glowBlade); fx.michaelBlade = glowBlade;
  actors.hero?.b.RightArm.add(fx.michaelSword); fx.michaelSword.position.set(0, -1.85, 0.05);
  const horn = new THREE.Group();
  { const c = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.6, 16, 1, true), MAT.gold); c.rotation.x = -Math.PI / 2; c.position.z = 1.3; horn.add(c);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), MAT.gold); m.rotation.x = Math.PI / 2; m.position.z = -0.1; horn.add(m); }
  fx.horn = horn; actors.npc_pink?.b.LeftArm.add(horn); horn.position.set(0, -1.85, 0.1);
  const staff = new THREE.Group();
  { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.0, 8), MAT.wood); s.position.y = 0.9; staff.add(s);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.2, 0.9), toneMapped: false })); gem.position.y = 4.1; staff.add(gem); staff.userData.gem = gem; }
  fx.staff = staff; actors.npc_green?.b.RightArm.add(staff); staff.position.set(0, -1.85, 0.1);
  fx.flame = makeTorch(); fx.flame.children[0].visible = false; fx.flame.userData.flame.position.y = 0.2; fx.flame.userData.light.position.y = 0.4;
  actors.npc_yellow?.b.RightArm.add(fx.flame); fx.flame.position.set(0, -2.15, 0.2);
  const darkBlade = new THREE.MeshStandardMaterial({ color: 0x2a0a10, emissive: 0xff2030, emissiveIntensity: 0, metalness: 0.7, roughness: 0.3 });
  fx.lucSword = makeSword(darkBlade); fx.lucBlade = darkBlade;
  L?.b.RightArm.add(fx.lucSword); fx.lucSword.position.set(0, -1.85, 0.05);
  // ---- three rebel angels (copies of neighbours in dark robes, devil wings only)
  const rebBase = ['npc_red', 'npc_white', 'npc_orange'];
  const dark = std(0x1c1418, { roughness: 0.6 }), dark2 = std(0x2a1a20, { roughness: 0.6 });
  fx.rebels = rebBase.map((base, i) => {
    const model = skClone(pristine[base]);
    let skin = null;
    model.traverse((o) => {
      if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      const n = o.material.name;
      if (n === 'Skin') { o.material = o.material.clone(); skin = o.material; if (actors[base]?.faces?.angry) o.material.map = actors[base].faces.angry; }
      else if (n === 'Shirt' || /Pants/.test(n)) o.material = dark; else if (n === 'Sleeve') o.material = dark2;
    });
    const r = { id: 'rebel' + i, base, model, b: {}, skin };
    for (const n of ['Root', 'Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg']) r.b[n] = model.getObjectByName(n);
    r.rest = r.b.Root.position.clone();
    r.b.Torso.add(bx(2.08, 0.32, 1.1, MAT.red, 0, 0.15, 0));
    r.angel = makeAngel(true);
    for (const n of ['AngelBody', 'WingL', 'WingR', 'Halo']) { const o = r.angel.getObjectByName(n); if (o) o.visible = false; }
    r.wings = ['WingL', 'WingR', 'DemonL', 'DemonR', 'Halo'].reduce((m, n) => ((m[n] = r.angel.getObjectByName(n)), m), {});
    r.angel.position.set(0, 1.9, -0.25); r.angel.scale.setScalar(2.0);
    model.add(r.angel);
    model.visible = false; scene.add(model);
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
  direct(t, { actors, fx, grade, bloom, hemi, tod: TOD[shot.tod], todName: shot.tod });
  for (const l of classLights) l.intensity = shot.room ? 28 : 0;
  windowKey.intensity = shot.room ? 0.9 : 0;
  if (shot.room) { bloom.strength = 0.1; hemi.intensity = 0.9; renderer.toneMappingExposure = 1.0; }
  else { hemi.intensity = TOD[shot.tod].hemiI; renderer.toneMappingExposure = TOD[shot.tod].exposure; }
  sky.intensity = shot.room ? 0 : TOD[shot.tod].sunI;
  for (const [id, a] of Object.entries(actors)) if (id !== 'shadow') setFace(a, mood(id, t), mouthOpen(talk, id, t));
  shot.camera(camera, u, t - shot.start, actors);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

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
