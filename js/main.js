import * as THREE from '../vendor/three.module.min.js';
import { SoundFX } from './audio.js';
import {
  GEAR_TIERS,
  getGearById,
  buildGearMesh,
  buildFirstPersonHand,
  buildCharacter,
  animateCharacter,
  buildDrivableVehicle,
  fpShadeMaterials,
} from './items.js';
import { createDustTexture, createTireTrackTexture } from './textures.js';
import { createPostFX } from './postfx.js';
import { loadRealAssets } from './assets.js';
import {
  buildWorld,
  getTerrainHeight,
  getZoneName,
  ROAD_SEGMENTS,
  FRUIT_DEFS,
  ORCHARDS,
  pushOutOfOrchard,
  MARKET_POS,
  WORKSHOP_POS,
  VEHICLE_SPAWN,
  PLAY_RADIUS,
  POND_POS,
  WATER_LEVEL,
} from './world.js';

const SAVE_KEY = 'one_million_fruit_v7';
const MILLION_GOAL = 1_000_000;
const ONE_HIT_COOLDOWN = 200; // Strictly 200 seconds as requested!

// Stage-by-stage orchard clearing thresholds
const STAGE_GOALS = {
  apple: { need: 400, next: 'pear', name: 'Aşama 1: Elma Bahçesi', nextLabel: 'Armut Bahçesi' },
  pear: { need: 1200, next: 'orange', name: 'Aşama 2: Armut Bahçesi', nextLabel: 'Portakal Bahçesi' },
  orange: { need: 2500, next: null, name: 'Aşama 3: Portakal Bahçesi', nextLabel: '1.000.000 Meyve Hedefi' },
};

// Workshop-ONLY skills (including Tek Vuruş Hasat with 200s cooldown!)
const SKILL_DEFS = [
  {
    id: 'one_hit',
    name: 'Tek Vuruş Hasat',
    desc: 'Tek vuruşta bir ağaçtaki TÜM meyveleri (100 veya 500 meyve) anında toplar! Yeniden dolum: 200 saniye. (PC: Q / Sağ Tık • Mobil: Çift Dokun)',
    baseCost: 350,
    mult: 1,
    max: 1,
  },
  {
    id: 'harvest',
    name: 'Hasat Ustalığı',
    desc: 'Her toplamada ağaçtan koparılan meyve sayısını +%65 artırır.',
    baseCost: 220,
    mult: 1.9,
    max: 8,
  },
  {
    id: 'speed',
    name: 'Hızlı Adım',
    desc: 'Yürüme ve hızlı koşma hızını her seviyede +%14 artırır.',
    baseCost: 180,
    mult: 1.85,
    max: 5,
  },
  {
    id: 'luck',
    name: 'Bereketli Pazar',
    desc: 'Pazar satış kazancına her seviyede +%22 kalıcı bonus ekler.',
    baseCost: 240,
    mult: 1.95,
    max: 6,
  },
];

function createDefaultSave() {
  return {
    gold: 0,
    totalEarned: 0,
    pickedByType: { apple: 0, pear: 0, orange: 0 },
    load: { apple: 0, pear: 0, orange: 0 },
    unlocked: { apple: true, pear: false, orange: false },
    ownedGear: [],
    equippedGear: null,
    skills: { one_hit: 0, harvest: 0, speed: 0, luck: 0 },
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const p = JSON.parse(raw);
    const d = createDefaultSave();
    return {
      ...d,
      ...p,
      pickedByType: { ...d.pickedByType, ...(p.pickedByType || {}) },
      load: { ...d.load, ...(p.load || {}) },
      unlocked: { ...d.unlocked, ...(p.unlocked || {}) },
      skills: { ...d.skills, ...(p.skills || {}) },
      ownedGear: Array.isArray(p.ownedGear) ? p.ownedGear : [],
    };
  } catch {
    return createDefaultSave();
  }
}

let save = loadSave();
function persistSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {}
}

function getTotalPicked() {
  return (save.pickedByType.apple || 0) + (save.pickedByType.pear || 0) + (save.pickedByType.orange || 0);
}
function getLoadCount() {
  return (save.load.apple || 0) + (save.load.pear || 0) + (save.load.orange || 0);
}
function getActiveGearDef() {
  return save.equippedGear ? getGearById(save.equippedGear) : null;
}
function getLoadCapacity() {
  if (inVehicle) return getGearById('tasima_arabasi').capacity;
  return getActiveGearDef()?.capacity || 60;
}
function getPickPower() {
  const base = inVehicle ? 140 : (getActiveGearDef()?.pickPower || 4);
  return Math.round(base * (1 + (save.skills.harvest || 0) * 0.65));
}
function getMoveSpeed() {
  const gearMult = getActiveGearDef()?.speedMult || 1.0;
  const skillMult = 1 + (save.skills.speed || 0) * 0.14;
  return 7.8 * gearMult * skillMult;
}
function getPickRange() {
  if (inVehicle) return 11.5;
  return 7.5 + (getActiveGearDef()?.reachBonus || 0);
}
function getSellMult() {
  return 1 + (save.skills.luck || 0) * 0.22;
}

// ---------- Sharp Photorealistic Ambience Modes (Always starts in Crisp Sunset!) ----------
const MOODS = [
  {
    name: 'Keskin Gün Batımı',
    top: 0x1a2c4f, mid: 0x9c5c4a, hor: 0xf6b36e, sun: 0xffe0aa,
    fog: 0xd99e76, fogD: 0.00085, sunCol: 0xffc67c, sunI: 2.65, hemiSky: 0xffe0bc, hemiGnd: 0x73614a, hemiI: 1.48,
    sunPos: [-95, 28, -70], dusk: true,
  },
  {
    name: 'Altın Saat',
    top: 0x22497d, mid: 0xa88470, hor: 0xfad4a0, sun: 0xffe8c2,
    fog: 0xd4bca2, fogD: 0.00085, sunCol: 0xffd292, sunI: 2.6, hemiSky: 0xdce8f8, hemiGnd: 0x6e604a, hemiI: 1.4,
    sunPos: [-85, 44, -55], dusk: false,
  },
  {
    name: 'Parlak Gün',
    top: 0x1e56a0, mid: 0x74aedb, hor: 0xe2e8ea, sun: 0xfff8e6,
    fog: 0xd0dce0, fogD: 0.00078, sunCol: 0xfff4de, sunI: 2.65, hemiSky: 0xcce4fa, hemiGnd: 0x686a4e, hemiI: 1.45,
    sunPos: [70, 95, 55], dusk: false,
  },
  {
    name: 'Alacakaranlık',
    top: 0x0f1c36, mid: 0x304769, hor: 0x756c78, sun: 0xd2e0f5,
    fog: 0x354257, fogD: 0.0012, sunCol: 0xa2c4ed, sunI: 1.55, hemiSky: 0x6a84ad, hemiGnd: 0x302e2c, hemiI: 0.92,
    sunPos: [-75, 40, -60], dusk: true,
  },
];
let moodIdx = 0; // Always launches in Sharp Golden Sunset!

// ---------- DOM ----------
const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const crosshair = document.getElementById('crosshair');
const lookZone = document.getElementById('look-zone');
const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');
const actionPad = document.getElementById('action-pad');

const hudGold = document.getElementById('hud-gold');
const hudLoad = document.getElementById('hud-load');
const hudZone = document.getElementById('hud-zone');
const hudStage = document.getElementById('hud-stage');
const hudMillion = document.getElementById('hud-million');
const hudMillionFill = document.getElementById('hud-million-fill');
const minimapCanvas = document.getElementById('minimap');
const mmCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

const btnCam = document.getElementById('btn-cam');
const btnMood = document.getElementById('btn-mood');
const btnSound = document.getElementById('btn-sound');
const btnMenu = document.getElementById('btn-menu');

const btnPick = document.getElementById('btn-pick');
const btnOneHit = document.getElementById('btn-onehit');
const ohLabel = document.getElementById('oh-label');
const btnVehicle = document.getElementById('btn-vehicle');
const btnSprint = document.getElementById('btn-sprint');
const sprintArc = document.getElementById('sprint-arc');

const startOverlay = document.getElementById('start-overlay');
const settingsOverlay = document.getElementById('settings-overlay');
const workshopOverlay = document.getElementById('workshop-overlay');
const pauseOverlay = document.getElementById('pause-overlay');

const menuProgress = document.getElementById('menu-progress');
const btnPlay = document.getElementById('btn-play');
const btnSettings = document.getElementById('btn-settings');
const btnSettingsClose = document.getElementById('btn-settings-close');
const btnSettingsBack = document.getElementById('btn-settings-back');
const setSound = document.getElementById('set-sound');
const setMood = document.getElementById('set-mood');
const setCam = document.getElementById('set-cam');
const setGfx = document.getElementById('set-gfx');
const setSens = document.getElementById('set-sens');
const setSensVal = document.getElementById('set-sens-val');

const wsClose = document.getElementById('ws-close');
const wsCam = document.getElementById('ws-cam');
const wsMood = document.getElementById('ws-mood');
const wsSound = document.getElementById('ws-sound');
const wsGold = document.getElementById('ws-gold');
const wsLoad = document.getElementById('ws-load');
const wsStage = document.getElementById('ws-stage');
const wsMillionText = document.getElementById('ws-million-text');
const wsMillionFill = document.getElementById('ws-million-fill');
const wsStageDetail = document.getElementById('ws-stage-detail');
const gearList = document.getElementById('gear-list');
const skillsList = document.getElementById('skills-list');

const btnResume = document.getElementById('btn-resume');
const btnPauseSettings = document.getElementById('btn-pause-settings');
const btnHome = document.getElementById('btn-home');
const btnMainMenu = document.getElementById('btn-main-menu');
const btnReset = document.getElementById('btn-reset');

const SETTINGS_KEY = 'omf_settings_v1';
const settings = (() => {
  const def = { sound: true, highGfx: true, sensitivity: 1.0 };
  try {
    return { ...def, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')) };
  } catch {
    return def;
  }
})();
function persistSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
}

const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
const sfx = new SoundFX();
sfx.setEnabled(settings.sound);

function setGameplayHudVisible(show) {
  const fn = show ? 'remove' : 'add';
  hud.classList[fn]('hidden');
  crosshair.classList[fn]('hidden');
  lookZone.classList[fn]('hidden');
  joyZone.classList[fn]('hidden');
  actionPad.classList[fn]('hidden');
}

// ---------- Three.js Maximum Realistic Renderer Setup ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.32;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc99272, 0.00095);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.15, 3200);
camera.rotation.order = 'YXZ';
scene.add(camera);

// Realistic Three-Point Outdoor Lighting + Player-Tracking Razor-Sharp Shadow Frustum!
const hemiLight = new THREE.HemisphereLight(0xffdab5, 0x6b5a46, 1.32);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffb86c, 2.55);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 230;
const SHADOW_BOX = 42;
sunLight.shadow.camera.left = -SHADOW_BOX;
sunLight.shadow.camera.right = SHADOW_BOX;
sunLight.shadow.camera.top = SHADOW_BOX;
sunLight.shadow.camera.bottom = -SHADOW_BOX;
sunLight.shadow.bias = -0.00045;
sunLight.shadow.normalBias = 0.035;
scene.add(sunLight);
scene.add(sunLight.target);

// Warm-cool atmospheric sky bounce light so shadow sides stay rich & detailed (never crushed black!)
const fillLight = new THREE.DirectionalLight(0xbad6f2, 1.05);
fillLight.position.set(85, 55, 75);
scene.add(fillLight);

// Build Interconnected Estate World
const world = buildWorld(scene);

// Post-Processing Composer (Bloom + Volumetric Radial Sun Shafts + Color Grading + Vignette)
const postFX = createPostFX(renderer);

// Lightweight Procedural IBL Environment Map (PMREMGenerator — real sky/sun reflections on paint, chrome, glass, metal!)
let realAssets = null;
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function updateIBL(m) {
  const iblScene = new THREE.Scene();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 20, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topC: { value: new THREE.Color(m.top) },
        horC: { value: new THREE.Color(m.hor) },
        gndC: { value: new THREE.Color(m.hemiGnd) },
        sunC: { value: new THREE.Color(m.sun) },
        sunD: { value: new THREE.Vector3(...m.sunPos).normalize() },
      },
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 topC, horC, gndC, sunC, sunD; varying vec3 vD; void main(){ float h=vD.y; vec3 c = h>0.0 ? mix(horC, topC, smoothstep(0.0,0.7,h)) : mix(horC*0.6, gndC, smoothstep(0.0,-0.4,h)); float s=max(dot(normalize(vD),sunD),0.0); c += sunC * pow(s, 14.0) * 1.4; gl_FragColor = vec4(c,1.0); }`,
    })
  );
  iblScene.add(skyDome);
  const nextRT = pmrem.fromScene(iblScene, 0.04);
  if (envRT) envRT.dispose();
  envRT = nextRT;
  scene.environment = (realAssets && realAssets.hdrEnv && MOODS[moodIdx].dusk) ? realAssets.hdrEnv : envRT.texture;
}

// Vehicle & Sprint Dust Plumes + Fading Tire Track Decals
const dustTex = createDustTexture();
const trackTex = createTireTrackTexture();
const dustPuffs = [];
const tireTracks = [];
const trackGeo = new THREE.PlaneGeometry(0.46, 1.05);
trackGeo.rotateX(-Math.PI / 2);

function spawnDustPuff(x, y, z, scale = 1.0) {
  if (dustPuffs.length > 52) {
    const old = dustPuffs.shift();
    scene.remove(old.sprite);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, opacity: 0.42, depthWrite: false }));
  sp.position.set(x, y + 0.25, z);
  sp.scale.set(scale, scale, 1);
  scene.add(sp);
  dustPuffs.push({ sprite: sp, age: 0, life: 0.9 + Math.random() * 0.45, baseScale: scale, vy: 0.55 + Math.random() * 0.35 });
}

function spawnTireTrack(x, y, z, yaw) {
  if (tireTracks.length > 84) {
    const old = tireTracks.shift();
    scene.remove(old.mesh);
  }
  const mat = new THREE.MeshBasicMaterial({ map: trackTex, transparent: true, opacity: 0.45, depthWrite: false });
  const mesh = new THREE.Mesh(trackGeo, mat);
  mesh.position.set(x, y + 0.055, z);
  mesh.rotation.y = yaw;
  scene.add(mesh);
  tireTracks.push({ mesh, age: 0, life: 9.0 });
}

const fpShadeBaseColors = fpShadeMaterials.map((mat) => mat.color.clone());
let currentHandShade = 1.0;
const sunDirVec = new THREE.Vector3(-0.78, 0.23, -0.58).normalize();
let dustTimer = 0;
let trackTimer = 0;

// ---------- Redesigned Realistic Character & First-Person Rig ----------
const character = buildCharacter();
scene.add(character.root);

const fpHand = buildFirstPersonHand();
fpHand.position.set(0.36, -0.28, -0.52);
camera.add(fpHand);

const fpGearHolder = new THREE.Group();
fpGearHolder.position.set(-0.22, -0.35, -0.62);
camera.add(fpGearHolder);

let fpGearObj = null;
let tpGearObj = null;

function rebuildHeldGear() {
  if (fpGearObj) fpGearHolder.remove(fpGearObj.root);
  if (tpGearObj) character.gearMount.remove(tpGearObj.root);
  const id = save.equippedGear === 'tasima_arabasi' ? 'el_arabasi' : save.equippedGear;
  const rm = realAssets ? realAssets.models : null;
  fpGearObj = buildGearMesh(id, true, rm);
  tpGearObj = buildGearMesh(id, false, rm);
  tpGearObj.root.scale.setScalar(0.76);
  fpGearHolder.add(fpGearObj.root);
  character.gearMount.add(tpGearObj.root);
}
rebuildHeldGear();

// ---------- Drivable Harvest Vehicle (Binilebilir Toplama Arabası) ----------
const vehicle = buildDrivableVehicle();
vehicle.pos.set(VEHICLE_SPAWN.x, getTerrainHeight(VEHICLE_SPAWN.x, VEHICLE_SPAWN.z), VEHICLE_SPAWN.z);
vehicle.yaw = 0.55;
vehicle.root.position.copy(vehicle.pos);
vehicle.root.rotation.y = vehicle.yaw;
vehicle.root.visible = save.ownedGear.includes('tasima_arabasi');
scene.add(vehicle.root);

let inVehicle = false;
const thirdPerson = false; // First-person only!

function updateVehicleCargoVisuals() {
  while (vehicle.cargoFruitGroup.children.length > 0) {
    vehicle.cargoFruitGroup.remove(vehicle.cargoFruitGroup.children[0]);
  }
  const total = getLoadCount();
  if (total <= 0) return;
  const fillRatio = Math.min(1, total / getGearById('tasima_arabasi').capacity);
  const count = Math.min(48, Math.max(4, Math.ceil(fillRatio * 48)));
  const types = [];
  if (save.load.apple > 0) types.push(FRUIT_DEFS.apple.color);
  if (save.load.pear > 0) types.push(FRUIT_DEFS.pear.color);
  if (save.load.orange > 0) types.push(FRUIT_DEFS.orange.color);
  if (types.length === 0) return;

  const geo = new THREE.SphereGeometry(0.16, 8, 6);
  for (let i = 0; i < count; i++) {
    const col = types[i % types.length];
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
    const layer = Math.floor(i / 16);
    const colX = (i % 4) - 1.5;
    const rowZ = Math.floor((i % 16) / 4) - 1.5;
    m.position.set(colX * 0.36 + (layer % 2) * 0.08, 0.14 + layer * 0.2, rowZ * 0.34);
    vehicle.cargoFruitGroup.add(m);
  }
}
updateVehicleCargoVisuals();

// ---------- 3D Realistic Fruit/Leaf Harvest Particles (No screen "toplandı" text!) ----------
const burstParticles = [];
const leafGeoP = new THREE.PlaneGeometry(0.24, 0.14);
const leafMatP = new THREE.MeshStandardMaterial({ color: 0x4b6a2f, side: THREE.DoubleSide, roughness: 0.85 });
const fruitGeoP = new THREE.SphereGeometry(0.18, 8, 6);

// Load real Poly Haven CC0 Sunset HDRI, 7 PBR texture sets & 9 photogrammetry 3D models!
realAssets = loadRealAssets({
  renderer,
  scene,
  world,
  onReady: (assets) => {
    if (assets.hdrEnv && MOODS[moodIdx].dusk) {
      scene.environment = assets.hdrEnv;
    }
    rebuildHeldGear();
  },
});

const physicsFruits = [];
const MAX_PHYSICS_FRUITS = 48;

function spawnHarvestBurst(originPos, targetPos, fruitColor, count = 8, isOneHit = false, fruitType = 'apple') {
  const realTpl = realAssets.fruitTemplates[fruitType];
  const fMat = realTpl ? realTpl.mat : new THREE.MeshStandardMaterial({ color: fruitColor, roughness: 0.32 });
  const fGeo = realTpl ? realTpl.geo : fruitGeoP;
  const n = Math.min(isOneHit ? 36 : 12, Math.max(3, count));
  for (let i = 0; i < n; i++) {
    const isLeaf = i % 4 === 0;
    const mesh = new THREE.Mesh(isLeaf ? leafGeoP : fGeo, isLeaf ? leafMatP : fMat);
    mesh.position.set(
      originPos.x + (Math.random() - 0.5) * (isOneHit ? 5.8 : 2.2),
      originPos.y + (Math.random() - 0.5) * (isOneHit ? 3.2 : 1.4),
      originPos.z + (Math.random() - 0.5) * (isOneHit ? 5.8 : 2.2)
    );
    scene.add(mesh);
    if (isLeaf) {
      burstParticles.push({
        mesh,
        isLeaf: true,
        start: mesh.position.clone(),
        target: null,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4.8, 2.2 + Math.random() * 4.0, (Math.random() - 0.5) * 4.8),
        age: 0,
        life: 1.2 + Math.random() * 0.55,
      });
    } else {
      // Real 3D Rigid-Body Physics Fruit: gravity drop -> sloped terrain bounce -> roll -> magnetic scoop!
      if (physicsFruits.length >= MAX_PHYSICS_FRUITS) {
        const old = physicsFruits.shift();
        scene.remove(old.mesh);
      }
      if (!realTpl) mesh.scale.setScalar(1.0 + Math.random() * 0.25);
      const outAng = Math.random() * Math.PI * 2;
      const outSpd = (isOneHit ? 2.6 : 1.4) + Math.random() * (isOneHit ? 4.4 : 2.4);
      physicsFruits.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(outAng) * outSpd, 1.8 + Math.random() * 3.8, Math.sin(outAng) * outSpd),
        spin: new THREE.Vector3((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 11),
        radius: 0.21,
        bounces: 0,
        age: 0,
        scoopAt: (isOneHit ? 0.95 : 0.58) + Math.random() * 0.55,
        scooping: false,
        scoopAge: 0,
        scoopStart: new THREE.Vector3(),
        target: targetPos,
      });
    }
  }
}

function spawnGoldSellSparkles(origin) {
  const gMat = new THREE.MeshBasicMaterial({ color: 0xf4c862 });
  for (let i = 0; i < 18; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), gMat);
    mesh.position.set(origin.x + (Math.random() - 0.5) * 2.4, origin.y + 1.2, origin.z + (Math.random() - 0.5) * 2.4);
    scene.add(mesh);
    burstParticles.push({
      mesh,
      isLeaf: true,
      start: mesh.position.clone(),
      target: null,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3.5, 3.2 + Math.random() * 3.5, (Math.random() - 0.5) * 3.5),
      age: 0,
      life: 0.85,
    });
  }
}

// ---------- Apply Sharp Realistic Ambience ----------
function applyMood(idx) {
  moodIdx = (idx + MOODS.length) % MOODS.length;
  const m = MOODS[moodIdx];
  const u = world.animated.sky.material.uniforms;
  u.topColor.value.setHex(m.top);
  u.midColor.value.setHex(m.mid);
  u.horizonColor.value.setHex(m.hor);
  u.sunColor.value.setHex(m.sun);
  const sunVec = new THREE.Vector3(...m.sunPos).normalize();
  u.sunDir.value.copy(sunVec);
  sunDirVec.copy(sunVec);
  if (world.animated.waterMat) {
    world.animated.waterMat.uniforms.uSunDir.value.copy(sunVec);
    world.animated.waterMat.uniforms.uSunColor.value.setHex(m.sunCol);
    world.animated.waterMat.uniforms.uSkyTint.value.setHex(m.mid);
  }
  updateIBL(m);
  scene.fog.color.setHex(m.fog);
  scene.fog.density = m.fogD;
  sunLight.color.setHex(m.sunCol);
  sunLight.intensity = m.sunI;
  hemiLight.color.setHex(m.hemiSky);
  hemiLight.groundColor.setHex(m.hemiGnd);
  hemiLight.intensity = m.hemiI;
  world.animated.lanternHalos.forEach((h) => {
    h.sprite.material.opacity = m.dusk ? 0.78 : 0.14;
  });
}
applyMood(0);

// ---------- Player State & Realistic Smooth Motion ----------
const player = {
  pos: new THREE.Vector3(0, getTerrainHeight(0, 14), 14),
  vel: new THREE.Vector3(),
  yaw: 0.18, // Facing estate courtyard, workshop, market, and sunset orchards!
  pitch: -0.08,
  targetYaw: 0.18,
  targetPitch: -0.08,
  charYaw: 0.18,
  stamina: 100,
  pickAnim: 0,
  smoothCamPos: new THREE.Vector3(0, 3.5, 19),
};

let oneHitCooldown = 0; // 200 seconds after using Tek Vuruş Hasat
let gameState = 'start'; // 'start' | 'playing' | 'workshop' | 'pause'
let pointerLocked = false;
let sprintHeld = false;
let workshopExitLock = false;
let lastSyncPos = new THREE.Vector3(9999, 0, 9999);
let fruitSyncDirty = true;

// ---------- Stage-by-Stage Progression Check ----------
function checkStageUnlocks() {
  if (!save.unlocked.pear && save.pickedByType.apple >= STAGE_GOALS.apple.need) {
    save.unlocked.pear = true;
    sfx.playUnlockGarden();
    persistSave();
  }
  if (!save.unlocked.orange && save.pickedByType.pear >= STAGE_GOALS.pear.need) {
    save.unlocked.orange = true;
    sfx.playUnlockGarden();
    persistSave();
  }
}

function getCurrentStageInfo() {
  if (!save.unlocked.pear) {
    return {
      title: STAGE_GOALS.apple.name,
      detail: `Armut Bahçesi kapısı için: ${save.pickedByType.apple.toLocaleString('tr-TR')} / ${STAGE_GOALS.apple.need} Elma`,
    };
  }
  if (!save.unlocked.orange) {
    return {
      title: STAGE_GOALS.pear.name,
      detail: `Portakal Bahçesi kapısı için: ${save.pickedByType.pear.toLocaleString('tr-TR')} / ${STAGE_GOALS.pear.need} Armut`,
    };
  }
  if (save.pickedByType.orange < STAGE_GOALS.orange.need) {
    return {
      title: STAGE_GOALS.orange.name,
      detail: `Portakal Bahçesi aşaması: ${save.pickedByType.orange.toLocaleString('tr-TR')} / ${STAGE_GOALS.orange.need} Portakal`,
    };
  }
  return {
    title: 'Tüm Bahçeler Açık — Büyük Hasat',
    detail: 'Bahçeler arasında serbestçe dolaşarak 1.000.000 meyveye ulaş!',
  };
}

// ---------- Harvesting Logic (100-fruit normal trees, 500-fruit giant trees, & 200s One-Hit Skill!) ----------
function findBestTreeInRange(range) {
  const actorPos = inVehicle ? vehicle.pos : player.pos;
  const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  let best = null;
  let bestScore = Infinity;

  for (let i = 0; i < world.trees.length; i++) {
    const t = world.trees[i];
    if (t.remaining <= 0) continue;
    if (!save.unlocked[t.type]) continue;
    const dx = t.x - actorPos.x;
    const dz = t.z - actorPos.z;
    const dist = Math.hypot(dx, dz);
    const effectiveRange = range + (t.isGiant ? 4.2 : 2.2);
    if (dist > effectiveRange) continue;

    // Slight preference for tree in front of camera
    const toTree = new THREE.Vector3(dx, 0, dz).normalize();
    const dot = toTree.x * lookDir.x + toTree.z * lookDir.z;
    const score = dist - dot * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

function harvestFromTree(tree, amount, isOneHit = false) {
  if (!tree || tree.remaining <= 0) return false;
  const cap = getLoadCapacity();
  const currentLoad = getLoadCount();
  const space = Math.max(0, cap - currentLoad);

  // One-Hit Harvest ALWAYS clears ALL remaining fruits on the tree (100 or 500)!
  // Any overflow beyond current bag space converts straight to instant gold + counts toward 1,000,000!
  let take = isOneHit ? tree.remaining : Math.min(tree.remaining, amount, space);
  if (!isOneHit && space <= 0) {
    sfx.playError();
    return false;
  }
  if (take <= 0) return false;

  tree.remaining -= take;
  tree.shakeTimer = isOneHit ? 1.15 : 0.45;
  if (tree.remaining <= 0) {
    tree.regrowTimer = 26; // Natural regrowth wave so player can reach 1,000,000 fruits!
  }
  world.markTreeChanged(tree, envTime);

  const toBag = Math.min(take, space);
  const overflow = take - toBag;
  save.load[tree.type] = (save.load[tree.type] || 0) + toBag;
  if (overflow > 0) {
    const val = Math.round(overflow * FRUIT_DEFS[tree.type].value * getSellMult());
    save.gold += val;
    save.totalEarned += val;
  }
  save.pickedByType[tree.type] = (save.pickedByType[tree.type] || 0) + take;
  checkStageUnlocks();
  persistSave();

  fruitSyncDirty = true;
  if (inVehicle) updateVehicleCargoVisuals();

  const actorPos = inVehicle ? vehicle.pos : player.pos;
  const origin = new THREE.Vector3(tree.x, tree.y + (tree.isGiant ? 6.5 : 4.2), tree.z);
  spawnHarvestBurst(origin, actorPos, FRUIT_DEFS[tree.type].color, isOneHit ? 36 : Math.min(12, take), isOneHit, tree.type);

  if (isOneHit) {
    sfx.playOneHitHarvest();
  } else {
    sfx.playPick(take);
  }
  player.pickAnim = 1.0;
  return true;
}

function triggerPrimaryAction() {
  if (gameState !== 'playing') return;
  sfx.unlock();

  // If on foot and standing right next to owned vehicle and looking at it, enter vehicle!
  if (!inVehicle && save.ownedGear.includes('tasima_arabasi')) {
    const dCar = Math.hypot(player.pos.x - vehicle.pos.x, player.pos.z - vehicle.pos.z);
    if (dCar < 3.6) {
      enterVehicle();
      return;
    }
  }

  const tree = findBestTreeInRange(getPickRange());
  if (tree) {
    harvestFromTree(tree, getPickPower(), false);
  }
}

function triggerOneHitSkill() {
  if (gameState !== 'playing') return;
  sfx.unlock();
  if ((save.skills.one_hit || 0) < 1) {
    sfx.playError();
    return;
  }
  if (oneHitCooldown > 0) {
    sfx.playError();
    return;
  }
  const tree = findBestTreeInRange(getPickRange() + 5.0);
  if (!tree) {
    sfx.playError();
    return;
  }
  if (harvestFromTree(tree, tree.remaining, true)) {
    oneHitCooldown = ONE_HIT_COOLDOWN; // Start strictly 200-second cooldown!
  }
}

// ---------- Seamless Market Auto-Sell ----------
let sellCooldown = 0;
function checkMarketAutoSell(dt) {
  if (sellCooldown > 0) {
    sellCooldown -= dt;
    return;
  }
  const load = getLoadCount();
  if (load <= 0) return;
  const actorPos = inVehicle ? vehicle.pos : player.pos;
  const d = Math.hypot(actorPos.x - MARKET_POS.x, actorPos.z - MARKET_POS.z);
  if (d < (inVehicle ? 9.5 : 7.0)) {
    const baseVal =
      (save.load.apple || 0) * FRUIT_DEFS.apple.value +
      (save.load.pear || 0) * FRUIT_DEFS.pear.value +
      (save.load.orange || 0) * FRUIT_DEFS.orange.value;
    const earned = Math.max(1, Math.round(baseVal * getSellMult()));
    save.gold += earned;
    save.totalEarned += earned;
    save.load = { apple: 0, pear: 0, orange: 0 };
    persistSave();
    updateVehicleCargoVisuals();
    spawnGoldSellSparkles(new THREE.Vector3(MARKET_POS.x, getTerrainHeight(MARKET_POS.x, MARKET_POS.z), MARKET_POS.z));
    sfx.playSell();
    sellCooldown = 1.2;
  }
}

// ---------- Enter / Exit Drivable Vehicle ----------
function enterVehicle() {
  if (!save.ownedGear.includes('tasima_arabasi') || inVehicle) return;
  inVehicle = true;
  character.root.parent?.remove(character.root);
  vehicle.driverSeat.add(character.root);
  character.root.position.set(0, -0.05, 0);
  character.root.rotation.set(0, Math.PI, 0);
  character.gearMount.visible = false;
  fpHand.visible = false;
  fpGearHolder.visible = false;
  sfx.playVehicleDoor(true);
  updateVehicleCargoVisuals();
}

function exitVehicle() {
  if (!inVehicle) return;
  inVehicle = false;
  vehicle.speed = 0;
  sfx.updateEngine(false, 0);
  vehicle.driverSeat.remove(character.root);
  scene.add(character.root);
  const sideX = Math.cos(vehicle.yaw) * -2.2;
  const sideZ = -Math.sin(vehicle.yaw) * -2.2;
  player.pos.set(vehicle.pos.x + sideX, getTerrainHeight(vehicle.pos.x + sideX, vehicle.pos.z + sideZ), vehicle.pos.z + sideZ);
  player.vel.set(0, 0, 0);
  character.gearMount.visible = true;
  sfx.playVehicleDoor(false);
}

// ---------- Geliştirme Kulübesi Modal (ONLY place for ALL upgrades!) ----------
let activeWsTab = 'gear';
function openWorkshop() {
  if (gameState !== 'playing') return;
  gameState = 'workshop';
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  sfx.updateEngine(false, 0);
  renderWorkshop();
  workshopOverlay.classList.remove('hidden');
  btnSprint.classList.add('hidden');
}

function closeWorkshop() {
  workshopOverlay.classList.add('hidden');
  workshopExitLock = true;
  gameState = 'playing';
  btnSprint.classList.remove('hidden');
}

function renderWorkshop() {
  const total = getTotalPicked();
  wsGold.textContent = save.gold.toLocaleString('tr-TR');
  wsLoad.textContent = `${getLoadCount().toLocaleString('tr-TR')} / ${getLoadCapacity().toLocaleString('tr-TR')}`;
  const st = getCurrentStageInfo();
  wsStage.textContent = st.title;
  wsStageDetail.textContent = st.detail;
  wsMillionText.textContent = `${total.toLocaleString('tr-TR')} / 1.000.000`;
  wsMillionFill.style.width = `${Math.min(100, (total / MILLION_GOAL) * 100)}%`;

  wsSound.textContent = sfx.enabled ? '🔊' : '🔇';

  // Tab 1: Sequential Gear (including drivable Toplama Arabası!)
  gearList.innerHTML = '';
  for (const g of GEAR_TIERS) {
    const owned = save.ownedGear.includes(g.id);
    const equipped = save.equippedGear === g.id;
    const reqMet = !g.req || save.ownedGear.includes(g.req);
    const canBuy = !owned && reqMet && save.gold >= g.cost;

    const card = document.createElement('div');
    card.className = `gear-card ${equipped ? 'equipped' : owned ? 'owned' : !reqMet ? 'locked' : ''}`;
    card.innerHTML = `
      <div>
        <div class="gear-top">
          <span class="gear-name">${g.emoji} ${g.name}</span>
          <span class="gear-meta">${g.capacity.toLocaleString('tr-TR')} meyve</span>
        </div>
        <p class="gear-desc">${g.desc}</p>
      </div>
    `;
    const btn = document.createElement('button');
    if (owned && g.drivable) {
      btn.className = 'gear-btn equip';
      btn.textContent = inVehicle ? 'Araçtan İn' : 'Aracı Çağır & Bin';
      btn.onclick = () => {
        if (inVehicle) {
          exitVehicle();
        } else {
          vehicle.pos.set(VEHICLE_SPAWN.x, getTerrainHeight(VEHICLE_SPAWN.x, VEHICLE_SPAWN.z), VEHICLE_SPAWN.z);
          vehicle.root.position.copy(vehicle.pos);
          vehicle.root.visible = true;
          enterVehicle();
        }
        closeWorkshop();
      };
    } else if (equipped) {
      btn.className = 'gear-btn done';
      btn.textContent = 'Kuşanılı';
      btn.disabled = true;
    } else if (owned) {
      btn.className = 'gear-btn equip';
      btn.textContent = 'Kuşan';
      btn.onclick = () => {
        save.equippedGear = g.id;
        rebuildHeldGear();
        persistSave();
        sfx.playEquip();
        renderWorkshop();
      };
    } else if (!reqMet) {
      const prev = getGearById(g.req);
      btn.className = 'gear-btn';
      btn.textContent = `Önce ${prev.name} gerekli`;
      btn.disabled = true;
    } else {
      btn.className = 'gear-btn';
      btn.textContent = `Satın Al (${g.cost.toLocaleString('tr-TR')} Altın)`;
      btn.disabled = !canBuy;
      btn.onclick = () => {
        if (save.gold < g.cost) return;
        save.gold -= g.cost;
        save.ownedGear.push(g.id);
        if (g.drivable) {
          vehicle.root.visible = true;
          vehicle.pos.set(VEHICLE_SPAWN.x, getTerrainHeight(VEHICLE_SPAWN.x, VEHICLE_SPAWN.z), VEHICLE_SPAWN.z);
          vehicle.root.position.copy(vehicle.pos);
        } else {
          save.equippedGear = g.id;
          rebuildHeldGear();
        }
        persistSave();
        sfx.playBuyGear();
        renderWorkshop();
      };
    }
    card.appendChild(btn);
    gearList.appendChild(card);
  }

  // Tab 2: Skills (including Tek Vuruş Hasat — 200s cooldown!)
  skillsList.innerHTML = '';
  for (const sk of SKILL_DEFS) {
    const lv = save.skills[sk.id] || 0;
    const maxed = lv >= sk.max;
    const cost = Math.round(sk.baseCost * Math.pow(sk.mult, lv));
    const card = document.createElement('div');
    card.className = `gear-card ${maxed ? 'owned' : ''}`;

    let statusBadge = `Sv ${lv}/${sk.max}`;
    if (sk.id === 'one_hit' && lv >= 1) {
      statusBadge = oneHitCooldown > 0 ? `Dolum: ${Math.ceil(oneHitCooldown)} sn` : 'Hazır (200 sn)';
    }

    card.innerHTML = `
      <div>
        <div class="gear-top">
          <span class="gear-name">${sk.name}</span>
          <span class="gear-meta">${statusBadge}</span>
        </div>
        <p class="gear-desc">${sk.desc}</p>
      </div>
    `;
    const btn = document.createElement('button');
    if (maxed) {
      btn.className = 'gear-btn done';
      btn.textContent = sk.id === 'one_hit' ? 'Açık (Q / Sağ Tık)' : 'Maksimum Seviye';
      btn.disabled = true;
    } else {
      btn.className = 'gear-btn';
      btn.textContent = `Geliştir (${cost.toLocaleString('tr-TR')} Altın)`;
      btn.disabled = save.gold < cost;
      btn.onclick = () => {
        if (save.gold < cost) return;
        save.gold -= cost;
        save.skills[sk.id] = lv + 1;
        persistSave();
        sfx.playBuyGear();
        renderWorkshop();
      };
    }
    card.appendChild(btn);
    skillsList.appendChild(card);
  }

  gearList.classList.toggle('hidden', activeWsTab !== 'gear');
  skillsList.classList.toggle('hidden', activeWsTab !== 'skills');
}

document.querySelectorAll('.ws-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeWsTab = tab.dataset.tab;
    document.querySelectorAll('.ws-tab').forEach((t) => t.classList.toggle('active', t === tab));
    renderWorkshop();
  });
});

// ---------- Pause Menu ----------
function openPause() {
  if (gameState !== 'playing') return;
  gameState = 'pause';
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  sfx.updateEngine(false, 0);
  document.getElementById('stat-total').textContent = `${getTotalPicked().toLocaleString('tr-TR')} / 1.000.000`;
  document.getElementById('stat-mix').textContent = `${save.pickedByType.apple.toLocaleString('tr-TR')} / ${save.pickedByType.pear.toLocaleString('tr-TR')} / ${save.pickedByType.orange.toLocaleString('tr-TR')}`;
  document.getElementById('stat-gold-load').textContent = `${save.gold.toLocaleString('tr-TR')} Altın • ${getLoadCount().toLocaleString('tr-TR')} / ${getLoadCapacity().toLocaleString('tr-TR')}`;
  document.getElementById('stat-onehit').textContent =
    (save.skills.one_hit || 0) < 1
      ? 'Kilitli (Geliştirme Kulübesinden aç)'
      : oneHitCooldown > 0
      ? `Yeniden doluyor (${Math.ceil(oneHitCooldown)} sn / 200 sn)`
      : 'Hazır (Q / Sağ Tık)';
  pauseOverlay.classList.remove('hidden');
  setGameplayHudVisible(false);
}

function closePause() {
  pauseOverlay.classList.add('hidden');
  gameState = 'playing';
  setGameplayHudVisible(true);
}

// ---------- Controls (PC & Invisible Touch Gestures) ----------
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    sprintHeld = true;
    btnSprint.classList.add('active');
  }
  if (e.code === 'Escape' || e.code === 'Tab') {
    e.preventDefault();
    if (gameState === 'workshop') closeWorkshop();
    else if (gameState === 'pause') closePause();
    else if (gameState === 'playing') openPause();
  }
  if (gameState !== 'playing') return;

  if (e.code === 'Space') {
    e.preventDefault();
    triggerPrimaryAction();
  } else if (e.code === 'KeyQ') {
    triggerOneHitSkill();
  } else if (e.code === 'KeyL') {
    applyMood(moodIdx + 1);
  } else if (e.code === 'KeyE') {
    if (inVehicle) {
      exitVehicle();
    } else if (save.ownedGear.includes('tasima_arabasi') && Math.hypot(player.pos.x - vehicle.pos.x, player.pos.z - vehicle.pos.z) < 5.2) {
      enterVehicle();
    } else if (Math.hypot(player.pos.x - WORKSHOP_POS.x, player.pos.z - WORKSHOP_POS.z) < 8.5) {
      openWorkshop();
    }
  } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
    const idx = Number(e.code.slice(-1)) - 1;
    const g = GEAR_TIERS[idx];
    if (g && save.ownedGear.includes(g.id)) {
      save.equippedGear = g.id;
      rebuildHeldGear();
      persistSave();
      sfx.playEquip();
    }
  } else if (e.code === 'Digit4' && save.ownedGear.includes('tasima_arabasi')) {
    if (inVehicle) exitVehicle();
    else if (Math.hypot(player.pos.x - vehicle.pos.x, player.pos.z - vehicle.pos.z) < 12) enterVehicle();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    sprintHeld = false;
    btnSprint.classList.remove('active');
  }
});

// Pointer Lock + Mouse Look + Click Harvest + Right-Click One-Hit Skill
let draggingMouse = false;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (gameState !== 'playing') return;
  sfx.unlock();
  if (e.button === 2) {
    triggerOneHitSkill();
    return;
  }
  if (!isTouchDevice && document.pointerLockElement !== canvas) {
    canvas.requestPointerLock?.();
  }
  draggingMouse = true;
  triggerPrimaryAction();
});
window.addEventListener('mouseup', () => { draggingMouse = false; });
document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === canvas; });

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'playing') return;
  if (!pointerLocked && !draggingMouse) return;
  const s = settings.sensitivity || 1.0;
  player.targetYaw -= e.movementX * 0.0022 * s;
  player.targetPitch = Math.max(-0.72, Math.min(0.62, player.targetPitch - e.movementY * 0.002 * s));
});

// Sprint Button (The SOLE visible on-screen control — works via touch hold OR mouse click toggle!)
btnSprint.addEventListener('touchstart', (e) => {
  e.preventDefault();
  sprintHeld = true;
  btnSprint.classList.add('active');
});
btnSprint.addEventListener('touchend', (e) => {
  e.preventDefault();
  sprintHeld = false;
  btnSprint.classList.remove('active');
});
btnSprint.addEventListener('mousedown', (e) => {
  e.stopPropagation();
  sprintHeld = !sprintHeld;
  btnSprint.classList.toggle('active', sprintHeld);
});

// Visible Virtual Joystick (Stick — works with touch AND mouse drag!)
const touchJoy = { active: false, id: null, sx: 0, sy: 0, dx: 0, dy: 0 };
const touchCam = { active: false, id: null, lx: 0, ly: 0, moved: 0, lastTap: 0 };

function updateJoyKnob() {
  if (!joyKnob) return;
  joyKnob.style.transform = `translate(${touchJoy.dx * 34}px, ${touchJoy.dy * 34}px)`;
}

joyZone.addEventListener('pointerdown', (e) => {
  if (gameState !== 'playing') return;
  e.stopPropagation();
  const rect = joyZone.getBoundingClientRect();
  touchJoy.active = true;
  touchJoy.id = e.pointerId;
  touchJoy.sx = rect.left + rect.width * 0.5;
  touchJoy.sy = rect.top + rect.height * 0.5;
  joyZone.setPointerCapture?.(e.pointerId);
  const rx = (e.clientX - touchJoy.sx) / 48;
  const ry = (e.clientY - touchJoy.sy) / 48;
  const mag = Math.hypot(rx, ry);
  const clamp = mag > 1 ? 1 / mag : 1;
  touchJoy.dx = rx * clamp;
  touchJoy.dy = ry * clamp;
  updateJoyKnob();
});

joyZone.addEventListener('pointermove', (e) => {
  if (!touchJoy.active || e.pointerId !== touchJoy.id) return;
  const rx = (e.clientX - touchJoy.sx) / 48;
  const ry = (e.clientY - touchJoy.sy) / 48;
  const mag = Math.hypot(rx, ry);
  const clamp = mag > 1 ? 1 / mag : 1;
  touchJoy.dx = rx * clamp;
  touchJoy.dy = ry * clamp;
  updateJoyKnob();
});

const resetTouchJoy = (e) => {
  if (touchJoy.active && (!e || e.pointerId === touchJoy.id)) {
    touchJoy.active = false;
    touchJoy.dx = 0;
    touchJoy.dy = 0;
    updateJoyKnob();
  }
};
joyZone.addEventListener('pointerup', resetTouchJoy);
joyZone.addEventListener('pointercancel', resetTouchJoy);

lookZone.addEventListener('touchstart', (e) => {
  if (gameState !== 'playing') return;
  const t = e.changedTouches[0];
  touchCam.active = true;
  touchCam.id = t.identifier;
  touchCam.lx = t.clientX;
  touchCam.ly = t.clientY;
  touchCam.moved = 0;
}, { passive: true });

lookZone.addEventListener('touchmove', (e) => {
  if (!touchCam.active) return;
  const s = settings.sensitivity || 1.0;
  for (const t of e.changedTouches) {
    if (t.identifier === touchCam.id) {
      const dx = t.clientX - touchCam.lx;
      const dy = t.clientY - touchCam.ly;
      touchCam.lx = t.clientX;
      touchCam.ly = t.clientY;
      touchCam.moved += Math.hypot(dx, dy);
      player.targetYaw -= dx * 0.0048 * s;
      player.targetPitch = Math.max(-0.72, Math.min(0.62, player.targetPitch - dy * 0.004 * s));
    }
  }
}, { passive: true });

lookZone.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchCam.id) {
      touchCam.active = false;
      if (touchCam.moved < 16) {
        const now = performance.now();
        if (now - touchCam.lastTap < 310) {
          if (inVehicle) exitVehicle();
          else triggerOneHitSkill();
        } else {
          triggerPrimaryAction();
        }
        touchCam.lastTap = now;
      }
    }
  }
}, { passive: true });

// Settings Modal Helpers
let settingsReturnTo = 'start'; // 'start' | 'pause'
function applyGraphicsQuality() {
  renderer.setPixelRatio(settings.highGfx ? Math.min(window.devicePixelRatio || 1, 2.0) : 1.0);
  renderer.setSize(window.innerWidth, window.innerHeight);
  sunLight.shadow.mapSize.set(settings.highGfx ? 1536 : 512, settings.highGfx ? 1536 : 512);
  postFX.resize();
}
function syncSettingsUI() {
  setSound.textContent = sfx.enabled ? 'Açık' : 'Kapalı';
  setSound.classList.toggle('active', sfx.enabled);
  setMood.textContent = MOODS[moodIdx].name.replace('Keskin ', '');
  setGfx.textContent = settings.highGfx ? 'Yüksek' : 'Akıcı';
  setGfx.classList.toggle('active', settings.highGfx);
  setSens.value = String(settings.sensitivity);
  setSensVal.textContent = `${Number(settings.sensitivity).toFixed(1)}×`;
  btnSound.textContent = sfx.enabled ? '🔊' : '🔇';
  wsSound.textContent = sfx.enabled ? '🔊' : '🔇';
  if (menuProgress) menuProgress.textContent = `${getTotalPicked().toLocaleString('tr-TR')} / 1.000.000 Meyve`;
}
function openSettings(from = 'start') {
  settingsReturnTo = from;
  if (from === 'pause') pauseOverlay.classList.add('hidden');
  syncSettingsUI();
  settingsOverlay.classList.remove('hidden');
}
function closeSettings() {
  settingsOverlay.classList.add('hidden');
  if (settingsReturnTo === 'pause') pauseOverlay.classList.remove('hidden');
}
syncSettingsUI();
applyGraphicsQuality();

// Action Pad & Mini HUD Buttons
btnPick.addEventListener('click', (e) => { e.stopPropagation(); triggerPrimaryAction(); });
btnOneHit.addEventListener('click', (e) => { e.stopPropagation(); triggerOneHitSkill(); });
btnVehicle.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!save.ownedGear.includes('tasima_arabasi')) return;
  if (inVehicle) exitVehicle();
  else enterVehicle();
});
btnMood.addEventListener('click', (e) => { e.stopPropagation(); applyMood(moodIdx + 1); syncSettingsUI(); });
btnSound.addEventListener('click', (e) => {
  e.stopPropagation();
  settings.sound = !sfx.enabled;
  sfx.setEnabled(settings.sound);
  persistSettings();
  syncSettingsUI();
});
btnMenu.addEventListener('click', (e) => { e.stopPropagation(); openPause(); });

// Main Menu & Settings Bindings
btnPlay.addEventListener('click', () => {
  sfx.unlock();
  startOverlay.classList.add('hidden');
  setGameplayHudVisible(true);
  syncSettingsUI();
  try { window.screen?.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch {}
  gameState = 'playing';
});
btnSettings.addEventListener('click', () => { sfx.unlock(); openSettings('start'); });
btnSettingsClose.addEventListener('click', closeSettings);
btnSettingsBack.addEventListener('click', closeSettings);
setSound.addEventListener('click', () => {
  settings.sound = !sfx.enabled;
  sfx.setEnabled(settings.sound);
  persistSettings();
  syncSettingsUI();
});
setMood.addEventListener('click', () => { applyMood(moodIdx + 1); syncSettingsUI(); });
setGfx.addEventListener('click', () => {
  settings.highGfx = !settings.highGfx;
  persistSettings();
  applyGraphicsQuality();
  syncSettingsUI();
});
setSens.addEventListener('input', () => {
  settings.sensitivity = Number(setSens.value) || 1.0;
  persistSettings();
  setSensVal.textContent = `${settings.sensitivity.toFixed(1)}×`;
});

wsClose.addEventListener('click', closeWorkshop);
wsMood.addEventListener('click', () => { applyMood(moodIdx + 1); syncSettingsUI(); });
wsSound.addEventListener('click', () => {
  settings.sound = !sfx.enabled;
  sfx.setEnabled(settings.sound);
  persistSettings();
  syncSettingsUI();
});

btnResume.addEventListener('click', closePause);
btnPauseSettings.addEventListener('click', () => openSettings('pause'));
btnHome.addEventListener('click', () => {
  if (inVehicle) exitVehicle();
  player.pos.set(0, getTerrainHeight(0, 14), 14);
  player.vel.set(0, 0, 0);
  closePause();
});
btnMainMenu.addEventListener('click', () => {
  pauseOverlay.classList.add('hidden');
  setGameplayHudVisible(false);
  syncSettingsUI();
  startOverlay.classList.remove('hidden');
  gameState = 'start';
});
btnReset.addEventListener('click', () => {
  localStorage.removeItem(SAVE_KEY);
  save = createDefaultSave();
  if (inVehicle) exitVehicle();
  vehicle.root.visible = false;
  oneHitCooldown = 0;
  world.resetTrees();
  world.updateStreaming(0, 14, envTime);
  fruitSyncDirty = true;
  rebuildHeldGear();
  updateVehicleCargoVisuals();
  player.pos.set(0, getTerrainHeight(0, 14), 14);
  closePause();
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(settings.highGfx ? Math.min(window.devicePixelRatio || 1, 2.0) : 1.0);
  renderer.setSize(w, h);
  postFX.resize();
});

// ---------- Collision Resolution (respecting Stage Gates & Estate Boundaries) ----------
function resolveCollisions(pos, radius) {
  // Keep inside valley boundary
  const dCenter = Math.hypot(pos.x, pos.z);
  if (dCenter > PLAY_RADIUS - 2) {
    const k = (PLAY_RADIUS - 2) / dCenter;
    pos.x *= k;
    pos.z *= k;
  }

  // Keep out of deep pond water
  const dPond = Math.hypot(pos.x - POND_POS.x, pos.z - POND_POS.z);
  if (dPond < POND_POS.r - 1.5) {
    const push = (POND_POS.r - 1.5) / (dPond || 1);
    pos.x = POND_POS.x + (pos.x - POND_POS.x) * push;
    pos.z = POND_POS.z + (pos.z - POND_POS.z) * push;
  }

  // Locked orchard sector barriers (inner base wall + dividing valley walls!)
  for (const key of ['pear', 'orange']) {
    if (save.unlocked[key]) continue;
    const o = ORCHARDS[key];
    pushOutOfOrchard(o, pos, radius + 1.2);
    for (const b of world.gateBarriers[key]) {
      const db = Math.hypot(pos.x - b.x, pos.z - b.z);
      if (db < b.r + radius) {
        const push = (b.r + radius) / (db || 1);
        pos.x = b.x + (pos.x - b.x) * push;
        pos.z = b.z + (pos.z - b.z) * push;
      }
    }
  }

  // Static solid colliders (buildings, trees, fountain, pillars)
  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const minD = c.r + radius;
    const dSq = dx * dx + dz * dz;
    if (dSq < minD * minD && dSq > 0.0001) {
      const d = Math.sqrt(dSq);
      const push = (minD - d) / d;
      pos.x += dx * push;
      pos.z += dz * push;
    }
  }
}

// ---------- Live HUD & Minimap (Strictly NO "toplandı" text!) ----------
let hudTick = 0;
function drawMinimap() {
  if (!mmCtx) return;
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const actorPos = inVehicle ? vehicle.pos : player.pos;
  const distOrigin = Math.hypot(actorPos.x, actorPos.z);
  // Adaptive radar zoom: tight 150m view right at base, zooms out smoothly up to 66km deep inside orchards!
  const viewR = Math.min(66000, Math.max(150, distOrigin * 1.55));
  const scale = (w * 0.46) / viewR;

  mmCtx.clearRect(0, 0, w, h);
  mmCtx.fillStyle = '#253020';
  mmCtx.fillRect(0, 0, w, h);

  // 3 Colossal 120° Sector Orchards starting just 92m from base!
  Object.values(ORCHARDS).forEach((o) => {
    const unlocked = save.unlocked[o.id];
    const rIn = o.innerR * scale;
    const rOut = Math.min(w * 0.72, o.outerR * scale);
    const a0 = o.centerAng - o.halfSpan + 0.015;
    const a1 = o.centerAng + o.halfSpan - 0.015;
    mmCtx.beginPath();
    mmCtx.arc(cx, cy, rOut, a0, a1, false);
    mmCtx.arc(cx, cy, rIn, a1, a0, true);
    mmCtx.closePath();
    mmCtx.fillStyle = unlocked
      ? (o.id === 'apple' ? 'rgba(168,46,42,0.52)' : o.id === 'pear' ? 'rgba(128,154,54,0.52)' : 'rgba(214,108,32,0.52)')
      : 'rgba(60,60,56,0.56)';
    mmCtx.fill();
    mmCtx.strokeStyle = unlocked ? 'rgba(235,215,175,0.45)' : 'rgba(140,140,130,0.32)';
    mmCtx.lineWidth = 1;
    mmCtx.stroke();
  });

  // Roads
  mmCtx.strokeStyle = 'rgba(220, 194, 148, 0.65)';
  mmCtx.lineWidth = 1.6;
  for (const [ax, az, bx, bz] of ROAD_SEGMENTS) {
    mmCtx.beginPath();
    mmCtx.moveTo(cx + ax * scale, cy + az * scale);
    mmCtx.lineTo(cx + bx * scale, cy + bz * scale);
    mmCtx.stroke();
  }

  // Southern Lake
  mmCtx.beginPath();
  mmCtx.arc(cx + POND_POS.x * scale, cy + POND_POS.z * scale, Math.max(2.2, POND_POS.r * scale), 0, Math.PI * 2);
  mmCtx.fillStyle = 'rgba(46, 114, 138, 0.85)';
  mmCtx.fill();

  // Village Base Plaza
  mmCtx.beginPath();
  mmCtx.arc(cx, cy, Math.max(3.6, 28 * scale), 0, Math.PI * 2);
  mmCtx.fillStyle = 'rgba(226, 208, 178, 0.9)';
  mmCtx.fill();

  // Workshop & Market markers
  if (viewR < 1600) {
    mmCtx.fillStyle = '#5eead4';
    mmCtx.fillRect(cx + WORKSHOP_POS.x * scale - 2.5, cy + WORKSHOP_POS.z * scale - 2.5, 5, 5);
    mmCtx.fillStyle = '#fbbf24';
    mmCtx.fillRect(cx + MARKET_POS.x * scale - 2.5, cy + MARKET_POS.z * scale - 2.5, 5, 5);
  }

  // Owned Vehicle marker
  if (save.ownedGear.includes('tasima_arabasi') && !inVehicle) {
    mmCtx.fillStyle = '#86efac';
    mmCtx.fillRect(cx + vehicle.pos.x * scale - 2.5, cy + vehicle.pos.z * scale - 2.5, 5, 5);
  }

  // Player directional arrow
  const px = cx + actorPos.x * scale;
  const py = cy + actorPos.z * scale;
  const heading = inVehicle ? vehicle.yaw : player.yaw;
  mmCtx.save();
  mmCtx.translate(px, py);
  mmCtx.rotate(-heading);
  mmCtx.fillStyle = '#fffaf0';
  mmCtx.beginPath();
  mmCtx.moveTo(0, -5);
  mmCtx.lineTo(3.8, 4);
  mmCtx.lineTo(0, 2.2);
  mmCtx.lineTo(-3.8, 4);
  mmCtx.closePath();
  mmCtx.fill();
  mmCtx.restore();
}

function updateHUD() {
  const total = getTotalPicked();
  const actorPos = inVehicle ? vehicle.pos : player.pos;
  hudGold.textContent = save.gold.toLocaleString('tr-TR');
  hudLoad.textContent = `${getLoadCount().toLocaleString('tr-TR')} / ${getLoadCapacity().toLocaleString('tr-TR')}`;
  hudZone.textContent = getZoneName(actorPos.x, actorPos.z);
  hudStage.textContent = getCurrentStageInfo().title;
  hudMillion.textContent = `${total.toLocaleString('tr-TR')} / 1.000.000`;
  hudMillionFill.style.width = `${Math.min(100, (total / MILLION_GOAL) * 100)}%`;

  const ohUnlocked = (save.skills.one_hit || 0) >= 1;
  btnOneHit.classList.toggle('ready', ohUnlocked && oneHitCooldown <= 0);
  btnOneHit.classList.toggle('cooling', ohUnlocked && oneHitCooldown > 0);
  if (!ohUnlocked) ohLabel.textContent = '🔒';
  else if (oneHitCooldown > 0) ohLabel.textContent = `${Math.ceil(oneHitCooldown)}s`;
  else ohLabel.textContent = 'HAZIR';

  const hasCar = save.ownedGear.includes('tasima_arabasi');
  btnVehicle.classList.toggle('hidden', !hasCar);
  if (hasCar) btnVehicle.textContent = inVehicle ? '🚶' : '🚜';

  drawMinimap();
}

// ---------- Main Realistic Animation & Physics Loop ----------
const clock = new THREE.Clock();
let envTime = 0;
let cricketTimer = 4;
let birdTimer = 6;
let driveHarvestTick = 0;

function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, clock.getDelta());
  envTime += dt;
  hudTick -= dt;
  if (gameState === 'playing' && hudTick <= 0) {
    updateHUD();
    hudTick = 0.12;
  }

  // Smoothly swing open unlocked wrought-iron estate gates
  for (const key of ['pear', 'orange']) {
    const target = save.unlocked[key] ? 1 : 0;
    for (const gv of world.gateVisuals[key]) {
      gv.openProgress += (target - gv.openProgress) * (1 - Math.exp(-3.2 * dt));
      gv.leftLeaf.rotation.y = -gv.openProgress * 1.48;
      gv.rightLeaf.rotation.y = gv.openProgress * 1.48;
    }
  }

  // Cooldowns & Tree Regrowth / Shake Damping
  if (oneHitCooldown > 0) oneHitCooldown = Math.max(0, oneHitCooldown - dt);
  let anyTreeAnimated = false;
  for (let i = 0; i < world.trees.length; i++) {
    const t = world.trees[i];
    if (t.shakeTimer > 0) {
      t.shakeTimer = Math.max(0, t.shakeTimer - dt * 1.6);
      anyTreeAnimated = true;
    }
    if (t.remaining <= 0 && t.regrowTimer > 0) {
      t.regrowTimer -= dt;
      if (t.regrowTimer <= 0) {
        t.remaining = t.maxFruits;
        world.markTreeChanged(t, envTime);
        fruitSyncDirty = true;
      }
    }
  }

  // Smooth camera yaw/pitch damping (realistic fluid head/camera motion!)
  const camDamp = 1 - Math.exp(-16 * dt);
  player.yaw += (player.targetYaw - player.yaw) * camDamp;
  player.pitch += (player.targetPitch - player.pitch) * camDamp;

  // Input axes
  let inFwd = 0;
  let inStrafe = 0;
  if (gameState === 'playing') {
    if (keys.KeyW || keys.ArrowUp) inFwd += 1;
    if (keys.KeyS || keys.ArrowDown) inFwd -= 1;
    if (keys.KeyD || keys.ArrowRight) inStrafe += 1;
    if (keys.KeyA || keys.ArrowLeft) inStrafe -= 1;
    if (touchJoy.active) {
      inFwd -= touchJoy.dy;
      inStrafe += touchJoy.dx;
    }
  }

  const moving = Math.hypot(inFwd, inStrafe) > 0.08;
  const sprinting = sprintHeld && moving && player.stamina > 2;
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - dt * 22);
  } else {
    player.stamina = Math.min(100, player.stamina + dt * 17);
  }
  // Update Sprint circular stamina arc (ONLY HUD element!)
  sprintArc.style.strokeDashoffset = String(176 * (1 - player.stamina / 100));

  if (gameState === 'playing') {
    if (inVehicle) {
      // ---------- REALISTIC DRIVABLE VEHICLE PHYSICS ----------
      const maxSpeed = sprinting ? 95 : 48;
      const accel = inFwd > 0 ? 44 : inFwd < 0 ? 30 : 0;
      if (Math.abs(inFwd) > 0.05) {
        vehicle.speed += inFwd * accel * dt;
      } else {
        vehicle.speed *= Math.exp(-2.8 * dt);
      }
      vehicle.speed = Math.max(-20, Math.min(maxSpeed, vehicle.speed));

      const targetSteer = -inStrafe * 0.56;
      vehicle.steer += (targetSteer - vehicle.steer) * (1 - Math.exp(-9 * dt));

      const turnFactor = Math.min(1, Math.abs(vehicle.speed) / 4.2) * (vehicle.speed >= 0 ? 1 : -1);
      vehicle.yaw += vehicle.steer * turnFactor * 2.35 * dt;

      vehicle.pos.x -= Math.sin(vehicle.yaw) * vehicle.speed * dt;
      vehicle.pos.z -= Math.cos(vehicle.yaw) * vehicle.speed * dt;
      resolveCollisions(vehicle.pos, 1.85);

      const gH = getTerrainHeight(vehicle.pos.x, vehicle.pos.z);
      vehicle.pos.y += (gH - vehicle.pos.y) * (1 - Math.exp(-16 * dt));

      // Terrain slope pitch & roll alignment + dynamic acceleration suspension!
      const sinY = Math.sin(vehicle.yaw), cosY = Math.cos(vehicle.yaw);
      const hFront = getTerrainHeight(vehicle.pos.x - sinY * 1.4, vehicle.pos.z - cosY * 1.4);
      const hBack = getTerrainHeight(vehicle.pos.x + sinY * 1.4, vehicle.pos.z + cosY * 1.4);
      const hLeft = getTerrainHeight(vehicle.pos.x - cosY * 0.95, vehicle.pos.z + sinY * 0.95);
      const hRight = getTerrainHeight(vehicle.pos.x + cosY * 0.95, vehicle.pos.z - sinY * 0.95);
      const terrainPitch = Math.atan2(hFront - hBack, 2.8);
      const terrainRoll = Math.atan2(hLeft - hRight, 1.9);

      const suspPitch = -inFwd * 0.032;
      const suspRoll = vehicle.steer * (vehicle.speed / 65) * 0.065;
      vehicle.pitch += (terrainPitch + suspPitch - vehicle.pitch) * (1 - Math.exp(-10 * dt));
      vehicle.roll += (terrainRoll + suspRoll - vehicle.roll) * (1 - Math.exp(-10 * dt));

      vehicle.root.position.copy(vehicle.pos);
      vehicle.root.rotation.order = 'YXZ';
      vehicle.root.rotation.set(vehicle.pitch, vehicle.yaw, vehicle.roll);

      // Spin all 4 wheels & turn front wheels + interior steering wheel!
      const wheelRotDelta = -(vehicle.speed * dt) / 0.42;
      vehicle.wheelSpinMeshes.forEach((w) => { w.rotation.x += wheelRotDelta; });
      vehicle.frontSteerPivots.forEach((p) => { p.rotation.y = vehicle.steer; });
      vehicle.steeringWheel.rotation.z = vehicle.steer * 2.2;

      player.pos.copy(vehicle.pos);
      animateCharacter(character, dt, { seated: true, steerAngle: vehicle.steer });
      sfx.updateEngine(true, vehicle.speed / 64);

      // Smooth drive-by proximity harvest when cruising slowly through unlocked orchards!
      driveHarvestTick -= dt;
      if (driveHarvestTick <= 0 && Math.abs(vehicle.speed) > 1.5 && getLoadCount() < getLoadCapacity()) {
        const nearTree = findBestTreeInRange(7.5);
        if (nearTree) {
          harvestFromTree(nearTree, Math.round(getPickPower() * 0.45), false);
          driveHarvestTick = 0.42;
        }
      }

      // Rear tire dirt dust plumes & fading tread tracks
      if (Math.abs(vehicle.speed) > 2.2) {
        dustTimer -= dt;
        trackTimer -= dt;
        const rSin = Math.sin(vehicle.yaw), rCos = Math.cos(vehicle.yaw);
        if (dustTimer <= 0) {
          [-0.95, 0.95].forEach((side) => {
            const dx = vehicle.pos.x + rSin * 1.35 + rCos * side;
            const dz = vehicle.pos.z + rCos * 1.35 - rSin * side;
            spawnDustPuff(dx, getTerrainHeight(dx, dz), dz, 0.95 + Math.min(0.8, Math.abs(vehicle.speed) / 28));
          });
          dustTimer = 0.08;
        }
        if (trackTimer <= 0) {
          [-0.95, 0.95].forEach((side) => {
            const tx = vehicle.pos.x + rSin * 1.2 + rCos * side;
            const tz = vehicle.pos.z + rCos * 1.2 - rSin * side;
            spawnTireTrack(tx, getTerrainHeight(tx, tz), tz, vehicle.yaw);
          });
          trackTimer = 0.14;
        }
      }

      // Smooth chase / cockpit camera
      const targetFov = sprinting ? 74 : 62;
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();

      if (thirdPerson) {
        // Gentle auto-follow yaw behind vehicle unless user actively looks around
        const idealCamPos = new THREE.Vector3(
          vehicle.pos.x + Math.sin(vehicle.yaw) * 7.2,
          vehicle.pos.y + 3.45,
          vehicle.pos.z + Math.cos(vehicle.yaw) * 7.2
        );
        player.smoothCamPos.lerp(idealCamPos, 1 - Math.exp(-7.5 * dt));
        camera.position.copy(player.smoothCamPos);
        camera.lookAt(vehicle.pos.x - Math.sin(vehicle.yaw) * 4.5, vehicle.pos.y + 1.45, vehicle.pos.z - Math.cos(vehicle.yaw) * 4.5);
      } else {
        const eye = new THREE.Vector3(-0.36, 1.58, -0.02).applyEuler(vehicle.root.rotation).add(vehicle.pos);
        camera.position.copy(eye);
        camera.rotation.set(player.pitch, vehicle.yaw, -vehicle.roll * 0.45, 'YXZ');
      }
    } else {
      // ---------- REALISTIC ON-FOOT WALKING & SPRINTING PHYSICS ----------
      sfx.updateEngine(false, 0);
      const speedCap = getMoveSpeed() * (sprinting ? 1.72 : 1.0);
      const fwdX = -Math.sin(player.yaw);
      const fwdZ = -Math.cos(player.yaw);
      const rightX = Math.cos(player.yaw);
      const rightZ = -Math.sin(player.yaw);

      let wishX = fwdX * inFwd + rightX * inStrafe;
      let wishZ = fwdZ * inFwd + rightZ * inStrafe;
      const wishLen = Math.hypot(wishX, wishZ);
      if (wishLen > 1) { wishX /= wishLen; wishZ /= wishLen; }

      // Realistic exponential acceleration & deceleration damping (zero robotic snapping!)
      const accelDamp = 1 - Math.exp(-(moving ? 9.5 : 11.5) * dt);
      player.vel.x += (wishX * speedCap - player.vel.x) * accelDamp;
      player.vel.z += (wishZ * speedCap - player.vel.z) * accelDamp;

      player.pos.x += player.vel.x * dt;
      player.pos.z += player.vel.z * dt;
      resolveCollisions(player.pos, 0.58);

      const targetGroundY = getTerrainHeight(player.pos.x, player.pos.z);
      player.pos.y += (targetGroundY - player.pos.y) * (1 - Math.exp(-18 * dt));

      const horizSpeed = Math.hypot(player.vel.x, player.vel.z);
      const speedNorm = Math.min(1.5, horizSpeed / 7.8);
      if (horizSpeed > 0.6) {
        sfx.playStep(sprinting);
        // Subtle sprint foot dust puffs
        if (sprinting) {
          dustTimer -= dt;
          if (dustTimer <= 0) {
            spawnDustPuff(player.pos.x + (Math.random() - 0.5) * 0.4, player.pos.y, player.pos.z + (Math.random() - 0.5) * 0.4, 0.65);
            dustTimer = 0.16;
          }
        }
        // Smoothly rotate character body along movement velocity vector!
        const desiredCharYaw = Math.atan2(-player.vel.x, -player.vel.z);
        let diff = desiredCharYaw - player.charYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.charYaw += diff * (1 - Math.exp(-11 * dt));
      }

      player.pickAnim = Math.max(0, player.pickAnim - dt * 3.0);

      // Update realistic articulated 3D character pose & walking animation!
      character.root.visible = thirdPerson;
      character.root.position.copy(player.pos);
      character.root.rotation.set(0, player.charYaw, 0);
      animateCharacter(character, dt, {
        speedNorm,
        sprinting,
        picking: player.pickAnim,
        seated: false,
      });

      // First-person realistic hand sway + smooth walking stride bob + dynamic tree canopy shade!
      fpHand.visible = !thirdPerson;
      fpGearHolder.visible = !thirdPerson;
      if (!thirdPerson) {
        const gPh = character.gaitPhase;
        const bobAmp = Math.min(1, speedNorm) * (sprinting ? 0.042 : 0.022);
        fpHand.position.set(
          0.36 + Math.cos(gPh) * bobAmp * 0.8,
          -0.28 + Math.abs(Math.sin(gPh)) * bobAmp + Math.sin(envTime * 2.1) * 0.005 + player.pickAnim * 0.14,
          -0.52 - player.pickAnim * 0.24
        );
        fpHand.rotation.x = player.pickAnim * 0.42;
        fpGearHolder.position.set(
          -0.22 - Math.cos(gPh) * bobAmp * 0.6,
          -0.35 + Math.abs(Math.sin(gPh)) * bobAmp * 0.85,
          -0.62
        );
        // Subtle golden glint on wristwatch when 200s One-Hit skill is unlocked & ready
        if (fpHand.userData.readyHalo) {
          const ready = (save.skills.one_hit || 0) >= 1 && oneHitCooldown <= 0;
          fpHand.userData.readyHalo.material.opacity = ready ? 0.45 + Math.sin(envTime * 4) * 0.2 : 0;
        }
        // Check if stepping beneath an orchard tree canopy to tint hand & basket cool shaded
        let underCanopy = false;
        for (let i = 0; i < world.trees.length; i++) {
          const tr = world.trees[i];
          const rr = tr.isGiant ? 5.8 : 3.2;
          if (Math.abs(player.pos.x - tr.x) < rr && Math.abs(player.pos.z - tr.z) < rr) {
            if (Math.hypot(player.pos.x - tr.x, player.pos.z - tr.z) < rr) {
              underCanopy = true;
              break;
            }
          }
        }
        const targetShade = underCanopy ? 0.66 : 1.0;
        currentHandShade += (targetShade - currentHandShade) * (1 - Math.exp(-6.5 * dt));
        for (let i = 0; i < fpShadeMaterials.length; i++) {
          fpShadeMaterials[i].color.copy(fpShadeBaseColors[i]).multiplyScalar(currentHandShade);
        }
      }

      // Spin wheelbarrow wheel smoothly when walking
      if (tpGearObj?.wheels?.length && horizSpeed > 0.1) {
        tpGearObj.wheels.forEach((w) => { w.rotation.x -= horizSpeed * dt * 2.4; });
      }

      // Camera positioning (1st-person natural stride + gentle idle breathing sway!)
      const targetFov = sprinting ? 64 : 58;
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-7 * dt));
      camera.updateProjectionMatrix();

      if (thirdPerson) {
        const camDist = 4.35;
        const shoulderOff = 0.52;
        const cx = player.pos.x + Math.sin(player.yaw) * camDist * Math.cos(player.pitch) + Math.cos(player.yaw) * shoulderOff;
        const cz = player.pos.z + Math.cos(player.yaw) * camDist * Math.cos(player.pitch) - Math.sin(player.yaw) * shoulderOff;
        const groundAtCam = getTerrainHeight(cx, cz) + 0.65;
        const cy = Math.max(groundAtCam, player.pos.y + 2.05 - Math.sin(player.pitch) * camDist * 0.72);
        player.smoothCamPos.lerp(new THREE.Vector3(cx, cy, cz), 1 - Math.exp(-14 * dt));
        camera.position.copy(player.smoothCamPos);
        camera.lookAt(
          player.pos.x - Math.sin(player.yaw) * 4.5,
          player.pos.y + 1.52 + Math.sin(player.pitch) * 3.0,
          player.pos.z - Math.cos(player.yaw) * 4.5
        );
      } else {
        const breath = Math.sin(envTime * 1.9) * 0.014 * (1 - Math.min(1, speedNorm));
        const headBob = Math.abs(Math.sin(character.gaitPhase)) * 0.055 * Math.min(1, speedNorm) + breath;
        const swayRoll = Math.sin(character.gaitPhase) * 0.008 * Math.min(1, speedNorm);
        camera.position.set(player.pos.x, player.pos.y + 1.66 + headBob, player.pos.z);
        camera.rotation.set(player.pitch, player.yaw, swayRoll, 'YXZ');
      }
    }

    // Check seamless Market auto-sell & Geliştirme Kulübesi porch entry (ONLY way to upgrade!)
    checkMarketAutoSell(dt);
    const actorPos = inVehicle ? vehicle.pos : player.pos;
    const dWs = Math.hypot(actorPos.x - WORKSHOP_POS.x, actorPos.z - WORKSHOP_POS.z);
    if (dWs < 6.0 && !workshopExitLock && !inVehicle) {
      openWorkshop();
    } else if (dWs > 7.6) {
      workshopExitLock = false;
    }
  } else {
    // Cinematic slow gentle orbit on start overlay so sunset estate looks breathtaking right away!
    fpHand.visible = false;
    fpGearHolder.visible = false;
    if (gameState === 'start') {
      const a = envTime * 0.09;
      camera.position.set(Math.sin(a) * 22, 8.2, 16 + Math.cos(a) * 10);
      camera.lookAt(0, 3.0, -24);
    }
  }

  // Keep sharp 2048px directional shadow box tightly centered on player/vehicle!
  const focusPos = inVehicle ? vehicle.pos : player.pos;
  const m = MOODS[moodIdx];
  sunLight.target.position.set(focusPos.x, focusPos.y, focusPos.z);
  sunLight.position.set(focusPos.x + m.sunPos[0], focusPos.y + m.sunPos[1], focusPos.z + m.sunPos[2]);

  // Keep sky dome & clouds infinitely centered around player on the 12.8 km map
  if (world.animated.sky) world.animated.sky.position.set(focusPos.x, 0, focusPos.z);
  if (world.animated.cloudsGroup) world.animated.cloudsGroup.position.set(focusPos.x, 0, focusPos.z);

  // Chunk-stream terrain, 500x orchards, horizon LOD, dry-stone walls, flora & ambient wildlife
  if (world.updateStreaming(focusPos.x, focusPos.z, envTime)) {
    fruitSyncDirty = true;
  }

  // Proximity-Streamed 100/500 Fruit Instance Sync
  if (fruitSyncDirty || anyTreeAnimated || focusPos.distanceTo(lastSyncPos) > 4.0) {
    world.syncNearbyFruits(focusPos.x, focusPos.z);
    lastSyncPos.copy(focusPos);
    fruitSyncDirty = false;
  }

  // Update 3D harvest fruit/leaf particles (smooth arcing into basket/truck!)
  for (let i = burstParticles.length - 1; i >= 0; i--) {
    const p = burstParticles[i];
    p.age += dt;
    const t = p.age / p.life;
    if (t >= 1) {
      scene.remove(p.mesh);
      burstParticles.splice(i, 1);
      continue;
    }
    if (p.isLeaf || !p.target) {
      p.vel.y -= 4.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 3;
      p.mesh.scale.setScalar(1 - t * 0.7);
    } else {
      // Smooth realistic parabolic arc from branch to collector!
      const ease = t * t * (3 - 2 * t);
      p.mesh.position.lerpVectors(p.start, p.target, ease);
      p.mesh.position.y += Math.sin(t * Math.PI) * 1.45 + 1.0 * ease;
      p.mesh.scale.setScalar(1 - t * 0.55);
    }
  }

  // Step Real 3D Rigid-Body Physics Fruits (gravity, sloped terrain normal bounce, friction rolling & magnetic scoop!)
  for (let i = physicsFruits.length - 1; i >= 0; i--) {
    const pf = physicsFruits[i];
    pf.age += dt;
    if (!pf.scooping) {
      pf.vel.y -= 15.5 * dt;
      pf.mesh.position.addScaledVector(pf.vel, dt);
      pf.mesh.rotation.x += pf.spin.x * dt;
      pf.mesh.rotation.y += pf.spin.y * dt;
      pf.mesh.rotation.z += pf.spin.z * dt;

      const x = pf.mesh.position.x, z = pf.mesh.position.z;
      const gY = getTerrainHeight(x, z) + pf.radius;
      if (pf.mesh.position.y < gY) {
        pf.mesh.position.y = gY;
        // Sample sloped terrain normal so fruits bounce & roll realistically downhill!
        const hx = getTerrainHeight(x + 0.5, z) - getTerrainHeight(x - 0.5, z);
        const hz = getTerrainHeight(x, z + 0.5) - getTerrainHeight(x, z - 0.5);
        const nx = -hx, ny = 1.0, nz = -hz;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const ux = nx / nLen, uy = ny / nLen, uz = nz / nLen;
        const vn = pf.vel.x * ux + pf.vel.y * uy + pf.vel.z * uz;
        if (vn < 0) {
          const rest = pf.bounces < 2 ? 0.48 : 0.24;
          pf.vel.x -= (1 + rest) * vn * ux;
          pf.vel.y -= (1 + rest) * vn * uy;
          pf.vel.z -= (1 + rest) * vn * uz;
          pf.vel.x *= 0.84;
          pf.vel.z *= 0.84;
          pf.spin.multiplyScalar(0.72);
          pf.bounces++;
        }
        // Gentle downhill roll acceleration
        pf.vel.x += ux * 3.8 * dt;
        pf.vel.z += uz * 3.8 * dt;
      }

      if (pf.age >= pf.scoopAt) {
        pf.scooping = true;
        pf.scoopAge = 0;
        pf.scoopStart.copy(pf.mesh.position);
      }
    } else {
      pf.scoopAge += dt;
      const t = pf.scoopAge / 0.36;
      if (t >= 1) {
        scene.remove(pf.mesh);
        physicsFruits.splice(i, 1);
        continue;
      }
      const ease = t * t * (3 - 2 * t);
      const tgt = inVehicle ? vehicle.pos : player.pos;
      pf.mesh.position.set(
        pf.scoopStart.x + (tgt.x - pf.scoopStart.x) * ease,
        pf.scoopStart.y + (tgt.y + 1.15 - pf.scoopStart.y) * ease + Math.sin(t * Math.PI) * 0.85,
        pf.scoopStart.z + (tgt.z - pf.scoopStart.z) * ease
      );
      pf.mesh.scale.multiplyScalar(1 - dt * 1.45);
    }
  }

  // Animate Environment (Wind, Water specular ripples, waterfall mist, butterflies, dust, tire tracks, birds, clouds, smoke)
  if (world.animated.windUniforms) world.animated.windUniforms.uTime.value = envTime;
  if (world.animated.waterMat) world.animated.waterMat.uniforms.uTime.value = envTime;
  if (world.animated.waterfallTex) world.animated.waterfallTex.offset.y -= dt * 0.95;
  if (world.animated.mistPuffs) {
    world.animated.mistPuffs.forEach((p) => {
      p.age = (p.age + dt * p.speed) % 1;
      p.sprite.position.set(
        p.origin.x + Math.sin(envTime * 0.8 + p.age * 3) * 1.4 * p.age,
        p.origin.y + p.age * 3.8,
        p.origin.z - p.age * 2.2
      );
      const sc = 2.8 + p.age * 5.2;
      p.sprite.scale.set(sc, sc * 0.72, 1);
      p.sprite.material.opacity = Math.sin(p.age * Math.PI) * 0.34;
    });
  }
  if (world.animated.butterflies) {
    world.animated.butterflies.forEach((b) => {
      const a = envTime * b.speed + b.phase;
      b.group.position.set(
        b.cx + Math.cos(a) * b.rad,
        b.baseY + Math.sin(envTime * 2.6 + b.phase) * 0.55,
        b.cz + Math.sin(a * 0.85) * b.rad
      );
      b.group.rotation.y = -a;
      const flap = Math.sin(envTime * 19 + b.phase) * 0.85;
      b.lw.rotation.z = flap;
      b.rw.rotation.z = -flap;
    });
  }
  for (let i = dustPuffs.length - 1; i >= 0; i--) {
    const d = dustPuffs[i];
    d.age += dt;
    const t = d.age / d.life;
    if (t >= 1) {
      scene.remove(d.sprite);
      d.sprite.material.dispose();
      dustPuffs.splice(i, 1);
      continue;
    }
    d.sprite.position.y += d.vy * dt;
    const sc = d.baseScale * (1.0 + t * 1.65);
    d.sprite.scale.set(sc, sc, 1);
    d.sprite.material.opacity = (1 - t) * 0.38;
  }
  for (let i = tireTracks.length - 1; i >= 0; i--) {
    const tr = tireTracks[i];
    tr.age += dt;
    const t = tr.age / tr.life;
    if (t >= 1) {
      scene.remove(tr.mesh);
      tr.mesh.material.dispose();
      tireTracks.splice(i, 1);
      continue;
    }
    tr.mesh.material.opacity = (1 - t) * 0.44;
  }
  world.animated.windmillBlades.forEach((h) => { h.rotation.z -= dt * 0.55; });
  world.animated.clouds.forEach((c) => {
    c.angle += c.speed * dt;
    c.sprite.position.x = Math.cos(c.angle) * c.rad;
    c.sprite.position.z = Math.sin(c.angle) * c.rad;
  });
  world.animated.birds.forEach((b) => {
    const a = envTime * b.speed + b.phase;
    const nx = b.cx + Math.cos(a) * b.rad;
    const nz = b.cz + Math.sin(a) * b.rad;
    b.group.position.set(nx, b.y + Math.sin(envTime * 1.4 + b.phase) * 1.2, nz);
    b.group.rotation.y = -a;
    const flap = Math.sin(envTime * 9 + b.phase) * 0.45;
    b.lw.rotation.z = flap;
    b.rw.rotation.z = -flap;
  });
  world.animated.sheep.forEach((s) => {
    s.angle += dt * 0.12;
    const sx = s.homeX + Math.cos(s.angle) * 5.2;
    const sz = s.homeZ + Math.sin(s.angle) * 5.2;
    s.group.position.set(sx, getTerrainHeight(sx, sz), sz);
    s.group.rotation.y = -s.angle;
  });
  if (world.animated.rowboat) {
    const rb = world.animated.rowboat;
    rb.group.position.y = rb.baseY + Math.sin(envTime * 1.5) * 0.06;
    rb.group.rotation.z = Math.sin(envTime * 1.1) * 0.04;
    rb.group.rotation.y = rb.baseRot + Math.sin(envTime * 0.4) * 0.05;
  }
  world.animated.smokePuffs.forEach((p) => {
    p.age = (p.age + dt * p.speed) % 1;
    p.sprite.position.set(
      p.origin.x + Math.sin(envTime * 0.6 + p.age * 4) * 1.2 * p.age + p.age * 1.8,
      p.origin.y + p.age * 9.5,
      p.origin.z + p.age * 0.9
    );
    const sc = 1.4 + p.age * 4.5;
    p.sprite.scale.set(sc, sc, 1);
    p.sprite.material.opacity = Math.sin(p.age * Math.PI) * 0.28;
  });
  world.animated.fountainSpray.forEach((d) => {
    const t = (envTime * 0.85 + d.phase) % 1;
    d.mesh.position.set(Math.cos(d.ang) * t * 1.4, 2.2 + Math.sin(t * Math.PI) * 0.85 - t * 1.35, Math.sin(d.ang) * t * 1.4);
  });
  if (world.animated.fireflies) {
    const attr = world.animated.fireflies.points.geometry.attributes.position;
    const base = world.animated.fireflies.base;
    for (let i = 0; i < base.length; i++) {
      const b = base[i];
      attr.setXYZ(i, b.x + Math.sin(envTime * 0.4 + b.ph) * 1.5, b.y + Math.sin(envTime * 0.8 + b.ph) * 0.6, b.z + Math.cos(envTime * 0.4 + b.ph) * 1.5);
    }
    attr.needsUpdate = true;
  }

  // Ambient evening crickets & distant birds
  if (gameState === 'playing') {
    cricketTimer -= dt;
    if (cricketTimer <= 0) {
      if (MOODS[moodIdx].dusk) sfx.playCricket();
      cricketTimer = 4 + Math.random() * 5;
    }
    birdTimer -= dt;
    if (birdTimer <= 0) {
      sfx.playBirdChirp();
      birdTimer = 6 + Math.random() * 7;
    }
  }

  if (settings.highGfx) {
    postFX.render(scene, camera, sunDirVec, {
      bloomStrength: MOODS[moodIdx].dusk ? 0.28 : 0.20,
      rayStrength: MOODS[moodIdx].dusk ? 0.72 : 0.45,
      warmth: moodIdx === 0 ? 0.068 : moodIdx === 1 ? 0.048 : moodIdx === 2 ? 0.015 : -0.025,
      rayColor: MOODS[moodIdx].sunCol,
    });
  } else {
    renderer.render(scene, camera);
  }
}

// Expose a clean read-only debug hook for testing verification without polluting screen UI
window.__OMF = {
  getState: () => ({
    gameState,
    inVehicle,
    thirdPerson,
    pos: { x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) },
    totalPicked: getTotalPicked(),
    gold: save.gold,
    load: getLoadCount(),
    capacity: getLoadCapacity(),
    unlocked: { ...save.unlocked },
    ownedGear: [...save.ownedGear],
    skills: { ...save.skills },
    oneHitCooldown: +oneHitCooldown.toFixed(1),
    realAssetsLoaded: realAssets.loadedCount,
    hasHdrEnv: !!realAssets.hdrEnv,
    worldStats: world.worldStats,
    treeStats: {
      streamedTrees: world.trees.length,
      estimatedTotalTrees: world.worldStats.estimatedTotalTrees,
      orchardAreaMultiplier: world.worldStats.orchardAreaMultiplier,
      normalCount: world.trees.filter((t) => !t.isGiant).length,
      giantCount: world.trees.filter((t) => t.isGiant).length,
      normalMax: world.trees.find((t) => !t.isGiant)?.maxFruits,
      giantMax: world.trees.find((t) => t.isGiant)?.maxFruits,
    },
  }),
  // Helper for automated QA verification
  devGrantAndOpenWorkshop: () => {
    save.gold += 8000;
    persistSave();
    openWorkshop();
  },
  devOpenWorkshop: () => openWorkshop(),
  devCloseWorkshop: () => closeWorkshop(),
  devTeleport: (x, z) => {
    if (inVehicle) {
      vehicle.pos.set(x, getTerrainHeight(x, z), z);
      vehicle.root.position.copy(vehicle.pos);
    } else {
      player.pos.set(x, getTerrainHeight(x, z), z);
      player.vel.set(0, 0, 0);
    }
    fruitSyncDirty = true;
  },
  devTriggerOneHit: () => triggerOneHitSkill(),
};

tick();
