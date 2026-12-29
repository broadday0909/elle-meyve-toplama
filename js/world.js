import * as THREE from '../vendor/three.module.min.js';

export const WORLD_SIZE = 220;
export const WORLD_HALF = WORLD_SIZE / 2;
export const PLAY_RADIUS = 96;

export const MARKET_POS = new THREE.Vector3(0, 0, -9);
export const POND_POS = { x: -34, z: 32, r: 17 };
export const WATER_LEVEL = -0.35;

export const FRUIT_DEFS = {
  apple: {
    id: 'apple',
    name: 'Elma',
    emoji: '🍎',
    value: 10,
    color: 0xe53935,
    emissive: 0x3b0808,
    radius: 0.36,
    scaleY: 0.94,
    respawn: 14,
  },
  pear: {
    id: 'pear',
    name: 'Armut',
    emoji: '🍐',
    value: 15,
    color: 0x9ccc65,
    emissive: 0x26380d,
    radius: 0.34,
    scaleY: 1.24,
    respawn: 16,
  },
  orange: {
    id: 'orange',
    name: 'Portakal',
    emoji: '🍊',
    value: 20,
    color: 0xff8f00,
    emissive: 0x452200,
    radius: 0.37,
    scaleY: 0.97,
    respawn: 18,
  },
  peach: {
    id: 'peach',
    name: 'Şeftali',
    emoji: '🍑',
    value: 25,
    color: 0xff8a80,
    emissive: 0x4a1d19,
    radius: 0.37,
    scaleY: 0.96,
    respawn: 20,
  },
  strawberry: {
    id: 'strawberry',
    name: 'Çilek',
    emoji: '🍓',
    value: 30,
    color: 0xd81b60,
    emissive: 0x4a0820,
    radius: 0.27,
    scaleY: 1.18,
    respawn: 15,
  },
  golden: {
    id: 'golden',
    name: 'Altın Elma',
    emoji: '🌟',
    value: 100,
    color: 0xffd54f,
    emissive: 0x9e6a00,
    radius: 0.43,
    scaleY: 1.0,
    respawn: 32,
  },
};

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getTerrainHeight(x, z) {
  // Flat cozy village plaza in center
  const distCenter = Math.hypot(x, z);
  const plazaBlend = Math.min(1, Math.max(0, (distCenter - 15) / 14));

  let h =
    Math.sin(x * 0.045) * Math.cos(z * 0.042) * 2.1 +
    Math.sin(x * 0.09 + 1.3) * Math.sin(z * 0.08 - 0.7) * 0.75;

  // Golden Peak hill in the East
  const distGold = Math.hypot(x - 62, z + 6);
  const goldHill = Math.max(0, 1 - distGold / 34);
  h += goldHill * goldHill * 7.8;

  // Peach Ridge gentle rise in the North
  const distPeach = Math.hypot(x - 8, z + 56);
  const peachHill = Math.max(0, 1 - distPeach / 38);
  h += peachHill * peachHill * 4.2;

  h *= plazaBlend;

  // Pond basin in SW
  const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
  if (distPond < POND_POS.r + 7) {
    const t = Math.max(0, 1 - distPond / (POND_POS.r + 5));
    const smooth = t * t * (3 - 2 * t);
    h = h * (1 - smooth) - 2.35 * smooth;
  }

  // Natural rim mountains outside play radius
  if (distCenter > PLAY_RADIUS - 4) {
    const rim = (distCenter - (PLAY_RADIUS - 4)) / 22;
    h += rim * rim * 12;
  }

  return h;
}

export function getZoneName(x, z) {
  if (Math.hypot(x, z) < 20) return '🏡 Köy Meydanı';
  if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 6) return '💧 Zümrüt Gölet';
  if (Math.hypot(x - 62, z + 6) < 30) return '🌟 Altın Zirve';
  if (z < -26) return '🍑 Şeftali Tepesi';
  if (x < -16 && z < 16) return '🍎 Elma Korusu';
  if (z > 20 && x > -12) return '🍊 Narenciye Vadisi';
  return '🌿 Yeşil Çayır';
}

function isOnPath(x, z) {
  // Cross-shaped dirt paths radiating from the village square
  const mainNS = Math.abs(x) < 2.8 && z > -64 && z < 60;
  const mainEW = Math.abs(z + 2) < 2.8 && x > -62 && x < 62;
  const plaza = Math.hypot(x, z + 2) < 11.5;
  return mainNS || mainEW || plaza;
}

function makeFruitMesh(def) {
  const group = new THREE.Group();

  const bodyGeo = new THREE.SphereGeometry(def.radius, 12, 10);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: def.color,
    emissive: def.emissive,
    emissiveIntensity: def.id === 'golden' ? 0.65 : 0.12,
    roughness: def.id === 'golden' ? 0.2 : 0.35,
    metalness: def.id === 'golden' ? 0.72 : 0.05,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(1, def.scaleY, 1);
  body.castShadow = true;
  group.add(body);

  // Tiny stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.22, 6),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 })
  );
  stem.position.y = def.radius * def.scaleY + 0.06;
  stem.rotation.z = 0.18;
  group.add(stem);

  // Tiny leaf
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7 })
  );
  leaf.scale.set(1.4, 0.35, 0.8);
  leaf.position.set(0.11, def.radius * def.scaleY + 0.08, 0);
  leaf.rotation.z = 0.45;
  group.add(leaf);

  // Golden glow halo
  if (def.id === 'golden') {
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius * 1.48, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    group.add(halo);
  }

  return group;
}

function makeTree({ x, z, y, scale, foliageColor, fruitType, rand, colliders, fruits }) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const trunkH = 3.2 * scale;
  const trunkR = 0.38 * scale;

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkR * 0.72, trunkR * 1.15, trunkH, 8),
    new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.95 })
  );
  trunk.position.y = trunkH / 2 - 0.1;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Layered fluffy canopy
  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.82,
    flatShading: true,
  });

  const crownOffsets = [
    [0, trunkH + 1.05 * scale, 0, 2.15 * scale],
    [1.15 * scale, trunkH + 0.45 * scale, 0.7 * scale, 1.45 * scale],
    [-1.15 * scale, trunkH + 0.5 * scale, -0.55 * scale, 1.5 * scale],
    [0.35 * scale, trunkH + 0.35 * scale, -1.1 * scale, 1.4 * scale],
    [-0.45 * scale, trunkH + 0.4 * scale, 1.1 * scale, 1.38 * scale],
  ];

  crownOffsets.forEach(([ox, oy, oz, r]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    puff.position.set(ox, oy, oz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  colliders.push({ x, z, r: trunkR * 1.45 });

  // Hanging fruits on reachable outer branches
  if (fruitType) {
    const def = FRUIT_DEFS[fruitType];
    const count = fruitType === 'golden' ? 2 : 3 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + rand() * 0.7;
      const dist = (1.65 + rand() * 0.72) * scale;
      const fy = 2.0 + rand() * 1.65 * Math.min(scale, 1.15);

      const mesh = makeFruitMesh(def);
      const localPos = new THREE.Vector3(Math.cos(ang) * dist, fy, Math.sin(ang) * dist);
      mesh.position.copy(localPos);
      tree.add(mesh);

      const worldPos = new THREE.Vector3(x + localPos.x, y + localPos.y, z + localPos.z);
      fruits.push({
        type: fruitType,
        def,
        mesh,
        tree,
        baseLocal: localPos.clone(),
        worldPos,
        picked: false,
        respawnTimer: 0,
        swayPhase: rand() * Math.PI * 2,
      });
    }
  }

  return tree;
}

function makeStrawberryBush({ x, z, y, rand, fruits }) {
  const bush = new THREE.Group();
  bush.position.set(x, y, z);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2e7d32,
    roughness: 0.85,
    flatShading: true,
  });

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + rand() * 0.5;
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62 + rand() * 0.2, 0), leafMat);
    blob.position.set(Math.cos(ang) * 0.35, 0.38, Math.sin(ang) * 0.35);
    blob.scale.set(1.1, 0.72, 1.1);
    blob.castShadow = true;
    blob.receiveShadow = true;
    bush.add(blob);
  }

  const def = FRUIT_DEFS.strawberry;
  const count = 3;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + rand() * 0.6;
    const r = 0.65 + rand() * 0.22;
    const localPos = new THREE.Vector3(Math.cos(ang) * r, 0.62 + rand() * 0.16, Math.sin(ang) * r);
    const mesh = makeFruitMesh(def);
    mesh.position.copy(localPos);
    bush.add(mesh);

    fruits.push({
      type: 'strawberry',
      def,
      mesh,
      tree: bush,
      baseLocal: localPos.clone(),
      worldPos: new THREE.Vector3(x + localPos.x, y + localPos.y, z + localPos.z),
      picked: false,
      respawnTimer: 0,
      swayPhase: rand() * Math.PI * 2,
    });
  }

  return bush;
}

function makePineTree(x, z, y, scale) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.44 * scale, 2.2 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 })
  );
  trunk.position.y = 1.1 * scale;
  g.add(trunk);

  const mat = new THREE.MeshStandardMaterial({ color: 0x22552b, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry((2.4 - i * 0.55) * scale, 3.2 * scale, 7), mat);
    cone.position.y = (2.8 + i * 1.9) * scale;
    g.add(cone);
  }
  return g;
}

function makeMarketStand(scene, colliders) {
  const g = new THREE.Group();
  const y = getTerrainHeight(MARKET_POS.x, MARKET_POS.z);
  MARKET_POS.y = y;
  g.position.set(MARKET_POS.x, y, MARKET_POS.z);

  const woodDark = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.9 });
  const woodLight = new THREE.MeshStandardMaterial({ color: 0xa1887f, roughness: 0.85 });

  // Counter base
  const counter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.35, 2.2), woodDark);
  counter.position.set(0, 0.675, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const top = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.18, 2.5), woodLight);
  top.position.set(0, 1.42, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Corner posts
  [[-2.85, -0.9], [2.85, -0.9], [-2.85, 0.9], [2.85, 0.9]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), woodDark);
    post.position.set(px, 1.8, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Striped awning
  const stripeCount = 6;
  const stripeW = 6.8 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xd93829 : 0xfff8e1,
      roughness: 0.7,
    });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(stripeW, 0.14, 3.1), mat);
    stripe.position.set(-3.4 + stripeW * (i + 0.5), 3.62, 0.1);
    stripe.rotation.x = 0.18;
    stripe.castShadow = true;
    g.add(stripe);
  }

  // Display fruit crates on counter
  const sampleDefs = [FRUIT_DEFS.apple, FRUIT_DEFS.orange, FRUIT_DEFS.pear, FRUIT_DEFS.peach];
  sampleDefs.forEach((def, idx) => {
    const cx = -2.0 + idx * 1.32;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.25, 0.85), woodLight);
    crate.position.set(cx, 1.62, 0.15);
    g.add(crate);
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 7),
        new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.4 })
      );
      m.position.set(cx + (j - 1) * 0.26, 1.84, 0.15 + (j % 2 === 0 ? 0.1 : -0.1));
      g.add(m);
    }
  });

  // Beacon light pillar so players always find the market
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 2.2, 18, 12, 1, true), beaconMat);
  beacon.position.y = 10;
  g.add(beacon);

  // Market ring on ground
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 4.9, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.08, 2.8);
  g.add(ring);

  // Friendly shopkeeper NPC
  const npc = new THREE.Group();
  npc.position.set(0, 0, -1.75);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.5, 1.25, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.8 })
  );
  body.position.y = 0.7;
  npc.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.7 })
  );
  head.position.y = 1.62;
  npc.add(head);
  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.68, 0.25, 10),
    new THREE.MeshStandardMaterial({ color: 0xd4a353, roughness: 0.9 })
  );
  hat.position.y = 1.94;
  npc.add(hat);
  g.add(npc);

  scene.add(g);
  colliders.push({ x: MARKET_POS.x, z: MARKET_POS.z, r: 3.1 });

  return { beacon, ring };
}

function makeFarmhouse(scene, colliders) {
  const x = -18;
  const z = -22;
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = 0.55;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.9 });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(9, 5.2, 7), wallMat);
  walls.position.y = 2.6;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.78, flatShading: true });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.1;
  roof.castShadow = true;
  g.add(roof);

  // Door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.5, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.9 })
  );
  door.position.set(0, 1.25, 3.55);
  g.add(door);

  // Windows
  const winMat = new THREE.MeshStandardMaterial({ color: 0x90caf9, emissive: 0x1e3a5f, emissiveIntensity: 0.35 });
  [-2.6, 2.6].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.18), winMat);
    win.position.set(wx, 2.9, 3.55);
    g.add(win);
  });

  // Chimney
  const chim = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 3.0, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.9 })
  );
  chim.position.set(2.4, 7.2, -1.2);
  g.add(chim);

  scene.add(g);
  colliders.push({ x, z, r: 5.2 });
}

function makeWindmill(scene, colliders) {
  const x = 22;
  const z = -26;
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = -0.5;

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 3.1, 12.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xf5f0e1, roughness: 0.9, flatShading: true })
  );
  tower.position.y = 6.2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(2.3, 2.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x8d4a2b, roughness: 0.8 })
  );
  cap.position.y = 13.5;
  cap.castShadow = true;
  g.add(cap);

  const blades = new THREE.Group();
  blades.position.set(0, 11.2, 2.15);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, roughness: 0.6 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group();
    b.rotation.z = (i * Math.PI) / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.2, 0.2), armMat);
    arm.position.y = 3.1;
    b.add(arm);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.25, 4.4, 0.08), bladeMat);
    sail.position.set(0.65, 3.7, 0.05);
    sail.castShadow = true;
    b.add(sail);
    blades.add(b);
  }
  g.add(blades);

  scene.add(g);
  colliders.push({ x, z, r: 3.3 });
  return blades;
}

function makeBee(center, radius, phase) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  );
  body.scale.set(1, 0.9, 1.35);
  g.add(body);

  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.055, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.8 })
  );
  stripe.position.z = 0;
  g.add(stripe);

  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), wingMat);
  wingL.position.set(-0.22, 0.16, 0);
  g.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = 0.22;
  g.add(wingR);

  return {
    mesh: g,
    wingL,
    wingR,
    center: center.clone(),
    radius,
    phase,
    speed: 1.5 + Math.random() * 0.9,
    stingCooldown: 0,
  };
}

export function buildWorld(scene) {
  const rand = seededRandom(20261229);
  const colliders = [];
  const fruits = [];
  const bees = [];
  const butterflies = [];
  const clouds = [];

  // Terrain mesh with vertex colors
  const segs = 96;
  const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
    const distGold = Math.hypot(x - 62, z + 6);

    if (y < WATER_LEVEL + 0.35 && distPond < POND_POS.r + 5) {
      tmpColor.setHex(0xd8c38a); // sandy bank
    } else if (isOnPath(x, z)) {
      tmpColor.setHex(0xc9a87c); // warm dirt path
    } else if (distGold < 28) {
      tmpColor.setHex(0x9bc53d).lerp(new THREE.Color(0xd6be42), 0.35); // golden grass
    } else if (z < -28) {
      tmpColor.setHex(0x6db34a); // fresh spring green
    } else if (z > 24 && x > -12) {
      tmpColor.setHex(0x7fb03a); // citrus meadow
    } else {
      const shade = 0.88 + Math.sin(x * 0.12) * Math.cos(z * 0.11) * 0.12;
      tmpColor.setRGB(0.36 * shade, 0.66 * shade, 0.25 * shade);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0 })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Pond water plane
  const waterGeo = new THREE.CircleGeometry(POND_POS.r + 1.5, 32);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.82,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(POND_POS.x, WATER_LEVEL, POND_POS.z);
  scene.add(water);

  // Lily pads
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7 });
  for (let i = 0; i < 8; i++) {
    const a = rand() * Math.PI * 2;
    const d = 3 + rand() * (POND_POS.r - 6);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.9 + rand() * 0.5, 0.9, 0.08, 12), lilyMat);
    pad.position.set(POND_POS.x + Math.cos(a) * d, WATER_LEVEL + 0.05, POND_POS.z + Math.sin(a) * d);
    scene.add(pad);
  }

  // Landmarks
  const market = makeMarketStand(scene, colliders);
  makeFarmhouse(scene, colliders);
  const windmillBlades = makeWindmill(scene, colliders);

  // Place Orchard Trees by Biome
  const placedPositions = [
    { x: MARKET_POS.x, z: MARKET_POS.z, r: 9 },
    { x: -18, z: -22, r: 10 },
    { x: 22, z: -26, r: 8 },
  ];

  function canPlace(x, z, minR) {
    if (Math.hypot(x, z) > PLAY_RADIUS - 7) return false;
    if (Math.hypot(x, z) < 15) return false;
    if (isOnPath(x, z)) return false;
    if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 4.5) return false;
    for (const p of placedPositions) {
      if (Math.hypot(x - p.x, z - p.z) < p.r + minR) return false;
    }
    return true;
  }

  // 1) Apple & Pear Grove (West / NW / SW edges)
  for (let i = 0; i < 26; i++) {
    const x = -78 + rand() * 64;
    const z = -42 + rand() * 62;
    if (!canPlace(x, z, 5.2)) continue;
    placedPositions.push({ x, z, r: 5.2 });
    const y = getTerrainHeight(x, z);
    const isPear = rand() < 0.38;
    const tree = makeTree({
      x, z, y,
      scale: 0.92 + rand() * 0.25,
      foliageColor: isPear ? 0x558b2f : 0x3b8c32,
      fruitType: isPear ? 'pear' : 'apple',
      rand, colliders, fruits,
    });
    scene.add(tree);
    if (i % 5 === 0) {
      const bee = makeBee(new THREE.Vector3(x, y + 3.0, z), 2.8, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // 2) Citrus Valley (South / SE)
  for (let i = 0; i < 24; i++) {
    const x = -12 + rand() * 82;
    const z = 14 + rand() * 66;
    if (!canPlace(x, z, 5.2)) continue;
    placedPositions.push({ x, z, r: 5.2 });
    const y = getTerrainHeight(x, z);
    const tree = makeTree({
      x, z, y,
      scale: 0.9 + rand() * 0.24,
      foliageColor: 0x2e7d32,
      fruitType: 'orange',
      rand, colliders, fruits,
    });
    scene.add(tree);
    if (i % 5 === 1) {
      const bee = makeBee(new THREE.Vector3(x, y + 2.9, z), 2.9, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // 3) Peach Blossom Ridge (North)
  for (let i = 0; i < 24; i++) {
    const x = -56 + rand() * 118;
    const z = -82 + rand() * 52;
    if (!canPlace(x, z, 5.2)) continue;
    placedPositions.push({ x, z, r: 5.2 });
    const y = getTerrainHeight(x, z);
    const tree = makeTree({
      x, z, y,
      scale: 0.95 + rand() * 0.28,
      foliageColor: rand() < 0.55 ? 0xf48fb1 : 0xf8bbd0, // blossom pink!
      fruitType: 'peach',
      rand, colliders, fruits,
    });
    scene.add(tree);
    if (i % 6 === 2) {
      const bee = makeBee(new THREE.Vector3(x, y + 3.1, z), 3.1, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // 4) Golden Peak (East high hill - rare golden apples!)
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const dist = i === 0 ? 0 : 11 + rand() * 7;
    const x = 62 + Math.cos(ang) * dist;
    const z = -6 + Math.sin(ang) * dist;
    if (i > 0 && !canPlace(x, z, 4.8)) continue;
    placedPositions.push({ x, z, r: 4.8 });
    const y = getTerrainHeight(x, z);
    const tree = makeTree({
      x, z, y,
      scale: 1.08 + rand() * 0.16,
      foliageColor: 0xca8a04,
      fruitType: 'golden',
      rand, colliders, fruits,
    });
    scene.add(tree);
    if (i % 2 === 1) {
      const bee = makeBee(new THREE.Vector3(x, y + 3.3, z), 3.4, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // Strawberry bushes scattered along paths & meadows
  for (let i = 0; i < 32; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 14 + rand() * 68;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (!canPlace(x, z, 2.2)) continue;
    placedPositions.push({ x, z, r: 2.0 });
    const y = getTerrainHeight(x, z);
    scene.add(makeStrawberryBush({ x, z, y, rand, fruits }));
  }

  // Border pine forest
  for (let i = 0; i < 56; i++) {
    const ang = (i / 56) * Math.PI * 2 + rand() * 0.06;
    const r = PLAY_RADIUS + 4 + rand() * 8;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const y = getTerrainHeight(x, z);
    scene.add(makePineTree(x, z, y, 1.05 + rand() * 0.55));
  }

  // Decorative flowers & boulders
  const flowerColors = [0xfff176, 0xff80ab, 0xffffff, 0x80d8ff, 0xffab40];
  for (let i = 0; i < 140; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 11 + rand() * 78;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 2) continue;
    const y = getTerrainHeight(x, z);
    const f = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18 + rand() * 0.12, 0),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.7 })
    );
    f.position.set(x, y + 0.16, z);
    scene.add(f);
  }

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8d938c, roughness: 0.92, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 20 + rand() * 68;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r - 1) continue;
    const s = 0.65 + rand() * 0.95;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    rock.position.set(x, getTerrainHeight(x, z) + s * 0.35, z);
    rock.rotation.set(rand(), rand(), rand());
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  // Fluffy clouds high in the sky
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const parts = 3 + Math.floor(rand() * 3);
    for (let j = 0; j < parts; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2 + rand() * 2.4, 1), cloudMat);
      puff.position.set((j - parts / 2) * 3.8, rand() * 1.4, (rand() - 0.5) * 2.2);
      puff.scale.y = 0.62;
      cg.add(puff);
    }
    cg.position.set(-120 + rand() * 240, 34 + rand() * 16, -120 + rand() * 240);
    scene.add(cg);
    clouds.push({ mesh: cg, speed: 1.2 + rand() * 1.6 });
  }

  // Butterflies
  const bColors = [0xfef08a, 0xf9a8d4, 0x93c5fd, 0xffffff];
  for (let i = 0; i < 18; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 8 + rand() * 55;
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const cy = getTerrainHeight(cx, cz) + 2.0 + rand() * 1.6;
    const bMat = new THREE.MeshBasicMaterial({ color: bColors[i % bColors.length], side: THREE.DoubleSide });
    const bg = new THREE.Group();
    const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), bMat);
    w1.position.x = -0.12;
    const w2 = w1.clone();
    w2.position.x = 0.12;
    bg.add(w1, w2);
    bg.position.set(cx, cy, cz);
    scene.add(bg);
    butterflies.push({ mesh: bg, w1, w2, cx, cy, cz, phase: rand() * Math.PI * 2 });
  }

  // Simple wooden fence along parts of plaza
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.9 });
  [
    [-10, -14, -10, -4],
    [10, -14, 10, -4],
  ].forEach(([x1, z1, x2, z2]) => {
    for (let t = 0; t <= 1; t += 0.33) {
      const fx = x1 + (x2 - x1) * t;
      const fz = z1 + (z2 - z1) * t;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.22), fenceMat);
      post.position.set(fx, getTerrainHeight(fx, fz) + 0.55, fz);
      post.castShadow = true;
      scene.add(post);
    }
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, Math.abs(z2 - z1)), fenceMat);
    rail.position.set(midX, getTerrainHeight(midX, midZ) + 0.85, midZ);
    scene.add(rail);
  });

  // Minimap static landmark references
  const treeDots = placedPositions.slice(3).map((p) => ({ x: p.x, z: p.z }));

  return {
    colliders,
    fruits,
    bees,
    butterflies,
    clouds,
    water,
    market,
    windmillBlades,
    treeDots,
  };
}
