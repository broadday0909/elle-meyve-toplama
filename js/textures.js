import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeTex(c, { repeatX = 1, repeatY = 1, srgb = true, clamp = false, aniso = 4 } = {}) {
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = aniso;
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

// ---------- Lush Painterly Meadow Grass ----------
export function createGrassDetailTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#dce6d2';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 460; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 12 + Math.random() * 36;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const bright = Math.random() > 0.45;
    g.addColorStop(0, bright ? 'rgba(255,252,222,0.18)' : 'rgba(28,62,20,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 6 + Math.random() * 14;
    const lean = (Math.random() - 0.5) * 9;
    const shade = Math.random();
    ctx.strokeStyle =
      shade > 0.65 ? 'rgba(252,250,200,0.24)' : shade > 0.25 ? 'rgba(58,108,36,0.17)' : 'rgba(24,52,16,0.2)';
    ctx.lineWidth = 1.2 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.45, y - h * 0.55, x + lean, y - h);
    ctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = Math.random() > 0.85 ? 'rgba(255,252,220,0.36)' : 'rgba(195,232,140,0.24)';
    ctx.beginPath(); ctx.arc(Math.random() * 512, Math.random() * 512, 1.5 + Math.random() * 1.8, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c, { repeatX: 98, repeatY: 98, aniso: 6 });
}

// ---------- Painterly Canopy Leaf Clusters ----------
export function createFoliageTexture(baseHex = '#3e8c32', lightHex = '#72bf46', darkHex = '#1f4f1c') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = darkHex;
    ctx.globalAlpha = 0.26 + Math.random() * 0.3;
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.beginPath(); ctx.ellipse(0, 0, 10 + Math.random() * 10, 6 + Math.random() * 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 440; i++) {
    ctx.fillStyle = baseHex;
    ctx.globalAlpha = 0.58;
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.beginPath(); ctx.ellipse(0, 0, 9 + Math.random() * 8, 5 + Math.random() * 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = lightHex;
    ctx.globalAlpha = 0.38 + Math.random() * 0.34;
    ctx.save();
    ctx.translate(Math.random() * 256, Math.random() * 256);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.beginPath(); ctx.ellipse(0, 0, 7 + Math.random() * 6, 4 + Math.random() * 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  return finalizeTex(c, { repeatX: 2, repeatY: 2 });
}

// ---------- Grass Blade Card ----------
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
    g.addColorStop(0, '#2a551c');
    g.addColorStop(0.55, '#5ca336');
    g.addColorStop(1, '#c7e862');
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
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(12, 20, 14, 0.58)');
  g.addColorStop(0.45, 'rgba(14, 22, 16, 0.34)');
  g.addColorStop(0.78, 'rgba(14, 22, 16, 0.10)');
  g.addColorStop(1, 'rgba(14, 22, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true });
}

// ---------- Architectural Wall-Base Ambient Occlusion Skirt ----------
export function createWallAOTexture() {
  const [c, ctx] = makeCanvas(64, 128);
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(18, 14, 12, 0.52)');
  g.addColorStop(0.35, 'rgba(18, 14, 12, 0.22)');
  g.addColorStop(1, 'rgba(18, 14, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  return finalizeTex(c, { clamp: true });
}

// ---------- Warm Lantern Halo Glow ----------
export function createLanternGlowTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 3, 64, 64, 60);
  g.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
  g.addColorStop(0.25, 'rgba(255, 200, 100, 0.58)');
  g.addColorStop(0.6, 'rgba(255, 160, 60, 0.18)');
  g.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true });
}

// ---------- Chimney Smoke Puff ----------
export function createSmokeTexture() {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(250, 240, 232, 0.65)');
  g.addColorStop(0.5, 'rgba(230, 220, 215, 0.28)');
  g.addColorStop(1, 'rgba(220, 215, 210, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTex(c, { clamp: true });
}

// ---------- Vertical Light Beam / Sunset God-Ray ----------
export function createLightBeamTexture() {
  const [c, ctx] = makeCanvas(64, 256);
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,0.60)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  return finalizeTex(c, { clamp: true });
}

// ---------- Artisanal Cobblestones ----------
export function createCobbleTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#686256';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 210; i++) {
    ctx.fillStyle = 'rgba(72,110,48,0.28)';
    ctx.beginPath(); ctx.arc(Math.random() * 512, Math.random() * 512, 5 + Math.random() * 12, 0, Math.PI * 2); ctx.fill();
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
      const base = 166 + Math.floor(Math.random() * 46);
      const warm = Math.floor(Math.random() * 22);
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, `rgb(${base + warm + 18},${base + 15},${base})`);
      g.addColorStop(0.68, `rgb(${base + warm},${base + 2},${base - 14})`);
      g.addColorStop(1, `rgb(${base - 26},${base - 26},${base - 38})`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(42,38,32,0.34)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      for (let s = 0; s < 16; s++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,235,0.18)' : 'rgba(55,48,40,0.18)';
        ctx.beginPath(); ctx.arc(x + 6 + Math.random() * (w - 12), y + 6 + Math.random() * (h - 12), 1.5 + Math.random() * 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  return finalizeTex(c, { repeatX: 7, repeatY: 7, aniso: 8 });
}

export function createCobbleBumpTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#303030';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 6;
    const cw = 256 / cols;
    const off = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off + 3;
      const y = r * rh + 3;
      const w = cw - 6;
      const h = rh - 6;
      const g = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 2, x + w * 0.5, y + h * 0.5, w * 0.7);
      g.addColorStop(0, '#f0f0f0');
      g.addColorStop(0.75, '#b0b0b0');
      g.addColorStop(1, '#505050');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
    }
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 2, srgb: false });
}

// ---------- Furrowed Bark ----------
export function createBarkTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#5a3d2d';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 340; i++) {
    const x = Math.random() * 256;
    const w = 2 + Math.random() * 6;
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(30,16,10,0.52)' : 'rgba(150,112,82,0.34)';
    ctx.fillRect(x, 0, w, 512);
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = Math.random() > 0.85 ? 'rgba(92,126,56,0.22)' : 'rgba(22,10,6,0.38)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3 + Math.random() * 7, 14 + Math.random() * 44);
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 2 });
}

// ---------- Wood, Shingles, Plaid Shirt, Burlap, Wicker, Metal ----------
export function createWoodTexture(base = '#96643a') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  const plankH = 42;
  for (let y = 0; y < 256; y += plankH) {
    const tint = (Math.random() - 0.5) * 20;
    ctx.fillStyle = tint > 0 ? `rgba(255,230,195,${tint / 200})` : `rgba(30,15,5,${-tint / 150})`;
    ctx.fillRect(0, y, 256, plankH);
    ctx.fillStyle = 'rgba(28,14,5,0.48)';
    ctx.fillRect(0, y, 256, 3);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,175,0.1)' : 'rgba(42,22,8,0.16)';
      ctx.fillRect(0, y + 3 + Math.random() * (plankH - 5), 256, 1.5);
    }
    ctx.fillStyle = '#2d2622';
    ctx.beginPath(); ctx.arc(14, y + 11, 2.3, 0, Math.PI * 2); ctx.arc(14, y + plankH - 11, 2.3, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c);
}

export function createPlaidTexture(base = '#b91c1c', stripe = '#1e3a5f') {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = stripe;
  ctx.globalAlpha = 0.45;
  for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 10, 128);
  for (let y = 0; y < 128; y += 32) ctx.fillRect(0, y, 128, 10);
  ctx.fillStyle = '#fff5e0';
  ctx.globalAlpha = 0.25;
  for (let x = 16; x < 128; x += 32) ctx.fillRect(x, 0, 2, 128);
  for (let y = 16; y < 128; y += 32) ctx.fillRect(0, y, 128, 2);
  ctx.globalAlpha = 1;
  return finalizeTex(c, { repeatX: 2, repeatY: 2 });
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
      ctx.beginPath(); ctx.roundRect(x + 2, y + 2, cw - 4, rh - 2, [0, 0, 10, 10]); ctx.fill();
      ctx.fillStyle = 'rgba(255,235,215,0.16)';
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
      g.addColorStop(0, '#e3b065');
      g.addColorStop(0.5, '#ba7c32');
      g.addColorStop(1, '#754416');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(x + off + 1.5, y + 1.5, sw - 3, sh - 3, 6); ctx.fill();
    }
  }
  return finalizeTex(c, { repeatX: 2.5, repeatY: 1.5, aniso: 8 });
}

export function createMetalBucketTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#9aa5b1');
  g.addColorStop(0.45, '#e6ecf2');
  g.addColorStop(1, '#64748b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(50,60,75,0.16)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 28, 1.5);
  }
  return finalizeTex(c);
}

// ---------- Painted Fruit Skin Textures ----------
export function createAppleSkinTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#9e1520');
  g.addColorStop(0.45, '#e63946');
  g.addColorStop(0.84, '#f26a4b');
  g.addColorStop(1, '#d29e40');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,215,120,0.16)' : 'rgba(130,15,20,0.16)';
    ctx.fillRect(Math.random() * 256, 0, 3 + Math.random() * 8, 256);
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(255,244,200,0.36)';
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c);
}

export function createPearSkinTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#9dc230');
  g.addColorStop(0.55, '#c5e14f');
  g.addColorStop(1, '#dabf50');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const rg = ctx.createRadialGradient(90, 128, 10, 90, 128, 72);
  rg.addColorStop(0, 'rgba(235,125,85,0.44)');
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
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,145,0.36)' : 'rgba(160,55,0,0.28)';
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

export function createWaterfallTexture() {
  const [c, ctx] = makeCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(130,215,245,0.72)');
  g.addColorStop(0.5, 'rgba(225,248,255,0.92)');
  g.addColorStop(1, 'rgba(130,215,245,0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 75; i++) {
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(255,255,255,0.65)' : 'rgba(56,189,248,0.45)';
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 3 + Math.random() * 7, 28 + Math.random() * 58);
  }
  return finalizeTex(c, { repeatX: 1, repeatY: 2 });
}

export function createSoftCloudTexture() {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  const puffs = [
    [62, 78, 38],
    [104, 60, 48],
    [152, 58, 52],
    [194, 78, 36],
    [128, 76, 46],
  ];
  puffs.forEach(([px, py, pr]) => {
    const g = ctx.createRadialGradient(px, py - pr * 0.25, pr * 0.1, px, py, pr);
    g.addColorStop(0, 'rgba(255, 245, 232, 0.96)');
    g.addColorStop(0.6, 'rgba(248, 224, 214, 0.72)');
    g.addColorStop(1, 'rgba(225, 198, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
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
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 364, 76);

  ctx.fillStyle = fg;
  ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 192, 49, 340);
  return finalizeTex(c, { clamp: true, aniso: 8 });
}

export function createSoftParticleTexture() {
  const [c, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 252, 224, 1)');
  grad.addColorStop(0.32, 'rgba(255, 224, 130, 0.72)');
  grad.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTex(c, { clamp: true });
}

// ---------- Fast Sunset/Atmospheric Sky Dome GLSL Shader ----------
export function createSkyDome(sunDir) {
  const geo = new THREE.SphereGeometry(760, 28, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2a3b6e) },
      midColor: { value: new THREE.Color(0xc9826d) },
      horizonColor: { value: new THREE.Color(0xffd6a0) },
      sunColor: { value: new THREE.Color(0xffcf78) },
      sunDir: { value: sunDir.clone().normalize() },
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
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.80, h));
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 4.5) * 0.28;
        col += sunColor * pow(sunAmt, 22.0) * 0.36;
        col += vec3(1.0, 0.96, 0.84) * smoothstep(0.9960, 0.9986, sunAmt) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}
