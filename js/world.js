import * as THREE from '../vendor/three.module.min.js';
import {
  createGrassDetailTexture,
  createBarkTexture,
  createWoodTexture,
  createWaterTexture,
  createSignTexture,
  createSoftParticleTexture,
  createSkyDome,
} from './textures.js';

export const WORLD_SIZE = 380;
export const WORLD_HALF = WORLD_SIZE / 2;
export const PLAY_RADIUS = 162;

export const MARKET_POS = new THREE.Vector3(0, 0, -10);
export const POND_POS = { x: -58, z: 54, r: 24 };
export const GOLD_PEAK_POS = { x: 108, z: -8 };
export const PEACH_RIDGE_POS = { x: 12, z: -96 };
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
    respawn: 13,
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
    respawn: 15,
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
    respawn: 17,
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
    respawn: 19,
  },
  strawberry: {
    id: 'strawberry',
    name: 'Çilek',
    emoji: '🍓',
    value: 30,
    color: 0xd81b60,
    emissive: 0x4a0820,
    radius: 0.28,
    scaleY: 1.18,
    respawn: 14,
  },
  golden: {
    id: 'golden',
    name: 'Altın Elma',
    emoji: '🌟',
    value: 100,
    color: 0xffd54f,
    emissive: 0xa16207,
    radius: 0.45,
    scaleY: 1.0,
    respawn: 28,
  },
};

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getTerrainHeight(x, z) {
  // Large, completely flat village terrace so buildings & camera horizon look level and grounded
  const distCenter = Math.hypot(x, z);
  const plazaBlend = smoothstep(26, 52, distCenter);

  let h =
    Math.sin(x * 0.028) * Math.cos(z * 0.026) * 2.8 +
    Math.sin(x * 0.062 + 1.1) * Math.sin(z * 0.056 - 0.8) * 1.0;

  // Golden Peak majestic plateau in the East
  const distGold = Math.hypot(x - GOLD_PEAK_POS.x, z - GOLD_PEAK_POS.z);
  const goldRise = 1 - smoothstep(14, 58, distGold);
  h += goldRise * 10.2;

  // Peach Blossom Ridge in the North
  const distPeach = Math.hypot(x - PEACH_RIDGE_POS.x, z - PEACH_RIDGE_POS.z);
  const peachRise = 1 - smoothstep(18, 66, distPeach);
  h += peachRise * 5.8;

  // Gentle western orchard knoll
  const distWest = Math.hypot(x + 95, z + 26);
  const westRise = 1 - smoothstep(14, 54, distWest);
  h += westRise * 3.8;

  h *= plazaBlend;

  // Pond basin in SW
  const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
  if (distPond < POND_POS.r + 12) {
    const t = 1 - smoothstep(POND_POS.r - 4, POND_POS.r + 11, distPond);
    h = h * (1 - t) - 2.6 * t;
  }

  // Natural bounded mountain ring enclosing the valley (no corner spikes!)
  if (distCenter > PLAY_RADIUS - 8) {
    const rimT = smoothstep(PLAY_RADIUS - 8, PLAY_RADIUS + 42, distCenter);
    const ang = Math.atan2(z, x);
    const ridgeNoise =
      0.72 +
      0.22 * Math.sin(ang * 5.0 + 0.4) +
      0.16 * Math.sin(ang * 9.0 - 1.1) +
      0.08 * Math.cos(ang * 14.0 + 0.7);
    const rimHeight = rimT * 24 * ridgeNoise;
    h = h * (1 - rimT * 0.45) + rimHeight;
  }

  return h;
}

export function getZoneName(x, z) {
  if (Math.hypot(x, z) < 30) return '🏡 Köy Meydanı';
  if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 9) return '💧 Zümrüt Gölet';
  if (Math.hypot(x - GOLD_PEAK_POS.x, z - GOLD_PEAK_POS.z) < 42) return '🌟 Altın Zirve';
  if (z < -42) return '🍑 Şeftali Tepesi';
  if (x < -28 && z < 28) return '🍎 Elma Korusu';
  if (z > 30 && x > -24) return '🍊 Narenciye Vadisi';
  return '🌿 Yeşil Çayır';
}

function isOnPath(x, z) {
  const ns = Math.abs(x) < 3.4 && z > -115 && z < 110;
  const ew = Math.abs(z + 2) < 3.4 && x > -112 && x < 112;
  const plaza = Math.hypot(x, z + 2) < 15.5;
  // Scenic path to pond pier
  const toPond =
    Math.abs((z - 14) - (x + 12) * -0.95) < 2.8 && x < -4 && x > -46 && z > 8 && z < 44;
  return ns || ew || plaza || toPond;
}

function makeFruitMesh(def) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(def.radius, 12, 10),
    new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.emissive,
      emissiveIntensity: def.id === 'golden' ? 0.8 : 0.14,
      roughness: def.id === 'golden' ? 0.18 : 0.32,
      metalness: def.id === 'golden' ? 0.78 : 0.04,
    })
  );
  body.scale.set(1, def.scaleY, 1);
  body.castShadow = true;
  group.add(body);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.22, 6),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 })
  );
  stem.position.y = def.radius * def.scaleY + 0.06;
  stem.rotation.z = 0.18;
  group.add(stem);

  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7 })
  );
  leaf.scale.set(1.4, 0.35, 0.8);
  leaf.position.set(0.12, def.radius * def.scaleY + 0.08, 0);
  leaf.rotation.z = 0.45;
  group.add(leaf);

  if (def.id === 'golden') {
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius * 1.55, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    group.add(halo);
  }

  return group;
}

// Shared geometries for fast tree creation (huge perf gain with 190+ trees!)
const sharedTrunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 3.4, 8);
const sharedBranchGeo = new THREE.CylinderGeometry(0.11, 0.2, 1.8, 6);
const sharedPuffGeo = new THREE.IcosahedronGeometry(1, 1);
const sharedBushGeo = new THREE.IcosahedronGeometry(0.68, 0);

function makeTree({
  x, z, y, scale, foliageColor, foliageColor2, fruitType, rand, barkMat, colliders, fruits, castShadow,
}) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const trunk = new THREE.Mesh(sharedTrunkGeo, barkMat);
  trunk.scale.set(scale, scale, scale);
  trunk.position.y = 1.65 * scale - 0.18;
  trunk.castShadow = castShadow;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Two angled side branches for natural silhouette
  for (let b = 0; b < 2; b++) {
    const br = new THREE.Mesh(sharedBranchGeo, barkMat);
    const a = b * Math.PI + rand() * 1.2;
    br.scale.setScalar(scale * 0.9);
    br.position.set(Math.cos(a) * 0.55 * scale, 2.55 * scale, Math.sin(a) * 0.55 * scale);
    br.rotation.z = Math.cos(a) * 0.65;
    br.rotation.x = Math.sin(a) * 0.65;
    tree.add(br);
  }

  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.84,
    flatShading: true,
  });
  const leafMat2 = new THREE.MeshStandardMaterial({
    color: foliageColor2 || foliageColor,
    roughness: 0.84,
    flatShading: true,
  });

  const crownOffsets = [
    [0, 4.35, 0, 2.25, leafMat],
    [1.25, 3.65, 0.72, 1.55, leafMat2],
    [-1.22, 3.72, -0.58, 1.58, leafMat],
    [0.36, 3.55, -1.2, 1.52, leafMat2],
    [-0.48, 3.6, 1.18, 1.48, leafMat],
    [0.2, 5.15, -0.1, 1.38, leafMat2],
  ];

  for (const [ox, oy, oz, r, mat] of crownOffsets) {
    const puff = new THREE.Mesh(sharedPuffGeo, mat);
    puff.position.set(ox * scale, oy * scale, oz * scale);
    puff.scale.setScalar(r * scale);
    puff.castShadow = castShadow;
    puff.receiveShadow = true;
    tree.add(puff);
  }

  colliders.push({ x, z, r: 0.58 * scale });

  if (fruitType) {
    const def = FRUIT_DEFS[fruitType];
    const count = fruitType === 'golden' ? 2 : 3 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + rand() * 0.7;
      const dist = (1.68 + rand() * 0.75) * scale;
      const fy = 2.0 + rand() * 1.65 * Math.min(scale, 1.15);

      const mesh = makeFruitMesh(def);
      const localPos = new THREE.Vector3(Math.cos(ang) * dist, fy, Math.sin(ang) * dist);
      mesh.position.copy(localPos);
      tree.add(mesh);

      fruits.push({
        type: fruitType,
        def,
        mesh,
        tree,
        baseLocal: localPos.clone(),
        worldPos: new THREE.Vector3(x + localPos.x, y + localPos.y, z + localPos.z),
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
    const blob = new THREE.Mesh(sharedBushGeo, leafMat);
    blob.position.set(Math.cos(ang) * 0.36, 0.34, Math.sin(ang) * 0.36);
    blob.scale.set(1.08, 0.68, 1.08);
    blob.receiveShadow = true;
    bush.add(blob);
  }

  const def = FRUIT_DEFS.strawberry;
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + rand() * 0.6;
    const r = 0.66 + rand() * 0.22;
    const localPos = new THREE.Vector3(Math.cos(ang) * r, 0.58 + rand() * 0.16, Math.sin(ang) * r);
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

function makeMarketStand(scene, woodMat, colliders) {
  const g = new THREE.Group();
  const y = getTerrainHeight(MARKET_POS.x, MARKET_POS.z);
  MARKET_POS.y = y;
  g.position.set(MARKET_POS.x, y, MARKET_POS.z);

  // Stone foundation slab
  const stone = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.3, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x9e9a8f, roughness: 0.95 })
  );
  stone.position.y = 0.05;
  stone.receiveShadow = true;
  g.add(stone);

  const woodDark = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.38, 2.3), woodMat);
  counter.position.set(0, 0.8, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const top = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 2.65), woodDark);
  top.position.set(0, 1.54, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  [[-3.2, -0.95], [3.2, -0.95], [-3.2, 0.95], [3.2, 0.95]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.8, 8), woodDark);
    post.position.set(px, 1.95, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Striped awning
  const stripeCount = 7;
  const stripeW = 7.4 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xd63626 : 0xfff8e1,
      roughness: 0.72,
    });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(stripeW, 0.16, 3.4), mat);
    stripe.position.set(-3.7 + stripeW * (i + 0.5), 3.85, 0.12);
    stripe.rotation.x = 0.18;
    stripe.castShadow = true;
    g.add(stripe);
  }

  // Hanging sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.82, 0.14),
    new THREE.MeshStandardMaterial({ map: createSignTexture('🏪 KÖY PAZARI'), roughness: 0.8 })
  );
  sign.position.set(0, 4.48, 1.0);
  g.add(sign);

  // Display fruit crates
  [FRUIT_DEFS.apple, FRUIT_DEFS.orange, FRUIT_DEFS.pear, FRUIT_DEFS.peach, FRUIT_DEFS.strawberry].forEach((def, idx) => {
    const cx = -2.4 + idx * 1.2;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.82), woodMat);
    crate.position.set(cx, 1.72, 0.15);
    g.add(crate);
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 8, 7),
        new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.35 })
      );
      m.position.set(cx + (j - 1) * 0.24, 1.94, 0.15 + (j % 2 === 0 ? 0.1 : -0.1));
      g.add(m);
    }
  });

  // Tall beacon beam visible from across the huge valley
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.5, 42, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 22;
  g.add(beacon);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 5.15, 36),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.12, 2.9);
  g.add(ring);

  // Shopkeeper NPC
  const npc = new THREE.Group();
  npc.position.set(0, 0.15, -1.8);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.5, 1.25, 8),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.8 })
  );
  body.position.y = 0.65;
  npc.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.7 })
  );
  head.position.y = 1.58;
  npc.add(head);
  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.7, 0.25, 10),
    new THREE.MeshStandardMaterial({ color: 0xd4a353, roughness: 0.9 })
  );
  hat.position.y = 1.9;
  npc.add(hat);
  g.add(npc);

  scene.add(g);
  colliders.push({ x: MARKET_POS.x, z: MARKET_POS.z, r: 3.4 });
  return { beacon, ring };
}

function makeFarmhouse(scene, woodMat, colliders, x, z, rotY, roofHex, scale = 1) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  // Grounded stone foundation extends slightly underground
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 1.6, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 })
  );
  base.position.y = -0.35;
  base.receiveShadow = true;
  g.add(base);

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(9, 5.2, 7),
    new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.9 })
  );
  walls.position.y = 2.95;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(7.35, 4.3, 4),
    new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.78, flatShading: true })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.45;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.55, 0.22), woodMat);
  door.position.set(0, 1.65, 3.55);
  g.add(door);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0x90caf9,
    emissive: 0x2a4d78,
    emissiveIntensity: 0.35,
  });
  [-2.6, 2.6].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 0.2), winMat);
    win.position.set(wx, 3.25, 3.55);
    g.add(win);
  });

  const chim = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 3.1, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.9 })
  );
  chim.position.set(2.4, 7.6, -1.2);
  g.add(chim);

  scene.add(g);
  colliders.push({ x, z, r: 5.5 * scale });
}

function makeWindmill(scene, colliders) {
  const x = 23;
  const z = -22;
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = -0.55;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.8, 1.6, 10),
    new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 })
  );
  base.position.y = -0.25;
  g.add(base);

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 3.15, 13.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.9, flatShading: true })
  );
  tower.position.y = 7.0;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(2.35, 2.8, 10),
    new THREE.MeshStandardMaterial({ color: 0x8d4a2b, roughness: 0.8 })
  );
  cap.position.y = 14.9;
  cap.castShadow = true;
  g.add(cap);

  const blades = new THREE.Group();
  blades.position.set(0, 12.1, 2.15);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.65 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group();
    b.rotation.z = (i * Math.PI) / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 6.8, 0.22), armMat);
    arm.position.y = 3.4;
    b.add(arm);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.35, 4.9, 0.08), bladeMat);
    sail.position.set(0.7, 4.0, 0.05);
    sail.castShadow = true;
    b.add(sail);
    blades.add(b);
  }
  g.add(blades);

  scene.add(g);
  colliders.push({ x, z, r: 3.6 });
  return blades;
}

function makeWell(scene, woodMat, colliders) {
  const x = -11;
  const z = 8;
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.65, 1.15, 12),
    new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95, flatShading: true })
  );
  rim.position.y = 0.52;
  rim.castShadow = true;
  g.add(rim);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(1.18, 12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.4 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.98;
  g.add(water);

  [-1.25, 1.25].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), woodMat);
    p.position.set(px, 1.8, 0);
    p.castShadow = true;
    g.add(p);
  });

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.05, 1.3, 4),
    new THREE.MeshStandardMaterial({ color: 0x9b2c2c, roughness: 0.8 })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.4;
  roof.castShadow = true;
  g.add(roof);

  scene.add(g);
  colliders.push({ x, z, r: 1.75 });
}

function makeSignpost(scene, x, z, rotY, label) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 2.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 })
  );
  post.position.y = 1.2;
  post.castShadow = true;
  g.add(post);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.72, 0.12),
    new THREE.MeshStandardMaterial({ map: createSignTexture(label), roughness: 0.82 })
  );
  board.position.set(0, 2.15, 0.14);
  board.castShadow = true;
  g.add(board);

  scene.add(g);
}

function makeGoldenArch(scene) {
  const y = getTerrainHeight(GOLD_PEAK_POS.x, GOLD_PEAK_POS.z);
  const g = new THREE.Group();
  g.position.set(GOLD_PEAK_POS.x - 10, y, GOLD_PEAK_POS.z);
  g.rotation.y = Math.PI / 2;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.72,
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.65, 10, 24, Math.PI), goldMat);
  arch.position.y = 3.6;
  arch.castShadow = true;
  g.add(arch);

  [-6.2, 6.2].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 5.2, 8), goldMat);
    col.position.set(px, 1.4, 0);
    col.castShadow = true;
    g.add(col);
  });

  // Big beacon on Golden Peak
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 3.8, 52, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffeb3b,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.set(10, 26, 0);
  g.add(beacon);

  scene.add(g);
}

function makePier(scene, woodMat) {
  const x = POND_POS.x + 18;
  const z = POND_POS.z - 12;
  const g = new THREE.Group();
  g.position.set(x, WATER_LEVEL + 0.55, z);
  g.rotation.y = -0.62;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 10.5), woodMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  for (let i = -2; i <= 2; i++) {
    [-1.45, 1.45].forEach((px) => {
      const pile = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.18, 2.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 })
      );
      pile.position.set(px, -0.8, i * 2.3);
      g.add(pile);
    });
  }
  scene.add(g);
}

function makeLampPost(scene, x, z) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 3.8, 6),
    new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.6, metalness: 0.5 })
  );
  pole.position.y = 1.9;
  pole.castShadow = true;
  g.add(pole);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  globe.position.y = 3.95;
  g.add(globe);
  scene.add(g);
}

function makeBee(center, radius, phase) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
  );
  body.scale.set(1, 0.9, 1.35);
  g.add(body);

  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.055, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.8 })
  );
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
    speed: 1.45 + Math.random() * 0.95,
    stingCooldown: 0,
  };
}

export function buildWorld(scene) {
  const rand = seededRandom(20261230);
  const colliders = [];
  const fruits = [];
  const bees = [];
  const butterflies = [];
  const birds = [];
  const clouds = [];

  const grassTex = createGrassDetailTexture();
  const barkTex = createBarkTexture();
  const woodTex = createWoodTexture();
  const waterTex = createWaterTexture();

  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.96 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });

  // Atmospheric gradient sky dome
  const skyDome = createSkyDome(new THREE.Vector3(65, 78, 52));
  scene.add(skyDome);

  // Terrain mesh (high detail across 380x380m)
  const segs = 128;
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
    const distGold = Math.hypot(x - GOLD_PEAK_POS.x, z - GOLD_PEAK_POS.z);
    const distCenter = Math.hypot(x, z);

    if (y < WATER_LEVEL + 0.5 && distPond < POND_POS.r + 8) {
      tmpColor.setHex(0xdfd09a); // warm sandy shore
    } else if (isOnPath(x, z)) {
      tmpColor.setHex(0xcfad7e); // smooth dirt path
    } else if (distGold < 42) {
      tmpColor.setHex(0x8ec138).lerp(new THREE.Color(0xdfb83b), 0.42); // golden hill grass
    } else if (distCenter > PLAY_RADIUS + 4) {
      tmpColor.setHex(0x3a6e34).lerp(new THREE.Color(0x6c7d70), smoothstep(10, 36, y)); // mountain rock tint
    } else if (z < -42) {
      tmpColor.setHex(0x63ad44); // lush spring ridge
    } else if (z > 30 && x > -24) {
      tmpColor.setHex(0x7ab038); // warm citrus grass
    } else {
      const shade = 0.88 + Math.sin(x * 0.08) * Math.cos(z * 0.075) * 0.12;
      tmpColor.setRGB(0.32 * shade, 0.64 * shade, 0.24 * shade);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: grassTex,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Textured pond water
  const waterGeo = new THREE.CircleGeometry(POND_POS.r + 3, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    color: 0x38bdf8,
    emissive: 0x0b4a6e,
    emissiveIntensity: 0.22,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.84,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(POND_POS.x, WATER_LEVEL, POND_POS.z);
  scene.add(water);

  // Lily pads & white lotus blossoms
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.72 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.45 });
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2;
    const d = 4 + rand() * (POND_POS.r - 7);
    const lx = POND_POS.x + Math.cos(a) * d;
    const lz = POND_POS.z + Math.sin(a) * d;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.0 + rand() * 0.55, 1.0, 0.09, 12), lilyMat);
    pad.position.set(lx, WATER_LEVEL + 0.05, lz);
    scene.add(pad);
    if (i % 3 === 0) {
      const lotus = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), lotusMat);
      lotus.position.set(lx, WATER_LEVEL + 0.24, lz);
      scene.add(lotus);
    }
  }

  // Landmarks (all grounded on flat village terrace!)
  const market = makeMarketStand(scene, woodMat, colliders);
  makeFarmhouse(scene, woodMat, colliders, -22, -20, 0.52, 0xc62828, 1.0);
  makeFarmhouse(scene, woodMat, colliders, 26, 20, -2.3, 0xb45309, 0.82); // cozy barn / cottage
  const windmillBlades = makeWindmill(scene, colliders);
  makeWell(scene, woodMat, colliders);
  makeGoldenArch(scene);
  makePier(scene, woodMat);

  // Directional Signposts at Plaza
  makeSignpost(scene, -11, -3, Math.PI / 2, '← 🍎 Elma Korusu');
  makeSignpost(scene, 11, -3, -Math.PI / 2, '🌟 Altın Zirve →');
  makeSignpost(scene, 4.5, -18, 0, '↑ 🍑 Şeftali Tepesi');
  makeSignpost(scene, 4.5, 14, Math.PI, '↓ 🍊 Narenciye Vadisi');

  // Village Lantern Posts
  [[-13, -13], [13, -13], [-13, 6], [13, 6]].forEach(([lx, lz]) => makeLampPost(scene, lx, lz));

  // Hay bales near cottage
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xe6be5a, roughness: 0.96 });
  [[20, 14], [21.6, 14.3], [20.8, 14.1, 1.0]].forEach(([hx, hz, extraY = 0]) => {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.4, 10), hayMat);
    bale.rotation.z = Math.PI / 2;
    bale.position.set(hx, getTerrainHeight(hx, hz) + 0.85 + extraY, hz);
    bale.castShadow = true;
    scene.add(bale);
  });

  // Placed positions to avoid overlap
  const placedPositions = [
    { x: MARKET_POS.x, z: MARKET_POS.z, r: 10 },
    { x: -22, z: -20, r: 11 },
    { x: 26, z: 20, r: 9.5 },
    { x: 23, z: -22, r: 8.5 },
    { x: -11, z: 8, r: 5 },
    { x: GOLD_PEAK_POS.x - 10, z: GOLD_PEAK_POS.z, r: 9 },
  ];

  function canPlace(x, z, minR) {
    if (Math.hypot(x, z) > PLAY_RADIUS - 8) return false;
    if (Math.hypot(x, z) < 22) return false;
    if (isOnPath(x, z)) return false;
    if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 6.5) return false;
    for (const p of placedPositions) {
      if (Math.hypot(x - p.x, z - p.z) < p.r + minR) return false;
    }
    return true;
  }

  let shadowBudget = 0;
  function spawnOrchardTree(x, z, opts) {
    const y = getTerrainHeight(x, z);
    const castShadow = shadowBudget < 75; // keep crisp shadows + smooth mobile FPS
    if (castShadow) shadowBudget++;
    const tree = makeTree({ x, z, y, rand, barkMat, colliders, fruits, castShadow, ...opts });
    scene.add(tree);
    placedPositions.push({ x, z, r: 5.1 });
    return y;
  }

  // 1) Apple & Pear Grove (West) — 46 trees
  for (let i = 0; i < 95; i++) {
    if (placedPositions.length > 52) break;
    const x = -142 + rand() * 114;
    const z = -64 + rand() * 96;
    if (!canPlace(x, z, 5.2)) continue;
    const isPear = rand() < 0.38;
    const y = spawnOrchardTree(x, z, {
      scale: 0.92 + rand() * 0.32,
      foliageColor: isPear ? 0x558b2f : 0x35822b,
      foliageColor2: isPear ? 0x6da137 : 0x4b9e39,
      fruitType: isPear ? 'pear' : 'apple',
    });
    if (rand() < 0.12 && bees.length < 24) {
      const bee = makeBee(new THREE.Vector3(x, y + 3.0, z), 3.1, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // 2) Citrus Valley (South / SE) — 46 trees
  let citrusCount = 0;
  for (let i = 0; i < 110 && citrusCount < 46; i++) {
    const x = -28 + rand() * 158;
    const z = 22 + rand() * 124;
    if (!canPlace(x, z, 5.2)) continue;
    citrusCount++;
    const y = spawnOrchardTree(x, z, {
      scale: 0.92 + rand() * 0.3,
      foliageColor: 0x2a7630,
      foliageColor2: 0x3f9640,
      fruitType: 'orange',
    });
    if (rand() < 0.12 && bees.length < 24) {
      const bee = makeBee(new THREE.Vector3(x, y + 2.9, z), 3.2, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // 3) Peach Blossom Ridge (North) — 48 trees
  let peachCount = 0;
  for (let i = 0; i < 110 && peachCount < 48; i++) {
    const x = -112 + rand() * 224;
    const z = -146 + rand() * 108;
    if (!canPlace(x, z, 5.2)) continue;
    peachCount++;
    const variant = rand();
    const y = spawnOrchardTree(x, z, {
      scale: 0.95 + rand() * 0.34,
      foliageColor: variant < 0.4 ? 0xf06292 : variant < 0.75 ? 0xf48fb1 : 0xf8bbd0,
      foliageColor2: variant < 0.5 ? 0xfce4ec : 0xf48fb1,
      fruitType: 'peach',
    });
    if (rand() < 0.1 && bees.length < 24) {
      const bee = makeBee(new THREE.Vector3(x, y + 3.1, z), 3.2, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // 4) Golden Peak (East high hill) — 15 glowing golden apple trees!
  for (let i = 0; i < 15; i++) {
    const ring = i < 6 ? 11 + rand() * 4 : 21 + rand() * 9;
    const ang = (i / (i < 6 ? 6 : 9)) * Math.PI * 2 + rand() * 0.3;
    const x = i === 0 ? GOLD_PEAK_POS.x : GOLD_PEAK_POS.x + Math.cos(ang) * ring;
    const z = i === 0 ? GOLD_PEAK_POS.z : GOLD_PEAK_POS.z + Math.sin(ang) * ring;
    if (i > 0 && !canPlace(x, z, 4.9)) continue;
    const y = spawnOrchardTree(x, z, {
      scale: 1.05 + rand() * 0.22,
      foliageColor: 0xca8a04,
      foliageColor2: 0xeab308,
      fruitType: 'golden',
    });
    if (i % 3 === 1 && bees.length < 26) {
      const bee = makeBee(new THREE.Vector3(x, y + 3.3, z), 3.4, rand() * Math.PI * 2);
      scene.add(bee.mesh);
      bees.push(bee);
    }
  }

  // 5) Fill scenic meadows with mixed fruit trees so world feels truly lush
  let extraCount = 0;
  for (let i = 0; i < 100 && extraCount < 32; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 28 + rand() * 116;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (!canPlace(x, z, 5.2)) continue;
    extraCount++;
    const pick = ['apple', 'pear', 'orange', 'peach'][Math.floor(rand() * 4)];
    spawnOrchardTree(x, z, {
      scale: 0.9 + rand() * 0.34,
      foliageColor: pick === 'peach' ? 0xf48fb1 : pick === 'pear' ? 0x558b2f : 0x2f7d32,
      foliageColor2: pick === 'peach' ? 0xfce4ec : 0x43a047,
      fruitType: pick,
    });
  }

  // Strawberry bushes everywhere — 65 bushes
  let bushCount = 0;
  for (let i = 0; i < 140 && bushCount < 65; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 18 + rand() * 124;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (!canPlace(x, z, 2.2)) continue;
    bushCount++;
    placedPositions.push({ x, z, r: 1.9 });
    scene.add(makeStrawberryBush({ x, z, y: getTerrainHeight(x, z), rand, fruits }));
  }

  // ---------- Instanced Pine Forest Surrounding the Valley (240 trees!) ----------
  const pineCount = 240;
  const pineTrunkGeo = new THREE.CylinderGeometry(0.32, 0.52, 2.6, 6);
  const pineConeGeo = new THREE.ConeGeometry(2.6, 4.4, 7);
  const pineTrunks = new THREE.InstancedMesh(
    pineTrunkGeo,
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 }),
    pineCount
  );
  const pineCones1 = new THREE.InstancedMesh(
    pineConeGeo,
    new THREE.MeshStandardMaterial({ color: 0x1e4d28, roughness: 0.9, flatShading: true }),
    pineCount
  );
  const pineCones2 = new THREE.InstancedMesh(
    pineConeGeo,
    new THREE.MeshStandardMaterial({ color: 0x266131, roughness: 0.9, flatShading: true }),
    pineCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pineCount; i++) {
    const layer = i < 110 ? 0 : 1;
    const ang = (i / (layer === 0 ? 110 : 130)) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    const r = PLAY_RADIUS + 4 + layer * 16 + rand() * 14;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const y = getTerrainHeight(x, z);
    const sc = 1.05 + rand() * 0.95;

    dummy.position.set(x, y + 1.2 * sc, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pineTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 3.6 * sc, z);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pineCones1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 5.8 * sc, z);
    dummy.scale.set(sc * 0.72, sc * 0.78, sc * 0.72);
    dummy.updateMatrix();
    pineCones2.setMatrixAt(i, dummy.matrix);
  }
  scene.add(pineTrunks, pineCones1, pineCones2);

  // ---------- Instanced Wildflowers (650 flowers!) ----------
  const flowerCount = 650;
  const flowerGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const fColors = [0xfff176, 0xff80ab, 0xffffff, 0x80d8ff, 0xffab40, 0xe1bee7];
  const col = new THREE.Color();
  for (let i = 0; i < flowerCount; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 14 + Math.sqrt(rand()) * (PLAY_RADIUS - 20);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 3) {
      dummy.scale.setScalar(0);
    } else {
      const s = 0.7 + rand() * 0.75;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.17 * s, z);
      dummy.rotation.set(rand(), rand(), rand());
      dummy.scale.setScalar(s);
    }
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    col.setHex(fColors[i % fColors.length]);
    flowerInst.setColorAt(i, col);
  }
  flowerInst.instanceColor.needsUpdate = true;
  scene.add(flowerInst);

  // ---------- Instanced Grass Tufts (900 tufts for lush meadow feel!) ----------
  const tuftCount = 900;
  const tuftGeo = new THREE.ConeGeometry(0.18, 0.72, 4);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4b8f2d, roughness: 0.9, flatShading: true });
  const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  for (let i = 0; i < tuftCount; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 12 + Math.sqrt(rand()) * (PLAY_RADIUS - 18);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 3) {
      dummy.scale.setScalar(0);
    } else {
      const s = 0.65 + rand() * 0.9;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.28 * s, z);
      dummy.rotation.set((rand() - 0.5) * 0.15, rand() * Math.PI, (rand() - 0.5) * 0.15);
      dummy.scale.set(s, s * (0.8 + rand() * 0.6), s);
    }
    dummy.updateMatrix();
    tuftInst.setMatrixAt(i, dummy.matrix);
    col.setHex(rand() > 0.5 ? 0x4f9930 : 0x62ad38);
    tuftInst.setColorAt(i, col);
  }
  tuftInst.instanceColor.needsUpdate = true;
  scene.add(tuftInst);

  // Decorative boulders
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b9088, roughness: 0.94, flatShading: true });
  for (let i = 0; i < 42; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 28 + rand() * (PLAY_RADIUS - 36);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r) continue;
    const s = 0.75 + rand() * 1.25;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockMat);
    rock.position.set(x, getTerrainHeight(x, z) + s * 0.3, z);
    rock.rotation.set(rand(), rand(), rand());
    rock.receiveShadow = true;
    scene.add(rock);
  }

  // Volumetric clouds high in the sky
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, flatShading: true });
  for (let i = 0; i < 28; i++) {
    const cg = new THREE.Group();
    const parts = 4 + Math.floor(rand() * 3);
    for (let j = 0; j < parts; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2 + rand() * 3.2, 1), cloudMat);
      puff.position.set((j - parts / 2) * 4.8, rand() * 1.8, (rand() - 0.5) * 3.0);
      puff.scale.y = 0.55;
      cg.add(puff);
    }
    cg.position.set(-190 + rand() * 380, 48 + rand() * 24, -190 + rand() * 380);
    scene.add(cg);
    clouds.push({ mesh: cg, speed: 1.4 + rand() * 2.0 });
  }

  // Butterflies
  const bColors = [0xfef08a, 0xf9a8d4, 0x93c5fd, 0xffffff];
  for (let i = 0; i < 32; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 10 + rand() * 110;
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const cy = getTerrainHeight(cx, cz) + 2.0 + rand() * 1.8;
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

  // Soaring Birds in the sky
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x263238, side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) {
    const bg = new THREE.Group();
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.38), birdMat);
    wl.position.x = -0.55;
    const wr = wl.clone();
    wr.position.x = 0.55;
    bg.add(wl, wr);
    scene.add(bg);
    birds.push({
      mesh: bg,
      wl,
      wr,
      radius: 45 + rand() * 90,
      height: 24 + rand() * 18,
      speed: 0.14 + rand() * 0.12,
      phase: rand() * Math.PI * 2,
    });
  }

  // Floating golden pollen / sunlit dust motes (atmospheric magic!)
  const moteCount = 320;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (rand() - 0.5) * 190;
    motePositions[i * 3 + 1] = 1.5 + rand() * 16;
    motePositions[i * 3 + 2] = (rand() - 0.5) * 190;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: createSoftParticleTexture(),
      color: 0xfff8b5,
      size: 0.72,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(motes);

  // Minimap tree references
  const treeDots = placedPositions.slice(6).map((p) => ({ x: p.x, z: p.z }));

  return {
    colliders,
    fruits,
    bees,
    butterflies,
    birds,
    clouds,
    water,
    waterTex,
    motes,
    skyDome,
    market,
    windmillBlades,
    treeDots,
  };
}
