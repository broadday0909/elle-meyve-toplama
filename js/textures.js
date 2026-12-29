import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeTex(c, { repeatX = 1, repeatY = 1, srgb = true, clamp = false, aniso = 16 } = {}) {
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

// ---------- Photorealistic Loamy Meadow & Grass Detail ----------
export function createGrassDetailTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#c8ceb8';
  ctx.fillRect(0, 0, 512, 512);

  // Earthy soil & moss variation patches
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 10 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const pick = Math.random();
    if (pick > 0.65) g.addColorStop(0, 'rgba(218,210,175,0.22)');
    else if (pick > 0.3) g.addColorStop(0, 'rgba(72,88,52,0.18)');
    else g.addColorStop(0, 'rgba(92,74,52,0.2)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Fine natural grass blades (olive, sage, dry straw, dark shadow blades)
  for (let i = 0; i < 6200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 4 + Math.random() * 11;
    const lean = (Math.random() - 0.5) * 7;
    const t = Math.random();
    ctx.strokeStyle =
      t > 0.78 ? 'rgba(210,196,144,0.26)' :
      t > 0.42 ? 'rgba(96,118,64,0.24)' :
      t > 0.16 ? 'rgba(54,72,38,0.24)' :
      'rgba(34,46,24,0.28)';
    ctx.lineWidth = 0.8 + Math.random() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lean * 0.4, y - h * 0.5, x + lean, y - h);
    ctx.stroke();
  }

  // Subtle pebbles & soil grit
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(130,118,98,0.24)' : 'rgba(65,55,44,0.22)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, 0.8 + Math.random() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(c, { repeatX: 72, repeatY: 72, aniso: 8 });
}

// ---------- Realistic Botanical Leaf Canopy Texture ----------
export function createFoliageTexture(baseHex = '#3c572b', lightHex = '#6c8743', darkHex = '#1d2d15') {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle twig network underneath leaves
  ctx.strokeStyle = 'rgba(42,30,18,0.55)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const ang = Math.random() * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * 44, y + Math.sin(ang) * 44);
    ctx.stroke();
  }

  const drawLeaf = (x, y, rx, ry, rot, fill, alpha, vein) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry, rx, 0);
    ctx.quadraticCurveTo(0, ry, -rx, 0);
    ctx.fill();
    if (vein) {
      ctx.strokeStyle = 'rgba(220,232,180,0.22)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.85, 0);
      ctx.lineTo(rx * 0.82, 0);
      ctx.stroke();
    }
    ctx.restore();
  };

  for (let i = 0; i < 620; i++) {
    drawLeaf(Math.random() * 512, Math.random() * 512, 11 + Math.random() * 9, 5 + Math.random() * 4, Math.random() * Math.PI * 2, darkHex, 0.72, false);
  }
  for (let i = 0; i < 760; i++) {
    drawLeaf(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 8, 4.6 + Math.random() * 3.6, Math.random() * Math.PI * 2, baseHex, 0.86, true);
  }
  for (let i = 0; i < 420; i++) {
    drawLeaf(Math.random() * 512, Math.random() * 512, 8 + Math.random() * 6, 3.8 + Math.random() * 3, Math.random() * Math.PI * 2, lightHex, 0.68, true);
  }
  ctx.globalAlpha = 1;
  return finalizeTex(c, { repeatX: 2, repeatY: 2, aniso: 8 });
}

// ---------- Realistic Cutout Leaf-Spray Card for Organic Tree Silhouette ----------
export function createLeafSprayTexture(baseHex = '#466432', lightHex = '#7c964c', darkHex = '#223319') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Dark inner branch twigs
  ctx.strokeStyle = '#3b2b1c';
  ctx.lineWidth = 3;
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2 + 0.25;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.quadraticCurveTo(128 + Math.cos(a + 0.2) * 44, 128 + Math.sin(a + 0.2) * 44, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
    ctx.stroke();
  }

  for (let i = 0; i < 92; i++) {
    const r = Math.sqrt(Math.random()) * 98;
    const a = Math.random() * Math.PI * 2;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    const rx = 14 + Math.random() * 11;
    const ry = 6.5 + Math.random() * 4.5;
    const rot = a + (Math.random() - 0.5) * 1.1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const shade = Math.random();
    ctx.fillStyle = shade > 0.65 ? lightHex : shade > 0.25 ? baseHex : darkHex;
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry, rx, 0);
    ctx.quadraticCurveTo(0, ry, -rx, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(22,32,14,0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-rx * 0.8, 0); ctx.lineTo(rx * 0.75, 0); ctx.stroke();
    ctx.restore();
  }
  return finalizeTex(c, { clamp: true, aniso: 4 });
}

// ---------- Realistic Wild Grass Tuft Card ----------
export function createGrassCardTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  const blades = [
    { x: 16, h: 72, lean: -16, w: 8 },
    { x: 30, h: 94, lean: -9, w: 9 },
    { x: 46, h: 112, lean: -2, w: 9 },
    { x: 64, h: 116, lean: 5, w: 10 },
    { x: 82, h: 98, lean: 12, w: 9 },
    { x: 98, h: 78, lean: 18, w: 8 },
    { x: 54, h: 86, lean: -18, w: 8 },
    { x: 74, h: 84, lean: 16, w: 7 },
  ];
  blades.forEach((b, idx) => {
    const g = ctx.createLinearGradient(b.x, 128, b.x + b.lean, 128 - b.h);
    g.addColorStop(0, '#273519');
    g.addColorStop(0.55, idx % 3 === 0 ? '#6e7b3f' : '#4d652d');
    g.addColorStop(1, idx % 3 === 0 ? '#b7a96a' : '#8b9952');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(b.x - b.w * 0.45, 128);
    ctx.quadraticCurveTo(b.x + b.lean * 0.35 - b.w * 0.2, 128 - b.h * 0.55, b.x + b.lean, 128 - b.h);
    ctx.quadraticCurveTo(b.x + b.lean * 0.4 + b.w * 0.2, 128 - b.h * 0.55, b.x + b.w * 0.45, 128);
    ctx.closePath();
    ctx.fill();
  });
  return finalizeTex(c, { clamp: true, aniso: 4 });
}

// ---------- Ground Contact Ambient Occlusion Disc ----------
export function createContactShadowTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(10, 14, 8, 0.72)');
  g.addColorStop(0.45, 'rgba(12, 16, 10, 0.42)');
  g.addColorStop(0.78, 'rgba(14, 18, 12, 0.14)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true, srgb: false, aniso: 2 });
}

// ---------- Wall-Base Ambient Occlusion Strip ----------
export function createWallAOTexture() {
  const [c, ctx] = makeCanvas(32, 128);
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(12, 10, 8, 0.65)');
  g.addColorStop(0.4, 'rgba(14, 12, 10, 0.25)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 128);
  return finalizeTex(c, { clamp: true, srgb: false, aniso: 2 });
}

// ---------- Warm Lantern Halo Glow ----------
export function createLanternGlowTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 240, 200, 0.92)');
  g.addColorStop(0.22, 'rgba(255, 195, 105, 0.48)');
  g.addColorStop(0.55, 'rgba(235, 130, 52, 0.14)');
  g.addColorStop(1, 'rgba(235, 130, 52, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true, aniso: 2 });
}

// ---------- Chimney Smoke Puff ----------
export function createSmokeTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(232, 224, 214, 0.48)');
  g.addColorStop(0.5, 'rgba(216, 206, 196, 0.2)');
  g.addColorStop(1, 'rgba(205, 196, 188, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true, aniso: 2 });
}

// ---------- Natural Limestone Cobblestone Courtyard ----------
export function createCobbleTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#5c5548';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 10;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    let x = -offset;
    while (x < 512) {
      const w = 44 + ((r * 37 + Math.floor(x) * 17) % 34);
      const v = 132 + ((r * 41 + Math.floor(x) * 19) % 44);
      const warm = ((r * 13 + Math.floor(x)) % 18) - 6;
      const g = ctx.createLinearGradient(x, r * rowH, x, (r + 1) * rowH);
      g.addColorStop(0, `rgb(${v + warm + 10},${v + 5},${v - 6})`);
      g.addColorStop(1, `rgb(${v + warm - 14},${v - 16},${v - 24})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + 3, r * rowH + 3, w - 6, rowH - 6, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(32,28,22,0.52)';
      ctx.lineWidth = 2;
      ctx.stroke();
      x += w;
    }
  }
  // Subtle crevice moss & grit
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = Math.random() > 0.72 ? 'rgba(66,82,42,0.18)' : 'rgba(38,34,28,0.12)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(c, { repeatX: 7, repeatY: 7, aniso: 8 });
}

// ---------- Stacked Estate Stone Wall Texture ----------
export function createStoneWallTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#4c463d';
  ctx.fillRect(0, 0, 512, 256);
  const rows = 7;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(r % 2) * 30;
    while (x < 512) {
      const w = 52 + ((r * 53 + Math.floor(x) * 11) % 48);
      const l = 118 + ((r * 29 + Math.floor(x) * 17) % 48);
      ctx.fillStyle = `rgb(${l + 8},${l + 2},${l - 8})`;
      ctx.beginPath();
      ctx.roundRect(x + 2, r * rh + 2, w - 4, rh - 4, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(26,22,18,0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      x += w;
    }
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = Math.random() > 0.65 ? 'rgba(58,72,36,0.2)' : 'rgba(28,24,20,0.16)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 3 + Math.random() * 6, 2 + Math.random() * 4);
  }
  return finalizeTex(c, { repeatX: 3, repeatY: 1, aniso: 8 });
}

// ---------- Deep Furrowed Photorealistic Tree Bark + Bump ----------
export function createBarkTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#3f3023';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 360; i++) {
    const x = Math.random() * 256;
    const w = 1.5 + Math.random() * 6.5;
    const dark = Math.random() > 0.42;
    ctx.fillStyle = dark ? 'rgba(24,16,11,0.56)' : 'rgba(104,88,68,0.34)';
    ctx.fillRect(x, Math.random() * 512, w, 34 + Math.random() * 140);
  }
  // Fine horizontal bark cracks & mossy lichen flecks
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = 'rgba(84,96,62,0.18)';
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 512, 4 + Math.random() * 8, 2 + Math.random() * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 3, aniso: 8 });
}

export function createBarkBumpTexture() {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 240; i++) {
    const v = Math.random() > 0.45 ? 36 : 196;
    ctx.fillStyle = `rgba(${v},${v},${v},0.48)`;
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 5, 22 + Math.random() * 85);
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 3, srgb: false, aniso: 4 });
}

// ---------- Weathered Cedar Wood Planks ----------
export function createWoodTexture(base = '#6f4e32') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) {
    const y = i * (256 / 6);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,205,0.06)' : 'rgba(22,12,6,0.09)';
    ctx.fillRect(0, y, 256, 256 / 6);
    ctx.fillStyle = 'rgba(22,12,6,0.52)';
    ctx.fillRect(0, y, 256, 2.2);
  }
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(24,14,6,0.16)' : 'rgba(220,185,140,0.1)';
    ctx.fillRect(0, Math.random() * 256, 256, 1 + Math.random() * 2);
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 2, aniso: 6 });
}

// ---------- Weathered Terracotta Clay Roof Shingles ----------
export function createShingleTexture(baseHex = '#6e3422', darkHex = '#421d12', lightHex = '#8c4b34') {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 7;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + ox;
      const y = r * rh;
      const g = ctx.createLinearGradient(x, y, x, y + rh);
      g.addColorStop(0, ((r + col) % 3 === 0) ? lightHex : baseHex);
      g.addColorStop(1, darkHex);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, y + 1, cw - 3, rh - 1.5, [2, 2, 7, 7]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18,8,4,0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  return finalizeTex(c, { repeatX: 3, repeatY: 2, aniso: 6 });
}

// ---------- Realistic Textiles (Linen, Denim, Leather, Burlap, Wicker, Metal, Tire) ----------
export function createFabricTexture(baseHex = '#4a5543', weaveHex = '#384233') {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = weaveHex;
  for (let y = 0; y < 128; y += 3) {
    ctx.globalAlpha = 0.24;
    ctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 3) {
    ctx.globalAlpha = 0.18;
    ctx.fillRect(x, 0, 1, 128);
  }
  ctx.globalAlpha = 1;
  return finalizeTex(c, { repeatX: 3, repeatY: 3, aniso: 4 });
}

export function createDenimTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#2d3d52';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(195,212,235,0.16)';
  ctx.lineWidth = 1;
  for (let i = -128; i < 256; i += 3) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
  }
  return finalizeTex(c, { repeatX: 3, repeatY: 3, aniso: 4 });
}

export function createBurlapTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#a48358';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    ctx.fillStyle = y % 10 === 0 ? 'rgba(62,42,20,0.22)' : 'rgba(230,205,165,0.14)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 5) {
    ctx.fillStyle = x % 10 === 0 ? 'rgba(62,42,20,0.2)' : 'rgba(230,205,165,0.12)';
    ctx.fillRect(x, 0, 2, 256);
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 2, aniso: 4 });
}

export function createWickerTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#7c562c';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 14) {
    for (let x = 0; x < 256; x += 28) {
      const off = (Math.floor(y / 14) % 2) * 14;
      const g = ctx.createLinearGradient(x + off, y, x + off, y + 12);
      g.addColorStop(0, '#b5844a');
      g.addColorStop(0.5, '#8c6030');
      g.addColorStop(1, '#583716');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + off + 1, y + 1, 26, 11, 4);
      ctx.fill();
    }
  }
  return finalizeTex(c, { repeatX: 2, repeatY: 2, aniso: 4 });
}

export function createMetalBucketTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#788492');
  g.addColorStop(0.35, '#a8b4c0');
  g.addColorStop(0.65, '#6d7885');
  g.addColorStop(1, '#8c98a5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(20,28,36,0.12)';
    ctx.fillRect(0, Math.random() * 256, 256, 1);
  }
  return finalizeTex(c, { repeatX: 1, repeatY: 1, aniso: 4 });
}

export function createTireTreadTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#1c1d20';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#2d3035';
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(8, y + 2, 48, 9);
    ctx.fillRect(72, y + 8, 48, 9);
  }
  return finalizeTex(c, { repeatX: 4, repeatY: 1, aniso: 4 });
}

// ---------- Photorealistic Fruit Skins ----------
export function createAppleSkinTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#6e1111');
  g.addColorStop(0.28, '#a61c1c');
  g.addColorStop(0.72, '#8b1616');
  g.addColorStop(1, '#58120c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Natural Gala vertical golden-crimson blush streaks
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(218,162,72,0.16)' : 'rgba(54,8,8,0.18)';
    ctx.fillRect(Math.random() * 256, 0, 2 + Math.random() * 7, 256);
  }
  // Fine lenticel pores
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(244,218,158,0.28)';
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 0.7 + Math.random() * 0.9, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c, { clamp: true, aniso: 4 });
}

export function createPearSkinTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#6f7c2e');
  g.addColorStop(0.5, '#96a13a');
  g.addColorStop(1, '#5d6822');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Natural russeting blush & speckles
  for (let i = 0; i < 14; i++) {
    const rx = Math.random() * 256, ry = Math.random() * 256;
    const rg = ctx.createRadialGradient(rx, ry, 2, rx, ry, 34);
    rg.addColorStop(0, 'rgba(148,96,42,0.24)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(rx, ry, 34, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 280; i++) {
    ctx.fillStyle = 'rgba(72,56,22,0.34)';
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 0.7 + Math.random() * 1.1, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c, { clamp: true, aniso: 4 });
}

export function createOrangePeelTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#b94e0c');
  g.addColorStop(0.5, '#d96614');
  g.addColorStop(1, '#9e3f08');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = 'rgba(110,40,4,0.28)';
    ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,198,118,0.18)';
    ctx.beginPath(); ctx.arc(x - 0.7, y - 0.7, 0.7, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c, { clamp: true, aniso: 4 });
}

// ---------- Realistic Reflective Water with Multi-Octave Ripples & Shoreline Foam ----------
export function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.78, 0.24, -0.58).normalize() },
      uSunColor: { value: new THREE.Color(0xffb468) },
      uDeepColor: { value: new THREE.Color(0x132c38) },
      uShallowColor: { value: new THREE.Color(0x31626c) },
      uSkyTint: { value: new THREE.Color(0x6d7d96) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w =
          sin(p.x * 0.28 + uTime * 1.45) * 0.045 +
          cos(p.y * 0.34 - uTime * 1.15) * 0.04 +
          sin((p.x + p.y) * 0.55 + uTime * 1.9) * 0.022;
        p.z += w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyTint;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vec2 p = vWorldPos.xz;
        // Multi-octave rotated wave normals for crisp sunset specular shimmer
        float nx =
          cos(p.x * 0.85 + uTime * 1.8) * 0.075 +
          sin(p.y * 1.45 - uTime * 1.35) * 0.055 +
          cos((p.x * 0.7 - p.y * 0.7) * 2.8 + uTime * 2.3) * 0.032;
        float nz =
          sin(p.y * 0.92 + uTime * 1.55) * 0.075 +
          cos(p.x * 1.25 + uTime * 1.15) * 0.055 +
          sin((p.x * 0.7 + p.y * 0.7) * 2.6 - uTime * 2.1) * 0.032;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 H = normalize(uSunDir + V);
        float specSharp = pow(max(dot(N, H), 0.0), 160.0) * 1.85;
        float specSoft = pow(max(dot(N, H), 0.0), 28.0) * 0.35;

        float distEdge = length(vUv - 0.5) * 2.0;
        vec3 base = mix(uDeepColor, uShallowColor, smoothstep(0.3, 0.94, distEdge));
        vec3 skyRefl = mix(uSkyTint, uSunColor * 1.05, 0.52);
        vec3 col = mix(base, skyRefl, clamp(fresnel * 0.84 + 0.1, 0.0, 0.9)) + uSunColor * (specSharp + specSoft);

        // Animated shoreline foam ring & gentle lap
        float waveLap = sin(distEdge * 22.0 - uTime * 2.6 + p.x * 0.4) * 0.5 + 0.5;
        float shoreBand = smoothstep(0.84, 0.985, distEdge) * (0.45 + 0.55 * waveLap);
        // Extra foam where waterfall hits the far south edge (+Z)
        float wfFoam = smoothstep(0.45, 0.95, vUv.y * 0.5 + 0.5) * smoothstep(0.26, 0.0, abs(vUv.x - 0.5)) * smoothstep(0.75, 0.96, distEdge);
        float foam = clamp(shoreBand * 0.62 + wfFoam * 0.85, 0.0, 0.9);
        col = mix(col, vec3(0.92, 0.93, 0.9) * mix(vec3(0.75), uSunColor * 1.05, 0.35), foam);

        float alpha = mix(0.88, 0.72, smoothstep(0.82, 1.0, distEdge));
        gl_FragColor = vec4(col, clamp(alpha + foam * 0.14, 0.0, 0.96));
      }
    `,
  });
}

export function createWaterfallTexture() {
  const [c, ctx] = makeCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(195,220,235,0.18)');
  g.addColorStop(0.5, 'rgba(240,248,255,0.88)');
  g.addColorStop(1, 'rgba(195,220,235,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.56)';
    ctx.fillRect(10 + Math.random() * 108, Math.random() * 256, 2 + Math.random() * 4, 28 + Math.random() * 78);
  }
  return finalizeTex(c, { repeatX: 1, repeatY: 2, aniso: 8 });
}

// ---------- Realistic Wispy Sunset Cloud Sprite ----------
export function createSoftCloudTexture() {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  const puffs = [
    [52, 74, 42, 0.58], [94, 62, 50, 0.74], [142, 58, 52, 0.76],
    [186, 68, 44, 0.62], [216, 78, 30, 0.42], [116, 78, 46, 0.55],
  ];
  for (const [x, y, r, a] of puffs) {
    const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.08, x, y, r);
    g.addColorStop(0, `rgba(255,232,208,${a})`);
    g.addColorStop(0.55, `rgba(218,162,138,${a * 0.52})`);
    g.addColorStop(1, 'rgba(165,115,108,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.68, 0, 0, Math.PI * 2); ctx.fill();
  }
  return finalizeTex(c, { clamp: true, aniso: 2 });
}

// ---------- Dust Mote / Firefly Particle ----------
export function createSoftParticleTexture() {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,244,210,1)');
  g.addColorStop(0.35, 'rgba(255,205,120,0.48)');
  g.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTex(c, { clamp: true, aniso: 2 });
}

// ---------- PBR Normal & Roughness Map Generators (Sobel from Procedural Canvas) ----------
export function createNormalFromTexture(srcTex, strength = 2.2) {
  const srcCanvas = srcTex?.image;
  if (!srcCanvas || !srcCanvas.width) return null;
  const w = Math.min(256, srcCanvas.width);
  const h = Math.min(256, srcCanvas.height);
  const [tmp, tCtx] = makeCanvas(w, h);
  tCtx.drawImage(srcCanvas, 0, 0, w, h);
  const data = tCtx.getImageData(0, 0, w, h).data;

  const [out, oCtx] = makeCanvas(w, h);
  const img = oCtx.createImageData(w, h);
  const dst = img.data;

  const lum = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    const i = (wy * w + wx) * 4;
    return (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
      const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * w + x) * 4;
      dst[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  oCtx.putImageData(img, 0, 0);
  return finalizeTex(out, {
    repeatX: srcTex.repeat?.x || 1,
    repeatY: srcTex.repeat?.y || 1,
    srgb: false,
    clamp: srcTex.wrapS === THREE.ClampToEdgeWrapping,
    aniso: 8,
  });
}

export function createRoughnessFromTexture(srcTex, minR = 0.45, maxR = 0.96, invert = false) {
  const srcCanvas = srcTex?.image;
  if (!srcCanvas || !srcCanvas.width) return null;
  const w = Math.min(256, srcCanvas.width);
  const h = Math.min(256, srcCanvas.height);
  const [tmp, tCtx] = makeCanvas(w, h);
  tCtx.drawImage(srcCanvas, 0, 0, w, h);
  const src = tCtx.getImageData(0, 0, w, h).data;
  const [out, oCtx] = makeCanvas(w, h);
  const img = oCtx.createImageData(w, h);
  const dst = img.data;
  for (let i = 0; i < src.length; i += 4) {
    let l = (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114) / 255;
    if (invert) l = 1 - l;
    const v = Math.round((minR + (maxR - minR) * l) * 255);
    dst[i] = v; dst[i + 1] = v; dst[i + 2] = v; dst[i + 3] = 255;
  }
  oCtx.putImageData(img, 0, 0);
  return finalizeTex(out, {
    repeatX: srcTex.repeat?.x || 1,
    repeatY: srcTex.repeat?.y || 1,
    srgb: false,
    clamp: srcTex.wrapS === THREE.ClampToEdgeWrapping,
    aniso: 4,
  });
}

// ---------- Soft Mist / Dirt Dust / Tire Track / Detail Textures ----------
export function createMistTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(225, 238, 248, 0.55)');
  g.addColorStop(0.5, 'rgba(205, 224, 238, 0.24)');
  g.addColorStop(1, 'rgba(195, 218, 232, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true, aniso: 2 });
}

export function createDustTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(196, 166, 124, 0.52)');
  g.addColorStop(0.55, 'rgba(162, 134, 96, 0.22)');
  g.addColorStop(1, 'rgba(145, 118, 84, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTex(c, { clamp: true, aniso: 2 });
}

export function createTireTrackTexture() {
  const [c, ctx] = makeCanvas(64, 128);
  ctx.clearRect(0, 0, 64, 128);
  ctx.fillStyle = 'rgba(42, 30, 18, 0.55)';
  for (let y = 6; y < 122; y += 16) {
    ctx.fillRect(6, y, 22, 8);
    ctx.fillRect(36, y + 5, 22, 8);
  }
  return finalizeTex(c, { clamp: true, srgb: false, aniso: 4 });
}

export function createLilyPadTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#36582a';
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.arc(64, 64, 56, 0.24, Math.PI * 2 - 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(116, 152, 84, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = 0.5 + (i / 8) * (Math.PI * 2 - 1.0);
    ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); ctx.stroke();
  }
  return finalizeTex(c, { clamp: true, aniso: 4 });
}

export function createWindowGlassTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createLinearGradient(0, 0, 128, 128);
  g.addColorStop(0, '#ffdfa0');
  g.addColorStop(0.45, '#e89d4e');
  g.addColorStop(1, '#583824');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  // Subtle diagonal sky specular reflection streak
  ctx.fillStyle = 'rgba(255, 248, 232, 0.28)';
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(44, 0); ctx.lineTo(0, 68); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
  // Dark wooden cross mullions + outer frame
  ctx.strokeStyle = '#2d1e13';
  ctx.lineWidth = 10;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 128); ctx.moveTo(0, 64); ctx.lineTo(128, 64); ctx.stroke();
  return finalizeTex(c, { clamp: true, aniso: 8 });
}

export function createIvyTexture() {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.clearRect(0, 0, 128, 256);
  ctx.strokeStyle = '#2a3d1c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.bezierCurveTo(38, 70, 92, 160, 56, 250); ctx.stroke();
  for (let i = 0; i < 42; i++) {
    const t = i / 42;
    const x = 64 + Math.sin(t * 7.5) * 26 + (Math.random() - 0.5) * 18;
    const y = t * 246;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((Math.random() - 0.5) * 1.4);
    ctx.fillStyle = Math.random() > 0.45 ? '#3e622a' : '#29441b';
    ctx.beginPath(); ctx.ellipse(0, 0, 11 + Math.random() * 6, 7 + Math.random() * 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return finalizeTex(c, { clamp: true, aniso: 4 });
}

// Inject subtle exponential height-based aerial perspective haze into a material
export function applyHeightFog(mat, fogHex = 0xd99e74, strength = 0.0028) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHFogColor = { value: new THREE.Color(fogHex) };
    shader.uniforms.uHFogStrength = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vHFogWorld;`)
      .replace(
        '#include <project_vertex>',
        `vec4 hfMvPos = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n  hfMvPos = instanceMatrix * hfMvPos;\n#endif\nvHFogWorld = (modelMatrix * hfMvPos).xyz;\n#include <project_vertex>`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uHFogColor;\nuniform float uHFogStrength;\nvarying vec3 vHFogWorld;`)
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>\nfloat hfDist = length(cameraPosition - vHFogWorld);\nfloat hfHeight = exp(-max(vHFogWorld.y + 1.5, 0.0) * 0.055);\nfloat hfAmt = clamp((1.0 - exp(-hfDist * uHFogStrength)) * hfHeight * 0.52, 0.0, 0.5);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uHFogColor, hfAmt);`
      );
  };
  return mat;
}

// ---------- Sharp Photorealistic Atmospheric Sunset Sky Dome ----------
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(1850, 36, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x14203b) },
      midColor: { value: new THREE.Color(0x8a5146) },
      horizonColor: { value: new THREE.Color(0xf2aa68) },
      sunColor: { value: new THREE.Color(0xffe4b5) },
      sunDir: { value: new THREE.Vector3(-0.78, 0.21, -0.58).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.1, 1.0);
        // Sharp atmospheric Rayleigh band near horizon
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.18, 0.72, h));
        // Subtle high-altitude sunset cirrus streaks (cheap analytic sin bands, zero loop!)
        float band = sin(d.x * 11.0 + d.z * 7.0) * cos(d.z * 14.0 - d.x * 5.0);
        float cirrus = smoothstep(0.06, 0.34, h) * (1.0 - smoothstep(0.36, 0.68, h)) * smoothstep(0.35, 0.92, band);
        col = mix(col, mix(midColor * 1.15, sunColor * 0.92, 0.55), cirrus * 0.24);
        // Mie scattering solar glow + crisp solar disc
        float s = max(dot(d, normalize(sunDir)), 0.0);
        float mieWide = pow(s, 6.0) * 0.34;
        float mieTight = pow(s, 48.0) * 0.55;
        float disc = smoothstep(0.9982, 0.9994, s) * 1.8;
        col += sunColor * (mieWide + mieTight + disc);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

