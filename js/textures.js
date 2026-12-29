import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createGrassDetailTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e5eae1';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 3.8;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,235,0.16)' : 'rgba(24,52,16,0.13)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle = Math.random() > 0.45 ? 'rgba(28,58,18,0.15)' : 'rgba(255,255,215,0.13)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(48, 48);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTerrainBumpTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = 95 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(52, 52);
  return tex;
}

export function createCobbleTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#8c8376';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 6;
    const cw = 256 / cols;
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset;
      const y = r * rh;
      const shade = 165 + Math.floor(Math.random() * 38);
      const warm = Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${shade + warm},${shade + 4},${shade - 10})`;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, cw - 6, rh - 6, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,250,235,0.22)';
      ctx.fillRect(x + 7, y + 5, cw - 16, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBarkTexture() {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#644434';
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 128;
    const w = 1 + Math.random() * 4;
    ctx.fillStyle = Math.random() > 0.38 ? 'rgba(42,24,14,0.44)' : 'rgba(155,116,88,0.3)';
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(30,16,10,0.3)';
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 4, 8 + Math.random() * 28);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodTexture(base = '#8f623c') {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 22) {
    ctx.fillStyle = 'rgba(38,20,8,0.38)';
    ctx.fillRect(0, y, 128, 2);
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,175,0.1)' : 'rgba(50,28,12,0.16)';
      ctx.fillRect(0, y + 2 + Math.random() * 18, 128, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBurlapTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#c4a472';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(92,68,36,0.28)' : 'rgba(255,240,210,0.18)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(92,68,36,0.24)' : 'rgba(255,240,210,0.16)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMetalBucketTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createLinearGradient(0, 0, 128, 128);
  g.addColorStop(0, '#9aa5b1');
  g.addColorStop(0.5, '#cbd2d9');
  g.addColorStop(1, '#7b8794');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.15)' : 'rgba(50,60,70,0.14)';
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 12, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOrangePeelTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,205,120,0.3)' : 'rgba(180,68,0,0.28)';
    ctx.beginPath();
    ctx.arc(Math.random() * 128, Math.random() * 128, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#259fd6';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 110; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 18 + Math.random() * 38;
    ctx.strokeStyle = Math.random() > 0.35 ? 'rgba(220,248,255,0.3)' : 'rgba(8,70,110,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y + (Math.random() - 0.5) * 9, x + w, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(text, bg = '#664226', border = '#382210', fg = '#fff6e0') {
  const [c, ctx] = makeCanvas(320, 84);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 320, 84);
  // Subtle wood plank line
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(0, 41, 320, 2);
  ctx.strokeStyle = border;
  ctx.lineWidth = 7;
  ctx.strokeRect(3.5, 3.5, 313, 77);

  ctx.fillStyle = fg;
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 160, 43, 286);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftParticleTexture() {
  const [c, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 252, 220, 1)');
  grad.addColorStop(0.35, 'rgba(255, 240, 160, 0.72)');
  grad.addColorStop(1, 'rgba(255, 240, 160, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDome(sunDir) {
  const geo = new THREE.SphereGeometry(480, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2269ba) },
      midColor: { value: new THREE.Color(0x7ac5f0) },
      horizonColor: { value: new THREE.Color(0xfcecd2) },
      sunColor: { value: new THREE.Color(0xffe994) },
      sunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
        col = mix(col, topColor, smoothstep(0.20, 0.82, h));
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 9.0) * 0.34;
        col += vec3(1.0, 0.98, 0.86) * pow(sunAmt, 220.0) * 1.2;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}
