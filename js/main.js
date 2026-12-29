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
  MARKET_POS,
  WORKSHOP_POS,
  PLAY_RADIUS,
  POND_POS,
  WATER_LEVEL,
} from './world.js';

// ---------- Persistence (clean v3 for 3-orchard progression) ----------
const SAVE_KEY = 'altin_bahce_v3';

const STAGE_GOALS = {
  apple: { need: 12, next: 'pear', label: '🍎 Aşama 1: Elma Topla', sub: 'Sonraki: 🍐 Armut Bahçesi açılır' },
  pear: { need: 18, next: 'orange', label: '🍐 Aşama 2: Armut Topla', sub: 'Sonraki: 🍊 Portakal Bahçesi açılır' },
  orange: { need: 24, next: null, label: '🍊 Aşama 3: Portakal Topla', sub: 'Tüm bahçeler açık! Usta hasatçı ol' },
};

function createDefaultSave() {
  return {
    gold: 0,
    totalEarned: 0,
    pickedByType: { apple: 0, pear: 0, orange: 0 },
    load: { apple: 0, pear: 0, orange: 0 },
    unlocked: { apple: true, pear: false, orange: false },
    ownedGear: [], // sequential: ['kova', 'cuval', 'el_arabasi', 'tasima_arabasi']
    equippedGear: null, // null = bare hands (capacity 8)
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
  } catch {
    // ignore
  }
}

function getActiveGearDef() {
  return save.equippedGear ? getGearById(save.equippedGear) : null;
}
function getLoadCapacity() {
  return getActiveGearDef()?.capacity || 8;
}
function getLoadCount() {
  return (save.load.apple || 0) + (save.load.pear || 0) + (save.load.orange || 0);
}
function getLoadValue() {
  return (
    (save.load.apple || 0) * FRUIT_DEFS.apple.value +
    (save.load.pear || 0) * FRUIT_DEFS.pear.value +
    (save.load.orange || 0) * FRUIT_DEFS.orange.value
  );
}
function getMoveSpeed() {
  const mult = getActiveGearDef()?.speedMult || 1.0;
  return 9.2 * mult;
}
function getPickRange() {
  return 5.6 + (getActiveGearDef()?.reachBonus || 0);
}
function getMagnetRange() {
  return getActiveGearDef()?.magnet || 0;
}

// ---------- DOM ----------
const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap');
const mmCtx = minimapCanvas.getContext('2d');

const hud = document.getElementById('hud');
const hotbar = document.getElementById('hotbar');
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
const stageTitle = document.getElementById('stage-title');
const stageCount = document.getElementById('stage-count');
const stageFill = document.getElementById('stage-fill');
const stageSub = document.getElementById('stage-sub');
const toastContainer = document.getElementById('toast-container');

const startOverlay = document.getElementById('start-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const marketOverlay = document.getElementById('market-overlay');
const workshopOverlay = document.getElementById('workshop-overlay');

const btnPlay = document.getElementById('btn-play');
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
const btnSellAll = document.getElementById('btn-sell-all');

const isTouchDevice =
  'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;

const sfx = new SoundFX();

// ---------- Three.js Setup (Landscape Wide View + Crisp Shadows) ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7ac5f0);
scene.fog = new THREE.FogExp2(0xe6f0e4, 0.0029);

function getTargetFOV() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  // Wider panoramic horizontal angle when landscape!
  return aspect >= 1.2 ? 66 : 74;
}

const camera = new THREE.PerspectiveCamera(getTargetFOV(), window.innerWidth / window.innerHeight, 0.12, 620);
camera.up.set(0, 1, 0);
camera.rotation.order = 'YXZ';
const _camEuler = new THREE.Euler(0, 0, 0, 'YXZ');
scene.add(camera);

// Three-point outdoor lighting with improved soft shadows
const hemiLight = new THREE.HemisphereLight(0xdff4ff, 0x4f7c33, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1c9, 1.78);
sunLight.position.set(75, 86, 58);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isTouchDevice ? 1536 : 2048, isTouchDevice ? 1536 : 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 260;
const sd = 82;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd;
sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.035;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.36);
rimLight.position.set(-70, 38, -60);
scene.add(rimLight);

// Build 520x520m World
const world = buildWorld(scene, save.unlocked);

// ---------- First-Person Hand & Dynamic Equipped Gear ----------
const fpGroup = new THREE.Group();
camera.add(fpGroup);

const { handGroup, fingerObjs } = buildFirstPersonHand();
handGroup.position.set(0.5, -0.44, -0.72);
fpGroup.add(handGroup);

const fpGearContainer = new THREE.Group();
fpGroup.add(fpGearContainer);

// ---------- Detailed Third-Person Farmer Character ----------
const charRig = buildCharacter();
charRig.avatar.visible = false;
scene.add(charRig.avatar);

let fpGearObj = null;
let tpGearObj = null;

function rebuildEquippedGear() {
  while (fpGearContainer.children.length > 0) fpGearContainer.remove(fpGearContainer.children[0]);
  while (charRig.gearMount.children.length > 0) charRig.gearMount.remove(charRig.gearMount.children[0]);

  const id = save.equippedGear;
  fpGearObj = buildGearMesh(id, true);
  tpGearObj = buildGearMesh(id, false);

  // Position cleanly in lower-left/front horizontal framing for each tier
  if (id === 'el_arabasi') {
    fpGearObj.root.position.set(-0.22, -0.66, -1.18);
    fpGearObj.root.rotation.set(0.08, 0.14, 0);
    tpGearObj.root.position.set(0, 0.62, -1.48);
  } else if (id === 'tasima_arabasi') {
    fpGearObj.root.position.set(-0.25, -0.72, -1.35);
    fpGearObj.root.rotation.set(0.1, 0.18, 0);
    tpGearObj.root.position.set(0, 0.45, 2.05);
  } else if (id === 'cuval') {
    fpGearObj.root.position.set(-0.56, -0.52, -0.76);
    tpGearObj.root.position.set(0, 1.15, 0.46);
  } else if (id === 'kova') {
    fpGearObj.root.position.set(-0.56, -0.52, -0.76);
    tpGearObj.root.position.set(-0.56, 0.85, -0.2);
  } else {
    fpGearObj.root.position.set(-0.56, -0.52, -0.74);
    tpGearObj.root.position.set(0.0, 1.0, 0.42);
  }

  fpGearContainer.add(fpGearObj.root);
  charRig.gearMount.add(tpGearObj.root);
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
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 8, 6),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
      );
      const a = (i / Math.max(1, count.length)) * Math.PI * 2;
      const r = i < 6 ? 0.115 : 0.055;
      m.position.set(Math.cos(a) * r, i < 6 ? 0.03 : 0.1, Math.sin(a) * r);
      obj.fruitMount.add(m);
    });
  });
}

// ---------- Particles & Flying Pick Animations ----------
const flyingFruits = [];
const burstParticles = [];
const burstGeo = new THREE.SphereGeometry(0.12, 6, 5);

function spawnBurst(pos, colorHex, count = 10) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(burstGeo, mat);
    m.position.copy(pos);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = 2.2 + Math.random() * 4.2;
    burstParticles.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(a) * sp, 2.8 + Math.random() * 3.8, Math.sin(a) * sp),
      age: 0,
      maxAge: 0.55 + Math.random() * 0.35,
    });
  }
}

function spawnFlyingFruit(fruit) {
  const copy = new THREE.Mesh(
    new THREE.SphereGeometry(fruit.def.radius * 0.85, 8, 7),
    new THREE.MeshStandardMaterial({ color: fruit.def.color, roughness: 0.32 })
  );
  copy.position.copy(fruit.worldPos);
  scene.add(copy);
  flyingFruits.push({ mesh: copy, start: fruit.worldPos.clone(), t: 0 });
}

// ---------- Player & Input State ----------
const player = {
  pos: new THREE.Vector3(0, getTerrainHeight(0, 14), 14),
  vel: new THREE.Vector3(),
  yaw: 0, // facing North (-Z): sees Pazar on left, Geliştirme Kulübesi on right, Armut gate straight ahead!
  pitch: -0.02,
  onGround: true,
  eyeHeight: 1.78,
  bobPhase: 0,
  grabTimer: 0,
  invulnTimer: 0,
  wheelRot: 0,
};

let gameState = 'start'; // 'start' | 'playing' | 'paused' | 'market' | 'workshop'
let thirdPerson = false;
let focusedFruit = null;
let nearSpot = null; // 'market' | 'workshop' | null
let birdTimer = 5 + Math.random() * 5;
let lastZone = '';

const keys = {};
let pointerLocked = false;
let draggingLook = false;
let lastMouseX = 0;
let lastMouseY = 0;
let mouseDownTime = 0;
let mouseMovedDist = 0;

let joyTouchId = null;
let joyOrigin = { x: 0, y: 0 };
let joyVec = { x: 0, y: 0 };
let lookTouchId = null;
let lastLook = { x: 0, y: 0 };
let touchStartTime = 0;
let touchMoveDist = 0;
let touchSprint = false;

// ---------- UI Helpers ----------
function showToast(text, cls = '') {
  const el = document.createElement('div');
  el.className = `toast ${cls}`;
  el.textContent = text;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 2450);
}

function renderHotbar() {
  hotbar.innerHTML = '';
  GEAR_TIERS.forEach((tier) => {
    const owned = save.ownedGear.includes(tier.id);
    const active = save.equippedGear === tier.id;
    const slot = document.createElement('div');
    slot.className = `slot ${owned ? 'owned' : 'locked'} ${active ? 'active' : ''}`;
    slot.innerHTML = `
      <span class="slot-key">${tier.slot}</span>
      <span class="slot-ico">${owned ? tier.emoji : '🔒'}</span>
      <span class="slot-lbl">${tier.name}</span>
      ${owned ? `<span class="slot-cap">${tier.capacity}</span>` : ''}
    `;
    slot.addEventListener('click', () => selectGearSlot(tier.id));
    hotbar.appendChild(slot);
  });
}

function selectGearSlot(gearId) {
  if (!save.ownedGear.includes(gearId)) {
    const tier = getGearById(gearId);
    sfx.playError();
    showToast(`🔒 ${tier.name} için Geliştirme Kulübesine git!`, 'teal');
    return;
  }
  if (save.equippedGear === gearId) return;
  save.equippedGear = gearId;
  sfx.playEquip();
  rebuildEquippedGear();
  renderHotbar();
  updateHUD();
  persistSave();
  const tier = getGearById(gearId);
  showToast(`${tier.emoji} ${tier.name} kuşanıldı! (Kapasite: ${tier.capacity})`, 'teal');
}

function getCurrentStageKey() {
  if (!save.unlocked.pear) return 'apple';
  if (!save.unlocked.orange) return 'pear';
  return 'orange';
}

function updateHUD() {
  const activeGear = getActiveGearDef();
  const cap = getLoadCapacity();
  const cnt = getLoadCount();
  hudGold.textContent = save.gold;
  hudGearIco.textContent = activeGear ? activeGear.emoji : '👐';
  hudLoad.textContent = `${cnt}/${cap}`;
  loadChip.classList.toggle('full', cnt >= cap);

  const z = getZoneName(player.pos.x, player.pos.z);
  if (z !== lastZone) {
    lastZone = z;
    zoneBadge.textContent = z;
  }

  const sk = getCurrentStageKey();
  const goal = STAGE_GOALS[sk];
  const prog = save.pickedByType[sk] || 0;
  stageTitle.textContent = goal.label;
  stageCount.textContent = `${Math.min(prog, goal.need)} / ${goal.need}`;
  stageFill.style.width = `${Math.min(100, (prog / goal.need) * 100)}%`;
  stageSub.textContent = sk === 'orange' && prog >= goal.need ? '🏆 Usta Hasatçı! Tüm bahçeler açık' : goal.sub;
}

function checkOrchardUnlocks() {
  if (!save.unlocked.pear && (save.pickedByType.apple || 0) >= STAGE_GOALS.apple.need) {
    save.unlocked.pear = true;
    world.gates.pear.barrier.visible = false;
    spawnBurst(world.gates.pear.gatePos.clone().add(new THREE.Vector3(0, 3, 0)), 0x84cc16, 26);
    sfx.playUnlockGarden();
    showToast('🎉 Armut Bahçesi KİLİDİ AÇILDI! (Kuzey kapısı)', 'good');
  }
  if (!save.unlocked.orange && (save.pickedByType.pear || 0) >= STAGE_GOALS.pear.need) {
    save.unlocked.orange = true;
    world.gates.orange.barrier.visible = false;
    spawnBurst(world.gates.orange.gatePos.clone().add(new THREE.Vector3(0, 3, 0)), 0xf97316, 28);
    sfx.playUnlockGarden();
    showToast('🎉 Portakal Bahçesi KİLİDİ AÇILDI! (Doğu kapısı)', 'gold');
  }
}

// ---------- Market Modal (Sell Apple, Pear, Orange) ----------
function renderMarket() {
  document.getElementById('market-gold').textContent = save.gold;
  const list = document.getElementById('sell-list');
  list.innerHTML = '';

  ['apple', 'pear', 'orange'].forEach((k) => {
    const def = FRUIT_DEFS[k];
    const n = save.load[k] || 0;
    const card = document.createElement('div');
    card.className = 'sell-card';
    card.innerHTML = `
      <div class="ico">${def.emoji}</div>
      <div class="name">${def.name}</div>
      <div class="meta">Adet: <b>${n}</b> • ${def.value} 🪙/ad</div>
      <button class="gear-btn" ${n === 0 ? 'disabled' : ''}>Sat (+${n * def.value} 🪙)</button>
    `;
    card.querySelector('button').addEventListener('click', () => sellFruitType(k));
    list.appendChild(card);
  });

  const totalCnt = getLoadCount();
  const totalVal = getLoadValue();
  document.getElementById('sell-count').textContent = totalCnt;
  document.getElementById('sell-breakdown').textContent =
    totalCnt === 0
      ? 'Yükün boş. Bahçelerden meyve toplayıp gel!'
      : ['apple', 'pear', 'orange']
          .filter((k) => (save.load[k] || 0) > 0)
          .map((k) => `${FRUIT_DEFS[k].emoji} ${save.load[k]}`)
          .join('  •  ');
  btnSellAll.textContent = `Hepsini Sat (+${totalVal} 🪙)`;
  btnSellAll.disabled = totalCnt === 0;
}

function sellFruitType(type) {
  const n = save.load[type] || 0;
  if (n <= 0) return;
  const earned = n * FRUIT_DEFS[type].value;
  save.gold += earned;
  save.totalEarned += earned;
  save.load[type] = 0;
  sfx.playSell();
  refreshGearFruits();
  persistSave();
  updateHUD();
  renderMarket();
  showToast(`🪙 ${n} ${FRUIT_DEFS[type].name} satıldı: +${earned} Altın!`, 'gold');
}

function sellAll() {
  const totalCnt = getLoadCount();
  const totalVal = getLoadValue();
  if (totalCnt === 0) return;
  save.gold += totalVal;
  save.totalEarned += totalVal;
  save.load = { apple: 0, pear: 0, orange: 0 };
  sfx.playSell();
  refreshGearFruits();
  persistSave();
  updateHUD();
  renderMarket();
  showToast(`🪙 Tüm yük (${totalCnt}) satıldı: +${totalVal} Altın!`, 'gold');
}

// ---------- Workshop Shed Modal (Sequential Tiered Items) ----------
function renderWorkshop() {
  document.getElementById('workshop-gold').textContent = save.gold;
  const list = document.getElementById('gear-list');
  list.innerHTML = '';

  GEAR_TIERS.forEach((tier) => {
    const owned = save.ownedGear.includes(tier.id);
    const active = save.equippedGear === tier.id;
    const reqMet = !tier.req || save.ownedGear.includes(tier.req);
    const reqDef = tier.req ? getGearById(tier.req) : null;

    const card = document.createElement('div');
    card.className = `gear-card ${owned ? 'owned' : !reqMet ? 'locked' : ''}`;

    let btnLabel = `Satın Al (${tier.cost} 🪙)`;
    let btnClass = 'gear-btn';
    let disabled = false;

    if (active) {
      btnLabel = '✓ Kuşanıldı';
      btnClass = 'gear-btn equip';
      disabled = true;
    } else if (owned) {
      btnLabel = 'Kuşan';
      btnClass = 'gear-btn equip';
    } else if (!reqMet) {
      btnLabel = `🔒 Önce ${reqDef.name}`;
      disabled = true;
    } else if (save.gold < tier.cost) {
      disabled = true;
    }

    card.innerHTML = `
      <div>
        <div class="gear-top">
          <span class="gear-ico">${tier.emoji}</span>
          <div>
            <div class="gear-tier">Kademe ${tier.slot} • Slot [${tier.slot}]</div>
            <div class="gear-name">${tier.name}</div>
          </div>
        </div>
        <div class="gear-desc">${tier.desc}</div>
      </div>
      <button class="${btnClass}" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
    `;

    card.querySelector('button').addEventListener('click', () => {
      if (owned) {
        selectGearSlot(tier.id);
        renderWorkshop();
        return;
      }
      if (!reqMet || save.gold < tier.cost) return;
      save.gold -= tier.cost;
      save.ownedGear.push(tier.id);
      save.equippedGear = tier.id;
      sfx.playBuyGear();
      rebuildEquippedGear();
      renderHotbar();
      persistSave();
      updateHUD();
      renderWorkshop();
      showToast(`🎉 ${tier.emoji} ${tier.name} satın alındı ve kuşanıldı!`, 'teal');
    });

    list.appendChild(card);
  });
}

// ---------- Fruit Picking ----------
const raycaster = new THREE.Raycaster();

function findTargetFruit() {
  const range = getPickRange();
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const camPos = camera.getWorldPosition(new THREE.Vector3());

  let best = null;
  let bestScore = Infinity;
  for (const f of world.fruits) {
    if (f.picked) continue;
    const dist = f.worldPos.distanceTo(player.pos);
    if (dist > range + 1.2) continue;
    const toF = f.worldPos.clone().sub(camPos);
    const camDist = toF.length();
    if (camDist > range + (thirdPerson ? 6.0 : 0.9)) continue;
    toF.normalize();
    const dot = dir.dot(toF);
    if (dot < 0.85) continue;
    const sc = (1 - dot) * 14 + camDist * 0.25;
    if (sc < bestScore) {
      bestScore = sc;
      best = f;
    }
  }
  return best;
}

function pickFruitAtScreenPoint(clientX, clientY) {
  const ndc = new THREE.Vector2(
    (clientX / window.innerWidth) * 2 - 1,
    -(clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  let closest = null;
  let bestDist = Infinity;
  for (const f of world.fruits) {
    if (f.picked) continue;
    const dPlayer = f.worldPos.distanceTo(player.pos);
    if (dPlayer > getPickRange() + 2.2) continue;
    const dRay = raycaster.ray.distanceToPoint(f.worldPos);
    if (dRay < 1.0 && dPlayer < bestDist) {
      bestDist = dPlayer;
      closest = f;
    }
  }
  if (closest) {
    collectFruit(closest);
    return true;
  }
  return false;
}

function collectFruit(fruit) {
  if (!fruit || fruit.picked) return false;
  if (!save.unlocked[fruit.type]) {
    sfx.playError();
    const reqName = fruit.type === 'pear' ? 'Elma' : 'Armut';
    showToast(`🔒 Önce ${reqName} bahçesi aşamasını tamamla!`, 'bad');
    return false;
  }
  if (getLoadCount() >= getLoadCapacity()) {
    sfx.playError();
    showToast('📦 Yükün doldu! Köy Pazarında sat veya ekipman büyüt.', 'bad');
    return false;
  }

  fruit.picked = true;
  fruit.respawnTimer = fruit.def.respawn;
  fruit.mesh.visible = false;
  player.grabTimer = 0.24;

  save.load[fruit.type] = (save.load[fruit.type] || 0) + 1;
  save.pickedByType[fruit.type] = (save.pickedByType[fruit.type] || 0) + 1;

  sfx.playPick();
  spawnBurst(fruit.worldPos, fruit.def.color, 9);
  spawnFlyingFruit(fruit);
  refreshGearFruits();

  showToast(`${fruit.def.emoji} ${fruit.def.name} toplandı (+${fruit.def.value} 🪙)`, 'good');
  checkOrchardUnlocks();
  persistSave();
  updateHUD();
  return true;
}

function tryInteractOrPick() {
  if (gameState !== 'playing') return;
  if (nearSpot === 'market') {
    openMarket();
    return;
  }
  if (nearSpot === 'workshop') {
    openWorkshop();
    return;
  }
  player.grabTimer = 0.22;
  const target = focusedFruit || findNearestFruit(getPickRange() * 0.85);
  if (target) collectFruit(target);
}

function findNearestFruit(maxDist) {
  let best = null;
  let bd = maxDist;
  for (const f of world.fruits) {
    if (f.picked) continue;
    const d = f.worldPos.distanceTo(player.pos);
    if (d < bd) {
      bd = d;
      best = f;
    }
  }
  return best;
}

// ---------- Mode Switching ----------
function setModeUI(mode) {
  gameState = mode;
  startOverlay.classList.toggle('hidden', mode !== 'start');
  pauseOverlay.classList.toggle('hidden', mode !== 'paused');
  marketOverlay.classList.toggle('hidden', mode !== 'market');
  workshopOverlay.classList.toggle('hidden', mode !== 'workshop');

  const active = mode === 'playing';
  hud.classList.toggle('hidden', mode === 'start');
  hotbar.classList.toggle('hidden', mode === 'start');
  crosshair.classList.toggle('hidden', !active || isTouchDevice);
  pcHint.classList.toggle('hidden', !active || isTouchDevice);
  touchControls.classList.toggle('hidden', !active || !isTouchDevice);

  if (!active) {
    targetHint.classList.add('hidden');
    interactPrompt.classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }
  fpGroup.visible = active && !thirdPerson;
  charRig.avatar.visible = active && thirdPerson;
}

function startGame() {
  sfx.unlock();
  // Try locking mobile screen into wide landscape angle
  if (isTouchDevice && screen.orientation?.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
  setModeUI('playing');
  rebuildEquippedGear();
  renderHotbar();
  updateHUD();
  showToast('🍎 Önce batıdaki Elma Bahçesine git!', 'good');
  if (!isTouchDevice) canvas.requestPointerLock?.();
}

function openMarket() {
  renderMarket();
  setModeUI('market');
}

function openWorkshop() {
  renderWorkshop();
  setModeUI('workshop');
}

function openPause() {
  document.getElementById('stat-apple').textContent = save.pickedByType.apple || 0;
  document.getElementById('stat-pear').textContent = save.pickedByType.pear || 0;
  document.getElementById('stat-orange').textContent = save.pickedByType.orange || 0;
  document.getElementById('stat-earned').textContent = save.totalEarned || 0;
  setModeUI('paused');
}

function toggleCamera() {
  thirdPerson = !thirdPerson;
  fpGroup.visible = gameState === 'playing' && !thirdPerson;
  charRig.avatar.visible = gameState === 'playing' && thirdPerson;
  showToast(thirdPerson ? '📷 3. Şahıs (Karakter)' : '✋ 1. Şahıs (El & Ekipman)');
}

// ---------- Wiring ----------
btnPlay.addEventListener('click', startGame);
btnResume.addEventListener('click', () => {
  setModeUI('playing');
  if (!isTouchDevice) canvas.requestPointerLock?.();
});
btnMenu.addEventListener('click', () => {
  if (gameState === 'playing') openPause();
  else if (gameState === 'paused') setModeUI('playing');
});
btnMarket.addEventListener('click', openMarket);
btnWorkshop.addEventListener('click', openWorkshop);
btnMarketClose.addEventListener('click', () => setModeUI('playing'));
btnWorkshopClose.addEventListener('click', () => setModeUI('playing'));
btnSellAll.addEventListener('click', sellAll);
btnCam.addEventListener('click', toggleCamera);
btnSound.addEventListener('click', () => {
  sfx.setEnabled(!sfx.enabled);
  btnSound.textContent = sfx.enabled ? '🔊' : '🔇';
});
btnHome.addEventListener('click', () => {
  player.pos.set(0, getTerrainHeight(0, 14), 14);
  player.yaw = 0;
  player.pitch = -0.02;
  setModeUI('playing');
  showToast('🏡 Köy Meydanına döndün!');
});
btnReset.addEventListener('click', () => {
  save = createDefaultSave();
  world.gates.pear.barrier.visible = true;
  world.gates.orange.barrier.visible = true;
  persistSave();
  rebuildEquippedGear();
  renderHotbar();
  updateHUD();
  player.pos.set(0, getTerrainHeight(0, 14), 14);
  player.yaw = 0;
  setModeUI('playing');
  showToast('Oyun sıfırlandı.');
});
rotateDismiss.addEventListener('click', () => {
  rotateHint.classList.add('dismissed');
});
interactPrompt.addEventListener('click', () => {
  if (nearSpot === 'market') openMarket();
  else if (nearSpot === 'workshop') openWorkshop();
});

// Keyboard
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Escape') {
    if (gameState === 'market' || gameState === 'workshop' || gameState === 'paused') setModeUI('playing');
    else if (gameState === 'playing') openPause();
  }
  if (gameState !== 'playing') return;
  if (e.code === 'KeyE') tryInteractOrPick();
  if (e.code === 'KeyV') toggleCamera();
  if (e.code === 'KeyM') openMarket();
  if (e.code === 'KeyU') openWorkshop();
  if (e.code === 'Digit1') selectGearSlot('kova');
  if (e.code === 'Digit2') selectGearSlot('cuval');
  if (e.code === 'Digit3') selectGearSlot('el_arabasi');
  if (e.code === 'Digit4') selectGearSlot('tasima_arabasi');
  if (e.code === 'Space' && player.onGround) {
    player.vel.y = 8.6;
    player.onGround = false;
    sfx.playJump();
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === canvas;
});

canvas.addEventListener('mousedown', (e) => {
  if (gameState !== 'playing' || isTouchDevice) return;
  sfx.unlock();
  mouseDownTime = performance.now();
  mouseMovedDist = 0;
  if (!pointerLocked) {
    draggingLook = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  } else {
    tryInteractOrPick();
  }
});

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'playing') return;
  if (pointerLocked) {
    player.yaw -= e.movementX * 0.0024;
    player.pitch = Math.max(-0.95, Math.min(0.95, player.pitch - e.movementY * 0.0024));
  } else if (draggingLook) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    mouseMovedDist += Math.hypot(dx, dy);
    player.yaw -= dx * 0.004;
    player.pitch = Math.max(-0.95, Math.min(0.95, player.pitch - dy * 0.004));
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
const joyZone = document.getElementById('joystick-zone');
const joyBase = document.getElementById('joystick-base');
const joyKnob = document.getElementById('joystick-knob');
const lookZone = document.getElementById('look-zone');
const tPick = document.getElementById('t-pick');
const tJump = document.getElementById('t-jump');
const tSprint = document.getElementById('t-sprint');

function updateJoyCenter() {
  const r = joyBase.getBoundingClientRect();
  joyOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

joyZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  sfx.unlock();
  if (joyTouchId !== null) return;
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  updateJoyCenter();
  handleJoyMove(t);
}, { passive: false });

function handleJoyMove(t) {
  const maxR = 40;
  let dx = t.clientX - joyOrigin.x;
  let dy = t.clientY - joyOrigin.y;
  const len = Math.hypot(dx, dy);
  if (len > maxR) {
    dx = (dx / len) * maxR;
    dy = (dy / len) * maxR;
  }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec.x = dx / maxR;
  joyVec.y = dy / maxR;
}

joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) handleJoyMove(t);
  }
}, { passive: false });

function endJoy(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      joyTouchId = null;
      joyVec.x = 0;
      joyVec.y = 0;
      joyKnob.style.transform = 'translate(0px, 0px)';
    }
  }
}
joyZone.addEventListener('touchend', endJoy);
joyZone.addEventListener('touchcancel', endJoy);

lookZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  sfx.unlock();
  if (lookTouchId !== null) return;
  const t = e.changedTouches[0];
  lookTouchId = t.identifier;
  lastLook = { x: t.clientX, y: t.clientY };
  touchStartTime = performance.now();
  touchMoveDist = 0;
}, { passive: false });

lookZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      const dx = t.clientX - lastLook.x;
      const dy = t.clientY - lastLook.y;
      lastLook = { x: t.clientX, y: t.clientY };
      touchMoveDist += Math.hypot(dx, dy);
      player.yaw -= dx * 0.0052;
      player.pitch = Math.max(-0.95, Math.min(0.95, player.pitch - dy * 0.0046));
    }
  }
}, { passive: false });

function endLook(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      lookTouchId = null;
      if (touchMoveDist < 12 && performance.now() - touchStartTime < 260) {
        pickFruitAtScreenPoint(t.clientX, t.clientY);
      }
    }
  }
}
lookZone.addEventListener('touchend', endLook);
lookZone.addEventListener('touchcancel', endLook);

tPick.addEventListener('touchstart', (e) => {
  e.preventDefault();
  sfx.unlock();
  tryInteractOrPick();
}, { passive: false });
tJump.addEventListener('touchstart', (e) => {
  e.preventDefault();
  sfx.unlock();
  if (player.onGround) {
    player.vel.y = 8.6;
    player.onGround = false;
    sfx.playJump();
  }
}, { passive: false });
tSprint.addEventListener('touchstart', (e) => {
  e.preventDefault();
  touchSprint = !touchSprint;
  tSprint.classList.toggle('active', touchSprint);
}, { passive: false });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = getTargetFOV();
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Minimap showing 3 Separate Orchards + Gates + Market + Workshop ----------
function drawMinimap() {
  const s = minimapCanvas.width;
  const cx = s / 2;
  const cy = s / 2;
  const scale = s / (PLAY_RADIUS * 2.1);

  mmCtx.clearRect(0, 0, s, s);
  mmCtx.save();
  mmCtx.beginPath();
  mmCtx.arc(cx, cy, cx - 1, 0, Math.PI * 2);
  mmCtx.clip();

  mmCtx.fillStyle = '#407530';
  mmCtx.fillRect(0, 0, s, s);

  // Dirt avenues
  mmCtx.strokeStyle = 'rgba(220, 190, 138, 0.78)';
  mmCtx.lineWidth = 3;
  mmCtx.beginPath();
  mmCtx.moveTo(cx - 72 * scale, cy);
  mmCtx.lineTo(cx + 72 * scale, cy);
  mmCtx.moveTo(cx, cy - 72 * scale);
  mmCtx.lineTo(cx, cy + 88 * scale);
  mmCtx.stroke();

  // 3 Distinct orchard circles
  Object.values(ORCHARDS).forEach((o) => {
    const ox = cx + o.x * scale;
    const oz = cy + o.z * scale;
    const unlocked = save.unlocked[o.id];
    mmCtx.fillStyle = unlocked ? `${o.color}55` : 'rgba(60, 60, 60, 0.58)';
    mmCtx.strokeStyle = unlocked ? o.color : '#cbd5e1';
    mmCtx.lineWidth = 1.8;
    mmCtx.beginPath();
    mmCtx.arc(ox, oz, o.r * scale, 0, Math.PI * 2);
    mmCtx.fill();
    mmCtx.stroke();
  });

  // Pond
  mmCtx.fillStyle = '#38bdf8';
  mmCtx.beginPath();
  mmCtx.arc(cx + POND_POS.x * scale, cy + POND_POS.z * scale, POND_POS.r * scale, 0, Math.PI * 2);
  mmCtx.fill();

  // Trees
  for (const t of world.treeDots) {
    mmCtx.fillStyle = t.color;
    mmCtx.fillRect(cx + t.x * scale - 1, cy + t.z * scale - 1, 2, 2);
  }

  // Market (amber dot) & Workshop (teal dot)
  mmCtx.fillStyle = '#fbbf24';
  mmCtx.beginPath();
  mmCtx.arc(cx + MARKET_POS.x * scale, cy + MARKET_POS.z * scale, 3.8, 0, Math.PI * 2);
  mmCtx.fill();
  mmCtx.fillStyle = '#2dd4bf';
  mmCtx.beginPath();
  mmCtx.arc(cx + WORKSHOP_POS.x * scale, cy + WORKSHOP_POS.z * scale, 3.8, 0, Math.PI * 2);
  mmCtx.fill();

  // Player arrow
  const px = cx + player.pos.x * scale;
  const py = cy + player.pos.z * scale;
  mmCtx.translate(px, py);
  mmCtx.rotate(-player.yaw);
  mmCtx.fillStyle = '#ffffff';
  mmCtx.strokeStyle = '#14532d';
  mmCtx.lineWidth = 1.5;
  mmCtx.beginPath();
  mmCtx.moveTo(0, -6);
  mmCtx.lineTo(4.5, 5);
  mmCtx.lineTo(0, 2.5);
  mmCtx.lineTo(-4.5, 5);
  mmCtx.closePath();
  mmCtx.fill();
  mmCtx.stroke();
  mmCtx.restore();
}

// ---------- Orchard Fence & Locked Gate Enforcement ----------
function enforceOrchardBounds() {
  Object.values(ORCHARDS).forEach((o) => {
    const dx = player.pos.x - o.x;
    const dz = player.pos.z - o.z;
    const d = Math.hypot(dx, dz);
    const unlocked = save.unlocked[o.id];
    const ang = Math.atan2(dz, dx);
    const gateDiff = Math.abs(((ang - o.gateAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const nearGateOpening = gateDiff < 0.145;

    // Locked orchard keeps players safely outside its stone fence & gate
    if (!unlocked) {
      if (d < o.r + 1.1) {
        const push = (o.r + 1.1) / Math.max(0.01, d);
        player.pos.x = o.x + dx * push;
        player.pos.z = o.z + dz * push;
      }
      return;
    }

    // Unlocked orchard: allow entering/exiting freely through wide stone gate opening!
    if (!nearGateOpening) {
      if (d > o.r - 1.1 && d < o.r + 0.1) {
        const s = (o.r - 1.1) / d;
        player.pos.x = o.x + dx * s;
        player.pos.z = o.z + dz * s;
      } else if (d >= o.r + 0.1 && d < o.r + 1.15) {
        const s = (o.r + 1.15) / d;
        player.pos.x = o.x + dx * s;
        player.pos.z = o.z + dz * s;
      }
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

  Object.values(world.gates).forEach((g) => {
    if (g.barrier.visible && g.lockGlow) {
      g.lockGlow.rotation.y += dt * 1.8;
      g.lockGlow.position.y = 2.6 + Math.sin(elapsed * 3) * 0.18;
    }
  });

  for (const c of world.clouds) {
    c.mesh.position.x += c.speed * dt;
    if (c.mesh.position.x > 260) c.mesh.position.x = -260;
  }

  world.water.position.y = WATER_LEVEL + Math.sin(elapsed * 1.4) * 0.035;
  if (world.waterTex) {
    world.waterTex.offset.x = (elapsed * 0.025) % 1;
    world.waterTex.offset.y = (elapsed * 0.015) % 1;
  }

  world.birds.forEach((bird) => {
    const a = elapsed * bird.speed + bird.phase;
    bird.mesh.position.set(Math.cos(a) * bird.radius, bird.height + Math.sin(a * 3) * 1.6, Math.sin(a) * bird.radius);
    bird.mesh.rotation.y = -a;
    const flap = Math.sin(elapsed * 6.5 + bird.phase) * 0.45;
    bird.wl.rotation.z = flap;
    bird.wr.rotation.z = -flap;
  });

  world.motes.rotation.y = elapsed * 0.01;
  world.motes.position.y = Math.sin(elapsed * 0.4) * 0.6;

  world.butterflies.forEach((b) => {
    const t = elapsed * 1.6 + b.phase;
    b.mesh.position.set(b.cx + Math.cos(t * 0.7) * 2.2, b.cy + Math.sin(t * 2.1) * 0.5, b.cz + Math.sin(t * 0.7) * 2.2);
    const flap = Math.sin(t * 14) * 0.8;
    b.w1.rotation.y = flap;
    b.w2.rotation.y = -flap;
  });

  for (const f of world.fruits) {
    if (f.picked) {
      f.respawnTimer -= dt;
      if (f.respawnTimer <= 0) {
        f.picked = false;
        f.mesh.visible = true;
        f.mesh.scale.setScalar(0.1);
      }
      continue;
    }
    const sway = Math.sin(elapsed * 2.1 + f.swayPhase) * 0.04;
    f.mesh.position.x = f.baseLocal.x + sway;
    const ts = focusedFruit === f ? 1.24 : 1.0;
    f.mesh.scale.setScalar(f.mesh.scale.x + (ts - f.mesh.scale.x) * Math.min(1, dt * 10));
  }

  if (gameState === 'playing') {
    birdTimer -= dt;
    if (birdTimer <= 0) {
      sfx.playBirdChirp();
      birdTimer = 6 + Math.random() * 8;
    }
  }
}

function updateBees(dt, elapsed) {
  for (const b of world.bees) {
    if (b.stingCooldown > 0) b.stingCooldown -= dt;
    const dist = b.mesh.position.distanceTo(player.pos);
    if (gameState === 'playing' && dist < 7.0 && b.center.distanceTo(player.pos) < 11) {
      const target = player.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
      b.mesh.position.addScaledVector(target.sub(b.mesh.position).normalize(), dt * 3.1);
      b.mesh.lookAt(player.pos.x, b.mesh.position.y, player.pos.z);
    } else {
      const ang = elapsed * b.speed + b.phase;
      const tx = b.center.x + Math.cos(ang) * b.radius;
      const tz = b.center.z + Math.sin(ang) * b.radius;
      const ty = b.center.y + Math.sin(ang * 2.5) * 0.45;
      b.mesh.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 4));
      b.mesh.lookAt(tx, ty, tz);
    }
    const flap = Math.sin(elapsed * 42 + b.phase) * 0.9;
    b.wingL.rotation.z = flap;
    b.wingR.rotation.z = -flap;

    if (gameState === 'playing' && player.invulnTimer <= 0 && b.stingCooldown <= 0) {
      const hDist = Math.hypot(b.mesh.position.x - player.pos.x, b.mesh.position.z - player.pos.z);
      if (hDist < 1.05 && Math.abs(b.mesh.position.y - (player.pos.y + 1.3)) < 1.4) {
        b.stingCooldown = 3.6;
        player.invulnTimer = 2.1;
        sfx.playSting();
        hurtFlash.classList.add('active');
        setTimeout(() => hurtFlash.classList.remove('active'), 300);
        const push = new THREE.Vector3(player.pos.x - b.mesh.position.x, 0, player.pos.z - b.mesh.position.z).normalize();
        player.pos.addScaledVector(push, 2.2);

        const nonEmpty = ['apple', 'pear', 'orange'].filter((k) => (save.load[k] || 0) > 0);
        if (nonEmpty.length > 0) {
          const dk = nonEmpty[Math.floor(Math.random() * nonEmpty.length)];
          save.load[dk] -= 1;
          refreshGearFruits();
          persistSave();
          updateHUD();
          showToast(`🐝 Arı soktu! 1 ${FRUIT_DEFS[dk].name} düştü.`, 'bad');
        } else {
          showToast('🐝 Dikkat! Arı soktu!', 'bad');
        }
      }
    }
  }
}

function updatePlayer(dt) {
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (player.grabTimer > 0) player.grabTimer -= dt;

  let moveX = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) + joyVec.x;
  let moveZ = (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) + joyVec.y;
  const mag = Math.hypot(moveX, moveZ);
  if (mag > 1) { moveX /= mag; moveZ /= mag; }

  const sprinting = keys['ShiftLeft'] || keys['ShiftRight'] || touchSprint;
  const speed = getMoveSpeed() * (sprinting ? 1.5 : 1.0);

  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const moveDir = new THREE.Vector3().addScaledVector(right, moveX).addScaledVector(forward, -moveZ);

  player.pos.x += moveDir.x * speed * dt;
  player.pos.z += moveDir.z * speed * dt;

  // World boundary
  const distO = Math.hypot(player.pos.x, player.pos.z);
  if (distO > PLAY_RADIUS - 3) {
    const s = (PLAY_RADIUS - 3) / distO;
    player.pos.x *= s;
    player.pos.z *= s;
  }

  // Pond center boundary
  const dPond = Math.hypot(player.pos.x - POND_POS.x, player.pos.z - POND_POS.z);
  if (dPond < POND_POS.r - 2.5) {
    const s = (POND_POS.r - 2.5) / Math.max(0.01, dPond);
    player.pos.x = POND_POS.x + (player.pos.x - POND_POS.x) * s;
    player.pos.z = POND_POS.z + (player.pos.z - POND_POS.z) * s;
  }

  enforceOrchardBounds();

  // Tree & building colliders
  for (const c of world.colliders) {
    const dx = player.pos.x - c.x;
    const dz = player.pos.z - c.z;
    const dist = Math.hypot(dx, dz);
    const minD = c.r + 0.65;
    if (dist < minD && dist > 0.0001) {
      player.pos.x += (dx / dist) * (minD - dist);
      player.pos.z += (dz / dist) * (minD - dist);
    }
  }

  const groundY = Math.max(WATER_LEVEL - 0.12, getTerrainHeight(player.pos.x, player.pos.z));
  player.vel.y -= 21 * dt;
  player.pos.y += player.vel.y * dt;
  if (player.pos.y <= groundY) {
    player.pos.y = groundY;
    player.vel.y = 0;
    player.onGround = true;
  }

  // Magnet auto-collect (unlocked on El Arabası & Taşıma Arabası)
  const mRange = getMagnetRange();
  if (mRange > 0 && getLoadCount() < getLoadCapacity()) {
    for (const f of world.fruits) {
      if (f.picked || !save.unlocked[f.type]) continue;
      if (f.worldPos.distanceTo(player.pos) < mRange) {
        collectFruit(f);
        break;
      }
    }
  }

  const moving = mag > 0.12 && player.onGround;
  if (moving) {
    player.bobPhase += dt * (sprinting ? 12.2 : 8.5);
    player.wheelRot -= dt * speed * 1.6;
    sfx.playStep(sprinting);
  }
  const bobY = moving ? Math.sin(player.bobPhase) * 0.055 : 0;

  // Spin wheels on El Arabası / Taşıma Arabası!
  [fpGearObj, tpGearObj].forEach((obj) => {
    if (!obj) return;
    obj.wheels.forEach((w) => { w.rotation.z = player.wheelRot; });
  });

  // Strictly level zero-roll camera
  camera.up.set(0, 1, 0);
  if (!thirdPerson) {
    camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + bobY, player.pos.z);
    _camEuler.set(player.pitch, player.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(_camEuler);
  } else {
    charRig.avatar.position.copy(player.pos);
    charRig.avatar.rotation.y = player.yaw;
    const sw = moving ? Math.sin(player.bobPhase) * 0.58 : 0;
    charRig.legL.rotation.x = sw;
    charRig.legR.rotation.x = -sw;
    const pushingCart = save.equippedGear === 'el_arabasi';
    charRig.armL.rotation.x = pushingCart ? -0.78 : -sw * 0.65;
    charRig.armR.rotation.x = player.grabTimer > 0 ? -1.15 : pushingCart ? -0.78 : sw * 0.65;

    const camDist = 6.6;
    const tCam = new THREE.Vector3(
      player.pos.x + Math.sin(player.yaw) * camDist * Math.cos(player.pitch * 0.5),
      player.pos.y + 3.1 - Math.sin(player.pitch) * 2.5,
      player.pos.z + Math.cos(player.yaw) * camDist * Math.cos(player.pitch * 0.5)
    );
    const minY = getTerrainHeight(tCam.x, tCam.z) + 1.1;
    if (tCam.y < minY) tCam.y = minY;
    camera.position.lerp(tCam, Math.min(1, dt * 12));
    camera.lookAt(player.pos.x, player.pos.y + 1.72, player.pos.z);
  }

  world.skyDome.position.copy(camera.position);

  // Hand grab animation
  const grabAmt = player.grabTimer > 0 ? Math.sin((player.grabTimer / 0.24) * Math.PI) : 0;
  handGroup.position.set(0.5 - grabAmt * 0.14, -0.44 + grabAmt * 0.14 + bobY * 0.3, -0.72 - grabAmt * 0.34);
  handGroup.rotation.x = grabAmt * 0.28;
  fingerObjs.forEach((f) => { f.rotation.x = -grabAmt * 0.72; });
  fpGearContainer.position.y = bobY * 0.45;

  // Target fruit hint
  focusedFruit = findTargetFruit();
  if (focusedFruit) {
    crosshair.classList.add('target');
    targetHint.textContent = `${focusedFruit.def.emoji} ${focusedFruit.def.name} (+${focusedFruit.def.value} 🪙)`;
    targetHint.classList.remove('hidden');
  } else {
    crosshair.classList.remove('target');
    targetHint.classList.add('hidden');
  }

  // Market & Workshop proximity prompts
  const dMarket = Math.hypot(player.pos.x - MARKET_POS.x, player.pos.z - (MARKET_POS.z + 2.8));
  const dShop = Math.hypot(player.pos.x - WORKSHOP_POS.x, player.pos.z - (WORKSHOP_POS.z + 3.2));
  if (dMarket < 6.0) {
    nearSpot = 'market';
    interactPrompt.textContent = `🏪 Köy Pazarı — Meyve Sat${isTouchDevice ? '' : ' (E)'}`;
    interactPrompt.classList.remove('hidden', 'workshop');
  } else if (dShop < 6.4) {
    nearSpot = 'workshop';
    interactPrompt.textContent = `🔨 Geliştirme Kulübesi — Eşya Al${isTouchDevice ? '' : ' (E)'}`;
    interactPrompt.classList.remove('hidden');
    interactPrompt.classList.add('workshop');
  } else {
    nearSpot = null;
    interactPrompt.classList.add('hidden');
  }

  // Shadow frustum follows player for crisp shadows everywhere
  sunLight.position.set(player.pos.x + 62, player.pos.y + 76, player.pos.z + 46);
  sunLight.target.position.copy(player.pos);
  sunLight.target.updateMatrixWorld();

  updateHUD();
}

function updateEffects(dt) {
  for (let i = flyingFruits.length - 1; i >= 0; i--) {
    const ff = flyingFruits[i];
    ff.t += dt * 3.5;
    const endPos = camera.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.45, 0));
    ff.mesh.position.lerpVectors(ff.start, endPos, Math.min(1, ff.t));
    ff.mesh.position.y += Math.sin(Math.min(1, ff.t) * Math.PI) * 1.1;
    ff.mesh.scale.setScalar(Math.max(0.1, 1 - ff.t * 0.7));
    if (ff.t >= 1) {
      scene.remove(ff.mesh);
      flyingFruits.splice(i, 1);
    }
  }
  for (let i = burstParticles.length - 1; i >= 0; i--) {
    const p = burstParticles[i];
    p.age += dt;
    p.vel.y -= 9.5 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(Math.max(0.01, 1 - p.age / p.maxAge));
    if (p.age >= p.maxAge) {
      scene.remove(p.mesh);
      burstParticles.splice(i, 1);
    }
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  const elapsed = now * 0.001;

  updateAmbient(dt, elapsed);

  if (gameState === 'start') {
    const a = elapsed * 0.1;
    camera.up.set(0, 1, 0);
    camera.position.set(Math.cos(a) * 46, 18 + Math.sin(a * 0.5) * 2.5, Math.sin(a) * 46 + 4);
    camera.lookAt(0, 3.6, -8);
    world.skyDome.position.copy(camera.position);
  } else if (gameState === 'playing') {
    updatePlayer(dt);
    updateBees(dt, elapsed);
    updateEffects(dt);
    drawMinimap();
  } else {
    updateEffects(dt);
  }

  renderer.render(scene, camera);
}

// Initial Boot
fpGroup.visible = false;
rebuildEquippedGear();
renderHotbar();
updateHUD();
requestAnimationFrame(animate);
