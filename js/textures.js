import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createGrassDetailTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e8ece6';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic mottling & blade flecks so vertex colors stay vibrant
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 3.5;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.14)' : 'rgba(25,55,15,0.11)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle = Math.random() > 0.45 ? 'rgba(30,60,20,0.13)' : 'rgba(255,255,220,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 4 - Math.random() * 5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBarkTexture() {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#6d4c3d';
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 128;
    const w = 1 + Math.random() * 4;
    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(50,30,18,0.38)' : 'rgba(155,118,92,0.28)';
    ctx.fillRect(x, 0, w, 256);
  }
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = 'rgba(38,22,14,0.25)';
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 2 + Math.random() * 4, 8 + Math.random() * 24);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBasketTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#a86b24';
  ctx.fillRect(0, 0, 128, 128);

  const step = 16;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = alt ? '#c98834' : '#8a5216';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.fillStyle = 'rgba(255,235,190,0.18)';
      ctx.fillRect(x + 2, y + 2, step - 4, 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#8b6240';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 22) {
    ctx.fillStyle = 'rgba(42,24,10,0.35)';
    ctx.fillRect(0, y, 128, 2);
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,175,0.08)' : 'rgba(55,32,14,0.14)';
      ctx.fillRect(0, y + 2 + Math.random() * 18, 128, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#29a8df';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 18 + Math.random() * 34;
    ctx.strokeStyle = Math.random() > 0.35 ? 'rgba(220,248,255,0.28)' : 'rgba(10,75,115,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y + (Math.random() - 0.5) * 8, x + w, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(text) {
  const [c, ctx] = makeCanvas(256, 72);
  ctx.fillStyle = '#6f4a2b';
  ctx.fillRect(0, 0, 256, 72);
  ctx.strokeStyle = '#3e2715';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 66);

  ctx.fillStyle = '#fff5df';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 37, 224);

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
  const geo = new THREE.SphereGeometry(340, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2e82d4) },
      midColor: { value: new THREE.Color(0x88cdf2) },
      horizonColor: { value: new THREE.Color(0xf8f0dc) },
      sunColor: { value: new THREE.Color(0xfff1a6) },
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
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 12.0) * 0.28;
        col += vec3(1.0, 0.98, 0.85) * pow(sunAmt, 240.0) * 1.15;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}
