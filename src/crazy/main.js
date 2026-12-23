// "The Craziest Town": renderer, world, time of day, cast, effects.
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
import { TOD } from '../story2/tod.js';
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


// ---------- props: the bird, the cat in its car, the pet rock and its leash, the stolen beanie ----------
{
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
  // bird: faces +z
  const blue = std(0x2f86ff), white = std(0xf4f4f0), orange = std(0xff9a1f), black = std(0x111111, { roughness: 0.3 });
  const bird = new THREE.Group();
  bird.add(bx(0.9, 0.8, 1.1, blue, 0, 0.45, 0));
  bird.add(bx(0.62, 0.5, 0.2, white, 0, 0.36, 0.5));
  const head = new THREE.Group(); head.position.set(0, 0.95, 0.35);
  head.add(bx(0.75, 0.7, 0.7, blue));
  for (const x of [-0.22, 0.22]) { head.add(bx(0.16, 0.2, 0.05, white, x, 0.08, 0.36)); head.add(bx(0.09, 0.12, 0.05, black, x, 0.07, 0.385)); }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 4), orange); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.06, 0.55); head.add(beak);
  head.add(bx(0.12, 0.3, 0.25, blue, 0, 0.45, -0.05));            // a little crest
  bird.add(head);
  const wingL = new THREE.Group(), wingR = new THREE.Group();
  wingL.position.set(0.45, 0.65, 0); wingR.position.set(-0.45, 0.65, 0);
  wingL.add(bx(0.9, 0.1, 0.75, blue, 0.45, 0, 0)); wingR.add(bx(0.9, 0.1, 0.75, blue, -0.45, 0, 0));
  bird.add(wingL, wingR);
  bird.add(bx(0.5, 0.12, 0.6, blue, 0, 0.55, -0.75));             // tail
  for (const x of [-0.2, 0.2]) bird.add(bx(0.08, 0.3, 0.08, orange, x, 0.0, 0));
  // the beanie it steals (the hero's own beanie hides while the bird has it)
  const bean = new THREE.Group();
  const bmat = std(0x2b47c9, { roughness: 0.9 }), cuff = std(0x22379e, { roughness: 0.9 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), bmat); cap.scale.set(1, 0.7, 1); cap.position.y = 0.3;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.4, 20), cuff); band.position.y = 0.2;
  bean.add(cap, band); bean.scale.setScalar(0.62); bean.position.set(0, -0.45, 0.2); bean.visible = false;
  bird.add(bean);
  bird.userData = { head, wingL, wingR, bean };
  bird.visible = false; scene.add(bird); fx.bird = bird;
  // cat in a little red convertible: faces +z
  const red = std(0xe0322e, { roughness: 0.35 }), tyre = std(0x1a1a1a, { roughness: 0.9 }), ginger = std(0xf09a3a), pink = std(0xff9db5);
  const car = new THREE.Group();
  car.add(bx(2.0, 0.8, 3.4, red, 0, 0.75, 0));
  car.add(bx(2.0, 0.5, 0.25, red, 0, 1.35, -1.55));               // back
  car.add(bx(1.8, 0.4, 0.12, std(0x9fd4ff, { roughness: 0.1, transparent: true, opacity: 0.6 }), 0, 1.45, 0.5)); // windscreen
  for (const x of [-0.95, 0.95]) for (const z of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14), tyre); w.rotation.z = Math.PI / 2; w.position.set(x, 0.38, z); w.castShadow = true; car.add(w); }
  car.add(bx(0.3, 0.2, 0.06, std(0xfff6c0, { emissive: 0xfff0a0, emissiveIntensity: 1.5 }), -0.6, 0.85, 1.72));
  car.add(bx(0.3, 0.2, 0.06, std(0xfff6c0, { emissive: 0xfff0a0, emissiveIntensity: 1.5 }), 0.6, 0.85, 1.72));
  const cat = new THREE.Group(); cat.position.set(0, 1.25, -0.5);
  cat.add(bx(0.8, 0.7, 0.7, ginger, 0, 0.2, 0));
  const ch = new THREE.Group(); ch.position.set(0, 0.95, 0.05);
  ch.add(bx(0.85, 0.7, 0.7, ginger));
  for (const x of [-0.27, 0.27]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), ginger); e.position.set(x, 0.5, 0); e.rotation.y = Math.PI / 4; ch.add(e); }
  ch.add(bx(0.62, 0.14, 0.06, black, 0, 0.1, 0.37));                // cool sunglasses
  ch.add(bx(0.14, 0.1, 0.06, pink, 0, -0.08, 0.37));
  cat.add(ch);
  car.add(cat);
  car.userData = { cat: ch };
  car.visible = false; scene.add(car); fx.catcar = car;
  // the pet rock and its leash
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), std(0x8a8a86, { roughness: 1, flatShading: true }));
  rock.castShadow = true; rock.visible = false; scene.add(rock); fx.rock = rock;
  const leash = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), std(0xd63a8a));
  leash.visible = false; scene.add(leash); fx.leash = leash;
}

// ---------- load ----------
const loader = new GLTFLoader();
const load = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
const actors = {};

async function init() {
  document.fonts.add(await new FontFace('Cap', `url(${fontUrl})`, { weight: '100 900' }).load());
  const entries = Object.entries(npcUrls).map(([p, u]) => [p.match(/(npc_\w+)\.glb/)[1], u]);
  const [world, hero, angel, ...npcs] = await Promise.all([load(sceneUrl), load(heroUrl), load(angelUrl), ...entries.map(([, u]) => load(u))]);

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
  flash.style.opacity = String(Math.max(0, fl).toFixed(3));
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
