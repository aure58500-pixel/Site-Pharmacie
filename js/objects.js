import * as THREE from 'three';

export const STEP = 14;

function seededRandom(seed = 58500) {
  let value = seed >>> 0;
  return (min = 0, max = 1) => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return min + (value / 4294967296) * (max - min);
  };
}

const random = seededRandom();

function makeLabelTexture(title, subtitle, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#f6faf7';
  context.fillRect(0, 0, 512, 256);
  context.fillStyle = color;
  context.fillRect(0, 0, 512, 58);
  context.fillRect(0, 232, 512, 24);
  context.fillStyle = '#ffffff';
  context.font = '600 28px Arial, sans-serif';
  context.textAlign = 'center';
  context.fillText('PHARMACIE DU PARC', 256, 40);
  context.fillStyle = color;
  context.fillRect(244, 76, 24, 64);
  context.fillRect(224, 96, 64, 24);
  context.fillStyle = '#10372c';
  context.font = '600 32px Arial, sans-serif';
  context.fillText(title, 256, 181);
  context.font = '22px Arial, sans-serif';
  context.fillStyle = '#47685c';
  context.fillText(subtitle, 256, 215);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(.3, 'rgba(114,243,192,.55)');
  gradient.addColorStop(1, 'rgba(114,243,192,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function makeFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  context.fillStyle = '#052c22';
  context.fillRect(0, 0, 512, 512);
  context.strokeStyle = 'rgba(114,243,192,.13)';
  context.lineWidth = 1;
  for (let index = 0; index <= 512; index += 64) {
    context.beginPath(); context.moveTo(index, 0); context.lineTo(index, 512); context.stroke();
    context.beginPath(); context.moveTo(0, index); context.lineTo(512, index); context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(26, 26);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createCross() {
  const arm = 0.5;
  const length = 1.7;
  const shape = new THREE.Shape();
  shape.moveTo(-arm, length); shape.lineTo(arm, length); shape.lineTo(arm, arm); shape.lineTo(length, arm);
  shape.lineTo(length, -arm); shape.lineTo(arm, -arm); shape.lineTo(arm, -length); shape.lineTo(-arm, -length);
  shape.lineTo(-arm, -arm); shape.lineTo(-length, -arm); shape.lineTo(-length, arm); shape.lineTo(-arm, arm); shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.65, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 5 });
  geometry.center();
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x22dc9b, emissive: 0x087d57, emissiveIntensity: 1.1,
    roughness: 0.16, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.08
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;

  const haloMaterial = new THREE.MeshBasicMaterial({ color: 0x8ff0c8, transparent: true, opacity: 0.48 });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.025, 12, 96), haloMaterial);
  const haloTwo = halo.clone();
  haloTwo.scale.setScalar(1.22);
  haloTwo.material = haloMaterial.clone();
  haloTwo.material.opacity = 0.22;

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: 0x72f3c0, transparent: true, opacity: 0.24, depthWrite: false }));
  glow.scale.set(8, 8, 1);
  const group = new THREE.Group();
  group.add(glow, mesh, halo, haloTwo);
  return { group, mesh, material, halo, haloTwo };
}

function halfPillGeometry(radius, height) {
  const points = [new THREE.Vector2(0, 0), new THREE.Vector2(radius, 0), new THREE.Vector2(radius, height)];
  for (let index = 1; index <= 8; index += 1) {
    const angle = (index / 8) * Math.PI / 2;
    points.push(new THREE.Vector2(Math.cos(angle) * radius, height + Math.sin(angle) * radius));
  }
  return new THREE.LatheGeometry(points, 18);
}

function createPill(firstColor, secondColor) {
  const group = new THREE.Group();
  const geometry = halfPillGeometry(0.28, 0.3);
  const first = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: firstColor, roughness: 0.24, clearcoat: 1 }));
  const second = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: secondColor, roughness: 0.24, clearcoat: 1 }));
  second.rotation.x = Math.PI;
  first.castShadow = second.castShadow = true;
  group.add(first, second);
  return group;
}

function createCapsule(color) {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.26, 0.6, 6, 16),
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1, transmission: 0.18, thickness: 0.45 })
  );
  mesh.castShadow = true;
  return mesh;
}

function createTablet(color) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.14, 28),
    new THREE.MeshStandardMaterial({ color, roughness: 0.52 })
  );
  mesh.castShadow = true;
  return mesh;
}

function createBottle(title, subtitle, tint, labelColor, height = 1.3) {
  const group = new THREE.Group();
  const bodyPoints = [
    new THREE.Vector2(0, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.55, 0.06),
    new THREE.Vector2(0.55, height), new THREE.Vector2(0.5, height + 0.12), new THREE.Vector2(0.3, height + 0.24),
    new THREE.Vector2(0.27, height + 0.45), new THREE.Vector2(0.3, height + 0.5)
  ];
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(bodyPoints, 32),
    new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.12, transmission: 0.42, thickness: 0.7, ior: 1.48, clearcoat: 1, transparent: true })
  );
  body.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.3, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xf5f3ed, roughness: 0.3, clearcoat: 0.6 })
  );
  cap.position.y = height + 0.62;
  cap.castShadow = true;
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.565, 0.565, height * 0.62, 32, 1, true, -1.2, 2.4),
    new THREE.MeshStandardMaterial({ map: makeLabelTexture(title, subtitle, labelColor), roughness: 0.58, side: THREE.DoubleSide })
  );
  label.position.y = height * 0.5;
  group.add(body, cap, label);
  return group;
}

function createMortar() {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector2(0, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0.65, 0.1),
    new THREE.Vector2(0.45, 0.35), new THREE.Vector2(0.85, 0.9), new THREE.Vector2(1.15, 1.35),
    new THREE.Vector2(1.2, 1.45), new THREE.Vector2(1.1, 1.45), new THREE.Vector2(0.7, 0.95),
    new THREE.Vector2(0.3, 0.5), new THREE.Vector2(0, 0.45)
  ];
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(points, 40),
    new THREE.MeshPhysicalMaterial({ color: 0xeef7f2, roughness: 0.24, metalness: 0.08, clearcoat: 1, side: THREE.DoubleSide })
  );
  bowl.castShadow = true;
  const pestle = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 1.7, 6, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xd9c9a3, roughness: 0.4, clearcoat: 0.35 })
  );
  pestle.position.set(0.5, 1.5, 0);
  pestle.rotation.z = -0.55;
  pestle.castShadow = true;
  group.add(bowl, pestle);
  return group;
}

function createAsclepiusRod() {
  const group = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xe9d9a6, metalness: 0.78, roughness: 0.24, clearcoat: 0.4 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.3, 18), metal);
  rod.castShadow = true;
  group.add(rod);

  const points = [];
  for (let index = 0; index <= 72; index += 1) {
    const progress = index / 72;
    const y = -1.65 + progress * 3.45;
    const radius = 0.38 * (1 - progress * 0.18);
    points.push(new THREE.Vector3(Math.cos(progress * Math.PI * 6) * radius, y, Math.sin(progress * Math.PI * 6) * radius));
  }
  const snakeMaterial = new THREE.MeshPhysicalMaterial({ color: 0x21d898, emissive: 0x087d57, emissiveIntensity: 0.45, roughness: 0.25, clearcoat: 1 });
  const snake = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 128, 0.072, 10), snakeMaterial);
  snake.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), snakeMaterial);
  head.scale.set(1.2, 0.75, 0.75);
  head.position.copy(points[points.length - 1]).add(new THREE.Vector3(0.1, 0.04, 0));
  group.add(snake, head);
  return group;
}

function createLocationMarker() {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.absarc(0, 0.7, 1.45, Math.PI * 0.08, Math.PI * 0.92, false);
  shape.quadraticCurveTo(-1.35, -0.45, 0, -2.2);
  shape.quadraticCurveTo(1.35, -0.45, 1.45 * Math.cos(Math.PI * 0.08), 0.7 + 1.45 * Math.sin(Math.PI * 0.08));
  const marker = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3 }),
    new THREE.MeshPhysicalMaterial({ color: 0x0c815e, roughness: 0.2, clearcoat: 1, emissive: 0x064f3a, emissiveIntensity: 0.7 })
  );
  marker.geometry.center();
  marker.castShadow = true;
  const center = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.12, 14, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xb7ffe2, emissive: 0x31d99d, emissiveIntensity: 1.3, roughness: 0.16 })
  );
  center.position.z = 0.31;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.8, 1.9, 64),
    new THREE.MeshBasicMaterial({ color: 0x72f3c0, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -2.05;
  group.add(marker, center, ring);
  return { group, ring, marker };
}

function createParticles(count) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = random(-66, 14);
    positions[index * 3 + 1] = random(0, 12);
    positions[index * 3 + 2] = random(-14, 10);
    speeds[index] = random(0.08, 0.3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: 0.24, map: makeGlowTexture(), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xa5f7d5, opacity: 0.68
  }));
  points.frustumCulled = false;
  return { points, positions, speeds, geometry };
}

function createStationDisc(x, color = 0x12c98a) {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(4.7, 5, 0.12, 64),
    new THREE.MeshPhysicalMaterial({ color: 0x073d2f, roughness: 0.28, metalness: 0.35, clearcoat: 0.7 })
  );
  disc.position.set(x, 0.04, 0);
  disc.receiveShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.025, 10, 96),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, 0.13, 0);
  group.add(disc, ring);
  return group;
}

export function createWorld(scene, { reduced = false, quality = 'medium' } = {}) {
  const world = new THREE.Group();
  scene.add(world);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(125, 72),
    new THREE.MeshStandardMaterial({ map: makeFloorTexture(), color: 0xffffff, roughness: 0.25, metalness: 0.45 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(-STEP * 2, -0.05, 0);
  floor.receiveShadow = true;
  world.add(floor);
  for (let station = 0; station < 5; station += 1) world.add(createStationDisc(-STEP * station + (station === 0 ? 2.2 : 0), station === 4 ? 0xf4c96b : 0x12c98a));

  const cross = createCross();
  cross.group.position.set(2.2, 2.4, 0);
  world.add(cross.group);
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 2.15, 0.26, 56),
    new THREE.MeshPhysicalMaterial({ color: 0xeafaf3, roughness: 0.16, clearcoat: 1 })
  );
  pedestal.position.set(2.2, 0.2, 0);
  pedestal.receiveShadow = true;
  world.add(pedestal);

  const floaters = [];
  const palette = [0x12c98a, 0xffffff, 0xf4c96b, 0x77baff, 0xff91a5, 0x8ff0c8];
  const count = quality === 'low' ? 16 : 24;
  for (let index = 0; index < count; index += 1) {
    const kind = index % 3;
    let item;
    if (kind === 0) item = createPill(palette[index % palette.length], palette[(index + 2) % palette.length]);
    else if (kind === 1) item = createCapsule(palette[(index + 1) % palette.length]);
    else item = createTablet(palette[(index + 3) % palette.length]);
    const angle = random(0, Math.PI * 2);
    const radius = random(1.25, 5.1);
    item.position.set(-STEP + Math.cos(angle) * radius, 2.65 + random(-2, 2.7), Math.sin(angle) * radius * 0.7 - 0.8);
    item.rotation.set(random(0, 6), random(0, 6), random(0, 6));
    item.scale.setScalar(random(0.8, 1.42));
    item.userData = { base: item.position.y, phase: random(0, Math.PI * 2), rotation: new THREE.Vector3(random(-0.45, 0.45), random(-0.45, 0.45), random(-0.45, 0.45)) };
    floaters.push(item);
    world.add(item);
  }

  const bottleSpecs = [
    ['Soin', 'Sélection officinale', 0xc67b26, '#0b6b4f', 1.4],
    ['Vitalité', 'Conseil personnalisé', 0x2a9d6b, '#0f8f68', 1.1],
    ['Équilibre', 'Usage quotidien', 0xc67b26, '#3277a8', 1.55],
    ['Confort', 'Demandez conseil', 0x2f6bd1, '#0b6b4f', 1.25],
    ['Bien-être', 'Choix de l’équipe', 0x2a9d6b, '#9d7415', 1.0]
  ];
  const bottles = bottleSpecs.map((spec, index) => {
    const bottle = createBottle(...spec);
    bottle.position.set(-STEP * 2 + (index - 2) * 2.05, 0.27, (index % 2) * -1.05);
    bottle.rotation.y = -0.22 + index * 0.11;
    bottle.userData = { phase: index * 0.9 };
    world.add(bottle);
    return bottle;
  });
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.24, 3.8),
    new THREE.MeshPhysicalMaterial({ color: 0xe8f6f0, roughness: 0.2, clearcoat: 1 })
  );
  shelf.position.set(-STEP * 2, 0.18, -0.45);
  shelf.receiveShadow = true;
  world.add(shelf);

  const asclepius = createAsclepiusRod();
  asclepius.position.set(-STEP * 3 - 1.7, 2.45, 0);
  world.add(asclepius);
  const mortar = createMortar();
  mortar.position.set(-STEP * 3 + 2.35, 0.16, 0.25);
  mortar.scale.setScalar(1.13);
  world.add(mortar);

  const location = createLocationMarker();
  location.group.position.set(-STEP * 4, 2.65, 0);
  world.add(location.group);
  const locationGlow = new THREE.PointLight(0x72f3c0, 22, 10, 2);
  locationGlow.position.set(-STEP * 4, 3, 1.5);
  world.add(locationGlow);

  const particleCount = quality === 'high' ? 520 : quality === 'medium' ? 340 : 160;
  const particles = createParticles(particleCount);
  world.add(particles.points);

  const state = { hover: false, tiltX: 0, tiltY: 0, targetTiltX: 0, targetTiltY: 0, reduced };

  function update(time, delta) {
    const motion = state.reduced ? 0 : 1;
    state.tiltX += (state.targetTiltX - state.tiltX) * Math.min(1, delta * 5);
    state.tiltY += (state.targetTiltY - state.tiltY) * Math.min(1, delta * 5);
    cross.mesh.rotation.y = time * 0.45 * motion + state.tiltY;
    cross.mesh.rotation.x = Math.sin(time * 0.6) * 0.1 * motion + state.tiltX;
    cross.group.position.y = 2.4 + Math.sin(time * 1.05) * 0.13 * motion;
    cross.material.emissiveIntensity = (state.hover ? 1.7 : 1.1) + Math.sin(time * 2) * 0.12 * motion;
    cross.halo.rotation.x = time * 0.35 * motion;
    cross.halo.rotation.y = time * 0.22 * motion;
    cross.haloTwo.rotation.x = -time * 0.26 * motion;
    cross.haloTwo.rotation.z = time * 0.3 * motion;

    floaters.forEach((item) => {
      const data = item.userData;
      item.position.y = data.base + Math.sin(time * 0.85 + data.phase) * 0.32 * motion;
      item.rotation.x += data.rotation.x * delta * motion;
      item.rotation.y += data.rotation.y * delta * motion;
      item.rotation.z += data.rotation.z * delta * motion;
    });

    bottles.forEach((bottle) => {
      bottle.position.y = 0.27 + Math.max(0, Math.sin(time * 0.75 + bottle.userData.phase)) * 0.1 * motion;
    });
    asclepius.rotation.y = time * 0.48 * motion;
    asclepius.position.y = 2.45 + Math.sin(time * 0.8) * 0.1 * motion;
    mortar.rotation.y = -time * 0.17 * motion;
    location.group.rotation.y = Math.sin(time * 0.45) * 0.15 * motion;
    location.group.position.y = 2.65 + Math.sin(time * 0.9) * 0.12 * motion;
    location.ring.scale.setScalar(1 + Math.sin(time * 1.2) * 0.08 * motion);
    location.ring.material.opacity = 0.3 + Math.sin(time * 1.2) * 0.1 * motion;

    if (!state.reduced) {
      for (let index = 0; index < particles.speeds.length; index += 1) {
        particles.positions[index * 3 + 1] += particles.speeds[index] * delta;
        if (particles.positions[index * 3 + 1] > 12) particles.positions[index * 3 + 1] = 0;
      }
      particles.geometry.attributes.position.needsUpdate = true;
    }
  }

  return { group: world, cross, state, update };
}
