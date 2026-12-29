import * as THREE from '../vendor/three.module.min.js';
import {
  createGrassDetailTexture,
  createFoliageTexture,
  createLeafSprayTexture,
  createGrassCardTexture,
  createContactShadowTexture,
  createWallAOTexture,
  createLanternGlowTexture,
  createSmokeTexture,
  createCobbleTexture,
  createStoneWallTexture,
  createBarkTexture,
  createBarkBumpTexture,
  createWoodTexture,
  createShingleTexture,
  createAppleSkinTexture,
  createPearSkinTexture,
  createOrangePeelTexture,
  createWaterMaterial,
  createWaterfallTexture,
  createSoftCloudTexture,
  createSoftParticleTexture,
  createSkyDome,
  createNormalFromTexture,
  createRoughnessFromTexture,
  createMistTexture,
  createLilyPadTexture,
  createWindowGlassTexture,
  createIvyTexture,
  applyHeightFog,
} from './textures.js';

export const WORLD_SIZE = 136000;
export const WORLD_HALF = WORLD_SIZE / 2;
export const PLAY_RADIUS = 62800;

export const MARKET_POS = new THREE.Vector3(-14.5, 0, -9.5);
export const WORKSHOP_POS = new THREE.Vector3(14.5, 0, -9.5);
export const FOUNTAIN_POS = new THREE.Vector3(0, 0, 5.5);
export const VEHICLE_SPAWN = new THREE.Vector3(9.5, 0, 6.2);
export const POND_POS = { x: 0, z: 240, r: 62 };
export const WATER_LEVEL = -0.38;

// 500x LARGER AGAIN (250,000x original!): Each 120° sector spans r = 92m .. 62,400m
// Area per orchard ≈ 4,074 km² EACH (500.3× v9.0!)
// Total across 3 orchards ≈ 12,222 km² — AND ALL 3 gates start just 92m from the base!
export const ORCHARD_INNER_R = 29;
export const ORCHARD_OUTER_R = 62400;
export const ORCHARD_GAP_HALF = 11.5;
const DIVIDER_ANGLES = [-5 * Math.PI / 6, -Math.PI / 6, Math.PI / 2];

export const ORCHARDS = {
  apple: {
    id: 'apple',
    name: 'Elma Bahçesi',
    centerAng: (5 * Math.PI) / 6, // SW / West-South
    halfSpan: Math.PI / 3,
    innerR: ORCHARD_INNER_R,
    outerR: ORCHARD_OUTER_R,
    gapHalf: ORCHARD_GAP_HALF,
    accent: 0x992420,
  },
  pear: {
    id: 'pear',
    name: 'Armut Bahçesi',
    centerAng: -Math.PI / 2, // North
    halfSpan: Math.PI / 3,
    innerR: ORCHARD_INNER_R,
    outerR: ORCHARD_OUTER_R,
    gapHalf: ORCHARD_GAP_HALF,
    accent: 0x6c8028,
  },
  orange: {
    id: 'orange',
    name: 'Portakal Bahçesi',
    centerAng: Math.PI / 6, // SE / East-South
    halfSpan: Math.PI / 3,
    innerR: ORCHARD_INNER_R,
    outerR: ORCHARD_OUTER_R,
    gapHalf: ORCHARD_GAP_HALF,
    accent: 0xc25b14,
  },
};

export const FRUIT_DEFS = {
  apple: { id: 'apple', name: 'Elma', value: 2, color: 0xa61c1c, radius: 0.24 },
  pear: { id: 'pear', name: 'Armut', value: 5, color: 0x8d9b34, radius: 0.23 },
  orange: { id: 'orange', name: 'Portakal', value: 11, color: 0xd96614, radius: 0.25 },
};

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Exact signed margin (in meters): >0 inside orchard, <0 outside orchard
export function orchardSignedMargin(o, x, z) {
  const r = Math.hypot(x, z);
  const dInner = r - o.innerR;
  const dOuter = o.outerR - r;
  const ang = Math.atan2(z, x);
  const ad = Math.abs(angleDiff(ang, o.centerAng));
  let dSide;
  if (ad <= o.halfSpan) {
    dSide = r * Math.sin(o.halfSpan - ad) - o.gapHalf;
  } else {
    dSide = -r * Math.sin(Math.min(Math.PI / 2, ad - o.halfSpan)) - o.gapHalf;
  }
  const dPond = Math.hypot(x - POND_POS.x, z - POND_POS.z) - (POND_POS.r + 18);
  return Math.min(dInner, dOuter, dSide, dPond);
}

export function isInsideOrchard(o, x, z, pad = 0) {
  return orchardSignedMargin(o, x, z) > -pad;
}

// Smoothly keeps players/vehicles outside locked sector orchards (inner arc + dividing walls)
export function pushOutOfOrchard(o, pos, pad = 1.6) {
  const r = Math.hypot(pos.x, pos.z);
  const ang = Math.atan2(pos.z, pos.x);
  const dAng = angleDiff(ang, o.centerAng);
  const ad = Math.abs(dAng);
  if (r < o.innerR - pad || r > o.outerR + pad) return;
  const dInner = r - (o.innerR - pad);
  const dOuter = (o.outerR + pad) - r;
  let dSide;
  if (ad <= o.halfSpan) {
    dSide = r * Math.sin(o.halfSpan - ad) - (o.gapHalf - pad);
  } else {
    dSide = -r * Math.sin(Math.min(Math.PI / 2, ad - o.halfSpan)) - (o.gapHalf - pad);
  }
  if (dInner <= 0 || dOuter <= 0 || dSide <= 0) return;

  if (dInner <= dSide && dInner <= dOuter) {
    const k = Math.max(0.01, o.innerR - pad) / (r || 1);
    pos.x *= k;
    pos.z *= k;
  } else if (dOuter <= dSide) {
    const k = (o.outerR + pad) / (r || 1);
    pos.x *= k;
    pos.z *= k;
  } else {
    const sideAng = o.centerAng + (dAng >= 0 ? o.halfSpan : -o.halfSpan);
    const dx = Math.cos(sideAng), dz = Math.sin(sideAng);
    const nx = dAng >= 0 ? -dz : dz;
    const nz = dAng >= 0 ? dx : -dx;
    pos.x += nx * dSide;
    pos.z += nz * dSide;
  }
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Fast deterministic integer hash for infinite-scale chunk streaming (returns [0, 1))
function hash2D(ix, iz, salt = 0) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(salt, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Distance from point (x, z) to line segment (ax, az) -> (bx, bz)
function distToSegment(x, z, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const wx = x - ax, wz = z - az;
  const lenSq = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  return Math.hypot(x - (ax + t * vx), z - (az + t * vz));
}

// Grand estate road network: 3 entry/core highways + 3 dividing valley boulevards + 580m inner ring loop!
const RING_R = 580;
const RING_SEGS = 12;
export const ROAD_SEGMENTS = [
  [0, 0, Math.cos((5 * Math.PI) / 6) * 62000, Math.sin((5 * Math.PI) / 6) * 62000],
  [0, 0, 0, -62000],
  [0, 0, Math.cos(Math.PI / 6) * 62000, Math.sin(Math.PI / 6) * 62000],
  [0, 0, Math.cos((-5 * Math.PI) / 6) * 62000, Math.sin((-5 * Math.PI) / 6) * 62000],
  [0, 0, Math.cos(-Math.PI / 6) * 62000, Math.sin(-Math.PI / 6) * 62000],
  [0, 6, 0, POND_POS.z - POND_POS.r + 4],
  [0, POND_POS.z + POND_POS.r + 12, 0, 62000],
];
for (let i = 0; i < RING_SEGS; i++) {
  const a0 = (i / RING_SEGS) * Math.PI * 2;
  const a1 = ((i + 1) / RING_SEGS) * Math.PI * 2;
  ROAD_SEGMENTS.push([Math.cos(a0) * RING_R, Math.sin(a0) * RING_R, Math.cos(a1) * RING_R, Math.sin(a1) * RING_R]);
}

export function isOnPath(x, z, pad = 0) {
  if (Math.hypot(x, z) < 25 + pad) return true;
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    if (distToSegment(x, z, ax, az, bx, bz) < 5.6 + pad) return true;
  }
  return false;
}

function getPathBlend(x, z, noise = 0) {
  let minD = Math.max(0, Math.hypot(x, z) - 27.0);
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz) - 6.0;
    if (d < minD) minD = d;
  }
  return 1.0 - smoothstep(-0.8, 7.6, minD + noise * 2.8);
}

export function getTerrainHeight(x, z) {
  const distCenter = Math.hypot(x, z);
  const plazaBlend = smoothstep(26, 52, distCenter);

  let h =
    Math.sin(x * 0.0042) * Math.cos(z * 0.004) * 10.5 +
    Math.sin(x * 0.0115 + 0.8) * Math.sin(z * 0.0108 - 0.5) * 3.6 +
    Math.cos(x * 0.027 - 0.4) * Math.sin(z * 0.025 + 0.3) * 0.85;
  h *= plazaBlend;

  let roadFlat = 1.0;
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < 20) roadFlat = Math.min(roadFlat, smoothstep(6.2, 20, d) * 0.72 + 0.28);
  }
  h *= roadFlat;

  const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
  if (distPond < POND_POS.r + 34) {
    const t = 1 - smoothstep(POND_POS.r - 10, POND_POS.r + 30, distPond);
    h = h * (1 - t) - 3.6 * t;
  }

  if (distCenter > PLAY_RADIUS - 260) {
    const rimT = smoothstep(PLAY_RADIUS - 260, PLAY_RADIUS + 1800, distCenter);
    const ang = Math.atan2(z, x);
    const ridge =
      0.72 +
      0.24 * Math.sin(ang * 5.0 + 0.5) +
      0.16 * Math.sin(ang * 9.0 - 0.8) +
      0.12 * Math.cos(ang * 13.0 + 0.3);
    h = h * (1 - rimT * 0.35) + rimT * 420 * ridge;
  }

  return h;
}

export function getZoneName(x, z) {
  if (Math.hypot(x, z) < 34) return 'Köy Meydanı';
  if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 20) return 'Göl Kenarı';
  for (const o of Object.values(ORCHARDS)) {
    if (orchardSignedMargin(o, x, z) >= -2) return o.name;
  }
  return 'Vadi Yolu';
}

// Sculpted photorealistic fruit geometries (smoother curves while staying lightweight!)
function createAppleGeo() {
  const pts = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(0.11, -0.215),
    new THREE.Vector2(0.21, -0.14),
    new THREE.Vector2(0.255, -0.02),
    new THREE.Vector2(0.25, 0.11),
    new THREE.Vector2(0.17, 0.22),
    new THREE.Vector2(0.07, 0.21),
    new THREE.Vector2(0.0, 0.165),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function createPearGeo() {
  const pts = [
    new THREE.Vector2(0.0, -0.25),
    new THREE.Vector2(0.12, -0.24),
    new THREE.Vector2(0.225, -0.16),
    new THREE.Vector2(0.24, -0.05),
    new THREE.Vector2(0.17, 0.08),
    new THREE.Vector2(0.115, 0.19),
    new THREE.Vector2(0.06, 0.255),
    new THREE.Vector2(0.0, 0.265),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function createOrangeGeo() {
  return new THREE.SphereGeometry(0.24, 12, 9);
}

// Organic gnarled trunk LatheGeometry with flared buttress roots (smooth non-blocky silhouette!)
function createGnarledTrunkGeo() {
  const pts = [
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(0.49, 0.38),
    new THREE.Vector2(0.39, 0.85),
    new THREE.Vector2(0.32, 1.65),
    new THREE.Vector2(0.28, 2.55),
    new THREE.Vector2(0.24, 3.25),
    new THREE.Vector2(0.2, 3.75),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

export function buildWorld(scene) {
  const rand = seededRandom(20261229);
  const colliders = [];
  const staticColliders = [];
  const trees = []; // Active proximity-streamed fruit trees (100 normal / 500 giant)
  const treeStates = new Map(); // Persistent state map for picked/regrowing trees across 500x orchards
  const gateBarriers = { pear: [], orange: [] };
  const gateVisuals = { pear: [], orange: [] };
  const cloudsGroup = new THREE.Group();
  scene.add(cloudsGroup);
  const animated = {
    waterMat: null,
    waterfallTex: null,
    windmillBlades: [],
    clouds: [],
    cloudsGroup,
    birds: [],
    butterflies: [],
    fireflies: null,
    sheep: [],
    chickens: [],
    rowboat: null,
    lanternHalos: [],
    smokePuffs: [],
    fountainSpray: [],
    sky: null,
  };

  const windUniforms = { uTime: { value: 0 }, uStrength: { value: 1.0 } };
  animated.windUniforms = windUniforms;
  animated.mistPuffs = [];
  animated.butterflies = [];

  function applyWindSway(mat, amp = 0.14, freq = 1.65, heightGate = 0.0) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniforms.uTime;
      shader.uniforms.uWindStr = windUniforms.uStrength;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uWindTime;\nuniform float uWindStr;`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec3 wOrigin = vec3(0.0);
          #ifdef USE_INSTANCING
            wOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #endif
          float wFactor = max(0.0, position.y + ${heightGate.toFixed(2)});
          float wWave = sin(uWindTime * ${freq.toFixed(2)} + wOrigin.x * 0.11 + wOrigin.z * 0.09)
                      + 0.4 * cos(uWindTime * ${(freq * 1.7).toFixed(2)} + wOrigin.z * 0.19);
          transformed.x += wWave * ${amp.toFixed(3)} * wFactor * uWindStr;
          transformed.z += cos(uWindTime * ${(freq * 0.85).toFixed(2)} + wOrigin.x * 0.13) * ${(amp * 0.55).toFixed(3)} * wFactor * uWindStr;`
        );
    };
    return mat;
  }

  // 1. Sharp Atmospheric Sunset Sky Dome
  const sky = createSkyDome();
  scene.add(sky);
  animated.sky = sky;

  // Shared PBR Realistic Materials with Paired Normal & Roughness Maps
  const grassTex = createGrassDetailTexture();
  const cobbleTex = createCobbleTexture();
  const stoneWallTex = createStoneWallTexture();
  const barkTex = createBarkTexture();
  const woodTex = createWoodTexture('#6b4d31');
  const darkWoodTex = createWoodTexture('#45301e');
  const roofTex = createShingleTexture('#6d3523', '#3e1b10', '#8d4c35');
  const slateRoofTex = createShingleTexture('#3d4954', '#242c34', '#556470');
  const aoDiscTex = createContactShadowTexture();
  const wallAOTex = createWallAOTexture();
  const lanternGlowTex = createLanternGlowTexture();
  const smokeTex = createSmokeTexture();
  const mistTex = createMistTexture();
  const windowTex = createWindowGlassTexture();
  const ivyTex = createIvyTexture();

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    normalMap: createNormalFromTexture(barkTex, 2.8),
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: createRoughnessFromTexture(barkTex, 0.78, 0.98),
    roughness: 0.95,
    metalness: 0.0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    normalMap: createNormalFromTexture(woodTex, 1.8),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.84,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    normalMap: createNormalFromTexture(darkWoodTex, 1.8),
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.88,
    metalness: 0.04,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneWallTex,
    normalMap: createNormalFromTexture(stoneWallTex, 2.6),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: createRoughnessFromTexture(stoneWallTex, 0.65, 0.95),
    roughness: 0.9,
    metalness: 0.04,
  });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe0d5c2, roughness: 0.92, metalness: 0.0 });
  const roofMat = new THREE.MeshStandardMaterial({
    map: roofTex,
    normalMap: createNormalFromTexture(roofTex, 2.4),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.78,
    metalness: 0.06,
  });
  const slateRoofMat = new THREE.MeshStandardMaterial({
    map: slateRoofTex,
    normalMap: createNormalFromTexture(slateRoofTex, 2.2),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.68,
    metalness: 0.1,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x22272c, roughness: 0.42, metalness: 0.84, envMapIntensity: 1.1 });
  const aoMat = new THREE.MeshBasicMaterial({ map: aoDiscTex, transparent: true, depthWrite: false, opacity: 0.72 });
  const wallAOMat = new THREE.MeshBasicMaterial({ map: wallAOTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.78 });

  const foliageMats = {
    apple: new THREE.MeshLambertMaterial({ map: createFoliageTexture('#496b30', '#7ea149', '#29401a') }),
    pear: new THREE.MeshLambertMaterial({ map: createFoliageTexture('#587634', '#90ad52', '#31471d') }),
    orange: new THREE.MeshLambertMaterial({ map: createFoliageTexture('#386431', '#649348', '#1e3c1b') }),
  };

  const leafSprayMats = {
    apple: applyWindSway(new THREE.MeshLambertMaterial({
      map: createLeafSprayTexture('#4f7434', '#86aa4f', '#2b421c'),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
    }), 0.08, 1.5, 1.4),
    pear: applyWindSway(new THREE.MeshLambertMaterial({
      map: createLeafSprayTexture('#5d7d37', '#95b257', '#334a1f'),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
    }), 0.08, 1.45, 1.4),
    orange: applyWindSway(new THREE.MeshLambertMaterial({
      map: createLeafSprayTexture('#3c6b34', '#6b9d4f', '#203f1d'),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
    }), 0.075, 1.55, 1.4),
  };

  function addAOPlane(x, z, size, opacity = 0.7) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      opacity === 0.72 ? aoMat : new THREE.MeshBasicMaterial({ map: aoDiscTex, transparent: true, depthWrite: false, opacity })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, getTerrainHeight(x, z) + 0.04, z);
    scene.add(m);
  }

  function addWallAOSkirt(group, w, d, yBase = 0.03) {
    const h = 1.05;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.14, h), wallAOMat);
    f.position.set(0, yBase + h * 0.5, d * 0.5 + 0.05); group.add(f);
    const b = f.clone(); b.position.z = -d * 0.5 - 0.05; b.rotation.y = Math.PI; group.add(b);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(d + 0.14, h), wallAOMat);
    l.position.set(-w * 0.5 - 0.05, yBase + h * 0.5, 0); l.rotation.y = -Math.PI / 2; group.add(l);
    const r = l.clone(); r.position.x = w * 0.5 + 0.05; r.rotation.y = Math.PI / 2; group.add(r);
  }

  function addLanternHalo(x, y, z, scale = 3.2) {
    const mat = new THREE.SpriteMaterial({
      map: lanternGlowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    scene.add(sp);
    animated.lanternHalos.push({ sprite: sp, baseScale: scale, phase: rand() * 6.28 });
  }

  // 2. Sliding High-Res Local Terrain + Vast 14.4 km Horizon Skirt (World-Anchored UVs!)
  grassTex.repeat.set(1, 1);
  const grassNormal = createNormalFromTexture(grassTex, 1.5);
  grassNormal.repeat.set(1, 1);
  const cGrass = new THREE.Color();
  const cDirt = new THREE.Color();
  const cShore = new THREE.Color(0.45, 0.39, 0.28);
  const cHill = new THREE.Color();
  const cOut = new THREE.Color();

  function writeTerrainVertexData(geo, cx, cz, yBias = 0) {
    const p = geo.attributes.position;
    const uv = geo.attributes.uv;
    let colAttr = geo.attributes.color;
    if (!colAttr) {
      colAttr = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
      geo.setAttribute('color', colAttr);
    }
    const colors = colAttr.array;

    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i);
      const lz = p.getZ(i);
      const wx = lx + cx;
      const wz = lz + cz;
      const y = getTerrainHeight(wx, wz) + yBias;
      p.setY(i, y);
      uv.setXY(i, (lx + (((cx % 10) + 10) % 10)) * 0.1, (lz + (((cz % 10) + 10) % 10)) * 0.1);

      const distPond = Math.hypot(wx - POND_POS.x, wz - POND_POS.z);
      const distC = Math.hypot(wx, wz);
      const n1 = Math.sin(wx * 0.019) * Math.cos(wz * 0.019);
      const n2 = Math.sin((wx + wz) * 0.0085 + 0.7) * Math.cos((wx - wz) * 0.013);
      const n = n1 * 0.6 + n2 * 0.4;

      // Base Anatolian olive meadow
      cGrass.setRGB(0.37 + n * 0.055, 0.46 + n * 0.055, 0.24 + n * 0.035);
      // Warm compacted limestone dirt road
      cDirt.setRGB(0.56 + n * 0.045, 0.46 + n * 0.035, 0.33 + n * 0.025);

      const pathW = getPathBlend(wx, wz, n);
      cOut.copy(cGrass).lerp(cDirt, pathW);

      // Wet shoreline gravel & mossy blend near lake
      const shoreW = 1.0 - smoothstep(POND_POS.r - 3.0, POND_POS.r + 16.0, distPond + n * 3.0);
      cOut.lerp(cShore, shoreW);

      // Distant rocky wooded mountain ridges
      const hillW = smoothstep(PLAY_RADIUS - 120, PLAY_RADIUS + 340, distC);
      const rockHint = smoothstep(32, 110, y);
      cHill.setRGB(0.32 + n * 0.04 + rockHint * 0.16, 0.37 + n * 0.04 + rockHint * 0.11, 0.25 + n * 0.03 + rockHint * 0.13);
      cOut.lerp(cHill, hillW);

      colors[i * 3] = cOut.r;
      colors[i * 3 + 1] = cOut.g;
      colors[i * 3 + 2] = cOut.b;
    }
    p.needsUpdate = true;
    uv.needsUpdate = true;
    colAttr.needsUpdate = true;
    geo.computeVertexNormals();
  }

  const terrainMat = applyHeightFog(new THREE.MeshStandardMaterial({
    map: grassTex,
    normalMap: grassNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  }), 0xcf936e, 0.0014);

  // Sliding outer world skirt (22 km × 22 km!) so the 136 km valley floor stretches endlessly
  const skirtGeo = new THREE.PlaneGeometry(22000, 22000, 72, 72);
  skirtGeo.rotateX(-Math.PI / 2);
  const skirtMesh = new THREE.Mesh(skirtGeo, terrainMat);
  skirtMesh.frustumCulled = false;
  scene.add(skirtMesh);

  // High-resolution sliding local terrain patch (10m vertex resolution!)
  const LOCAL_TERRAIN_SIZE = 1120;
  const localTerrainGeo = new THREE.PlaneGeometry(LOCAL_TERRAIN_SIZE, LOCAL_TERRAIN_SIZE, 112, 112);
  localTerrainGeo.rotateX(-Math.PI / 2);
  const terrain = new THREE.Mesh(localTerrainGeo, terrainMat);
  terrain.receiveShadow = true;
  terrain.frustumCulled = false;
  scene.add(terrain);

  let lastTerrainCX = 1e9;
  let lastTerrainCZ = 1e9;
  let lastSkirtCX = 1e9;
  let lastSkirtCZ = 1e9;
  function updateLocalTerrain(px, pz) {
    const kx = Math.round(px / 1000) * 1000;
    const kz = Math.round(pz / 1000) * 1000;
    if (kx !== lastSkirtCX || kz !== lastSkirtCZ) {
      lastSkirtCX = kx;
      lastSkirtCZ = kz;
      skirtMesh.position.set(kx, 0, kz);
      writeTerrainVertexData(skirtGeo, kx, kz, -2.6);
    }
    const sx = Math.round(px / 64) * 64;
    const sz = Math.round(pz / 64) * 64;
    if (sx === lastTerrainCX && sz === lastTerrainCZ) return;
    lastTerrainCX = sx;
    lastTerrainCZ = sz;
    terrain.position.set(sx, 0, sz);
    writeTerrainVertexData(localTerrainGeo, sx, sz, 0);
  }
  updateLocalTerrain(0, 0);

  // 3. Courtyard Cobblestones (PBR Normal + Roughness!) + Dressed Stone Curb + Lantern Posts + Props
  const plazaMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    normalMap: createNormalFromTexture(cobbleTex, 2.5),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: createRoughnessFromTexture(cobbleTex, 0.55, 0.94),
    roughness: 0.88,
    metalness: 0.05,
  });
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(24, 48),
    plazaMat
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.045;
  plaza.receiveShadow = true;
  scene.add(plaza);

  const curb = new THREE.Mesh(new THREE.TorusGeometry(24.0, 0.36, 8, 48), stoneMat);
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.14;
  curb.receiveShadow = true;
  scene.add(curb);

  // Courtyard Wrought-Iron Lantern Posts
  const lanternBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd58f });
  const lampPostCoords = [[-10, 12], [10, 12], [-18, -4], [18, -4], [-10, -20], [10, -20]];
  lampPostCoords.forEach(([lx, lz]) => {
    const ly = getTerrainHeight(lx, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 4.2, 8), ironMat);
    pole.position.set(lx, ly + 2.1, lz); pole.castShadow = true; scene.add(pole);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.18, 8), ironMat);
    cap.position.set(lx, ly + 4.35, lz); scene.add(cap);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), lanternBulbMat);
    bulb.position.set(lx, ly + 4.18, lz); scene.add(bulb);
    addLanternHalo(lx, ly + 4.18, lz, 2.8);
  });

  // Harvest Crates & Golden Hay Bales for rich lived-in farm detail
  const hayMat = new THREE.MeshLambertMaterial({ color: 0xb9964f });
  const hayPositions = [[-20, -14, 0.2], [-21.4, -12.6, 0.8], [20.5, -13.5, 0.5], [-40, -54, 0.4], [-42, -55, 1.1]];
  hayPositions.forEach(([hx, hz, ry]) => {
    const hy = getTerrainHeight(hx, hz);
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.35, 12), hayMat);
    bale.rotation.z = Math.PI / 2; bale.rotation.y = ry;
    bale.position.set(hx, hy + 0.8, hz); bale.castShadow = true; bale.receiveShadow = true;
    scene.add(bale);
  });
  const cratePositions = [[-10.2, -7.2], [-9.4, -7.8], [10.4, -7.2], [11.2, -6.4]];
  cratePositions.forEach(([cx, cz], idx) => {
    const cy = getTerrainHeight(cx, cz);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.95), woodMat);
    c.position.set(cx, cy + 0.36, cz); c.rotation.y = idx * 0.4; c.castShadow = true; c.receiveShadow = true;
    scene.add(c);
  });

  // Natural Meadow Wildflowers (pre-allocated pool recentered around player in updateStreaming!)
  const flGeo = new THREE.SphereGeometry(0.16, 6, 5);
  const flMat = applyWindSway(new THREE.MeshLambertMaterial({ color: 0xffffff }), 0.08, 1.9, 0.2);
  const flColors = [0xf4ecd0, 0xe8c45e, 0xc3b4dc, 0xe8a490];
  const flCount = 380;
  const flInst = new THREE.InstancedMesh(flGeo, flMat, flCount);
  flInst.frustumCulled = false;
  flInst.count = 0;
  const flDummy = new THREE.Object3D();
  const flCol = new THREE.Color();
  for (let i = 0; i < flCount; i++) {
    flCol.setHex(flColors[i % flColors.length]);
    flInst.setColorAt(i, flCol);
  }
  if (flInst.instanceColor) flInst.instanceColor.needsUpdate = true;
  scene.add(flInst);

  // 4. Reflective Southern Pond, Reeds, Lily Pads, Rocky Waterfall Cliff + Mist, Timber Pier & Boat
  const waterMat = createWaterMaterial();
  const pond = new THREE.Mesh(new THREE.CircleGeometry(POND_POS.r, 48), waterMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(POND_POS.x, WATER_LEVEL, POND_POS.z);
  scene.add(pond);
  animated.waterMat = waterMat;

  // Floating Lily Pads & Pale Lotus Blooms
  const padTex = createLilyPadTexture();
  const padMat = new THREE.MeshLambertMaterial({ map: padTex, alphaTest: 0.4, side: THREE.DoubleSide });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf4d8d2, roughness: 0.5 });
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2;
    const rr = POND_POS.r * (0.42 + rand() * 0.46);
    const lx = POND_POS.x + Math.cos(a) * rr;
    const lz = POND_POS.z + Math.sin(a) * rr;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.1 + rand() * 0.85, 1.1 + rand() * 0.85), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.rotation.z = rand() * Math.PI * 2;
    pad.position.set(lx, WATER_LEVEL + 0.04, lz);
    scene.add(pad);
    if (i % 3 === 0) {
      const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 7), lotusMat);
      lotus.rotation.x = Math.PI;
      lotus.position.set(lx, WATER_LEVEL + 0.14, lz);
      scene.add(lotus);
    }
  }

  // Swaying Shoreline Reeds / Cattails (Sazlık)
  const reedGeo = new THREE.CylinderGeometry(0.025, 0.045, 1.85, 5);
  reedGeo.translate(0, 0.92, 0);
  const reedMat = applyWindSway(new THREE.MeshLambertMaterial({ color: 0x4c6230 }), 0.12, 1.9, 0.0);
  const reedCount = 120;
  const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  const catGeo = new THREE.CapsuleGeometry(0.055, 0.22, 4, 6);
  const catMat = new THREE.MeshLambertMaterial({ color: 0x4a2f1d });
  const catInst = new THREE.InstancedMesh(catGeo, catMat, Math.floor(reedCount / 2));
  let ciReed = 0;
  for (let i = 0; i < reedCount; i++) {
    const a = rand() * Math.PI * 2;
    if (Math.abs(a + Math.PI / 2) < 0.18) continue; // Keep pier entrance clear
    const rr = POND_POS.r - 1.5 + rand() * 2.8;
    const rx = POND_POS.x + Math.cos(a) * rr;
    const rz = POND_POS.z + Math.sin(a) * rr;
    const sc = 0.72 + rand() * 0.75;
    flDummy.position.set(rx, WATER_LEVEL - 0.15, rz);
    flDummy.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI * 2, (rand() - 0.5) * 0.18);
    flDummy.scale.setScalar(sc);
    flDummy.updateMatrix();
    reedInst.setMatrixAt(i, flDummy.matrix);
    if (i % 2 === 0 && ciReed < Math.floor(reedCount / 2)) {
      flDummy.position.set(rx, WATER_LEVEL - 0.15 + 1.55 * sc, rz);
      flDummy.scale.setScalar(sc);
      flDummy.updateMatrix();
      catInst.setMatrixAt(ciReed++, flDummy.matrix);
    }
  }
  reedInst.instanceMatrix.needsUpdate = true;
  catInst.instanceMatrix.needsUpdate = true;
  scene.add(reedInst, catInst);

  // Natural mossy shoreline boulders
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c5952,
    normalMap: createNormalFromTexture(stoneWallTex, 1.8),
    roughness: 0.92,
    metalness: 0.04,
  });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + rand() * 0.14;
    const rr = POND_POS.r - 1 + rand() * 5;
    const rx = POND_POS.x + Math.cos(a) * rr;
    const rz = POND_POS.z + Math.sin(a) * rr;
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.scale.set(1.0 + rand() * 2.2, 0.55 + rand() * 1.1, 1.0 + rand() * 2.0);
    rock.position.set(rx, getTerrainHeight(rx, rz) + 0.1, rz);
    rock.rotation.set(rand(), rand() * 3, rand());
    rock.castShadow = true; rock.receiveShadow = true;
    scene.add(rock);
  }

  // Rocky Waterfall Cliff on far south side of pond + Drifting Mist Plumes
  const cliffGroup = new THREE.Group();
  cliffGroup.position.set(POND_POS.x, 0, POND_POS.z + POND_POS.r + 3.5);
  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x4b4741, normalMap: createNormalFromTexture(stoneWallTex, 2.2), roughness: 0.94 });
  [[-6.5, 4.2, 1.2, 5.4], [0, 5.8, -0.5, 6.2], [6.8, 4.4, 1.0, 5.2], [-3.2, 7.6, -2.5, 4.5], [3.5, 7.3, -2.2, 4.6]].forEach(([cx, cy, cz, cr]) => {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 2), cliffMat);
    b.scale.set(1.15, 0.85, 0.95); b.position.set(cx, cy, cz); b.castShadow = true; b.receiveShadow = true;
    cliffGroup.add(b);
  });
  const wfTex = createWaterfallTexture();
  animated.waterfallTex = wfTex;
  const wfMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 10.2),
    new THREE.MeshBasicMaterial({ map: wfTex, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
  );
  wfMesh.position.set(0, 4.8, -4.8);
  cliffGroup.add(wfMesh);
  scene.add(cliffGroup);

  // Drifting Waterfall Base Mist Plumes
  const mistOrigin = new THREE.Vector3(POND_POS.x, WATER_LEVEL + 0.6, POND_POS.z + POND_POS.r - 1.2);
  for (let mIdx = 0; mIdx < 9; mIdx++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.34, depthWrite: false }));
    sp.position.copy(mistOrigin);
    scene.add(sp);
    animated.mistPuffs.push({
      sprite: sp,
      origin: mistOrigin.clone().add(new THREE.Vector3((rand() - 0.5) * 5.2, 0, (rand() - 0.5) * 1.8)),
      age: mIdx / 9,
      speed: 0.22 + rand() * 0.1,
    });
  }

  // Wooden lakeside pier + moored boat
  const pier = new THREE.Group();
  pier.position.set(POND_POS.x, WATER_LEVEL + 0.52, POND_POS.z - POND_POS.r + 1.5);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 11.5), woodMat);
  deck.castShadow = true; deck.receiveShadow = true; pier.add(deck);
  for (let pz = -5; pz <= 5; pz += 2.5) {
    [-1.6, 1.6].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 10), darkWoodMat);
      p.position.set(px, -1.1, pz); pier.add(p);
    });
  }
  scene.add(pier);

  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.72, 3.6, 16, 1, false, 0, Math.PI), darkWoodMat);
  hull.rotation.z = Math.PI / 2; hull.rotation.y = Math.PI / 2;
  hull.scale.set(1.0, 0.55, 1.0); hull.position.y = 0.25; hull.castShadow = true; boat.add(hull);
  boat.position.set(POND_POS.x + 8.5, WATER_LEVEL + 0.08, POND_POS.z - 14);
  scene.add(boat);
  animated.rowboat = { group: boat, baseY: WATER_LEVEL + 0.08, baseRot: 0.45 };

  // 5. Realistic Courtyard Stone Well / Fountain (no glowing sci-fi orbs!)
  {
    const f = new THREE.Group();
    const fy = getTerrainHeight(FOUNTAIN_POS.x, FOUNTAIN_POS.z);
    f.position.set(FOUNTAIN_POS.x, fy, FOUNTAIN_POS.z);
    addAOPlane(FOUNTAIN_POS.x, FOUNTAIN_POS.z, 7.6, 0.65);

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.65, 0.82, 28), stoneMat);
    basin.position.y = 0.41; basin.castShadow = true; basin.receiveShadow = true; f.add(basin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.18, 12, 32), stoneMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.82; f.add(rim);
    const waterDisk = new THREE.Mesh(new THREE.CircleGeometry(2.26, 28), waterMat);
    waterDisk.rotation.x = -Math.PI / 2; waterDisk.position.y = 0.74; f.add(waterDisk);
    const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.75, 18), stoneMat);
    colMesh.position.y = 1.2; colMesh.castShadow = true; f.add(colMesh);
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.35, 0.32, 24), stoneMat);
    topBowl.position.y = 2.05; topBowl.castShadow = true; f.add(topBowl);
    const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.08, 10, 26), stoneMat);
    topRim.rotation.x = Math.PI / 2; topRim.position.y = 2.2; f.add(topRim);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.42, 12), ironMat);
    spout.position.y = 2.38; f.add(spout);

    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe2f0f8, transparent: true, opacity: 0.68 });
    for (let i = 0; i < 16; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), dropMat);
      f.add(d);
      animated.fountainSpray.push({ mesh: d, ang: (i / 16) * Math.PI * 2, phase: rand() });
    }
    scene.add(f);
    staticColliders.push({ x: FOUNTAIN_POS.x, z: FOUNTAIN_POS.z, r: 2.75 });
  }

  // 6. Köy Pazarı (Realistic Timber Farm Market Pavilion — Auto-sell zone)
  {
    const g = new THREE.Group();
    const my = getTerrainHeight(MARKET_POS.x, MARKET_POS.z);
    g.position.set(MARKET_POS.x, my, MARKET_POS.z);
    g.rotation.y = 0.46;
    addAOPlane(MARKET_POS.x, MARKET_POS.z, 12.5, 0.62);

    const deckM = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 4.8), stoneMat);
    deckM.position.y = 0.15; deckM.receiveShadow = true; g.add(deckM);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.12, 1.35), woodMat);
    counter.position.set(0, 0.85, 1.2); counter.castShadow = true; counter.receiveShadow = true; g.add(counter);

    [[-3.0, -1.8], [3.0, -1.8], [-3.0, 1.8], [3.0, 1.8]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.8, 12), darkWoodMat);
      post.position.set(px, 2.05, pz); post.castShadow = true; g.add(post);
    });
    const roofM = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.0, 4), roofMat);
    roofM.rotation.y = Math.PI / 4; roofM.position.y = 4.78; roofM.castShadow = true; g.add(roofM);

    // Fruit display crates on counter
    const displayColors = [0x9e1b1b, 0x7d8d2d, 0xc95d12];
    displayColors.forEach((hex, ci) => {
      const cx = -1.9 + ci * 1.9;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.46, 0.88), darkWoodMat);
      crate.position.set(cx, 1.62, 1.18); crate.castShadow = true; g.add(crate);
      const fMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38, metalness: 0.05 });
      for (let k = 0; k < 6; k++) {
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), fMat);
        fr.position.set(cx - 0.36 + (k % 3) * 0.36, 1.92, 1.0 + Math.floor(k / 3) * 0.34);
        g.add(fr);
      }
    });

    const lamp = new THREE.PointLight(0xffb463, 1.5, 16);
    lamp.position.set(0, 3.35, 1.4); g.add(lamp);
    addLanternHalo(MARKET_POS.x + 0.6, my + 3.35, MARKET_POS.z + 1.2, 3.2);

    scene.add(g);
    staticColliders.push({ x: MARKET_POS.x, z: MARKET_POS.z, r: 3.4 });
  }

  // 7. Geliştirme Kulübesi (Realistic Stone & Cedar Craft Workshop — ONLY place for upgrades!)
  {
    const g = new THREE.Group();
    const wy = getTerrainHeight(WORKSHOP_POS.x, WORKSHOP_POS.z);
    g.position.set(WORKSHOP_POS.x, wy, WORKSHOP_POS.z);
    g.rotation.y = -0.46;
    addAOPlane(WORKSHOP_POS.x, WORKSHOP_POS.z, 13.5, 0.68);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.32, 6.4), stoneMat);
    floor.position.y = 0.16; floor.receiveShadow = true; g.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 0.42), stoneMat);
    backWall.position.set(0, 2.05, -2.8); backWall.castShadow = true; backWall.receiveShadow = true; g.add(backWall);
    [-3.4, 3.4].forEach((sx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.6, 5.6), woodMat);
      side.position.set(sx, 2.05, 0); side.castShadow = true; side.receiveShadow = true; g.add(side);
    });
    const roofW = new THREE.Mesh(new THREE.ConeGeometry(6.0, 2.5, 4), slateRoofMat);
    roofW.rotation.y = Math.PI / 4; roofW.position.y = 4.95; roofW.castShadow = true; g.add(roofW);
    addWallAOSkirt(g, 7.2, 5.8, 0.28);

    // Timber workbench & blacksmith anvil inside
    const bench = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.05, 1.25), darkWoodMat);
    bench.position.set(0, 0.85, -1.6); bench.castShadow = true; g.add(bench);
    const anvil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.55, 12), ironMat);
    anvil.position.set(-1.3, 1.62, -1.55); anvil.castShadow = true; g.add(anvil);

    // Glowing warm lantern hanging at workshop porch entrance
    const wsLight = new THREE.PointLight(0xffb866, 2.1, 20);
    wsLight.position.set(0, 3.2, 1.2); g.add(wsLight);
    addLanternHalo(WORKSHOP_POS.x - 0.8, wy + 3.2, WORKSHOP_POS.z + 1.8, 3.6);

    scene.add(g);
    staticColliders.push({ x: WORKSHOP_POS.x, z: WORKSHOP_POS.z, r: 3.4 });
  }

  // 8. Realistic Stone Estate Cottages (Timber-Framed, Reflective Mullion Windows, Steps & Ivy!) + Chimney Smoke
  const winGlassMat = new THREE.MeshStandardMaterial({
    map: windowTex,
    emissive: 0xffaa4d,
    emissiveMap: windowTex,
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.25,
    envMapIntensity: 1.4,
  });
  const ivyMat = new THREE.MeshLambertMaterial({ map: ivyTex, alphaTest: 0.35, side: THREE.DoubleSide });

  function buildCottage(x, z, rotY) {
    const g = new THREE.Group();
    const y = getTerrainHeight(x, z);
    g.position.set(x, y, z); g.rotation.y = rotY;
    addAOPlane(x, z, 15.0, 0.65);

    const base = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.2, 6.4), stoneMat);
    base.position.y = 0.6; base.castShadow = true; base.receiveShadow = true; g.add(base);
    const walls = new THREE.Mesh(new THREE.BoxGeometry(7.9, 3.2, 6.1), plasterMat);
    walls.position.y = 2.75; walls.castShadow = true; walls.receiveShadow = true; g.add(walls);
    addWallAOSkirt(g, 8.2, 6.4, 0.05);

    // Half-timber oak corner posts & horizontal fascia beams
    [[-3.95, -3.05], [3.95, -3.05], [-3.95, 3.05], [3.95, 3.05]].forEach(([bx, bz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.28), darkWoodMat);
      post.position.set(bx, 2.78, bz); post.castShadow = true; g.add(post);
    });
    const beamF = new THREE.Mesh(new THREE.BoxGeometry(8.18, 0.24, 0.24), darkWoodMat);
    beamF.position.set(0, 4.3, 3.06); g.add(beamF);
    const beamB = beamF.clone(); beamB.position.z = -3.06; g.add(beamB);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.55, 2.75, 4), roofMat);
    roof.rotation.y = Math.PI / 4; roof.position.y = 5.65; roof.castShadow = true; g.add(roof);

    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.5, 0.95), stoneMat);
    chim.position.set(2.2, 6.05, -1.2); chim.castShadow = true; g.add(chim);

    // Reflective sunset windows with oak cross mullions & sills
    [-2.0, 2.0].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), winGlassMat);
      win.position.set(wx, 2.78, 3.08); g.add(win);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.24), stoneMat);
      sill.position.set(wx, 2.15, 3.12); g.add(sill);
    });
    // Oak front door + stone steps
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.35, 0.16), darkWoodMat);
    door.position.set(0, 1.32, 3.08); g.add(door);
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.85), stoneMat);
    step1.position.set(0, 0.11, 3.45); step1.receiveShadow = true; g.add(step1);
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 0.52), stoneMat);
    step2.position.set(0, 0.3, 3.26); g.add(step2);

    // Climbing green ivy vines along cottage corners
    [-3.15, 3.2].forEach((vx, idx) => {
      const vine = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 3.2), ivyMat);
      vine.position.set(vx, 2.5 + idx * 0.15, 3.11); g.add(vine);
    });

    const chimWorld = new THREE.Vector3(2.2, 7.35, -1.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, y, z));
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.3, depthWrite: false }));
      sp.position.copy(chimWorld);
      scene.add(sp);
      animated.smokePuffs.push({ sprite: sp, origin: chimWorld.clone(), age: s * 0.2, speed: 0.14 + rand() * 0.04 });
    }
    scene.add(g);
    staticColliders.push({ x, z, r: 4.9 });
  }
  buildCottage(-11.0, 20.5, Math.atan2(11.0, -15.0));
  buildCottage(11.0, 20.5, Math.atan2(-11.0, -15.0));

  // Scenic Stone Windmill overlooking the grand northern valley avenue
  {
    const wx = -110, wz = -220;
    const wy = getTerrainHeight(wx, wz);
    const g = new THREE.Group();
    g.position.set(wx, wy, wz);
    addAOPlane(wx, wz, 13.5, 0.65);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.2, 12.5, 20), stoneMat);
    tower.position.y = 6.25; tower.castShadow = true; tower.receiveShadow = true; g.add(tower);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.6, 20), slateRoofMat);
    cap.position.y = 13.8; cap.castShadow = true; g.add(cap);

    const hub = new THREE.Group();
    hub.position.set(0, 11.4, 2.3);
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xddd4c0, roughness: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 8), darkWoodMat);
      spar.position.y = 3.1; arm.add(spar);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.8), sailMat);
      sail.position.set(0.62, 3.4, 0.06); arm.add(sail);
      hub.add(arm);
    }
    g.add(hub);
    animated.windmillBlades.push(hub);
    scene.add(g);
    staticColliders.push({ x: wx, z: wz, r: 3.6 });
  }

  // 9. Grand Stone Estate Archways & Wrought-Iron Stage Gates (auto-aligned on every boulevard rim crossing!)
  function buildArchGate(x, z, yaw, lockedKey = null) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;

    const halfSpan = 4.6;
    [-halfSpan, halfSpan].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 5.2, 12), stoneMat);
      pillar.position.set(px, 2.6, 0); pillar.castShadow = true; pillar.receiveShadow = true; g.add(pillar);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.9, 0.38, 12), stoneMat);
      cap.position.set(px, 5.35, 0); g.add(cap);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd28a }));
      lantern.position.set(px, 5.75, 0); g.add(lantern);
      const lw = new THREE.Vector3(px, 5.75, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(x, y, z));
      addLanternHalo(lw.x, lw.y, lw.z, 3.1);
    });

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, halfSpan * 2 + 1.2, 10), darkWoodMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, 5.05, 0); beam.castShadow = true; g.add(beam);

    if (lockedKey) {
      const leafSpan = halfSpan - 0.65;
      const leftLeaf = new THREE.Group();
      leftLeaf.position.set(-leafSpan, 0, 0);
      const rightLeaf = new THREE.Group();
      rightLeaf.position.set(leafSpan, 0, 0);

      const makeLeaf = (dir) => {
        const leaf = new THREE.Group();
        [0.45, 1.65, 2.8].forEach((ry) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(leafSpan - 0.1, 0.11, 0.09), ironMat);
          bar.position.set(dir * (leafSpan * 0.5), ry, 0); leaf.add(bar);
        });
        const pickets = 11;
        for (let i = 0; i <= pickets; i++) {
          const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.05, 6), ironMat);
          picket.position.set(dir * (0.25 + (i / pickets) * (leafSpan - 0.4)), 1.55, 0); leaf.add(picket);
        }
        return leaf;
      };
      leftLeaf.add(makeLeaf(1));
      rightLeaf.add(makeLeaf(-1));
      g.add(leftLeaf, rightLeaf);

      gateVisuals[lockedKey].push({ leftLeaf, rightLeaf, openProgress: 0 });
      gateBarriers[lockedKey].push({ x, z, r: halfSpan + 0.5 });
    }

    scene.add(g);
    const pL = new THREE.Vector3(-halfSpan, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(x, 0, z));
    const pR = new THREE.Vector3(halfSpan, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(x, 0, z));
    staticColliders.push({ x: pL.x, z: pL.z, r: 1.05 }, { x: pR.x, z: pR.z, r: 1.05 });
  }

  function intersectSegmentCircle(ax, az, bx, bz, cx, cz, r) {
    const dx = bx - ax, dz = bz - az;
    const fx = ax - cx, fz = az - cz;
    const A = dx * dx + dz * dz;
    if (A < 1e-6) return [];
    const B = 2 * (fx * dx + fz * dz);
    const C = fx * fx + fz * fz - r * r;
    const disc = B * B - 4 * A * C;
    if (disc < 0) return [];
    const sq = Math.sqrt(disc);
    const out = [];
    for (const t of [(-B - sq) / (2 * A), (-B + sq) / (2 * A)]) {
      if (t > 0.001 && t < 0.999) {
        out.push({ x: ax + t * dx, z: az + t * dz, yaw: Math.atan2(dx, dz) });
      }
    }
    return out;
  }

  // Place 3 grand stone archway gates right at 92m from the base + side gates along the 580m ring road!
  Object.values(ORCHARDS).forEach((o) => {
    const lockedKey = o.id === 'apple' ? null : o.id;
    const gx = Math.cos(o.centerAng) * o.innerR;
    const gz = Math.sin(o.centerAng) * o.innerR;
    const yaw = Math.atan2(Math.cos(o.centerAng), Math.sin(o.centerAng));
    buildArchGate(gx, gz, yaw, lockedKey);
  });
  DIVIDER_ANGLES.forEach((rayAng) => {
    const rx = Math.cos(rayAng), rz = Math.sin(rayAng);
    const nx = -rz, nz = rx;
    [-1, 1].forEach((side) => {
      const gx = rx * RING_R + nx * side * ORCHARD_GAP_HALF;
      const gz = rz * RING_R + nz * side * ORCHARD_GAP_HALF;
      const o = Object.values(ORCHARDS).find((or) => orchardSignedMargin(or, gx + nx * side * 8, gz + nz * side * 8) > 0);
      const lockedKey = o && o.id !== 'apple' ? o.id : null;
      buildArchGate(gx, gz, Math.atan2(nx, nz), lockedKey);
    });
  });

  // 10. Chunk-Streamed Dry-Stone Walls along the 92m base arc & both sides of all 3 62km dividing avenues!
  const wallPostGeo = new THREE.BoxGeometry(10.2, 1.25, 0.72);
  const MAX_WALL_INST = 520;
  const wallInst = new THREE.InstancedMesh(wallPostGeo, stoneMat, MAX_WALL_INST);
  wallInst.castShadow = true;
  wallInst.receiveShadow = true;
  wallInst.frustumCulled = false;
  wallInst.count = 0;
  scene.add(wallInst);

  const dummy = new THREE.Object3D();
  function updateNearbyWalls(px, pz) {
    let wi = 0;
    const distOrigin = Math.hypot(px, pz);

    if (distOrigin < 460) {
      const segs = 30;
      for (let i = 0; i < segs && wi < MAX_WALL_INST; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wx = Math.cos(a) * ORCHARD_INNER_R;
        const wz = Math.sin(a) * ORCHARD_INNER_R;
        // Leave clean openings at all 3 orchard entry gates & dividing avenues
        let onRoad = false;
        for (let r = 0; r < 6; r++) {
          const [ax, az, bx, bz] = ROAD_SEGMENTS[r];
          if (distToSegment(wx, wz, ax, az, bx, bz) < 6.4) { onRoad = true; break; }
        }
        if (onRoad) continue;
        dummy.position.set(wx, getTerrainHeight(wx, wz) + 0.56, wz);
        dummy.rotation.set(0, -a + Math.PI / 2, 0);
        dummy.scale.set(0.62, 1, 1);
        dummy.updateMatrix();
        wallInst.setMatrixAt(wi++, dummy.matrix);
      }
    }

    for (const rayAng of DIVIDER_ANGLES) {
      const dx = Math.cos(rayAng), dz = Math.sin(rayAng);
      const tProj = px * dx + pz * dz;
      const perp = Math.abs(-px * dz + pz * dx);
      if (perp > 420 || tProj < ORCHARD_INNER_R - 260 || tProj > ORCHARD_OUTER_R + 260) continue;
      const nx = -dz, nz = dx;
      const yaw = Math.atan2(dx, dz) + Math.PI / 2;
      const tStart = Math.max(ORCHARD_INNER_R + 6, Math.floor((tProj - 240) / 10) * 10);
      const tEnd = Math.min(ORCHARD_OUTER_R - 4, tProj + 240);
      for (let t = tStart; t <= tEnd && wi < MAX_WALL_INST; t += 10) {
        if (Math.abs(t - RING_R) < 12) continue;
        for (const side of [-1, 1]) {
          if (wi >= MAX_WALL_INST) break;
          const wx = dx * t + nx * side * ORCHARD_GAP_HALF;
          const wz = dz * t + nz * side * ORCHARD_GAP_HALF;
          if (Math.hypot(wx - POND_POS.x, wz - POND_POS.z) < POND_POS.r + 18) continue;
          dummy.position.set(wx, getTerrainHeight(wx, wz) + 0.56, wz);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          wallInst.setMatrixAt(wi++, dummy.matrix);
        }
      }
    }

    wallInst.count = wi;
    wallInst.instanceMatrix.needsUpdate = true;
  }

  // 11. INFINITE-SCALE 500x CHUNK-STREAMED ORCHARDS!
  // Each orchard: r = 1,610m (8.14 km² = 500.02× old area!)
  // Cell size 11.45m => ~59,000+ real trees/orchard (~178,000+ real harvestable trees total!)
  // Normal trees = 100 fruits, Giant ancient trees = 500 fruits!
  // Proximity-streamed at 175m (detailed) + 540m (distant canopy horizon LOD) at 60 FPS!
  const CELL_SIZE = 11.45;
  const TREE_STREAM_RADIUS = 175;
  const LOD_STREAM_RADIUS = 540;
  const LOD_STEP = CELL_SIZE * 2;
  const MAX_TREE_INST = 960;
  const MAX_LOD_INST = 2200;

  const trunkGeo = createGnarledTrunkGeo();
  const limbGeo = new THREE.CylinderGeometry(0.08, 0.17, 2.35, 7);
  const crownCoreGeo = new THREE.SphereGeometry(1.0, 11, 8);
  const leafCardGeo = new THREE.PlaneGeometry(3.15, 3.15);
  const aoGeo = new THREE.PlaneGeometry(1, 1);
  aoGeo.rotateX(-Math.PI / 2);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, MAX_TREE_INST);
  trunkInst.castShadow = true;
  trunkInst.frustumCulled = false;
  trunkInst.count = 0;

  const limbInst = new THREE.InstancedMesh(limbGeo, barkMat, MAX_TREE_INST * 4);
  limbInst.frustumCulled = false;
  limbInst.count = 0;

  const treeAOInst = new THREE.InstancedMesh(aoGeo, aoMat, MAX_TREE_INST);
  treeAOInst.frustumCulled = false;
  treeAOInst.count = 0;
  scene.add(trunkInst, limbInst, treeAOInst);

  const crownOffsets = [
    [0, 5.15, 0, 2.35, 1.55, 2.35],
    [-1.45, 4.45, 0.72, 1.65, 1.25, 1.65],
    [1.42, 4.5, -0.68, 1.68, 1.25, 1.68],
    [0.2, 4.35, 1.48, 1.6, 1.2, 1.6],
    [-0.3, 4.4, -1.45, 1.6, 1.2, 1.6],
  ];
  const leafSprayDirs = [
    [2.1, 4.9, 0, 0.3, 0], [-2.1, 4.9, 0, -0.3, Math.PI],
    [0, 4.9, 2.1, 0.3, Math.PI / 2], [0, 4.9, -2.1, -0.3, -Math.PI / 2],
  ];

  const crownInsts = {};
  const sprayInsts = {};
  const fruitGeos = { apple: createAppleGeo(), pear: createPearGeo(), orange: createOrangeGeo() };
  const fruitMats = {
    apple: new THREE.MeshPhongMaterial({ map: createAppleSkinTexture(), shininess: 82, specular: 0xffecd2, emissive: 0x260604 }),
    pear: new THREE.MeshPhongMaterial({ map: createPearSkinTexture(), shininess: 52, specular: 0xfff2d6, emissive: 0x191f07 }),
    orange: new THREE.MeshPhongMaterial({ map: createOrangePeelTexture(), shininess: 48, specular: 0xffdfb8, emissive: 0x2b1104 }),
  };

  const MAX_VISIBLE_FRUITS_PER_TYPE = 4400;
  const fruitInsts = {};
  for (const type of ['apple', 'pear', 'orange']) {
    const cInst = new THREE.InstancedMesh(crownCoreGeo, foliageMats[type], MAX_TREE_INST * crownOffsets.length);
    cInst.castShadow = true;
    cInst.frustumCulled = false;
    cInst.count = 0;
    crownInsts[type] = cInst;

    const sInst = new THREE.InstancedMesh(leafCardGeo, leafSprayMats[type], MAX_TREE_INST * leafSprayDirs.length);
    sInst.frustumCulled = false;
    sInst.count = 0;
    sprayInsts[type] = sInst;
    scene.add(cInst, sInst);

    const fInst = new THREE.InstancedMesh(fruitGeos[type], fruitMats[type], MAX_VISIBLE_FRUITS_PER_TYPE);
    fInst.count = 0;
    fInst.frustumCulled = false;
    scene.add(fInst);
    fruitInsts[type] = fInst;
  }

  // Distant Forest Horizon LOD (single low-poly canopy mound per cluster up to 540m!)
  const lodGeo = new THREE.SphereGeometry(1.0, 8, 6);
  const lodMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const lodInst = new THREE.InstancedMesh(lodGeo, lodMat, MAX_LOD_INST);
  lodInst.frustumCulled = false;
  lodInst.count = 0;
  scene.add(lodInst);
  const lodColors = { apple: 0x4b6e31, pear: 0x5d7b38, orange: 0x3a6732 };

  const sectorAreaM2 = ((Math.PI * (ORCHARD_OUTER_R * ORCHARD_OUTER_R - ORCHARD_INNER_R * ORCHARD_INNER_R)) / 3) - 2 * ORCHARD_GAP_HALF * (ORCHARD_OUTER_R - ORCHARD_INNER_R);
  const worldStats = {
    orchardAreaMultiplier: 250000,
    vsPrevMultiplier: +(sectorAreaM2 / (Math.PI * 1610 * 1610)).toFixed(1),
    innerGateDistM: ORCHARD_INNER_R,
    orchardOuterRadiusM: ORCHARD_OUTER_R,
    orchardAreaKm2Each: +(sectorAreaM2 / 1e6).toFixed(1),
    estimatedTotalTrees: Math.round(3 * (sectorAreaM2 / (CELL_SIZE * CELL_SIZE)) * 0.94),
    streamedTrees: 0,
    lodCanopies: 0,
  };

  function orchardAt(x, z, margin = 10) {
    for (const o of Object.values(ORCHARDS)) {
      if (orchardSignedMargin(o, x, z) > margin) return o;
    }
    return null;
  }

  const fruitCoordCache = new Map();
  function getFruitCoords(t) {
    let arr = fruitCoordCache.get(t.key);
    if (arr) return arr;
    arr = new Float32Array(t.maxFruits * 3);
    const goldenAngle = 2.399963229728653;
    for (let f = 0; f < t.maxFruits; f++) {
      const u = (f + 0.5) / t.maxFruits;
      const phi = Math.acos(1 - 1.52 * u);
      const theta = f * goldenAngle + t.rot;
      const rJ = hash2D(t.gx, t.gz, 10 + (f % 17)) - 0.5;
      const yJ = hash2D(t.gx, t.gz, 30 + (f % 13)) - 0.5;
      const shellR = (2.15 + (f % 5) * 0.24 + rJ * 0.35) * t.scale;
      arr[f * 3] = t.x + Math.sin(phi) * Math.cos(theta) * shellR;
      arr[f * 3 + 1] = Math.max(t.y + 1.85, t.y + (4.55 + Math.cos(phi) * 1.52 + yJ * 0.28) * t.scale);
      arr[f * 3 + 2] = t.z + Math.sin(phi) * Math.sin(theta) * shellR;
    }
    fruitCoordCache.set(t.key, arr);
    return arr;
  }

  function markTreeChanged(tree, nowTime = 0) {
    if (!tree || !tree.key) return;
    if (tree.remaining >= tree.maxFruits && tree.shakeTimer <= 0 && tree.regrowTimer <= 0) {
      treeStates.delete(tree.key);
      return;
    }
    tree.regrowAt = tree.remaining <= 0 ? nowTime + (tree.regrowTimer || 26) : 0;
    treeStates.set(tree.key, tree);
  }

  function resetTrees() {
    treeStates.clear();
    fruitCoordCache.clear();
    lastTreeStreamX = 1e9;
    lastTreeStreamZ = 1e9;
  }

  let lastTreeStreamX = 1e9;
  let lastTreeStreamZ = 1e9;
  function streamTreesAround(px, pz, nowTime = 0) {
    const sx = Math.round(px / 18) * 18;
    const sz = Math.round(pz / 18) * 18;
    if (sx === lastTreeStreamX && sz === lastTreeStreamZ) return false;
    lastTreeStreamX = sx;
    lastTreeStreamZ = sz;

    trees.length = 0;
    colliders.length = 0;
    for (let i = 0; i < staticColliders.length; i++) colliders.push(staticColliders[i]);

    const cCounts = { apple: 0, pear: 0, orange: 0 };
    const sCounts = { apple: 0, pear: 0, orange: 0 };
    let tIdx = 0;
    let lIdx = 0;
    const tint = new THREE.Color();

    const gxMin = Math.floor((sx - TREE_STREAM_RADIUS) / CELL_SIZE);
    const gxMax = Math.ceil((sx + TREE_STREAM_RADIUS) / CELL_SIZE);
    const gzMin = Math.floor((sz - TREE_STREAM_RADIUS) / CELL_SIZE);
    const gzMax = Math.ceil((sz + TREE_STREAM_RADIUS) / CELL_SIZE);
    const rSq = TREE_STREAM_RADIUS * TREE_STREAM_RADIUS;

    for (let gx = gxMin; gx <= gxMax; gx++) {
      for (let gz = gzMin; gz <= gzMax; gz++) {
        if (tIdx >= MAX_TREE_INST) break;
        const tx = gx * CELL_SIZE + (hash2D(gx, gz, 1) - 0.5) * 3.8;
        const tz = gz * CELL_SIZE + (hash2D(gx, gz, 2) - 0.5) * 3.8;
        const dx = tx - sx;
        const dz = tz - sz;
        if (dx * dx + dz * dz > rSq) continue;

        const isGiant = hash2D(gx, gz, 3) < 0.13;
        const o = orchardAt(tx, tz, isGiant ? 4.2 : 1.5);
        if (!o) continue;
        if (Math.hypot(tx, tz) < 31) continue;
        if (Math.hypot(tx + 11, tz - 20.5) < 9.5 || Math.hypot(tx - 11, tz - 20.5) < 9.5) continue;
        if (isOnPath(tx, tz, isGiant ? 2.6 : 0.8)) continue;

        const key = `${gx},${gz}`;
        const ty = getTerrainHeight(tx, tz);
        const scale = isGiant ? (1.72 + hash2D(gx, gz, 4) * 0.28) : (0.94 + hash2D(gx, gz, 4) * 0.24);
        const rot = hash2D(gx, gz, 5) * Math.PI * 2;
        const maxFruits = isGiant ? 500 : 100;

        let tree = treeStates.get(key);
        if (tree) {
          if (tree.remaining <= 0 && tree.regrowAt > 0 && nowTime >= tree.regrowAt) {
            tree.remaining = maxFruits;
            tree.regrowTimer = 0;
            tree.regrowAt = 0;
            treeStates.delete(key);
          } else {
            tree.x = tx; tree.y = ty; tree.z = tz;
          }
        } else {
          tree = {
            id: tIdx, key, gx, gz, type: o.id,
            x: tx, y: ty, z: tz, scale, rot, isGiant,
            maxFruits, remaining: maxFruits,
            regrowTimer: 0, regrowAt: 0, shakeTimer: 0,
          };
        }
        trees.push(tree);
        if (dx * dx + dz * dz < 68 * 68) {
          colliders.push({ x: tx, z: tz, r: isGiant ? 1.25 : 0.68 });
        }

        // Trunk + AO + 4 limbs
        dummy.position.set(tx, ty - 0.15, tz);
        dummy.rotation.set(0, rot, 0);
        dummy.scale.set(scale * (isGiant ? 1.15 : 1.0), scale, scale * (isGiant ? 1.15 : 1.0));
        dummy.updateMatrix();
        trunkInst.setMatrixAt(tIdx, dummy.matrix);

        const aoSz = scale * (isGiant ? 11.5 : 8.4);
        dummy.position.set(tx, ty + 0.05, tz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(aoSz, 1, aoSz);
        dummy.updateMatrix();
        treeAOInst.setMatrixAt(tIdx, dummy.matrix);

        for (let b = 0; b < 4; b++) {
          const ba = rot + (b / 4) * Math.PI * 2 + 0.35;
          dummy.position.set(tx + Math.cos(ba) * 0.72 * scale, ty + 3.25 * scale, tz + Math.sin(ba) * 0.72 * scale);
          dummy.rotation.set(Math.sin(ba) * 0.62, ba, -Math.cos(ba) * 0.62);
          dummy.scale.setScalar(scale * (isGiant ? 1.12 : 0.92));
          dummy.updateMatrix();
          limbInst.setMatrixAt(lIdx++, dummy.matrix);
        }

        // Foliage crown & leaf sprays
        const cosR = Math.cos(rot), sinR = Math.sin(rot);
        const cInst = crownInsts[o.id];
        const sInst = sprayInsts[o.id];
        let ci = cCounts[o.id];
        let si = sCounts[o.id];
        crownOffsets.forEach(([ox, oy, oz, scx, scy, scz], k) => {
          const rx = ox * cosR - oz * sinR;
          const rz = ox * sinR + oz * cosR;
          dummy.position.set(tx + rx * scale, ty + oy * scale, tz + rz * scale);
          dummy.rotation.set(hash2D(gx, gz, 40 + k) * 0.4, hash2D(gx, gz, 50 + k) * Math.PI * 2, hash2D(gx, gz, 60 + k) * 0.4);
          dummy.scale.set(scx * scale, scy * scale, scz * scale);
          dummy.updateMatrix();
          cInst.setMatrixAt(ci, dummy.matrix);
          const lum = (k === 0 ? 1.0 : 0.78 + hash2D(gx, gz, 70 + k) * 0.14) * (isGiant ? 0.94 : 1.0);
          tint.setRGB(lum, lum * 1.01, lum * 0.96);
          cInst.setColorAt(ci, tint);
          ci++;
        });
        cCounts[o.id] = ci;

        leafSprayDirs.forEach(([ox, oy, oz, rx, ry], k) => {
          const wx = ox * cosR - oz * sinR;
          const wz = ox * sinR + oz * cosR;
          dummy.position.set(tx + wx * scale, ty + oy * scale, tz + wz * scale);
          dummy.rotation.set(rx, ry + rot, (hash2D(gx, gz, 80 + k) - 0.5) * 0.4);
          dummy.scale.setScalar(scale * (isGiant ? 1.3 : 1.05));
          dummy.updateMatrix();
          sInst.setMatrixAt(si++, dummy.matrix);
        });
        sCounts[o.id] = si;

        tIdx++;
      }
    }

    trunkInst.count = tIdx;
    limbInst.count = lIdx;
    treeAOInst.count = tIdx;
    trunkInst.instanceMatrix.needsUpdate = true;
    limbInst.instanceMatrix.needsUpdate = true;
    treeAOInst.instanceMatrix.needsUpdate = true;

    for (const type of ['apple', 'pear', 'orange']) {
      crownInsts[type].count = cCounts[type];
      crownInsts[type].instanceMatrix.needsUpdate = true;
      if (crownInsts[type].instanceColor) crownInsts[type].instanceColor.needsUpdate = true;
      sprayInsts[type].count = sCounts[type];
      sprayInsts[type].instanceMatrix.needsUpdate = true;
    }

    // Distant Horizon Forest Canopy Ring (170m to 540m — endless orchard vistas!)
    let li = 0;
    const lgxMin = Math.floor((sx - LOD_STREAM_RADIUS) / LOD_STEP);
    const lgxMax = Math.ceil((sx + LOD_STREAM_RADIUS) / LOD_STEP);
    const lgzMin = Math.floor((sz - LOD_STREAM_RADIUS) / LOD_STEP);
    const lgzMax = Math.ceil((sz + LOD_STREAM_RADIUS) / LOD_STEP);
    const innerSq = (TREE_STREAM_RADIUS - 14) * (TREE_STREAM_RADIUS - 14);
    const outerSq = LOD_STREAM_RADIUS * LOD_STREAM_RADIUS;
    const lCol = new THREE.Color();

    for (let lx = lgxMin; lx <= lgxMax; lx++) {
      for (let lz = lgzMin; lz <= lgzMax; lz++) {
        if (li >= MAX_LOD_INST) break;
        const cx = lx * LOD_STEP + (hash2D(lx, lz, 91) - 0.5) * 6.0;
        const cz = lz * LOD_STEP + (hash2D(lx, lz, 92) - 0.5) * 6.0;
        const dSq = (cx - sx) * (cx - sx) + (cz - sz) * (cz - sz);
        if (dSq < innerSq || dSq > outerSq) continue;
        const o = orchardAt(cx, cz, 8);
        if (!o) continue;
        if (isOnPath(cx, cz, 6.0)) continue;
        const cy = getTerrainHeight(cx, cz);
        const s = 6.2 + hash2D(lx, lz, 93) * 3.8;
        dummy.position.set(cx, cy + s * 0.65 + 1.5, cz);
        dummy.rotation.set(0, hash2D(lx, lz, 94) * Math.PI, 0);
        dummy.scale.set(s * 1.15, s * 0.72, s * 1.15);
        dummy.updateMatrix();
        lodInst.setMatrixAt(li, dummy.matrix);
        const shade = 0.86 + hash2D(lx, lz, 95) * 0.24;
        lCol.setHex(lodColors[o.id]).multiplyScalar(shade);
        lodInst.setColorAt(li, lCol);
        li++;
      }
    }
    lodInst.count = li;
    lodInst.instanceMatrix.needsUpdate = true;
    if (lodInst.instanceColor) lodInst.instanceColor.needsUpdate = true;

    worldStats.streamedTrees = tIdx;
    worldStats.lodCanopies = li;
    return true;
  }

  // Fast Proximity-Streamed Fruit Instance Sync:
  // Every tree within 72m renders ALL 100 (normal) or ALL 500 (giant) remaining fruits!
  const fDummy = new THREE.Object3D();
  function syncNearbyFruits(px, pz) {
    const counts = { apple: 0, pear: 0, orange: 0 };
    const nearby = [];
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (t.remaining <= 0) continue;
      const d = Math.hypot(t.x - px, t.z - pz);
      if (d < 72) nearby.push({ t, d });
    }
    nearby.sort((a, b) => a.d - b.d);

    const keepKeys = new Set();
    for (let i = 0; i < nearby.length; i++) {
      const { t } = nearby[i];
      keepKeys.add(t.key);
      const inst = fruitInsts[t.type];
      let c = counts[t.type];
      const coords = getFruitCoords(t);
      const shakeOff = t.shakeTimer > 0 ? Math.sin(t.shakeTimer * 32) * 0.14 * t.shakeTimer : 0;
      const sc = t.isGiant ? 1.08 : 1.0;

      for (let f = 0; f < t.remaining; f++) {
        if (c >= MAX_VISIBLE_FRUITS_PER_TYPE) break;
        const idx = f * 3;
        fDummy.position.set(coords[idx] + shakeOff, coords[idx + 1], coords[idx + 2]);
        fDummy.rotation.set(0, f * 0.7, 0);
        fDummy.scale.setScalar(sc);
        fDummy.updateMatrix();
        inst.setMatrixAt(c, fDummy.matrix);
        c++;
      }
      counts[t.type] = c;
    }

    if (fruitCoordCache.size > 120) {
      for (const k of fruitCoordCache.keys()) {
        if (!keepKeys.has(k)) fruitCoordCache.delete(k);
      }
    }

    for (const type of ['apple', 'pear', 'orange']) {
      fruitInsts[type].count = counts[type];
      fruitInsts[type].instanceMatrix.needsUpdate = true;
    }
  }

  // 12. Scenic Cypress/Pine Grove framing the village valley base avenues
  const pinePositions = [];
  for (let i = 0; i < 96; i++) {
    const rayAng = DIVIDER_ANGLES[i % 3];
    const t = 44 + (Math.floor(i / 3) % 16) * 28 + rand() * 12;
    const side = (i % 2 === 0 ? 1 : -1) * (7.5 + rand() * 2.2);
    const px = Math.cos(rayAng) * t - Math.sin(rayAng) * side;
    const pz = Math.sin(rayAng) * t + Math.cos(rayAng) * side;
    if (Math.hypot(px - POND_POS.x, pz - POND_POS.z) < POND_POS.r + 16) continue;
    pinePositions.push({ x: px, y: getTerrainHeight(px, pz), z: pz, s: 1.05 + rand() * 0.55 });
  }
  const pTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.44, 3.6, 7), barkMat, pinePositions.length);
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x223822 });
  const pC1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 6.2, 7), pineMat, pinePositions.length);
  const pC2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.65, 5.0, 7), new THREE.MeshLambertMaterial({ color: 0x2c4728 }), pinePositions.length);
  pinePositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 1.8 * p.s, p.z); dummy.rotation.set(0, idx, 0); dummy.scale.setScalar(p.s); dummy.updateMatrix();
    pTrunk.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(p.x, p.y + 5.2 * p.s, p.z); dummy.updateMatrix(); pC1.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(p.x, p.y + 8.0 * p.s, p.z); dummy.updateMatrix(); pC2.setMatrixAt(idx, dummy.matrix);
  });
  pTrunk.instanceMatrix.needsUpdate = pC1.instanceMatrix.needsUpdate = pC2.instanceMatrix.needsUpdate = true;
  scene.add(pTrunk, pC1, pC2);

  // 13. Local Recentered Flora Pools (Grass, Wildflowers, Bushes, Pebbles, Fallen Fruit!)
  const grassCardMat = applyWindSway(new THREE.MeshLambertMaterial({
    map: createGrassCardTexture(),
    alphaTest: 0.35,
    side: THREE.DoubleSide,
  }), 0.14, 1.85, 0.36);
  const grassGeo = new THREE.PlaneGeometry(1.15, 0.72);
  const MAX_GRASS_TUFTS = 640;
  const grassInst = new THREE.InstancedMesh(grassGeo, grassCardMat, MAX_GRASS_TUFTS * 2);
  grassInst.frustumCulled = false;
  grassInst.count = 0;
  scene.add(grassInst);

  const bushGeo = new THREE.SphereGeometry(0.82, 9, 7);
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x3b5927 });
  const MAX_BUSHES = 135;
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, MAX_BUSHES);
  bushInst.frustumCulled = false;
  bushInst.count = 0;

  const pebbleGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const pebbleMat = new THREE.MeshLambertMaterial({ color: 0x6f6a60 });
  const MAX_PEBBLES = 180;
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, MAX_PEBBLES);
  pebbleInst.frustumCulled = false;
  pebbleInst.count = 0;

  const fallenGeo = new THREE.SphereGeometry(0.16, 6, 5);
  const fallenMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const MAX_FALLEN = 220;
  const fallenInst = new THREE.InstancedMesh(fallenGeo, fallenMat, MAX_FALLEN);
  fallenInst.frustumCulled = false;
  fallenInst.count = 0;
  const fallenColors = { apple: 0x991c18, pear: 0x829132, orange: 0xcc5f14 };
  const fColor = new THREE.Color();
  scene.add(bushInst, pebbleInst, fallenInst);

  let lastFloraCX = 1e9;
  let lastFloraCZ = 1e9;
  function updateLocalFlora(px, pz) {
    const sx = Math.round(px / 44) * 44;
    const sz = Math.round(pz / 44) * 44;
    if (sx === lastFloraCX && sz === lastFloraCZ) return;
    lastFloraCX = sx;
    lastFloraCZ = sz;

    const G_STEP = 8.5;
    let gi = 0;
    const gHalf = 108;
    const gx0 = Math.floor((sx - gHalf) / G_STEP);
    const gx1 = Math.ceil((sx + gHalf) / G_STEP);
    const gz0 = Math.floor((sz - gHalf) / G_STEP);
    const gz1 = Math.ceil((sz + gHalf) / G_STEP);
    for (let x = gx0; x <= gx1 && gi < MAX_GRASS_TUFTS * 2; x++) {
      for (let z = gz0; z <= gz1 && gi < MAX_GRASS_TUFTS * 2; z++) {
        if (hash2D(x, z, 201) > 0.72) continue;
        const wx = x * G_STEP + (hash2D(x, z, 202) - 0.5) * 6.5;
        const wz = z * G_STEP + (hash2D(x, z, 203) - 0.5) * 6.5;
        if (isOnPath(wx, wz, 0.8) || Math.hypot(wx - POND_POS.x, wz - POND_POS.z) < POND_POS.r + 3) continue;
        const wy = getTerrainHeight(wx, wz);
        const sc = 0.75 + hash2D(x, z, 204) * 0.72;
        const rr = hash2D(x, z, 205) * Math.PI;
        for (let k = 0; k < 2; k++) {
          dummy.position.set(wx, wy + 0.28 * sc, wz);
          dummy.rotation.set(0, rr + k * (Math.PI / 2), 0);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          grassInst.setMatrixAt(gi++, dummy.matrix);
        }
      }
    }
    grassInst.count = gi;
    grassInst.instanceMatrix.needsUpdate = true;

    let fi = 0;
    for (let i = 0; i < flCount; i++) {
      const a = hash2D(sx, sz, 300 + i) * Math.PI * 2;
      const rr = 6 + Math.sqrt(hash2D(sx, sz, 700 + i)) * 125;
      const fx = sx + Math.cos(a) * rr;
      const fz = sz + Math.sin(a) * rr;
      if (isOnPath(fx, fz, 1.0) || Math.hypot(fx - POND_POS.x, fz - POND_POS.z) < POND_POS.r + 3) continue;
      flDummy.position.set(fx, getTerrainHeight(fx, fz) + 0.16, fz);
      flDummy.scale.set(1.0 + hash2D(sx, sz, 1100 + i) * 0.6, 0.65, 1.0 + hash2D(sx, sz, 1100 + i) * 0.6);
      flDummy.updateMatrix();
      flInst.setMatrixAt(fi++, flDummy.matrix);
    }
    flInst.count = fi;
    flInst.instanceMatrix.needsUpdate = true;

    let pi = 0;
    for (let i = 0; i < MAX_PEBBLES; i++) {
      const a = hash2D(sx, sz, 1500 + i) * Math.PI * 2;
      const rr = 5 + Math.sqrt(hash2D(sx, sz, 1700 + i)) * 115;
      const x = sx + Math.cos(a) * rr;
      const z = sz + Math.sin(a) * rr;
      if (Math.hypot(x, z) < 25) continue;
      const s = 0.55 + hash2D(sx, sz, 1900 + i) * 1.15;
      dummy.position.set(x, getTerrainHeight(x, z) + 0.08 * s, z);
      dummy.rotation.set(i, i * 1.3, i * 0.7);
      dummy.scale.set(s * 1.3, s * 0.55, s);
      dummy.updateMatrix();
      pebbleInst.setMatrixAt(pi++, dummy.matrix);
    }
    pebbleInst.count = pi;
    pebbleInst.instanceMatrix.needsUpdate = true;

    let bi = 0;
    let fai = 0;
    if (trees.length > 0) {
      for (let i = 0; i < MAX_BUSHES; i++) {
        const sp = trees[(i * 7) % trees.length];
        const ang = hash2D(sp.gx, sp.gz, 2100 + i) * Math.PI * 2;
        const rad = 2.6 + hash2D(sp.gx, sp.gz, 2200 + i) * 3.8;
        const bx = sp.x + Math.cos(ang) * rad;
        const bz = sp.z + Math.sin(ang) * rad;
        if (isOnPath(bx, bz, 1.5)) continue;
        const s = 0.65 + hash2D(sp.gx, sp.gz, 2300 + i) * 0.65;
        dummy.position.set(bx, getTerrainHeight(bx, bz) + 0.34 * s, bz);
        dummy.rotation.set(0, hash2D(sp.gx, sp.gz, 2400 + i) * 3, 0);
        dummy.scale.set(s * 1.25, s * 0.72, s * 1.15);
        dummy.updateMatrix();
        bushInst.setMatrixAt(bi++, dummy.matrix);
      }
      for (let i = 0; i < MAX_FALLEN; i++) {
        const sp = trees[(i * 11) % trees.length];
        const a = hash2D(sp.gx, sp.gz, 2500 + i) * Math.PI * 2;
        const rr = 1.2 + hash2D(sp.gx, sp.gz, 2600 + i) * 3.4 * sp.scale;
        const fx = sp.x + Math.cos(a) * rr;
        const fz = sp.z + Math.sin(a) * rr;
        dummy.position.set(fx, getTerrainHeight(fx, fz) + 0.1, fz);
        dummy.rotation.set(0, i * 0.8, 0);
        dummy.scale.set(1.0, 0.78, 1.0);
        dummy.updateMatrix();
        fallenInst.setMatrixAt(fai, dummy.matrix);
        fColor.setHex(fallenColors[sp.type] || 0x991c18);
        fallenInst.setColorAt(fai, fColor);
        fai++;
      }
    }
    bushInst.count = bi;
    fallenInst.count = fai;
    bushInst.instanceMatrix.needsUpdate = true;
    fallenInst.instanceMatrix.needsUpdate = true;
    if (fallenInst.instanceColor) fallenInst.instanceColor.needsUpdate = true;
  }

  // 14. Grazing Sheep (Village meadow) + Butterflies + Clouds (player-centered!) + Birds + Dust Motes
  const woolMat = new THREE.MeshStandardMaterial({ color: 0xddd7c8, roughness: 0.95 });
  const sheepFaceMat = new THREE.MeshStandardMaterial({ color: 0x3b352f, roughness: 0.85 });
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const bodyS = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.56, 8, 14), woolMat);
    bodyS.rotation.x = Math.PI / 2; bodyS.position.y = 0.66; bodyS.castShadow = true; g.add(bodyS);
    const headS = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), sheepFaceMat);
    headS.scale.set(0.85, 0.85, 1.2); headS.position.set(0, 0.8, 0.62); g.add(headS);
    [-0.22, 0.22].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 6, 8), sheepFaceMat);
      ear.rotation.z = ex < 0 ? 0.95 : -0.95;
      ear.position.set(ex, 0.84, 0.56); g.add(ear);
    });
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), woolMat);
    tail.position.set(0, 0.68, -0.58); g.add(tail);
    [[-0.2, 0.28], [0.2, 0.28], [-0.2, -0.28], [0.2, -0.28]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.52, 8), sheepFaceMat);
      leg.position.set(lx, 0.26, lz); g.add(leg);
    });
    const ang = (i / 12) * Math.PI * 2;
    const rad = 54 + rand() * 58;
    const sx = Math.cos(ang) * rad;
    const sz = 68 + Math.sin(ang) * 42;
    g.position.set(sx, getTerrainHeight(sx, sz), sz);
    scene.add(g);
    animated.sheep.push({ group: g, homeX: sx, homeZ: sz, angle: rand() * 6.28, phase: rand() * 6.28 });
  }

  // Fluttering Golden-Hour Meadow Butterflies (follow player smoothly across the 12.8 km map!)
  const bfColors = [0xf5c869, 0x9fd0e8, 0xf29f6d, 0xeee4d2];
  const bfWingGeo = new THREE.PlaneGeometry(0.19, 0.14);
  for (let i = 0; i < 18; i++) {
    const bfMat = new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide });
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(bfWingGeo, bfMat); lw.position.x = -0.095;
    const rw = new THREE.Mesh(bfWingGeo, bfMat); rw.position.x = 0.095;
    bg.add(lw, rw);
    const a = rand() * Math.PI * 2;
    const rr = 12 + rand() * 75;
    const bx = Math.cos(a) * rr;
    const bz = Math.sin(a) * rr;
    scene.add(bg);
    animated.butterflies.push({
      group: bg, lw, rw,
      ox: bx, oz: bz, cx: bx, cz: bz,
      baseY: getTerrainHeight(bx, bz) + 1.5 + rand() * 2.2,
      rad: 3.5 + rand() * 6.5,
      speed: 0.75 + rand() * 0.65,
      phase: rand() * 6.28,
    });
  }

  // Soft wispy sunlit clouds anchored to cloudsGroup (moves with player so sky stays infinite!)
  const cloudTex = createSoftCloudTexture();
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.72, depthWrite: false }));
    const a = (i / 24) * Math.PI * 2;
    const r = 420 + rand() * 580;
    const w = 130 + rand() * 110;
    sp.scale.set(w, w * 0.44, 1);
    sp.position.set(Math.cos(a) * r, 145 + rand() * 85, Math.sin(a) * r);
    cloudsGroup.add(sp);
    animated.clouds.push({ sprite: sp, speed: 0.003 + rand() * 0.003, angle: a, rad: r });
  }

  // Soaring evening birds (recenter lazily with player)
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e242c, side: THREE.DoubleSide });
  for (let i = 0; i < 22; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), birdMat);
    lw.position.x = -0.26;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), birdMat);
    rw.position.x = 0.26;
    bg.add(lw, rw);
    scene.add(bg);
    const ox = (rand() - 0.5) * 180;
    const oz = (rand() - 0.5) * 180;
    animated.birds.push({
      group: bg, lw, rw, ox, oz, cx: ox, cz: oz,
      rad: 26 + rand() * 45, y: 26 + rand() * 26,
      speed: 0.22 + rand() * 0.16, phase: rand() * 6.28,
    });
  }

  // Sunlit atmospheric dust motes / evening fireflies (recentered around player!)
  const ffCount = 240;
  const ffPos = new Float32Array(ffCount * 3);
  const ffBase = [];
  for (let i = 0; i < ffCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 6 + rand() * 95;
    const ox = Math.cos(a) * r;
    const oz = Math.sin(a) * r;
    const yOff = 1.2 + rand() * 6.5;
    const y = getTerrainHeight(ox, oz) + yOff;
    ffPos[i * 3] = ox; ffPos[i * 3 + 1] = y; ffPos[i * 3 + 2] = oz;
    ffBase.push({ ox, oz, yOff, x: ox, y, z: oz, ph: rand() * 6.28 });
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    size: 0.45,
    map: createSoftParticleTexture(),
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffd596,
  });
  const ffPoints = new THREE.Points(ffGeo, ffMat);
  ffPoints.frustumCulled = false;
  scene.add(ffPoints);
  animated.fireflies = { points: ffPoints, base: ffBase };

  let lastAmbientX = 1e9;
  let lastAmbientZ = 1e9;
  function updateStreaming(px, pz, nowTime = 0) {
    updateLocalTerrain(px, pz);
    const treesUpdated = streamTreesAround(px, pz, nowTime);
    updateNearbyWalls(px, pz);
    updateLocalFlora(px, pz);

    if (Math.hypot(px - lastAmbientX, pz - lastAmbientZ) > 55) {
      lastAmbientX = px;
      lastAmbientZ = pz;
      for (const b of animated.butterflies) {
        b.cx = px + b.ox;
        b.cz = pz + b.oz;
        b.baseY = getTerrainHeight(b.cx, b.cz) + 1.6 + (b.phase % 2.1);
      }
      for (const b of animated.birds) {
        b.cx = px + b.ox;
        b.cz = pz + b.oz;
      }
      for (const f of ffBase) {
        f.x = px + f.ox;
        f.z = pz + f.oz;
        f.y = getTerrainHeight(f.x, f.z) + f.yOff;
      }
    }
    return treesUpdated;
  }

  // Initial stream centered on Village spawn so Main Menu sunset orbit looks lush immediately!
  updateStreaming(0, 14, 0);
  syncNearbyFruits(0, 14);

  return {
    trees,
    colliders,
    staticColliders,
    gateBarriers,
    gateVisuals,
    syncNearbyFruits,
    updateStreaming,
    markTreeChanged,
    resetTrees,
    worldStats,
    materials: {
      terrainMat,
      plazaMat,
      barkMat,
      woodMat,
      darkWoodMat,
      stoneMat,
      roofMat,
      slateRoofMat,
      fruitMats,
    },
    animated,
  };
}
