import * as THREE from 'three';

export function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

function detectQuality(reduced) {
  if (reduced) return 'low';
  const memory = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const compact = window.innerWidth < 720;
  return compact || memory <= 2 || cores <= 2 ? 'low' : memory >= 8 && cores >= 6 ? 'high' : 'medium';
}

export async function createScene(canvas, { reduced = false } = {}) {
  if (!hasWebGL()) throw new Error('WebGL indisponible');

  const quality = detectQuality(reduced);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality !== 'low',
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const background = new THREE.Color(0x031d17);
  renderer.setClearColor(background, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(background, 0.027);

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 140);
  camera.position.set(0, 2.6, 10);

  try {
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = environment.texture;
    pmrem.dispose();
  } catch (error) {
    console.warn('Environnement de reflets indisponible', error);
  }

  const hemi = new THREE.HemisphereLight(0xd7fff0, 0x02110d, 1.1);
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.castShadow = quality !== 'low';
  key.shadow.mapSize.set(quality === 'high' ? 1536 : 1024, quality === 'high' ? 1536 : 1024);
  key.shadow.camera.left = -13;
  key.shadow.camera.right = 13;
  key.shadow.camera.top = 13;
  key.shadow.camera.bottom = -13;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 55;
  key.shadow.bias = -0.0004;

  const greenLight = new THREE.PointLight(0x30f5a6, 55, 24, 2);
  const warmLight = new THREE.PointLight(0xffcc70, 20, 20, 2);
  const rimLight = new THREE.PointLight(0x64a6ff, 16, 18, 2);
  scene.add(hemi, key, key.target, greenLight, warmLight, rimLight);
  const lights = { hemi, key, greenLight, warmLight, rimLight };

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatioLimit = quality === 'high' ? 1.75 : quality === 'medium' ? 1.5 : 1.15;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioLimit));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const clock = new THREE.Clock();
  const callbacks = [];
  let running = false;
  let frameId = 0;

  function frame() {
    if (!running) return;
    frameId = requestAnimationFrame(frame);
    const delta = Math.min(clock.getDelta(), 0.05);
    callbacks.forEach((callback) => callback(clock.elapsedTime, delta));
    renderer.render(scene, camera);
  }

  return {
    renderer, scene, camera, lights, quality,
    onFrame(callback) { callbacks.push(callback); },
    start() {
      if (running) return;
      running = true;
      clock.getDelta();
      frameId = requestAnimationFrame(frame);
    },
    stop() { running = false; cancelAnimationFrame(frameId); },
    renderOnce() { renderer.render(scene, camera); },
    dispose() { this.stop(); window.removeEventListener('resize', resize); renderer.dispose(); },
    get running() { return running; }
  };
}
