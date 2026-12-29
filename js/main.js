import * as THREE from '../vendor/three.module.min.js';
import { SoundFX } from './audio.js';
import { createBasketTexture } from './textures.js';
import {
  buildWorld,
  getTerrainHeight,
  getZoneName,
  FRUIT_DEFS,
  MARKET_POS,
  GOLD_PEAK_POS,
  PEACH_RIDGE_POS,
  PLAY_RADIUS,
  POND_POS,
  WATER_LEVEL,
} from './world.js';

// ---------- Persistence ----------
const SAVE_KEY = 'altin_bahce_3d_save_v1';

const UPGRADE_DEFS = [
  {
    id: 'basket',
    icon: '🧺',
    name: 'Sepet Kapasitesi',
    desc: 'Sepetine daha fazla meyve sığdır.',
    baseCost: 50,
    costMult: 1.75,
    maxLevel: 6,
  },
  {
    id: 'speed',
    icon: '👟',
    name: 'Hız Çizmesi',
    desc: 'Bahçede çok daha hızlı yürü ve koş.',
    baseCost: 60,
    costMult: 1.8,
    maxLevel: 5,
  },
  {
    id: 'reach',
    icon: '✋',
    name: 'Uzun Uzanma',
    desc: 'Daha uzaktaki meyveleri kolayca kopar.',
    baseCost: 55,
    costMult: 1.7,
    maxLevel: 5,
  },
  {
    id: 'magnet',
    icon: '🧲',
    name: 'Meyve Mıknatısı',
    desc: 'Yaklaştığın meyveleri otomatik sepete çeker.',
    baseCost: 110,
    costMult: 2.0,
    maxLevel: 4,
  },
];

function createDefaultSave() {
  return {
    gold: 0,
    totalEarned: 0,
    totalPicked: 0,
    goldenPicked: 0,
    questsDone: 0,
    level: 1,
    basket: {}, // { apple: 3, ... }
    upgrades: { basket: 0, speed: 0, reach: 0, magnet: 0 },
    quest: makeQuest(0),
  };
}

function makeQuest(index) {
  const list = [
    { kind: 'pickAny', target: 8, reward: 60, text: '8 Meyve Topla' },
    { kind: 'sellGold', target: 100, reward: 90, text: '100 Altın Kazan' },
    { kind: 'pickType', fruit: 'apple', target: 6, reward: 85, text: '6 Elma Topla' },
    { kind: 'pickType', fruit: 'orange', target: 6, reward: 115, text: '6 Portakal Topla' },
    { kind: 'pickType', fruit: 'peach', target: 6, reward: 145, text: '6 Şeftali Topla' },
    { kind: 'pickType', fruit: 'strawberry', target: 5, reward: 165, text: '5 Çilek Topla' },
    { kind: 'pickType', fruit: 'golden', target: 1, reward: 220, text: '1 Altın Elma Bul' },
    { kind: 'pickAny', target: 20, reward: 200, text: '20 Meyve Topla' },
    { kind: 'sellGold', target: 350, reward: 260, text: '350 Altın Kazan' },
    { kind: 'pickType', fruit: 'golden', target: 2, reward: 360, text: '2 Altın Elma Bul' },
  ];
  const base = list[index % list.length];
  const loop = Math.floor(index / list.length);
  const scale = loop > 0 ? 1 + loop * 0.5 : 1;
  return {
    ...base,
    target: Math.round(base.target * scale),
    reward: Math.round(base.reward * scale),
    progress: 0,
    text:
      loop > 0
        ? base.text.replace(/^\d+/, String(Math.round(base.target * scale)))
        : base.text,
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      basket: parsed.basket || {},
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
      quest: parsed.quest || def.quest,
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
    // ignore storage errors
  }
}

function getBasketCapacity() {
  return [15, 25, 40, 60, 85, 115, 150][save.upgrades.basket] || 15;
}
function getBasketCount() {
  return Object.values(save.basket).reduce((s, n) => s + n, 0);
}
function getBasketValue() {
  return Object.entries(save.basket).reduce((s, [k, n]) => s + (FRUIT_DEFS[k]?.value || 0) * n, 0);
}
function getMoveSpeed() {
  return 8.2 + save.upgrades.speed * 1.65;
}
function getPickRange() {
  return 5.4 + save.upgrades.reach * 1.5;
}
function getMagnetRange() {
  return save.upgrades.magnet > 0 ? 2.4 + save.upgrades.magnet * 1.9 : 0;
}
function getUpgradeCost(def) {
  const lvl = save.upgrades[def.id] || 0;
  return Math.round(def.baseCost * Math.pow(def.costMult, lvl));
}

// ---------- DOM ----------
const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap');
const mmCtx = minimapCanvas.getContext('2d');

const hud = document.getElementById('hud');
const crosshair = document.getElementById('crosshair');
const targetHint = document.getElementById('target-hint');
const interactPrompt = document.getElementById('interact-prompt');
const hurtFlash = document.getElementById('hurt-flash');
const pcHint = document.getElementById('pc-hint');
const touchControls = document.getElementById('touch-controls');

const hudGold = document.getElementById('hud-gold');
const hudBasket = document.getElementById('hud-basket');
const basketChip = hudBasket.closest('.chip');
const hudLevel = document.getElementById('hud-level');
const questText = document.getElementById('quest-text');
const questFill = document.getElementById('quest-fill');
const questProgress = document.getElementById('quest-progress');
const questReward = document.getElementById('quest-reward');
const zoneBadge = document.getElementById('zone-badge');
const toastContainer = document.getElementById('toast-container');

const startOverlay = document.getElementById('start-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const shopOverlay = document.getElementById('shop-overlay');

const btnPlay = document.getElementById('btn-play');
const btnShop = document.getElementById('btn-shop');
const btnCam = document.getElementById('btn-cam');
const btnSound = document.getElementById('btn-sound');
const btnMenu = document.getElementById('btn-menu');
const btnResume = document.getElementById('btn-resume');
const btnHome = document.getElementById('btn-home');
const btnReset = document.getElementById('btn-reset');
const btnShopClose = document.getElementById('btn-shop-close');
const btnSellAll = document.getElementById('btn-sell-all');

const isTouchDevice =
  'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;

const sfx = new SoundFX();

// ---------- Three.js Setup ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88cdf2);
scene.fog = new THREE.FogExp2(0xe2f0e8, 0.004);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.12, 460);
camera.up.set(0, 1, 0);
camera.rotation.order = 'YXZ';
const _camEuler = new THREE.Euler(0, 0, 0, 'YXZ');
scene.add(camera);

// Lighting (warm sunlight + cool sky fill + subtle back rim)
const hemiLight = new THREE.HemisphereLight(0xdff5ff, 0x56823a, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff4d0, 1.65);
sunLight.position.set(65, 78, 52);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isTouchDevice ? 1024 : 2048, isTouchDevice ? 1024 : 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 220;
const d = 78;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.32);
fillLight.position.set(-55, 35, -45);
scene.add(fillLight);

// Build World
const world = buildWorld(scene);

// ---------- First-Person Hand & Basket (attached to camera) ----------
const fpGroup = new THREE.Group();
camera.add(fpGroup);

// Right hand
const handGroup = new THREE.Group();
handGroup.position.set(0.46, -0.42, -0.68);
const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.8 });

const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.42), sleeveMat);
forearm.position.set(0, -0.04, 0.22);
handGroup.add(forearm);

const palm = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.22), skinMat);
palm.position.set(0, 0, -0.06);
handGroup.add(palm);

const fingerObjs = [];
for (let i = 0; i < 4; i++) {
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.045, 0.12), skinMat);
  f.position.set(-0.068 + i * 0.045, 0.01, -0.2);
  handGroup.add(f);
  fingerObjs.push(f);
}
const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.1), skinMat);
thumb.position.set(-0.12, 0.0, -0.08);
thumb.rotation.y = 0.6;
handGroup.add(thumb);
fpGroup.add(handGroup);

// Left basket (woven procedural texture)
const basketGroup = new THREE.Group();
basketGroup.position.set(-0.56, -0.5, -0.78);
const basketBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.24, 0.18, 0.26, 12),
  new THREE.MeshStandardMaterial({ map: createBasketTexture(), roughness: 0.88 })
);
basketGroup.add(basketBase);
const basketRim = new THREE.Mesh(
  new THREE.TorusGeometry(0.24, 0.025, 6, 14),
  new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
);
basketRim.rotation.x = Math.PI / 2;
basketRim.position.y = 0.13;
basketGroup.add(basketRim);
const basketHandle = new THREE.Mesh(
  new THREE.TorusGeometry(0.23, 0.018, 6, 14, Math.PI),
  new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
);
basketHandle.position.y = 0.12;
basketGroup.add(basketHandle);

// Recessed dark interior liner so basket reads as hollow
const basketInner = new THREE.Mesh(
  new THREE.CircleGeometry(0.225, 16),
  new THREE.MeshStandardMaterial({ color: 0x452208, roughness: 0.98 })
);
basketInner.rotation.x = -Math.PI / 2;
basketInner.position.y = 0.132;
basketGroup.add(basketInner);

const basketFruitsGroup = new THREE.Group();
basketFruitsGroup.position.y = 0.145;
basketGroup.add(basketFruitsGroup);
fpGroup.add(basketGroup);

function refreshBasketVisual() {
  while (basketFruitsGroup.children.length > 0) {
    basketFruitsGroup.remove(basketFruitsGroup.children[0]);
  }
  const items = [];
  Object.entries(save.basket).forEach(([k, count]) => {
    for (let i = 0; i < Math.min(count, 4); i++) items.push(FRUIT_DEFS[k]?.color || 0xe53935);
  });
  const shown = items.slice(0, 10);
  shown.forEach((col, i) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 8, 6),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
    );
    const a = (i / Math.max(1, shown.length)) * Math.PI * 2;
    const r = i < 6 ? 0.11 : 0.05;
    m.position.set(Math.cos(a) * r, i < 6 ? 0.02 : 0.08, Math.sin(a) * r);
    basketFruitsGroup.add(m);
  });
}

// ---------- Third-Person Farmer Avatar ----------
const avatar = new THREE.Group();
const avBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.42, 0.48, 1.05, 8),
  new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.8 })
);
avBody.position.y = 1.05;
avBody.castShadow = true;
avatar.add(avBody);

const avHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.36, 12, 10),
  skinMat
);
avHead.position.y = 1.85;
avHead.castShadow = true;
avatar.add(avHead);

const avHatBrim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12),
  new THREE.MeshStandardMaterial({ color: 0xd9a043, roughness: 0.88 })
);
avHatBrim.position.y = 2.13;
avatar.add(avHatBrim);

const avHatTop = new THREE.Mesh(
  new THREE.CylinderGeometry(0.34, 0.4, 0.28, 12),
  new THREE.MeshStandardMaterial({ color: 0xc28a30, roughness: 0.88 })
);
avHatTop.position.y = 2.28;
avatar.add(avHatTop);

const avLegL = new THREE.Mesh(
  new THREE.BoxGeometry(0.22, 0.65, 0.22),
  new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.9 })
);
avLegL.position.set(-0.18, 0.34, 0);
avatar.add(avLegL);
const avLegR = avLegL.clone();
avLegR.position.x = 0.18;
avatar.add(avLegR);

const avArmL = new THREE.Mesh(
  new THREE.BoxGeometry(0.18, 0.68, 0.18),
  sleeveMat
);
avArmL.position.set(-0.56, 1.15, 0);
avatar.add(avArmL);
const avArmR = avArmL.clone();
avArmR.position.x = 0.56;
avatar.add(avArmR);

// Avatar back basket
const avBasket = basketBase.clone();
avBasket.scale.setScalar(1.3);
avBasket.position.set(0, 1.12, 0.55);
avatar.add(avBasket);

avatar.visible = false;
scene.add(avatar);

// ---------- Flying Pick Animations & Particles ----------
const flyingFruits = [];
const burstParticles = [];
const burstGeo = new THREE.SphereGeometry(0.11, 6, 5);

function spawnBurst(pos, colorHex, count = 8) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(burstGeo, mat);
    m.position.copy(pos);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = 2.0 + Math.random() * 3.5;
    burstParticles.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(a) * sp, 2.5 + Math.random() * 3.2, Math.sin(a) * sp),
      age: 0,
      maxAge: 0.55 + Math.random() * 0.25,
    });
  }
}

function spawnFlyingFruit(fruit) {
  const copy = new THREE.Mesh(
    new THREE.SphereGeometry(fruit.def.radius * 0.85, 8, 7),
    new THREE.MeshStandardMaterial({
      color: fruit.def.color,
      emissive: fruit.def.emissive,
      roughness: 0.35,
    })
  );
  copy.position.copy(fruit.worldPos);
  scene.add(copy);
  flyingFruits.push({ mesh: copy, start: fruit.worldPos.clone(), t: 0 });
}

// ---------- Game State ----------
const player = {
  pos: new THREE.Vector3(0, getTerrainHeight(0, 6), 6),
  vel: new THREE.Vector3(),
  yaw: 0,
  pitch: -0.04,
  onGround: true,
  eyeHeight: 1.75,
  bobPhase: 0,
  grabTimer: 0,
  invulnTimer: 0,
};

let gameState = 'start'; // 'start' | 'playing' | 'paused' | 'shop'
let thirdPerson = false;
let focusedFruit = null;
let nearMarket = false;
let birdTimer = 4 + Math.random() * 5;
let dayTime = 0.22; // starts in bright warm morning
let lastZone = '';

// Inputs
const keys = {};
let pointerLocked = false;
let draggingLook = false;
let lastMouseX = 0;
let lastMouseY = 0;
let mouseDownTime = 0;
let mouseMovedDist = 0;

// Touch joystick & look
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
  setTimeout(() => el.remove(), 2300);
}

function updateHUD() {
  const cap = getBasketCapacity();
  const cnt = getBasketCount();
  hudGold.textContent = save.gold;
  hudBasket.textContent = `${cnt}/${cap}`;
  basketChip.classList.toggle('full', cnt >= cap);
  hudLevel.textContent = save.level;

  const q = save.quest;
  questText.textContent = q.text;
  questProgress.textContent = `${Math.min(q.progress, q.target)} / ${q.target}`;
  questReward.textContent = `+${q.reward} 🪙`;
  questFill.style.width = `${Math.min(100, (q.progress / q.target) * 100)}%`;

  const z = getZoneName(player.pos.x, player.pos.z);
  if (z !== lastZone) {
    lastZone = z;
    zoneBadge.textContent = z;
  }
}

function checkQuest(kind, amount, fruitType = null) {
  const q = save.quest;
  let match = false;
  if (q.kind === 'pickAny' && kind === 'pick') match = true;
  if (q.kind === 'pickType' && kind === 'pick' && fruitType === q.fruit) match = true;
  if (q.kind === 'sellGold' && kind === 'sell') match = true;

  if (!match) return;
  q.progress += amount;
  if (q.progress >= q.target) {
    save.gold += q.reward;
    save.totalEarned += q.reward;
    save.questsDone += 1;
    save.level = 1 + Math.floor(save.questsDone / 2);
    sfx.playQuest();
    showToast(`🎉 Görev Tamam! +${q.reward} 🪙`, 'gold');
    save.quest = makeQuest(save.questsDone);
    persistSave();
  }
}

function renderShop() {
  document.getElementById('shop-gold').textContent = save.gold;
  const cnt = getBasketCount();
  const val = getBasketValue();
  document.getElementById('sell-count').textContent = cnt;

  const breakdown = document.getElementById('sell-breakdown');
  if (cnt === 0) {
    breakdown.textContent = 'Sepetin boş. Ağaçlardan meyve topla!';
  } else {
    breakdown.textContent = Object.entries(save.basket)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${FRUIT_DEFS[k].emoji} ${n}`)
      .join('  •  ');
  }

  btnSellAll.textContent = `Sat (+${val} 🪙)`;
  btnSellAll.disabled = cnt === 0;

  const grid = document.getElementById('upgrades-list');
  grid.innerHTML = '';
  UPGRADE_DEFS.forEach((def) => {
    const lvl = save.upgrades[def.id] || 0;
    const isMax = lvl >= def.maxLevel;
    const cost = getUpgradeCost(def);
    const card = document.createElement('div');
    card.className = 'upg-card';
    card.innerHTML = `
      <div>
        <div class="upg-top">
          <span class="upg-ico">${def.icon}</span>
          <div>
            <div class="upg-name">${def.name}</div>
            <div class="upg-lvl">Sv. ${lvl} / ${def.maxLevel}</div>
          </div>
        </div>
        <div class="upg-desc">${def.desc}</div>
      </div>
      <button class="upg-buy" ${isMax || save.gold < cost ? 'disabled' : ''}>
        ${isMax ? 'MAKSİMUM' : `Geliştir (${cost} 🪙)`}
      </button>
    `;
    const buyBtn = card.querySelector('button');
    buyBtn.addEventListener('click', () => {
      if (isMax || save.gold < cost) return;
      save.gold -= cost;
      save.upgrades[def.id] = lvl + 1;
      sfx.playUpgrade();
      showToast(`${def.icon} ${def.name} yükseldi!`, 'good');
      persistSave();
      updateHUD();
      renderShop();
    });
    grid.appendChild(card);
  });
}

function sellAllFruits() {
  const val = getBasketValue();
  const cnt = getBasketCount();
  if (cnt === 0) return;
  save.gold += val;
  save.totalEarned += val;
  save.basket = {};
  refreshBasketVisual();
  sfx.playSell();
  showToast(`🪙 ${cnt} meyve satıldı: +${val} Altın!`, 'gold');
  checkQuest('sell', val);
  persistSave();
  updateHUD();
  renderShop();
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
    if (camDist > range + (thirdPerson ? 5.5 : 0.8)) continue;
    toF.normalize();
    const dot = dir.dot(toF);
    if (dot < 0.86) continue;
    const score = (1 - dot) * 14 + camDist * 0.25;
    if (score < bestScore) {
      bestScore = score;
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
  const range = getPickRange() + (thirdPerson ? 6 : 1.5);

  let closest = null;
  let bestDist = Infinity;
  for (const f of world.fruits) {
    if (f.picked) continue;
    const dPlayer = f.worldPos.distanceTo(player.pos);
    if (dPlayer > getPickRange() + 2.2) continue;
    const dRay = raycaster.ray.distanceToPoint(f.worldPos);
    if (dRay < Math.max(0.95, f.def.radius * 2.5) && dPlayer < bestDist && dPlayer <= range + 2) {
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

  if (getBasketCount() >= getBasketCapacity()) {
    sfx.playFull();
    showToast('🧺 Sepetin doldu! Pazar standında sat.', 'bad');
    return false;
  }

  fruit.picked = true;
  fruit.respawnTimer = fruit.def.respawn;
  fruit.mesh.visible = false;
  player.grabTimer = 0.24;

  save.basket[fruit.type] = (save.basket[fruit.type] || 0) + 1;
  save.totalPicked += 1;
  if (fruit.type === 'golden') save.goldenPicked += 1;

  sfx.playPick(fruit.type === 'golden');
  spawnBurst(fruit.worldPos, fruit.def.color, fruit.type === 'golden' ? 16 : 8);
  spawnFlyingFruit(fruit);
  refreshBasketVisual();

  showToast(
    `${fruit.def.emoji} ${fruit.def.name} (+${fruit.def.value} 🪙)`,
    fruit.type === 'golden' ? 'gold' : 'good'
  );

  checkQuest('pick', 1, fruit.type);
  persistSave();
  updateHUD();
  return true;
}

function tryInteractOrPick() {
  if (gameState !== 'playing') return;
  if (nearMarket) {
    openShop();
    return;
  }
  player.grabTimer = 0.22;
  const target = focusedFruit || findNearestFruit(getPickRange() * 0.85);
  if (target) {
    collectFruit(target);
  }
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

// ---------- State Transitions ----------
function setModeUI(mode) {
  gameState = mode;
  startOverlay.classList.toggle('hidden', mode !== 'start');
  pauseOverlay.classList.toggle('hidden', mode !== 'paused');
  shopOverlay.classList.toggle('hidden', mode !== 'shop');

  const active = mode === 'playing';
  hud.classList.toggle('hidden', mode === 'start');
  crosshair.classList.toggle('hidden', !active || isTouchDevice);
  pcHint.classList.toggle('hidden', !active || isTouchDevice);
  touchControls.classList.toggle('hidden', !active || !isTouchDevice);

  if (!active) {
    targetHint.classList.add('hidden');
    interactPrompt.classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
  }
  fpGroup.visible = active && !thirdPerson;
  avatar.visible = active && thirdPerson;
}

function startGame() {
  sfx.unlock();
  setModeUI('playing');
  refreshBasketVisual();
  updateHUD();
  showToast('🌳 Altın Bahçe\'ye hoş geldin!', 'good');
  if (!isTouchDevice) {
    canvas.requestPointerLock?.();
  }
}

function openShop() {
  renderShop();
  setModeUI('shop');
}

function openPause() {
  document.getElementById('stat-total-picked').textContent = save.totalPicked;
  document.getElementById('stat-total-earned').textContent = save.totalEarned;
  document.getElementById('stat-golden-picked').textContent = save.goldenPicked;
  document.getElementById('stat-quests-done').textContent = save.questsDone;
  setModeUI('paused');
}

function toggleCamera() {
  thirdPerson = !thirdPerson;
  fpGroup.visible = !thirdPerson;
  avatar.visible = thirdPerson;
  showToast(thirdPerson ? '📷 3. Şahıs Kamera' : '✋ 1. Şahıs Kamera');
}

// ---------- Event Wiring ----------
btnPlay.addEventListener('click', startGame);
btnResume.addEventListener('click', () => {
  setModeUI('playing');
  if (!isTouchDevice) canvas.requestPointerLock?.();
});
btnMenu.addEventListener('click', () => {
  if (gameState === 'playing') openPause();
  else if (gameState === 'paused') setModeUI('playing');
});
btnShop.addEventListener('click', () => {
  if (gameState === 'playing' || gameState === 'paused') openShop();
  else if (gameState === 'shop') setModeUI('playing');
});
btnShopClose.addEventListener('click', () => setModeUI('playing'));
btnSellAll.addEventListener('click', sellAllFruits);
btnCam.addEventListener('click', toggleCamera);
btnSound.addEventListener('click', () => {
  sfx.enabled = !sfx.enabled;
  btnSound.textContent = sfx.enabled ? '🔊' : '🔇';
});
btnHome.addEventListener('click', () => {
  player.pos.set(0, getTerrainHeight(0, 6), 6);
  player.yaw = 0;
  player.pitch = 0;
  setModeUI('playing');
  showToast('🏡 Köy Meydanı\'na ışınlandın!');
});
btnReset.addEventListener('click', () => {
  save = createDefaultSave();
  persistSave();
  refreshBasketVisual();
  updateHUD();
  setModeUI('playing');
  showToast('Kayıt sıfırlandı.');
});
interactPrompt.addEventListener('click', openShop);

// Keyboard
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Escape') {
    if (gameState === 'shop') setModeUI('playing');
    else if (gameState === 'paused') setModeUI('playing');
    else if (gameState === 'playing') openPause();
  }
  if (gameState !== 'playing') return;
  if (e.code === 'KeyE') tryInteractOrPick();
  if (e.code === 'KeyV') toggleCamera();
  if (e.code === 'KeyM') openShop();
  if (e.code === 'Space' && player.onGround) {
    player.vel.y = 8.4;
    player.onGround = false;
    sfx.playJump();
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Pointer Lock & Mouse Look (Desktop)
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
    player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - e.movementY * 0.0024));
  } else if (draggingLook) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    mouseMovedDist += Math.hypot(dx, dy);
    player.yaw -= dx * 0.004;
    player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - dy * 0.004));
  }
});

window.addEventListener('mouseup', (e) => {
  if (draggingLook) {
    draggingLook = false;
    if (gameState === 'playing' && mouseMovedDist < 10 && performance.now() - mouseDownTime < 280) {
      if (!pickFruitAtScreenPoint(e.clientX, e.clientY)) {
        tryInteractOrPick();
      }
      if (!isTouchDevice && !pointerLocked) canvas.requestPointerLock?.();
    }
  }
});

// Touch Controls (Mobile)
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
  const maxR = 44;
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
      player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - dy * 0.0046));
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
    player.vel.y = 8.4;
    player.onGround = false;
    sfx.playJump();
  }
}, { passive: false });

tSprint.addEventListener('touchstart', (e) => {
  e.preventDefault();
  touchSprint = !touchSprint;
  tSprint.classList.toggle('active', touchSprint);
}, { passive: false });

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Minimap Renderer ----------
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

  // Base meadow
  mmCtx.fillStyle = '#4e8a3c';
  mmCtx.fillRect(0, 0, s, s);

  // Peach ridge tint (north)
  mmCtx.fillStyle = 'rgba(244, 143, 177, 0.36)';
  mmCtx.beginPath();
  mmCtx.arc(cx + PEACH_RIDGE_POS.x * scale, cy + PEACH_RIDGE_POS.z * scale, 48 * scale, 0, Math.PI * 2);
  mmCtx.fill();

  // Golden peak tint (east)
  mmCtx.fillStyle = 'rgba(250, 204, 21, 0.44)';
  mmCtx.beginPath();
  mmCtx.arc(cx + GOLD_PEAK_POS.x * scale, cy + GOLD_PEAK_POS.z * scale, 38 * scale, 0, Math.PI * 2);
  mmCtx.fill();

  // Cross dirt paths
  mmCtx.strokeStyle = 'rgba(217, 185, 130, 0.72)';
  mmCtx.lineWidth = 3;
  mmCtx.beginPath();
  mmCtx.moveTo(cx, cy - 115 * scale);
  mmCtx.lineTo(cx, cy + 110 * scale);
  mmCtx.moveTo(cx - 112 * scale, cy - 2 * scale);
  mmCtx.lineTo(cx + 112 * scale, cy - 2 * scale);
  mmCtx.stroke();

  // Pond
  mmCtx.fillStyle = '#38bdf8';
  mmCtx.beginPath();
  mmCtx.arc(cx + POND_POS.x * scale, cy + POND_POS.z * scale, POND_POS.r * scale, 0, Math.PI * 2);
  mmCtx.fill();

  // Trees
  mmCtx.fillStyle = 'rgba(22, 66, 22, 0.7)';
  for (const t of world.treeDots) {
    mmCtx.fillRect(cx + t.x * scale - 1.5, cy + t.z * scale - 1.5, 3, 3);
  }

  // Available Golden Apples glow
  mmCtx.fillStyle = '#fde047';
  for (const f of world.fruits) {
    if (f.type === 'golden' && !f.picked) {
      mmCtx.beginPath();
      mmCtx.arc(cx + f.worldPos.x * scale, cy + f.worldPos.z * scale, 2.8, 0, Math.PI * 2);
      mmCtx.fill();
    }
  }

  // Bees
  mmCtx.fillStyle = '#ef4444';
  for (const b of world.bees) {
    mmCtx.beginPath();
    mmCtx.arc(cx + b.mesh.position.x * scale, cy + b.mesh.position.z * scale, 2, 0, Math.PI * 2);
    mmCtx.fill();
  }

  // Market stand star
  const mx = cx + MARKET_POS.x * scale;
  const my = cy + MARKET_POS.z * scale;
  mmCtx.fillStyle = '#facc15';
  mmCtx.strokeStyle = '#78350f';
  mmCtx.lineWidth = 1.5;
  mmCtx.beginPath();
  mmCtx.arc(mx, my, 4.5, 0, Math.PI * 2);
  mmCtx.fill();
  mmCtx.stroke();

  // Player directional arrow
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

// ---------- Main Update Loop ----------
let lastTime = performance.now();

function updateWorldAmbient(dt, elapsed) {
  // Subtle windmill rotation
  world.windmillBlades.rotation.z -= dt * 0.55;

  // Market beacon shimmer
  world.market.beacon.rotation.y += dt * 0.7;
  world.market.ring.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.04);

  // Clouds drift across the huge valley
  for (const c of world.clouds) {
    c.mesh.position.x += c.speed * dt;
    if (c.mesh.position.x > 210) c.mesh.position.x = -210;
  }

  // Pond water shimmer + gentle scrolling ripples
  world.water.position.y = WATER_LEVEL + Math.sin(elapsed * 1.4) * 0.035;
  if (world.waterTex) {
    world.waterTex.offset.x = (elapsed * 0.025) % 1;
    world.waterTex.offset.y = (elapsed * 0.015) % 1;
  }

  // Soaring birds
  if (world.birds) {
    for (const bird of world.birds) {
      const a = elapsed * bird.speed + bird.phase;
      const nx = Math.cos(a) * bird.radius;
      const nz = Math.sin(a) * bird.radius;
      bird.mesh.position.set(nx, bird.height + Math.sin(a * 3) * 1.5, nz);
      bird.mesh.rotation.y = -a;
      const flap = Math.sin(elapsed * 6.5 + bird.phase) * 0.45;
      bird.wl.rotation.z = flap;
      bird.wr.rotation.z = -flap;
    }
  }

  // Floating sunlit pollen motes
  if (world.motes) {
    world.motes.rotation.y = elapsed * 0.012;
    world.motes.position.y = Math.sin(elapsed * 0.45) * 0.6;
  }

  // Butterflies flutter
  for (const b of world.butterflies) {
    const t = elapsed * 1.6 + b.phase;
    b.mesh.position.set(
      b.cx + Math.cos(t * 0.7) * 2.2,
      b.cy + Math.sin(t * 2.1) * 0.5,
      b.cz + Math.sin(t * 0.7) * 2.2
    );
    const flap = Math.sin(t * 14) * 0.8;
    b.w1.rotation.y = flap;
    b.w2.rotation.y = -flap;
  }

  // Gentle fruit sway & respawn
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
    f.mesh.rotation.z = sway * 2;
    const targetScale = focusedFruit === f ? 1.24 : 1.0;
    const cur = f.mesh.scale.x;
    f.mesh.scale.setScalar(cur + (targetScale - cur) * Math.min(1, dt * 10));
    if (f.type === 'golden') {
      f.mesh.rotation.y += dt * 1.4;
    }
  }

  // Soft golden daylight cycle
  dayTime = (dayTime + dt * 0.0022) % 1;
  const sunAngle = dayTime * Math.PI * 2;
  const elev = 0.55 + Math.sin(sunAngle) * 0.3;
  sunLight.intensity = 1.25 + elev * 0.45;

  // Bird ambience
  if (gameState === 'playing') {
    birdTimer -= dt;
    if (birdTimer <= 0) {
      sfx.playBirdChirp();
      birdTimer = 6 + Math.random() * 7;
    }
  }
}

function updateBees(dt, elapsed) {
  for (const b of world.bees) {
    if (b.stingCooldown > 0) b.stingCooldown -= dt;
    const distToPlayer = b.mesh.position.distanceTo(player.pos);

    if (gameState === 'playing' && distToPlayer < 7.2 && b.center.distanceTo(player.pos) < 11) {
      // Gently chase nearby player
      const target = player.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
      const dir = target.sub(b.mesh.position).normalize();
      b.mesh.position.addScaledVector(dir, dt * 3.1);
      b.mesh.lookAt(player.pos.x, b.mesh.position.y, player.pos.z);
    } else {
      const ang = elapsed * b.speed + b.phase;
      const tx = b.center.x + Math.cos(ang) * b.radius;
      const tz = b.center.z + Math.sin(ang) * b.radius;
      const ty = b.center.y + Math.sin(ang * 2.5) * 0.45;
      b.mesh.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 4));
      b.mesh.lookAt(tx, ty, tz);
    }

    const wingFlap = Math.sin(elapsed * 42 + b.phase) * 0.9;
    b.wingL.rotation.z = wingFlap;
    b.wingR.rotation.z = -wingFlap;

    // Sting check
    if (gameState === 'playing' && player.invulnTimer <= 0 && b.stingCooldown <= 0) {
      const hitDist = Math.hypot(
        b.mesh.position.x - player.pos.x,
        b.mesh.position.z - player.pos.z
      );
      if (hitDist < 1.05 && Math.abs(b.mesh.position.y - (player.pos.y + 1.3)) < 1.4) {
        b.stingCooldown = 3.5;
        player.invulnTimer = 2.0;
        sfx.playSting();
        hurtFlash.classList.add('active');
        setTimeout(() => hurtFlash.classList.remove('active'), 320);

        // Push back lightly
        const push = new THREE.Vector3(player.pos.x - b.mesh.position.x, 0, player.pos.z - b.mesh.position.z).normalize();
        player.pos.addScaledVector(push, 2.2);

        // Drop 1 random fruit if basket has any
        const nonEmpty = Object.keys(save.basket).filter((k) => save.basket[k] > 0);
        if (nonEmpty.length > 0) {
          const dropKey = nonEmpty[Math.floor(Math.random() * nonEmpty.length)];
          save.basket[dropKey] -= 1;
          if (save.basket[dropKey] <= 0) delete save.basket[dropKey];
          refreshBasketVisual();
          persistSave();
          updateHUD();
          showToast(`🐝 Arı soktu! 1 ${FRUIT_DEFS[dropKey].name} düştü.`, 'bad');
        } else {
          showToast('🐝 Dikkat! Arı soktu!', 'bad');
        }
      }
    }
  }
}

function updatePlayer(dt, elapsed) {
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (player.grabTimer > 0) player.grabTimer -= dt;

  let moveX = 0;
  let moveZ = 0;
  if (keys['KeyW'] || keys['ArrowUp']) moveZ -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) moveZ += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

  // Touch joystick contribution
  moveX += joyVec.x;
  moveZ += joyVec.y;

  const mag = Math.hypot(moveX, moveZ);
  if (mag > 1) {
    moveX /= mag;
    moveZ /= mag;
  }

  const sprinting = keys['ShiftLeft'] || keys['ShiftRight'] || touchSprint;
  const speed = getMoveSpeed() * (sprinting ? 1.52 : 1.0);

  const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));

  const moveDir = new THREE.Vector3()
    .addScaledVector(right, moveX)
    .addScaledVector(forward, -moveZ);

  player.pos.x += moveDir.x * speed * dt;
  player.pos.z += moveDir.z * speed * dt;

  // Keep inside play boundary
  const distOrigin = Math.hypot(player.pos.x, player.pos.z);
  if (distOrigin > PLAY_RADIUS - 2) {
    const s = (PLAY_RADIUS - 2) / distOrigin;
    player.pos.x *= s;
    player.pos.z *= s;
  }

  // Keep out of deep pond center
  const dPond = Math.hypot(player.pos.x - POND_POS.x, player.pos.z - POND_POS.z);
  if (dPond < POND_POS.r - 2.5) {
    const s = (POND_POS.r - 2.5) / Math.max(0.01, dPond);
    player.pos.x = POND_POS.x + (player.pos.x - POND_POS.x) * s;
    player.pos.z = POND_POS.z + (player.pos.z - POND_POS.z) * s;
  }

  // Tree/building colliders
  const pRad = 0.65;
  for (const c of world.colliders) {
    const dx = player.pos.x - c.x;
    const dz = player.pos.z - c.z;
    const dist = Math.hypot(dx, dz);
    const minDist = c.r + pRad;
    if (dist < minDist && dist > 0.0001) {
      const push = minDist - dist;
      player.pos.x += (dx / dist) * push;
      player.pos.z += (dz / dist) * push;
    }
  }

  // Gravity & terrain follow
  const groundY = Math.max(WATER_LEVEL - 0.15, getTerrainHeight(player.pos.x, player.pos.z));
  player.vel.y -= 21 * dt;
  player.pos.y += player.vel.y * dt;
  if (player.pos.y <= groundY) {
    player.pos.y = groundY;
    player.vel.y = 0;
    player.onGround = true;
  }

  // Magnet auto-collect
  const magRange = getMagnetRange();
  if (magRange > 0 && getBasketCount() < getBasketCapacity()) {
    for (const f of world.fruits) {
      if (f.picked) continue;
      if (f.worldPos.distanceTo(player.pos) < magRange) {
        collectFruit(f);
        break;
      }
    }
  }

  // Head bob & footsteps
  const moving = mag > 0.12 && player.onGround;
  if (moving) {
    player.bobPhase += dt * (sprinting ? 12 : 8.5);
    sfx.playStep(sprinting);
  }
  const bobY = moving ? Math.sin(player.bobPhase) * 0.065 : 0;

  // Camera placement (1st or 3rd person) — ALWAYS strictly zero roll so horizon is perfectly level!
  camera.up.set(0, 1, 0);
  if (!thirdPerson) {
    camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + bobY, player.pos.z);
    _camEuler.set(player.pitch, player.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(_camEuler);
  } else {
    avatar.position.copy(player.pos);
    avatar.rotation.y = player.yaw;
    // Animate limbs
    const swing = moving ? Math.sin(player.bobPhase) * 0.55 : 0;
    avLegL.rotation.x = swing;
    avLegR.rotation.x = -swing;
    avArmL.rotation.x = -swing * 0.7;
    avArmR.rotation.x = player.grabTimer > 0 ? -1.1 : swing * 0.7;

    const camDist = 6.2;
    const targetCam = new THREE.Vector3(
      player.pos.x + Math.sin(player.yaw) * camDist * Math.cos(player.pitch * 0.5),
      player.pos.y + 3.0 - Math.sin(player.pitch) * 2.6,
      player.pos.z + Math.cos(player.yaw) * camDist * Math.cos(player.pitch * 0.5)
    );
    const minY = getTerrainHeight(targetCam.x, targetCam.z) + 1.0;
    if (targetCam.y < minY) targetCam.y = minY;
    camera.position.lerp(targetCam, Math.min(1, dt * 12));
    camera.lookAt(player.pos.x, player.pos.y + 1.65, player.pos.z);
  }

  // Keep sky dome centered on camera so horizon never tilts or clips
  if (world.skyDome) {
    world.skyDome.position.copy(camera.position);
  }

  // First-person hand grab animation
  const grabAmt = player.grabTimer > 0 ? Math.sin((player.grabTimer / 0.24) * Math.PI) : 0;
  handGroup.position.set(
    0.46 - grabAmt * 0.14,
    -0.42 + grabAmt * 0.14 + bobY * 0.3,
    -0.68 - grabAmt * 0.34
  );
  handGroup.rotation.x = grabAmt * 0.28;
  fingerObjs.forEach((f) => {
    f.rotation.x = -grabAmt * 0.65;
  });
  basketGroup.position.y = -0.5 + bobY * 0.45;

  // Target fruit check
  focusedFruit = findTargetFruit();
  if (focusedFruit) {
    crosshair.classList.add('target');
    targetHint.textContent = `${focusedFruit.def.emoji} ${focusedFruit.def.name} (+${focusedFruit.def.value} 🪙)`;
    targetHint.classList.remove('hidden');
  } else {
    crosshair.classList.remove('target');
    targetHint.classList.add('hidden');
  }

  // Market proximity check
  const dMarket = Math.hypot(player.pos.x - MARKET_POS.x, player.pos.z - (MARKET_POS.z + 2.4));
  nearMarket = dMarket < 5.6;
  if (nearMarket) {
    interactPrompt.textContent = `🏪 Pazar Standı — Sat & Geliştir${isTouchDevice ? '' : ' (E)'}`;
    interactPrompt.classList.remove('hidden');
  } else {
    interactPrompt.classList.add('hidden');
  }

  // Keep shadow camera centered around player for crisp shadows everywhere
  sunLight.position.set(player.pos.x + 50, player.pos.y + 68, player.pos.z + 36);
  sunLight.target.position.copy(player.pos);
  sunLight.target.updateMatrixWorld();

  updateHUD();
}

function updateEffects(dt) {
  for (let i = flyingFruits.length - 1; i >= 0; i--) {
    const ff = flyingFruits[i];
    ff.t += dt * 3.4;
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

  updateWorldAmbient(dt, elapsed);

  if (gameState === 'start') {
    // Cinematic slow orbit around the sunlit orchard & village!
    const a = elapsed * 0.12;
    camera.up.set(0, 1, 0);
    camera.position.set(Math.cos(a) * 44, 17 + Math.sin(a * 0.6) * 2.5, Math.sin(a) * 44 - 4);
    camera.lookAt(0, 3.8, -8);
    if (world.skyDome) world.skyDome.position.copy(camera.position);
  } else if (gameState === 'playing') {
    updatePlayer(dt, elapsed);
    updateBees(dt, elapsed);
    updateEffects(dt);
    drawMinimap();
  } else {
    updateEffects(dt);
  }

  renderer.render(scene, camera);
}

// Initial boot
fpGroup.visible = false;
refreshBasketVisual();
updateHUD();
requestAnimationFrame(animate);
