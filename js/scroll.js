import * as THREE from 'three';
import { STEP } from './objects.js';

// Un point de vue par section (data-scene 0 a 4) : position camera et cible.
const KEYS = [
  { pos: [-0.6, 2.8, 9.5], look: [0.4, 2.2, 0] },
  { pos: [-STEP - 2, 3.4, 10], look: [-STEP - 1.5, 2.4, 0] },
  { pos: [-STEP * 2, 3.2, 10.5], look: [-STEP * 2 - 0.5, 1.8, 0] },
  { pos: [-STEP * 3 - 0.5, 3.2, 10.5], look: [-STEP * 3 - 0.5, 2.2, 0] },
  { pos: [7, 5.2, 12], look: [-0.5, 2, 0] }
];

const smooth = (t) => t * t * (3 - 2 * t);

/** Camera guidee par le defilement, parallaxe souris et inclinaison de la croix au survol. */
export function createScrollRig({ camera, lights, world, canvasHost, reduced }) {
  const sections = [...document.querySelectorAll('[data-scene]')];
  const keys = KEYS.map((k) => ({ pos: new THREE.Vector3(...k.pos), look: new THREE.Vector3(...k.look) }));

  const curPos = keys[0].pos.clone();
  const curLook = keys[0].look.clone();
  const wantPos = new THREE.Vector3();
  const wantLook = new THREE.Vector3();
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let tops = [];
  let progress = 0;

  function measure() {
    tops = sections.map((s) => s.getBoundingClientRect().top + window.scrollY);
  }

  function computeProgress() {
    if (!tops.length) return 0;
    const y = window.scrollY + window.innerHeight * 0.5;
    let i = 0;
    for (let k = 0; k < tops.length; k++) if (y >= tops[k]) i = k;
    const end = i + 1 < tops.length ? tops[i + 1] : document.documentElement.scrollHeight;
    const span = Math.max(1, end - tops[i]);
    return i + Math.min(1, Math.max(0, (y - tops[i]) / span));
  }

  function target(p) {
    const i = Math.min(keys.length - 1, Math.floor(p));
    const j = Math.min(keys.length - 1, i + 1);
    const f = smooth(p - i);
    wantPos.lerpVectors(keys[i].pos, keys[j].pos, f);
    wantLook.lerpVectors(keys[i].look, keys[j].look, f);
    // Ecrans etroits : on recule la camera
    if (camera.aspect < 1) {
      const k = 1 + (1 - camera.aspect) * 0.9;
      wantPos.z *= k;
      wantPos.y += (k - 1) * 1.5;
    }
  }

  function onPointerMove(e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (e.pointerType === 'touch') return;
    ndc.set(mouse.x, -mouse.y);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(world.cross.mesh, false).length > 0;
    world.state.hover = hit;
    world.state.targetTiltY = hit ? mouse.x * 0.8 : 0;
    world.state.targetTiltX = hit ? mouse.y * 0.6 : 0;
    if (canvasHost) canvasHost.style.cursor = '';
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
  progress = computeProgress();
  target(progress);
  curPos.copy(wantPos);
  curLook.copy(wantLook);

  return {
    measure,
    update(t, dt) {
      progress = computeProgress();
      target(progress);
      const k = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
      curPos.lerp(wantPos, k);
      curLook.lerp(wantLook, k);

      mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3);
      mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);
      const par = reduced ? 0 : 1;

      camera.position.set(
        curPos.x + mouse.sx * 0.6 * par,
        curPos.y - mouse.sy * 0.35 * par,
        curPos.z
      );
      camera.lookAt(curLook);

      // Les lumieres suivent la zone regardee (ombres nettes)
      lights.key.position.set(curLook.x + 6, 12, 8);
      lights.key.target.position.set(curLook.x, 0, 0);
      lights.greenLight.position.set(curLook.x - 3, 4, 4);
      lights.warmLight.position.set(curLook.x + 5, 3, 3);
    },
    get progress() { return progress; }
  };
}
