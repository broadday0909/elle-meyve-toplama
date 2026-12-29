import * as THREE from '../vendor/three.module.min.js';
import {
  createGrassDetailTexture,
  createTerrainBumpTexture,
  createCobbleTexture,
  createBarkTexture,
  createWoodTexture,
  createOrangePeelTexture,
  createWaterTexture,
  createSignTexture,
  createSoftParticleTexture,
  createSkyDome,
} from './textures.js';
import { buildGearMesh } from './items.js';

export const WORLD_SIZE = 520;
export const WORLD_HALF = WORLD_SIZE / 2;
export const PLAY_RADIUS = 224;

export const MARKET_POS = new THREE.Vector3(-12, 0, -10);
export const WORKSHOP_POS = new THREE.Vector3(12, 0, -10);
export const POND_POS = { x: -16, z: 112, r: 26 };
export const WATER_LEVEL = -0.35;

export const ORCHARDS = {
  apple: {
    id: 'apple',
    name: 'Elma Bahçesi',
    emoji: '🍎',
    x: -118,
    z: 0,
    r: 56,
    gateAngle: 0, // +X side facing village plaza
    gatePos: { x: -62, z: 0 },
    color: '#ef4444',
    accent: 0xe53935,
  },
  pear: {
    id: 'pear',
    name: 'Armut Bahçesi',
    emoji: '🍐',
    x: 0,
    z: -120,
    r: 56,
    gateAngle: Math.PI / 2, // +Z side facing village plaza
    gatePos: { x: 0, z: -64 },
    color: '#84cc16',
    accent: 0x84cc16,
  },
  orange: {
    id: 'orange',
    name: 'Portakal Bahçesi',
    emoji: '🍊',
    x: 118,
    z: 0,
    r: 56,
    gateAngle: Math.PI, // -X side facing village plaza
    gatePos: { x: 62, z: 0 },
    color: '#f97316',
    accent: 0xf97316,
  },
};

export const FRUIT_DEFS = {
  apple: {
    id: 'apple',
    name: 'Elma',
    emoji: '🍎',
    value: 10,
    color: 0xdc2626,
    emissive: 0x3b0808,
    radius: 0.37,
    respawn: 11,
  },
  pear: {
    id: 'pear',
    name: 'Armut',
    emoji: '🍐',
    value: 22,
    color: 0x8bc34a,
    emissive: 0x1e3508,
    radius: 0.34,
    respawn: 13,
  },
  orange: {
    id: 'orange',
    name: 'Portakal',
    emoji: '🍊',
    value: 40,
    color: 0xf97316,
    emissive: 0x4a1d00,
    radius: 0.38,
    respawn: 15,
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
  const distCenter = Math.hypot(x, z);
  const plazaBlend = smoothstep(34, 62, distCenter);

  // Also keep each orchard interior very gently sloped so fences & gates sit level and clean!
  let orchardFlat = 1.0;
  for (const o of Object.values(ORCHARDS)) {
    const d = Math.hypot(x - o.x, z - o.z);
    orchardFlat = Math.min(orchardFlat, smoothstep(o.r - 12, o.r + 18, d));
  }

  let h =
    Math.sin(x * 0.022) * Math.cos(z * 0.02) * 3.0 +
    Math.sin(x * 0.05 + 1.2) * Math.sin(z * 0.046 - 0.9) * 1.1;

  h *= plazaBlend * orchardFlat;

  // Scenic pond basin in South
  const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
  if (distPond < POND_POS.r + 14) {
    const t = 1 - smoothstep(POND_POS.r - 5, POND_POS.r + 13, distPond);
    h = h * (1 - t) - 2.6 * t;
  }

  // Smooth bounded alpine hills enclosing the 520m valley (no corner spikes!)
  if (distCenter > PLAY_RADIUS - 10) {
    const rimT = smoothstep(PLAY_RADIUS - 10, PLAY_RADIUS + 46, distCenter);
    const ang = Math.atan2(z, x);
    const ridgeNoise =
      0.7 +
      0.2 * Math.sin(ang * 5.0 + 0.5) +
      0.16 * Math.sin(ang * 9.0 - 1.0) +
      0.09 * Math.cos(ang * 13.0 + 0.3);
    const rimHeight = rimT * 28 * ridgeNoise;
    h = h * (1 - rimT * 0.4) + rimHeight;
  }

  return h;
}

export function getZoneName(x, z) {
  if (Math.hypot(x, z) < 36) return '🏡 Köy Meydanı';
  if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 10) return '💧 Zümrüt Gölet';
  if (Math.hypot(x - ORCHARDS.apple.x, z - ORCHARDS.apple.z) < ORCHARDS.apple.r + 4) return '🍎 Elma Bahçesi';
  if (Math.hypot(x - ORCHARDS.pear.x, z - ORCHARDS.pear.z) < ORCHARDS.pear.r + 4) return '🍐 Armut Bahçesi';
  if (Math.hypot(x - ORCHARDS.orange.x, z - ORCHARDS.orange.z) < ORCHARDS.orange.r + 4) return '🍊 Portakal Bahçesi';
  return '🌿 Kır Yolu';
}

function isOnPath(x, z) {
  const toApple = Math.abs(z) < 4.0 && x < -14 && x > -70;
  const toOrange = Math.abs(z) < 4.0 && x > 14 && x < 70;
  const toPear = Math.abs(x) < 4.0 && z < -14 && z > -70;
  const toPond = Math.abs(x + 6) < 3.6 && z > 14 && z < 84;
  const plaza = Math.hypot(x, z) < 23;
  return toApple || toOrange || toPear || toPond || plaza;
}

// ---------- Detailed Multi-Part Fruits (Apple, Pear, Orange ONLY) ----------
const orangePeelMat = new THREE.MeshStandardMaterial({
  map: createOrangePeelTexture(),
  roughness: 0.48,
  metalness: 0.02,
});
const appleMat = new THREE.MeshStandardMaterial({
  color: 0xdc2626,
  emissive: 0x3b0808,
  emissiveIntensity: 0.14,
  roughness: 0.24,
  metalness: 0.05,
});
const appleGoldBlushMat = new THREE.MeshStandardMaterial({
  color: 0xf59e0b,
  roughness: 0.3,
  transparent: true,
  opacity: 0.32,
});
const pearMat = new THREE.MeshStandardMaterial({
  color: 0x8bc34a,
  emissive: 0x1a2e08,
  emissiveIntensity: 0.12,
  roughness: 0.32,
});
const stemMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
const leafAccentMat = new THREE.MeshStandardMaterial({ color: 0x226622, roughness: 0.7 });

function makeFruitMesh(fruitType) {
  const g = new THREE.Group();

  if (fruitType === 'apple') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), appleMat);
    body.scale.set(1.04, 0.9, 1.04);
    body.castShadow = true;
    g.add(body);
    // Subtle sunlit side blush
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.366, 10, 8, 0, Math.PI, 0.5, 1.2), appleGoldBlushMat);
    blush.scale.set(1.04, 0.9, 1.04);
    g.add(blush);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.22, 6), stemMat);
    stem.position.y = 0.36;
    stem.rotation.z = 0.22;
    g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), leafAccentMat);
    leaf.scale.set(1.5, 0.32, 0.8);
    leaf.position.set(0.12, 0.39, 0);
    leaf.rotation.z = 0.48;
    g.add(leaf);
  } else if (fruitType === 'pear') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), pearMat);
    belly.position.y = -0.1;
    belly.scale.set(1.0, 0.96, 1.0);
    belly.castShadow = true;
    g.add(belly);
    const neck = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), pearMat);
    neck.position.y = 0.22;
    neck.scale.set(0.95, 1.3, 0.95);
    neck.castShadow = true;
    g.add(neck);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.22, 6), stemMat);
    stem.position.y = 0.52;
    stem.rotation.z = -0.18;
    g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), leafAccentMat);
    leaf.scale.set(1.4, 0.3, 0.8);
    leaf.position.set(-0.1, 0.54, 0);
    leaf.rotation.z = -0.5;
    g.add(leaf);
  } else {
    // Textured dimpled orange + green calyx star
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), orangePeelMat);
    body.scale.set(1.02, 0.96, 1.02);
    body.castShadow = true;
    g.add(body);
    const calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.04, 0.08, 6), leafAccentMat);
    calyx.position.y = 0.36;
    g.add(calyx);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), leafAccentMat);
    leaf.scale.set(1.5, 0.28, 0.85);
    leaf.position.set(0.14, 0.38, 0);
    leaf.rotation.z = 0.35;
    g.add(leaf);
  }

  return g;
}

const sharedTrunkGeo = new THREE.CylinderGeometry(0.28, 0.5, 3.6, 8);
const sharedBranchGeo = new THREE.CylinderGeometry(0.11, 0.21, 1.9, 6);
const sharedPuffGeo = new THREE.IcosahedronGeometry(1, 1);

function makeTree({
  x, z, y, scale, foliageColor, foliageColor2, fruitType, rand, barkMat, colliders, fruits, castShadow,
}) {
  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const trunk = new THREE.Mesh(sharedTrunkGeo, barkMat);
  trunk.scale.setScalar(scale);
  trunk.position.y = 1.7 * scale - 0.2;
  trunk.castShadow = castShadow;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Root flare
  const root = new THREE.Mesh(
    new THREE.ConeGeometry(0.75 * scale, 0.8 * scale, 7),
    barkMat
  );
  root.position.y = 0.28 * scale;
  tree.add(root);

  for (let b = 0; b < 2; b++) {
    const br = new THREE.Mesh(sharedBranchGeo, barkMat);
    const a = b * Math.PI + rand() * 1.1;
    br.scale.setScalar(scale * 0.9);
    br.position.set(Math.cos(a) * 0.56 * scale, 2.7 * scale, Math.sin(a) * 0.56 * scale);
    br.rotation.z = Math.cos(a) * 0.65;
    br.rotation.x = Math.sin(a) * 0.65;
    tree.add(br);
  }

  const leafMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.84, flatShading: true });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: foliageColor2, roughness: 0.84, flatShading: true });

  [
    [0, 4.5, 0, 2.35, leafMat],
    [1.3, 3.75, 0.72, 1.6, leafMat2],
    [-1.28, 3.82, -0.58, 1.62, leafMat],
    [0.36, 3.65, -1.25, 1.56, leafMat2],
    [-0.48, 3.7, 1.24, 1.52, leafMat],
    [0.2, 5.35, -0.1, 1.45, leafMat2],
  ].forEach(([ox, oy, oz, r, mat]) => {
    const puff = new THREE.Mesh(sharedPuffGeo, mat);
    puff.position.set(ox * scale, oy * scale, oz * scale);
    puff.scale.setScalar(r * scale);
    puff.castShadow = castShadow;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  colliders.push({ x, z, r: 0.62 * scale });

  const def = FRUIT_DEFS[fruitType];
  const count = 4 + Math.floor(rand() * 2);
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + rand() * 0.55;
    const dist = (1.72 + rand() * 0.72) * scale;
    const fy = 2.0 + rand() * 1.6 * Math.min(scale, 1.15);
    const mesh = makeFruitMesh(fruitType);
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

  return tree;
}

// ---------- Separate Fenced Orchard Enclosure + Stone Arch Gate ----------
function buildOrchardEnclosure(scene, orchard, woodMat, lockedInitially) {
  const fencePosts = [];
  const segments = 46;
  const fenceMat = woodMat;
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.94, flatShading: true });
  const gatePos = new THREE.Vector3(orchard.gatePos.x, getTerrainHeight(orchard.gatePos.x, orchard.gatePos.z), orchard.gatePos.z);

  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    let diff = Math.abs(((a - orchard.gateAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    // Leave wide welcoming opening around the stone archway gate
    if (diff < 0.145) continue;

    const fx = orchard.x + Math.cos(a) * orchard.r;
    const fz = orchard.z + Math.sin(a) * orchard.r;
    const fy = getTerrainHeight(fx, fz);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.0, 0.32), fenceMat);
    post.position.set(fx, fy + 0.85, fz);
    post.castShadow = true;
    scene.add(post);
    fencePosts.push({ x: fx, z: fz });

    // Horizontal rail connecting to next post if next isn't the gate gap
    const nextA = ((i + 1) / segments) * Math.PI * 2;
    const nextDiff = Math.abs(((nextA - orchard.gateAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (nextDiff >= 0.145) {
      const nx = orchard.x + Math.cos(nextA) * orchard.r;
      const nz = orchard.z + Math.sin(nextA) * orchard.r;
      const ny = getTerrainHeight(nx, nz);
      const len = Math.hypot(nx - fx, nz - fz);
      const mx = (fx + nx) / 2;
      const mz = (fz + nz) / 2;
      const my = (fy + ny) / 2;
      const yaw = Math.atan2(nx - fx, nz - fz);
      [0.65, 1.32].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, len + 0.1), fenceMat);
        rail.position.set(mx, my + ry, mz);
        rail.rotation.y = yaw;
        scene.add(rail);
      });
    }
  }

  // Stone Archway Gate
  const gateGroup = new THREE.Group();
  gateGroup.position.copy(gatePos);
  // Orient archway perpendicular to entry avenue
  gateGroup.rotation.y = orchard.id === 'pear' ? 0 : Math.PI / 2;

  [-5.4, 5.4].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6.2, 1.6), stoneMat);
    pillar.position.set(px, 2.9, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    gateGroup.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 2.0), stoneMat);
    cap.position.set(px, 6.1, 0);
    gateGroup.add(cap);
    // Warm gate lantern
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe082 })
    );
    lantern.position.set(px, 6.7, 0);
    gateGroup.add(lantern);
  });

  // Overhead wooden beam + colorful orchard banner sign
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.9, 1.0), fenceMat);
  beam.position.set(0, 5.9, 0);
  beam.castShadow = true;
  gateGroup.add(beam);

  const signMat = new THREE.MeshStandardMaterial({
    map: createSignTexture(`${orchard.emoji} ${orchard.name.toUpperCase()}`, '#4e331b', orchard.color, '#fff8e1'),
    roughness: 0.78,
  });
  const signFront = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.55, 0.16), signMat);
  signFront.position.set(0, 6.1, 0.56);
  gateGroup.add(signFront);
  const signBack = signFront.clone();
  signBack.position.z = -0.56;
  gateGroup.add(signBack);

  // Lock barrier bars + glowing seal (hidden/opened once unlocked!)
  const barrier = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 4.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.9 })
    );
    bar.position.set(i * 1.25, 2.4, 0);
    barrier.add(bar);
  }
  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.35, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x3f2a17, roughness: 0.9 })
  );
  crossbar.position.y = 2.6;
  barrier.add(crossbar);

  const lockGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.75,
    })
  );
  lockGlow.position.set(0, 2.6, 0);
  barrier.add(lockGlow);

  barrier.visible = lockedInitially;
  gateGroup.add(barrier);
  scene.add(gateGroup);

  return { orchard, gateGroup, barrier, lockGlow, gatePos };
}

// ---------- Market Stand (Sell Fruits) ----------
function makeMarketStand(scene, woodMat, colliders) {
  const g = new THREE.Group();
  const y = getTerrainHeight(MARKET_POS.x, MARKET_POS.z);
  MARKET_POS.y = y;
  g.position.set(MARKET_POS.x, y, MARKET_POS.z);
  g.rotation.y = 0.48;

  const stone = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.36, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x9e9a8f, roughness: 0.95 })
  );
  stone.position.y = 0.06;
  stone.receiveShadow = true;
  g.add(stone);

  const woodDark = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 2.4), woodMat);
  counter.position.set(0, 0.85, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const top = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.22, 2.7), woodDark);
  top.position.set(0, 1.62, 0);
  top.castShadow = true;
  g.add(top);

  [[-3.4, -1.0], [3.4, -1.0], [-3.4, 1.0], [3.4, 1.0]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.0, 8), woodDark);
    post.position.set(px, 2.0, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Red/cream striped awning
  const stripes = 7;
  const sw = 7.8 / stripes;
  for (let i = 0; i < stripes; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(sw, 0.16, 3.6),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xc82820 : 0xfff8e1, roughness: 0.72 })
    );
    stripe.position.set(-3.9 + sw * (i + 0.5), 4.05, 0.12);
    stripe.rotation.x = 0.18;
    stripe.castShadow = true;
    g.add(stripe);
  }

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.98, 0.16),
    new THREE.MeshStandardMaterial({ map: createSignTexture('🏪 KÖY PAZARI', '#664226', '#fbbf24'), roughness: 0.78 })
  );
  sign.position.set(0, 4.75, 1.05);
  g.add(sign);

  // Display ONLY the 3 fruit types
  ['apple', 'pear', 'orange'].forEach((type, idx) => {
    const cx = -2.0 + idx * 2.0;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.0), woodMat);
    crate.position.set(cx, 1.84, 0.15);
    g.add(crate);
    for (let j = 0; j < 3; j++) {
      const m = makeFruitMesh(type);
      m.scale.setScalar(0.65);
      m.position.set(cx + (j - 1) * 0.36, 2.15, 0.15 + (j === 1 ? -0.15 : 0.12));
      g.add(m);
    }
  });

  // Glowing golden ring + gentle light pillar
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 2.2, 36, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 19;
  g.add(beacon);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 4.95, 36),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.14, 3.1);
  g.add(ring);

  // Shopkeeper NPC
  const npc = new THREE.Group();
  npc.position.set(0, 0.18, -1.8);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.5, 1.25, 10),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 })
  );
  body.position.y = 0.65;
  npc.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.65 })
  );
  head.position.y = 1.58;
  npc.add(head);
  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.64, 0.25, 12),
    new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.9 })
  );
  hat.position.y = 1.9;
  npc.add(hat);
  g.add(npc);

  scene.add(g);
  colliders.push({ x: MARKET_POS.x, z: MARKET_POS.z, r: 3.6 });
  return { beacon, ring };
}

// ---------- Dedicated Upgrade Workshop Shed (Geliştirme Kulübesi) ----------
function makeWorkshopShed(scene, woodMat, colliders) {
  const g = new THREE.Group();
  const y = getTerrainHeight(WORKSHOP_POS.x, WORKSHOP_POS.z);
  WORKSHOP_POS.y = y;
  g.position.set(WORKSHOP_POS.x, y, WORKSHOP_POS.z);
  g.rotation.y = -0.48;

  const stone = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.38, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x8a867c, roughness: 0.95 })
  );
  stone.position.y = 0.08;
  stone.receiveShadow = true;
  g.add(stone);

  const darkWood = new THREE.MeshStandardMaterial({ color: 0x4e321a, roughness: 0.92 });
  // Back wall + side walls (open front inviting shed!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.2, 0.36), woodMat);
  backWall.position.set(0, 2.25, -2.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  [-4.05, 4.05].forEach((sx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.2, 4.8), woodMat);
    sideWall.position.set(sx, 2.25, -0.2);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    g.add(sideWall);
  });

  // Corner timber beams
  [[-4.05, 2.2], [4.05, 2.2], [-4.05, -2.5], [4.05, -2.5]].forEach(([bx, bz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.42), darkWood);
    post.position.set(bx, 2.3, bz);
    post.castShadow = true;
    g.add(post);
  });

  // Sloped teal-slate shingled cabin roof
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1f5c63, roughness: 0.78, flatShading: true });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.34, 6.8), roofMat);
  roof.position.set(0, 4.65, -0.1);
  roof.rotation.x = 0.2;
  roof.castShadow = true;
  g.add(roof);

  // Shed Signboard
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.05, 0.16),
    new THREE.MeshStandardMaterial({ map: createSignTexture('🔨 GELİŞTİRME KULÜBESİ', '#1d4d52', '#5eead4'), roughness: 0.78 })
  );
  sign.position.set(0, 5.2, 2.65);
  g.add(sign);

  // Workbench & anvil inside
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.25), darkWood);
  bench.position.set(-1.3, 0.72, -1.55);
  bench.castShadow = true;
  g.add(bench);

  const anvil = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.65, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.4 })
  );
  anvil.position.set(-2.6, 1.52, -1.55);
  g.add(anvil);

  // Display actual miniature 3D models of Kova, Çuval & El Arabası!
  const kovaProp = buildGearMesh('kova').root;
  kovaProp.position.set(-1.1, 1.48, -1.45);
  kovaProp.scale.setScalar(1.2);
  g.add(kovaProp);

  const cuvalProp = buildGearMesh('cuval').root;
  cuvalProp.position.set(0.15, 1.58, -1.45);
  cuvalProp.scale.setScalar(1.15);
  g.add(cuvalProp);

  const wheelProp = buildGearMesh('el_arabasi').root;
  wheelProp.position.set(2.3, 0.65, -0.4);
  wheelProp.rotation.y = 0.5;
  wheelProp.scale.setScalar(0.88);
  g.add(wheelProp);

  // Hanging glowing lantern + warm interior fill light
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x99f6e4 })
  );
  lantern.position.set(0, 3.85, 2.0);
  g.add(lantern);

  const shedLight = new THREE.PointLight(0xe6fffa, 3.8, 16, 1.6);
  shedLight.position.set(0, 3.3, 0.2);
  g.add(shedLight);

  // Teal glowing ground interaction ring & beacon
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 2.2, 34, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 18;
  g.add(beacon);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 5.05, 36),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.14, 3.6);
  g.add(ring);

  scene.add(g);
  colliders.push({ x: WORKSHOP_POS.x, z: WORKSHOP_POS.z, r: 4.1 });
  return { beacon, ring };
}

function makeFarmhouse(scene, woodMat, colliders, x, z, rotY, roofHex, scale = 1) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 1.8, 7.8),
    new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 })
  );
  base.position.y = -0.35;
  base.receiveShadow = true;
  g.add(base);

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 5.4, 7.2),
    new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.9 })
  );
  walls.position.y = 3.05;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(7.5, 4.4, 4),
    new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.78, flatShading: true })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.7;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.22), woodMat);
  door.position.set(0, 1.65, 3.65);
  g.add(door);

  const winMat = new THREE.MeshStandardMaterial({ color: 0x90caf9, emissive: 0x244670, emissiveIntensity: 0.4 });
  [-2.65, 2.65].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.38, 0.2), winMat);
    win.position.set(wx, 3.35, 3.65);
    g.add(win);
  });

  const chim = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 3.2, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.9 })
  );
  chim.position.set(2.4, 7.8, -1.2);
  g.add(chim);

  scene.add(g);
  colliders.push({ x, z, r: 5.8 * scale });
}

function makeWindmill(scene, colliders, x, z, rotY) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.9, 1.8, 10),
    new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 })
  );
  base.position.y = -0.25;
  g.add(base);

  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 3.15, 14.0, 10),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.9, flatShading: true })
  );
  tower.position.y = 7.3;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 2.9, 10),
    new THREE.MeshStandardMaterial({ color: 0x8d4a2b, roughness: 0.8 })
  );
  cap.position.y = 15.5;
  cap.castShadow = true;
  g.add(cap);

  const blades = new THREE.Group();
  blades.position.set(0, 12.6, 2.2);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.65 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group();
    b.rotation.z = (i * Math.PI) / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 7.0, 0.22), armMat);
    arm.position.y = 3.5;
    b.add(arm);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.38, 5.1, 0.08), bladeMat);
    sail.position.set(0.7, 4.1, 0.05);
    sail.castShadow = true;
    b.add(sail);
    blades.add(b);
  }
  g.add(blades);

  scene.add(g);
  colliders.push({ x, z, r: 3.7 });
  return blades;
}

function makeBench(scene, woodMat, x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z), z);
  g.rotation.y = rotY;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.68), woodMat);
  seat.position.y = 0.56;
  seat.castShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.12), woodMat);
  back.position.set(0, 0.98, -0.28);
  g.add(back);
  [-0.95, 0.95].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.58), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    leg.position.set(lx, 0.28, 0);
    g.add(leg);
  });
  scene.add(g);
}

function makeSignpost(scene, x, z, rotY, label) {
  const y = getTerrainHeight(x, z);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 2.7, 6),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 })
  );
  post.position.y = 1.3;
  post.castShadow = true;
  g.add(post);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.84, 0.14),
    new THREE.MeshStandardMaterial({ map: createSignTexture(label), roughness: 0.8 })
  );
  board.position.set(0, 2.28, 0.15);
  board.castShadow = true;
  g.add(board);
  scene.add(g);
}

function makeLampPost(scene, x, z) {
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z), z);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.13, 4.1, 6),
    new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.5, metalness: 0.6 })
  );
  pole.position.y = 2.0;
  pole.castShadow = true;
  g.add(pole);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  globe.position.y = 4.25;
  g.add(globe);
  scene.add(g);
}

function makeBee(center, radius, phase, orchardId) {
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
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), wingMat);
  wingL.position.set(-0.22, 0.16, 0);
  g.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = 0.22;
  g.add(wingR);
  return { mesh: g, wingL, wingR, center: center.clone(), radius, phase, speed: 1.5 + Math.random() * 0.9, stingCooldown: 0, orchardId };
}

export function buildWorld(scene, initialUnlocked) {
  const rand = seededRandom(20261231);
  const colliders = [];
  const fruits = [];
  const bees = [];
  const butterflies = [];
  const birds = [];
  const clouds = [];

  const grassTex = createGrassDetailTexture();
  const bumpTex = createTerrainBumpTexture();
  const cobbleTex = createCobbleTexture();
  const barkTex = createBarkTexture();
  const woodTex = createWoodTexture();
  const waterTex = createWaterTexture();

  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.96 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });

  const skyDome = createSkyDome(new THREE.Vector3(75, 82, 58));
  scene.add(skyDome);

  // Terrain mesh (520x520m!)
  const segs = 148;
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
    const distCenter = Math.hypot(x, z);
    const inApple = Math.hypot(x - ORCHARDS.apple.x, z - ORCHARDS.apple.z) < ORCHARDS.apple.r;
    const inPear = Math.hypot(x - ORCHARDS.pear.x, z - ORCHARDS.pear.z) < ORCHARDS.pear.r;
    const inOrange = Math.hypot(x - ORCHARDS.orange.x, z - ORCHARDS.orange.z) < ORCHARDS.orange.r;

    if (y < WATER_LEVEL + 0.55 && distPond < POND_POS.r + 9) {
      tmpColor.setHex(0xe0d19a);
    } else if (isOnPath(x, z)) {
      tmpColor.setHex(0xcfae82);
    } else if (distCenter > PLAY_RADIUS + 6) {
      tmpColor.setHex(0x3a6d36).lerp(new THREE.Color(0x6d7d74), smoothstep(10, 32, y));
    } else if (inApple) {
      tmpColor.setHex(0x4b9433);
    } else if (inPear) {
      tmpColor.setHex(0x6ca83b);
    } else if (inOrange) {
      tmpColor.setHex(0x7fb036);
    } else {
      const shade = 0.88 + Math.sin(x * 0.06) * Math.cos(z * 0.06) * 0.12;
      tmpColor.setRGB(0.32 * shade, 0.62 * shade, 0.24 * shade);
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
      bumpMap: bumpTex,
      bumpScale: 0.18,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Cobblestone circular village plaza overlay
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(21, 40),
    new THREE.MeshStandardMaterial({ map: cobbleTex, bumpMap: cobbleTex, bumpScale: 0.08, roughness: 0.9 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.05;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Pond water + lilies + pier
  const waterGeo = new THREE.CircleGeometry(POND_POS.r + 3.5, 42);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x38bdf8,
      emissive: 0x0b4a6e,
      emissiveIntensity: 0.22,
      roughness: 0.1,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );
  water.position.set(POND_POS.x, WATER_LEVEL, POND_POS.z);
  scene.add(water);

  // Wooden pier leading out to pond
  const pier = new THREE.Group();
  pier.position.set(POND_POS.x + 10, WATER_LEVEL + 0.56, POND_POS.z - 22);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 12), woodMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pier.add(deck);
  for (let i = -2; i <= 2; i++) {
    [-1.65, 1.65].forEach((px) => {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.8, 6), barkMat);
      pile.position.set(px, -0.8, i * 2.5);
      pier.add(pile);
    });
  }
  scene.add(pier);

  // Lilies & lotus blossoms
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.72 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.45 });
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2;
    const d = 4 + rand() * (POND_POS.r - 8);
    const lx = POND_POS.x + Math.cos(a) * d;
    const lz = POND_POS.z + Math.sin(a) * d;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.0 + rand() * 0.6, 1.0, 0.09, 12), lilyMat);
    pad.position.set(lx, WATER_LEVEL + 0.05, lz);
    scene.add(pad);
    if (i % 3 === 0) {
      const lotus = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), lotusMat);
      lotus.position.set(lx, WATER_LEVEL + 0.25, lz);
      scene.add(lotus);
    }
  }

  // Village Square Landmarks
  const market = makeMarketStand(scene, woodMat, colliders);
  const workshop = makeWorkshopShed(scene, woodMat, colliders);
  makeFarmhouse(scene, woodMat, colliders, -30, -28, 0.55, 0xb91c1c, 1.05);
  makeFarmhouse(scene, woodMat, colliders, 32, -26, -0.62, 0xb45309, 0.92);
  const windmillBlades1 = makeWindmill(scene, colliders, 32, 30, -0.7);
  const windmillBlades2 = makeWindmill(scene, colliders, -34, 30, 0.8);

  // Guiding signposts at village exits
  makeSignpost(scene, -24, 5, Math.PI / 2, '← 🍎 Elma Bahçesi');
  makeSignpost(scene, 24, 5, -Math.PI / 2, '🍊 Portakal Bahçesi →');
  makeSignpost(scene, 0, -26, 0, '↑ 🍐 Armut Bahçesi');

  // Village lanterns, benches, barrels & hay bales
  [[-16, 14], [16, 14], [-18, -4], [18, -4], [-8, -22], [8, -22]].forEach(([lx, lz]) => makeLampPost(scene, lx, lz));
  makeBench(scene, woodMat, -14, 7, 0.5);
  makeBench(scene, woodMat, 14, 7, -0.5);
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xe6be5a, roughness: 0.96 });
  [[25, -18], [26.8, -17.6], [25.9, -17.8, 1.0]].forEach(([hx, hz, ey = 0]) => {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.4, 10), hayMat);
    bale.rotation.z = Math.PI / 2;
    bale.position.set(hx, getTerrainHeight(hx, hz) + 0.85 + ey, hz);
    bale.castShadow = true;
    scene.add(bale);
  });

  // Build the 3 Separate Fenced Orchards + Gates
  const gates = {
    apple: buildOrchardEnclosure(scene, ORCHARDS.apple, woodMat, !initialUnlocked.apple),
    pear: buildOrchardEnclosure(scene, ORCHARDS.pear, woodMat, !initialUnlocked.pear),
    orange: buildOrchardEnclosure(scene, ORCHARDS.orange, woodMat, !initialUnlocked.orange),
  };

  // Populate trees ONLY inside their matching orchard!
  const treeDots = [];
  let shadowBudget = 0;

  function fillOrchard(orchard, targetCount, color1, color2) {
    const pts = [];
    for (let i = 0; i < 320 && pts.length < targetCount; i++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * (orchard.r - 8);
      const x = orchard.x + Math.cos(a) * d;
      const z = orchard.z + Math.sin(a) * d;
      // Leave clear entry corridor right inside the gate
      if (Math.hypot(x - orchard.gatePos.x, z - orchard.gatePos.z) < 12) continue;
      if (pts.some((p) => Math.hypot(p.x - x, p.z - z) < 11.2)) continue;
      pts.push({ x, z });
      const y = getTerrainHeight(x, z);
      const castShadow = shadowBudget < 85;
      if (castShadow) shadowBudget++;
      const tree = makeTree({
        x, z, y,
        scale: 0.94 + rand() * 0.28,
        foliageColor: color1,
        foliageColor2: color2,
        fruitType: orchard.id,
        rand, barkMat, colliders, fruits, castShadow,
      });
      scene.add(tree);
      treeDots.push({ x, z, color: orchard.color });

      if (pts.length % 7 === 0) {
        const bee = makeBee(new THREE.Vector3(x, y + 3.0, z), 3.3, rand() * Math.PI * 2, orchard.id);
        scene.add(bee.mesh);
        bees.push(bee);
      }
    }
  }

  fillOrchard(ORCHARDS.apple, 42, 0x2f7d2b, 0x459937);
  fillOrchard(ORCHARDS.pear, 42, 0x568b2e, 0x73aa3d);
  fillOrchard(ORCHARDS.orange, 44, 0x216b2d, 0x388e3c);

  // Surrounding instanced pine forest (340 trees!)
  const pineCount = 340;
  const pineTrunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.32, 0.54, 2.8, 6),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 }),
    pineCount
  );
  const pineCones1 = new THREE.InstancedMesh(
    new THREE.ConeGeometry(2.8, 4.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x1d4b26, roughness: 0.9, flatShading: true }),
    pineCount
  );
  const pineCones2 = new THREE.InstancedMesh(
    new THREE.ConeGeometry(2.2, 4.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x286333, roughness: 0.9, flatShading: true }),
    pineCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pineCount; i++) {
    const layer = i < 150 ? 0 : 1;
    const ang = (i / (layer === 0 ? 150 : 190)) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    const r = PLAY_RADIUS + 5 + layer * 20 + rand() * 16;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const y = getTerrainHeight(x, z);
    const sc = 1.15 + rand() * 1.1;

    dummy.position.set(x, y + 1.3 * sc, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    pineTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 3.8 * sc, z);
    dummy.updateMatrix();
    pineCones1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 6.4 * sc, z);
    dummy.scale.setScalar(sc * 0.78);
    dummy.updateMatrix();
    pineCones2.setMatrixAt(i, dummy.matrix);
  }
  scene.add(pineTrunks, pineCones1, pineCones2);

  // Wildflowers (850 instanced)
  const flowerCount = 850;
  const flowerInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.72 }),
    flowerCount
  );
  const fColors = [0xfff176, 0xff80ab, 0xffffff, 0x80d8ff, 0xffab40];
  const col = new THREE.Color();
  for (let i = 0; i < flowerCount; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 24 + Math.sqrt(rand()) * (PLAY_RADIUS - 30);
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

  // Grass tufts (1100 instanced)
  const tuftCount = 1100;
  const tuftInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.2, 0.78, 4),
    new THREE.MeshStandardMaterial({ color: 0x4b8f2d, roughness: 0.9, flatShading: true }),
    tuftCount
  );
  for (let i = 0; i < tuftCount; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 23 + Math.sqrt(rand()) * (PLAY_RADIUS - 28);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 3) {
      dummy.scale.setScalar(0);
    } else {
      const s = 0.7 + rand() * 0.95;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.3 * s, z);
      dummy.rotation.set((rand() - 0.5) * 0.15, rand() * Math.PI, (rand() - 0.5) * 0.15);
      dummy.scale.set(s, s * (0.8 + rand() * 0.6), s);
    }
    dummy.updateMatrix();
    tuftInst.setMatrixAt(i, dummy.matrix);
    col.setHex(rand() > 0.5 ? 0x4d992f : 0x62ad38);
    tuftInst.setColorAt(i, col);
  }
  tuftInst.instanceColor.needsUpdate = true;
  scene.add(tuftInst);

  // Volumetric clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, flatShading: true });
  for (let i = 0; i < 34; i++) {
    const cg = new THREE.Group();
    const parts = 4 + Math.floor(rand() * 3);
    for (let j = 0; j < parts; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(5.0 + rand() * 3.8, 1), cloudMat);
      puff.position.set((j - parts / 2) * 5.6, rand() * 2.0, (rand() - 0.5) * 3.5);
      puff.scale.y = 0.55;
      cg.add(puff);
    }
    cg.position.set(-250 + rand() * 500, 56 + rand() * 28, -250 + rand() * 500);
    scene.add(cg);
    clouds.push({ mesh: cg, speed: 1.5 + rand() * 2.2 });
  }

  // Butterflies & Birds
  const bColors = [0xfef08a, 0xf9a8d4, 0x93c5fd, 0xffffff];
  for (let i = 0; i < 38; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 12 + rand() * 145;
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const cy = getTerrainHeight(cx, cz) + 2.0 + rand() * 2.0;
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

  const birdMat = new THREE.MeshBasicMaterial({ color: 0x263238, side: THREE.DoubleSide });
  for (let i = 0; i < 20; i++) {
    const bg = new THREE.Group();
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), birdMat);
    wl.position.x = -0.6;
    const wr = wl.clone();
    wr.position.x = 0.6;
    bg.add(wl, wr);
    scene.add(bg);
    birds.push({ mesh: bg, wl, wr, radius: 55 + rand() * 125, height: 28 + rand() * 22, speed: 0.13 + rand() * 0.12, phase: rand() * Math.PI * 2 });
  }

  // Soft sunlit pollen motes
  const moteCount = 380;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (rand() - 0.5) * 280;
    motePositions[i * 3 + 1] = 1.5 + rand() * 18;
    motePositions[i * 3 + 2] = (rand() - 0.5) * 280;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: createSoftParticleTexture(),
      color: 0xfff8b5,
      size: 0.78,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(motes);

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
    workshop,
    gates,
    windmillBlades: [windmillBlades1, windmillBlades2],
    treeDots,
  };
}
