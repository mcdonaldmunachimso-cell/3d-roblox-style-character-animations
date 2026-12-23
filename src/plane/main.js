// "Flight 404": renderer, world, time of day, cast, effects.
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


// ---------- the plane: a cabin set, a cockpit, the outside of the plane, a runway and clouds ----------
const CY = 300;            // the cabin set floats high above the town (hidden in outside shots)
{
  const cab = new THREE.Group(); cab.position.set(0, CY, 0); fx.cabin = cab;
  const wall = std(0xece8e0, { roughness: 0.7, side: THREE.BackSide }), carpet = std(0x3a4660, { roughness: 1 });
  const seatBlue = std(0x2456b8, { roughness: 0.75 }), seatDark = std(0x1a3a80, { roughness: 0.8 }), headrest = std(0xdfe6f2, { roughness: 0.8 });
  const binMat = std(0xf6f4ef, { roughness: 0.55 }), trimMat = std(0xb8bec8, { roughness: 0.5, metalness: 0.3 });
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 1.25, 1.6), toneMapped: true });
  // the shell: a long tube, radius 10, centre 4 above the floor (floor 18 wide)
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 40, 48, 1, true), wall);
  shell.rotation.x = Math.PI / 2; shell.position.set(0, 4, -3.5); shell.receiveShadow = true; cab.add(shell);
  const fl = bx(20, 0.2, 40, carpet, 0, -0.1, -3.5); fl.castShadow = false; fl.receiveShadow = true; cab.add(fl);
  const stripe = bx(5.0, 0.02, 40, std(0x2e3850, { roughness: 1 }), 0, 0.01, -3.5); stripe.receiveShadow = true; cab.add(stripe);
  const back = new THREE.Mesh(new THREE.CircleGeometry(10, 48), std(0xe2ddd2, { roughness: 0.8 })); back.position.set(0, 4, 16.4); back.rotation.y = Math.PI; cab.add(back);
  // overhead bins + ceiling light strip
  for (const sx of [-1, 1]) {
    const b = bx(4.2, 2.0, 38, binMat, sx * 6.6, 10.4, -3.5); b.rotation.z = sx * 0.28; cab.add(b);
    cab.add(bx(0.2, 0.08, 38, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.2) }), sx * 4.3, 9.3, -3.5));
  }
  cab.add(bx(3.2, 0.1, 38, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.25, 1.15) }), 0, 13.9, -3.5));
  // windows: rounded blue-sky panes on the curved wall
  const winGeo = new THREE.CapsuleGeometry(0.62, 0.9, 6, 16);
  for (let z = -20; z <= 13; z += 4.6) for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(winGeo, winMat); const a = sx * (Math.PI / 2 - 0.12);
    w.position.set(sx * 9.86, 5.2, z + 2.0); w.scale.set(1, 1, 0.08); w.rotation.set(0, -sx * Math.PI / 2, 0); w.rotation.z = 0.12 * sx; cab.add(w);
    const fr = new THREE.Mesh(new THREE.CapsuleGeometry(0.82, 0.9, 6, 16), trimMat); fr.position.set(sx * 9.92, 5.2, z + 2.0); fr.scale.set(1, 1, 0.05); fr.rotation.copy(w.rotation); cab.add(fr);
  }
  // seats: 6 rows, 2 + 2, the aisle in the middle. Passengers face -z (the front).
  fx.ROWS = [-14, -9.4, -4.8, -0.2, 4.4, 9.0]; fx.SEATX = [-8.0, -4.0, 4.0, 8.0];
  for (const z of fx.ROWS) for (const x of fx.SEATX) {
    cab.add(bx(3.3, 0.7, 2.8, seatBlue, x, 1.75, z - 0.2), bx(3.3, 1.4, 2.6, seatDark, x, 0.7, z - 0.2));
    const bk = bx(3.3, 2.8, 0.6, seatBlue, x, 3.1, z + 1.35); bk.rotation.x = -0.12; cab.add(bk);
    cab.add(bx(2.2, 0.5, 0.12, headrest, x, 4.25, z + 1.05));
    for (const ax of [-1.72, 1.72]) cab.add(bx(0.25, 0.3, 2.4, trimMat, x + ax, 2.7, z - 0.1));
  }
  // the front wall with the cockpit door
  const bulk = std(0xdcd6ca, { roughness: 0.7 });
  cab.add(bx(8.2, 15, 0.5, bulk, -5.7, 6, -23.4), bx(8.2, 15, 0.5, bulk, 5.7, 6, -23.4), bx(3.2, 7, 0.5, bulk, 0, 10.5, -23.4));
  const door = bx(3.2, 7, 0.25, std(0xc9c2b4, { roughness: 0.6 }), 0, 3.5, -23.3); door.geometry.translate(1.6, 0, 0); door.position.x = -1.6; cab.add(door); fx.door = door;
  cab.add(bx(1.5, 0.5, 0.1, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.3, 0.25) }), 0, 7.7, -23.1));   // red EXIT-style sign
  // the cockpit (z -23.5 .. -37): panel, two seats, the yellow lever, the big red button, open windows
  const ck = new THREE.Group(); cab.add(ck);
  const ckWall = std(0x4a505c, { roughness: 0.6 }), panelMat = std(0x23262e, { roughness: 0.5 });
  ck.add(bx(0.4, 12, 14, ckWall, -7.2, 5, -30.5), bx(0.4, 12, 14, ckWall, 7.2, 5, -30.5), bx(14.6, 0.4, 14, ckWall, 0, 11, -30.5));
  const ckFloor = bx(14.6, 0.2, 14, std(0x2a2e36, { roughness: 1 }), 0, -0.1, -30.5); ckFloor.receiveShadow = true; ck.add(ckFloor);
  ck.add(bx(14.4, 3.6, 2.6, panelMat, 0, 3.0, -36.2));                     // the dashboard
  const slope = bx(14.4, 0.3, 3.0, panelMat, 0, 4.95, -35.6); slope.rotation.x = 0.5; ck.add(slope);
  // window frame: posts leave big openings onto the real sky
  for (const x of [-7.0, -2.6, 2.6, 7.0]) ck.add(bx(0.5, 6.2, 0.5, ckWall, x, 8.1, -37.2));
  ck.add(bx(14.6, 0.6, 0.6, ckWall, 0, 11.0, -37.2), bx(14.6, 0.6, 0.6, ckWall, 0, 5.1, -37.2));
  // screens and buttons
  fx.buttons = [];
  const scr = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.9, 1.3) });
  for (const x of [-5, -2, 2, 5]) ck.add(bx(2.2, 1.4, 0.1, scr, x, 3.6, -34.85));
  const cols = [[2.2, 0.3, 0.25], [0.3, 2.0, 0.5], [2.2, 1.6, 0.2], [0.4, 0.8, 2.4]];
  for (let i = 0; i < 18; i++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(...cols[i % 4]) });
    const b = bx(0.42, 0.2, 0.42, m, -6 + (i % 9) * 1.5, 5.25 - Math.floor(i / 9) * 0.0, -35.5 + Math.floor(i / 9) * 0.9);
    b.rotation.x = 0.5; ck.add(b); fx.buttons.push({ b, m, c: new THREE.Color(...cols[i % 4]) });
  }
  const big = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 24), new THREE.MeshStandardMaterial({ color: 0xff1a1a, emissive: 0xff0000, emissiveIntensity: 0.6, roughness: 0.3 }));
  big.position.set(2.4, 5.35, -34.9); big.rotation.x = 0.5; ck.add(big); fx.bigButton = big;
  // centre pedestal with the yellow lever
  ck.add(bx(2.2, 3.2, 4.0, panelMat, 0, 1.6, -32.4));
  const lever = new THREE.Group(); lever.position.set(0, 3.2, -32.0); ck.add(lever); fx.lever = lever;
  { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.8, 10), trimMat); s.position.y = 0.9; lever.add(s);
    const k = bx(0.9, 0.5, 0.5, std(0xffcc1a, { roughness: 0.35, emissive: 0x553300, emissiveIntensity: 0.3 }), 0, 1.9, 0); lever.add(k); }
  // two pilot seats (they face -z)
  for (const x of [-3.6, 3.6]) {
    ck.add(bx(3.0, 0.7, 2.8, std(0x5a3a2a, { roughness: 0.6 }), x, 1.75, -30.3), bx(2.6, 1.4, 2.4, ckWall, x, 0.7, -30.3));
    const bk = bx(3.0, 5.0, 0.6, std(0x5a3a2a, { roughness: 0.6 }), x, 4.2, -28.7); bk.rotation.x = -0.1; ck.add(bk);
    // control yoke in front of each seat
    ck.add(bx(0.3, 0.3, 1.8, trimMat, x, 3.6, -34.0), bx(1.8, 0.3, 0.3, trimMat, x, 3.6, -33.1));
  }
  fx.ckLight = new THREE.PointLight(0xffffff, 0, 24, 1.2); fx.ckLight.position.set(0, 9, -29); ck.add(fx.ckLight);
  fx.alarm = new THREE.PointLight(0xff2020, 0, 30, 1.2); fx.alarm.position.set(0, 9.5, -24); cab.add(fx.alarm);
  // cabin lights (no shadows)
  fx.cabLights = [];
  for (const z of [-17, -7, 3, 12]) { const l = new THREE.PointLight(0xfff3e0, 0, 26, 1.2); l.position.set(0, 12, z); cab.add(l); fx.cabLights.push(l); }
  cab.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = false; } });
  scene.add(cab);

  // ---- the snack cart and flying peanuts / a sandwich
  const cart = new THREE.Group(); fx.cart = cart;
  cart.add(bx(2.4, 3.4, 3.6, std(0xc8ccd4, { metalness: 0.6, roughness: 0.35 }), 0, 1.9, 0), bx(2.5, 0.3, 3.7, std(0x8a929e, { metalness: 0.6, roughness: 0.4 }), 0, 3.7, 0));
  for (const [x, c] of [[-0.6, 0xff4a3a], [0, 0x3ab0ff], [0.6, 0x5ad05a]]) cart.add(bx(0.4, 0.7, 0.4, std(c, { roughness: 0.4 }), x, 4.2, 0.6));
  cart.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(cart);
  const nut = new THREE.SphereGeometry(0.16, 8, 6), nutMat = std(0xc8924a, { roughness: 0.7 });
  fx.nuts = new THREE.InstancedMesh(nut, nutMat, 120); fx.nuts.frustumCulled = false; scene.add(fx.nuts);
  fx.sandwich = new THREE.Group();
  fx.sandwich.add(bx(1.0, 0.18, 1.0, std(0xe8c890), 0, 0, 0), bx(1.05, 0.14, 1.05, std(0x5ab040), 0, 0.15, 0), bx(1.0, 0.18, 1.0, std(0xe8c890), 0, 0.3, 0));
  scene.add(fx.sandwich);

  // ---- the plane from outside (nose at -z), white with a blue stripe
  const pl = new THREE.Group(); fx.plane = pl;
  const body = std(0xf4f6fa, { roughness: 0.35, metalness: 0.15 }), blue = std(0x1f55c8, { roughness: 0.4 }), dk = std(0x1a2230, { roughness: 0.25, metalness: 0.4 });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 100, 48), body); fus.rotation.x = Math.PI / 2; pl.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), body); nose.rotation.x = -Math.PI / 2; nose.position.z = -50; nose.scale.set(1, 1, 1.6); pl.add(nose);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(10, 2.5, 30, 48), body); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 2.5, 65); pl.add(tail);
  pl.add(bx(20.2, 2.2, 100, blue, 0, -2.2, 0));      // the blue belly stripe (pokes out just past the round body)
  for (let z = -40; z <= 42; z += 4.2) for (const sx of [-1, 1]) { const w = bx(0.4, 1.6, 1.3, dk, sx * 9.9, 2.4, z); pl.add(w); }
  for (const x of [-4.2, 0, 4.2]) { const w = bx(3.6, 2.0, 1.0, dk, x, 5.6, -62); w.rotation.x = -0.75; pl.add(w); }
  const wingG = new THREE.BoxGeometry(46, 1.2, 15); wingG.translate(23, 0, 0);
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(wingG, body); w.position.set(sx * 8, -4.5, 2); w.rotation.set(0, sx === 1 ? -0.35 : Math.PI + 0.35, sx * 0.06); pl.add(w);
    const tip = bx(1.0, 6, 4, blue, sx * 48.5, -1.0, 18.5); pl.add(tip);
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.0, 12, 32), std(0xdde2ea, { roughness: 0.3, metalness: 0.5 })); eng.rotation.x = Math.PI / 2; eng.position.set(sx * 20, -9.5, -4); pl.add(eng);
    const inlet = new THREE.Mesh(new THREE.CircleGeometry(3.0, 32), dk); inlet.position.set(sx * 20, -9.5, -10.05); inlet.rotation.y = Math.PI; pl.add(inlet);
    const hs = bx(18, 0.8, 7, body, sx * 10, 4, 74); hs.rotation.y = sx * -0.3; pl.add(hs);
  }
  const fin = bx(1.2, 22, 14, blue, 0, 17, 72); fin.rotation.x = 0.45; pl.add(fin);
  // landing gear (shown for the landing)
  fx.gear = new THREE.Group(); pl.add(fx.gear);
  for (const [x, z] of [[-6, 6], [6, 6], [0, -38]]) { fx.gear.add(bx(0.8, 4, 0.8, dk, x, -11, z)); const wh = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.2, 20), std(0x111111, { roughness: 0.9 })); wh.rotation.z = Math.PI / 2; wh.position.set(x, -13.2, z); fx.gear.add(wh); }
  pl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(pl);

  // ---- the runway (far from town) and a wide field around it
  const field = new THREE.Mesh(new THREE.PlaneGeometry(1600, 2600), std(0x5c9a48, { roughness: 1 })); field.rotation.x = -Math.PI / 2; field.position.set(0, -0.06, -1500); field.receiveShadow = true; scene.add(field);
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(60, 1400), std(0x3a3d44, { roughness: 0.95 })); rw.rotation.x = -Math.PI / 2; rw.position.set(0, 0.02, -1500); rw.receiveShadow = true; scene.add(rw);
  for (let z = -2150; z < -850; z += 40) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 18), std(0xf2f2f2, { roughness: 0.8 })); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.05, z); scene.add(d); }
  for (const x of [-27, 27]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1400), std(0xf2f2f2)); e.rotation.x = -Math.PI / 2; e.position.set(x, 0.05, -1500); scene.add(e); }
  // a little tower
  { const tw = new THREE.Group(); tw.add(bx(8, 40, 8, std(0xd8d8dc), 0, 20, 0), bx(14, 8, 14, std(0x2a3a50, { roughness: 0.2, metalness: 0.5 }), 0, 44, 0)); tw.position.set(90, 0, -1250); tw.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(tw); }

  // ---- clouds around the flight
  const cloudMat = std(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.08, flatShading: true });
  const puff = new THREE.IcosahedronGeometry(1, 2);
  const rnd = mulberry(31), N = 360, im = new THREE.InstancedMesh(puff, cloudMat, N), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const cl = Math.floor(i / 12), rc = mulberry(100 + cl);
    const cx = (rc() - 0.5) * 1600, cz = -1700 + rc() * 2400, cy = 150 + rc() * 230;
    if (Math.abs(cx) < 90 && Math.abs(cy - 320) < 60) { ps.set(0, -999, 0); sc.set(0.001, 0.001, 0.001); }   // keep the flight path clear
    else { ps.set(cx + (rnd() - 0.5) * 60, cy + (rnd() - 0.5) * 8, cz + (rnd() - 0.5) * 40); const s = 10 + rnd() * 16; sc.set(s * (1 + rnd()), s * 0.55, s * (1 + rnd() * 0.6)); }
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    im.setMatrixAt(i, M4.compose(ps, q, sc));
  }
  scene.add(im); fx.clouds = im;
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
  // ---- costumes
  const dress = (a, shirt, pants, sleeve) => a.model.traverse((o) => {
    if (!o.isMesh || o.parent?.name === 'OwnedAngel' || o.parent?.parent?.name === 'OwnedAngel') return;
    const n = o.material.name;
    if (n === 'Shirt' && shirt != null) o.material = std(shirt, { roughness: 0.6 });
    else if (/Pants/.test(n) && pants != null) o.material = std(pants, { roughness: 0.7 });
    else if (n === 'Sleeve' && (sleeve ?? shirt) != null) o.material = std(sleeve ?? shirt, { roughness: 0.6 });
  });
  for (const a of Object.values(actors)) if (a.angel) a.angel.visible = false;
  const P_ = actors.npc_stranger;            // the pilot: white shirt, navy trousers, captain's hat
  if (P_) {
    dress(P_, 0xf6f7fa, 0x1b2438, 0xf6f7fa);
    P_.b.Torso.add(bx(0.36, 1.6, 0.08, std(0x1b2438), 0, 0.2, 0.56));        // tie
    for (const sx of [-1, 1]) P_.b.Torso.add(bx(0.7, 0.14, 0.9, std(0xe6b43c, { metalness: 0.8, roughness: 0.3 }), sx * 0.75, 1.05, 0));  // shoulder stripes
    const hat = new THREE.Group();
    hat.add(bx(1.78, 0.55, 1.78, std(0x1b2438, { roughness: 0.5 }), 0, 1.5, 0), bx(1.9, 0.12, 0.7, std(0x111622, { roughness: 0.4 }), 0, 1.25, 0.95),
      bx(1.8, 0.16, 0.1, std(0xe6b43c, { metalness: 0.8, roughness: 0.3 }), 0, 1.4, 0.9));
    P_.b.Head.add(hat); fx.pilotHat = hat;
    if (actors.npc_green) { fx.leoHat = hat.clone(); fx.leoHat.scale.setScalar(1.04); actors.npc_green.b.Head.add(fx.leoHat); fx.leoHat.visible = false; }
    P_.model.traverse((o) => { if (o.isMesh && /Beanie|Drawstring|Aglet/.test(o.material.name)) o.visible = false; });
  }
  if (actors.npc_pink) {                     // the flight attendant: navy uniform with a red scarf
    dress(actors.npc_pink, 0x22305a, 0x22305a, 0x22305a);
    actors.npc_pink.b.Torso.add(bx(1.3, 0.35, 1.15, std(0xd8263a), 0, 1.0, 0.05));
  }
  if (actors.npc_white) {                    // grandma: grey hair, a lilac cardigan, pearls
    actors.npc_white.model.traverse((o) => { if (o.isMesh && o.material.name === 'Hair') o.material = std(0xd8d8de, { roughness: 0.7 }); });
    dress(actors.npc_white, 0xb08ad0, 0x6a5a7a, 0xb08ad0);
    actors.npc_white.b.Torso.add(bx(1.2, 0.16, 1.12, std(0xf8f6ef, { roughness: 0.3 }), 0, 0.95, 0.02));
  }
  // ---- v2 looks: new clothes and hairstyles
  const hideHair = (a, re = /^(Hair|Cap|Beanie|BeanieCuff|Drawstring|Aglet)$/) => a.model.traverse((o) => { if (o.isMesh && re.test(o.material.name)) o.visible = false; });
  const headTop = (a, ...parts) => parts.forEach((m) => a.b.Head.add(m));
  const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
  const cone = (r, h, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; return m; };
  if (actors.hero) {                         // me: red hoodie, spiky orange hair
    const h = actors.hero; hideHair(h); dress(h, 0xd8302a, 0x2c2f38, 0xd8302a);
    const hm = std(0xf07a22, { roughness: 0.6 });
    headTop(h, bx(1.72, 0.42, 1.72, hm, 0, 1.52, -0.02));
    for (const [x, z, rz, rx] of [[-0.55, 0.3, 0.35, 0.2], [0, 0.35, 0, 0.25], [0.55, 0.3, -0.35, 0.2], [-0.4, -0.4, 0.3, -0.3], [0.4, -0.4, -0.3, -0.3]]) headTop(h, cone(0.32, 0.8, hm, x, 1.95, z, rx, rz));
  }
  if (actors.npc_green) {                    // Leo: yellow T-shirt, jeans, a propeller cap
    const l = actors.npc_green; hideHair(l); dress(l, 0xffc83a, 0x3a5a9a, 0xffc83a);
    const capA = std(0xe8302a, { roughness: 0.5 }), capB = std(0x2a6ae8, { roughness: 0.5 });
    const cap = sph(0.92, capA, 0, 1.3, 0, 1.0, 0.62, 1.0); cap.geometry = new THREE.SphereGeometry(0.92, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); headTop(l, cap);
    headTop(l, bx(1.0, 0.08, 0.6, capB, 0, 1.34, 0.95));
    const prop = new THREE.Group(); prop.position.set(0, 1.95, 0);
    prop.add(bx(1.6, 0.05, 0.22, std(0xffd23a, { roughness: 0.4 }), 0, 0.12, 0), bx(0.22, 0.05, 1.6, std(0x3ac05a, { roughness: 0.4 }), 0, 0.12, 0));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 8), std(0x888888)); prop.add(stem);
    l.b.Head.add(prop); fx.prop = prop;
  }
  if (actors.npc_red) {                      // the sandwich guy: teal shirt, a huge afro
    const r = actors.npc_red; hideHair(r); dress(r, 0x18a8a0, 0x4a3a2a, 0x18a8a0);
    headTop(r, sph(1.2, std(0x2a1a12, { roughness: 0.95 }), 0, 2.0, -0.5, 1.05, 0.85, 0.9));
  }
  if (actors.npc_white) {                    // grandma: a big grey bun and round glasses
    const g = actors.npc_white; hideHair(g);
    const gm = std(0xd8d8de, { roughness: 0.7 });
    headTop(g, bx(1.74, 0.36, 1.74, gm, 0, 1.5, -0.04), bx(1.74, 0.9, 0.3, gm, 0, 1.05, -0.78), sph(0.62, gm, 0, 2.0, -0.2));
    const frame = std(0x1a1a1a, { roughness: 0.4 });
    for (const x of [-0.36, 0.36]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 8, 24), frame); ring.position.set(x, 0.98, 0.84); headTop(g, ring); }
    headTop(g, bx(0.22, 0.05, 0.05, frame, 0, 1.0, 0.84));
  }
  if (actors.npc_pink) {                     // attendant: a neat bun and a little hat
    const a = actors.npc_pink; hideHair(a);
    const am = std(0x6a3a1a, { roughness: 0.7 });
    headTop(a, bx(1.72, 0.34, 1.72, am, 0, 1.5, -0.03), bx(1.72, 0.8, 0.3, am, 0, 1.1, -0.78), sph(0.45, am, 0, 1.25, -1.1));
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.38, 24), std(0x22305a, { roughness: 0.5 })); hat.position.set(0.35, 1.86, 0.1); hat.rotation.z = -0.18; headTop(a, hat);
  }
  if (actors.npc_stranger) {                 // the pilot: a big moustache and aviator shades
    const pl = actors.npc_stranger, blk = std(0x111111, { roughness: 0.3, metalness: 0.4 });
    headTop(pl, bx(1.0, 0.24, 0.16, std(0x2a1a10, { roughness: 0.9 }), 0, 0.62, 0.84));
    for (const x of [-0.38, 0.38]) headTop(pl, bx(0.58, 0.36, 0.08, blk, x, 1.02, 0.84));
    headTop(pl, bx(0.3, 0.06, 0.06, blk, 0, 1.12, 0.84));
  }
  // ---- other passengers (copies of the neighbours in new clothes), seated in the rows behind
  const tint = [0xe0a030, 0x4aa0d8, 0xd85a8a, 0x6ac07a, 0x9a6ad0, 0xe06a3a, 0x3a8a8a, 0xc0c040];
  const fill = [['npc_yellow', 1, 0], ['npc_orange', 1, 2], ['npc_red', 2, 1], ['npc_green', 2, 2], ['npc_white', 2, 3], ['npc_yellow', 3, 0], ['npc_orange', 3, 2],
    ['npc_pink', 3, 3], ['npc_red', 4, 1], ['npc_green', 4, 2], ['npc_yellow', 1, 1]];
  fx.extras = fill.map(([base, row, seat], i) => {
    const model = skClone(pristine[base]);
    model.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      if (o.material.name === 'Shirt' || o.material.name === 'Sleeve') o.material = std(tint[i % tint.length], { roughness: 0.6 });
      if (o.material.name === 'Hair') o.material = std([0xff5ab0, 0x3ad06a, 0x2a2a2a, 0xf0d040, 0x6a3a1a, 0x3a8aff][i % 6], { roughness: 0.7 });
      if (o.material.name === 'Skin' && actors[base]?.faces) { o.material = o.material.clone(); o.userData.skin = true; } });
    const r = { id: 'extra' + i, base, model, b: {}, row, seat };
    model.traverse((o) => { if (o.userData.skin) r.skin = o.material; });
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
  for (const l of classLights) l.intensity = shot.room ? 28 : 0;
  windowKey.intensity = shot.room ? 0.9 : 0;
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
