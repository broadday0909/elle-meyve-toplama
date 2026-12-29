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

export const WORLD_SIZE = 720;
export const WORLD_HALF = WORLD_SIZE / 2;
export const PLAY_RADIUS = 292;

export const MARKET_POS = new THREE.Vector3(-14.5, 0, -9.5);
export const WORKSHOP_POS = new THREE.Vector3(14.5, 0, -9.5);
export const FOUNTAIN_POS = new THREE.Vector3(0, 0, 5.5);
export const VEHICLE_SPAWN = new THREE.Vector3(9.5, 0, 6.2);
export const POND_POS = { x: 0, z: 112, r: 40 };
export const WATER_LEVEL = -0.38;

// Closer, interconnected walkable/drivable orchards forming a scenic estate loop!
// Elma <-> Village <-> Portakal, plus direct scenic lanes Elma <-> Armut <-> Portakal!
export const ORCHARDS = {
  apple: {
    id: 'apple',
    name: 'Elma Bahçesi',
    x: -108,
    z: -22,
    r: 72,
    gateFromVillage: { x: -36, z: -12 },
    accent: 0x992420,
  },
  pear: {
    id: 'pear',
    name: 'Armut Bahçesi',
    x: 0,
    z: -138,
    r: 72,
    gateFromVillage: { x: 0, z: -66 },
    accent: 0x6c8028,
  },
  orange: {
    id: 'orange',
    name: 'Portakal Bahçesi',
    x: 108,
    z: -22,
    r: 72,
    gateFromVillage: { x: 36, z: -12 },
    accent: 0xc25b14,
  },
};

export const FRUIT_DEFS = {
  apple: { id: 'apple', name: 'Elma', value: 2, color: 0xa61c1c, radius: 0.24 },
  pear: { id: 'pear', name: 'Armut', value: 5, color: 0x8d9b34, radius: 0.23 },
  orange: { id: 'orange', name: 'Portakal', value: 11, color: 0xd96614, radius: 0.25 },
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

// Distance from point (x, z) to line segment (ax, az) -> (bx, bz)
function distToSegment(x, z, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const wx = x - ax, wz = z - az;
  const lenSq = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  return Math.hypot(x - (ax + t * vx), z - (az + t * vz));
}

// Scenic interconnected estate road network connecting village and all 3 orchards directly!
export const ROAD_SEGMENTS = [
  // Village -> Elma orchard core
  [0, 0, -108, -22],
  // Village -> Armut orchard core
  [0, 0, 0, -138],
  // Village -> Portakal orchard core
  [0, 0, 108, -22],
  // Direct scenic lane: Elma <-> Armut!
  [-108, -22, 0, -138],
  // Direct scenic lane: Armut <-> Portakal!
  [0, -138, 108, -22],
  // Village -> Southern Pond
  [0, 6, 0, 76],
  // Scenic southern lakeside loop connecting Elma <-> Pond <-> Portakal
  [-108, -22, -62, 76],
  [-62, 76, 0, 76],
  [0, 76, 62, 76],
  [62, 76, 108, -22],
];

export function isOnPath(x, z, pad = 0) {
  if (Math.hypot(x, z) < 23 + pad) return true;
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    if (distToSegment(x, z, ax, az, bx, bz) < 4.6 + pad) return true;
  }
  return false;
}

function getPathBlend(x, z, noise = 0) {
  let minD = Math.max(0, Math.hypot(x, z) - 22.5);
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz) - 4.0;
    if (d < minD) minD = d;
  }
  return 1.0 - smoothstep(-0.6, 5.2, minD + noise * 2.4);
}

export function getTerrainHeight(x, z) {
  const distCenter = Math.hypot(x, z);
  const plazaBlend = smoothstep(26, 52, distCenter);

  let h =
    Math.sin(x * 0.013) * Math.cos(z * 0.0125) * 3.1 +
    Math.sin(x * 0.031 + 0.8) * Math.sin(z * 0.028 - 0.5) * 1.1;
  h *= plazaBlend;

  // Gentle flattening along road corridors for buttery-smooth vehicle driving
  let roadFlat = 1.0;
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    if (d < 12) roadFlat = Math.min(roadFlat, smoothstep(4.2, 12, d) * 0.65 + 0.35);
  }
  h *= roadFlat;

  // Pond depression
  const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
  if (distPond < POND_POS.r + 20) {
    const t = 1 - smoothstep(POND_POS.r - 6, POND_POS.r + 18, distPond);
    h = h * (1 - t) - 2.6 * t;
  }

  // Realistic rolling valley perimeter hills
  if (distCenter > PLAY_RADIUS - 14) {
    const rimT = smoothstep(PLAY_RADIUS - 14, PLAY_RADIUS + 68, distCenter);
    const ang = Math.atan2(z, x);
    const ridge =
      0.72 +
      0.22 * Math.sin(ang * 5.0 + 0.5) +
      0.16 * Math.sin(ang * 9.0 - 0.8) +
      0.1 * Math.cos(ang * 13.0 + 0.3);
    h = h * (1 - rimT * 0.3) + rimT * 46 * ridge;
  }

  return h;
}

export function getZoneName(x, z) {
  if (Math.hypot(x, z) < 28) return 'Köy Meydanı';
  if (Math.hypot(x - POND_POS.x, z - POND_POS.z) < POND_POS.r + 14) return 'Göl Kenarı';
  if (Math.hypot(x - ORCHARDS.apple.x, z - ORCHARDS.apple.z) < ORCHARDS.apple.r + 6) return 'Elma Bahçesi';
  if (Math.hypot(x - ORCHARDS.pear.x, z - ORCHARDS.pear.z) < ORCHARDS.pear.r + 6) return 'Armut Bahçesi';
  if (Math.hypot(x - ORCHARDS.orange.x, z - ORCHARDS.orange.z) < ORCHARDS.orange.r + 6) return 'Portakal Bahçesi';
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
  const trees = []; // Every fruit tree: normal (100 fruits) or giant (500 fruits)
  const gateBarriers = { pear: [], orange: [] };
  const gateVisuals = { pear: [], orange: [] };
  const animated = {
    waterMat: null,
    waterfallTex: null,
    windmillBlades: [],
    clouds: [],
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

  // 2. High-Detail Natural Terrain Mesh with Noise-Blended Splatting & Height Fog!
  const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 128, 128);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color();
  const cDirt = new THREE.Color();
  const cShore = new THREE.Color(0.45, 0.39, 0.28);
  const cHill = new THREE.Color();
  const cOut = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const distPond = Math.hypot(x - POND_POS.x, z - POND_POS.z);
    const distC = Math.hypot(x, z);
    const n1 = Math.sin(x * 0.045) * Math.cos(z * 0.045);
    const n2 = Math.sin((x + z) * 0.022 + 0.7) * Math.cos((x - z) * 0.031);
    const n = (n1 * 0.6 + n2 * 0.4);

    // Base Anatolian olive meadow
    cGrass.setRGB(0.37 + n * 0.055, 0.46 + n * 0.055, 0.24 + n * 0.035);
    // Warm compacted limestone dirt road
    cDirt.setRGB(0.56 + n * 0.045, 0.46 + n * 0.035, 0.33 + n * 0.025);

    const pathW = getPathBlend(x, z, n);
    cOut.copy(cGrass).lerp(cDirt, pathW);

    // Wet shoreline gravel & mossy blend near pond
    const shoreW = 1.0 - smoothstep(POND_POS.r - 1.5, POND_POS.r + 7.5, distPond + n * 2.0);
    cOut.lerp(cShore, shoreW);

    // Distant rocky wooded ridges
    const hillW = smoothstep(PLAY_RADIUS - 12, PLAY_RADIUS + 42, distC);
    const rockHint = smoothstep(14, 34, y);
    cHill.setRGB(0.32 + n * 0.04 + rockHint * 0.14, 0.37 + n * 0.04 + rockHint * 0.09, 0.25 + n * 0.03 + rockHint * 0.11);
    cOut.lerp(cHill, hillW);

    colors[i * 3] = cOut.r;
    colors[i * 3 + 1] = cOut.g;
    colors[i * 3 + 2] = cOut.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = applyHeightFog(new THREE.MeshStandardMaterial({
    map: grassTex,
    normalMap: createNormalFromTexture(grassTex, 1.5),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.94,
    metalness: 0.0,
    vertexColors: true,
  }), 0xcf936e, 0.0024);
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 3. Courtyard Cobblestones (PBR Normal + Roughness!) + Dressed Stone Curb + Lantern Posts + Props
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(24, 48),
    new THREE.MeshStandardMaterial({
      map: cobbleTex,
      normalMap: createNormalFromTexture(cobbleTex, 2.5),
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: createRoughnessFromTexture(cobbleTex, 0.55, 0.94),
      roughness: 0.88,
      metalness: 0.05,
    })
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

  // Natural Meadow Wildflowers (instanced swaying cream, buttercup & lavender blossoms)
  const flGeo = new THREE.SphereGeometry(0.16, 6, 5);
  const flMat = applyWindSway(new THREE.MeshLambertMaterial({ color: 0xffffff }), 0.08, 1.9, 0.2);
  const flColors = [0xf4ecd0, 0xe8c45e, 0xc3b4dc, 0xe8a490];
  const flCount = 380;
  const flInst = new THREE.InstancedMesh(flGeo, flMat, flCount);
  const flDummy = new THREE.Object3D();
  const flCol = new THREE.Color();
  for (let i = 0; i < flCount; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 26 + rand() * (PLAY_RADIUS - 38);
    const fx = Math.cos(a) * rr;
    const fz = Math.sin(a) * rr;
    if (isOnPath(fx, fz, 0.8) || Math.hypot(fx - POND_POS.x, fz - POND_POS.z) < POND_POS.r + 3) {
      flDummy.scale.setScalar(0);
    } else {
      flDummy.position.set(fx, getTerrainHeight(fx, fz) + 0.16, fz);
      flDummy.scale.set(1.0 + rand() * 0.6, 0.65, 1.0 + rand() * 0.6);
    }
    flDummy.updateMatrix();
    flInst.setMatrixAt(i, flDummy.matrix);
    flCol.setHex(flColors[i % flColors.length]);
    flInst.setColorAt(i, flCol);
  }
  flInst.instanceMatrix.needsUpdate = true;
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
    colliders.push({ x: FOUNTAIN_POS.x, z: FOUNTAIN_POS.z, r: 2.75 });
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
    colliders.push({ x: MARKET_POS.x, z: MARKET_POS.z, r: 3.4 });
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
    colliders.push({ x: WORKSHOP_POS.x, z: WORKSHOP_POS.z, r: 3.4 });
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
    colliders.push({ x, z, r: 4.9 });
  }
  buildCottage(-24, 15, 0.65);
  buildCottage(24, 15, -0.65);

  // Scenic Stone Windmill overlooking the orchards
  {
    const wx = -44, wz = -62;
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
    colliders.push({ x: wx, z: wz, r: 3.6 });
  }

  // 9. Stone Estate Archways & Wrought-Iron Stage Gates (NO GARDEN SIGNBOARDS!)
  // Gates guard Armut Bahçesi (until Stage 1 Elma cleared) & Portakal Bahçesi (until Stage 2 Armut cleared)
  function buildArchGate(x, z, yaw, lockedKey = null) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;

    [-4.6, 4.6].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 4.6, 12), stoneMat);
      pillar.position.set(px, 2.3, 0); pillar.castShadow = true; pillar.receiveShadow = true; g.add(pillar);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.78, 0.35, 12), stoneMat);
      cap.position.set(px, 4.72, 0); g.add(cap);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd28a }));
      lantern.position.set(px, 5.1, 0); g.add(lantern);
      const lw = new THREE.Vector3(px, 5.1, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(x, y, z));
      addLanternHalo(lw.x, lw.y, lw.z, 2.6);
    });

    // Overhead timber lintel beam (clean rustic architecture, zero text signboard!)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 10.2, 10), darkWoodMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, 4.45, 0); beam.castShadow = true; g.add(beam);

    if (lockedKey) {
      // Swinging double wrought-iron estate gate leaves
      const leftLeaf = new THREE.Group();
      leftLeaf.position.set(-4.0, 0, 0);
      const rightLeaf = new THREE.Group();
      rightLeaf.position.set(4.0, 0, 0);

      const makeLeaf = (dir) => {
        const leaf = new THREE.Group();
        [0.45, 1.55, 2.55].forEach((ry) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.1, 0.08), ironMat);
          bar.position.set(dir * 1.95, ry, 0); leaf.add(bar);
        });
        for (let i = 0; i <= 8; i++) {
          const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.75, 6), ironMat);
          picket.position.set(dir * (0.2 + i * 0.45), 1.45, 0); leaf.add(picket);
        }
        return leaf;
      };
      leftLeaf.add(makeLeaf(1));
      rightLeaf.add(makeLeaf(-1));
      g.add(leftLeaf, rightLeaf);

      gateVisuals[lockedKey].push({ leftLeaf, rightLeaf, openProgress: 0 });
      gateBarriers[lockedKey].push({ x, z, r: 4.8 });
    }

    scene.add(g);
    const pL = new THREE.Vector3(-4.6, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(x, 0, z));
    const pR = new THREE.Vector3(4.6, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(x, 0, z));
    colliders.push({ x: pL.x, z: pL.z, r: 0.9 }, { x: pR.x, z: pR.z, r: 0.9 });
  }

  // Open archway into Elma Bahçesi
  buildArchGate(-35, -7, Math.atan2(108, 22) - Math.PI / 2, null);
  // Stage-gated entrances into Armut Bahçesi (both from Village & from Elma lane!)
  buildArchGate(0, -64, 0, 'pear');
  buildArchGate(-54, -80, Math.atan2(116, 108), 'pear');
  // Stage-gated entrances into Portakal Bahçesi (from Village, from Armut lane, & from lakeside loop!)
  buildArchGate(35, -7, Math.atan2(-108, 22) + Math.PI / 2, 'orange');
  buildArchGate(54, -80, -Math.atan2(116, 108), 'orange');
  buildArchGate(78, 42, 0.72, 'orange');

  // 10. Continuous Rustic Dry-Stone Boundary Walls framing orchard meadows with clean open gaps along roads
  const wallPostGeo = new THREE.BoxGeometry(5.08, 1.08, 0.56);
  const wallTransforms = [];
  Object.values(ORCHARDS).forEach((o) => {
    const segs = 92;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wx = o.x + Math.cos(a) * o.r;
      const wz = o.z + Math.sin(a) * o.r;
      if (isOnPath(wx, wz, 2.8)) continue;
      wallTransforms.push({ x: wx, y: getTerrainHeight(wx, wz) + 0.48, z: wz, ry: -a + Math.PI / 2 });
    }
  });
  const wallInst = new THREE.InstancedMesh(wallPostGeo, stoneMat, wallTransforms.length);
  wallInst.castShadow = true;
  wallInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  wallTransforms.forEach((w, idx) => {
    dummy.position.set(w.x, w.y, w.z);
    dummy.rotation.set(0, w.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    wallInst.setMatrixAt(idx, dummy.matrix);
  });
  wallInst.instanceMatrix.needsUpdate = true;
  scene.add(wallInst);

  // 11. REALISTIC ORCHARD TREES — Normal Trees (100 Fruits Each) & Giant Ancient Trees (500 Fruits Each)!
  // Each orchard: 108 Normal Trees (10,800 fruits) + 16 Giant Ancient Trees (8,000 fruits) = 18,800 fruits/orchard!
  const trunkGeo = createGnarledTrunkGeo();
  const limbGeo = new THREE.CylinderGeometry(0.08, 0.17, 2.35, 7);
  const crownCoreGeo = new THREE.SphereGeometry(1.0, 12, 9);
  const leafCardGeo = new THREE.PlaneGeometry(3.15, 3.15);
  const aoGeo = new THREE.PlaneGeometry(1, 1);
  aoGeo.rotateX(-Math.PI / 2);

  const treeSpecsByType = { apple: [], pear: [], orange: [] };

  function populateOrchard(o, normalCount, giantCount) {
    const placed = [];
    const tryPlace = (isGiant) => {
      const minSpacing = isGiant ? 12.8 : 7.8;
      for (let attempt = 0; attempt < 110; attempt++) {
        const ang = rand() * Math.PI * 2;
        const rad = Math.sqrt(rand()) * (o.r - (isGiant ? 10 : 5.5));
        const tx = o.x + Math.cos(ang) * rad;
        const tz = o.z + Math.sin(ang) * rad;
        if (isOnPath(tx, tz, isGiant ? 4.8 : 2.8)) continue;
        if (placed.some((p) => Math.hypot(p.x - tx, p.z - tz) < (p.isGiant || isGiant ? minSpacing : 7.6))) continue;
        const ty = getTerrainHeight(tx, tz);
        const scale = isGiant ? (1.85 + rand() * 0.25) : (0.95 + rand() * 0.22);
        const spec = { x: tx, y: ty, z: tz, scale, rot: rand() * Math.PI * 2, isGiant, type: o.id };
        placed.push(spec);
        treeSpecsByType[o.id].push(spec);
        colliders.push({ x: tx, z: tz, r: isGiant ? 1.3 : 0.68 });
        return true;
      }
      return false;
    };

    for (let i = 0; i < giantCount; i++) tryPlace(true);
    for (let i = 0; i < normalCount; i++) tryPlace(false);
  }

  populateOrchard(ORCHARDS.apple, 108, 16);
  populateOrchard(ORCHARDS.pear, 108, 16);
  populateOrchard(ORCHARDS.orange, 108, 16);

  const allTreeSpecs = [...treeSpecsByType.apple, ...treeSpecsByType.pear, ...treeSpecsByType.orange];

  // Instanced trunks, spreading branches, AO discs, organic canopies, and cutout botanical leaf sprays
  const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, allTreeSpecs.length);
  trunkInst.castShadow = true;
  const limbInst = new THREE.InstancedMesh(limbGeo, barkMat, allTreeSpecs.length * 4);
  const treeAOInst = new THREE.InstancedMesh(aoGeo, aoMat, allTreeSpecs.length);

  let tIdx = 0;
  let lIdx = 0;
  for (const sp of allTreeSpecs) {
    dummy.position.set(sp.x, sp.y - 0.15, sp.z);
    dummy.rotation.set(0, sp.rot, 0);
    dummy.scale.set(sp.scale * (sp.isGiant ? 1.15 : 1.0), sp.scale, sp.scale * (sp.isGiant ? 1.15 : 1.0));
    dummy.updateMatrix();
    trunkInst.setMatrixAt(tIdx, dummy.matrix);

    const aoSz = sp.scale * (sp.isGiant ? 11.5 : 8.4);
    dummy.position.set(sp.x, sp.y + 0.05, sp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(aoSz, 1, aoSz);
    dummy.updateMatrix();
    treeAOInst.setMatrixAt(tIdx, dummy.matrix);

    // 4 real angled wooden branches emerging from upper trunk into canopy
    for (let b = 0; b < 4; b++) {
      const ba = sp.rot + (b / 4) * Math.PI * 2 + 0.35;
      dummy.position.set(
        sp.x + Math.cos(ba) * 0.72 * sp.scale,
        sp.y + 3.25 * sp.scale,
        sp.z + Math.sin(ba) * 0.72 * sp.scale
      );
      dummy.rotation.set(Math.sin(ba) * 0.62, ba, -Math.cos(ba) * 0.62);
      dummy.scale.setScalar(sp.scale * (sp.isGiant ? 1.12 : 0.92));
      dummy.updateMatrix();
      limbInst.setMatrixAt(lIdx++, dummy.matrix);
    }
    tIdx++;
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  limbInst.instanceMatrix.needsUpdate = true;
  treeAOInst.instanceMatrix.needsUpdate = true;
  scene.add(trunkInst, limbInst, treeAOInst);

  // Per-orchard botanical foliage crowns + cutout leaf-spray cards + 100/500 fruit slots!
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

  const fruitGeos = { apple: createAppleGeo(), pear: createPearGeo(), orange: createOrangeGeo() };
  const fruitMats = {
    apple: new THREE.MeshPhongMaterial({ map: createAppleSkinTexture(), shininess: 82, specular: 0xffecd2, emissive: 0x260604 }),
    pear: new THREE.MeshPhongMaterial({ map: createPearSkinTexture(), shininess: 52, specular: 0xfff2d6, emissive: 0x191f07 }),
    orange: new THREE.MeshPhongMaterial({ map: createOrangePeelTexture(), shininess: 48, specular: 0xffdfb8, emissive: 0x2b1104 }),
  };

  const MAX_VISIBLE_FRUITS_PER_TYPE = 4400;
  const fruitInsts = {};
  for (const type of ['apple', 'pear', 'orange']) {
    const specs = treeSpecsByType[type];
    const crownInst = new THREE.InstancedMesh(crownCoreGeo, foliageMats[type], specs.length * crownOffsets.length);
    crownInst.castShadow = true;

    const sprayInst = new THREE.InstancedMesh(leafCardGeo, leafSprayMats[type], specs.length * leafSprayDirs.length);

    let ci = 0;
    let si = 0;
    const tint = new THREE.Color();

    for (const sp of specs) {
      const cosR = Math.cos(sp.rot);
      const sinR = Math.sin(sp.rot);

      crownOffsets.forEach(([ox, oy, oz, sx, sy, sz], k) => {
        const rx = ox * cosR - oz * sinR;
        const rz = ox * sinR + oz * cosR;
        dummy.position.set(sp.x + rx * sp.scale, sp.y + oy * sp.scale, sp.z + rz * sp.scale);
        dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
        dummy.scale.set(sx * sp.scale, sy * sp.scale, sz * sp.scale);
        dummy.updateMatrix();
        crownInst.setMatrixAt(ci, dummy.matrix);
        // Realistic canopy ambient occlusion shading: lower/inner puffs darker, crown top sunlit
        const lum = (k === 0 ? 1.0 : 0.78 + rand() * 0.14) * (sp.isGiant ? 0.94 : 1.0);
        tint.setRGB(lum, lum * 1.01, lum * 0.96);
        crownInst.setColorAt(ci, tint);
        ci++;
      });

      leafSprayDirs.forEach(([ox, oy, oz, rx, ry]) => {
        const wx = ox * cosR - oz * sinR;
        const wz = ox * sinR + oz * cosR;
        dummy.position.set(sp.x + wx * sp.scale, sp.y + oy * sp.scale, sp.z + wz * sp.scale);
        dummy.rotation.set(rx, ry + sp.rot, (rand() - 0.5) * 0.4);
        dummy.scale.setScalar(sp.scale * (sp.isGiant ? 1.3 : 1.05));
        dummy.updateMatrix();
        sprayInst.setMatrixAt(si++, dummy.matrix);
      });

      // Build EXACTLY 100 fruits (normal tree) or 500 fruits (giant ancient tree)!
      const maxFruits = sp.isGiant ? 500 : 100;
      const fruitCoords = new Float32Array(maxFruits * 3);
      const goldenAngle = 2.399963229728653;

      for (let f = 0; f < maxFruits; f++) {
        // Fibonacci spherical shell distribution on the hanging outer canopy boughs
        const u = (f + 0.5) / maxFruits;
        const phi = Math.acos(1 - 1.52 * u); // Covers lower & mid-upper boughs naturally
        const theta = f * goldenAngle + sp.rot;
        const shellR = (2.15 + (f % 5) * 0.24 + (rand() - 0.5) * 0.35) * sp.scale;
        const fx = sp.x + Math.sin(phi) * Math.cos(theta) * shellR;
        const fy = sp.y + (4.55 + Math.cos(phi) * 1.52 + (rand() - 0.5) * 0.28) * sp.scale;
        const fz = sp.z + Math.sin(phi) * Math.sin(theta) * shellR;
        fruitCoords[f * 3] = fx;
        fruitCoords[f * 3 + 1] = Math.max(sp.y + 1.85, fy);
        fruitCoords[f * 3 + 2] = fz;
      }

      trees.push({
        id: trees.length,
        type,
        x: sp.x,
        y: sp.y,
        z: sp.z,
        scale: sp.scale,
        isGiant: sp.isGiant,
        maxFruits,
        remaining: maxFruits,
        coords: fruitCoords,
        regrowTimer: 0,
        shakeTimer: 0,
      });
    }

    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    sprayInst.instanceMatrix.needsUpdate = true;
    scene.add(crownInst, sprayInst);

    const fInst = new THREE.InstancedMesh(fruitGeos[type], fruitMats[type], MAX_VISIBLE_FRUITS_PER_TYPE);
    fInst.count = 0;
    fInst.frustumCulled = false;
    scene.add(fInst);
    fruitInsts[type] = fInst;
  }

  // Fast Proximity-Streamed Fruit Instance Sync:
  // Every tree within 72m of player renders ALL 100 (normal) or ALL 500 (giant) remaining fruits!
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

    for (let i = 0; i < nearby.length; i++) {
      const { t } = nearby[i];
      const inst = fruitInsts[t.type];
      let c = counts[t.type];
      const shakeOff = t.shakeTimer > 0 ? Math.sin(t.shakeTimer * 32) * 0.14 * t.shakeTimer : 0;
      const sc = t.isGiant ? 1.08 : 1.0;

      for (let f = 0; f < t.remaining; f++) {
        if (c >= MAX_VISIBLE_FRUITS_PER_TYPE) break;
        const idx = f * 3;
        fDummy.position.set(t.coords[idx] + shakeOff, t.coords[idx + 1], t.coords[idx + 2]);
        fDummy.rotation.set(0, f * 0.7, 0);
        fDummy.scale.setScalar(sc);
        fDummy.updateMatrix();
        inst.setMatrixAt(c, fDummy.matrix);
        c++;
      }
      counts[t.type] = c;
    }

    for (const type of ['apple', 'pear', 'orange']) {
      fruitInsts[type].count = counts[type];
      fruitInsts[type].instanceMatrix.needsUpdate = true;
    }
  }

  // 12. Perimeter Pine Forest along Valley Ridge
  const pinePositions = [];
  for (let i = 0; i < 360; i++) {
    const a = rand() * Math.PI * 2;
    const rad = PLAY_RADIUS - 6 + rand() * 52;
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    pinePositions.push({ x: px, y: getTerrainHeight(px, pz), z: pz, s: 1.0 + rand() * 0.9 });
  }
  const pTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.48, 3.6, 7), barkMat, pinePositions.length);
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x223822 });
  const pC1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 6.8, 7), pineMat, pinePositions.length);
  const pC2 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.0, 5.4, 7), new THREE.MeshLambertMaterial({ color: 0x2c4728 }), pinePositions.length);
  pinePositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 1.8 * p.s, p.z); dummy.rotation.set(0, idx, 0); dummy.scale.setScalar(p.s); dummy.updateMatrix();
    pTrunk.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(p.x, p.y + 5.6 * p.s, p.z); dummy.updateMatrix(); pC1.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(p.x, p.y + 8.6 * p.s, p.z); dummy.updateMatrix(); pC2.setMatrixAt(idx, dummy.matrix);
  });
  pTrunk.instanceMatrix.needsUpdate = pC1.instanceMatrix.needsUpdate = pC2.instanceMatrix.needsUpdate = true;
  scene.add(pTrunk, pC1, pC2);

  // 13. Wild Meadow Grass Tufts (wind-swaying vertex-shader alpha blades!)
  const grassCardMat = applyWindSway(new THREE.MeshLambertMaterial({
    map: createGrassCardTexture(),
    alphaTest: 0.35,
    side: THREE.DoubleSide,
  }), 0.14, 1.85, 0.36);
  const grassGeo = new THREE.PlaneGeometry(1.15, 0.72);
  const grassTufts = [];
  for (let i = 0; i < 640; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 24 + rand() * (PLAY_RADIUS - 32);
    const gx = Math.cos(a) * rad;
    const gz = Math.sin(a) * rad;
    if (isOnPath(gx, gz, 0.6)) continue;
    if (Math.hypot(gx - POND_POS.x, gz - POND_POS.z) < POND_POS.r + 3) continue;
    grassTufts.push({ x: gx, y: getTerrainHeight(gx, gz), z: gz, s: 0.75 + rand() * 0.72, r: rand() * Math.PI });
  }
  const grassInst = new THREE.InstancedMesh(grassGeo, grassCardMat, grassTufts.length * 2);
  grassTufts.forEach((g, idx) => {
    for (let k = 0; k < 2; k++) {
      dummy.position.set(g.x, g.y + 0.28 * g.s, g.z);
      dummy.rotation.set(0, g.r + k * (Math.PI / 2), 0);
      dummy.scale.setScalar(g.s);
      dummy.updateMatrix();
      grassInst.setMatrixAt(idx * 2 + k, dummy.matrix);
    }
  });
  grassInst.instanceMatrix.needsUpdate = true;
  scene.add(grassInst);

  // Under-Tree Orchard Details: Mossy Shrubs/Bushes, Ground Pebbles & Fallen Fruit Flecks!
  const bushGeo = new THREE.SphereGeometry(0.82, 9, 7);
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x3b5927 });
  const bushCount = 135;
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
  const pebbleGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const pebbleMat = new THREE.MeshLambertMaterial({ color: 0x6f6a60 });
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, 180);
  const fallenGeo = new THREE.SphereGeometry(0.16, 6, 5);
  const fallenMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const fallenInst = new THREE.InstancedMesh(fallenGeo, fallenMat, 220);
  const fallenColors = { apple: 0x991c18, pear: 0x829132, orange: 0xcc5f14 };
  const fColor = new THREE.Color();

  for (let i = 0; i < bushCount; i++) {
    const sp = allTreeSpecs[i % allTreeSpecs.length];
    const ang = rand() * Math.PI * 2;
    const rad = 2.6 + rand() * 3.8;
    const bx = sp.x + Math.cos(ang) * rad;
    const bz = sp.z + Math.sin(ang) * rad;
    if (isOnPath(bx, bz, 1.4)) {
      dummy.scale.setScalar(0);
    } else {
      const s = 0.65 + rand() * 0.65;
      dummy.position.set(bx, getTerrainHeight(bx, bz) + 0.34 * s, bz);
      dummy.rotation.set(0, rand() * 3, 0);
      dummy.scale.set(s * 1.25, s * 0.72, s * 1.15);
    }
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 180; i++) {
    const a = rand() * Math.PI * 2;
    const rr = 22 + rand() * (PLAY_RADIUS - 30);
    const px = Math.cos(a) * rr;
    const pz = Math.sin(a) * rr;
    const s = 0.55 + rand() * 1.2;
    dummy.position.set(px, getTerrainHeight(px, pz) + 0.08 * s, pz);
    dummy.rotation.set(rand(), rand() * 3, rand());
    dummy.scale.set(s * 1.3, s * 0.55, s);
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 220; i++) {
    const sp = allTreeSpecs[Math.floor(rand() * allTreeSpecs.length)];
    const a = rand() * Math.PI * 2;
    const rr = 1.2 + rand() * 3.4 * sp.scale;
    const fx = sp.x + Math.cos(a) * rr;
    const fz = sp.z + Math.sin(a) * rr;
    dummy.position.set(fx, getTerrainHeight(fx, fz) + 0.1, fz);
    dummy.rotation.set(0, rand() * 6, 0);
    dummy.scale.set(1.0, 0.78, 1.0);
    dummy.updateMatrix();
    fallenInst.setMatrixAt(i, dummy.matrix);
    fColor.setHex(fallenColors[sp.type] || 0x991c18);
    fallenInst.setColorAt(i, fColor);
  }
  bushInst.instanceMatrix.needsUpdate = true;
  pebbleInst.instanceMatrix.needsUpdate = true;
  fallenInst.instanceMatrix.needsUpdate = true;
  if (fallenInst.instanceColor) fallenInst.instanceColor.needsUpdate = true;
  scene.add(bushInst, pebbleInst, fallenInst);

  // 14. Realistic Grazing Sheep (non-blocky smooth capsules) & Chickens + Butterflies + Birds + Clouds + Dust Motes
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
    const rad = 46 + rand() * 32;
    const sx = Math.cos(ang) * rad;
    const sz = 28 + Math.sin(ang) * 28;
    g.position.set(sx, getTerrainHeight(sx, sz), sz);
    scene.add(g);
    animated.sheep.push({ group: g, homeX: sx, homeZ: sz, angle: rand() * 6.28, phase: rand() * 6.28 });
  }

  // Fluttering Golden-Hour Meadow Butterflies (18)
  const bfColors = [0xf5c869, 0x9fd0e8, 0xf29f6d, 0xeee4d2];
  const bfWingGeo = new THREE.PlaneGeometry(0.19, 0.14);
  for (let i = 0; i < 18; i++) {
    const bfMat = new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide });
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(bfWingGeo, bfMat); lw.position.x = -0.095;
    const rw = new THREE.Mesh(bfWingGeo, bfMat); rw.position.x = 0.095;
    bg.add(lw, rw);
    const a = rand() * Math.PI * 2;
    const rr = 14 + rand() * 115;
    const bx = Math.cos(a) * rr;
    const bz = Math.sin(a) * rr;
    scene.add(bg);
    animated.butterflies.push({
      group: bg, lw, rw,
      cx: bx, cz: bz,
      baseY: getTerrainHeight(bx, bz) + 1.5 + rand() * 2.2,
      rad: 3.5 + rand() * 6.5,
      speed: 0.75 + rand() * 0.65,
      phase: rand() * 6.28,
    });
  }

  // Soft wispy sunlit clouds
  const cloudTex = createSoftCloudTexture();
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.72, depthWrite: false }));
    const a = (i / 20) * Math.PI * 2;
    const r = 160 + rand() * 160;
    const w = 52 + rand() * 44;
    sp.scale.set(w, w * 0.44, 1);
    sp.position.set(Math.cos(a) * r, 72 + rand() * 34, Math.sin(a) * r);
    scene.add(sp);
    animated.clouds.push({ sprite: sp, speed: 0.004 + rand() * 0.004, angle: a, rad: r });
  }

  // Soaring evening birds
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e242c, side: THREE.DoubleSide });
  for (let i = 0; i < 22; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), birdMat);
    lw.position.x = -0.26;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), birdMat);
    rw.position.x = 0.26;
    bg.add(lw, rw);
    scene.add(bg);
    animated.birds.push({
      group: bg, lw, rw,
      cx: (rand() - 0.5) * 180, cz: (rand() - 0.5) * 180,
      rad: 26 + rand() * 45, y: 24 + rand() * 22,
      speed: 0.22 + rand() * 0.16, phase: rand() * 6.28,
    });
  }

  // Sunlit atmospheric dust motes / evening fireflies
  const ffCount = 260;
  const ffPos = new Float32Array(ffCount * 3);
  const ffBase = [];
  for (let i = 0; i < ffCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 8 + rand() * 190;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainHeight(x, z) + 1.2 + rand() * 6.5;
    ffPos[i * 3] = x; ffPos[i * 3 + 1] = y; ffPos[i * 3 + 2] = z;
    ffBase.push({ x, y, z, ph: rand() * 6.28 });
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
  scene.add(ffPoints);
  animated.fireflies = { points: ffPoints, base: ffBase };

  return {
    trees,
    colliders,
    gateBarriers,
    gateVisuals,
    syncNearbyFruits,
    animated,
  };
}
