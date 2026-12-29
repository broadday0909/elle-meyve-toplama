import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { RGBELoader } from '../vendor/loaders/RGBELoader.js';
import {
  getTerrainHeight,
  MARKET_POS,
  WORKSHOP_POS,
  FOUNTAIN_POS,
  POND_POS,
  ORCHARDS,
  WATER_LEVEL,
} from './world.js';

// Real CC0 Photogrammetry Asset Pipeline (Poly Haven, 100% locally bundled in assets/!):
// 1. Real photographed sunset HDRI (IBL reflections)
// 2. 7 full scanned PBR texture sets (Diffuse + Normal + Roughness)
// 3. 9 real photogrammetry 3D models (normalized to real-world meters, bottom at y = 0)
export function loadRealAssets({ renderer, scene, world, onReady }) {
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const rgbeLoader = new RGBELoader();
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy() || 8);

  const registry = {
    hdrEnv: null,
    models: {}, // name -> normalized THREE.Group template
    fruitTemplates: {}, // 'apple' | 'pear' -> { geo, mat }
    loadedCount: 0,
  };

  function setupTex(t, isColor, repeatX = 1, repeatY = 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = maxAniso;
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.needsUpdate = true;
    return t;
  }

  // Hot-swap real scanned PBR textures onto existing world materials (preserving UV repeats!)
  function swapPBR(mat, prefix, opts = {}) {
    if (!mat) return;
    const rx = opts.rx ?? mat.map?.repeat?.x ?? 1;
    const ry = opts.ry ?? mat.map?.repeat?.y ?? 1;
    const nScale = opts.normalScale ?? 0.85;

    texLoader.load(`assets/tex/${prefix}_diff.jpg`, (t) => {
      mat.map = setupTex(t, true, rx, ry);
      if (opts.tint !== undefined) mat.color.setHex(opts.tint);
      mat.needsUpdate = true;
    });
    texLoader.load(`assets/tex/${prefix}_nor.jpg`, (t) => {
      mat.normalMap = setupTex(t, false, rx, ry);
      mat.normalScale = new THREE.Vector2(nScale, nScale);
      mat.needsUpdate = true;
    });
    texLoader.load(`assets/tex/${prefix}_rough.jpg`, (t) => {
      mat.roughnessMap = setupTex(t, false, rx, ry);
      if (opts.roughness !== undefined) mat.roughness = opts.roughness;
      mat.needsUpdate = true;
    });
  }

  function loadSunsetHDRI() {
    return new Promise((resolve) => {
      rgbeLoader.load(
        'assets/hdr/sunset_1k.hdr',
        (hdrTex) => {
          const pmrem = new THREE.PMREMGenerator(renderer);
          pmrem.compileEquirectangularShader();
          const envRT = pmrem.fromEquirectangular(hdrTex);
          hdrTex.dispose();
          pmrem.dispose();
          registry.hdrEnv = envRT.texture;
          resolve(envRT.texture);
        },
        undefined,
        () => resolve(null)
      );
    });
  }

  function normalizeModel(root, targetHeight) {
    const wrapper = new THREE.Group();
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const h = Math.max(0.001, size.y);
    const scale = targetHeight / h;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          if ('envMapIntensity' in m) m.envMapIntensity = 1.0;
          if (m.map) m.map.anisotropy = maxAniso;
          if (m.normalMap) m.normalMap.anisotropy = maxAniso;
        });
      }
    });
    wrapper.add(root);
    return wrapper;
  }

  function loadModel(name, targetHeight) {
    return new Promise((resolve) => {
      gltfLoader.load(
        `assets/models/${name}/${name}.gltf`,
        (gltf) => {
          const norm = normalizeModel(gltf.scene, targetHeight);
          registry.models[name] = norm;
          registry.loadedCount++;
          resolve(norm);
        },
        undefined,
        (err) => {
          console.warn('Model skipped:', name, err);
          resolve(null);
        }
      );
    });
  }

  function place(name, x, z, { yOffset = 0, yaw = 0, scale = 1, castShadow = true } = {}) {
    const tpl = registry.models[name];
    if (!tpl) return null;
    const obj = tpl.clone(true);
    obj.position.set(x, getTerrainHeight(x, z) + yOffset, z);
    obj.rotation.y = yaw;
    obj.scale.setScalar(scale);
    if (!castShadow) {
      obj.traverse((n) => { if (n.isMesh) n.castShadow = false; });
    }
    scene.add(obj);
    return obj;
  }

  function extractHeroFruit(name, targetSize) {
    const tpl = registry.models[name];
    if (!tpl) return null;
    let found = null;
    tpl.traverse((obj) => {
      if (!found && obj.isMesh && obj.geometry) found = obj;
    });
    if (!found) return null;
    const geo = found.geometry.clone();
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    bb.getSize(sz);
    bb.getCenter(ctr);
    const maxDim = Math.max(0.001, sz.x, sz.y, sz.z);
    const sc = targetSize / maxDim;
    geo.translate(-ctr.x, -ctr.y, -ctr.z);
    geo.scale(sc, sc, sc);
    geo.computeVertexNormals();
    const mat = found.material.clone();
    if ('envMapIntensity' in mat) mat.envMapIntensity = 1.15;
    return { geo, mat };
  }

  // 1. Start loading real scanned PBR textures onto world surfaces immediately
  const m = world.materials;
  if (m) {
    swapPBR(m.terrainMat, 'grass', { rx: 1, ry: 1, normalScale: 0.65, roughness: 0.92, tint: 0xd9dcc8 });
    swapPBR(m.plazaMat, 'cobble', { normalScale: 0.95, roughness: 0.86, tint: 0xe6ddd0 });
    swapPBR(m.barkMat, 'bark', { normalScale: 1.0, roughness: 0.95, tint: 0xd4c7ba });
    swapPBR(m.stoneMat, 'stone', { normalScale: 0.95, roughness: 0.88, tint: 0xe2dcd2 });
    swapPBR(m.roofMat, 'roof', { normalScale: 0.9, roughness: 0.78, tint: 0xe8d8cc });
    swapPBR(m.slateRoofMat, 'slate', { normalScale: 0.85, roughness: 0.68, tint: 0xd4dde4 });
    swapPBR(m.woodMat, 'wood', { normalScale: 0.75, roughness: 0.82, tint: 0xd8c8b2 });
    swapPBR(m.darkWoodMat, 'wood', { normalScale: 0.75, roughness: 0.86, tint: 0x8f745c });
  }

  // 2. Load real sunset HDRI + 9 photogrammetry CC0 3D models in parallel!
  const tasks = [
    loadSunsetHDRI(),
    loadModel('wooden_bucket_01', 0.44),
    loadModel('wicker_basket_01', 0.46),
    loadModel('wooden_crate_02', 0.56),
    loadModel('barrel_03', 0.92),
    loadModel('painted_wooden_bench', 0.88),
    loadModel('shrub_sorrel_01', 0.95),
    loadModel('fern_02', 0.85),
    loadModel('food_apple_01', 0.34),
    loadModel('food_pears_asian_01', 0.38),
  ];

  Promise.all(tasks).then(() => {
    registry.fruitTemplates.apple = extractHeroFruit('food_apple_01', 0.42);
    registry.fruitTemplates.pear = extractHeroFruit('food_pears_asian_01', 0.44);

    // Populate village courtyard, Market, Workshop, cottages & orchard entries with real scanned props!
    // Market crates & stacked photogrammetry fruits
    const mkX = MARKET_POS.x, mkZ = MARKET_POS.z;
    place('wooden_crate_02', mkX + 3.2, mkZ + 2.8, { yaw: 0.35, scale: 1.05 });
    place('wooden_crate_02', mkX + 3.3, mkZ + 2.75, { yOffset: 0.56, yaw: 0.6, scale: 0.95 });
    place('barrel_03', mkX - 3.6, mkZ + 2.2, { yaw: 0.8 });
    place('barrel_03', mkX - 2.6, mkZ + 3.0, { yaw: 1.7, scale: 0.92 });
    place('wicker_basket_01', mkX + 2.0, mkZ + 3.4, { yaw: 0.4, scale: 1.1 });
    place('wicker_basket_01', mkX + 1.0, mkZ + 3.6, { yaw: 2.1, scale: 0.95 });
    // Real scanned apples & pears spilling beautifully near the Market counter!
    for (let i = 0; i < 6; i++) {
      place('food_apple_01', mkX + 1.9 + (Math.random() - 0.5) * 0.25, mkZ + 3.4 + (Math.random() - 0.5) * 0.25, { yOffset: 0.3, yaw: i * 1.1, scale: 0.58 });
      place('food_pears_asian_01', mkX + 1.0 + (Math.random() - 0.5) * 0.25, mkZ + 3.6 + (Math.random() - 0.5) * 0.25, { yOffset: 0.28, yaw: i * 0.9, scale: 0.58 });
    }

    // Workshop barrels, crates & iron-hooped wooden buckets
    const wsX = WORKSHOP_POS.x, wsZ = WORKSHOP_POS.z;
    place('barrel_03', wsX + 3.5, wsZ + 2.1, { yaw: 0.5 });
    place('barrel_03', wsX - 3.4, wsZ + 2.5, { yaw: 2.1, scale: 0.94 });
    place('wooden_crate_02', wsX - 2.9, wsZ + 3.4, { yaw: -0.4, scale: 1.05 });
    place('wooden_bucket_01', wsX + 1.8, wsZ + 3.2, { yaw: 0.9, scale: 1.18 });
    place('wooden_bucket_01', wsX + 2.5, wsZ + 2.8, { yaw: 2.4, scale: 1.05 });

    // Fountain courtyard benches & water buckets
    [
      [FOUNTAIN_POS.x - 5.8, FOUNTAIN_POS.z, Math.PI / 2],
      [FOUNTAIN_POS.x + 5.8, FOUNTAIN_POS.z, -Math.PI / 2],
      [FOUNTAIN_POS.x, FOUNTAIN_POS.z - 5.8, 0],
    ].forEach(([bx, bz, byaw]) => {
      place('painted_wooden_bench', bx, bz, { yaw: byaw, scale: 1.08 });
    });
    place('wooden_bucket_01', FOUNTAIN_POS.x - 2.9, FOUNTAIN_POS.z + 1.1, { yaw: 0.6, scale: 1.15 });
    place('wooden_bucket_01', FOUNTAIN_POS.x + 2.7, FOUNTAIN_POS.z + 1.8, { yaw: 1.8, scale: 1.12 });

    // Cottage entry baskets & barrels
    [[-14.6, 18.2], [14.6, 18.2]].forEach(([cx, cz], idx) => {
      place('barrel_03', cx, cz, { yaw: idx * 1.4 });
      place('wicker_basket_01', cx + (idx === 0 ? 1.1 : -1.1), cz - 0.6, { yaw: idx * 2.2 });
    });

    // Botanical shrubs & woodland ferns framing all 3 orchard gates (29m!) and lakeside shore
    Object.values(ORCHARDS).forEach((o) => {
      const gx = Math.cos(o.centerAng) * o.innerR;
      const gz = Math.sin(o.centerAng) * o.innerR;
      const nx = -Math.sin(o.centerAng);
      const nz = Math.cos(o.centerAng);
      [-6.2, 6.2].forEach((side, sIdx) => {
        place('shrub_sorrel_01', gx + nx * side, gz + nz * side, { yaw: sIdx * 2.1, scale: 1.15 + sIdx * 0.25, castShadow: false });
        place('fern_02', gx + nx * (side * 1.25), gz + nz * (side * 1.25), { yaw: o.centerAng + sIdx, scale: 1.2, castShadow: false });
      });
    });

    // Lush lakeside ferns near pier
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      if (Math.abs(a + Math.PI / 2) < 0.25) continue;
      const rx = POND_POS.x + Math.cos(a) * (POND_POS.r + 1.8);
      const rz = POND_POS.z + Math.sin(a) * (POND_POS.r + 1.8);
      const fy = Math.max(WATER_LEVEL + 0.05, getTerrainHeight(rx, rz));
      const f = place('fern_02', rx, rz, { yaw: a, scale: 1.25 + (i % 3) * 0.25, castShadow: false });
      if (f) f.position.y = fy;
    }

    if (typeof onReady === 'function') onReady(registry);
  });

  return registry;
}
