import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ANIMS, makeClip } from './animations.js';
// The GLB from Blender is inlined into the bundle (base64) so the page is self-contained.
import glbData from './models/character.glb?inline';

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const dock = document.getElementById('clips');
const speedEl = document.getElementById('speed');
const speedOut = document.getElementById('speedOut');
const spinEl = document.getElementById('spin');

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
camera.position.set(6, 5, 13);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2.6, 0);
controls.enableDamping = true;
controls.minDistance = 6;
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.49;

const hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
sun.position.set(6, 12, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -4 });
sun.shadow.bias = -0.0005;
scene.add(sun);

// baseplate with studs, drawn on a canvas
function studTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = '#7e8a86'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(34, 35, 17, 0, 7); g.fill();
  g.fillStyle = '#8f9b97'; g.beginPath(); g.arc(32, 32, 17, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 15, 3.4, 5.2); g.stroke();
  const tx = new THREE.CanvasTexture(cv);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(60, 60);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  return tx;
}
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(30, 64),
  new THREE.MeshStandardMaterial({ map: studTexture(), roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function applyTheme() {
  const attr = document.documentElement.dataset.theme;
  const dark = attr ? attr === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const sky = dark ? 0x101a33 : 0x8ccfff;
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 25, 60);
  hemi.intensity = dark ? 0.7 : 1.4;
  sun.intensity = dark ? 1.6 : 2.6;
  sun.color.set(dark ? 0xb8c8ff : 0xfff4e0);
}
applyTheme();
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w < h ? 48 : 35;
  camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize);
ro.observe(stage);

// ---------- character + animations ----------
const state = { clip: 'Wave', speed: 1, spin: false };
let mixer, actions = {}, current;

function play(name) {
  const next = actions[name];
  if (!next) return;
  if (current && current !== next) {
    next.reset().play();
    current.crossFadeTo(next, 0.3, false);
  } else next.reset().play();
  current = next;
  state.clip = name;
  for (const b of dock.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.clip === name);
  window.claude?.hot?.snapshot?.(() => state);
}

function setSpeed(v) {
  state.speed = +v;
  speedEl.value = v;
  speedOut.textContent = `${(+v).toFixed(2)}×`;
  if (mixer) mixer.timeScale = state.speed;
}

dock.innerHTML = Object.keys(ANIMS)
  .map((n) => `<button type="button" data-clip="${n}" aria-pressed="false">${n}</button>`).join('');
dock.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) play(b.dataset.clip); });
speedEl.addEventListener('input', () => setSpeed(speedEl.value));
spinEl.addEventListener('change', () => { state.spin = spinEl.checked; controls.autoRotate = state.spin; });
addEventListener('keydown', (e) => {
  const i = +e.key - 1, names = Object.keys(ANIMS);
  if (i >= 0 && i < names.length && !e.target.closest('input')) play(names[i]);
});

function start(saved = {}) {
  Object.assign(state, saved);
  setSpeed(state.speed);
  spinEl.checked = controls.autoRotate = !!state.spin;
  const bin = Uint8Array.from(atob(glbData.split(',')[1]), (ch) => ch.charCodeAt(0));
  new GLTFLoader().parse(
    bin.buffer, './',
    (gltf) => {
      const model = gltf.scene;
      model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(model);
      const root = model.getObjectByName('Root');
      mixer = new THREE.AnimationMixer(model);
      mixer.timeScale = state.speed;
      for (const [name, def] of Object.entries(ANIMS)) {
        actions[name] = mixer.clipAction(makeClip(name, def, root.position.clone()));
      }
      // also play any clips authored in Blender and exported with the model
      for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
      status.hidden = true;
      play(ANIMS[state.clip] ? state.clip : 'Wave');
    },
    (err) => { status.textContent = `Could not load the character: ${err.message || err}`; }
  );
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  mixer?.update(dt);
  controls.update();
  renderer.render(scene, camera);
});
