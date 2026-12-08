import * as THREE from 'three';
import { STEP } from './objects.js';

const CAMERA_KEYS = [
  { pos: [-0.6, 2.9, 10.5], look: [1.2, 2.25, 0] },
  { pos: [-STEP - 1.2, 3.7, 11.2], look: [-STEP - 1.1, 2.4, 0] },
  { pos: [-STEP * 2 + 0.8, 3.1, 11], look: [-STEP * 2, 1.8, 0] },
  { pos: [-STEP * 3, 3.6, 11.5], look: [-STEP * 3, 2.2, 0] },
  { pos: [-STEP * 4, 3.4, 11], look: [-STEP * 4, 2, 0] }
];

const smoothstep = (value) => value * value * (3 - 2 * value);

export function createScrollRig({ camera, lights, world, canvasHost, reduced }) {
  const sections = [...document.querySelectorAll('[data-scene]')];
  const keys = CAMERA_KEYS.map(({ pos, look }) => ({ pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look) }));
  const currentPosition = keys[0].pos.clone();
  const currentLook = keys[0].look.clone();
  const targetPosition = new THREE.Vector3();
  const targetLook = new THREE.Vector3();
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let tops = [];
  let progress = 0;
  let lastRaycast = 0;

  function measure() {
    tops = sections.map((section) => section.getBoundingClientRect().top + window.scrollY);
  }

  function computeProgress() {
    if (!tops.length) return 0;
    const marker = window.scrollY + window.innerHeight * 0.5;
    let index = 0;
    tops.forEach((top, candidate) => { if (marker >= top) index = candidate; });
    const end = index + 1 < tops.length ? tops[index + 1] : document.documentElement.scrollHeight;
    const span = Math.max(1, end - tops[index]);
    return index + Math.min(1, Math.max(0, (marker - tops[index]) / span));
  }

  function calculateTarget(value) {
    const from = Math.min(keys.length - 1, Math.floor(value));
    const to = Math.min(keys.length - 1, from + 1);
    const amount = smoothstep(value - from);
    targetPosition.lerpVectors(keys[from].pos, keys[to].pos, amount);
    targetLook.lerpVectors(keys[from].look, keys[to].look, amount);
    if (camera.aspect < 1) {
      const distance = 1 + (1 - camera.aspect) * 0.85;
      targetPosition.z *= distance;
      targetPosition.y += (distance - 1) * 1.4;
    }
  }

  function onPointerMove(event) {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    if (event.pointerType === 'touch' || reduced || performance.now() - lastRaycast < 40) return;
    lastRaycast = performance.now();
    ndc.set(pointer.x, -pointer.y);
    raycaster.setFromCamera(ndc, camera);
    const hovering = raycaster.intersectObject(world.cross.mesh, false).length > 0;
    world.state.hover = hovering;
    world.state.targetTiltY = hovering ? pointer.x * 0.7 : 0;
    world.state.targetTiltX = hovering ? pointer.y * 0.5 : 0;
    if (canvasHost) canvasHost.classList.toggle('is-interactive', hovering);
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  if (document.fonts?.ready) document.fonts.ready.then(measure);
  measure();
  progress = computeProgress();
  calculateTarget(progress);
  currentPosition.copy(targetPosition);
  currentLook.copy(targetLook);

  return {
    measure,
    update(time, delta) {
      progress = computeProgress();
      calculateTarget(progress);
      const easing = reduced ? 1 : 1 - Math.exp(-delta * 3.4);
      currentPosition.lerp(targetPosition, easing);
      currentLook.lerp(targetLook, easing);
      pointer.smoothX += (pointer.x - pointer.smoothX) * Math.min(1, delta * 3);
      pointer.smoothY += (pointer.y - pointer.smoothY) * Math.min(1, delta * 3);
      const parallax = reduced ? 0 : 1;

      camera.position.set(
        currentPosition.x + pointer.smoothX * 0.55 * parallax,
        currentPosition.y - pointer.smoothY * 0.3 * parallax,
        currentPosition.z
      );
      camera.lookAt(currentLook);

      lights.key.position.set(currentLook.x + 6, 12, 8);
      lights.key.target.position.set(currentLook.x, 0, 0);
      lights.greenLight.position.set(currentLook.x - 3, 4.5, 4);
      lights.warmLight.position.set(currentLook.x + 5, 3, 3);
      lights.rimLight.position.set(currentLook.x, 6, -5);
    },
    get progress() { return progress; }
  };
}
