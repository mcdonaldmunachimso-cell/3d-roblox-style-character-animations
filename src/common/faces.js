// Story faces: every character can look base / sad / cry / shock / angry / happy,
// and their mouth opens and closes in time with their own voice lines (talk.json).
import * as THREE from 'three';

const urls = import.meta.glob('../models/faces/*.jpg', { query: '?url', import: 'default', eager: true });
const OPEN = { base: 'talk', talk: 'talk', sad: 'sadtalk', cry: 'cry', shock: 'shock', angry: 'angrytalk', happy: 'talk' };
const CLOSED = { base: 'base', talk: 'base', sad: 'sad', cry: 'sad', shock: 'shock', angry: 'angry', happy: 'happy' };

export async function loadFaces(actors) {
  const loader = new THREE.TextureLoader();
  const tex = {};
  await Promise.all(Object.entries(urls).map(async ([p, u]) => {
    const t = await loader.loadAsync(u);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    tex[p.match(/faces\/(.+)\.jpg$/)[1]] = t;
  }));
  for (const [id, a] of Object.entries(actors)) {
    if (id === 'shadow') continue;
    a.model.traverse((o) => {
      if (o.isMesh && o.material?.name === 'Skin') { o.material = o.material.clone(); a.headMat = o.material; }
    });
    a.faces = {};
    for (const k of Object.keys(OPEN).concat(Object.values(OPEN))) if (tex[`${id}_${k}`]) a.faces[k] = tex[`${id}_${k}`];
    for (const k of ['sadtalk', 'angrytalk', 'cry']) if (tex[`${id}_${k}`]) a.faces[k] = tex[`${id}_${k}`];
  }
}

// talk: [{who, start, fps, env: "0110..."}]
export function mouthOpen(talk, who, t) {
  for (const l of talk) {
    if (l.who !== who || t < l.start) continue;
    const i = Math.floor((t - l.start) * l.fps);
    if (i < l.env.length) return l.env[i] === '1';
  }
  return false;
}

export function setFace(a, mood, open) {
  if (!a.headMat || !a.faces) return;
  const t = a.faces[open ? OPEN[mood] : CLOSED[mood]] || a.faces.base;
  if (t && a.headMat.map !== t) { a.headMat.map = t; a.headMat.needsUpdate = true; }
}
