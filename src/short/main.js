// "Night court" — a 4-second vertical short rendered with Three.js.
// window.renderAt(t) draws the exact frame for time t (seconds), so tools/render_video.mjs
// can capture every frame deterministically. Open short.html?play to watch it loop live.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import sceneUrl from '../models/scene.glb?url';
import charUrl from '../models/character.glb?url';
import fontUrl from '../../assets/fonts/Montserrat.ttf?url';
import { SHOTS, CAPTIONS, DURATION, posePerformer } from './choreo.js';

const W = 1080, H = 1920;
const frame = document.getElementById('frame');
const cap = document.getElementById('cap');

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
frame.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x16224a, 0.0052);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 2500);

// ---------- sky: gradient dome, stars, moon ----------
const MOON_DIR = new THREE.Vector3(0.93, 0.37, 0.115).normalize();
{
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1800, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x050a1f) }, mid: { value: new THREE.Color(0x0f1b45) }, hor: { value: new THREE.Color(0x2c3d72) } },
      vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 top, mid, hor; varying vec3 p;
        void main(){ float h = clamp(p.y, 0., 1.);
          vec3 c = mix(hor, mid, smoothstep(0., .18, h)); c = mix(c, top, smoothstep(.18, .8, h));
          gl_FragColor = vec4(c, 1.); }`,
    })
  );
  dome.renderOrder = -2;
  scene.add(dome);

  const rnd = mulberry(4), pts = [], sizes = [];
  for (let i = 0; i < 2600; i++) {
    const u = rnd(), v = 0.04 + rnd() * 0.96;
    const th = u * Math.PI * 2, y = v, r = Math.sqrt(1 - y * y);
    pts.push(Math.cos(th) * r * 1700, y * 1700, Math.sin(th) * r * 1700);
    sizes.push(rnd() < 0.08 ? 3.2 : 1.4 + rnd() * 1.2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute float size; void main(){ gl_PointSize = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), smoothstep(.5, .1, d) * .9); }',
  }));
  stars.renderOrder = -1;
  scene.add(stars);

  const moon = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshBasicMaterial({ color: 0xfafaf2, fog: false }));
  moon.position.copy(MOON_DIR).multiplyScalar(1500);
  moon.lookAt(0, 0, 0);
  scene.add(moon);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: 0xb8c8ff, transparent: true, opacity: 0.55, fog: false, depthWrite: false }));
  glow.position.copy(moon.position);
  glow.scale.setScalar(520);
  scene.add(glow);
}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x6474b8, 0x24321f, 1.5));
const moonLight = new THREE.DirectionalLight(0xa8bcff, 2.0);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(4096, 4096);
moonLight.shadow.bias = -0.0004;
moonLight.shadow.normalBias = 0.03;
scene.add(moonLight, moonLight.target);

function aimMoonShadow(center, size) {
  moonLight.target.position.copy(center);
  moonLight.position.copy(center).addScaledVector(MOON_DIR, 200);
  Object.assign(moonLight.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 10, far: 500 });
  moonLight.shadow.camera.updateProjectionMatrix();
}

// ---------- post ----------
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H);
gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.2, thickness: 1.5, scale: 1.2, samples: 16 });
gtao.blendIntensity = 0.9;
composer.addPass(gtao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.55, 0.6, 0.82));
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, seed: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float seed; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - .5; d.x *= .5625; float v = smoothstep(.75, .25, length(d));
      c.rgb *= mix(.62, 1., v);
      c.rgb += (h(vUv * 1000.) - .5) * .025;
      gl_FragColor = c; }`,
});
composer.addPass(grade);

// ---------- load ----------
const loader = new GLTFLoader();
const load = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
const actor = {};

async function init() {
  const font = new FontFace('Cap', `url(${fontUrl})`, { weight: '100 900' });
  document.fonts.add(await font.load());

  const [world, hero] = await Promise.all([load(sceneUrl), load(charUrl)]);
  world.scene.traverse((o) => {
    if (o.isMesh) {
      const n = o.material.name || '';
      o.receiveShadow = true;
      o.castShadow = !/Ground|Street|Court|Yard|Hill|Sidewalk|Dash|Bulb|Glass|Window/.test(n + o.name);
      const map = o.material.map;
      if (map) map.anisotropy = 8;
      if (/Net/.test(n)) o.castShadow = false;
    }
    // warm street lamps (no shadows: cheap) and the backyard floodlight
    if (/^Lamp_\d+/.test(o.name)) {
      const l = new THREE.PointLight(0xffc88a, 60, 26, 1.6);
      o.add(l);
    }
  });
  scene.add(world.scene);

  const flood = world.scene.getObjectByName('PorchLight');
  const spot = new THREE.SpotLight(0xffd2a0, 140, 45, 0.6, 0.6, 1.5);
  spot.position.copy(flood.getWorldPosition(new THREE.Vector3()));
  spot.target.position.set(36, 1.5, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.bias = -0.0003;
  spot.shadow.normalBias = 0.03;
  scene.add(spot, spot.target);

  const model = hero.scene;
  model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; } });
  model.position.set(37.2, 0, 0.4);
  model.rotation.y = -Math.PI / 2 + 0.12; // face the camera / the house
  scene.add(model);
  for (const n of ['Root', 'Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg', 'Ball']) actor[n] = model.getObjectByName(n);
  actor.rest = { root: actor.Root.position.clone() };
  window.ready = true;
}

// ---------- per-frame ----------
const v3 = new THREE.Vector3();
window.renderAt = (t) => {
  const shot = SHOTS.find((s) => t >= s.start && t < s.end) || SHOTS[SHOTS.length - 1];
  const u = (t - shot.start) / (shot.end - shot.start);
  shot.camera(camera, u, t - shot.start);
  camera.updateMatrixWorld();
  aimMoonShadow(v3.set(...shot.shadow.center), shot.shadow.size);
  posePerformer(actor, t);
  grade.uniforms.seed.value = (t * 30) % 97;

  const c = CAPTIONS.find((k) => t >= k.start && t < k.end);
  cap.textContent = c ? c.text : '';
  if (c) {
    const a = Math.min(1, (t - c.start) / 0.12);
    const s = a < 1 ? 0.55 + 0.6 * a - 0.15 * a * a : 1;
    cap.style.transform = `scale(${s.toFixed(3)}) rotate(${((1 - a) * -4).toFixed(2)}deg)`;
  }
  composer.render();
};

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

// ---------- helpers ----------
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function radialTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
