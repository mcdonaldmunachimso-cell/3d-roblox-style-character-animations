// "The tiny angel" — vertical story short. Renderer + world setup.
// window.renderAt(t) draws the frame at time t; story.js holds the script (shots, captions, acting).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
import { DURATION, SHOTS, CAPTIONS, CAST, direct } from './story.js';

const npcUrls = import.meta.glob('../models/npc_*.glb', { query: '?url', import: 'default', eager: true });
const W = 1080, H = 1920;
const frame = document.getElementById('frame');
const cap = document.getElementById('cap');
const flash = document.getElementById('flash');

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
frame.prepend(renderer.domElement);

const scene = new THREE.Scene();
const FOG = new THREE.Color(0x16224a);
scene.fog = new THREE.FogExp2(FOG.clone(), 0.0048);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 2500);

// ---------- sky ----------
const MOON_DIR = new THREE.Vector3(0.22, 0.4, 0.89).normalize();
{
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x050a1f) }, mid: { value: new THREE.Color(0x0f1b45) }, hor: { value: new THREE.Color(0x2c3d72) } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, hor; varying vec3 p;
      void main(){ float h = clamp(p.y, 0., 1.);
        vec3 c = mix(hor, mid, smoothstep(0., .18, h)); c = mix(c, top, smoothstep(.18, .8, h));
        gl_FragColor = vec4(c, 1.); }`,
  }));
  scene.add(dome);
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
    transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute float size; void main(){ gl_PointSize = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), smoothstep(.5, .15, d)); }',
  })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshBasicMaterial({ color: 0xfafaf2, fog: false }));
  moon.position.copy(MOON_DIR).multiplyScalar(1500);
  moon.lookAt(0, 0, 0);
  scene.add(moon);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xb8c8ff, transparent: true, opacity: 0.5, fog: false, depthWrite: false }));
  glow.position.copy(moon.position);
  glow.scale.setScalar(480);
  scene.add(glow);
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x6474b8, 0x24321f, 1.5);
scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0xa8bcff, 2.0);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(4096, 4096);
moonLight.shadow.bias = -0.0004;
moonLight.shadow.normalBias = 0.03;
scene.add(moonLight, moonLight.target);
const fill = new THREE.SpotLight(0xffd6a8, 260, 60, 0.55, 0.7, 1.5); // warm porch light on the yard
fill.position.set(1, 12, -8);
fill.target.position.set(-8, 1.5, -13);
fill.castShadow = true;
fill.shadow.mapSize.set(2048, 2048);
fill.shadow.bias = -0.0003;
scene.add(fill, fill.target);

function aimMoon(center, size) {
  moonLight.target.position.copy(center);
  moonLight.position.copy(center).addScaledVector(MOON_DIR, 200);
  Object.assign(moonLight.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 10, far: 500 });
  moonLight.shadow.camera.updateProjectionMatrix();
}

// ---------- post: MSAA target for crisp edges, AO, gentle bloom ----------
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
  uniforms: { tDiffuse: { value: null }, red: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float red; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - .5; d.x *= .5625; float v = smoothstep(.8, .3, length(d));
      c.rgb *= mix(.72, 1., v);
      c.rgb = mix(c.rgb, c.rgb * vec3(1.25, .82, .86), red * (1. - v * .6));
      gl_FragColor = c; }`,
});
composer.addPass(grade);

// ---------- effects for the reveal ----------
const fx = {};
{
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 64), new THREE.MeshBasicMaterial({
    color: 0xff2a3a, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);
  fx.ring = ring;
  const n = 400, rnd = mulberry(9), seeds = [];
  const g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) seeds.push(rnd(), rnd(), rnd(), rnd());
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  fx.embers = new THREE.Points(g, new THREE.PointsMaterial({
    color: 0xff5a3a, size: 0.16, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  fx.embers.frustumCulled = false;
  fx.seeds = seeds;
  scene.add(fx.embers);
  fx.light = new THREE.PointLight(0xff2244, 0, 40, 1.4);
  scene.add(fx.light);
}

// ---------- load ----------
const loader = new GLTFLoader();
const load = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
const actors = {};

async function init() {
  document.fonts.add(await new FontFace('Cap', `url(${fontUrl})`, { weight: '100 900' }).load());
  const npcEntries = Object.entries(npcUrls).map(([p, u]) => [p.match(/(npc_\w+)\.glb/)[1], u]);
  const [world, hero, angel, ...npcs] = await Promise.all([load(sceneUrl), load(heroUrl), load(angelUrl), ...npcEntries.map(([, u]) => load(u))]);

  world.scene.traverse((o) => {
    if (o.isMesh) {
      const n = (o.material.name || '') + o.name;
      o.receiveShadow = true;
      o.castShadow = !/Ground|Street|Court|Yard|Hill|Sidewalk|Dash|Bulb|Glass|Window|Net/.test(n);
      if (o.material.map) o.material.map.anisotropy = 16;
    }
    if (/^Lamp_\d+/.test(o.name)) o.add(new THREE.PointLight(0xffc88a, 60, 26, 1.6));
  });
  scene.add(world.scene);

  const models = { hero: hero.scene };
  npcEntries.forEach(([name], i) => { models[name] = npcs[i].scene; });
  for (const [id, model] of Object.entries(models)) {
    if (!CAST[id]) continue;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 16; } });
    const ball = model.getObjectByName('Ball');
    if (ball) ball.visible = false;
    scene.add(model);
    const a = { id, model, b: {}, angel: angel.scene.clone(true) };
    for (const n of ['Root', 'Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg']) a.b[n] = model.getObjectByName(n);
    a.rest = a.b.Root.position.clone();
    // each person's guardian angel floats beside them and lights them softly
    const ag = a.angel;
    ag.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      if (id === 'hero') o.material = o.material.clone();
      // soft glow only: keep feathers and robe readable instead of blown out
      o.material.emissiveIntensity *= /Halo/.test(o.material.name) ? 0.35 : /Demon/.test(o.material.name) ? 0.6 : 0.12;
    });
    a.wings = ['WingL', 'WingR', 'DemonL', 'DemonR', 'Halo'].reduce((m, n) => ((m[n] = ag.getObjectByName(n)), m), {});
    a.glow = new THREE.PointLight(0xdfe8ff, 1.2, 7, 1.6);
    a.glow.position.set(0, -1.6, 0.8); // lights the owner, not its own feathers
    ag.add(a.glow);
    model.add(ag);
    actors[id] = a;
  }
  window.ready = true;
}

// ---------- per-frame ----------
const v3 = new THREE.Vector3();
window.renderAt = (t) => {
  const shot = SHOTS.find((s) => t >= s.start && t < s.end) || SHOTS[SHOTS.length - 1];
  const u = (t - shot.start) / (shot.end - shot.start);
  direct(t, { actors, fx, camera, hemi, fog: scene.fog, grade, bloom });
  shot.camera(camera, u, t - shot.start, actors);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  aimMoon(v3.set(...shot.shadow.center), shot.shadow.size);

  const c = CAPTIONS.find((k) => t >= k.start && t < k.end);
  cap.textContent = c ? c.text : '';
  cap.style.fontSize = c && c.text.length > 12 ? '104px' : '132px';
  cap.className = c?.red ? 'red' : '';
  if (c) {
    const a = Math.min(1, (t - c.start) / 0.12);
    const s = a < 1 ? 0.55 + 0.6 * a - 0.15 * a * a : 1;
    cap.style.transform = `scale(${s.toFixed(3)}) rotate(${((1 - a) * -4).toFixed(2)}deg)`;
  }
  flash.style.opacity = String(Math.max(0, 1 - Math.abs(t - 13.2) / 0.08 * (t < 13.2 ? 1 : 0.25)).toFixed(3));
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
