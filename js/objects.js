import * as THREE from 'three';

export const STEP = 14; // distance entre les stations sur l'axe X (negatif)

const rand = (a, b) => a + Math.random() * (b - a);

function makeLabelTexture(title, sub, color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 70);
  g.fillRect(0, 226, 512, 30);
  g.fillStyle = '#ffffff';
  g.font = 'bold 40px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText('PHARMACIE DU PARC', 256, 50);
  // croix
  g.fillStyle = color;
  g.fillRect(244, 80, 24, 64);
  g.fillRect(224, 100, 64, 24);
  g.fillStyle = '#10372c';
  g.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  g.fillText(title, 256, 180);
  g.font = '24px "Segoe UI", Arial, sans-serif';
  g.fillText(sub, 256, 210);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(160,255,215,0.5)');
  grad.addColorStop(1, 'rgba(160,255,215,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#06382b';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(143,240,200,0.18)';
  g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Croix de pharmacie extrudee, verte et lumineuse. */
function createCross() {
  const a = 0.5; // demi-largeur du bras
  const l = 1.7; // demi-longueur
  const s = new THREE.Shape();
  s.moveTo(-a, l); s.lineTo(a, l); s.lineTo(a, a); s.lineTo(l, a); s.lineTo(l, -a);
  s.lineTo(a, -a); s.lineTo(a, -l); s.lineTo(-a, -l); s.lineTo(-a, -a); s.lineTo(-l, -a);
  s.lineTo(-l, a); s.lineTo(-a, a); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.6, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 6, curveSegments: 8
  });
  geo.center();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x12c98a, emissive: 0x0b8f62, emissiveIntensity: 0.9,
    roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.025, 12, 128),
    new THREE.MeshBasicMaterial({ color: 0x8ff0c8, transparent: true, opacity: 0.6 })
  );
  const halo2 = halo.clone();
  halo2.scale.setScalar(1.18);
  halo2.material = halo.material.clone();
  halo2.material.opacity = 0.3;

  const group = new THREE.Group();
  group.add(mesh, halo, halo2);
  return { group, mesh, mat, halo, halo2 };
}

/** Demi-pilule (profil de revolution). */
function halfPillGeometry(r, h) {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r, 0), new THREE.Vector2(r, h)];
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * Math.PI / 2;
    pts.push(new THREE.Vector2(Math.cos(a) * r, h + Math.sin(a) * r));
  }
  return new THREE.LatheGeometry(pts, 24);
}

function createPill(c1, c2) {
  const g = new THREE.Group();
  const geo = halfPillGeometry(0.28, 0.3);
  const m1 = new THREE.MeshPhysicalMaterial({ color: c1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 });
  const m2 = new THREE.MeshPhysicalMaterial({ color: c2, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 });
  const a = new THREE.Mesh(geo, m1);
  const b = new THREE.Mesh(geo, m2);
  b.rotation.x = Math.PI;
  a.castShadow = b.castShadow = true;
  g.add(a, b);
  return g;
}

function createCapsuleSolid(color) {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.26, 0.6, 8, 20),
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, clearcoat: 1, transmission: 0.35, thickness: 0.6, ior: 1.4 })
  );
  mesh.castShadow = true;
  return mesh;
}

function createTablet(color) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 0.14, 40),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  );
  mesh.castShadow = true;
  return mesh;
}

/** Flacon de medicament avec etiquette. */
function createBottle(title, sub, tint, labelColor, h = 1.3) {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: tint, roughness: 0.1, metalness: 0, transmission: 0.55, thickness: 0.8,
    ior: 1.5, clearcoat: 1, transparent: true
  });
  const pts = [
    new THREE.Vector2(0, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0.55, 0.06),
    new THREE.Vector2(0.55, h), new THREE.Vector2(0.5, h + 0.12), new THREE.Vector2(0.3, h + 0.24),
    new THREE.Vector2(0.27, h + 0.45), new THREE.Vector2(0.3, h + 0.5)
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), glass);
  body.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.3, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 })
  );
  cap.position.y = h + 0.62;
  cap.castShadow = true;
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.565, 0.565, h * 0.62, 40, 1, true, -1.2, 2.4),
    new THREE.MeshStandardMaterial({ map: makeLabelTexture(title, sub, labelColor), roughness: 0.6, side: THREE.DoubleSide })
  );
  label.position.y = h * 0.5;
  g.add(body, cap, label);
  return g;
}

/** Mortier et pilon. */
function createMortar() {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0, 0), new THREE.Vector2(0.6, 0), new THREE.Vector2(0.65, 0.1),
    new THREE.Vector2(0.45, 0.35), new THREE.Vector2(0.85, 0.9), new THREE.Vector2(1.15, 1.35),
    new THREE.Vector2(1.2, 1.45), new THREE.Vector2(1.1, 1.45), new THREE.Vector2(0.7, 0.95),
    new THREE.Vector2(0.3, 0.5), new THREE.Vector2(0, 0.45)
  ];
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xf2f7f4, roughness: 0.25, metalness: 0.1, clearcoat: 1, side: THREE.DoubleSide })
  );
  bowl.castShadow = true;
  const pestle = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.16, 1.7, 8, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xd9c9a3, roughness: 0.4, clearcoat: 0.4 })
  );
  pestle.position.set(0.5, 1.5, 0);
  pestle.rotation.z = -0.55;
  pestle.castShadow = true;
  g.add(bowl, pestle);
  return g;
}

/** Baton d'Asclepios : baton, serpent en helice et ailes. */
function createCaduceus() {
  const g = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xe9d9a6, metalness: 0.9, roughness: 0.2, clearcoat: 0.5 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 20), metal);
  rod.castShadow = true;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), metal);
  ball.position.y = 2.2;
  g.add(rod, ball);

  const mkSnake = (phase) => {
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const y = -1.7 + t * 3.4;
      const r = 0.34 * (1 - 0.15 * t);
      pts.push(new THREE.Vector3(Math.cos(t * Math.PI * 5 + phase) * r, y, Math.sin(t * Math.PI * 5 + phase) * r));
    }
    const m = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.065, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x12c98a, emissive: 0x0b8f62, emissiveIntensity: 0.5, roughness: 0.25, clearcoat: 1 })
    );
    m.castShadow = true;
    return m;
  };
  g.add(mkSnake(0), mkSnake(Math.PI));

  // Ailes
  const wing = new THREE.Shape();
  wing.moveTo(0, 0);
  wing.quadraticCurveTo(0.9, 0.7, 1.9, 0.5);
  wing.quadraticCurveTo(1.5, 0.3, 1.7, 0.1);
  wing.quadraticCurveTo(1.3, 0.05, 1.4, -0.15);
  wing.quadraticCurveTo(0.8, -0.1, 0, -0.1);
  const wGeo = new THREE.ExtrudeGeometry(wing, { depth: 0.05, bevelEnabled: false });
  const wl = new THREE.Mesh(wGeo, metal);
  wl.position.set(0.1, 1.9, 0);
  wl.castShadow = true;
  const wr = wl.clone();
  wr.scale.x = -1;
  wr.position.x = -0.1;
  g.add(wl, wr);
  return g;
}

function createParticles(count) {
  const pos = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-62, 14);
    pos[i * 3 + 1] = rand(0, 12);
    pos[i * 3 + 2] = rand(-14, 10);
    speeds[i] = rand(0.1, 0.4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.28, map: makeGlowTexture(), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0x9ffbd6, opacity: 0.8
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, pos, speeds, geo };
}

/** Construit tout le monde 3D et retourne un objet avec update(t, dt). */
export function createWorld(scene) {
  const world = new THREE.Group();
  scene.add(world);

  // Sol brillant
  const floorTex = makeFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(120, 64),
    new THREE.MeshStandardMaterial({ map: floorTex, color: 0xffffff, roughness: 0.22, metalness: 0.55 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(-STEP * 1.5, 0, 0);
  floor.receiveShadow = true;
  world.add(floor);

  // Station 0 : croix
  const cross = createCross();
  cross.group.position.set(2.2, 2.3, 0);
  world.add(cross.group);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 2.1, 0.25, 64),
    new THREE.MeshPhysicalMaterial({ color: 0xeafaf3, roughness: 0.15, clearcoat: 1 })
  );
  pedestal.position.set(2.2, 0.125, 0);
  pedestal.receiveShadow = true;
  world.add(pedestal);

  // Station 1 : pilules et capsules
  const floaters = [];
  const palette = [0x12c98a, 0xffffff, 0xffc857, 0x6fd3ff, 0xff8fa3, 0x8ff0c8];
  const pillCenter = new THREE.Vector3(-STEP, 2.6, 0);
  for (let i = 0; i < 26; i++) {
    const kind = i % 3;
    let m;
    if (kind === 0) m = createPill(palette[i % 6], palette[(i + 2) % 6]);
    else if (kind === 1) m = createCapsuleSolid(palette[(i + 1) % 6]);
    else m = createTablet(palette[(i + 3) % 6]);
    const ang = Math.random() * Math.PI * 2;
    const rad = rand(1.2, 5.5);
    m.position.set(pillCenter.x + Math.cos(ang) * rad, pillCenter.y + rand(-2, 2.8), pillCenter.z + Math.sin(ang) * rad * 0.7 - 1);
    m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    m.scale.setScalar(rand(0.8, 1.5));
    m.userData = { base: m.position.y, phase: rand(0, 6.28), rot: new THREE.Vector3(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5)) };
    floaters.push(m);
    world.add(m);
  }

  // Station 2 : flacons
  const bottles = [];
  const specs = [
    ['Vitamine C', '500 mg · 30 comprimés', 0xc77a1c, '#0b6b4f', 1.4],
    ['Magnésium', 'Fatigue · 60 gélules', 0x2a9d6b, '#0f8f68', 1.1],
    ['Omega 3', 'Cœur · 90 capsules', 0xc77a1c, '#1f6fa8', 1.6],
    ['Sirop', 'Toux sèche · 150 ml', 0x2f6bd1, '#0b6b4f', 1.25],
    ['Zinc', 'Défenses · 45 gélules', 0x2a9d6b, '#b8860b', 1.0]
  ];
  specs.forEach((s, i) => {
    const b = createBottle(s[0], s[1], s[2], s[3], s[4]);
    b.position.set(-STEP * 2 + (i - 2) * 2.1, 0.25, (i % 2) * -1.1);
    b.rotation.y = -0.2 + i * 0.1;
    b.userData = { phase: i * 0.9 };
    bottles.push(b);
    world.add(b);
  });
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(12, 0.25, 4),
    new THREE.MeshPhysicalMaterial({ color: 0xeafaf3, roughness: 0.2, clearcoat: 1 })
  );
  shelf.position.set(-STEP * 2, 0.125, -0.5);
  shelf.receiveShadow = true;
  world.add(shelf);

  // Station 3 : caducee et mortier
  const caduceus = createCaduceus();
  caduceus.position.set(-STEP * 3 - 1.8, 2.6, 0);
  world.add(caduceus);
  const mortar = createMortar();
  mortar.position.set(-STEP * 3 + 2.4, 0.1, 0.3);
  mortar.scale.setScalar(1.15);
  world.add(mortar);

  // Particules
  const particles = createParticles(window.innerWidth < 700 ? 250 : 600);
  world.add(particles.points);

  // Etat de survol
  const state = { hover: false, tiltX: 0, tiltY: 0, targetTiltX: 0, targetTiltY: 0, reduced: false };

  function update(t, dt) {
    const speed = state.reduced ? 0.15 : 1;

    // Croix
    state.tiltX += (state.targetTiltX - state.tiltX) * Math.min(1, dt * 5);
    state.tiltY += (state.targetTiltY - state.tiltY) * Math.min(1, dt * 5);
    cross.mesh.rotation.y = t * 0.5 * speed + state.tiltY;
    cross.mesh.rotation.x = Math.sin(t * 0.6) * 0.12 * speed + state.tiltX;
    cross.group.position.y = 2.3 + Math.sin(t * 1.1) * 0.15 * speed;
    cross.mat.emissiveIntensity = (state.hover ? 1.5 : 0.9) + Math.sin(t * 2) * 0.15 * speed;
    cross.halo.rotation.x = t * 0.4 * speed;
    cross.halo.rotation.y = t * 0.25 * speed;
    cross.halo2.rotation.x = -t * 0.3 * speed;
    cross.halo2.rotation.z = t * 0.35 * speed;

    // Pilules
    for (const f of floaters) {
      const d = f.userData;
      f.position.y = d.base + Math.sin(t * 0.9 + d.phase) * 0.35 * speed;
      f.rotation.x += d.rot.x * dt * speed;
      f.rotation.y += d.rot.y * dt * speed;
      f.rotation.z += d.rot.z * dt * speed;
    }

    // Flacons
    for (const b of bottles) {
      b.position.y = 0.25 + Math.max(0, Math.sin(t * 0.8 + b.userData.phase)) * 0.12 * speed;
    }

    // Caducee et mortier
    caduceus.rotation.y = t * 0.6 * speed;
    caduceus.position.y = 2.6 + Math.sin(t * 0.9) * 0.12 * speed;
    mortar.rotation.y = -t * 0.2 * speed;

    // Particules
    const p = particles.pos;
    for (let i = 0; i < particles.speeds.length; i++) {
      p[i * 3 + 1] += particles.speeds[i] * dt * speed;
      if (p[i * 3 + 1] > 12) p[i * 3 + 1] = 0;
    }
    particles.geo.attributes.position.needsUpdate = true;
  }

  return { group: world, cross, state, update };
}
