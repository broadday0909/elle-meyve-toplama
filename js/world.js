import * as THREE from '../vendor/three.module.min.js';
import {
  createGrassDetailTexture,
  createFoliageTexture,
  createGrassCardTexture,
  createContactShadowTexture,
  createWallAOTexture,
  createLanternGlowTexture,
  createSmokeTexture,
  createLightBeamTexture,
  createCobbleTexture,
  createCobbleBumpTexture,
  createBarkTexture,
  createWoodTexture,
  createShingleTexture,
  createAppleSkinTexture,
  createPearSkinTexture,
  createOrangePeelTexture,
  createWaterTexture,
  createWaterfallTexture,
  createSoftCloudTexture,
  createSignTexture,
  createSoftParticleTexture,
  createSkyDome,
} from './textures.js';
import { buildGearMesh } from './items.js';

export const WORLD_SIZE = 1560;
export const WORLD_HALF = WORLD_SIZE / 2;
export const PLAY_RADIUS = 690;

export const MARKET_POS = new THREE.Vector3(-13, 0, -10);
export const WORKSHOP_POS = new THREE.Vector3(13, 0, -10);
export const FOUNTAIN_POS = new THREE.Vector3(0, 0, 2);
export const POND_POS = { x: 0, z: 242, r: 58 };
export const APIARY_POS = { x: -120, z: 196 };
export const WATER_LEVEL = -0.35;
export const GATE_HALF_ANGLE = 0.052; // ~13m wide grand archway opening at r = 250m

// Each orchard radius is 250m (~196,350 m² — ~2× v4 and ~20× v3!)
export const ORCHARDS = {
  apple: {
    id: 'apple',
    name: 'Elma Bahçesi',
    emoji: '🍎',
    x: -390,
    z: 0,
    r: 250,
    gateAngle: 0,
    gatePos: { x: -140, z: 0 },
    barnPos: { x: -390, z: 0 },
    color: '#ef4444',
    accent: 0xc82d2d,
  },
  pear: {
    id: 'pear',
    name: 'Armut Bahçesi',
    emoji: '🍐',
    x: 0,
    z: -392,
    r: 250,
    gateAngle: Math.PI / 2,
    gatePos: { x: 0, z: -142 },
    barnPos: { x: 0, z: -392 },
    color: '#84cc16',
    accent: 0x4d8b2e,
  },
  orange: {
    id: 'orange',
    name: 'Portakal Bahçesi',
    emoji: '🍊',
    x: 390,
    z: 0,
    r: 250,
    gateAngle: Math.PI,
    gatePos: { x: 140, z: 0 },
    barnPos: { x: 390, z: 0 },
    color: '#f97316',
    accent: 0xd96814,
  },
};

export const WAYSTONES = [
  { id: 'plaza', name: 'Köy Meydanı', emoji: '🏡', x: 9, z: 20, req: null },
  { id: 'apple', name: 'Elma Bahçesi', emoji: '🍎', x: -162, z: 0, req: 'apple' },
  { id: 'pear', name: 'Armut Bahçesi', emoji: '🍐', x: 0, z: -164, req: 'pear' },
  { id: 'orange', name: 'Portakal Bahçesi', emoji: '🍊', x: 162, z: 0, req: 'orange' },
  { id: 'pond', name: 'Zümrüt Gölet', emoji: '💧', x: 0, z: 168, req: null },
];

export const FRUIT_DEFS = {
  apple: { id: 'apple', name: 'Elma', emoji: '🍎', value: 10, color: 0xdc2626, radius: 0.44, respawn: 11 },
  pear: { id: 'pear', name: 'Armut', emoji: '🍐', value: 22, color: 0x8bc34a, radius: 0.42, respawn: 13 },
  orange: { id: 'orange', name: 'Portakal', emoji: '🍊', value: 40, color: 0xf97316, radius: 0.45, respawn: 15 },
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
  const plazaBlend = smoothstep(42, 82, distCenter);

  let gateFlat = 1.0;
  for (const o of Object.values(ORCHARDS)) {
    gateFlat = Math.min(gateFlat, smoothstep(18, 42, Math.hypot(x - o.gatePos.x, z - o.gatePos.z)));
    gateFlat = Math.min(gateFlat, smoothstep(20, 48, Math.hypot(x - o.barnPos.x, z - o.barnPos.z)));
  }

  let h =
    Math.sin(x * 0.009) * Math.cos(z * 0.0085) * 4.8 +
    Math.sin(x * 0.022 + 1.1) * Math.sin(z * 0.02 - 0.8) * 1.8;
  h *= plazaBlend * gateFlat;

  const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
  if (distPond < POND_POS.r + 24) {
    const t = 1 - smoothstep(POND_POS.r - 8, POND_POS.r + 22, distPond);
    h = h * (1 - t) - 3.0 * t;
  }

  if (distCenter > PLAY_RADIUS - 18) {
    const rimT = smoothstep(PLAY_RADIUS - 18, PLAY_RADIUS + 82, distCenter);
    const ang = Math.atan2(z, x);
    const ridgeNoise =
      0.7 +
      0.2 * Math.sin(ang * 5.0 + 0.4) +
      0.16 * Math.sin(ang * 9.0 - 1.1) +
      0.1 * Math.cos(ang * 13.0 + 0.3);
    h = h * (1 - rimT * 0.35) + rimT * 58 * ridgeNoise;
  }

  return h;
}

export function getZoneName(x, z) {
  if (Math.hypot(x, z) < 42) return '🏡 Köy Meydanı';
  if (Math.hypot(x - APIARY_POS.x, z - APIARY_POS.z) < 38) return '🍯 Arı Kovanlığı';
  if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 16) return '💧 Zümrüt Gölet';
  if (Math.hypot(x - ORCHARDS.apple.x, z - ORCHARDS.apple.z) < ORCHARDS.apple.r + 6) return '🍎 Elma Bahçesi';
  if (Math.hypot(x - ORCHARDS.pear.x, z - ORCHARDS.pear.z) < ORCHARDS.pear.r + 6) return '🍐 Armut Bahçesi';
  if (Math.hypot(x - ORCHARDS.orange.x, z - ORCHARDS.orange.z) < ORCHARDS.orange.r + 6) return '🍊 Portakal Bahçesi';
  return '🌿 Kır Yolu';
}

function isOnPath(x, z) {
  const toApple = Math.abs(z) < 5.0 && x < -16 && x > -390;
  const toOrange = Math.abs(z) < 5.0 && x > 16 && x < 390;
  const toPear = Math.abs(x) < 5.0 && z < -16 && z > -392;
  const toPond = Math.abs(x) < 4.5 && z > 16 && z < 190;
  const plaza = Math.hypot(x, z) < 26;
  return toApple || toOrange || toPear || toPond || plaza;
}

function addSoftAO(parent, aoMat, x, y, z, radius) {
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), aoMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(x, y + 0.09, z);
  ao.renderOrder = 1;
  parent.add(ao);
}

// Wrap a soft vertical Ambient Occlusion gradient skirt around building bases!
function addWallAOSkirt(parent, wallAOMat, w, d, yBase = 0.25, h = 1.4) {
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallAOMat);
  front.position.set(0, yBase + h * 0.5, d * 0.5 + 0.04);
  const back = front.clone(); back.position.z = -d * 0.5 - 0.04; back.rotation.y = Math.PI;
  const left = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wallAOMat);
  left.position.set(-w * 0.5 - 0.04, yBase + h * 0.5, 0); left.rotation.y = -Math.PI / 2;
  const right = left.clone(); right.position.x = w * 0.5 + 0.04; right.rotation.y = Math.PI / 2;
  parent.add(front, back, left, right);
}

function makeLightShaft(colorHex, height, topR, botR, beamTex) {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(topR, botR, height, 14, 1, true),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: colorHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}

function addLanternHalo(parent, x, y, z, haloMat, scale = 2.6, halosList = null) {
  const sp = new THREE.Sprite(haloMat);
  sp.position.set(x, y, z);
  sp.scale.setScalar(scale);
  parent.add(sp);
  if (halosList) halosList.push(sp);
}

// Sculpted true LatheGeometry fruits!
function makeAppleLathe() {
  const pts = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(0.18, -0.40),
    new THREE.Vector2(0.39, -0.22),
    new THREE.Vector2(0.45, 0.08),
    new THREE.Vector2(0.38, 0.34),
    new THREE.Vector2(0.16, 0.42),
    new THREE.Vector2(0.0, 0.31),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function makePearLathe() {
  const pts = [
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.24, -0.42),
    new THREE.Vector2(0.42, -0.18),
    new THREE.Vector2(0.35, 0.12),
    new THREE.Vector2(0.22, 0.38),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.0, 0.58),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

// ---------- Orchard Fence & Stone Arch Gate ----------
function buildOrchardEnclosure(scene, orchard, woodMat, cobbleBump, haloMat, lampHalos, lockedInitially) {
  const segments = 156;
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

    dummy.position.set(fx, fy + 0.95, fz);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postMatrices.push(dummy.matrix.clone());

    const nextA = ((i + 1) / segments) * Math.PI * 2;
    const nextDiff = Math.abs(((nextA - orchard.gateAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (nextDiff >= GATE_HALF_ANGLE) {
      const nx = orchard.x + Math.cos(nextA) * orchard.r;
      const nz = orchard.z + Math.sin(nextA) * orchard.r;
      const ny = getTerrainHeight(nx, nz);
      const len = Math.hypot(nx - fx, nz - fz);
      const mx = (fx + nx) / 2; const mz = (fz + nz) / 2; const my = (fy + ny) / 2;
      const yaw = Math.atan2(nx - fx, nz - fz);
      [0.65, 1.4].forEach((ry) => {
        dummy.position.set(mx, my + ry, mz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, len + 0.16);
        dummy.updateMatrix();
        railMatrices.push(dummy.matrix.clone());
      });
    }
  }

  const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 2.3, 0.38), woodMat, postMatrices.length);
  postMatrices.forEach((m, idx) => postInst.setMatrixAt(idx, m));
  scene.add(postInst);

  const railInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.2, 1), woodMat, railMatrices.length);
  railMatrices.forEach((m, idx) => railInst.setMatrixAt(idx, m));
  scene.add(railInst);

  // Grand Stone Archway Gate with keystone blocks & warm sunset lantern halos
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x9c9688 });
  const gatePos = new THREE.Vector3(orchard.gatePos.x, getTerrainHeight(orchard.gatePos.x, orchard.gatePos.z), orchard.gatePos.z);
  const gateGroup = new THREE.Group();
  gateGroup.position.copy(gatePos);
  gateGroup.rotation.y = orchard.id === 'pear' ? 0 : Math.PI / 2;

  [-7.4, 7.4].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 8.2, 2.1), stoneMat);
    pillar.position.set(px, 3.9, 0); pillar.castShadow = true; pillar.receiveShadow = true; gateGroup.add(pillar);
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.4, 2.7), stoneMat);
    buttress.position.set(px, 1.1, 0); gateGroup.add(buttress);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.65, 2.65), stoneMat);
    cap.position.set(px, 8.15, 0); gateGroup.add(cap);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd580 }));
    lantern.position.set(px, 8.95, 0); gateGroup.add(lantern);
    addLanternHalo(gateGroup, px, 8.95, 0, haloMat, 4.4, lampHalos);
  });

  // Pennant flags fluttering beside archway
  const flagMat = new THREE.MeshLambertMaterial({ color: orchard.accent, side: THREE.DoubleSide });
  [-7.4, 7.4].forEach((px) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), flagMat);
    f.position.set(px, 5.2, 1.18); gateGroup.add(f);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(17.2, 1.25, 1.35), woodMat);
  beam.position.set(0, 7.8, 0); beam.castShadow = true; gateGroup.add(beam);

  const signMat = new THREE.MeshLambertMaterial({
    map: createSignTexture(`${orchard.emoji} ${orchard.name.toUpperCase()}`, '#4a3019', orchard.color, '#fff8e1'),
  });
  const signFront = new THREE.Mesh(new THREE.BoxGeometry(10.2, 2.1, 0.2), signMat);
  signFront.position.set(0, 8.0, 0.78); gateGroup.add(signFront);
  const signBack = signFront.clone(); signBack.position.z = -0.78; gateGroup.add(signBack);

  const barrier = new THREE.Group();
  for (let i = -4; i <= 4; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 6.2, 8), new THREE.MeshLambertMaterial({ color: 0x5c3c22 }));
    bar.position.set(i * 1.35, 3.1, 0); barrier.add(bar);
  }
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.45, 0.32), new THREE.MeshLambertMaterial({ color: 0x3b2514 }));
  crossbar.position.y = 3.4; barrier.add(crossbar);
  const lockGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.2, 0),
    new THREE.MeshPhongMaterial({ color: 0xfbbf24, emissive: 0xb45309, shininess: 90 })
  );
  lockGlow.position.set(0, 3.4, 0); barrier.add(lockGlow);
  barrier.visible = lockedInitially;
  gateGroup.add(barrier);
  scene.add(gateGroup);

  return { orchard, gateGroup, barrier, lockGlow, gatePos };
}

function makeOrchardBarn(scene, orchard, woodMat, shingleTex, beamTex, aoMat, wallAOMat, haloMat, lampHalos, colliders, fieldDepots) {
  const bx = orchard.barnPos.x; const bz = orchard.barnPos.z;
  const by = getTerrainHeight(bx, bz);
  addSoftAO(scene, aoMat, bx, by, bz, 14.5);

  const g = new THREE.Group();
  g.position.set(bx, by, bz);
  g.rotation.y = orchard.id === 'pear' ? 0 : orchard.id === 'apple' ? Math.PI / 2 : -Math.PI / 2;

  const base = new THREE.Mesh(new THREE.BoxGeometry(16.6, 1.6, 12.6), new THREE.MeshLambertMaterial({ color: 0x8f8a7e }));
  base.position.y = -0.35; base.receiveShadow = true; g.add(base);

  const barnMat = new THREE.MeshLambertMaterial({ map: createWoodTexture(orchard.id === 'apple' ? '#a62828' : orchard.id === 'pear' ? '#3f7c2b' : '#b85a14') });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(15.2, 8.2, 11.2), barnMat);
  walls.position.y = 4.4; walls.castShadow = true; walls.receiveShadow = true; g.add(walls);

  // Wall-base Ambient Occlusion skirt!
  addWallAOSkirt(g, wallAOMat, 15.2, 11.2, 0.35, 1.8);

  const door = new THREE.Mesh(new THREE.BoxGeometry(4.8, 5.6, 0.28), new THREE.MeshLambertMaterial({ color: 0xfff8e6 }));
  door.position.set(0, 3.1, 5.68); g.add(door);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(11.6, 5.2, 4), new THREE.MeshLambertMaterial({ map: shingleTex }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.26, 1, 0.96); roof.position.y = 10.9; roof.castShadow = true; g.add(roof);

  // Warm sunset porch lantern
  addLanternHalo(g, 0, 6.2, 6.1, haloMat, 4.2, lampHalos);
  const beacon = makeLightShaft(orchard.accent, 52, 1.0, 4.2, beamTex);
  beacon.position.y = 28; g.add(beacon);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.48, 0.18), new THREE.MeshLambertMaterial({ map: createSignTexture(`${orchard.emoji} AMBAR & SATIŞ`, '#3f2814', orchard.color) }));
  sign.position.set(0, 7.2, 5.8); g.add(sign);

  const ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.1, 42), new THREE.MeshBasicMaterial({ color: orchard.accent, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.18, 8.2); g.add(ring);

  [-5.0, 5.0].forEach((cx) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 1.5), woodMat);
    crate.position.set(cx, 0.95, 6.8); crate.castShadow = true; g.add(crate);
  });

  scene.add(g);
  colliders.push({ x: bx, z: bz, r: 8.2 });
  const localRingWorld = new THREE.Vector3(0, 0, 8.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(g.position);
  fieldDepots.push({ orchardId: orchard.id, name: `${orchard.name} Ambarı`, pos: localRingWorld, ring });
}

// ---------- Village Boost Fountain / Wishing Well ----------
function makeFountain(scene, woodMat, aoMat, haloMat, lampHalos, colliders) {
  const y = getTerrainHeight(FOUNTAIN_POS.x, FOUNTAIN_POS.z);
  addSoftAO(scene, aoMat, FOUNTAIN_POS.x, y, FOUNTAIN_POS.z, 3.8);
  const g = new THREE.Group();
  g.position.set(FOUNTAIN_POS.x, y, FOUNTAIN_POS.z);
  const stone = new THREE.MeshLambertMaterial({ color: 0x9c9688 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 1.15, 16), stone);
  basin.position.y = 0.52; basin.castShadow = true; basin.receiveShadow = true; g.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.9, 16), new THREE.MeshPhongMaterial({ color: 0x38bdf8, emissive: 0x0369a1, shininess: 90 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 1.05; g.add(water);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.8, 12), stone);
  pillar.position.y = 1.5; g.add(pillar);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshBasicMaterial({ color: 0x99f6e4 }));
  orb.position.y = 2.6; g.add(orb);
  addLanternHalo(g, 0, 2.6, 0, haloMat, 2.2, lampHalos);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.2, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14; g.add(ring);
  scene.add(g);
  colliders.push({ x: FOUNTAIN_POS.x, z: FOUNTAIN_POS.z, r: 2.3 });
  return ring;
}

function makeWaystone(scene, ws, aoMat, haloMat, waystoneMeshes) {
  const y = getTerrainHeight(ws.x, ws.z);
  addSoftAO(scene, aoMat, ws.x, y, ws.z, 2.4);
  const g = new THREE.Group();
  g.position.set(ws.x, y, ws.z);
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.52, 0.56, 12), stoneMat);
  base.position.y = 0.24; base.receiveShadow = true; g.add(base);
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 3.35, 8), stoneMat);
  obelisk.position.y = 1.95; obelisk.castShadow = true; g.add(obelisk);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshPhongMaterial({ color: 0x38bdf8, emissive: 0x0284c7, shininess: 95 }));
  crystal.position.y = 4.1; g.add(crystal);
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 6, 20), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
  runeRing.rotation.x = Math.PI / 2; runeRing.position.y = 4.1; g.add(runeRing);
  addLanternHalo(g, 0, 4.1, 0, haloMat, 3.4, null);
  scene.add(g);
  waystoneMeshes.push({ ws, crystal, runeRing });
}

function makeMarketStand(scene, woodMat, beamTex, aoMat, wallAOMat, haloMat, lampHalos, colliders) {
  const y = getTerrainHeight(MARKET_POS.x, MARKET_POS.z);
  MARKET_POS.y = y;
  addSoftAO(scene, aoMat, MARKET_POS.x, y, MARKET_POS.z, 6.8);

  const g = new THREE.Group();
  g.position.set(MARKET_POS.x, y, MARKET_POS.z); g.rotation.y = 0.48;

  const stone = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.36, 4.8), new THREE.MeshLambertMaterial({ color: 0x9c9688 }));
  stone.position.y = 0.06; stone.receiveShadow = true; g.add(stone);
  const woodDark = new THREE.MeshLambertMaterial({ color: 0x4d321f });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.44, 2.5), woodMat);
  counter.position.set(0, 0.88, 0); counter.castShadow = true; counter.receiveShadow = true; g.add(counter);
  addWallAOSkirt(g, wallAOMat, 7.6, 2.5, 0.16, 0.9);
  const top = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.24, 2.85), woodDark);
  top.position.set(0, 1.66, 0); top.castShadow = true; g.add(top);

  [[-3.6, -1.0], [3.6, -1.0], [-3.6, 1.0], [3.6, 1.0]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.1, 10), woodDark);
    post.position.set(px, 2.05, pz); post.castShadow = true; g.add(post);
  });

  // Scalloped red/cream striped awning + valance lamps
  const stripes = 7; const sw = 8.2 / stripes;
  for (let i = 0; i < stripes; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.16, 3.8), new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? 0xc22a22 : 0xfff8e6 }));
    stripe.position.set(-4.1 + sw * (i + 0.5), 4.12, 0.12);
    stripe.rotation.x = 0.18; stripe.castShadow = true; g.add(stripe);
  }
  [-3.2, 3.2].forEach((lx) => {
    const lp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd580 }));
    lp.position.set(lx, 3.55, 1.6); g.add(lp);
    addLanternHalo(g, lx, 3.55, 1.6, haloMat, 3.1, lampHalos);
  });

  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.08, 0.18), new THREE.MeshLambertMaterial({ map: createSignTexture('🏪 KÖY PAZARI (+%15)', '#5c3c22', '#fbbf24') }));
  sign.position.set(0, 4.86, 1.1); g.add(sign);

  // Barrel cider cask beside stall
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 1.15, 14), woodMat);
  barrel.position.set(4.55, 0.65, 0.6); barrel.castShadow = true; g.add(barrel);

  // Glossy sculpted sample fruit displays
  const aGeo = makeAppleLathe();
  const pGeo = makePearLathe();
  const oGeo = new THREE.SphereGeometry(0.42, 12, 10);
  [
    { x: -2.1, geo: aGeo, mat: new THREE.MeshPhongMaterial({ map: createAppleSkinTexture(), shininess: 80 }) },
    { x: 0.0, geo: pGeo, mat: new THREE.MeshPhongMaterial({ map: createPearSkinTexture(), shininess: 68 }) },
    { x: 2.1, geo: oGeo, mat: new THREE.MeshPhongMaterial({ map: createOrangePeelTexture(), shininess: 52 }) },
  ].forEach(({ x: cx, geo, mat }) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 1.05), woodMat);
    crate.position.set(cx, 1.88, 0.15); g.add(crate);
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(geo, mat);
      m.scale.setScalar(0.55);
      m.position.set(cx + (j - 1) * 0.4, 2.2, 0.15 + (j === 1 ? -0.15 : 0.12)); g.add(m);
    }
  });

  const beacon = makeLightShaft(0xfde047, 42, 0.5, 2.5, beamTex);
  beacon.position.y = 22; g.add(beacon);
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 5.1, 42), new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.14, 3.2); g.add(ring);

  // Merchant NPC
  const npc = new THREE.Group(); npc.position.set(0, 0.18, -1.85);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.65, 8, 14), new THREE.MeshLambertMaterial({ color: 0xb91c1c }));
  body.position.y = 0.72; npc.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), new THREE.MeshLambertMaterial({ color: 0xf0be86 }));
  head.position.y = 1.62; npc.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.64, 0.24, 16), new THREE.MeshLambertMaterial({ color: 0xe3b857 }));
  hat.position.y = 1.94; npc.add(hat);
  g.add(npc);

  scene.add(g);
  colliders.push({ x: MARKET_POS.x, z: MARKET_POS.z, r: 3.8 });
  return { beacon, ring };
}

function makeWorkshopShed(scene, woodMat, beamTex, aoMat, wallAOMat, haloMat, lampHalos, smokeSources, colliders) {
  const y = getTerrainHeight(WORKSHOP_POS.x, WORKSHOP_POS.z);
  WORKSHOP_POS.y = y;
  addSoftAO(scene, aoMat, WORKSHOP_POS.x, y, WORKSHOP_POS.z, 7.2);

  const g = new THREE.Group();
  g.position.set(WORKSHOP_POS.x, y, WORKSHOP_POS.z); g.rotation.y = -0.48;

  const stone = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.38, 6.4), new THREE.MeshLambertMaterial({ color: 0x8d887c }));
  stone.position.y = 0.08; stone.receiveShadow = true; g.add(stone);

  const darkWood = new THREE.MeshLambertMaterial({ color: 0x4b3019 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.3, 0.38), woodMat);
  backWall.position.set(0, 2.3, -2.6); backWall.castShadow = true; backWall.receiveShadow = true; g.add(backWall);
  addWallAOSkirt(g, wallAOMat, 8.8, 5.2, 0.2, 1.3);

  [-4.25, 4.25].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.3, 5.0), woodMat);
    sw.position.set(sx, 2.3, -0.2); sw.castShadow = true; sw.receiveShadow = true; g.add(sw);
  });
  [[-4.25, 2.25], [4.25, 2.25], [-4.25, -2.6], [4.25, -2.6]].forEach(([bx, bz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.44, 4.5, 0.44), darkWood);
    post.position.set(bx, 2.35, bz); post.castShadow = true; g.add(post);
  });

  const slateShingles = createShingleTexture('#276b70', '#163f43');
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.36, 7.2), new THREE.MeshLambertMaterial({ map: slateShingles }));
  roof.position.set(0, 4.78, -0.1); roof.rotation.x = 0.2; roof.castShadow = true; g.add(roof);

  // Stone forge chimney + glowing embers + rising smoke!
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, 1.1), new THREE.MeshLambertMaterial({ color: 0x6c6860 }));
  chimney.position.set(-3.4, 5.4, -2.2); g.add(chimney);
  const forgeGlow = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff7b29 }));
  forgeGlow.position.set(-3.1, 1.25, -1.8); g.add(forgeGlow);
  addLanternHalo(g, -3.1, 1.35, -1.8, haloMat, 3.6, lampHalos);
  const chimWorld = new THREE.Vector3(-3.4, 7.2, -2.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(g.position);
  smokeSources.push(chimWorld);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.08, 0.18), new THREE.MeshLambertMaterial({ map: createSignTexture('🔨 GELİŞTİRME KULÜBESİ', '#164549', '#5eead4') }));
  sign.position.set(0, 5.38, 2.75); g.add(sign);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.08, 1.28), darkWood);
  bench.position.set(-1.3, 0.72, -1.6); g.add(bench);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.55), new THREE.MeshPhongMaterial({ color: 0x334155, shininess: 65 }));
  anvil.position.set(-2.6, 1.54, -1.6); g.add(anvil);

  const kovaProp = buildGearMesh('kova').root; kovaProp.position.set(-1.1, 1.5, -1.5); kovaProp.scale.setScalar(1.2); g.add(kovaProp);
  const cuvalProp = buildGearMesh('cuval').root; cuvalProp.position.set(0.15, 1.6, -1.5); cuvalProp.scale.setScalar(1.15); g.add(cuvalProp);
  const wheelProp = buildGearMesh('el_arabasi').root; wheelProp.position.set(2.4, 0.68, -0.4); wheelProp.rotation.y = 0.5; wheelProp.scale.setScalar(0.88); g.add(wheelProp);

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0x99f6e4 }));
  lantern.position.set(0, 3.92, 2.0); g.add(lantern);
  addLanternHalo(g, 0, 3.92, 2.0, haloMat, 3.2, lampHalos);
  const shedLight = new THREE.PointLight(0xffe7c2, 5.2, 20, 1.4);
  shedLight.position.set(0, 3.1, 0.4); g.add(shedLight);

  const beacon = makeLightShaft(0x2dd4bf, 42, 0.5, 2.5, beamTex);
  beacon.position.y = 22; g.add(beacon);
  const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.15, 42), new THREE.MeshBasicMaterial({ color: 0x2dd4bf, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.14, 3.7); g.add(ring);

  scene.add(g);
  colliders.push({ x: WORKSHOP_POS.x, z: WORKSHOP_POS.z, r: 4.3 });
  return { beacon, ring };
}

function makeFarmhouse(scene, woodMat, shingleTex, aoMat, wallAOMat, haloMat, lampHalos, smokeSources, colliders, x, z, rotY, scale = 1) {
  const y = getTerrainHeight(x, z);
  addSoftAO(scene, aoMat, x, y, z, 9.5 * scale);
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = rotY; g.scale.setScalar(scale);

  const base = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.8, 7.8), new THREE.MeshLambertMaterial({ color: 0x8f8a7e }));
  base.position.y = -0.35; base.receiveShadow = true; g.add(base);
  const walls = new THREE.Mesh(new THREE.BoxGeometry(9.2, 5.4, 7.2), new THREE.MeshLambertMaterial({ color: 0xfef5e6 }));
  walls.position.y = 3.05; walls.castShadow = true; walls.receiveShadow = true; g.add(walls);
  addWallAOSkirt(g, wallAOMat, 9.2, 7.2, 0.35, 1.5);

  const beamMat = new THREE.MeshLambertMaterial({ color: 0x5c3c22 });
  [-4.6, 4.6].forEach((tx) => [-3.6, 3.6].forEach((tz) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.5, 0.42), beamMat);
    b.position.set(tx, 3.05, tz); g.add(b);
  }));

  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.0, 4.6, 4), new THREE.MeshLambertMaterial({ map: shingleTex }));
  roof.rotation.y = Math.PI / 4; roof.position.y = 7.8; roof.castShadow = true; g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.7, 0.24), woodMat);
  door.position.set(0, 1.7, 3.65); g.add(door);
  addLanternHalo(g, 1.25, 2.55, 3.85, haloMat, 2.5, lampHalos);

  // Warm sunset-lit glowing cottage windows!
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffcf70 });
  [-2.65, 2.65].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.4, 0.2), winMat);
    win.position.set(wx, 3.35, 3.65); g.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 0.34), beamMat);
    frame.position.set(wx, 2.62, 3.72); g.add(frame);
  });

  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.4, 1.15), new THREE.MeshLambertMaterial({ color: 0x8f7465 }));
  chim.position.set(2.4, 7.9, -1.2); g.add(chim);
  const chimWorld = new THREE.Vector3(2.4, 9.8, -1.2).multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(g.position);
  smokeSources.push(chimWorld);

  scene.add(g);
  colliders.push({ x, z, r: 5.8 * scale });
}

function makeWindmill(scene, aoMat, colliders, x, z, rotY) {
  const y = getTerrainHeight(x, z);
  addSoftAO(scene, aoMat, x, y, z, 6.6);
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.9, 1.8, 16), new THREE.MeshLambertMaterial({ color: 0x8d8980 }));
  base.position.y = -0.25; g.add(base);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 3.15, 14.0, 18), new THREE.MeshLambertMaterial({ color: 0xf7efe0 }));
  tower.position.y = 7.3; tower.castShadow = true; tower.receiveShadow = true; g.add(tower);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.48, 2.9, 18), new THREE.MeshLambertMaterial({ color: 0x8d4a2b }));
  cap.position.y = 15.5; g.add(cap);
  const blades = new THREE.Group(); blades.position.set(0, 12.6, 2.2);
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0xfffaf0 });
  const armMat = new THREE.MeshLambertMaterial({ color: 0x5d4037 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group(); b.rotation.z = (i * Math.PI) / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 7.2, 0.22), armMat); arm.position.y = 3.6; b.add(arm);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(1.42, 5.2, 0.08), bladeMat); sail.position.set(0.72, 4.1, 0.05); sail.castShadow = true; b.add(sail);
    blades.add(b);
  }
  g.add(blades); scene.add(g);
  colliders.push({ x, z, r: 3.7 });
  return blades;
}

function makeScarecrow(scene, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, getTerrainHeight(x, z), z); g.rotation.y = rotY;
  const wood = new THREE.MeshLambertMaterial({ color: 0x6d4c41 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 8), wood);
  pole.position.set(0, 1.5, 0);
  g.add(pole);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 8), wood); bar.rotation.z = Math.PI / 2; bar.position.y = 2.0; g.add(bar);
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 6, 10), new THREE.MeshLambertMaterial({ color: 0x2563eb })); coat.position.y = 1.72; g.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshLambertMaterial({ color: 0xe6be5a })); head.position.y = 2.52; g.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.62, 12), new THREE.MeshLambertMaterial({ color: 0x92400e })); hat.position.y = 2.98; g.add(hat);
  scene.add(g);
}

function makeSheep(cx, cz, rand, aoMat) {
  const g = new THREE.Group();
  const woolMat = new THREE.MeshLambertMaterial({ color: 0xf8f4ec });
  const legMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), woolMat);
  body.scale.set(0.95, 0.85, 1.32); body.position.y = 0.78; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), legMat);
  head.position.set(0, 0.98, 0.78); g.add(head);
  [[-0.28, 0.35], [0.28, 0.35], [-0.28, -0.35], [0.28, -0.35]].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 6), legMat);
    l.position.set(lx, 0.28, lz); g.add(l);
  });
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.5), aoMat); ao.rotation.x = -Math.PI / 2; ao.position.y = 0.06; g.add(ao);
  const y = getTerrainHeight(cx, cz); g.position.set(cx, y, cz);
  return { mesh: g, head, cx, cz, phase: rand() * Math.PI * 2, radius: 5 + rand() * 8, speed: 0.25 + rand() * 0.25 };
}

function makeChicken(cx, cz, rand) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), new THREE.MeshLambertMaterial({ color: 0xfff7e6 }));
  body.scale.set(0.9, 0.85, 1.25); body.position.y = 0.28; g.add(body);
  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
  comb.position.set(0, 0.52, 0.14); g.add(comb);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.44, 0.28); g.add(beak);
  g.position.set(cx, getTerrainHeight(cx, cz), cz);
  return { mesh: g, cx, cz, phase: rand() * Math.PI * 2, radius: 3 + rand() * 5, speed: 0.45 + rand() * 0.35 };
}

function makeSignpost(scene, x, z, rotY, label) {
  const g = new THREE.Group(); g.position.set(x, getTerrainHeight(x, z), z); g.rotation.y = rotY;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 8), new THREE.MeshLambertMaterial({ color: 0x5d4037 }));
  post.position.y = 1.3; post.castShadow = true; g.add(post);
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.14), new THREE.MeshLambertMaterial({ map: createSignTexture(label) }));
  board.position.set(0, 2.3, 0.15); board.castShadow = true; g.add(board);
  scene.add(g);
}

function makeLampPost(scene, x, z, haloMat, lampGlobes, lampHalos) {
  const g = new THREE.Group(); g.position.set(x, getTerrainHeight(x, z), z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.1, 8), new THREE.MeshPhongMaterial({ color: 0x263238, shininess: 40 }));
  pole.position.y = 2.0; pole.castShadow = true; g.add(pole);
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xffd580 });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), globeMat);
  globe.position.y = 4.28; g.add(globe);
  addLanternHalo(g, 0, 4.28, 0, haloMat, 3.8, lampHalos);
  scene.add(g);
  lampGlobes.push(globeMat);
}

function makeBee(center, radius, phase, orchardId) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
  body.scale.set(1, 0.9, 1.35); g.add(body);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 6, 12), new THREE.MeshLambertMaterial({ color: 0x1e1b18 })));
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), wingMat); wingL.position.set(-0.22, 0.16, 0); g.add(wingL);
  const wingR = wingL.clone(); wingR.position.x = 0.22; g.add(wingR);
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
  const chickens = [];
  const clouds = [];
  const fieldDepots = [];
  const waystoneMeshes = [];
  const lampGlobes = [];
  const lampHalos = [];
  const smokeSources = [];

  const grassTex = createGrassDetailTexture();
  const cobbleTex = createCobbleTexture();
  const cobbleBump = createCobbleBumpTexture();
  const barkTex = createBarkTexture();
  const woodTex = createWoodTexture();
  const shingleRed = createShingleTexture('#aa3224', '#6d1d14');
  const shingleAmber = createShingleTexture('#b56318', '#753c09');
  const beamTex = createLightBeamTexture();
  const aoMat = new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 });
  const wallAOMat = new THREE.MeshBasicMaterial({ map: createWallAOTexture(), transparent: true, depthWrite: false, opacity: 0.82 });
  const haloMat = new THREE.SpriteMaterial({ map: createLanternGlowTexture(), transparent: true, opacity: 0.86, depthWrite: false, blending: THREE.AdditiveBlending });
  const barkMat = new THREE.MeshLambertMaterial({ map: barkTex });
  const woodMat = new THREE.MeshLambertMaterial({ map: woodTex });

  const appleLeafMat = new THREE.MeshLambertMaterial({ map: createFoliageTexture('#38852b', '#7ec74e', '#1b4716') });
  const pearLeafMat = new THREE.MeshLambertMaterial({ map: createFoliageTexture('#588f2d', '#a8d452', '#2e5216') });
  const orangeLeafMat = new THREE.MeshLambertMaterial({ map: createFoliageTexture('#256e2b', '#56b346', '#123a16') });
  const pineLeafMat = new THREE.MeshLambertMaterial({ map: createFoliageTexture('#1e4f28', '#3c8042', '#0e2914') });

  const skyDome = createSkyDome(new THREE.Vector3(-85, 22, -45));
  scene.add(skyDome);

  // Terrain mesh (1560×1560m!)
  const segs = 128;
  const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
    const distCenter = Math.hypot(x, z);
    const inApple = Math.hypot(x - ORCHARDS.apple.x, z - ORCHARDS.apple.z) < ORCHARDS.apple.r;
    const inPear = Math.hypot(x - ORCHARDS.pear.x, z - ORCHARDS.pear.z) < ORCHARDS.pear.r;
    const inOrange = Math.hypot(x - ORCHARDS.orange.x, z - ORCHARDS.orange.z) < ORCHARDS.orange.r;

    if (y < WATER_LEVEL + 0.7 && distPond < POND_POS.r + 14) tmpColor.setHex(0xe5d39a);
    else if (isOnPath(x, z)) tmpColor.setHex(0xcfad80);
    else if (distCenter > PLAY_RADIUS + 10) tmpColor.setHex(0x3a6e38).lerp(new THREE.Color(0x6e8078), smoothstep(18, 56, y));
    else if (inApple) tmpColor.setHex(0x529b36);
    else if (inPear) tmpColor.setHex(0x70ad3d);
    else if (inOrange) tmpColor.setHex(0x82b337);
    else {
      const shade = 0.88 + Math.sin(x * 0.025) * Math.cos(z * 0.025) * 0.12;
      tmpColor.setRGB(0.34 * shade, 0.65 * shade, 0.25 * shade);
    }
    colors[i * 3] = tmpColor.r; colors[i * 3 + 1] = tmpColor.g; colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, new THREE.MeshLambertMaterial({ vertexColors: true, map: grassTex }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Crisp cobblestone plaza
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(24.5, 48), new THREE.MeshLambertMaterial({ map: cobbleTex }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.06; plaza.receiveShadow = true; scene.add(plaza);

  // Animated shimmering pond water + Waterfall cliff!
  const waterTex = createWaterTexture();
  const waterUniforms = {
    uTime: { value: 0 },
    uMap: { value: waterTex },
    uSunColor: { value: new THREE.Color(0xffca7a) },
    uDeepColor: { value: new THREE.Color(0x0c4f78) },
    uShallowColor: { value: new THREE.Color(0x34b8da) },
  };
  const waterGeo = new THREE.CircleGeometry(POND_POS.r + 5, 56);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform sampler2D uMap; uniform vec3 uSunColor; uniform vec3 uDeepColor; uniform vec3 uShallowColor; varying vec2 vUv;
      void main() {
        vec2 uv1 = vUv * 6.0 + vec2(uTime * 0.03, uTime * 0.018);
        vec2 uv2 = vUv * 5.0 - vec2(uTime * 0.022, -uTime * 0.025);
        float ripple = (texture2D(uMap, uv1).r + texture2D(uMap, uv2).r) * 0.5;
        float r = length(vUv - 0.5) * 2.0;
        vec3 col = mix(uDeepColor, uShallowColor, smoothstep(0.25, 0.96, r) + ripple * 0.22);
        col += uSunColor * pow(max(0.0, ripple - 0.56) * 2.4, 3.0) * 0.8;
        col = mix(col, vec3(0.95, 0.98, 1.0), smoothstep(0.87, 0.98, r) * 0.42);
        gl_FragColor = vec4(col, 0.86);
      }
    `,
  }));
  water.position.set(POND_POS.x, WATER_LEVEL, POND_POS.z); scene.add(water);

  // Stone Waterfall Cliff at South rim of pond
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(22, 18, 10), new THREE.MeshLambertMaterial({ color: 0x7a766d }));
  cliff.position.set(0, 7.5, POND_POS.z + POND_POS.r + 4); scene.add(cliff);
  const fallTex = createWaterfallTexture();
  const waterfall = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 16.5), new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.88 }));
  waterfall.position.set(0, 7.6, POND_POS.z + POND_POS.r - 1.2);
  waterfall.rotation.y = Math.PI; scene.add(waterfall);

  // Wooden pier & 2 bobbing rowboats
  const pier = new THREE.Group(); pier.position.set(0, WATER_LEVEL + 0.56, 190);
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 18), woodMat);
  pierDeck.receiveShadow = true;
  pier.add(pierDeck);
  for (let i = -2; i <= 2; i++) [-2.0, 2.0].forEach((px) => {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.2, 8), barkMat);
    pile.position.set(px, -0.85, i * 3.5); pier.add(pile);
  });
  scene.add(pier);

  const rowboats = [];
  [[16, 226], [-20, 248]].forEach(([bx, bz], i) => {
    const rb = new THREE.Group(); rb.position.set(bx, WATER_LEVEL + 0.16, bz); rb.rotation.y = i * 1.4;
    rb.add(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 4.6), woodMat));
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.55), new THREE.MeshLambertMaterial({ color: 0x523624 }));
    seat.position.set(0, 0.35, 0);
    rb.add(seat);
    scene.add(rb); rowboats.push(rb);
  });

  // Lilies & lotus blossoms
  const lilyMat = new THREE.MeshLambertMaterial({ color: 0x2e7d32 });
  const lotusMat = new THREE.MeshLambertMaterial({ color: 0xfce7f3 });
  for (let i = 0; i < 30; i++) {
    const a = rand() * Math.PI * 2; const d = 6 + rand() * (POND_POS.r - 12);
    const lx = POND_POS.x + Math.cos(a) * d; const lz = POND_POS.z + Math.sin(a) * d;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1 + rand() * 0.8, 1.1, 0.09, 12), lilyMat);
    pad.position.set(lx, WATER_LEVEL + 0.05, lz); scene.add(pad);
    if (i % 3 === 0) {
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), lotusMat);
      lotus.scale.set(1.2, 0.7, 1.2); lotus.position.set(lx, WATER_LEVEL + 0.25, lz); scene.add(lotus);
    }
  }

  // SW Apiary (Arı Kovanlığı)
  const hiveColors = [0xfef08a, 0xfdba74, 0xbae6fd, 0xfce7f3];
  for (let i = 0; i < 6; i++) {
    const hx = APIARY_POS.x + (i % 3) * 6.2;
    const hz = APIARY_POS.z + Math.floor(i / 3) * 5.8;
    const hy = getTerrainHeight(hx, hz);
    const h = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 1.8), new THREE.MeshLambertMaterial({ color: hiveColors[i % 4] }));
    h.position.set(hx, hy + 1.1, hz); h.castShadow = true; scene.add(h);
    addSoftAO(scene, aoMat, hx, hy, hz, 1.9);
    const bee = makeBee(new THREE.Vector3(hx, hy + 2.8, hz), 3.6, rand() * Math.PI * 2, 'apiary');
    scene.add(bee.mesh); bees.push(bee);
  }

  // Landmarks
  const market = makeMarketStand(scene, woodMat, beamTex, aoMat, wallAOMat, haloMat, lampHalos, colliders);
  const workshop = makeWorkshopShed(scene, woodMat, beamTex, aoMat, wallAOMat, haloMat, lampHalos, smokeSources, colliders);
  const fountainRing = makeFountain(scene, woodMat, aoMat, haloMat, lampHalos, colliders);
  makeFarmhouse(scene, woodMat, shingleRed, aoMat, wallAOMat, haloMat, lampHalos, smokeSources, colliders, -38, -32, 0.55, 1.12);
  makeFarmhouse(scene, woodMat, shingleAmber, aoMat, wallAOMat, haloMat, lampHalos, smokeSources, colliders, 40, -30, -0.62, 0.98);
  const windmillBlades = [
    makeWindmill(scene, aoMat, colliders, 44, 40, -0.7),
    makeWindmill(scene, aoMat, colliders, -44, 40, 0.8),
  ];

  WAYSTONES.forEach((ws) => makeWaystone(scene, ws, aoMat, haloMat, waystoneMeshes));
  makeSignpost(scene, -28, 7, Math.PI / 2, '← 🍎 Elma Bahçesi');
  makeSignpost(scene, 28, 7, -Math.PI / 2, '🍊 Portakal Bahçesi →');
  makeSignpost(scene, 0, -30, 0, '↑ 🍐 Armut Bahçesi');
  makeSignpost(scene, 8, 30, Math.PI, '↓ 💧 Zümrüt Gölet');

  [[-18, 16], [18, 16], [-20, -4], [20, -4], [-9, -24], [9, -24]].forEach(([x, z]) => makeLampPost(scene, x, z, haloMat, lampGlobes, lampHalos));
  for (let d = 44; d <= 122; d += 26) {
    makeLampPost(scene, -d, 6.2, haloMat, lampGlobes, lampHalos);
    makeLampPost(scene, d, 6.2, haloMat, lampGlobes, lampHalos);
    makeLampPost(scene, 6.2, -d, haloMat, lampGlobes, lampHalos);
  }

  // Sheep & Chickens wandering village meadows
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2; const r = 46 + rand() * 44;
    const s = makeSheep(Math.cos(a) * r, Math.sin(a) * r, rand, aoMat);
    if (isOnPath(s.cx, s.cz) || Math.hypot(s.cx - POND_POS.x, s.cz - POND_POS.z) < POND_POS.r + 12) continue;
    scene.add(s.mesh); sheep.push(s);
  }
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2; const r = 24 + rand() * 14;
    const ch = makeChicken(Math.cos(a) * r, Math.sin(a) * r, rand);
    scene.add(ch.mesh); chickens.push(ch);
  }

  // 3 Giant r=250m Fenced Orchards + Field Barns
  const gates = {
    apple: buildOrchardEnclosure(scene, ORCHARDS.apple, woodMat, cobbleBump, haloMat, lampHalos, !initialUnlocked.apple),
    pear: buildOrchardEnclosure(scene, ORCHARDS.pear, woodMat, cobbleBump, haloMat, lampHalos, !initialUnlocked.pear),
    orange: buildOrchardEnclosure(scene, ORCHARDS.orange, woodMat, cobbleBump, haloMat, lampHalos, !initialUnlocked.orange),
  };
  makeOrchardBarn(scene, ORCHARDS.apple, woodMat, shingleRed, beamTex, aoMat, wallAOMat, haloMat, lampHalos, colliders, fieldDepots);
  makeOrchardBarn(scene, ORCHARDS.pear, woodMat, createShingleTexture('#3b7829', '#204716'), beamTex, aoMat, wallAOMat, haloMat, lampHalos, colliders, fieldDepots);
  makeOrchardBarn(scene, ORCHARDS.orange, woodMat, shingleAmber, beamTex, aoMat, wallAOMat, haloMat, lampHalos, colliders, fieldDepots);

  // ---------- 780 Painterly Fruit Trees (260 per r=250m orchard!) ----------
  const TREES_PER_ORCHARD = 260;
  const TOTAL_TREES = TREES_PER_ORCHARD * 3;
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.58, 4.0, 9), barkMat, TOTAL_TREES);
  trunkInst.castShadow = true; trunkInst.receiveShadow = true;
  const treeAOInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(9.2, 9.2), aoMat, TOTAL_TREES);

  const crownGeo = new THREE.SphereGeometry(2.75, 9, 7);
  const crownInsts = {
    apple: new THREE.InstancedMesh(crownGeo, appleLeafMat, TREES_PER_ORCHARD * 4),
    pear: new THREE.InstancedMesh(crownGeo, pearLeafMat, TREES_PER_ORCHARD * 4),
    orange: new THREE.InstancedMesh(crownGeo, orangeLeafMat, TREES_PER_ORCHARD * 4),
  };
  Object.values(crownInsts).forEach((m) => { m.receiveShadow = true; });

  // Sculpted LatheGeometry Apple & Pear + glossy dimpled Orange!
  const FRUITS_PER_TREE = 4;
  const fruitMeshes = {
    apple: new THREE.InstancedMesh(makeAppleLathe(), new THREE.MeshPhongMaterial({ map: createAppleSkinTexture(), shininess: 82, specular: 0xffebd0 }), TREES_PER_ORCHARD * FRUITS_PER_TREE),
    pear: new THREE.InstancedMesh(makePearLathe(), new THREE.MeshPhongMaterial({ map: createPearSkinTexture(), shininess: 68, specular: 0xf4ffd1 }), TREES_PER_ORCHARD * FRUITS_PER_TREE),
    orange: new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshPhongMaterial({ map: createOrangePeelTexture(), shininess: 52, specular: 0xffd6a5 }), TREES_PER_ORCHARD * FRUITS_PER_TREE),
  };

  const maxGolden = 340;
  const goldenHaloInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.76, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffdf66, transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending }),
    maxGolden
  );
  let goldenHaloCount = 0;

  const dummy = new THREE.Object3D();
  const colorObj = new THREE.Color();
  const treeDots = [];
  let tIdx = 0;

  function fillGiantOrchard(orchard) {
    const fMesh = fruitMeshes[orchard.id];
    const cMesh = crownInsts[orchard.id];
    let cIdx = 0; let fIdx = 0;
    const pts = [];

    for (let i = 0; i < 2000 && pts.length < TREES_PER_ORCHARD; i++) {
      const a = rand() * Math.PI * 2;
      const d = 20 + Math.sqrt(rand()) * (orchard.r - 30);
      const x = orchard.x + Math.cos(a) * d;
      const z = orchard.z + Math.sin(a) * d;
      const onAvenue =
        (orchard.id === 'apple' && Math.abs(z) < 9.5 && x > orchard.barnPos.x) ||
        (orchard.id === 'orange' && Math.abs(z) < 9.5 && x < orchard.barnPos.x) ||
        (orchard.id === 'pear' && Math.abs(x) < 9.5 && z > orchard.barnPos.z);
      if (isOnPath(x, z) || onAvenue) continue;
      if (Math.hypot(x - orchard.gatePos.x, z - orchard.gatePos.z) < 18) continue;
      if (Math.hypot(x - orchard.barnPos.x, z - orchard.barnPos.z) < 22) continue;
      if (pts.some((p) => Math.hypot(p.x - x, p.z - z) < 16.5)) continue;

      pts.push({ x, z });
      const y = getTerrainHeight(x, z);
      const sc = 0.98 + rand() * 0.38;

      dummy.position.set(x, y + 1.9 * sc, z);
      dummy.rotation.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
      dummy.scale.setScalar(sc); dummy.updateMatrix();
      trunkInst.setMatrixAt(tIdx, dummy.matrix);

      dummy.position.set(x, y + 0.09, z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(sc * 1.18); dummy.updateMatrix();
      treeAOInst.setMatrixAt(tIdx, dummy.matrix);
      tIdx++;
      colliders.push({ x, z, r: 0.74 * sc });

      // Strong Self-AO Canopy Gradient (deep green shaded underside -> golden sunlit upper crown!)
      const puffs = [
        [0, 5.0, 0, 1.08, 0.96, 0xdfe9d2],
        [1.52, 4.12, 0.85, 0.8, 0.72, 0xa8be96],
        [-1.45, 4.2, -0.78, 0.82, 0.74, 0x9cb48a],
        [-0.25, 5.9, 0.2, 0.76, 0.66, 0xffe4bc],
      ];
      puffs.forEach(([ox, oy, oz, rx, ry, tintHex]) => {
        dummy.position.set(x + ox * sc, y + oy * sc, z + oz * sc);
        dummy.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
        dummy.scale.set(rx * sc, ry * sc, rx * sc); dummy.updateMatrix();
        cMesh.setMatrixAt(cIdx, dummy.matrix);
        colorObj.setHex(tintHex); cMesh.setColorAt(cIdx, colorObj);
        cIdx++;
      });

      if (pts.length % 3 === 0) treeDots.push({ x, z, color: orchard.color });
      if (pts.length % 36 === 5) makeScarecrow(scene, x + 5.5, z + 5.5, rand() * Math.PI);
      if (pts.length % 22 === 0 && bees.length < 44) {
        const bee = makeBee(new THREE.Vector3(x, y + 3.2, z), 3.6, rand() * Math.PI * 2, orchard.id);
        scene.add(bee.mesh); bees.push(bee);
      }

      for (let j = 0; j < FRUITS_PER_TREE; j++) {
        const fa = (j / FRUITS_PER_TREE) * Math.PI * 2 + rand() * 0.6;
        const fd = (2.25 + rand() * 0.85) * sc;
        const fy = 2.05 + rand() * 1.95 * Math.min(sc, 1.2);
        const fx = x + Math.cos(fa) * fd; const fz = z + Math.sin(fa) * fd;
        const fwy = y + fy;
        const isGolden = rand() < 0.055 && goldenHaloCount < maxGolden;

        const scF = isGolden ? 1.28 : 1.0;
        dummy.position.set(fx, fwy, fz);
        dummy.rotation.set(0, rand() * Math.PI, 0);
        dummy.scale.setScalar(scF); dummy.updateMatrix();
        fMesh.setMatrixAt(fIdx, dummy.matrix);
        colorObj.setHex(isGolden ? 0xffdd33 : 0xffffff);
        fMesh.setColorAt(fIdx, colorObj);

        let haloIdx = -1;
        if (isGolden) {
          haloIdx = goldenHaloCount++;
          dummy.scale.setScalar(1.2); dummy.updateMatrix();
          goldenHaloInst.setMatrixAt(haloIdx, dummy.matrix);
        }

        fruits.push({
          type: orchard.id,
          def: FRUIT_DEFS[orchard.id],
          instanceIndex: fIdx,
          haloIdx,
          isGolden,
          scaleY: 1.0,
          worldPos: new THREE.Vector3(fx, fwy, fz),
          picked: false,
          respawnTimer: 0,
        });
        fIdx++;
      }
    }

    cMesh.count = cIdx; cMesh.instanceMatrix.needsUpdate = true; if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
    fMesh.count = fIdx; fMesh.instanceMatrix.needsUpdate = true; if (fMesh.instanceColor) fMesh.instanceColor.needsUpdate = true;
  }

  fillGiantOrchard(ORCHARDS.apple);
  fillGiantOrchard(ORCHARDS.pear);
  fillGiantOrchard(ORCHARDS.orange);

  trunkInst.count = tIdx; trunkInst.instanceMatrix.needsUpdate = true;
  treeAOInst.count = tIdx; treeAOInst.instanceMatrix.needsUpdate = true;
  goldenHaloInst.count = goldenHaloCount; goldenHaloInst.instanceMatrix.needsUpdate = true;
  scene.add(treeAOInst, trunkInst, crownInsts.apple, crownInsts.pear, crownInsts.orange, fruitMeshes.apple, fruitMeshes.pear, fruitMeshes.orange, goldenHaloInst);

  // Outer pine forest (560 trees!)
  const pineCount = 560;
  const pineTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 0.8, 4.2, 6), barkMat, pineCount);
  const pineCones1 = new THREE.InstancedMesh(new THREE.ConeGeometry(4.4, 7.6, 8), pineLeafMat, pineCount);
  const pineCones2 = new THREE.InstancedMesh(new THREE.ConeGeometry(3.4, 6.8, 8), pineLeafMat, pineCount);
  for (let i = 0; i < pineCount; i++) {
    const layer = i < 260 ? 0 : 1;
    const ang = (i / (layer === 0 ? 260 : 300)) * Math.PI * 2 + (rand() - 0.5) * 0.06;
    const r = PLAY_RADIUS + 12 + layer * 42 + rand() * 28;
    const x = Math.cos(ang) * r; const z = Math.sin(ang) * r;
    const y = getTerrainHeight(x, z);
    const sc = 1.4 + rand() * 1.4;
    dummy.position.set(x, y + 2.0 * sc, z); dummy.rotation.set(0, rand() * Math.PI, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
    pineTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 5.8 * sc, z); dummy.updateMatrix(); pineCones1.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 9.6 * sc, z); dummy.scale.setScalar(sc * 0.76); dummy.updateMatrix(); pineCones2.setMatrixAt(i, dummy.matrix);
  }
  scene.add(pineTrunks, pineCones1, pineCones2);

  // Fast lush painted grass cards & wildflowers
  const grassCardMat = new THREE.MeshLambertMaterial({ map: createGrassCardTexture(), alphaTest: 0.5, side: THREE.DoubleSide });
  const tuftCount = 650;
  const tuftInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.45, 1.02), grassCardMat, tuftCount * 2);
  let gi = 0;
  for (let i = 0; i < tuftCount; i++) {
    const a = rand() * Math.PI * 2; const r = 26 + Math.sqrt(rand()) * (PLAY_RADIUS - 140);
    const x = Math.cos(a) * r; const z = Math.sin(a) * r;
    const hidden = isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 5;
    const s = hidden ? 0 : 0.8 + rand() * 0.7;
    const y = getTerrainHeight(x, z) + 0.42 * s;
    const yaw = rand() * Math.PI;
    [0, Math.PI / 2].forEach((off) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, yaw + off, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
      tuftInst.setMatrixAt(gi++, dummy.matrix);
    });
  }
  tuftInst.instanceMatrix.needsUpdate = true;
  scene.add(tuftInst);

  const flowerCount = 1050;
  const flowerInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 6, 4), new THREE.MeshLambertMaterial(), flowerCount);
  const fColors = [0xfff59d, 0xf9a8d4, 0xffffff, 0x93c5fd, 0xfdba74];
  for (let i = 0; i < flowerCount; i++) {
    const a = rand() * Math.PI * 2; const r = 26 + Math.sqrt(rand()) * (PLAY_RADIUS - 60);
    const x = Math.cos(a) * r; const z = Math.sin(a) * r;
    if (isOnPath(x, z) || Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 5) dummy.scale.setScalar(0);
    else {
      const s = 0.72 + rand() * 0.75;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.22 * s, z);
      dummy.rotation.set(0, rand() * Math.PI, 0); dummy.scale.set(s * 1.25, s * 0.65, s * 1.25);
    }
    dummy.updateMatrix(); flowerInst.setMatrixAt(i, dummy.matrix);
    colorObj.setHex(fColors[i % fColors.length]); flowerInst.setColorAt(i, colorObj);
  }
  flowerInst.instanceColor.needsUpdate = true;
  scene.add(flowerInst);

  // Warm painted sunset clouds
  const cloudTex = createSoftCloudTexture();
  const cloudMat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.9, depthWrite: false });
  for (let i = 0; i < 28; i++) {
    const sp = new THREE.Sprite(cloudMat);
    const w = 105 + rand() * 90;
    sp.scale.set(w, w * 0.48, 1);
    sp.position.set(-680 + rand() * 1360, 125 + rand() * 58, -680 + rand() * 1360);
    scene.add(sp); clouds.push({ mesh: sp, speed: 2.5 + rand() * 3.0 });
  }

  // Animated rising chimney smoke particles
  const smokeTex = createSmokeTexture();
  const smokePuffs = [];
  smokeSources.forEach((src) => {
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.45, depthWrite: false }));
      sp.position.copy(src);
      scene.add(sp);
      smokePuffs.push({ sp, origin: src.clone(), t: i / 6, drift: rand() * 0.6 + 0.3 });
    }
  });

  // Soaring birds & butterflies
  const bColors = [0xfef08a, 0xf9a8d4, 0x93c5fd, 0xffffff];
  for (let i = 0; i < 42; i++) {
    const ang = rand() * Math.PI * 2; const r = 16 + rand() * 340;
    const cx = Math.cos(ang) * r; const cz = Math.sin(ang) * r;
    const cy = getTerrainHeight(cx, cz) + 2.2 + rand() * 2.2;
    const bMat = new THREE.MeshBasicMaterial({ color: bColors[i % bColors.length], side: THREE.DoubleSide });
    const bg = new THREE.Group();
    const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), bMat); w1.position.x = -0.12;
    const w2 = w1.clone(); w2.position.x = 0.12; bg.add(w1, w2);
    bg.position.set(cx, cy, cz); scene.add(bg);
    butterflies.push({ mesh: bg, w1, w2, cx, cy, cz, phase: rand() * Math.PI * 2 });
  }

  const birdMat = new THREE.MeshBasicMaterial({ color: 0x263238, side: THREE.DoubleSide });
  for (let i = 0; i < 34; i++) {
    const bg = new THREE.Group();
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.48), birdMat); wl.position.x = -0.75;
    const wr = wl.clone(); wr.position.x = 0.75; bg.add(wl, wr); scene.add(bg);
    birds.push({ mesh: bg, wl, wr, radius: 85 + rand() * 340, height: 42 + rand() * 34, speed: 0.1 + rand() * 0.12, phase: rand() * Math.PI * 2 });
  }

  // Golden sunset fireflies / sunlit pollen orbs
  const moteCount = 460;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (rand() - 0.5) * 680;
    motePositions[i * 3 + 1] = 1.5 + rand() * 24;
    motePositions[i * 3 + 2] = (rand() - 0.5) * 680;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ map: createSoftParticleTexture(), color: 0xffdf80, size: 1.0, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(motes);

  return {
    colliders, fruits, fruitMeshes, goldenHaloInst, bees, butterflies, birds, sheep, chickens,
    clouds, water, waterUniforms, fallTex, rowboats, motes, smokePuffs, skyDome,
    market, workshop, fountainRing, fieldDepots, waystoneMeshes, lampGlobes, lampHalos, gates, windmillBlades, treeDots,
  };
}
