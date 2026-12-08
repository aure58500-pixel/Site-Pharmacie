import * as THREE from 'three';

/** Detecte la disponibilite de WebGL sans lever d'exception. */
export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

/** Cree le renderer, la scene, la camera et les lumieres. */
export async function createScene(canvas) {
  if (!hasWebGL()) throw new Error('WebGL indisponible');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const bg = new THREE.Color(0x04251d);
  renderer.setClearColor(bg, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(bg, 14, 48);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
  camera.position.set(0, 2, 9);

  // Environnement pour les reflets (facultatif)
  try {
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  } catch (e) {
    console.warn('Environnement de reflets indisponible', e);
  }

  // Lumieres
  const hemi = new THREE.HemisphereLight(0xcffff0, 0x06382b, 0.9);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -14;
  key.shadow.camera.right = 14;
  key.shadow.camera.top = 14;
  key.shadow.camera.bottom = -14;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 50;
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);

  const greenLight = new THREE.PointLight(0x3dffb0, 40, 22, 2);
  const warmLight = new THREE.PointLight(0xffc857, 18, 22, 2);
  scene.add(greenLight, warmLight);

  const lights = { hemi, key, greenLight, warmLight };

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // Boucle de rendu
  const clock = new THREE.Clock();
  const callbacks = [];
  let running = false;
  let raf = 0;

  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    for (const cb of callbacks) cb(t, dt);
    renderer.render(scene, camera);
  }

  return {
    THREE, renderer, scene, camera, lights,
    onFrame(cb) { callbacks.push(cb); },
    start() {
      if (running) return;
      running = true;
      clock.getDelta();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    renderOnce() { renderer.render(scene, camera); },
    get running() { return running; }
  };
}
