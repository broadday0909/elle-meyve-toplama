import * as THREE from '../vendor/three.module.min.js';
import { SoundFX } from './audio.js';
import {
  GEAR_TIERS,
  getGearById,
  buildGearMesh,
  buildFirstPersonHand,
  buildCharacter,
} from './items.js';
import {
  buildWorld,
  getTerrainHeight,
  getZoneName,
  FRUIT_DEFS,
  ORCHARDS,
  WAYSTONES,
  GATE_HALF_ANGLE,
  MARKET_POS,
  WORKSHOP_POS,
  FOUNTAIN_POS,
  PLAY_RADIUS,
  POND_POS,
  WATER_LEVEL,
} from './world.js';

const SAVE_KEY = 'altin_bahce_v6';

const STAGE_GOALS = {
  apple: { need: 12, next: 'pear', label: '🍎 Aşama 1: Elma Topla', sub: 'Sonraki: 🍐 Armut Bahçesi açılır' },
  pear: { need: 18, next: 'orange', label: '🍐 Aşama 2: Armut Topla', sub: 'Sonraki: 🍊 Portakal Bahçesi açılır' },
  orange: { need: 24, next: null, label: '🍊 Aşama 3: Portakal Topla', sub: 'Tüm 250m dev bahçeler açık!' },
};

const SKILL_DEFS = [
  { id: 'speed', icon: '🏃', name: 'Koşu Çizmesi', desc: 'Her seviyede +%12 hareket hızı.', baseCost: 70, mult: 1.85, max: 5 },
  { id: 'reach', icon: '✋', name: 'Uzanma Eldiveni', desc: 'Her seviyede +1.1m uzaktan toplama.', baseCost: 65, mult: 1.75, max: 5 },
  { id: 'luck', icon: '🍀', name: 'Bereket Şansı', desc: 'Satış değerine +%10 kalıcı bonus.', baseCost: 90, mult: 1.9, max: 5 },
  { id: 'beekeeper', icon: '🧤', name: 'Arıcı Eldiveni', desc: 'Arı sokmasına karşı koruma ve +%50 sersemlik azaltma.', baseCost: 80, mult: 1.8, max: 3 },
];

const ACHIEVEMENTS = [
  { id: 'first', icon: '🍎', name: 'İlk Hasat', desc: 'İlk meyveni topla.', reward: 30, check: (s) => s.pickedByType.apple + s.pickedByType.pear + s.pickedByType.orange >= 1 },
  { id: 'golden', icon: '🌟', name: 'Altın Avcısı', desc: 'İlk altın meyveni bul.', reward: 80, check: (s) => s.goldenPicked >= 1 },
  { id: 'combo', icon: '🔥', name: 'Kombo Ustası', desc: 'x5 komboya ulaş.', reward: 70, check: (s) => s.bestCombo >= 5 },
  { id: 'gear', icon: '🪣', name: 'Alet Çantası', desc: 'İlk ekipmanını satın al.', reward: 50, check: (s) => s.ownedGear.length >= 1 },
  { id: 'pear', icon: '🍐', name: 'Bahçe Kaşifi', desc: 'Armut Bahçesi kilidini aç.', reward: 100, check: (s) => s.unlocked.pear },
  { id: 'rich', icon: '💰', name: 'Zengin Çiftçi', desc: 'Toplam 500 altın kazan.', reward: 150, check: (s) => s.totalEarned >= 500 },
];

function makeSideQuest(idx) {
  const pool = [
    { kind: 'pickAny', target: 15, reward: 85, text: '15 Meyve Topla' },
    { kind: 'golden', target: 2, reward: 140, text: '2 Altın Meyve Bul' },
    { kind: 'sellGold', target: 220, reward: 130, text: '220 Altın Kazan' },
    { kind: 'pickAny', target: 35, reward: 220, text: '35 Meyve Topla' },
    { kind: 'golden', target: 4, reward: 280, text: '4 Altın Meyve Bul' },
    { kind: 'sellGold', target: 600, reward: 340, text: '600 Altın Kazan' },
  ];
  const base = pool[idx % pool.length];
  const scale = 1 + Math.floor(idx / pool.length) * 0.5;
  const target = Math.round(base.target * scale);
  return { ...base, target, reward: Math.round(base.reward * scale), progress: 0, text: base.text.replace(/^\d+/, String(target)) };
}

function createDefaultSave() {
  return {
    gold: 0,
    totalEarned: 0,
    pickedByType: { apple: 0, pear: 0, orange: 0 },
    goldenPicked: 0,
    bestCombo: 1,
    load: { apple: 0, pear: 0, orange: 0, goldenBonus: 0 },
    unlocked: { apple: true, pear: false, orange: false },
    ownedGear: [],
    equippedGear: null,
    skills: { speed: 0, reach: 0, luck: 0, beekeeper: 0 },
    achievements: [],
    sqDone: 0,
    sideQuest: makeSideQuest(0),
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const p = JSON.parse(raw); const d = createDefaultSave();
    return {
      ...d, ...p,
      pickedByType: { ...d.pickedByType, ...(p.pickedByType || {}) },
      load: { ...d.load, ...(p.load || {}) },
      unlocked: { ...d.unlocked, ...(p.unlocked || {}) },
      skills: { ...d.skills, ...(p.skills || {}) },
      achievements: Array.isArray(p.achievements) ? p.achievements : [],
      ownedGear: Array.isArray(p.ownedGear) ? p.ownedGear : [],
      sideQuest: p.sideQuest || d.sideQuest,
    };
  } catch { return createDefaultSave(); }
}

let save = loadSave();
function persistSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} }

function getActiveGearDef() { return save.equippedGear ? getGearById(save.equippedGear) : null; }
function getLoadCapacity() { return getActiveGearDef()?.capacity || 8; }
function getLoadCount() { return (save.load.apple || 0) + (save.load.pear || 0) + (save.load.orange || 0); }
function getLuckMult() { return 1 + (save.skills.luck || 0) * 0.1; }
function getBaseLoadValue() {
  return (save.load.apple || 0) * FRUIT_DEFS.apple.value + (save.load.pear || 0) * FRUIT_DEFS.pear.value + (save.load.orange || 0) * FRUIT_DEFS.orange.value + (save.load.goldenBonus || 0);
}
function getSellMult(isVillageMarket) { return (isVillageMarket ? 1.15 : 1.0) * getLuckMult(); }

let boostTimer = 0;
function getMoveSpeed() {
  const gearMult = getActiveGearDef()?.speedMult || 1.0;
  const skillMult = 1 + (save.skills.speed || 0) * 0.12;
  const boostMult = boostTimer > 0 ? 1.4 : 1.0;
  return 12.2 * gearMult * skillMult * boostMult;
}
function getPickRange() { return 5.8 + (getActiveGearDef()?.reachBonus || 0) + (save.skills.reach || 0) * 1.1; }
function getMagnetRange() { return getActiveGearDef()?.magnet || 0; }

// ---------- Moods — Game ALWAYS starts in GORGEOUS GOLDEN SUNSET (moodIdx = 2)! ----------
const MOODS = [
  { name: 'Öğle', ico: '☀️', top: 0x1f64b5, mid: 0x7ac3ed, hor: 0xf7ead6, fog: 0xe6ece2, fogD: 0.0014, sun: 0xfff3cf, sunI: 1.85, hemiI: 1.05, sunPos: [90, 95, 65], dusk: false, haloOp: 0.08 },
  { name: 'Sabah', ico: '🌤️', top: 0x3b7ec2, mid: 0xa2d6f4, hor: 0xfdebd2, fog: 0xf0e9dc, fogD: 0.0016, sun: 0xffe4b0, sunI: 1.72, hemiI: 1.0, sunPos: [100, 62, 48], dusk: false, haloOp: 0.25 },
  { name: 'Gün Batımı', ico: '🌅', top: 0x2a3b6e, mid: 0xc9826d, hor: 0xffd6a0, fog: 0xe8b496, fogD: 0.0017, sun: 0xffb974, sunI: 1.72, hemiI: 0.82, sunPos: [-110, 32, -55], dusk: true, haloOp: 0.88 },
  { name: 'Alacakaranlık', ico: '🌙', top: 0x0f1c38, mid: 0x25426b, hor: 0x5c728a, fog: 0x2e3f54, fogD: 0.0021, sun: 0x9ec5fe, sunI: 0.95, hemiI: 0.52, sunPos: [-80, 48, -60], dusk: true, haloOp: 1.0 },
];
let moodIdx = 2; // Always launch in Sunset!

// ---------- DOM ----------
const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap');
const mmCtx = minimapCanvas.getContext('2d');
const bigMapCanvas = document.getElementById('big-map');
const bmCtx = bigMapCanvas.getContext('2d');

const hud = document.getElementById('hud');
const hotbar = document.getElementById('hotbar');
const compass = document.getElementById('compass');
const compassMarkers = document.getElementById('compass-markers');
const crosshair = document.getElementById('crosshair');
const targetHint = document.getElementById('target-hint');
const interactPrompt = document.getElementById('interact-prompt');
const hurtFlash = document.getElementById('hurt-flash');
const pcHint = document.getElementById('pc-hint');
const touchControls = document.getElementById('touch-controls');
const rotateHint = document.getElementById('rotate-hint');
const rotateDismiss = document.getElementById('rotate-dismiss');

const hudGold = document.getElementById('hud-gold');
const hudGearIco = document.getElementById('hud-gear-ico');
const hudLoad = document.getElementById('hud-load');
const loadChip = document.getElementById('load-chip');
const zoneBadge = document.getElementById('zone-badge');
const comboPill = document.getElementById('combo-pill');
const comboText = document.getElementById('combo-text');
const boostPill = document.getElementById('boost-pill');
const boostText = document.getElementById('boost-text');
const staminaFill = document.getElementById('stamina-fill');
const stageTitle = document.getElementById('stage-title');
const stageCount = document.getElementById('stage-count');
const stageFill = document.getElementById('stage-fill');
const stageSub = document.getElementById('stage-sub');
const sqText = document.getElementById('sq-text');
const sqProg = document.getElementById('sq-prog');
const sqRew = document.getElementById('sq-rew');
const toastContainer = document.getElementById('toast-container');

const startOverlay = document.getElementById('start-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const marketOverlay = document.getElementById('market-overlay');
const workshopOverlay = document.getElementById('workshop-overlay');
const mapOverlay = document.getElementById('map-overlay');

const btnPlay = document.getElementById('btn-play');
const btnMap = document.getElementById('btn-map');
const btnMood = document.getElementById('btn-mood');
const btnHD = document.getElementById('btn-hd');
const minimapBtn = document.getElementById('minimap-btn');
const btnMarket = document.getElementById('btn-market');
const btnWorkshop = document.getElementById('btn-workshop');
const btnCam = document.getElementById('btn-cam');
const btnSound = document.getElementById('btn-sound');
const btnMenu = document.getElementById('btn-menu');
const btnResume = document.getElementById('btn-resume');
const btnHome = document.getElementById('btn-home');
const btnReset = document.getElementById('btn-reset');
const btnMarketClose = document.getElementById('btn-market-close');
const btnWorkshopClose = document.getElementById('btn-workshop-close');
const btnMapClose = document.getElementById('btn-map-close');
const btnSellAll = document.getElementById('btn-sell-all');

const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
const sfx = new SoundFX();

// ---------- Three.js Setup (1080p Crisp Scaling!) ----------
let hdMode = true;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
function applyRendererResolution() {
  const maxDpr = hdMode ? 2.0 : 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  btnHD.textContent = hdMode ? '1080' : 'SD';
  btnHD.classList.toggle('active', hdMode);
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
applyRendererResolution();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc9826d);
scene.fog = new THREE.FogExp2(0xe8b496, 0.0017);

function getTargetFOV() { return window.innerWidth / Math.max(1, window.innerHeight) >= 1.2 ? 66 : 74; }
const camera = new THREE.PerspectiveCamera(getTargetFOV(), window.innerWidth / window.innerHeight, 0.12, 1300);
camera.up.set(0, 1, 0);
camera.rotation.order = 'YXZ';
const _camEuler = new THREE.Euler(0, 0, 0, 'YXZ');
scene.add(camera);

const hemiLight = new THREE.HemisphereLight(0xffdec2, 0x3b4d2e, 0.82);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffb974, 1.72);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 320;
const sd = 96;
sunLight.shadow.camera.left = -sd; sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd; sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.035;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x88b8ff, 0.34);
rimLight.position.set(80, 42, 65);
scene.add(rimLight);

const world = buildWorld(scene, save.unlocked);

function applyMood(idx, notify = true) {
  const m = MOODS[idx % MOODS.length];
  moodIdx = idx % MOODS.length;
  btnMood.textContent = m.ico;
  scene.background.setHex(m.mid);
  scene.fog.color.setHex(m.fog);
  scene.fog.density = m.fogD;
  sunLight.color.setHex(m.sun);
  sunLight.intensity = m.sunI;
  hemiLight.intensity = m.hemiI;
  const u = world.skyDome.material.uniforms;
  u.topColor.value.setHex(m.top);
  u.midColor.value.setHex(m.mid);
  u.horizonColor.value.setHex(m.hor);
  u.sunColor.value.setHex(m.sun);
  u.sunDir.value.set(...m.sunPos).normalize();
  if (world.waterUniforms) world.waterUniforms.uSunColor.value.setHex(m.sun);
  world.lampGlobes.forEach((mat) => mat.color.setHex(m.dusk ? 0xffd580 : 0xfff8dc));
  world.lampHalos.forEach((sp) => { sp.material.opacity = m.haloOp; });
  if (notify) showToast(`${m.ico} Atmosfer: ${m.name}`);
}
applyMood(2, false); // Boot straight into gorgeous Sunset!

const _dummy = new THREE.Object3D();
function updateFruitInstance(f, scaleMult) {
  const mesh = world.fruitMeshes[f.type];
  if (!mesh) return;
  if (scaleMult <= 0) {
    _dummy.position.copy(f.worldPos); _dummy.scale.setScalar(0);
  } else {
    const base = f.isGolden ? 1.28 : 1.0;
    _dummy.position.copy(f.worldPos); _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(base * scaleMult);
  }
  _dummy.updateMatrix();
  mesh.setMatrixAt(f.instanceIndex, _dummy.matrix);
  mesh.instanceMatrix.needsUpdate = true;
  if (f.haloIdx >= 0) {
    _dummy.scale.setScalar(scaleMult <= 0 ? 0 : 1.2 * scaleMult);
    _dummy.updateMatrix();
    world.goldenHaloInst.setMatrixAt(f.haloIdx, _dummy.matrix);
    world.goldenHaloInst.instanceMatrix.needsUpdate = true;
  }
}

// ---------- Hand & Equipped Gear ----------
const fpGroup = new THREE.Group(); camera.add(fpGroup);
const { handGroup, fingerObjs } = buildFirstPersonHand();
handGroup.position.set(0.5, -0.44, -0.72);
fpGroup.add(handGroup);
const fpGearContainer = new THREE.Group(); fpGroup.add(fpGearContainer);

const charRig = buildCharacter();
charRig.avatar.visible = false; scene.add(charRig.avatar);
let fpGearObj = null; let tpGearObj = null;

function rebuildEquippedGear() {
  while (fpGearContainer.children.length > 0) fpGearContainer.remove(fpGearContainer.children[0]);
  while (charRig.gearMount.children.length > 0) charRig.gearMount.remove(charRig.gearMount.children[0]);
  const id = save.equippedGear;
  fpGearObj = buildGearMesh(id, true); tpGearObj = buildGearMesh(id, false);
  if (id === 'el_arabasi') { fpGearObj.root.position.set(-0.22, -0.66, -1.18); fpGearObj.root.rotation.set(0.08, 0.14, 0); tpGearObj.root.position.set(0, 0.62, -1.48); }
  else if (id === 'tasima_arabasi') { fpGearObj.root.position.set(-0.25, -0.72, -1.35); fpGearObj.root.rotation.set(0.1, 0.18, 0); tpGearObj.root.position.set(0, 0.45, 2.05); }
  else if (id === 'cuval') { fpGearObj.root.position.set(-0.56, -0.52, -0.76); tpGearObj.root.position.set(0, 1.15, 0.46); }
  else if (id === 'kova') { fpGearObj.root.position.set(-0.56, -0.52, -0.76); tpGearObj.root.position.set(-0.56, 0.85, -0.2); }
  else { fpGearObj.root.position.set(-0.56, -0.5, -0.72); tpGearObj.root.position.set(0, 1.0, 0.42); }
  fpGearContainer.add(fpGearObj.root); charRig.gearMount.add(tpGearObj.root);
  refreshGearFruits();
}

function refreshGearFruits() {
  const colors = [];
  ['apple', 'pear', 'orange'].forEach((type) => {
    const n = save.load[type] || 0;
    for (let i = 0; i < Math.min(n, 6); i++) colors.push(FRUIT_DEFS[type].color);
  });
  const count = colors.slice(0, 12);
  [fpGearObj, tpGearObj].forEach((obj) => {
    if (!obj) return;
    while (obj.fruitMount.children.length > 0) obj.fruitMount.remove(obj.fruitMount.children[0]);
    count.forEach((col, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), new THREE.MeshPhongMaterial({ color: col, shininess: 65 }));
      const a = (i / Math.max(1, count.length)) * Math.PI * 2;
      const r = i < 6 ? 0.115 : 0.055;
      m.position.set(Math.cos(a) * r, i < 6 ? 0.03 : 0.1, Math.sin(a) * r);
      obj.fruitMount.add(m);
    });
  });
}

// ---------- Effects ----------
const flyingFruits = []; const burstParticles = [];
const burstGeo = new THREE.SphereGeometry(0.13, 6, 5);
function spawnBurst(pos, colorHex, count = 10) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(burstGeo, mat); m.position.copy(pos); scene.add(m);
    const a = Math.random() * Math.PI * 2; const sp = 2.4 + Math.random() * 4.4;
    burstParticles.push({ mesh: m, vel: new THREE.Vector3(Math.cos(a) * sp, 2.8 + Math.random() * 3.8, Math.sin(a) * sp), age: 0, maxAge: 0.55 + Math.random() * 0.35 });
  }
}
function spawnFlyingFruit(f) {
  const copy = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 7), new THREE.MeshPhongMaterial({ color: f.isGolden ? 0xffd700 : f.def.color, shininess: 70 }));
  copy.position.copy(f.worldPos); scene.add(copy);
  flyingFruits.push({ mesh: copy, start: f.worldPos.clone(), t: 0 });
}

// ---------- Player & State ----------
const player = {
  pos: new THREE.Vector3(0, getTerrainHeight(0, 20), 20),
  vel: new THREE.Vector3(),
  yaw: 0, pitch: -0.02,
  onGround: true, eyeHeight: 1.82,
  stamina: 100,
  bobPhase: 0, grabTimer: 0, invulnTimer: 0, wheelRot: 0,
};

let gameState = 'start';
let thirdPerson = false;
let focusedFruit = null; let prevFocused = null;
let nearSpot = null;
let sellingAtVillage = true;
let activeWsTab = 'gear';
let combo = 0; let comboTimer = 0;
let birdTimer = 5 + Math.random() * 5;
let cricketTimer = 3 + Math.random() * 4;
let lastZone = '';

const keys = {};
let pointerLocked = false; let draggingLook = false;
let lastMouseX = 0; let lastMouseY = 0; let mouseDownTime = 0; let mouseMovedDist = 0;
let joyTouchId = null; let joyOrigin = { x: 0, y: 0 }; let joyVec = { x: 0, y: 0 };
let lookTouchId = null; let lastLook = { x: 0, y: 0 }; let touchStartTime = 0; let touchMoveDist = 0; let touchSprint = false;

// ---------- UI Helpers ----------
function showToast(text, cls = '') {
  const el = document.createElement('div');
  el.className = `toast ${cls}`; el.textContent = text;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

function getComboMult() { return combo >= 10 ? 2.0 : combo >= 6 ? 1.5 : combo >= 3 ? 1.2 : 1.0; }

function checkAchievements() {
  ACHIEVEMENTS.forEach((a) => {
    if (save.achievements.includes(a.id)) return;
    if (a.check(save)) {
      save.achievements.push(a.id);
      save.gold += a.reward; save.totalEarned += a.reward;
      sfx.playAchievement();
      showToast(`🏆 Başarım: ${a.name} (+${a.reward} 🪙)`, 'gold');
    }
  });
}

function renderHotbar() {
  hotbar.innerHTML = '';
  GEAR_TIERS.forEach((tier) => {
    const owned = save.ownedGear.includes(tier.id);
    const active = save.equippedGear === tier.id;
    const slot = document.createElement('div');
    slot.className = `slot ${owned ? 'owned' : 'locked'} ${active ? 'active' : ''}`;
    slot.innerHTML = `<span class="slot-key">${tier.slot}</span><span class="slot-ico">${owned ? tier.emoji : '🔒'}</span><span class="slot-lbl">${tier.name}</span>${owned ? `<span class="slot-cap">${tier.capacity}</span>` : ''}`;
    slot.addEventListener('click', () => selectGearSlot(tier.id));
    hotbar.appendChild(slot);
  });
}

function selectGearSlot(gearId) {
  if (!save.ownedGear.includes(gearId)) {
    const tier = getGearById(gearId); sfx.playError();
    showToast(`🔒 ${tier.name} için Geliştirme Kulübesine git!`, 'teal'); return;
  }
  if (save.equippedGear === gearId) return;
  save.equippedGear = gearId; sfx.playEquip();
  rebuildEquippedGear(); renderHotbar(); updateHUD(); persistSave();
  const tier = getGearById(gearId);
  showToast(`${tier.emoji} ${tier.name} kuşanıldı! (Kapasite: ${tier.capacity})`, 'teal');
}

function getCurrentStageKey() { return !save.unlocked.pear ? 'apple' : !save.unlocked.orange ? 'pear' : 'orange'; }

function updateCompass() {
  const targets = [
    { ico: '🏪', x: MARKET_POS.x, z: MARKET_POS.z },
    { ico: '🔨', x: WORKSHOP_POS.x, z: WORKSHOP_POS.z },
    { ico: '🍎', x: ORCHARDS.apple.x, z: ORCHARDS.apple.z },
    { ico: save.unlocked.pear ? '🍐' : '🔒', x: ORCHARDS.pear.x, z: ORCHARDS.pear.z },
    { ico: save.unlocked.orange ? '🍊' : '🔒', x: ORCHARDS.orange.x, z: ORCHARDS.orange.z },
  ];
  let html = '';
  targets.forEach((t) => {
    const angTo = Math.atan2(-(t.x - player.pos.x), -(t.z - player.pos.z));
    let rel = ((angTo - player.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    if (Math.abs(rel) < Math.PI * 0.55) {
      const pct = 50 - (rel / (Math.PI * 0.55)) * 46;
      html += `<span class="cmp-mark" style="left:${pct.toFixed(1)}%">${t.ico}</span>`;
    }
  });
  compassMarkers.innerHTML = html;
}

function updateHUD() {
  const gDef = getActiveGearDef();
  const cap = getLoadCapacity(); const cnt = getLoadCount();
  hudGold.textContent = save.gold;
  hudGearIco.textContent = gDef ? gDef.emoji : '👐';
  hudLoad.textContent = `${cnt}/${cap}`;
  loadChip.classList.toggle('full', cnt >= cap);

  const z = getZoneName(player.pos.x, player.pos.z);
  if (z !== lastZone) { lastZone = z; zoneBadge.textContent = z; }

  if (combo >= 3 && comboTimer > 0) { comboText.textContent = `x${getComboMult().toFixed(1)} (${combo})`; comboPill.classList.remove('hidden'); }
  else comboPill.classList.add('hidden');

  if (boostTimer > 0) { boostText.textContent = `${Math.ceil(boostTimer)}s +%40`; boostPill.classList.remove('hidden'); }
  else boostPill.classList.add('hidden');

  staminaFill.style.width = `${Math.round(player.stamina)}%`;

  const sk = getCurrentStageKey(); const goal = STAGE_GOALS[sk]; const prog = save.pickedByType[sk] || 0;
  stageTitle.textContent = goal.label;
  stageCount.textContent = `${Math.min(prog, goal.need)} / ${goal.need}`;
  stageFill.style.width = `${Math.min(100, (prog / goal.need) * 100)}%`;
  stageSub.textContent = sk === 'orange' && prog >= goal.need ? '🏆 Usta Hasatçı! Tüm bahçeler açık' : goal.sub;

  const sq = save.sideQuest;
  sqText.textContent = sq.text;
  sqProg.textContent = `${Math.min(sq.progress, sq.target)}/${sq.target}`;
  sqRew.textContent = `+${sq.reward} 🪙`;
}

function advanceSideQuest(kind, amount) {
  const sq = save.sideQuest;
  if (sq.kind !== kind) return;
  sq.progress += amount;
  if (sq.progress >= sq.target) {
    save.gold += sq.reward; save.totalEarned += sq.reward; save.sqDone += 1;
    sfx.playQuest(); showToast(`🎯 Ekstra Görev Tamam! +${sq.reward} 🪙`, 'gold');
    save.sideQuest = makeSideQuest(save.sqDone);
  }
}

function checkOrchardUnlocks() {
  if (!save.unlocked.pear && (save.pickedByType.apple || 0) >= STAGE_GOALS.apple.need) {
    save.unlocked.pear = true; world.gates.pear.barrier.visible = false;
    spawnBurst(world.gates.pear.gatePos.clone().add(new THREE.Vector3(0, 3.5, 0)), 0x84cc16, 32);
    sfx.playUnlockGarden(); showToast('🎉 Armut Bahçesi (250m) KİLİDİ AÇILDI!', 'good');
  }
  if (!save.unlocked.orange && (save.pickedByType.pear || 0) >= STAGE_GOALS.pear.need) {
    save.unlocked.orange = true; world.gates.orange.barrier.visible = false;
    spawnBurst(world.gates.orange.gatePos.clone().add(new THREE.Vector3(0, 3.5, 0)), 0xf97316, 34);
    sfx.playUnlockGarden(); showToast('🎉 Portakal Bahçesi (250m) KİLİDİ AÇILDI!', 'gold');
  }
}

// ---------- Market / Barn ----------
function renderMarket() {
  const mult = getSellMult(sellingAtVillage);
  document.getElementById('market-title').textContent = sellingAtVillage ? '🏪 Köy Pazarı (+%15 Bonus!)' : '🏚️ Bahçe Ambarı — Hızlı Satış';
  document.getElementById('market-gold').textContent = save.gold;
  const list = document.getElementById('sell-list'); list.innerHTML = '';
  ['apple', 'pear', 'orange'].forEach((k) => {
    const def = FRUIT_DEFS[k]; const n = save.load[k] || 0; const est = Math.round(n * def.value * mult);
    const card = document.createElement('div'); card.className = 'sell-card';
    card.innerHTML = `<div class="ico">${def.emoji}</div><div class="name">${def.name}</div><div class="meta">Adet: <b>${n}</b> • ${Math.round(def.value * mult)} 🪙/ad</div><button class="gear-btn" ${n === 0 ? 'disabled' : ''}>Sat (+${est} 🪙)</button>`;
    card.querySelector('button').addEventListener('click', () => sellFruitType(k));
    list.appendChild(card);
  });
  const cnt = getLoadCount(); const totalEst = Math.round(getBaseLoadValue() * mult);
  document.getElementById('sell-count').textContent = cnt;
  document.getElementById('sell-breakdown').textContent = cnt === 0 ? 'Yükün boş.' : `${['apple', 'pear', 'orange'].filter((k) => (save.load[k] || 0) > 0).map((k) => `${FRUIT_DEFS[k].emoji} ${save.load[k]}`).join(' • ')}${save.load.goldenBonus > 0 ? ` • 🌟 +${save.load.goldenBonus}` : ''}`;
  btnSellAll.textContent = `Hepsini Sat (+${totalEst} 🪙)`; btnSellAll.disabled = cnt === 0;
}
function sellFruitType(type) {
  const n = save.load[type] || 0; if (n <= 0) return;
  const earned = Math.round(n * FRUIT_DEFS[type].value * getSellMult(sellingAtVillage));
  save.gold += earned; save.totalEarned += earned; save.load[type] = 0;
  sfx.playSell(); advanceSideQuest('sellGold', earned); checkAchievements();
  refreshGearFruits(); persistSave(); updateHUD(); renderMarket();
  showToast(`🪙 ${n} ${FRUIT_DEFS[type].name} satıldı: +${earned} Altın!`, 'gold');
}
function sellAll() {
  const cnt = getLoadCount(); if (cnt === 0) return;
  const earned = Math.round(getBaseLoadValue() * getSellMult(sellingAtVillage));
  save.gold += earned; save.totalEarned += earned; save.load = { apple: 0, pear: 0, orange: 0, goldenBonus: 0 };
  sfx.playSell(); advanceSideQuest('sellGold', earned); checkAchievements();
  refreshGearFruits(); persistSave(); updateHUD(); renderMarket();
  showToast(`🪙 Tüm yük (${cnt}) satıldı: +${earned} Altın!`, 'gold');
}

// ---------- Workshop Shed ----------
function renderWorkshop() {
  document.getElementById('workshop-gold').textContent = save.gold;
  const gearList = document.getElementById('gear-list');
  const skillsList = document.getElementById('skills-list');
  gearList.classList.toggle('hidden', activeWsTab !== 'gear');
  skillsList.classList.toggle('hidden', activeWsTab !== 'skills');
  document.querySelectorAll('.ws-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === activeWsTab));

  gearList.innerHTML = '';
  GEAR_TIERS.forEach((tier) => {
    const owned = save.ownedGear.includes(tier.id);
    const active = save.equippedGear === tier.id;
    const reqMet = !tier.req || save.ownedGear.includes(tier.req);
    const reqDef = tier.req ? getGearById(tier.req) : null;
    const card = document.createElement('div');
    card.className = `gear-card ${owned ? 'owned' : !reqMet ? 'locked' : ''}`;
    let label = `Satın Al (${tier.cost} 🪙)`; let cls = 'gear-btn'; let disabled = false;
    if (active) { label = '✓ Kuşanıldı'; cls = 'gear-btn equip'; disabled = true; }
    else if (owned) { label = 'Kuşan'; cls = 'gear-btn equip'; }
    else if (!reqMet) { label = `🔒 Önce ${reqDef.name}`; disabled = true; }
    else if (save.gold < tier.cost) disabled = true;
    card.innerHTML = `<div><div class="gear-top"><span class="gear-ico">${tier.emoji}</span><div><div class="gear-tier">Kademe ${tier.slot} • Slot [${tier.slot}]</div><div class="gear-name">${tier.name}</div></div></div><div class="gear-desc">${tier.desc}</div></div><button class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`;
    card.querySelector('button').addEventListener('click', () => {
      if (owned) { selectGearSlot(tier.id); renderWorkshop(); return; }
      if (!reqMet || save.gold < tier.cost) return;
      save.gold -= tier.cost; save.ownedGear.push(tier.id); save.equippedGear = tier.id;
      sfx.playBuyGear(); checkAchievements(); rebuildEquippedGear(); renderHotbar(); persistSave(); updateHUD(); renderWorkshop();
      showToast(`🎉 ${tier.emoji} ${tier.name} satın alındı!`, 'teal');
    });
    gearList.appendChild(card);
  });

  skillsList.innerHTML = '';
  SKILL_DEFS.forEach((sk) => {
    const lvl = save.skills[sk.id] || 0; const isMax = lvl >= sk.max;
    const cost = Math.round(sk.baseCost * Math.pow(sk.mult, lvl));
    const card = document.createElement('div'); card.className = `gear-card ${isMax ? 'owned' : ''}`;
    card.innerHTML = `<div><div class="gear-top"><span class="gear-ico">${sk.icon}</span><div><div class="gear-tier">Sv. ${lvl} / ${sk.max}</div><div class="gear-name">${sk.name}</div></div></div><div class="gear-desc">${sk.desc}</div></div><button class="gear-btn" ${isMax || save.gold < cost ? 'disabled' : ''}>${isMax ? 'MAKSİMUM' : `Yükselt (${cost} 🪙)`}</button>`;
    card.querySelector('button').addEventListener('click', () => {
      if (isMax || save.gold < cost) return;
      save.gold -= cost; save.skills[sk.id] = lvl + 1;
      sfx.playBuyGear(); persistSave(); updateHUD(); renderWorkshop();
      showToast(`${sk.icon} ${sk.name} Sv.${lvl + 1} oldu!`, 'teal');
    });
    skillsList.appendChild(card);
  });
}

// ---------- Fast Travel ----------
function teleportTo(ws) {
  if (ws.req && !save.unlocked[ws.req]) { sfx.playError(); showToast(`🔒 ${ws.name} henüz kilitli!`, 'bad'); return; }
  const off =
    ws.id === 'apple' ? { dx: -7, dz: 0, yaw: Math.PI / 2 } :
    ws.id === 'orange' ? { dx: 7, dz: 0, yaw: -Math.PI / 2 } :
    ws.id === 'pear' ? { dx: 0, dz: -7, yaw: 0 } :
    ws.id === 'pond' ? { dx: 0, dz: 7, yaw: Math.PI } :
    { dx: -9, dz: 0, yaw: 0 };
  const tx = ws.x + off.dx; const tz = ws.z + off.dz;
  const ty = getTerrainHeight(tx, tz);
  player.pos.set(tx, ty, tz); player.vel.set(0, 0, 0);
  player.yaw = off.yaw;
  sfx.playTeleport(); spawnBurst(new THREE.Vector3(tx, ty + 1.5, tz), 0x38bdf8, 20);
  setModeUI('playing'); showToast(`🌀 ${ws.name} noktasına ışınlandın!`, 'teal');
}

function renderMapModal() {
  drawRadar(bmCtx, bigMapCanvas.width, true);
  const grid = document.getElementById('travel-list'); grid.innerHTML = '';
  WAYSTONES.forEach((ws) => {
    const locked = ws.req && !save.unlocked[ws.req];
    const btn = document.createElement('button'); btn.className = 'travel-btn'; btn.disabled = !!locked;
    btn.innerHTML = `<span style="font-size:20px">${locked ? '🔒' : ws.emoji}</span><span>${ws.name}</span>`;
    btn.addEventListener('click', () => teleportTo(ws)); grid.appendChild(btn);
  });
}

// ---------- Picking ----------
const raycaster = new THREE.Raycaster();
function findTargetFruit() {
  const range = getPickRange();
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const camPos = camera.getWorldPosition(new THREE.Vector3());
  const maxDistSq = (range + 1.4) * (range + 1.4);
  let best = null; let bestScore = Infinity;
  for (const f of world.fruits) {
    if (f.picked) continue;
    if (f.worldPos.distanceToSquared(player.pos) > maxDistSq) continue;
    const toF = f.worldPos.clone().sub(camPos); const camDist = toF.length();
    if (camDist > range + (thirdPerson ? 6.5 : 1.0)) continue;
    toF.normalize(); const dot = dir.dot(toF);
    if (dot < 0.85) continue;
    const sc = (1 - dot) * 14 + camDist * 0.25;
    if (sc < bestScore) { bestScore = sc; best = f; }
  }
  return best;
}

function pickFruitAtScreenPoint(clientX, clientY) {
  const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const maxD = getPickRange() + 2.4;
  let closest = null; let bestDist = Infinity;
  for (const f of world.fruits) {
    if (f.picked) continue;
    const dp = f.worldPos.distanceTo(player.pos);
    if (dp > maxD) continue;
    if (raycaster.ray.distanceToPoint(f.worldPos) < 1.15 && dp < bestDist) { bestDist = dp; closest = f; }
  }
  if (closest) { collectFruit(closest); return true; }
  return false;
}

function collectFruit(f) {
  if (!f || f.picked) return false;
  if (!save.unlocked[f.type]) { sfx.playError(); showToast(`🔒 Önce ${f.type === 'pear' ? 'Elma' : 'Armut'} aşamasını tamamla!`, 'bad'); return false; }
  if (getLoadCount() >= getLoadCapacity()) { sfx.playError(); showToast('📦 Yükün doldu! Ambarda veya Köy Pazarında sat.', 'bad'); return false; }

  f.picked = true; f.respawnTimer = f.def.respawn;
  updateFruitInstance(f, 0);
  if (prevFocused === f) prevFocused = null;
  player.grabTimer = 0.24;

  combo = comboTimer > 0 ? combo + 1 : 1; comboTimer = 4.4;
  if (combo > save.bestCombo) save.bestCombo = combo;
  const cMult = getComboMult();

  save.load[f.type] = (save.load[f.type] || 0) + 1;
  save.pickedByType[f.type] = (save.pickedByType[f.type] || 0) + 1;
  if (f.isGolden) {
    save.goldenPicked = (save.goldenPicked || 0) + 1;
    save.load.goldenBonus = (save.load.goldenBonus || 0) + Math.round(f.def.value * 4 * cMult);
    advanceSideQuest('golden', 1);
  } else if (cMult > 1) {
    save.load.goldenBonus = (save.load.goldenBonus || 0) + Math.round(f.def.value * (cMult - 1));
  }
  advanceSideQuest('pickAny', 1);
  checkOrchardUnlocks();
  checkAchievements();

  sfx.playPick(combo, f.isGolden);
  spawnBurst(f.worldPos, f.isGolden ? 0xffd700 : f.def.color, f.isGolden ? 18 : 9);
  spawnFlyingFruit(f);
  refreshGearFruits();

  const valShown = Math.round(f.def.value * (f.isGolden ? 5 : 1) * cMult);
  showToast(f.isGolden ? `🌟 ALTIN ${f.def.name.toUpperCase()}! (+${valShown} 🪙)` : `${f.def.emoji} ${f.def.name} (+${valShown} 🪙${combo >= 3 ? ` 🔥x${cMult.toFixed(1)}` : ''})`, f.isGolden ? 'gold' : 'good');
  persistSave(); updateHUD(); return true;
}

function tryInteractOrPick() {
  if (gameState !== 'playing') return;
  if (nearSpot?.kind === 'market') { sellingAtVillage = true; openMarket(); return; }
  if (nearSpot?.kind === 'barn') { sellingAtVillage = false; openMarket(); return; }
  if (nearSpot?.kind === 'workshop') { openWorkshop(); return; }
  if (nearSpot?.kind === 'waystone') { openMap(); return; }
  if (nearSpot?.kind === 'fountain') {
    boostTimer = 25; player.stamina = 100;
    sfx.playBoost(); spawnBurst(new THREE.Vector3(FOUNTAIN_POS.x, 2.2, FOUNTAIN_POS.z), 0x38bdf8, 16);
    showToast('💧 Ferahlatıcı Su! +40% Hız Boost (25 sn)', 'teal');
    return;
  }
  player.grabTimer = 0.22;
  const target = focusedFruit || findNearestFruit(getPickRange() * 0.85);
  if (target) collectFruit(target);
}

function findNearestFruit(maxDist) {
  let best = null; let bd = maxDist * maxDist;
  for (const f of world.fruits) {
    if (f.picked) continue;
    const dSq = f.worldPos.distanceToSquared(player.pos);
    if (dSq < bd) { bd = dSq; best = f; }
  }
  return best;
}

// ---------- Modes & Events ----------
function setModeUI(mode) {
  gameState = mode;
  startOverlay.classList.toggle('hidden', mode !== 'start');
  pauseOverlay.classList.toggle('hidden', mode !== 'paused');
  marketOverlay.classList.toggle('hidden', mode !== 'market');
  workshopOverlay.classList.toggle('hidden', mode !== 'workshop');
  mapOverlay.classList.toggle('hidden', mode !== 'map');
  const active = mode === 'playing';
  hud.classList.toggle('hidden', mode === 'start');
  hotbar.classList.toggle('hidden', mode === 'start');
  compass.classList.toggle('hidden', !active);
  crosshair.classList.toggle('hidden', !active || isTouchDevice);
  pcHint.classList.toggle('hidden', !active || isTouchDevice);
  touchControls.classList.toggle('hidden', !active || !isTouchDevice);
  if (!active) { targetHint.classList.add('hidden'); interactPrompt.classList.add('hidden'); if (document.pointerLockElement) document.exitPointerLock(); }
  fpGroup.visible = active && !thirdPerson;
  charRig.avatar.visible = active && thirdPerson;
}

function startGame() {
  sfx.unlock();
  if (isTouchDevice && screen.orientation?.lock) screen.orientation.lock('landscape').catch(() => {});
  setModeUI('playing'); rebuildEquippedGear(); renderHotbar(); updateHUD();
  showToast('🌅 Gün batımı hasadına hoş geldin!', 'gold');
  if (!isTouchDevice) canvas.requestPointerLock?.();
}

function openMarket() { renderMarket(); setModeUI('market'); }
function openWorkshop() { renderWorkshop(); setModeUI('workshop'); }
function openMap() { renderMapModal(); setModeUI('map'); }
function openPause() {
  document.getElementById('stat-mix').textContent = `${save.pickedByType.apple || 0} / ${save.pickedByType.pear || 0} / ${save.pickedByType.orange || 0}`;
  document.getElementById('stat-gc').textContent = `${save.goldenPicked || 0} • x${save.bestCombo || 1}`;
  document.getElementById('stat-earned').textContent = save.totalEarned || 0;
  const achGrid = document.getElementById('ach-list'); achGrid.innerHTML = '';
  ACHIEVEMENTS.forEach((a) => {
    const done = save.achievements.includes(a.id);
    const el = document.createElement('div'); el.className = `ach-item ${done ? 'done' : ''}`;
    el.innerHTML = `<b>${done ? '✅' : '🔒'} ${a.icon} ${a.name}</b>${a.desc} (+${a.reward} 🪙)`;
    achGrid.appendChild(el);
  });
  setModeUI('paused');
}
function toggleCamera() {
  thirdPerson = !thirdPerson;
  fpGroup.visible = gameState === 'playing' && !thirdPerson;
  charRig.avatar.visible = gameState === 'playing' && thirdPerson;
  showToast(thirdPerson ? '📷 3. Şahıs (Karakter)' : '✋ 1. Şahıs (El & Sepet)');
}

btnPlay.addEventListener('click', startGame);
btnResume.addEventListener('click', () => { setModeUI('playing'); if (!isTouchDevice) canvas.requestPointerLock?.(); });
btnMenu.addEventListener('click', () => { if (gameState === 'playing') openPause(); else if (gameState === 'paused') setModeUI('playing'); });
btnMarket.addEventListener('click', () => { sellingAtVillage = true; openMarket(); });
btnWorkshop.addEventListener('click', openWorkshop);
btnMap.addEventListener('click', openMap);
minimapBtn.addEventListener('click', openMap);
btnMood.addEventListener('click', () => applyMood(moodIdx + 1));
btnHD.addEventListener('click', () => { hdMode = !hdMode; applyRendererResolution(); showToast(hdMode ? '✨ 1080p Yüksek Çözünürlük' : '⚡ Performans Modu'); });
btnMarketClose.addEventListener('click', () => setModeUI('playing'));
btnWorkshopClose.addEventListener('click', () => setModeUI('playing'));
btnMapClose.addEventListener('click', () => setModeUI('playing'));
btnSellAll.addEventListener('click', sellAll);
btnCam.addEventListener('click', toggleCamera);
btnSound.addEventListener('click', () => { sfx.setEnabled(!sfx.enabled); btnSound.textContent = sfx.enabled ? '🔊' : '🔇'; });
btnHome.addEventListener('click', () => teleportTo(WAYSTONES[0]));
btnReset.addEventListener('click', () => {
  save = createDefaultSave(); world.gates.pear.barrier.visible = true; world.gates.orange.barrier.visible = true;
  persistSave(); rebuildEquippedGear(); renderHotbar(); updateHUD(); teleportTo(WAYSTONES[0]); showToast('Oyun sıfırlandı.');
});
rotateDismiss.addEventListener('click', () => rotateHint.classList.add('dismissed'));
interactPrompt.addEventListener('click', tryInteractOrPick);
document.querySelectorAll('.ws-tab').forEach((btn) => btn.addEventListener('click', () => { activeWsTab = btn.dataset.tab; renderWorkshop(); }));

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Escape') {
    if (['market', 'workshop', 'map', 'paused'].includes(gameState)) setModeUI('playing');
    else if (gameState === 'playing') openPause();
  }
  if (gameState !== 'playing') return;
  if (e.code === 'KeyE') tryInteractOrPick();
  if (e.code === 'KeyV') toggleCamera();
  if (e.code === 'KeyM') { sellingAtVillage = true; openMarket(); }
  if (e.code === 'KeyU') openWorkshop();
  if (e.code === 'KeyT') openMap();
  if (e.code === 'KeyL') applyMood(moodIdx + 1);
  if (e.code === 'Digit1') selectGearSlot('kova');
  if (e.code === 'Digit2') selectGearSlot('cuval');
  if (e.code === 'Digit3') selectGearSlot('el_arabasi');
  if (e.code === 'Digit4') selectGearSlot('tasima_arabasi');
  if (e.code === 'Space' && player.onGround) { player.vel.y = 8.9; player.onGround = false; sfx.playJump(); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === canvas; });
canvas.addEventListener('mousedown', (e) => {
  if (gameState !== 'playing' || isTouchDevice) return;
  sfx.unlock(); mouseDownTime = performance.now(); mouseMovedDist = 0;
  if (!pointerLocked) { draggingLook = true; lastMouseX = e.clientX; lastMouseY = e.clientY; } else tryInteractOrPick();
});
window.addEventListener('mousemove', (e) => {
  if (gameState !== 'playing') return;
  if (pointerLocked) {
    player.yaw -= e.movementX * 0.0024; player.pitch = Math.max(-0.95, Math.min(0.95, player.pitch - e.movementY * 0.0024));
  } else if (draggingLook) {
    const dx = e.clientX - lastMouseX; const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX; lastMouseY = e.clientY; mouseMovedDist += Math.hypot(dx, dy);
    player.yaw -= dx * 0.004; player.pitch = Math.max(-0.95, Math.min(0.95, player.pitch - dy * 0.004));
  }
});
window.addEventListener('mouseup', (e) => {
  if (draggingLook) {
    draggingLook = false;
    if (gameState === 'playing' && mouseMovedDist < 10 && performance.now() - mouseDownTime < 280) {
      if (!pickFruitAtScreenPoint(e.clientX, e.clientY)) tryInteractOrPick();
      if (!isTouchDevice && !pointerLocked) canvas.requestPointerLock?.();
    }
  }
});

// Touch Controls
const joyZone = document.getElementById('joystick-zone'); const joyBase = document.getElementById('joystick-base');
const joyKnob = document.getElementById('joystick-knob'); const lookZone = document.getElementById('look-zone');
const tPick = document.getElementById('t-pick'); const tJump = document.getElementById('t-jump'); const tSprint = document.getElementById('t-sprint');
function updateJoyCenter() { const r = joyBase.getBoundingClientRect(); joyOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
joyZone.addEventListener('touchstart', (e) => { e.preventDefault(); sfx.unlock(); if (joyTouchId !== null) return; const t = e.changedTouches[0]; joyTouchId = t.identifier; updateJoyCenter(); handleJoyMove(t); }, { passive: false });
function handleJoyMove(t) { const maxR = 40; let dx = t.clientX - joyOrigin.x; let dy = t.clientY - joyOrigin.y; const len = Math.hypot(dx, dy); if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; } joyKnob.style.transform = `translate(${dx}px, ${dy}px)`; joyVec.x = dx / maxR; joyVec.y = dy / maxR; }
joyZone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joyTouchId) handleJoyMove(t); }, { passive: false });
function endJoy(e) { for (const t of e.changedTouches) if (t.identifier === joyTouchId) { joyTouchId = null; joyVec.x = 0; joyVec.y = 0; joyKnob.style.transform = 'translate(0px, 0px)'; } }
joyZone.addEventListener('touchend', endJoy); joyZone.addEventListener('touchcancel', endJoy);
lookZone.addEventListener('touchstart', (e) => { e.preventDefault(); sfx.unlock(); if (lookTouchId !== null) return; const t = e.changedTouches[0]; lookTouchId = t.identifier; lastLook = { x: t.clientX, y: t.clientY }; touchStartTime = performance.now(); touchMoveDist = 0; }, { passive: false });
lookZone.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === lookTouchId) { const dx = t.clientX - lastLook.x; const dy = t.clientY - lastLook.y; lastLook = { x: t.clientX, y: t.clientY }; touchMoveDist += Math.hypot(dx, dy); player.yaw -= dx * 0.0052; player.pitch = Math.max(-0.95, Math.min(0.95, player.pitch - dy * 0.0046)); } }, { passive: false });
function endLook(e) { for (const t of e.changedTouches) if (t.identifier === lookTouchId) { lookTouchId = null; if (touchMoveDist < 12 && performance.now() - touchStartTime < 260) pickFruitAtScreenPoint(t.clientX, t.clientY); } }
lookZone.addEventListener('touchend', endLook); lookZone.addEventListener('touchcancel', endLook);
tPick.addEventListener('touchstart', (e) => { e.preventDefault(); sfx.unlock(); tryInteractOrPick(); }, { passive: false });
tJump.addEventListener('touchstart', (e) => { e.preventDefault(); sfx.unlock(); if (player.onGround) { player.vel.y = 8.9; player.onGround = false; sfx.playJump(); } }, { passive: false });
tSprint.addEventListener('touchstart', (e) => { e.preventDefault(); touchSprint = !touchSprint; tSprint.classList.toggle('active', touchSprint); }, { passive: false });

window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.fov = getTargetFOV(); camera.updateProjectionMatrix(); applyRendererResolution(); });

// ---------- Radar ----------
function drawRadar(ctx, s, showLabels = false) {
  const cx = s / 2; const cy = s / 2; const scale = s / (PLAY_RADIUS * 2.05);
  ctx.clearRect(0, 0, s, s); ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#38682b'; ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(222, 192, 140, 0.78)'; ctx.lineWidth = showLabels ? 5 : 3;
  ctx.beginPath();
  ctx.moveTo(cx - 390 * scale, cy); ctx.lineTo(cx + 390 * scale, cy);
  ctx.moveTo(cx, cy - 392 * scale); ctx.lineTo(cx, cy + 205 * scale);
  ctx.stroke();

  Object.values(ORCHARDS).forEach((o) => {
    const ox = cx + o.x * scale; const oz = cy + o.z * scale; const unlocked = save.unlocked[o.id];
    ctx.fillStyle = unlocked ? `${o.color}55` : 'rgba(55, 55, 55, 0.65)';
    ctx.strokeStyle = unlocked ? o.color : '#cbd5e1'; ctx.lineWidth = showLabels ? 2.5 : 1.5;
    ctx.beginPath(); ctx.arc(ox, oz, o.r * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (showLabels) {
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(unlocked ? `${o.emoji} ${o.name}` : `🔒 ${o.name}`, ox, oz + 4);
    }
  });
  ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx + POND_POS.x * scale, cy + POND_POS.z * scale, POND_POS.r * scale, 0, Math.PI * 2); ctx.fill();
  for (const t of world.treeDots) { ctx.fillStyle = t.color; ctx.fillRect(cx + t.x * scale - 1, cy + t.z * scale - 1, 2, 2); }
  ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(cx + MARKET_POS.x * scale, cy + MARKET_POS.z * scale, showLabels ? 5 : 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(cx + WORKSHOP_POS.x * scale, cy + WORKSHOP_POS.z * scale, showLabels ? 5 : 3, 0, Math.PI * 2); ctx.fill();
  ctx.translate(cx + player.pos.x * scale, cy + player.pos.z * scale); ctx.rotate(-player.yaw);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(0, 2.5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function enforceOrchardBounds() {
  Object.values(ORCHARDS).forEach((o) => {
    const dx = player.pos.x - o.x; const dz = player.pos.z - o.z; const d = Math.hypot(dx, dz);
    const unlocked = save.unlocked[o.id];
    const ang = Math.atan2(dz, dx);
    const gateDiff = Math.abs(((ang - o.gateAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const nearGate = gateDiff < GATE_HALF_ANGLE;
    if (!unlocked) { if (d < o.r + 1.2) { const push = (o.r + 1.2) / Math.max(0.01, d); player.pos.x = o.x + dx * push; player.pos.z = o.z + dz * push; } return; }
    if (!nearGate) {
      if (d > o.r - 1.1 && d < o.r + 0.1) { const s = (o.r - 1.1) / d; player.pos.x = o.x + dx * s; player.pos.z = o.z + dz * s; }
      else if (d >= o.r + 0.1 && d < o.r + 1.2) { const s = (o.r + 1.2) / d; player.pos.x = o.x + dx * s; player.pos.z = o.z + dz * s; }
    }
  });
}

// ---------- Loop ----------
let lastTime = performance.now();
function updateAmbient(dt, elapsed) {
  world.windmillBlades.forEach((b, i) => { b.rotation.z -= dt * (0.5 + i * 0.1); });
  world.market.beacon.rotation.y += dt * 0.6;
  world.market.ring.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.04);
  world.workshop.beacon.rotation.y -= dt * 0.6;
  world.workshop.ring.scale.setScalar(1 + Math.sin(elapsed * 3 + 1.2) * 0.04);
  world.fountainRing.scale.setScalar(1 + Math.sin(elapsed * 3.4) * 0.06);
  world.fieldDepots.forEach((d) => { d.ring.scale.setScalar(1 + Math.sin(elapsed * 2.8) * 0.04); });
  world.waystoneMeshes.forEach((w, i) => {
    w.crystal.rotation.y += dt * 1.4;
    w.crystal.position.y = 4.1 + Math.sin(elapsed * 2.4 + i) * 0.25;
    if (w.runeRing) w.runeRing.rotation.z += dt * 1.1;
  });
  Object.values(world.gates).forEach((g) => {
    if (g.barrier.visible && g.lockGlow) { g.lockGlow.rotation.y += dt * 1.8; g.lockGlow.position.y = 3.4 + Math.sin(elapsed * 3) * 0.22; }
  });
  for (const c of world.clouds) { c.mesh.position.x += c.speed * dt; if (c.mesh.position.x > 700) c.mesh.position.x = -700; }

  // Waterfall scroll + water ripple + 2 bobbing rowboats
  if (world.fallTex) world.fallTex.offset.y = (elapsed * 0.95) % 1;
  world.water.position.y = WATER_LEVEL + Math.sin(elapsed * 1.4) * 0.04;
  world.rowboats.forEach((rb, i) => {
    rb.position.y = WATER_LEVEL + 0.16 + Math.sin(elapsed * 1.6 + i) * 0.06;
    rb.rotation.z = Math.sin(elapsed * 1.1 + i) * 0.04;
  });
  if (world.waterUniforms) world.waterUniforms.uTime.value = elapsed;

  // Rising chimney smoke puffs
  world.smokePuffs.forEach((p) => {
    p.t = (p.t + dt * 0.22) % 1;
    p.sp.position.set(p.origin.x + p.t * 3.8 * p.drift, p.origin.y + p.t * 9.5, p.origin.z + Math.sin(p.t * 4) * 0.8);
    p.sp.scale.setScalar(1.2 + p.t * 3.8);
    p.sp.material.opacity = (1 - p.t) * 0.42;
  });

  world.birds.forEach((bird) => {
    const a = elapsed * bird.speed + bird.phase;
    bird.mesh.position.set(Math.cos(a) * bird.radius, bird.height + Math.sin(a * 3) * 1.8, Math.sin(a) * bird.radius);
    bird.mesh.rotation.y = -a;
    const flap = Math.sin(elapsed * 6.5 + bird.phase) * 0.45;
    bird.wl.rotation.z = flap; bird.wr.rotation.z = -flap;
  });

  world.sheep.forEach((s) => {
    const a = elapsed * s.speed + s.phase;
    const sx = s.cx + Math.cos(a) * s.radius; const sz = s.cz + Math.sin(a) * s.radius;
    s.mesh.position.set(sx, getTerrainHeight(sx, sz), sz); s.mesh.rotation.y = -a;
    s.head.position.y = 0.88 + Math.sin(elapsed * 2.2 + s.phase) * 0.14;
  });
  world.chickens.forEach((ch) => {
    const a = elapsed * ch.speed + ch.phase;
    const cx = ch.cx + Math.cos(a) * ch.radius; const cz = ch.cz + Math.sin(a) * ch.radius;
    ch.mesh.position.set(cx, getTerrainHeight(cx, cz), cz); ch.mesh.rotation.y = -a;
    ch.mesh.position.y += Math.abs(Math.sin(elapsed * 7 + ch.phase)) * 0.08;
  });

  world.motes.rotation.y = elapsed * 0.008;
  world.motes.position.y = Math.sin(elapsed * 0.4) * 0.6;
  world.butterflies.forEach((b) => {
    const t = elapsed * 1.6 + b.phase;
    b.mesh.position.set(b.cx + Math.cos(t * 0.7) * 2.2, b.cy + Math.sin(t * 2.1) * 0.5, b.cz + Math.sin(t * 0.7) * 2.2);
    const flap = Math.sin(t * 14) * 0.8; b.w1.rotation.y = flap; b.w2.rotation.y = -flap;
  });

  for (const f of world.fruits) {
    if (!f.picked) continue;
    f.respawnTimer -= dt;
    if (f.respawnTimer <= 0) { f.picked = false; updateFruitInstance(f, 1.0); }
  }

  if (gameState === 'playing') {
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
    if (MOODS[moodIdx].dusk) {
      cricketTimer -= dt;
      if (cricketTimer <= 0) { sfx.playCricket(); cricketTimer = 3.5 + Math.random() * 5; }
    } else {
      birdTimer -= dt;
      if (birdTimer <= 0) { sfx.playBirdChirp(); birdTimer = 6 + Math.random() * 8; }
    }
  }
}

function updateBees(dt, elapsed) {
  const bkLvl = save.skills.beekeeper || 0;
  for (const b of world.bees) {
    if (b.stingCooldown > 0) b.stingCooldown -= dt;
    const dist = b.mesh.position.distanceTo(player.pos);
    if (gameState === 'playing' && dist < 7.2 && b.center.distanceTo(player.pos) < 12) {
      const target = player.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
      b.mesh.position.addScaledVector(target.sub(b.mesh.position).normalize(), dt * 3.1);
      b.mesh.lookAt(player.pos.x, b.mesh.position.y, player.pos.z);
    } else {
      const ang = elapsed * b.speed + b.phase;
      const tx = b.center.x + Math.cos(ang) * b.radius; const tz = b.center.z + Math.sin(ang) * b.radius; const ty = b.center.y + Math.sin(ang * 2.5) * 0.45;
      b.mesh.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 4));
      b.mesh.lookAt(tx, ty, tz);
    }
    const flap = Math.sin(elapsed * 42 + b.phase) * 0.9; b.wingL.rotation.z = flap; b.wingR.rotation.z = -flap;

    if (gameState === 'playing' && player.invulnTimer <= 0 && b.stingCooldown <= 0) {
      const hDist = Math.hypot(b.mesh.position.x - player.pos.x, b.mesh.position.z - player.pos.z);
      if (hDist < 1.05 && Math.abs(b.mesh.position.y - (player.pos.y + 1.3)) < 1.4) {
        b.stingCooldown = 4.0 + bkLvl * 1.5;
        player.invulnTimer = 2.1 + bkLvl * 0.8;
        combo = 0; comboTimer = 0;
        sfx.playSting(); hurtFlash.classList.add('active'); setTimeout(() => hurtFlash.classList.remove('active'), 300);
        const push = new THREE.Vector3(player.pos.x - b.mesh.position.x, 0, player.pos.z - b.mesh.position.z).normalize();
        player.pos.addScaledVector(push, Math.max(0.8, 2.2 - bkLvl * 0.5));
        if (Math.random() < Math.max(0.2, 1.0 - bkLvl * 0.25)) {
          const nonEmpty = ['apple', 'pear', 'orange'].filter((k) => (save.load[k] || 0) > 0);
          if (nonEmpty.length > 0) {
            const dk = nonEmpty[Math.floor(Math.random() * nonEmpty.length)];
            save.load[dk] -= 1; refreshGearFruits(); persistSave(); updateHUD();
            showToast(`🐝 Arı soktu! 1 ${FRUIT_DEFS[dk].name} düştü.`, 'bad');
          } else showToast('🐝 Dikkat! Arı soktu!', 'bad');
        } else showToast('🧤 Arıcı Eldiveni meyveni korudu!', 'teal');
      }
    }
  }
}

function updatePlayer(dt) {
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (player.grabTimer > 0) player.grabTimer -= dt;

  let moveX = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) + joyVec.x;
  let moveZ = (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) + joyVec.y;
  const mag = Math.hypot(moveX, moveZ); if (mag > 1) { moveX /= mag; moveZ /= mag; }

  const wantSprint = (keys['ShiftLeft'] || keys['ShiftRight'] || touchSprint) && mag > 0.1;
  const sprinting = wantSprint && player.stamina > 4;
  if (sprinting && boostTimer <= 0) player.stamina = Math.max(0, player.stamina - 22 * dt);
  else player.stamina = Math.min(100, player.stamina + (mag > 0.1 ? 14 : 26) * dt);

  const speed = getMoveSpeed() * (sprinting ? 1.52 : 1.0);
  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const moveDir = new THREE.Vector3().addScaledVector(right, moveX).addScaledVector(forward, -moveZ);

  player.pos.x += moveDir.x * speed * dt; player.pos.z += moveDir.z * speed * dt;
  const distO = Math.hypot(player.pos.x, player.pos.z);
  if (distO > PLAY_RADIUS - 5) { const s = (PLAY_RADIUS - 5) / distO; player.pos.x *= s; player.pos.z *= s; }

  const dPond = Math.hypot(player.pos.x - POND_POS.x, player.pos.z - POND_POS.z);
  if (dPond < POND_POS.r - 4) { const s = (POND_POS.r - 4) / Math.max(0.01, dPond); player.pos.x = POND_POS.x + (player.pos.x - POND_POS.x) * s; player.pos.z = POND_POS.z + (player.pos.z - POND_POS.z) * s; }

  enforceOrchardBounds();

  for (const c of world.colliders) {
    const dx = player.pos.x - c.x; const dz = player.pos.z - c.z; const minD = c.r + 0.65;
    if (Math.abs(dx) > minD || Math.abs(dz) > minD) continue;
    const dist = Math.hypot(dx, dz);
    if (dist < minD && dist > 0.0001) { player.pos.x += (dx / dist) * (minD - dist); player.pos.z += (dz / dist) * (minD - dist); }
  }

  const groundY = Math.max(WATER_LEVEL - 0.12, getTerrainHeight(player.pos.x, player.pos.z));
  player.vel.y -= 21 * dt; player.pos.y += player.vel.y * dt;
  if (player.pos.y <= groundY) { player.pos.y = groundY; player.vel.y = 0; player.onGround = true; }

  const mRange = getMagnetRange();
  if (mRange > 0 && getLoadCount() < getLoadCapacity()) {
    const mSq = mRange * mRange;
    for (const f of world.fruits) { if (f.picked || !save.unlocked[f.type]) continue; if (f.worldPos.distanceToSquared(player.pos) < mSq) { collectFruit(f); break; } }
  }

  const moving = mag > 0.12 && player.onGround;
  if (moving) { player.bobPhase += dt * (sprinting ? 12.2 : 8.5); player.wheelRot -= dt * speed * 1.5; sfx.playStep(sprinting); }
  const bobY = moving ? Math.sin(player.bobPhase) * 0.055 : 0;
  [fpGearObj, tpGearObj].forEach((obj) => { if (obj) obj.wheels.forEach((w) => { w.rotation.z = player.wheelRot; }); });

  camera.up.set(0, 1, 0);
  if (!thirdPerson) {
    camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + bobY, player.pos.z);
    _camEuler.set(player.pitch, player.yaw, 0, 'YXZ'); camera.quaternion.setFromEuler(_camEuler);
  } else {
    charRig.avatar.position.copy(player.pos); charRig.avatar.rotation.y = player.yaw;
    const sw = moving ? Math.sin(player.bobPhase) * 0.58 : 0;
    charRig.legL.rotation.x = sw; charRig.legR.rotation.x = -sw;
    const pushing = save.equippedGear === 'el_arabasi';
    charRig.armL.rotation.x = pushing ? -0.78 : -sw * 0.65;
    charRig.armR.rotation.x = player.grabTimer > 0 ? -1.15 : pushing ? -0.78 : sw * 0.65;
    const camDist = 6.6;
    const tCam = new THREE.Vector3(player.pos.x + Math.sin(player.yaw) * camDist * Math.cos(player.pitch * 0.5), player.pos.y + 3.1 - Math.sin(player.pitch) * 2.5, player.pos.z + Math.cos(player.yaw) * camDist * Math.cos(player.pitch * 0.5));
    const minY = getTerrainHeight(tCam.x, tCam.z) + 1.1; if (tCam.y < minY) tCam.y = minY;
    camera.position.lerp(tCam, Math.min(1, dt * 12)); camera.lookAt(player.pos.x, player.pos.y + 1.72, player.pos.z);
  }
  world.skyDome.position.copy(camera.position);

  const grabAmt = player.grabTimer > 0 ? Math.sin((player.grabTimer / 0.24) * Math.PI) : 0;
  handGroup.position.set(0.5 - grabAmt * 0.14, -0.44 + grabAmt * 0.14 + bobY * 0.3, -0.72 - grabAmt * 0.34);
  handGroup.rotation.x = grabAmt * 0.28;
  fingerObjs.forEach((f) => { f.rotation.x = -grabAmt * 0.72; });
  fpGearContainer.position.y = bobY * 0.45;

  focusedFruit = findTargetFruit();
  if (focusedFruit !== prevFocused) {
    if (prevFocused && !prevFocused.picked) updateFruitInstance(prevFocused, 1.0);
    if (focusedFruit && !focusedFruit.picked) updateFruitInstance(focusedFruit, 1.32);
    prevFocused = focusedFruit;
  }
  if (focusedFruit) {
    crosshair.classList.add('target');
    targetHint.textContent = focusedFruit.isGolden ? `🌟 ALTIN ${focusedFruit.def.name} (+${focusedFruit.def.value * 5} 🪙)` : `${focusedFruit.def.emoji} ${focusedFruit.def.name} (+${focusedFruit.def.value} 🪙)`;
    targetHint.classList.remove('hidden');
  } else { crosshair.classList.remove('target'); targetHint.classList.add('hidden'); }

  nearSpot = null; interactPrompt.classList.remove('workshop', 'barn', 'fountain');
  if (Math.hypot(player.pos.x - MARKET_POS.x, player.pos.z - (MARKET_POS.z + 2.8)) < 6.4) {
    nearSpot = { kind: 'market' }; interactPrompt.textContent = `🏪 Köy Pazarı (+%15 Bonus) — Sat${isTouchDevice ? '' : ' (E)'}`; interactPrompt.classList.remove('hidden');
  } else if (Math.hypot(player.pos.x - WORKSHOP_POS.x, player.pos.z - (WORKSHOP_POS.z + 3.2)) < 6.8) {
    nearSpot = { kind: 'workshop' }; interactPrompt.textContent = `🔨 Geliştirme Kulübesi — Eşya & Yetenek${isTouchDevice ? '' : ' (E)'}`; interactPrompt.classList.remove('hidden'); interactPrompt.classList.add('workshop');
  } else if (Math.hypot(player.pos.x - FOUNTAIN_POS.x, player.pos.z - FOUNTAIN_POS.z) < 4.5) {
    nearSpot = { kind: 'fountain' }; interactPrompt.textContent = `💧 Çeşmeden İç — +%40 Hız Boost (25s)${isTouchDevice ? '' : ' (E)'}`; interactPrompt.classList.remove('hidden'); interactPrompt.classList.add('fountain');
  } else {
    const barn = world.fieldDepots.find((d) => Math.hypot(player.pos.x - d.pos.x, player.pos.z - d.pos.z) < 6.5);
    const ws = WAYSTONES.find((w) => Math.hypot(player.pos.x - w.x, player.pos.z - w.z) < 4.8);
    if (barn) { nearSpot = { kind: 'barn', data: barn }; interactPrompt.textContent = `🏚️ ${barn.name} — Hızlı Sat${isTouchDevice ? '' : ' (E)'}`; interactPrompt.classList.remove('hidden'); interactPrompt.classList.add('barn'); }
    else if (ws) { nearSpot = { kind: 'waystone', data: ws }; interactPrompt.textContent = `🌀 Işınlanma Taşı — Haritayı Aç${isTouchDevice ? '' : ' (T / E)'}`; interactPrompt.classList.remove('hidden'); interactPrompt.classList.add('workshop'); }
    else interactPrompt.classList.add('hidden');
  }

  const m = MOODS[moodIdx];
  sunLight.position.set(player.pos.x + m.sunPos[0] * 0.72, player.pos.y + Math.max(26, m.sunPos[1]), player.pos.z + m.sunPos[2] * 0.72);
  sunLight.target.position.copy(player.pos); sunLight.target.updateMatrixWorld();

  updateCompass();
  updateHUD();
}

function updateEffects(dt) {
  for (let i = flyingFruits.length - 1; i >= 0; i--) {
    const ff = flyingFruits[i]; ff.t += dt * 3.5;
    const endPos = camera.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.45, 0));
    ff.mesh.position.lerpVectors(ff.start, endPos, Math.min(1, ff.t));
    ff.mesh.position.y += Math.sin(Math.min(1, ff.t) * Math.PI) * 1.1;
    ff.mesh.scale.setScalar(Math.max(0.1, 1 - ff.t * 0.7));
    if (ff.t >= 1) { scene.remove(ff.mesh); flyingFruits.splice(i, 1); }
  }
  for (let i = burstParticles.length - 1; i >= 0; i--) {
    const p = burstParticles[i]; p.age += dt; p.vel.y -= 9.5 * dt;
    p.mesh.position.addScaledVector(p.vel, dt); p.mesh.scale.setScalar(Math.max(0.01, 1 - p.age / p.maxAge));
    if (p.age >= p.maxAge) { scene.remove(p.mesh); burstParticles.splice(i, 1); }
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  const elapsed = now * 0.001;
  updateAmbient(dt, elapsed);
  if (gameState === 'start') {
    const a = elapsed * 0.085;
    camera.up.set(0, 1, 0);
    camera.position.set(Math.cos(a) * 56, 20 + Math.sin(a * 0.5) * 2.5, Math.sin(a) * 56 + 6);
    camera.lookAt(0, 3.8, -8); world.skyDome.position.copy(camera.position);
  } else if (gameState === 'playing') {
    updatePlayer(dt); updateBees(dt, elapsed); updateEffects(dt); drawRadar(mmCtx, minimapCanvas.width, false);
  } else updateEffects(dt);
  renderer.render(scene, camera);
}

fpGroup.visible = false;
rebuildEquippedGear(); renderHotbar(); updateHUD();
requestAnimationFrame(animate);
