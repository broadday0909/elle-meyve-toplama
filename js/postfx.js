import * as THREE from '../vendor/three.module.min.js';

// Zero-CDN lightweight WebGL post-processing pipeline:
// 1. Half-res soft-knee bright-pass extraction
// 2. Separable 9-tap Gaussian blur (H + V ping-pong) for silky Bloom
// 3. Final composite with Bloom + screen-space Radial Sun Shafts (God Rays)
//    + Cinematic Color Grading (S-curve, warm sunset highlights, subtle teal shadows, vignette)
export function createPostFX(renderer) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const w = Math.max(2, size.x);
  const h = Math.max(2, size.y);
  const bw = Math.max(2, Math.floor(w * 0.5));
  const bh = Math.max(2, Math.floor(h * 0.5));

  const useDepthAO = !!renderer.capabilities.isWebGL2;
  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  };
  if (useDepthAO) {
    const depthTex = new THREE.DepthTexture(w, h);
    depthTex.type = THREE.UnsignedIntType;
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;
    rtOpts.depthTexture = depthTex;
  }
  const bloomOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: false,
    stencilBuffer: false,
  };

  let sceneRT = new THREE.WebGLRenderTarget(w, h, rtOpts);
  let brightRT = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);
  let blurRT = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);

  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadMesh = new THREE.Mesh(quadGeo);
  quadScene.add(quadMesh);

  const baseVert = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  // Soft-knee bright pass
  const brightMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uThreshold: { value: 0.72 },
      uKnee: { value: 0.28 },
    },
    vertexShader: baseVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uThreshold;
      uniform float uKnee;
      varying vec2 vUv;
      void main() {
        vec3 col = texture2D(tDiffuse, vUv).rgb;
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float soft = clamp(lum - uThreshold + uKnee, 0.0, 2.0 * uKnee);
        soft = (soft * soft) / (4.0 * uKnee + 0.0001);
        float contrib = max(soft, lum - uThreshold) / max(lum, 0.0001);
        gl_FragColor = vec4(col * clamp(contrib, 0.0, 1.4), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  // Separable Gaussian blur pass
  const blurMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uDir: { value: new THREE.Vector2(1 / bw, 0) },
    },
    vertexShader: baseVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 uDir;
      varying vec2 vUv;
      void main() {
        vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
        sum += texture2D(tDiffuse, vUv + uDir * 1.384615).rgb * 0.316216;
        sum += texture2D(tDiffuse, vUv - uDir * 1.384615).rgb * 0.316216;
        sum += texture2D(tDiffuse, vUv + uDir * 3.230769).rgb * 0.070270;
        sum += texture2D(tDiffuse, vUv - uDir * 3.230769).rgb * 0.070270;
        gl_FragColor = vec4(sum, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  // Final Composite: SSAO Crevice Darkening + Bloom + Radial God Rays + Color Grading + Vignette
  const compMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      tBloom: { value: null },
      tDepth: { value: useDepthAO ? sceneRT.depthTexture : null },
      uAOEnabled: { value: useDepthAO ? 1.0 : 0.0 },
      uTexel: { value: new THREE.Vector2(1 / w, 1 / h) },
      uNear: { value: 0.15 },
      uFar: { value: 3200.0 },
      uBloomStrength: { value: 0.44 },
      uSunScreen: { value: new THREE.Vector2(0.25, 0.72) },
      uSunVis: { value: 0.7 },
      uRayColor: { value: new THREE.Color(0xffbe73) },
      uWarmth: { value: 0.06 },
    },
    vertexShader: baseVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tBloom;
      uniform sampler2D tDepth;
      uniform float uAOEnabled;
      uniform vec2 uTexel;
      uniform float uNear;
      uniform float uFar;
      uniform float uBloomStrength;
      uniform vec2 uSunScreen;
      uniform float uSunVis;
      uniform vec3 uRayColor;
      uniform float uWarmth;
      varying vec2 vUv;

      float linDepth(float z) {
        float ndc = z * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - ndc * (uFar - uNear)));
      }

      void main() {
        vec3 base = texture2D(tDiffuse, vUv).rgb;
        vec3 bloom = texture2D(tBloom, vUv).rgb;

        // Lightweight Unity-URP-style Depth-based SSAO contact crevice darkening
        float aoFactor = 1.0;
        if (uAOEnabled > 0.5) {
          float dC = linDepth(texture2D(tDepth, vUv).r);
          if (dC < 110.0) {
            float radPx = clamp(24.0 / max(dC, 3.0), 1.6, 5.5);
            vec2 off = uTexel * radPx;
            float occ = 0.0;
            vec2 dirs[8];
            dirs[0] = vec2( 1.0,  0.0);
            dirs[1] = vec2(-1.0,  0.0);
            dirs[2] = vec2( 0.0,  1.0);
            dirs[3] = vec2( 0.0, -1.0);
            dirs[4] = vec2( 0.707,  0.707);
            dirs[5] = vec2(-0.707,  0.707);
            dirs[6] = vec2( 0.707, -0.707);
            dirs[7] = vec2(-0.707, -0.707);
            for (int i = 0; i < 8; i++) {
              float dN = linDepth(texture2D(tDepth, clamp(vUv + dirs[i] * off, 0.0, 1.0)).r);
              float diff = dC - dN;
              float rangeCheck = smoothstep(2.4, 0.12, abs(diff));
              occ += smoothstep(0.04, 0.45, diff) * rangeCheck;
            }
            float distFade = 1.0 - smoothstep(45.0, 110.0, dC);
            aoFactor = 1.0 - (occ / 8.0) * 0.30 * distFade;
          }
        }
        base *= aoFactor;

        // Lightweight volumetric radial sun shafts (God Rays)
        vec3 rays = vec3(0.0);
        if (uSunVis > 0.01) {
          vec2 delta = (vUv - uSunScreen) * (1.0 / 12.0) * 0.72;
          vec2 uv = vUv;
          float illum = 1.0;
          float acc = 0.0;
          for (int i = 0; i < 12; i++) {
            uv -= delta;
            vec3 s = texture2D(tBloom, clamp(uv, 0.0, 1.0)).rgb;
            float l = dot(s, vec3(0.3, 0.59, 0.11));
            acc += l * illum;
            illum *= 0.91;
          }
          float distSun = length(vUv - uSunScreen);
          float falloff = smoothstep(1.15, 0.05, distSun);
          rays = uRayColor * (acc / 12.0) * uSunVis * falloff * 0.42;
        }

        // Combine in LINEAR space, apply ACES Filmic exposure + tone map, then encode Linear -> sRGB!
        vec3 col = (base + bloom * uBloomStrength + rays) * 1.08;
        // ACES Filmic approximation (crisp sunlit highlights, rich deep shadows!)
        col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
        col = clamp(col, 0.0, 1.0);
        col = pow(col, vec3(1.0 / 2.2));

        // Cinematic color grading in sRGB: warm golden highlights, subtly cool clean shadows
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        vec3 shadowTint = vec3(-0.012, 0.002, 0.02);
        vec3 highTint = vec3(uWarmth * 0.65, uWarmth * 0.28, -uWarmth * 0.22);
        col += mix(shadowTint, highTint, smoothstep(0.18, 0.84, lum));

        // Gentle saturation lift & light corner vignette
        float lum2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(lum2), col, 1.08);
        vec2 q = vUv - 0.5;
        float vig = 1.0 - smoothstep(0.42, 0.95, dot(q, q) * 1.75);
        col *= mix(0.92, 1.0, vig);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const sunWorldTmp = new THREE.Vector3();
  const sunNdcTmp = new THREE.Vector3();

  function resize() {
    const s = new THREE.Vector2();
    renderer.getDrawingBufferSize(s);
    const nw = Math.max(2, s.x);
    const nh = Math.max(2, s.y);
    const nbw = Math.max(2, Math.floor(nw * 0.5));
    const nbh = Math.max(2, Math.floor(nh * 0.5));
    sceneRT.setSize(nw, nh);
    brightRT.setSize(nbw, nbh);
    blurRT.setSize(nbw, nbh);
    compMat.uniforms.uTexel.value.set(1 / nw, 1 / nh);
    if (useDepthAO) compMat.uniforms.tDepth.value = sceneRT.depthTexture;
  }

  function render(scene, camera, sunDir, moodParams = {}) {
    compMat.uniforms.uNear.value = camera.near;
    compMat.uniforms.uFar.value = camera.far;

    // Update screen-space sun position for God Rays
    sunWorldTmp.copy(camera.position).addScaledVector(sunDir, 360);
    sunNdcTmp.copy(sunWorldTmp).project(camera);
    const sx = sunNdcTmp.x * 0.5 + 0.5;
    const sy = sunNdcTmp.y * 0.5 + 0.5;
    const facingSun = sunNdcTmp.z < 1.0 ? 1.0 : 0.0;
    const inFrame = Math.max(0, 1.0 - Math.hypot(sx - 0.5, sy - 0.5) * 0.92);

    compMat.uniforms.uSunScreen.value.set(sx, sy);
    compMat.uniforms.uSunVis.value = facingSun * inFrame * (moodParams.rayStrength ?? 0.85);
    compMat.uniforms.uBloomStrength.value = moodParams.bloomStrength ?? 0.42;
    compMat.uniforms.uWarmth.value = moodParams.warmth ?? 0.055;
    if (moodParams.rayColor !== undefined) {
      compMat.uniforms.uRayColor.value.setHex(moodParams.rayColor);
    }

    // Pass 1: Main 3D Scene -> sceneRT
    renderer.setRenderTarget(sceneRT);
    renderer.render(scene, camera);

    // Pass 2: Bright extraction -> brightRT
    brightMat.uniforms.tDiffuse.value = sceneRT.texture;
    quadMesh.material = brightMat;
    renderer.setRenderTarget(brightRT);
    renderer.render(quadScene, quadCam);

    // Pass 3: Horizontal + Vertical Gaussian blur ping-pong
    const texelX = 1.65 / brightRT.width;
    const texelY = 1.65 / brightRT.height;
    blurMat.uniforms.tDiffuse.value = brightRT.texture;
    blurMat.uniforms.uDir.value.set(texelX, 0);
    quadMesh.material = blurMat;
    renderer.setRenderTarget(blurRT);
    renderer.render(quadScene, quadCam);

    blurMat.uniforms.tDiffuse.value = blurRT.texture;
    blurMat.uniforms.uDir.value.set(0, texelY);
    renderer.setRenderTarget(brightRT);
    renderer.render(quadScene, quadCam);

    // Second soft blur pass for lush cinema glow
    blurMat.uniforms.tDiffuse.value = brightRT.texture;
    blurMat.uniforms.uDir.value.set(texelX * 1.4, 0);
    renderer.setRenderTarget(blurRT);
    renderer.render(quadScene, quadCam);

    blurMat.uniforms.tDiffuse.value = blurRT.texture;
    blurMat.uniforms.uDir.value.set(0, texelY * 1.4);
    renderer.setRenderTarget(brightRT);
    renderer.render(quadScene, quadCam);

    // Pass 4: Final composite to screen
    compMat.uniforms.tDiffuse.value = sceneRT.texture;
    compMat.uniforms.tBloom.value = brightRT.texture;
    if (useDepthAO) compMat.uniforms.tDepth.value = sceneRT.depthTexture;
    quadMesh.material = compMat;
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
  }

  return { render, resize };
}
