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

export const WORLD_SIZE = 1040;
export const WORLD_HALF = WORLD_SIZE / 2;
export const PLAY_RADIUS = 458;

export const MARKET_POS = new THREE.Vector3(-12, 0, -10);
export const WORKSHOP_POS = new THREE.Vector3(12, 0, -10);
export const POND_POS = { x: 0, z: 168, r: 42 };
export const WATER_LEVEL = -0.35;

// Each orchard radius is 178m (vs 56m in v3): area = pi*178^2 = 10.1× larger!
export const GATE_HALF_ANGLE = 0.06;

export const ORCHARDS = {
  apple: {
    id: 'apple',
    name: 'Elma Bahçesi',
    emoji: '🍎',
    x: -262,
    z: 0,
    r: 178,
    gateAngle: 0,
    gatePos: { x: -84, z: 0 },
    barnPos: { x: -262, z: 0 },
    color: '#ef4444',
    accent: 0xe53935,
  },
  pear: {
    id: 'pear',
    name: 'Armut Bahçesi',
    emoji: '🍐',
    x: 0,
    z: -264,
    r: 178,
    gateAngle: Math.PI / 2,
    gatePos: { x: 0, z: -86 },
    barnPos: { x: 0, z: -264 },
    color: '#84cc16',
    accent: 0x84cc16,
  },
  orange: {
    id: 'orange',
    name: 'Portakal Bahçesi',
    emoji: '🍊',
    x: 262,
    z: 0,
    r: 178,
    gateAngle: Math.PI,
    gatePos: { x: 84, z: 0 },
    barnPos: { x: 262, z: 0 },
    color: '#f97316',
    accent: 0xf97316,
  },
};

export const WAYSTONES = [
  { id: 'plaza', name: 'Köy Meydanı', emoji: '🏡', x: 0, z: 18, req: null },
  { id: 'apple', name: 'Elma Bahçesi', emoji: '🍎', x: -102, z: 0, req: 'apple' },
  { id: 'pear', name: 'Armut Bahçesi', emoji: '🍐', x: 0, z: -104, req: 'pear' },
  { id: 'orange', name: 'Portakal Bahçesi', emoji: '🍊', x: 102, z: 0, req: 'orange' },
  { id: 'pond', name: 'Zümrüt Gölet', emoji: '💧', x: 0, z: 112, req: null },
];

export const FRUIT_DEFS = {
  apple: { id: 'apple', name: 'Elma', emoji: '🍎', value: 10, color: 0xdc2626, radius: 0.42, respawn: 11 },
  pear: { id: 'pear', name: 'Armut', emoji: '🍐', value: 22, color: 0x8bc34a, radius: 0.39, respawn: 13 },
  orange: { id: 'orange', name: 'Portakal', emoji: '🍊', value: 40, color: 0xf97316, radius: 0.43, respawn: 15 },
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
  const plazaBlend = smoothstep(38, 72, distCenter);

  // Keep orchard gate zones & central barns flat & grounded while letting outer orchard rows gently undulate
  let gateFlat = 1.0;
  for (const o of Object.values(ORCHARDS)) {
    const dg = Math.hypot(x - o.gatePos.x, z - o.gatePos.z);
    gateFlat = Math.min(gateFlat, smoothstep(14, 34, dg));
    const db = Math.hypot(x - o.barnPos.x, z - o.barnPos.z);
    gateFlat = Math.min(gateFlat, smoothstep(16, 40, db));
  }

  let h =
    Math.sin(x * 0.013) * Math.cos(z * 0.012) * 3.8 +
    Math.sin(x * 0.031 + 1.1) * Math.sin(z * 0.029 - 0.8) * 1.4;

  h *= plazaBlend * gateFlat;

  // Scenic pond basin in South
  const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
  if (distPond < POND_POS.r + 18) {
    const t = 1 - smoothstep(POND_POS.r - 6, POND_POS.r + 16, distPond);
    h = h * (1 - t) - 2.8 * t;
  }

  // Smooth bounded alpine mountain ring enclosing the 1040m valley (no corner spikes!)
  if (distCenter > PLAY_RADIUS - 14) {
    const rimT = smoothstep(PLAY_RADIUS - 14, PLAY_RADIUS + 62, distCenter);
    const ang = Math.atan2(z, x);
    const ridgeNoise =
      0.7 +
      0.2 * Math.sin(ang * 5.0 + 0.5) +
      0.16 * Math.sin(ang * 9.0 - 1.0) +
      0.1 * Math.cos(ang * 13.0 + 0.3);
    const rimHeight = rimT * 42 * ridgeNoise;
    h = h * (1 - rimT * 0.35) + rimHeight;
  }

  return h;
}

export function getZoneName(x, z) {
  if (Math.hypot(x, z) < 38) return '🏡 Köy Meydanı';
  if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 14) return '💧 Zümrüt Gölet';
  if (Math.hypot(x - ORCHARDS.apple.x, z - ORCHARDS.apple.z) < ORCHARDS.apple.r + 5) return '🍎 Elma Bahçesi';
  if (Math.hypot(x - ORCHARDS.pear.x, z - ORCHARDS.pear.z) < ORCHARDS.pear.r + 5) return '🍐 Armut Bahçesi';
  if (Math.hypot(x - ORCHARDS.orange.x, z - ORCHARDS.orange.z) < ORCHARDS.orange.r + 5) return '🍊 Portakal Bahçesi';
  return '🌿 Kır Yolu';
}

function isOnPath(x, z) {
  const toApple = Math.abs(z) < 4.5 && x < -14 && x > -262;
  const toOrange = Math.abs(z) < 4.5 && x > 14 && x < 262;
  const toPear = Math.abs(x) < 4.5 && z < -14 && z > -264;
  const toPond = Math.abs(x) < 4.2 && z > 14 && z < 130;
  const plaza = Math.hypot(x, z) < 24;
  return toApple || toOrange || toPear || toPond || plaza;
}

// ---------- Orchard Fence & Stone Arch Gate (Instanced for huge 178m radius!) ----------
function buildOrchardEnclosure(scene, orchard, woodMat, lockedInitially) {
  const segments = 124; // crisp smooth perimeter around r = 178m
  const fencePosts = [];
  const railMatrices = [];
  const postMatrices = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const diff = Math.abs(((a - orchard.gateAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (diff < GATE_HALF_ANGLE) continue;

    const fx = orchard.x + Math.cos(a) * orchard.r;
    const fz = orchard.z + Math.sin(a) * orchard.r;
    const fy = getTerrainHeight(fx, fz);

    dummy.position.set(fx, fy + 0.9, fz);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postMatrices.push(dummy.matrix.clone());
    fencePosts.push({ x: fx, z: fz });

    const nextA = ((i + 1) / segments) * Math.PI * 2;
    const nextDiff = Math.abs(((nextA - orchard.gateAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (nextDiff >= GATE_HALF_ANGLE) {
      const nx = orchard.x + Math.cos(nextA) * orchard.r;
      const nz = orchard.z + Math.sin(nextA) * orchard.r;
      const ny = getTerrainHeight(nx, nz);
      const len = Math.hypot(nx - fx, nz - fz);
      const mx = (fx + nx) / 2;
      const mz = (fz + nz) / 2;
      const my = (fy + ny) / 2;
      const yaw = Math.atan2(nx - fx, nz - fz);
      [0.65, 1.38].forEach((ry) => {
        dummy.position.set(mx, my + ry, mz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, len + 0.14);
        dummy.updateMatrix();
        railMatrices.push(dummy.matrix.clone());
      });
    }
  }

  const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 2.2, 0.36), woodMat, postMatrices.length);
  postMatrices.forEach((m, idx) => postInst.setMatrixAt(idx, m));
  scene.add(postInst);

  const railInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.2, 1), woodMat, railMatrices.length);
  railMatrices.forEach((m, idx) => railInst.setMatrixAt(idx, m));
  scene.add(railInst);

  // Grand Stone Archway Gate
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.94, flatShading: true });
  const gatePos = new THREE.Vector3(orchard.gatePos.x, getTerrainHeight(orchard.gatePos.x, orchard.gatePos.z), orchard.gatePos.z);
  const gateGroup = new THREE.Group();
  gateGroup.position.copy(gatePos);
  gateGroup.rotation.y = orchard.id === 'pear' ? 0 : Math.PI / 2;

  [-6.8, 6.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 7.6, 1.9), stoneMat);
    pillar.position.set(px, 3.6, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    gateGroup.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 2.4), stoneMat);
    cap.position.set(px, 7.4, 0);
    gateGroup.add(cap);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe082 })
    );
    lantern.position.set(px, 8.15, 0);
    gateGroup.add(lantern);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.1, 1.2), woodMat);
  beam.position.set(0, 7.2, 0);
  beam.castShadow = true;
  gateGroup.add(beam);

  const signMat = new THREE.MeshStandardMaterial({
    map: createSignTexture(`${orchard.emoji} ${orchard.name.toUpperCase()}`, '#4e331b', orchard.color, '#fff8e1'),
    roughness: 0.78,
  });
  const signFront = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.9, 0.18), signMat);
  signFront.position.set(0, 7.4, 0.68);
  gateGroup.add(signFront);
  const signBack = signFront.clone();
  signBack.position.z = -0.68;
  gateGroup.add(signBack);

  const barrier = new THREE.Group();
  for (let i = -4; i <= 4; i++) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 5.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.9 })
    );
    bar.position.set(i * 1.25, 2.9, 0);
    barrier.add(bar);
  }
  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.42, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x3f2a17, roughness: 0.9 })
  );
  crossbar.position.y = 3.2;
  barrier.add(crossbar);

  const lockGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.15, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.78,
    })
  );
  lockGlow.position.set(0, 3.2, 0);
  barrier.add(lockGlow);
  barrier.visible = lockedInitially;
  gateGroup.add(barrier);
  scene.add(gateGroup);

  return { orchard, gateGroup, barrier, lockGlow, gatePos };
}

// ---------- Field Barn + Deposit Crate inside each massive orchard! ----------
function makeOrchardBarn(scene, orchard, woodMat, colliders, fieldDepots) {
  const bx = orchard.barnPos.x;
  const bz = orchard.barnPos.z;
  const by = getTerrainHeight(bx, bz);
  const g = new THREE.Group();
  g.position.set(bx, by, bz);
  g.rotation.y = orchard.id === 'pear' ? 0 : orchard.id === 'apple' ? Math.PI / 2 : -Math.PI / 2;

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(15, 1.4, 11),
    new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 })
  );
  base.position.y = -0.35;
  base.receiveShadow = true;
  g.add(base);

  const barnMat = new THREE.MeshStandardMaterial({ color: orchard.accent, roughness: 0.85 });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(14, 7.6, 10), barnMat);
  walls.position.y = 4.1;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // White X barn door trim
  const door = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 0.25), new THREE.MeshStandardMaterial({ color: 0xfff8e1, roughness: 0.85 }));
  door.position.set(0, 2.9, 5.06);
  g.add(door);

  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 8.8, 4.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x453022, roughness: 0.88, flatShading: true })
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.22, 1, 0.94);
  roof.position.y = 10.1;
  roof.castShadow = true;
  g.add(roof);

  // Tall beacon so player sees barn landmark from afar inside the 10x orchard!
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 2.8, 48, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: orchard.accent,
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beacon.position.y = 26;
  g.add(beacon);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.35, 0.16),
    new THREE.MeshStandardMaterial({ map: createSignTexture(`${orchard.emoji} AMBAR & SATIŞ`, '#3f2814', orchard.color), roughness: 0.8 })
  );
  sign.position.set(0, 6.8, 5.18);
  g.add(sign);

  // Glowing depot ring in front of barn
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.8, 32),
    new THREE.MeshBasicMaterial({ color: orchard.accent, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.16, 7.6);
  g.add(ring);

  // Wooden crates beside barn
  [-4.6, 4.6].forEach((cx) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 1.4), woodMat);
    crate.position.set(cx, 0.85, 6.2);
    crate.castShadow = true;
    g.add(crate);
  });

  scene.add(g);
  colliders.push({ x: bx, z: bz, r: 7.4 });

  const localRingWorld = new THREE.Vector3(0, 0, 7.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(g.position);
  fieldDepots.push({ orchardId: orchard.id, name: `${orchard.name} Ambarı`, pos: localRingWorld, ring });
}

// ---------- Fast-Travel Waystone Obelisk ----------
function makeWaystone(scene, ws, waystoneMeshes) {
  const y = getTerrainHeight(ws.x, ws.z);
  const g = new THREE.Group();
  g.position.set(ws.x, y, ws.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.4, 0.55, 8), stoneMat);
  base.position.y = 0.22;
  base.receiveShadow = true;
  g.add(base);

  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 3.2, 6), stoneMat);
  obelisk.position.y = 1.9;
  obelisk.castShadow = true;
  g.add(obelisk);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.48, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.6,
    })
  );
  crystal.position.y = 4.0;
  g.add(crystal);

  scene.add(g);
  waystoneMeshes.push({ ws, crystal });
}

// ---------- Market Stand (Village Square: +15% Village Bonus!) ----------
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
    new THREE.BoxGeometry(4.6, 1.0, 0.16),
    new THREE.MeshStandardMaterial({ map: createSignTexture('🏪 KÖY PAZARI (+%15)', '#664226', '#fbbf24'), roughness: 0.78 })
  );
  sign.position.set(0, 4.75, 1.05);
  g.add(sign);

  // Sample fruit displays
  [
    { x: -2.0, col: 0xdc2626 },
    { x: 0.0, col: 0x8bc34a },
    { x: 2.0, col: 0xf97316 },
  ].forEach(({ x: cx, col }) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.0), woodMat);
    crate.position.set(cx, 1.84, 0.15);
    g.add(crate);
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 8),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
      );
      m.position.set(cx + (j - 1) * 0.38, 2.15, 0.15 + (j === 1 ? -0.15 : 0.12));
      g.add(m);
    }
  });

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 2.3, 42, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false })
  );
  beacon.position.y = 22;
  g.add(beacon);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 4.95, 36),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.14, 3.1);
  g.add(ring);

  const npc = new THREE.Group();
  npc.position.set(0, 0.18, -1.8);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 1.25, 10), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.8 }));
  body.position.y = 0.65;
  npc.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.65 }));
  head.position.y = 1.58;
  npc.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.64, 0.25, 12), new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.9 }));
  hat.position.y = 1.9;
  npc.add(hat);
  g.add(npc);

  scene.add(g);
  colliders.push({ x: MARKET_POS.x, z: MARKET_POS.z, r: 3.6 });
  return { beacon, ring };
}

// ---------- Dedicated Workshop Shed (Geliştirme Kulübesi) ----------
function makeWorkshopShed(scene, woodMat, colliders) {
  const g = new THREE.Group();
  const y = getTerrainHeight(WORKSHOP_POS.x, WORKSHOP_POS.z);
  WORKSHOP_POS.y = y;
  g.position.set(WORKSHOP_POS.x, y, WORKSHOP_POS.z);
  g.rotation.y = -0.48;

  const stone = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.38, 6.2), new THREE.MeshStandardMaterial({ color: 0x8a867c, roughness: 0.95 }));
  stone.position.y = 0.08;
  stone.receiveShadow = true;
  g.add(stone);

  const darkWood = new THREE.MeshStandardMaterial({ color: 0x4e321a, roughness: 0.92 });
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

  [[-4.05, 2.2], [4.05, 2.2], [-4.05, -2.5], [4.05, -2.5]].forEach(([bx, bz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.42), darkWood);
    post.position.set(bx, 2.3, bz);
    post.castShadow = true;
    g.add(post);
  });

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 0.34, 6.8),
    new THREE.MeshStandardMaterial({ color: 0x1f5c63, roughness: 0.78, flatShading: true })
  );
  roof.position.set(0, 4.65, -0.1);
  roof.rotation.x = 0.2;
  roof.castShadow = true;
  g.add(roof);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.05, 0.16),
    new THREE.MeshStandardMaterial({ map: createSignTexture('🔨 GELİŞTİRME KULÜBESİ', '#1d4d52', '#5eead4'), roughness: 0.78 })
  );
  sign.position.set(0, 5.2, 2.65);
  g.add(sign);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.25), darkWood);
  bench.position.set(-1.3, 0.72, -1.55);
  g.add(bench);

  const anvil = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.65, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.4 })
  );
  anvil.position.set(-2.6, 1.52, -1.55);
  g.add(anvil);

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

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0x99f6e4 }));
  lantern.position.set(0, 3.85, 2.0);
  g.add(lantern);

  const shedLight = new THREE.PointLight(0xe6fffa, 4.2, 18, 1.5);
  shedLight.position.set(0, 3.2, 0.2);
  g.add(shedLight);

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 2.3, 40, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false })
  );
  beacon.position.y = 21;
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

  const base = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.8, 7.8), new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 }));
  base.position.y = -0.35;
  base.receiveShadow = true;
  g.add(base);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.4, 7.2), new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.9 }));
  walls.position.y = 3.05;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 4.4, 4), new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.78, flatShading: true }));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.7;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.22), woodMat);
  door.position.set(0, 1.65, 3.65);
  g.add(door);

  const winMat = new THREE.MeshStandardMaterial({ color: 0x90caf9, emissive: 0x244670, emissiveIntensity: 0.42 });
  [-2.65, 2.65].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.38, 0.2), winMat);
    win.position.set(wx, 3.35, 3.65);
    g.add(win);
  });

  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.1), new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.9 }));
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
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.9, 1.8, 10), new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 }));
  base.position.y = -0.25;
  g.add(base);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 3.15, 14.0, 10), new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.9, flatShading: true }));
  tower.position.y = 7.3;
  tower.castShadow = true;
  g.add(tower);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.9, 10), new THREE.MeshStandardMaterial({ color: 0x8d4a2b, roughness: 0.8 }));
  cap.position.y = 15.5;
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
    b.add(sail);
    blades.add(b);
  }
  g.add(blades);
  scene.add(g);
  colliders.push({ x, z, r: 3.7 });
  return blades;
}

function makeScarecrow(scene, x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z), z);
  g.rotation.y = rotY;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.95 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 6), wood);
  pole.position.y = 1.5;
  g.add(pole);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.12), wood);
  bar.position.y = 2.0;
  g.add(bar);
  const coat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.45), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.9 }));
  coat.position.y = 1.7;
  g.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 7), new THREE.MeshStandardMaterial({ color: 0xe6be5a, roughness: 0.95 }));
  head.position.y = 2.5;
  g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 }));
  hat.position.y = 2.95;
  g.add(hat);
  scene.add(g);
}

function makeSheep(cx, cz, rand) {
  const g = new THREE.Group();
  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, flatShading: true });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), woolMat);
  body.scale.set(0.95, 0.85, 1.3);
  body.position.y = 0.78;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 7), legMat);
  head.position.set(0, 0.98, 0.78);
  g.add(head);
  [[-0.28, 0.35], [0.28, 0.35], [-0.28, -0.35], [0.28, -0.35]].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 6), legMat);
    l.position.set(lx, 0.28, lz);
    g.add(l);
  });
  const y = getTerrainHeight(cx, cz);
  g.position.set(cx, y, cz);
  return { mesh: g, cx, cz, phase: rand() * Math.PI * 2, radius: 5 + rand() * 8, speed: 0.25 + rand() * 0.25 };
}

function makeSignpost(scene, x, z, rotY, label) {
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z), z);
  g.rotation.y = rotY;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 6), new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.95 }));
  post.position.y = 1.3;
  post.castShadow = true;
  g.add(post);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.88, 0.14),
    new THREE.MeshStandardMaterial({ map: createSignTexture(label), roughness: 0.8 })
  );
  board.position.set(0, 2.3, 0.15);
  board.castShadow = true;
  g.add(board);
  scene.add(g);
}

function makeLampPost(scene, x, z, lampGlobes) {
  const g = new THREE.Group();
  g.position.set(x, getTerrainHeight(x, z), z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.1, 6), new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.5, metalness: 0.6 }));
  pole.position.y = 2.0;
  pole.castShadow = true;
  g.add(pole);
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), globeMat);
  globe.position.y = 4.28;
  g.add(globe);
  scene.add(g);
  lampGlobes.push(globeMat);
}

function makeBee(center, radius, phase, orchardId) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
  body.scale.set(1, 0.9, 1.35);
  g.add(body);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 6, 10), new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.8 })));
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), wingMat);
  wingL.position.set(-0.22, 0.16, 0);
  g.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = 0.22;
  g.add(wingR);
  return { mesh: g, wingL, wingR, center: center.clone(), radius, phase, speed: 1.45 + Math.random() * 0.95, stingCooldown: 0, orchardId };
}

export function buildWorld(scene, initialUnlocked) {
  const rand = seededRandom(20261299);
  const colliders = [];
  const fruits = [];
  const bees = [];
  const butterflies = [];
  const birds = [];
  const sheep = [];
  const clouds = [];
  const fieldDepots = [];
  const waystoneMeshes = [];
  const lampGlobes = [];

  const grassTex = createGrassDetailTexture();
  grassTex.repeat.set(78, 78);
  const bumpTex = createTerrainBumpTexture();
  bumpTex.repeat.set(82, 82);
  const cobbleTex = createCobbleTexture();
  const barkTex = createBarkTexture();
  const woodTex = createWoodTexture();
  const waterTex = createWaterTexture();

  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.96 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.9 });

  const skyDome = createSkyDome(new THREE.Vector3(85, 92, 65));
  scene.add(skyDome);

  // Terrain mesh (1040×1040m!)
  const segs = 168;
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

    if (y < WATER_LEVEL + 0.6 && distPond < POND_POS.r + 12) {
      tmpColor.setHex(0xe2d29b);
    } else if (isOnPath(x, z)) {
      tmpColor.setHex(0xcfae82);
    } else if (distCenter > PLAY_RADIUS + 8) {
      tmpColor.setHex(0x3a6d36).lerp(new THREE.Color(0x6d7d74), smoothstep(14, 42, y));
    } else if (inApple) {
      tmpColor.setHex(0x4b9433);
    } else if (inPear) {
      tmpColor.setHex(0x6da93a);
    } else if (inOrange) {
      tmpColor.setHex(0x80b035);
    } else {
      const shade = 0.88 + Math.sin(x * 0.03) * Math.cos(z * 0.03) * 0.12;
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
    new THREE.MeshStandardMaterial({ vertexColors: true, map: grassTex, bumpMap: bumpTex, bumpScale: 0.18, roughness: 0.96 })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Cobblestone plaza
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(22, 42),
    new THREE.MeshStandardMaterial({ map: cobbleTex, bumpMap: cobbleTex, bumpScale: 0.08, roughness: 0.9 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.06;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Pond + pier + bobbing rowboat + stone waterfall cliff
  const waterGeo = new THREE.CircleGeometry(POND_POS.r + 4, 48);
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

  // Pier at North shore of Pond
  const pier = new THREE.Group();
  pier.position.set(0, WATER_LEVEL + 0.56, 130);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 15), woodMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pier.add(deck);
  for (let i = -2; i <= 2; i++) {
    [-1.85, 1.85].forEach((px) => {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.0, 6), barkMat);
      pile.position.set(px, -0.85, i * 3.0);
      pier.add(pile);
    });
  }
  scene.add(pier);

  // Bobbing wooden rowboat
  const rowboat = new THREE.Group();
  rowboat.position.set(12, WATER_LEVEL + 0.15, 162);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 4.4), woodMat);
  rowboat.add(hull);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.55), new THREE.MeshStandardMaterial({ color: 0x5d4037 }));
  seat.position.y = 0.35;
  rowboat.add(seat);
  scene.add(rowboat);

  // Lilies & Lotus blossoms
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.72 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.45 });
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2;
    const d = 5 + rand() * (POND_POS.r - 9);
    const lx = POND_POS.x + Math.cos(a) * d;
    const lz = POND_POS.z + Math.sin(a) * d;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1 + rand() * 0.7, 1.1, 0.09, 12), lilyMat);
    pad.position.set(lx, WATER_LEVEL + 0.05, lz);
    scene.add(pad);
    if (i % 3 === 0) {
      const lotus = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), lotusMat);
      lotus.position.set(lx, WATER_LEVEL + 0.28, lz);
      scene.add(lotus);
    }
  }

  // Village Square Landmarks
  const market = makeMarketStand(scene, woodMat, colliders);
  const workshop = makeWorkshopShed(scene, woodMat, colliders);
  makeFarmhouse(scene, woodMat, colliders, -34, -30, 0.55, 0xb91c1c, 1.08);
  makeFarmhouse(scene, woodMat, colliders, 36, -28, -0.62, 0xb45309, 0.95);
  const windmillBlades = [
    makeWindmill(scene, colliders, 38, 34, -0.7),
    makeWindmill(scene, colliders, -38, 34, 0.8),
  ];

  // Waystone Obelisks
  WAYSTONES.forEach((ws) => makeWaystone(scene, ws, waystoneMeshes));

  // Signposts
  makeSignpost(scene, -26, 6, Math.PI / 2, '← 🍎 Elma Bahçesi (10x)');
  makeSignpost(scene, 26, 6, -Math.PI / 2, '🍊 Portakal Bahçesi (10x) →');
  makeSignpost(scene, 0, -28, 0, '↑ 🍐 Armut Bahçesi (10x)');
  makeSignpost(scene, 7, 28, Math.PI, '↓ 💧 Zümrüt Gölet');

  // Avenue lantern posts all the way to the 3 grand gates!
  [[-16, 14], [16, 14], [-18, -4], [18, -4], [-8, -22], [8, -22]].forEach(([x, z]) => makeLampPost(scene, x, z, lampGlobes));
  for (let d = 38; d <= 72; d += 22) {
    makeLampPost(scene, -d, 5.5, lampGlobes);
    makeLampPost(scene, d, 5.5, lampGlobes);
    makeLampPost(scene, 5.5, -d, lampGlobes);
  }

  // Roaming sheep in the village meadows!
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2;
    const r = 42 + rand() * 34;
    const s = makeSheep(Math.cos(a) * r, Math.sin(a) * r, rand);
    // Avoid spawning inside pond or right on roads
    if (isOnPath(s.cx, s.cz) || Math.hypot(s.cx - POND_POS.x, s.cz - POND_POS.z) < POND_POS.r + 8) continue;
    scene.add(s.mesh);
    sheep.push(s);
  }

  // Build 3 Giant 10× Fenced Orchards + Gates + Central Field Barns
  const gates = {
    apple: buildOrchardEnclosure(scene, ORCHARDS.apple, woodMat, !initialUnlocked.apple),
    pear: buildOrchardEnclosure(scene, ORCHARDS.pear, woodMat, !initialUnlocked.pear),
    orange: buildOrchardEnclosure(scene, ORCHARDS.orange, woodMat, !initialUnlocked.orange),
  };
  makeOrchardBarn(scene, ORCHARDS.apple, woodMat, colliders, fieldDepots);
  makeOrchardBarn(scene, ORCHARDS.pear, woodMat, colliders, fieldDepots);
  makeOrchardBarn(scene, ORCHARDS.orange, woodMat, colliders, fieldDepots);

  // ---------- 540 Fruit Trees via InstancedMesh (180 per 10× orchard!) ----------
  const TREES_PER_ORCHARD = 180;
  const TOTAL_TREES = TREES_PER_ORCHARD * 3;
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.56, 3.8, 7), barkMat, TOTAL_TREES);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  const crownInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.85, 1), new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }), TOTAL_TREES * 3);
  crownInst.receiveShadow = true;

  // Instanced fruits (4 per tree = 2,160 total!)
  const FRUITS_PER_TREE = 4;
  const fruitMeshes = {
    apple: new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.25 }), TREES_PER_ORCHARD * FRUITS_PER_TREE),
    pear: new THREE.InstancedMesh(new THREE.SphereGeometry(0.39, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.3 }), TREES_PER_ORCHARD * FRUITS_PER_TREE),
    orange: new THREE.InstancedMesh(new THREE.SphereGeometry(0.43, 10, 8), new THREE.MeshStandardMaterial({ map: createOrangePeelTexture(), roughness: 0.4 }), TREES_PER_ORCHARD * FRUITS_PER_TREE),
  };
  // Golden glowing halos for rare golden variant fruits (~6% chance = ~130 across map!)
  const maxGolden = 260;
  const goldenHaloInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.68, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.32, depthWrite: false }),
    maxGolden
  );
  let goldenHaloCount = 0;

  const dummy = new THREE.Object3D();
  const colorObj = new THREE.Color();
  const treeDots = [];
  let tIdx = 0;
  let cIdx = 0;

  function fillGiantOrchard(orchard, foliagePalette) {
    const fMesh = fruitMeshes[orchard.id];
    let fIdx = 0;
    const pts = [];

    for (let i = 0; i < 1200 && pts.length < TREES_PER_ORCHARD; i++) {
      const a = rand() * Math.PI * 2;
      const d = 18 + Math.sqrt(rand()) * (orchard.r - 27);
      const x = orchard.x + Math.cos(a) * d;
      const z = orchard.z + Math.sin(a) * d;
      // Clear avenue near gate and around central barn
      if (Math.hypot(x - orchard.gatePos.x, z - orchard.gatePos.z) < 16) continue;
      if (Math.hypot(x - orchard.barnPos.x, z - orchard.barnPos.z) < 18) continue;
      if (pts.some((p) => Math.hypot(p.x - x, p.z - z) < 14.5)) continue;

      pts.push({ x, z });
      const y = getTerrainHeight(x, z);
      const sc = 0.96 + rand() * 0.38;

      dummy.position.set(x, y + 1.8 * sc, z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(tIdx++, dummy.matrix);
      colliders.push({ x, z, r: 0.72 * sc });

      // 3 overlapping lush crown puffs per tree
      const puffs = [
        [0, 4.7, 0, 1.0],
        [1.45, 3.85, 0.85, 0.72],
        [-1.35, 3.9, -0.75, 0.74],
      ];
      puffs.forEach(([ox, oy, oz, r], pi) => {
        dummy.position.set(x + ox * sc, y + oy * sc, z + oz * sc);
        dummy.scale.set(r * sc, r * sc * 0.88, r * sc);
        dummy.updateMatrix();
        crownInst.setMatrixAt(cIdx, dummy.matrix);
        colorObj.setHex(foliagePalette[(pts.length + pi) % foliagePalette.length]);
        crownInst.setColorAt(cIdx, colorObj);
        cIdx++;
      });

      // Sample dots for minimap (every 2nd tree keeps radar crisp!)
      if (pts.length % 2 === 0) treeDots.push({ x, z, color: orchard.color });

      // Scarecrow guard occasionally inside the rows
      if (pts.length % 28 === 5) makeScarecrow(scene, x + 5, z + 5, rand() * Math.PI);

      // Gentle patrolling bees deeper inside orchards
      if (pts.length % 15 === 0 && bees.length < 36) {
        const bee = makeBee(new THREE.Vector3(x, y + 3.2, z), 3.6, rand() * Math.PI * 2, orchard.id);
        scene.add(bee.mesh);
        bees.push(bee);
      }

      // 4 hanging fruits per tree
      for (let j = 0; j < FRUITS_PER_TREE; j++) {
        const fa = (j / FRUITS_PER_TREE) * Math.PI * 2 + rand() * 0.6;
        const fd = (2.15 + rand() * 0.85) * sc;
        const fy = 2.0 + rand() * 1.9 * Math.min(sc, 1.2);
        const fx = x + Math.cos(fa) * fd;
        const fz = z + Math.sin(fa) * fd;
        const fwy = y + fy;
        const isGolden = rand() < 0.055 && goldenHaloCount < maxGolden;

        const scaleY = orchard.id === 'pear' ? 1.32 : orchard.id === 'apple' ? 0.92 : 0.97;
        dummy.position.set(fx, fwy, fz);
        dummy.rotation.set(0, rand() * Math.PI, 0);
        dummy.scale.set(isGolden ? 1.25 : 1, (isGolden ? 1.25 : 1) * scaleY, isGolden ? 1.25 : 1);
        dummy.updateMatrix();
        fMesh.setMatrixAt(fIdx, dummy.matrix);

        if (isGolden) {
          colorObj.setHex(0xffd700);
        } else {
          colorObj.setHex(FRUIT_DEFS[orchard.id].color);
        }
        fMesh.setColorAt(fIdx, colorObj);

        let haloIdx = -1;
        if (isGolden) {
          haloIdx = goldenHaloCount++;
          dummy.position.set(fx, fwy, fz);
          dummy.scale.setScalar(1.1);
          dummy.updateMatrix();
          goldenHaloInst.setMatrixAt(haloIdx, dummy.matrix);
        }

        fruits.push({
          type: orchard.id,
          def: FRUIT_DEFS[orchard.id],
          instanceIndex: fIdx,
          haloIdx,
          isGolden,
          scaleY,
          worldPos: new THREE.Vector3(fx, fwy, fz),
          picked: false,
          respawnTimer: 0,
        });
        fIdx++;
      }
    }

    fMesh.count = fIdx;
    fMesh.instanceMatrix.needsUpdate = true;
    if (fMesh.instanceColor) fMesh.instanceColor.needsUpdate = true;
  }

  fillGiantOrchard(ORCHARDS.apple, [0x2e7d2b, 0x3f8f34, 0x4ea33e]);
  fillGiantOrchard(ORCHARDS.pear, [0x558b2f, 0x6ea63a, 0x7fb846]);
  fillGiantOrchard(ORCHARDS.orange, [0x1f662a, 0x2f7d38, 0x3c9142]);

  trunkInst.count = tIdx;
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.count = cIdx;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  goldenHaloInst.count = goldenHaloCount;
  goldenHaloInst.instanceMatrix.needsUpdate = true;

  scene.add(trunkInst, crownInst, fruitMeshes.apple, fruitMeshes.pear, fruitMeshes.orange, goldenHaloInst);

  // ---------- Outer Pine Forest (480 instanced!) ----------
  const pineCount = 480;
  const pineTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.72, 3.6, 6), new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 }), pineCount);
  const pineCones1 = new THREE.InstancedMesh(new THREE.ConeGeometry(3.8, 6.2, 7), new THREE.MeshStandardMaterial({ color: 0x1d4b26, roughness: 0.9, flatShading: true }), pineCount);
  const pineCones2 = new THREE.InstancedMesh(new THREE.ConeGeometry(3.0, 5.6, 7), new THREE.MeshStandardMaterial({ color: 0x286333, roughness: 0.9, flatShading: true }), pineCount);
  for (let i = 0; i < pineCount; i++) {
    const layer = i < 220 ? 0 : 1;
    const ang = (i / (layer === 0 ? 220 : 260)) * Math.PI * 2 + (rand() - 0.5) * 0.06;
    const r = PLAY_RADIUS + 8 + layer * 28 + rand() * 20;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const y = getTerrainHeight(x, z);
    const sc = 1.25 + rand() * 1.25;

    dummy.position.set(x, y + 1.8 * sc, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    pineTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 5.0 * sc, z);
    dummy.updateMatrix();
    pineCones1.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 8.2 * sc, z);
    dummy.scale.setScalar(sc * 0.76);
    dummy.updateMatrix();
    pineCones2.setMatrixAt(i, dummy.matrix);
  }
  scene.add(pineTrunks, pineCones1, pineCones2);

  // Wildflowers (1600) & Grass Tufts (2400) across the giant valley
  const flowerCount = 1600;
  const flowerInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ roughness: 0.72 }), flowerCount);
  const fColors = [0xfff176, 0xff80ab, 0xffffff, 0x80d8ff, 0xffab40];
  for (let i = 0; i < flowerCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 26 + Math.sqrt(rand()) * (PLAY_RADIUS - 36);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 4) {
      dummy.scale.setScalar(0);
    } else {
      const s = 0.75 + rand() * 0.85;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.18 * s, z);
      dummy.rotation.set(rand(), rand(), rand());
      dummy.scale.setScalar(s);
    }
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    colorObj.setHex(fColors[i % fColors.length]);
    flowerInst.setColorAt(i, colorObj);
  }
  flowerInst.instanceColor.needsUpdate = true;
  scene.add(flowerInst);

  const tuftCount = 2400;
  const tuftInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.82, 4), new THREE.MeshStandardMaterial({ color: 0x4b8f2d, roughness: 0.9, flatShading: true }), tuftCount);
  for (let i = 0; i < tuftCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 25 + Math.sqrt(rand()) * (PLAY_RADIUS - 34);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 4) {
      dummy.scale.setScalar(0);
    } else {
      const s = 0.7 + rand() * 1.0;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.32 * s, z);
      dummy.rotation.set((rand() - 0.5) * 0.15, rand() * Math.PI, (rand() - 0.5) * 0.15);
      dummy.scale.set(s, s * (0.8 + rand() * 0.6), s);
    }
    dummy.updateMatrix();
    tuftInst.setMatrixAt(i, dummy.matrix);
    colorObj.setHex(rand() > 0.5 ? 0x4d992f : 0x62ad38);
    tuftInst.setColorAt(i, colorObj);
  }
  tuftInst.instanceColor.needsUpdate = true;
  scene.add(tuftInst);

  // Volumetric Clouds spanning the giant valley
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, flatShading: true });
  for (let i = 0; i < 46; i++) {
    const cg = new THREE.Group();
    const parts = 4 + Math.floor(rand() * 3);
    for (let j = 0; j < parts; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(7.5 + rand() * 5.0, 1), cloudMat);
      puff.position.set((j - parts / 2) * 8.2, rand() * 2.8, (rand() - 0.5) * 5.0);
      puff.scale.y = 0.52;
      cg.add(puff);
    }
    cg.position.set(-480 + rand() * 960, 72 + rand() * 34, -480 + rand() * 960);
    scene.add(cg);
    clouds.push({ mesh: cg, speed: 2.2 + rand() * 3.0 });
  }

  // Soaring Birds & Butterflies
  const bColors = [0xfef08a, 0xf9a8d4, 0x93c5fd, 0xffffff];
  for (let i = 0; i < 42; i++) {
    const ang = rand() * Math.PI * 2;
    const r = 14 + rand() * 260;
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const cy = getTerrainHeight(cx, cz) + 2.2 + rand() * 2.2;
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
  for (let i = 0; i < 28; i++) {
    const bg = new THREE.Group();
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.45), birdMat);
    wl.position.x = -0.7;
    const wr = wl.clone();
    wr.position.x = 0.7;
    bg.add(wl, wr);
    scene.add(bg);
    birds.push({ mesh: bg, wl, wr, radius: 70 + rand() * 260, height: 34 + rand() * 28, speed: 0.1 + rand() * 0.12, phase: rand() * Math.PI * 2 });
  }

  // Soft sunlit pollen orbs
  const moteCount = 460;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (rand() - 0.5) * 440;
    motePositions[i * 3 + 1] = 1.5 + rand() * 22;
    motePositions[i * 3 + 2] = (rand() - 0.5) * 440;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      map: createSoftParticleTexture(),
      color: 0xfff8b5,
      size: 0.88,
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
    fruitMeshes,
    goldenHaloInst,
    bees,
    butterflies,
    birds,
    sheep,
    clouds,
    water,
    waterTex,
    rowboat,
    motes,
    skyDome,
    market,
    workshop,
    fieldDepots,
    waystoneMeshes,
    lampGlobes,
    gates,
    windmillBlades,
    treeDots,
  };
}
