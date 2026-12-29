import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeTex(c, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  if (clamp) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- Lush Painterly Meadow Grass (512px Albedo + Bump) ----------
export function createGrassDetailTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#dce6d4';
  ctx.fillRect(0, 0, 512, 512);

  // Soft watercolor soil/clover mottling
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 12 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const bright = Math.random() > 0.45;
    g.addColorStop(0, bright ? 'rgba(255,255,232,0.16)' : 'rgba(32,68,22,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense layered curved blade brushstrokes
  for (let i = 0; i < 3800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 6 + Math.random() * 14;
    const lean = (Math.random() - 0.5) * 9;
    const shade = Math.random();
    ctx.strokeStyle =
      shade > 0.65
        ? 'rgba(248,255,205,0.22)'
        : shade > 0.25
          ? 'rgba(65,112,42,0.16)'
          : 'rgba(28,58,18,0.18)';
    ctx.lineWidth = 1.2 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.45, y - h * 0.55, x + lean, y - h);
    ctx.stroke();
  }

  // Tiny clover specks
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = Math.random() > 0.85 ? 'rgba(255,252,225,0.34)' : 'rgba(195,230,145,0.22)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, 1.5 + Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTex(c, { repeatX: 68, repeatY: 68 });
}

export function createTerrainBumpTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const v = 90 + Math.floor(Math.random() * 82);
    ctx.strokeStyle = `rgb(${v},${v},${v})`;
    ctx.lineWidth = 1.5;
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 6, y - 5 - Math.random() * 9);
    ctx.stroke();
  }
  return finalizeTex(c, { repeatX: 72, repeatY: 72, srgb: false });
}

// ---------- Painterly Canopy Leaf-Cluster Texture (kills ugly low-poly look!) ----------
export function createFoliageTexture(baseHex = '#3e8c32', lightHex = '#72bf46', darkHex = '#1f4f1c') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Deep shadow leaf clusters
  for (let i = 0; i < 380; i++) {
    ctx.fillStyle = darkHex;
    ctx.globalAlpha = 0.25 + Math.random() * 0.28;
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, 10 + Math.random() * 9, 6 + Math.random() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Midtone leaf clusters
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = baseHex;
    ctx.globalAlpha = 0.55;
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9 + Math.random() * 8, 5 + Math.random() * 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Sunlit top-tip leaf highlights
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = lightHex;
    ctx.globalAlpha = 0.35 + Math.random() * 0.32;
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7 + Math.random() * 6, 4 + Math.random() * 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  return finalizeTex(c, { repeatX: 2, repeatY: 2 });
}

export function createFoliageBumpTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 90 + Math.floor(Math.random() * 140);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 8, 4 + Math.random() * 5, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return finalizeTex(c, { repeatX: 2, repeatY: 2, srgb: false });
}

// ---------- Alpha-Cutout Painterly Grass Blade Card (replaces ugly cones!) ----------
export function createGrassCardTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const blades = [
    { x: 18, h: 74, lean: -14, w: 12 },
    { x: 36, h: 98, lean: -6, w: 13 },
    { x: 56, h: 112, lean: 4, w: 14 },
    { x: 76, h: 102, lean: 12, w: 13 },
    { x: 96, h: 80, lean: 18, w: 12 },
    { x: 64, h: 88, lean: -18, w: 11 },
  ];
  blades.forEach((b) => {
    const g = ctx.createLinearGradient(b.x, 128, b.x + b.lean, 128 - b.h);
    g.addColorStop(0, '#2d5c1e');
    g.addColorStop(0.55, '#5ca336');
    g.addColorStop(1, '#b6e65c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(b.x - b.w * 0.5, 128);
    ctx.quadraticCurveTo(b.x + b.lean * 0.35 - b.w * 0.25, 128 - b.h * 0.55, b.x + b.lean, 128 - b.h);
    ctx.quadraticCurveTo(b.x + b.lean * 0.35 + b.w * 0.35, 128 - b.h * 0.55, b.x + b.w * 0.5, 128);
    ctx.closePath();
    ctx.fill();
  });
  return finalizeTex(c, { clamp: true });
}

// ---------- Soft Contact AO Shadow Disc ----------
export function createContactShadowTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(12, 24, 10, 0.52)');
  g.addColorStop(0.55, 'rgba(14, 28, 12, 0.26)');
  g.addColorStop(1, 'rgba(14, 28, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true });
}

// ---------- Soft Vertical Gradient Light Beam (replaces solid tubes!) ----------
export function createLightBeamTexture() {
  const [c, ctx] = makeCanvas(64, 256);
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  return finalizeTex(c, { clamp: true });
}

// ---------- High-Detail Artisanal Cobblestones (512px Albedo + Bump) ----------
export function createCobbleTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#6f6b5d'; // earthy mossy mortar
  ctx.fillRect(0, 0, 512, 512);

  // Moss patches inside mortar joints
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = 'rgba(72,110,48,0.26)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, 5 + Math.random() * 12, 0, Math.PI * 2);
    ctx.fill();
  }

  const rows = 9;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 7;
    const cw = 512 / cols;
    const off = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off + 4;
      const y = r * rh + 4;
      const w = cw - 8;
      const h = rh - 8;
      const base = 166 + Math.floor(Math.random() * 44);
      const warm = Math.floor(Math.random() * 20);
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, `rgb(${base + warm + 16},${base + 14},${base - 2})`);
      g.addColorStop(0.7, `rgb(${base + warm},${base + 2},${base - 14})`);
      g.addColorStop(1, `rgb(${base - 22},${base - 22},${base - 34})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(50,46,38,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Subtle mineral speckles
      for (let s = 0; s < 14; s++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,235,0.16)' : 'rgba(60,54,44,0.15)';
        ctx.beginPath();
        ctx.arc(x + 6 + Math.random() * (w - 12), y + 6 + Math.random() * (h - 12), 1.5 + Math.random() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeTex(c, { repeatX: 7, repeatY: 7 });
}

export function createCobbleBumpTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#303030';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 9;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 7;
    const cw = 512 / cols;
    const off = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off + 5;
      const y = r * rh + 5;
      const w = cw - 10;
      const h = rh - 10;
      const g = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 4, x + w * 0.5, y + h * 0.5, w * 0.7);
      g.addColorStop(0, '#f2f2f2');
      g.addColorStop(0.75, '#b8b8b8');
      g.addColorStop(1, '#585858');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fill();
    }
  }
  return finalizeTex(c, { repeatX: 7, repeatY: 7, srgb: false });
}

// ---------- Furrowed Bark (256x512 Albedo + Bump) ----------
export function createBarkTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#5c3f2e';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 256;
    const w = 2 + Math.random() * 6;
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(34,20,12,0.5)' : 'rgba(148,110,80,0.34)';
    ctx.fillRect(x, 0, w, 512);
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = Math.random() > 0.85 ? 'rgba(92,126,56,0.22)' : 'rgba(24,12,6,0.35)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3 + Math.random() * 7, 14 + Math.random() * 44);
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 2 });
}

// ---------- Wood Planks & Terracotta Shingles ----------
export function createWoodTexture(base = '#94633a') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  const plankH = 42;
  for (let y = 0; y < 256; y += plankH) {
    const tint = (Math.random() - 0.5) * 20;
    ctx.fillStyle = tint > 0 ? `rgba(255,230,195,${tint / 200})` : `rgba(30,15,5,${-tint / 150})`;
    ctx.fillRect(0, y, 256, plankH);
    ctx.fillStyle = 'rgba(32,16,6,0.45)';
    ctx.fillRect(0, y, 256, 3);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,175,0.1)' : 'rgba(42,22,8,0.15)';
      ctx.fillRect(0, y + 3 + Math.random() * (plankH - 5), 256, 1.5);
    }
    // Wood knots & nail heads
    const nx = 14;
    ctx.fillStyle = '#2d2622';
    ctx.beginPath(); ctx.arc(nx, y + 11, 2.3, 0, Math.PI * 2); ctx.arc(nx, y + plankH - 11, 2.3, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c);
}

export function createShingleTexture(baseHex = '#a83226', darkHex = '#6e1e15') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 6;
    const cw = 256 / cols;
    const off = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off;
      const y = r * rh;
      const g = ctx.createLinearGradient(x, y, x, y + rh);
      g.addColorStop(0, baseHex);
      g.addColorStop(1, darkHex);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, cw - 4, rh - 2, [0, 0, 10, 10]);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,235,215,0.14)';
      ctx.fillRect(x + 4, y + 3, cw - 8, 4);
    }
  }
  return finalizeTex(c, { repeatX: 3, repeatY: 2 });
}

export function createBurlapTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c4a26e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(84,58,28,0.28)' : 'rgba(255,240,210,0.2)';
    ctx.fillRect(0, y, 256, 2.5);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(84,58,28,0.24)' : 'rgba(255,240,210,0.18)';
    ctx.fillRect(x, 0, 2.5, 256);
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 2 });
}

export function createWickerTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#6d441b';
  ctx.fillRect(0, 0, 256, 256);
  const sw = 32;
  const sh = 18;
  for (let y = 0; y < 256; y += sh) {
    const off = (Math.floor(y / sh) % 2) * (sw * 0.5);
    for (let x = -sw; x < 256 + sw; x += sw) {
      const g = ctx.createLinearGradient(x + off, y, x + off, y + sh);
      g.addColorStop(0, '#e0ac62');
      g.addColorStop(0.5, '#ba7c32');
      g.addColorStop(1, '#784718');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + off + 1.5, y + 1.5, sw - 3, sh - 3, 6);
      ctx.fill();
    }
  }
  return finalizeTex(c, { repeatX: 2.5, repeatY: 1.5 });
}

export function createMetalBucketTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#9aa5b1');
  g.addColorStop(0.45, '#e2e8f0');
  g.addColorStop(1, '#64748b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(50,60,75,0.16)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 28, 1.5);
  }
  return finalizeTex(c);
}

// ---------- Glossy Painted Fruit Skin Textures ----------
export function createAppleSkinTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#a31621');
  g.addColorStop(0.45, '#e63946');
  g.addColorStop(0.85, '#f26a4b');
  g.addColorStop(1, '#c9933b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Natural vertical blush stripes
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,215,120,0.14)' : 'rgba(130,15,20,0.16)';
    ctx.fillRect(Math.random() * 256, 0, 3 + Math.random() * 8, 256);
  }
  // Tiny skin speckles
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = 'rgba(255,244,200,0.34)';
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c);
}

export function createPearSkinTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#a4c639');
  g.addColorStop(0.55, '#c5e14f');
  g.addColorStop(1, '#d8c352');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Warm rosy sun patch
  const rg = ctx.createRadialGradient(90, 128, 10, 90, 128, 70);
  rg.addColorStop(0, 'rgba(235,125,85,0.42)');
  rg.addColorStop(1, 'rgba(235,125,85,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 280; i++) {
    ctx.fillStyle = 'rgba(120,90,40,0.22)';
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c);
}

export function createOrangePeelTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#f97316');
  g.addColorStop(0.5, '#fb923c');
  g.addColorStop(1, '#ea580c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,145,0.34)' : 'rgba(160,55,0,0.28)';
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c);
}

export function createWaterTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#25a8dc';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 18 + Math.random() * 44;
    ctx.strokeStyle = Math.random() > 0.35 ? 'rgba(228,250,255,0.35)' : 'rgba(8,72,115,0.24)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y + (Math.random() - 0.5) * 10, x + w, y);
    ctx.stroke();
  }
  return finalizeTex(c, { repeatX: 4, repeatY: 4 });
}

export function createSoftCloudTexture() {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  const puffs = [
    [64, 78, 38],
    [104, 62, 48],
    [152, 60, 50],
    [194, 78, 36],
    [128, 76, 46],
  ];
  puffs.forEach(([px, py, pr]) => {
    const g = ctx.createRadialGradient(px, py - pr * 0.25, pr * 0.12, px, py, pr);
    g.addColorStop(0, 'rgba(255, 253, 246, 0.96)');
    g.addColorStop(0.65, 'rgba(235, 244, 252, 0.72)');
    g.addColorStop(1, 'rgba(210, 228, 245, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  });
  return finalizeTex(c, { clamp: true });
}

export function createSignTexture(text, bg = '#5c3c22', border = '#36210f', fg = '#fff7e4') {
  const [c, ctx] = makeCanvas(384, 96);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 96);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,200,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, i * 6, 384, 3);
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 376, 88);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 364, 76);

  ctx.fillStyle = fg;
  ctx.font = 'bold 29px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 192, 49, 340);
  return finalizeTex(c, { clamp: true });
}

export function createSoftParticleTexture() {
  const [c, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 252, 224, 1)');
  grad.addColorStop(0.32, 'rgba(255, 238, 155, 0.72)');
  grad.addColorStop(1, 'rgba(255, 238, 155, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTex(c, { clamp: true });
}

// ---------- Painterly Sky Dome Shader with Mie Sun Corona & Wispy Cirrus ----------
export function createSkyDome(sunDir) {
  const geo = new THREE.SphereGeometry(520, 28, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1f64b5) },
      midColor: { value: new THREE.Color(0x7ac3ed) },
      horizonColor: { value: new THREE.Color(0xf7ead6) },
      sunColor: { value: new THREE.Color(0xffeaa0) },
      sunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vWorldDir;

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.22, 0.82, h));
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 5.0) * 0.22;
        col += sunColor * pow(sunAmt, 28.0) * 0.34;
        col += vec3(1.0, 0.98, 0.9) * smoothstep(0.9962, 0.9988, sunAmt) * 1.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}
