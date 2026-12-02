/* ------------------------------------------------------------------
   avatar.js — transparent three.js layer for the character.
   STATUS: scaffold. Renderer, camera and lighting are set up; model
   loading, face turning, mouth movement and swapping are TODO.
   See CLAUDE.md → "Next steps" for the plan.

   Needs a local web server (ES modules + model files won't load from
   file://). From the project folder:  npx serve .
------------------------------------------------------------------- */
import * as THREE from 'three';
// import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

/* ---------- Config ---------- */
export const AVATARS = [
  // 'models/avatar-a.vrm',
  // 'models/avatar-b.vrm',
];

/* ---------- Renderer (transparent) ---------- */
const slot = document.getElementById('avatar-slot');

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setClearColor(0x000000, 0);                   // see-through → CSS stage shows behind
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
slot.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 20);
camera.position.set(0, 1.45, 1.6);                     // head-and-shoulders framing
camera.lookAt(0, 1.35, 0);

new ResizeObserver(() => {
  const w = slot.clientWidth, h = slot.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}).observe(slot);

/* ---------- Lighting (follows the stage theme) ----------
   paper: bright, soft, sage-tinted shadows — suits flat, thick-outlined
          cartoon (toon / MToon) characters; keep contrast gentle.
   navy:  navy fill, warm key, strong cream rim from behind.          */
const hemi = new THREE.HemisphereLight();
const key = new THREE.DirectionalLight();
key.position.set(-1.5, 2, 2);                                    // front-left
const rim = new THREE.DirectionalLight();
rim.position.set(1.2, 2, -2);                                    // from behind
scene.add(hemi, key, rim);

const LIGHTING = {
  paper: { sky: 0xfffaf0, ground: 0xa9b5a0, hemi: 1.1, key: 0xfff6ea, keyI: 1.2, rim: 0xffffff, rimI: 0.8 },
  navy:  { sky: 0x2a4170, ground: 0x0a1428, hemi: 0.7, key: 0xfff3e4, keyI: 1.5, rim: 0xefe9dd, rimI: 2.5 },
};
function applyLighting(theme) {
  const L = LIGHTING[theme] || LIGHTING.paper;
  hemi.color.setHex(L.sky); hemi.groundColor.setHex(L.ground); hemi.intensity = L.hemi;
  key.color.setHex(L.key);  key.intensity = L.keyI;
  rim.color.setHex(L.rim);  rim.intensity = L.rimI;
}
applyLighting(document.documentElement.dataset.theme);
window.addEventListener('stage:theme', (e) => applyLighting(e.detail));

/* ---------- TODO ----------
   1. Load VRM models (GLTFLoader + VRMLoaderPlugin), cache by URL,
      VRMUtils.rotateVRM0 on first load only; remove the
      .avatar-placeholder once the first model is in.
   2. Face turning: neck/head bones toward window.stagePointer
      (40/60 split, clamp ~0.5 rad yaw / 0.25 rad pitch, lerp),
      vrm.lookAt.target for the eyes.
   3. Mouth: Web Audio AnalyserNode RMS → expression 'aa' (+ 'oh'),
      smoothed; random 'blink'. Later: TTS viseme timings.
   4. Swapping: #prev / #next, fade canvas opacity, preload next,
      disable buttons while loading.
   5. Subtle idle sway on the chest/spine bone.
   6. Call vrm.update(dt) every frame.
------------------------------------------------------------------ */

let current = null; // the active VRM

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  if (current) current.update(dt);
  renderer.render(scene, camera);
});
