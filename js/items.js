import * as THREE from '../vendor/three.module.min.js';
import {
  createWoodTexture,
  createBurlapTexture,
  createWickerTexture,
  createMetalBucketTexture,
  createFabricTexture,
  createDenimTexture,
  createTireTreadTexture,
  createContactShadowTexture,
  createNormalFromTexture,
  createRoughnessFromTexture,
} from './textures.js';

export const GEAR_TIERS = [
  {
    id: 'kova',
    slot: 1,
    emoji: '🪣',
    name: 'Kova',
    cost: 150,
    capacity: 250,
    pickPower: 10,
    speedMult: 1.06,
    reachBonus: 0.7,
    req: null,
    drivable: false,
    desc: 'Galvanizli çiftlik kovası. 250 meyve taşır, her dokunuşta 10 meyve toplar.',
  },
  {
    id: 'cuval',
    slot: 2,
    emoji: '🎒',
    name: 'Çuval',
    cost: 520,
    capacity: 1000,
    pickPower: 24,
    speedMult: 1.14,
    reachBonus: 1.2,
    req: 'kova',
    drivable: false,
    desc: 'Kalın dokuma keten hasat çuvalı. 1.000 meyve taşır, tek seferde 24 meyve toplar.',
  },
  {
    id: 'el_arabasi',
    slot: 3,
    emoji: '🛒',
    name: 'El Arabası',
    cost: 1800,
    capacity: 4000,
    pickPower: 50,
    speedMult: 1.22,
    reachBonus: 1.8,
    req: 'cuval',
    drivable: false,
    desc: 'Çelik şasili ahşap el arabası. 4.000 meyve taşır, tek seferde 50 meyve toplar.',
  },
  {
    id: 'tasima_arabasi',
    slot: 4,
    emoji: '🚜',
    name: 'Toplama Arabası',
    cost: 5500,
    capacity: 25000,
    pickPower: 140,
    speedMult: 1.0,
    reachBonus: 3.5,
    req: 'el_arabasi',
    drivable: true,
    desc: 'Binilebilir motorlu hasat arabası! 25.000 meyve kasası, sürerken hasat ve yüksek hız.',
  },
];

export function getGearById(id) {
  return GEAR_TIERS.find((g) => g.id === id) || null;
}

// Realistic PBR Materials with Paired Normal & Roughness Maps (catch live IBL sky reflections!)
const _woodTex = createWoodTexture('#6b4c30');
const _burlapTex = createBurlapTexture();
const _wickerTex = createWickerTexture();
const _metalTex = createMetalBucketTexture();
const _tireTex = createTireTreadTexture();

const woodMat = new THREE.MeshStandardMaterial({ map: _woodTex, normalMap: createNormalFromTexture(_woodTex, 1.8), normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.82, metalness: 0.04, envMapIntensity: 0.7 });
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2819, roughness: 0.85, metalness: 0.05, envMapIntensity: 0.6 });
const burlapMat = new THREE.MeshStandardMaterial({ map: _burlapTex, normalMap: createNormalFromTexture(_burlapTex, 2.2), normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.94, metalness: 0.0, envMapIntensity: 0.5 });
const wickerMat = new THREE.MeshStandardMaterial({ map: _wickerTex, normalMap: createNormalFromTexture(_wickerTex, 2.5), normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide, envMapIntensity: 0.6 });
const metalMat = new THREE.MeshStandardMaterial({ map: _metalTex, normalMap: createNormalFromTexture(_metalTex, 1.2), roughnessMap: createRoughnessFromTexture(_metalTex, 0.24, 0.55), roughness: 0.36, metalness: 0.78, envMapIntensity: 1.2 });
const ironMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.44, metalness: 0.82, envMapIntensity: 1.0 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8ee, roughness: 0.14, metalness: 0.96, envMapIntensity: 1.55 });
const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99a42, roughness: 0.26, metalness: 0.88, envMapIntensity: 1.4 });
const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa88f65, roughness: 0.94, metalness: 0.0 });
const skinMat = new THREE.MeshStandardMaterial({ color: 0xd8a684, roughness: 0.64, metalness: 0.02, envMapIntensity: 0.55 });
const shirtMat = new THREE.MeshStandardMaterial({ map: createFabricTexture('#525e49', '#3f4938'), roughness: 0.88, metalness: 0.0, envMapIntensity: 0.45 });
const vestMat = new THREE.MeshStandardMaterial({ map: createFabricTexture('#4a3728', '#36261a'), roughness: 0.82, metalness: 0.04 });
const denimMat = new THREE.MeshStandardMaterial({ map: createDenimTexture(), roughness: 0.86, metalness: 0.02 });
const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.52, metalness: 0.08, envMapIntensity: 0.8 });
const hairMat = new THREE.MeshStandardMaterial({ color: 0x261c15, roughness: 0.78, metalness: 0.04 });
const tireMat = new THREE.MeshStandardMaterial({ map: _tireTex, normalMap: createNormalFromTexture(_tireTex, 2.8), normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.88, metalness: 0.04 });
const carPaintMat = new THREE.MeshPhysicalMaterial({ color: 0x294833, roughness: 0.28, metalness: 0.52, clearcoat: 0.82, clearcoatRoughness: 0.16, envMapIntensity: 1.35 });
const carTrimMat = new THREE.MeshStandardMaterial({ color: 0x1c2220, roughness: 0.52, metalness: 0.58, envMapIntensity: 0.9 });
const seatLeatherMat = new THREE.MeshStandardMaterial({ color: 0x563520, roughness: 0.58, metalness: 0.06, envMapIntensity: 0.75 });
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xc2dce8, roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.42, clearcoat: 1.0, reflectivity: 0.95, envMapIntensity: 1.6 });
const aoMat = new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.78 });

export const fpShadeMaterials = [skinMat, shirtMat, wickerMat, metalMat, burlapMat, woodMat, darkWoodMat, leatherMat];

function makeSpokedWheel(radius = 0.28, thickness = 0.055) {
  const w = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 14, 28), tireMat);
  tire.castShadow = true;
  w.add(tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - thickness * 0.72, 0.024, 10, 24), ironMat);
  w.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.13, 14), brassMat);
  hub.rotation.x = Math.PI / 2;
  w.add(hub);
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, radius * 1.75, 8), ironMat);
    sp.rotation.z = (i * Math.PI) / 6;
    w.add(sp);
  }
  return w;
}

export function buildGearMesh(gearId, isFirstPerson = false, realModels = null) {
  const root = new THREE.Group();
  const wheels = [];
  const fruitMount = new THREE.Group();
  root.add(fruitMount);

  if (gearId === 'kova') {
    if (realModels && realModels.wooden_bucket_01) {
      const m = realModels.wooden_bucket_01.clone(true);
      m.scale.setScalar(isFirstPerson ? 0.70 : 0.98);
      m.position.y = isFirstPerson ? -0.24 : -0.2;
      m.traverse((n) => { if (n.isMesh && isFirstPerson) n.castShadow = false; });
      root.add(m);
      fruitMount.position.y = 0.14;
    } else {
      const pts = [
        new THREE.Vector2(0.0, -0.17),
        new THREE.Vector2(0.165, -0.17),
        new THREE.Vector2(0.235, 0.16),
        new THREE.Vector2(0.245, 0.18),
        new THREE.Vector2(0.222, 0.18),
        new THREE.Vector2(0.155, -0.145),
      ];
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), metalMat);
      body.castShadow = true; root.add(body);
      [0.09, -0.07].forEach((by, i) => {
        const r = i === 0 ? 0.22 : 0.19;
        const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.01, 8, 28), ironMat);
        band.rotation.x = Math.PI / 2; band.position.y = by; root.add(band);
      });
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.011, 10, 28, Math.PI), ironMat);
      handle.position.y = 0.16; root.add(handle);
      const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.12, 8, 12), darkWoodMat);
      grip.rotation.z = Math.PI / 2; grip.position.y = 0.398; root.add(grip);
      fruitMount.position.y = 0.12;
    }
  } else if (gearId === 'cuval') {
    const pts = [
      new THREE.Vector2(0.0, -0.27),
      new THREE.Vector2(0.2, -0.26),
      new THREE.Vector2(0.28, -0.08),
      new THREE.Vector2(0.25, 0.14),
      new THREE.Vector2(0.155, 0.24),
      new THREE.Vector2(0.215, 0.34),
    ];
    const sack = new THREE.Mesh(new THREE.LatheGeometry(pts, 26), burlapMat);
    sack.castShadow = true; root.add(sack);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.024, 10, 24), ropeMat);
    rope.rotation.x = Math.PI / 2; rope.position.y = 0.235; root.add(rope);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshStandardMaterial({ color: 0x2a1d11, roughness: 0.95 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.23; root.add(inner);
    fruitMount.position.y = 0.26;
  } else if (gearId === 'el_arabasi') {
    const s = isFirstPerson ? 0.5 : 0.92;
    const g = new THREE.Group(); g.scale.setScalar(s);
    // Smooth tapered metal-wood tray via Lathe-like rounded tub
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.38, 0.38, 22, 1, false), woodMat);
    tub.scale.set(0.84, 1.0, 1.15);
    tub.position.set(0, 0.22, -0.04); tub.castShadow = true; g.add(tub);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.024, 10, 26), ironMat);
    rim.scale.set(0.84, 1.15, 1.0);
    rim.rotation.x = Math.PI / 2; rim.position.set(0, 0.41, -0.04); g.add(rim);
    [-0.33, 0.33].forEach((hx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 1.85, 12), darkWoodMat);
      pole.rotation.x = Math.PI / 2; pole.position.set(hx, 0.02, 0.32); g.add(pole);
      const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 8, 12), leatherMat);
      grip.rotation.x = Math.PI / 2; grip.position.set(hx, 0.02, 1.2); g.add(grip);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.42, 10), ironMat);
      leg.position.set(hx, -0.18, 0.42); g.add(leg);
    });
    const wheel = makeSpokedWheel(0.3, 0.058);
    wheel.rotation.y = Math.PI / 2; wheel.position.set(0, -0.12, -0.76);
    g.add(wheel); wheels.push(wheel);
    fruitMount.position.set(0, 0.32 * s, -0.04 * s);
    root.add(g);
  } else {
    if (realModels && realModels.wicker_basket_01) {
      const m = realModels.wicker_basket_01.clone(true);
      m.scale.setScalar(isFirstPerson ? 0.54 : 0.98);
      m.position.y = isFirstPerson ? -0.28 : -0.18;
      m.traverse((n) => { if (n.isMesh && isFirstPerson) n.castShadow = false; });
      root.add(m);
      fruitMount.position.y = 0.08;
    } else {
      // Realistic Sculpted Wicker Harvest Basket
      const pts = [
        new THREE.Vector2(0.0, -0.14),
        new THREE.Vector2(0.14, -0.135),
        new THREE.Vector2(0.208, -0.04),
        new THREE.Vector2(0.238, 0.085),
        new THREE.Vector2(0.218, 0.12),
      ];
      const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 30), wickerMat);
      bowl.castShadow = true; root.add(bowl);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.226, 0.022, 12, 30), darkWoodMat);
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.108; root.add(rim);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.017, 10, 26, Math.PI), wickerMat);
      arch.position.y = 0.115; root.add(arch);
      [-0.21, 0.21].forEach((sx) => {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.011, 8, 12), leatherMat);
        strap.position.set(sx, 0.112, 0); strap.rotation.y = Math.PI / 2; root.add(strap);
      });
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshStandardMaterial({ color: 0x26160a, roughness: 0.96 }));
      inner.rotation.x = -Math.PI / 2; inner.position.y = 0.022; root.add(inner);
      fruitMount.position.y = 0.075;
    }
  }

  return { root, wheels, fruitMount };
}

// ---------- Realistic Non-Blocky First-Person Hand ----------
export function buildFirstPersonHand() {
  const handGroup = new THREE.Group();
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xcbd0c6, roughness: 0.85 });
  const nailMat = new THREE.MeshStandardMaterial({ color: 0xddb69c, roughness: 0.45 });

  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 10, 16), shirtMat);
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, -0.04, 0.26);
  handGroup.add(forearm);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.082, 0.07, 18), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.038, 0.082);
  handGroup.add(cuff);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 10, 22), leatherMat);
  strap.position.set(0, -0.034, 0.03);
  handGroup.add(strap);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 20), brassMat);
  dial.position.set(0, 0.038, 0.03);
  handGroup.add(dial);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.004, 8, 20), brassMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0.045, 0.03);
  handGroup.add(bezel);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 8), brassMat);
  crown.rotation.z = Math.PI / 2;
  crown.position.set(0.04, 0.038, 0.03);
  handGroup.add(crown);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.029, 18), new THREE.MeshStandardMaterial({ color: 0xeee9dd, roughness: 0.25 }));
  face.rotation.x = -Math.PI / 2;
  face.position.set(0, 0.046, 0.03);
  handGroup.add(face);
  const handMat = new THREE.MeshBasicMaterial({ color: 0x221f1c });
  const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.002, 0.016), handMat);
  hHand.position.set(-0.004, 0.0475, 0.026);
  hHand.rotation.y = 0.55;
  handGroup.add(hHand);
  const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.002, 0.022), handMat);
  mHand.position.set(0.006, 0.0478, 0.026);
  mHand.rotation.y = -0.68;
  handGroup.add(mHand);

  const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.08, 10, 16), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, -0.03, 0.01);
  handGroup.add(wrist);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 16), skinMat);
  palm.scale.set(1.16, 0.56, 1.32);
  palm.position.set(0, -0.022, -0.088);
  handGroup.add(palm);

  const fingerOffsets = [
    [-0.068, -0.195, 0.092, -0.14],
    [-0.024, -0.215, 0.11, -0.04],
    [0.022, -0.21, 0.105, 0.05],
    [0.066, -0.185, 0.086, 0.14],
  ];
  for (const [fx, fz, len, ang] of fingerOffsets) {
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), skinMat);
    knuckle.position.set(fx * 0.9, -0.006, fz + len * 0.52);
    handGroup.add(knuckle);
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0185, len, 10, 14), skinMat);
    f.rotation.x = Math.PI / 2 + 0.24;
    f.rotation.z = ang;
    f.position.set(fx, -0.015, fz);
    handGroup.add(f);
    const nail = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), nailMat);
    nail.scale.set(1.0, 0.32, 1.2);
    nail.position.set(fx * 1.03, 0.002, fz - len * 0.45);
    handGroup.add(nail);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.078, 10, 14), skinMat);
  thumb.rotation.set(Math.PI / 2 + 0.15, 0.15, -0.78);
  thumb.position.set(-0.102, -0.024, -0.102);
  handGroup.add(thumb);

  // Subtle golden ready-glint ring (only shown when 1-Hit skill is off cooldown)
  const readyHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.008, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xf6c453, transparent: true, opacity: 0 })
  );
  readyHalo.position.set(0, -0.032, 0.028);
  handGroup.add(readyHalo);
  handGroup.userData.readyHalo = readyHalo;

  return handGroup;
}

// ---------- Redesigned Realistic Non-Blocky Articulated Character ----------
export function buildCharacter() {
  const root = new THREE.Group();

  // Contact AO beneath feet
  const aoDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), aoMat);
  aoDisc.rotation.x = -Math.PI / 2;
  aoDisc.position.y = 0.025;
  root.add(aoDisc);

  // Pelvis / Hips root (height ~ 0.94m)
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), denimMat);
  pelvisMesh.scale.set(1.08, 0.78, 0.84);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  // Leather belt + brass buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.026, 10, 26), leatherMat);
  belt.scale.set(1.06, 0.84, 1.0);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.075;
  hips.add(belt);
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 14), brassMat);
  buckle.position.set(0, 0.075, -0.175);
  hips.add(buckle);

  // Articulated realistic legs (Thigh -> Knee -> Shin -> Boot)
  function makeLeg(side) {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.115, -0.04, 0);

    const thighPts = [
      new THREE.Vector2(0.068, -0.44),
      new THREE.Vector2(0.088, -0.22),
      new THREE.Vector2(0.098, 0.0),
    ];
    const thigh = new THREE.Mesh(new THREE.LatheGeometry(thighPts, 16), denimMat);
    thigh.castShadow = true;
    hipJoint.add(thigh);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), denimMat);
    kneeCap.position.y = -0.44;
    hipJoint.add(kneeCap);

    const kneeJoint = new THREE.Group();
    kneeJoint.position.y = -0.44;
    hipJoint.add(kneeJoint);

    const shinPts = [
      new THREE.Vector2(0.056, -0.42),
      new THREE.Vector2(0.072, -0.16),
      new THREE.Vector2(0.066, 0.0),
    ];
    const shin = new THREE.Mesh(new THREE.LatheGeometry(shinPts, 16), denimMat);
    shin.castShadow = true;
    kneeJoint.add(shin);

    const ankleJoint = new THREE.Group();
    ankleJoint.position.y = -0.42;
    kneeJoint.add(ankleJoint);

    // Sculpted rounded leather work boot (zero boxy rectangles!)
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.064, 0.13, 14), leatherMat);
    bootShaft.position.y = 0.02; bootShaft.castShadow = true; ankleJoint.add(bootShaft);
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.13, 8, 14), leatherMat);
    bootFoot.rotation.x = Math.PI / 2;
    bootFoot.scale.set(1.05, 1.0, 0.78);
    bootFoot.position.set(0, -0.045, -0.055);
    bootFoot.castShadow = true;
    ankleJoint.add(bootFoot);
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.135, 6, 12), ironMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.08, 1.02, 0.34);
    sole.position.set(0, -0.076, -0.055);
    ankleJoint.add(sole);

    hips.add(hipJoint);
    return { hipJoint, kneeJoint, ankleJoint };
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Spine & Anatomical Sculpted Torso (LatheGeometry, zero boxes!)
  const spine = new THREE.Group();
  spine.position.y = 0.08;
  hips.add(spine);

  const torsoPts = [
    new THREE.Vector2(0.172, 0.0),
    new THREE.Vector2(0.184, 0.16),
    new THREE.Vector2(0.228, 0.38),
    new THREE.Vector2(0.238, 0.48),
    new THREE.Vector2(0.175, 0.56),
    new THREE.Vector2(0.078, 0.58),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 24), shirtMat);
  torsoMesh.scale.set(1.06, 1.0, 0.74);
  torsoMesh.castShadow = true;
  spine.add(torsoMesh);

  // Sculpted leather/canvas farm gilet (vest)
  const vestPts = [
    new THREE.Vector2(0.182, 0.02),
    new THREE.Vector2(0.194, 0.18),
    new THREE.Vector2(0.236, 0.38),
    new THREE.Vector2(0.215, 0.52),
  ];
  const vestMesh = new THREE.Mesh(new THREE.LatheGeometry(vestPts, 24, 0.32, Math.PI * 2 - 0.64), vestMat);
  vestMesh.scale.set(1.07, 1.0, 0.76);
  vestMesh.rotation.y = Math.PI; // Open front placket faces -Z
  vestMesh.castShadow = true;
  spine.add(vestMesh);

  // Soft folded shirt collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.024, 10, 20), shirtMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.565;
  spine.add(collar);

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Sculpted Hand)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 0.47, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), shirtMat);
    deltoid.scale.set(0.92, 1.0, 0.92);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 8, 14), shirtMat);
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.013, 8, 16), shirtMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.245;
    shoulder.add(cuff);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.2, 8, 14), skinMat);
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skinMat);
    hand.scale.set(0.85, 1.12, 0.65);
    hand.position.y = -0.265;
    elbow.add(hand);

    spine.add(shoulder);
    return { shoulder, elbow, hand };
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Sculpted Realistic Neck & Head
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.57;
  spine.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.11, 16), skinMat);
  neck.position.y = 0.045;
  neck.castShadow = true;
  headGroup.add(neck);

  // Anatomical head profile via LatheGeometry (chin -> cheekbones -> temples -> crown)
  const headPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.066, 0.02),
    new THREE.Vector2(0.108, 0.095),
    new THREE.Vector2(0.12, 0.175),
    new THREE.Vector2(0.112, 0.25),
    new THREE.Vector2(0.068, 0.295),
    new THREE.Vector2(0.0, 0.305),
  ];
  const skull = new THREE.Mesh(new THREE.LatheGeometry(headPts, 24), skinMat);
  skull.scale.set(0.92, 1.0, 1.0);
  skull.position.y = 0.075;
  skull.castShadow = true;
  headGroup.add(skull);

  // Subtle sculpted nose, ears, natural brows & realistic eyes (face looks toward -Z)
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.03, 6, 10), skinMat);
  nose.rotation.x = 0.22;
  nose.position.set(0, 0.205, -0.118);
  headGroup.add(nose);

  [-0.102, 0.102].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), skinMat);
    ear.scale.set(0.45, 1.22, 0.8);
    ear.position.set(ex, 0.21, -0.005);
    headGroup.add(ear);
  });

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1d, roughness: 0.15 });
  [-0.038, 0.038].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), eyeWhiteMat);
    eye.position.set(ex, 0.23, -0.104);
    headGroup.add(eye);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), irisMat);
    iris.position.set(ex, 0.23, -0.114);
    headGroup.add(iris);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.026, 4, 8), hairMat);
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.08 : -0.08);
    brow.position.set(ex, 0.254, -0.108);
    headGroup.add(brow);
  });

  // Full sculpted layered natural hair cleanly enveloping crown, sides & back (zero bald patch or z-fighting!)
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.132, 22, 16), hairMat);
  hairCrown.scale.set(0.95, 0.96, 1.03);
  hairCrown.position.set(0, 0.268, 0.016);
  hairCrown.castShadow = true;
  headGroup.add(hairCrown);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.124, 18, 14), hairMat);
  hairBack.scale.set(0.95, 1.02, 0.85);
  hairBack.position.set(0, 0.215, 0.044);
  headGroup.add(hairBack);
  const hairTopSweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.11, 8, 14), hairMat);
  hairTopSweep.rotation.set(0.18, 0.1, Math.PI / 2 - 0.12);
  hairTopSweep.position.set(0.01, 0.352, -0.042);
  headGroup.add(hairTopSweep);

  // Gear attach point held in left/front hand
  const gearMount = new THREE.Group();
  gearMount.position.set(-0.32, 0.15, -0.25);
  spine.add(gearMount);

  return {
    root,
    hips,
    spine,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    gearMount,
    aoDisc,
    gaitPhase: 0,
    smoothSpeed: 0,
    pickSwing: 0,
    breathTime: 0,
  };
}

// Smooth realistic articulated walking, sprinting, idle breathing, picking & seated driving animation!
export function animateCharacter(rig, dt, { speedNorm = 0, sprinting = false, picking = 0, seated = false, steerAngle = 0 }) {
  const damp = 1 - Math.exp(-10 * dt);
  rig.smoothSpeed += (speedNorm - rig.smoothSpeed) * damp;
  rig.breathTime += dt;
  rig.pickSwing += (picking - rig.pickSwing) * (1 - Math.exp(-14 * dt));

  const spd = rig.smoothSpeed;

  if (seated) {
    // Seated comfortably behind steering wheel
    rig.aoDisc.visible = false;
    rig.hips.position.y += (0.58 - rig.hips.position.y) * damp;
    rig.hips.rotation.set(0, 0, 0);
    rig.spine.rotation.set(0.08, 0, -steerAngle * 0.06);
    rig.headGroup.rotation.set(0, steerAngle * 0.25, 0);

    // Legs bent naturally onto pedals
    rig.leftLeg.hipJoint.rotation.set(1.38, 0, 0.08);
    rig.leftLeg.kneeJoint.rotation.set(-1.32, 0, 0);
    rig.leftLeg.ankleJoint.rotation.set(0.2, 0, 0);
    rig.rightLeg.hipJoint.rotation.set(1.35, 0, -0.08);
    rig.rightLeg.kneeJoint.rotation.set(-1.26, 0, 0);
    rig.rightLeg.ankleJoint.rotation.set(0.24, 0, 0);

    // Hands gripping and rotating steering wheel
    rig.leftArm.shoulder.rotation.set(1.05 + steerAngle * 0.16, 0, 0.14);
    rig.leftArm.elbow.rotation.set(0.55, 0, -0.22);
    rig.rightArm.shoulder.rotation.set(1.05 - steerAngle * 0.16, 0, -0.14);
    rig.rightArm.elbow.rotation.set(0.55, 0, 0.22);
    return;
  }

  rig.aoDisc.visible = true;
  const freq = sprinting ? 10.2 : 6.8;
  rig.gaitPhase += dt * (spd > 0.04 ? freq * (0.55 + spd * 0.65) : 0);

  const ph = rig.gaitPhase;
  const swingAmp = Math.min(1, spd) * (sprinting ? 0.72 : 0.48);
  const armAmp = Math.min(1, spd) * (sprinting ? 0.68 : 0.4);

  const lStride = Math.sin(ph);
  const rStride = Math.sin(ph + Math.PI);

  // Realistic vertical hip bob (peaks twice per gait cycle) + natural idle breath
  const idleBreath = Math.sin(rig.breathTime * 2.1) * 0.012;
  const walkBob = Math.abs(Math.cos(ph)) * 0.055 * Math.min(1, spd);
  const targetHipY = 0.95 + walkBob + idleBreath;
  rig.hips.position.y += (targetHipY - rig.hips.position.y) * damp;
  rig.hips.rotation.z = Math.sin(ph) * 0.045 * Math.min(1, spd);
  rig.hips.rotation.y = Math.sin(ph) * 0.07 * Math.min(1, spd);

  // Spine counter-rotation & subtle forward sprint lean
  const targetLean = (sprinting ? 0.16 : 0.05) * Math.min(1, spd) + rig.pickSwing * 0.12;
  rig.spine.rotation.x += (targetLean - rig.spine.rotation.x) * damp;
  rig.spine.rotation.y = -Math.sin(ph) * 0.095 * Math.min(1, spd);
  rig.spine.rotation.z = -Math.sin(ph) * 0.03 * Math.min(1, spd);

  // Head stabilized smoothly against torso pitch
  rig.headGroup.rotation.x = -rig.spine.rotation.x * 0.65 + Math.sin(rig.breathTime * 1.4) * 0.02;
  rig.headGroup.rotation.y = Math.sin(rig.breathTime * 0.7) * 0.04 * (1 - Math.min(1, spd));

  // Left & Right Legs with realistic knee bend during swing phase!
  const lHipX = lStride * swingAmp;
  const rHipX = rStride * swingAmp;
  const lKneeX = -Math.max(0, Math.cos(ph - 0.55)) * (sprinting ? 1.05 : 0.68) * Math.min(1, spd);
  const rKneeX = -Math.max(0, Math.cos(ph + Math.PI - 0.55)) * (sprinting ? 1.05 : 0.68) * Math.min(1, spd);

  rig.leftLeg.hipJoint.rotation.x += (lHipX - rig.leftLeg.hipJoint.rotation.x) * damp;
  rig.rightLeg.hipJoint.rotation.x += (rHipX - rig.rightLeg.hipJoint.rotation.x) * damp;
  rig.leftLeg.kneeJoint.rotation.x += (lKneeX - rig.leftLeg.kneeJoint.rotation.x) * damp;
  rig.rightLeg.kneeJoint.rotation.x += (rKneeX - rig.rightLeg.kneeJoint.rotation.x) * damp;
  rig.leftLeg.ankleJoint.rotation.x = -lKneeX * 0.35;
  rig.rightLeg.ankleJoint.rotation.x = -rKneeX * 0.35;

  // Left Arm (natural swing or steady holding basket)
  const lArmX = rStride * armAmp;
  const lElbowX = 0.14 + Math.max(0, lArmX) * 0.55 + (sprinting ? 0.45 : 0.08) * Math.min(1, spd);
  rig.leftArm.shoulder.rotation.x += (lArmX - rig.leftArm.shoulder.rotation.x) * damp;
  rig.leftArm.shoulder.rotation.z = 0.06;
  rig.leftArm.elbow.rotation.x += (lElbowX - rig.leftArm.elbow.rotation.x) * damp;

  // Right Arm (natural swing + smooth upward harvesting reach when picking!)
  const rArmWalk = lStride * armAmp;
  const rArmTarget = rig.pickSwing > 0.05 ? 1.35 * rig.pickSwing : rArmWalk;
  const rElbowTarget = rig.pickSwing > 0.05 ? 0.35 * rig.pickSwing : (0.14 + Math.max(0, rArmWalk) * 0.55 + (sprinting ? 0.45 : 0.08) * Math.min(1, spd));
  rig.rightArm.shoulder.rotation.x += (rArmTarget - rig.rightArm.shoulder.rotation.x) * damp;
  rig.rightArm.shoulder.rotation.z = -0.06;
  rig.rightArm.elbow.rotation.x += (rElbowTarget - rig.rightArm.elbow.rotation.x) * damp;
}

// ---------- Realistic Drivable Harvest Utility Vehicle (Binilebilir Toplama Arabası) ----------
export function buildDrivableVehicle() {
  const root = new THREE.Group();

  // Ground Contact Ambient Occlusion beneath vehicle
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.2), aoMat);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.03;
  root.add(ao);

  // Suspension chassis group (pitches & rolls smoothly with acceleration/turns)
  const body = new THREE.Group();
  body.position.y = 0.52;
  root.add(body);

  // Lower steel frame chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.24, 4.1), carTrimMat);
  chassis.position.set(0, 0.02, 0.05);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  body.add(chassis);

  // Sculpted rounded hood (curved top profile instead of raw brick!)
  const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 1.28), carPaintMat);
  hoodMain.position.set(0, 0.36, -1.26);
  hoodMain.castShadow = true;
  hoodMain.receiveShadow = true;
  body.add(hoodMain);

  const hoodCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 1.26, 18, 1, false, 0, Math.PI), carPaintMat);
  hoodCrown.rotation.z = Math.PI / 2;
  hoodCrown.rotation.y = Math.PI / 2;
  hoodCrown.scale.set(1.0, 0.22, 1.0);
  hoodCrown.position.set(0, 0.56, -1.26);
  hoodCrown.castShadow = true;
  body.add(hoodCrown);

  // Curved front fenders over wheel arches
  [-0.86, 0.86].forEach((fx) => {
    const fender = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 18, 1, false, 0, Math.PI), carPaintMat);
    fender.rotation.z = Math.PI / 2;
    fender.position.set(fx, 0.14, -1.32);
    fender.castShadow = true;
    body.add(fender);

    // Side-view chrome mirror on tubular arm
    const mArm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), carTrimMat);
    mArm.rotation.z = Math.PI / 2;
    mArm.position.set(fx * 1.08, 0.72, -0.54);
    body.add(mArm);
    const mHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.05), chromeMat);
    mHead.position.set(fx * 1.2, 0.76, -0.54);
    body.add(mHead);
  });

  // Rear steel exhaust pipe
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.48, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(-0.62, 0.06, 2.02);
  body.add(exhaust);

  // Chrome radiator grille + rounded steel front bumper
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.36, 0.06), ironMat);
  grille.position.set(0, 0.36, -1.91);
  body.add(grille);
  for (let i = -4; i <= 4; i++) {
    const slat = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), chromeMat);
    slat.position.set(i * 0.12, 0.36, -1.945);
    body.add(slat);
  }
  const bumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 1.72, 8, 14), chromeMat);
  bumper.rotation.z = Math.PI / 2;
  bumper.position.set(0, 0.12, -2.02);
  body.add(bumper);

  // Warm circular glass headlights + ruby taillights
  const headGlow = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  const tailGlow = new THREE.MeshBasicMaterial({ color: 0xd92626 });
  [-0.64, 0.64].forEach((lx) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 16), chromeMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(lx, 0.44, -1.92);
    body.add(housing);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), headGlow);
    lens.rotation.y = Math.PI;
    lens.position.set(lx, 0.44, -1.985);
    body.add(lens);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 14), tailGlow);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(lx * 1.15, 0.28, 2.1);
    body.add(tail);
  });

  // Open Cab Floor, Doors, Curved Windshield Frame & Tubular Roll-Bar
  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 1.12), carTrimMat);
  cabFloor.position.set(0, 0.14, -0.15);
  body.add(cabFloor);

  [-0.84, 0.84].forEach((dx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.96), carPaintMat);
    door.position.set(dx, 0.36, -0.18);
    door.castShadow = true;
    body.add(door);
  });

  // Angled windshield glass + tubular pillars
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 0.64, -0.66);
  wsGroup.rotation.x = 0.24;
  body.add(wsGroup);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.62), glassMat);
  glass.position.y = 0.34;
  wsGroup.add(glass);
  [-0.76, 0.76].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.72, 10), carTrimMat);
    pillar.position.set(px, 0.34, 0);
    wsGroup.add(pillar);
  });
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.56, 10), carTrimMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 0.68;
  wsGroup.add(topBar);

  // Rear cab roll bar hoop
  [-0.76, 0.76].forEach((rx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 1.02, 10), carTrimMat);
    post.position.set(rx, 0.86, 0.34);
    post.castShadow = true;
    body.add(post);
  });
  const rollTop = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.56, 10), carTrimMat);
  rollTop.rotation.z = Math.PI / 2;
  rollTop.position.set(0, 1.36, 0.34);
  body.add(rollTop);

  // Dashboard & Rotating Steering Wheel
  const dash = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.56, 14), carTrimMat);
  dash.rotation.z = Math.PI / 2;
  dash.position.set(0, 0.58, -0.58);
  body.add(dash);

  const steerColumn = new THREE.Group();
  steerColumn.position.set(-0.36, 0.66, -0.44);
  steerColumn.rotation.x = 0.52;
  body.add(steerColumn);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 10), ironMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.14;
  steerColumn.add(shaft);

  const steeringWheel = new THREE.Group();
  steerColumn.add(steeringWheel);
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 24), leatherMat);
  steeringWheel.add(wheelRim);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), chromeMat);
    sp.rotation.z = (i * Math.PI * 2) / 3;
    sp.position.set(Math.sin((i * Math.PI * 2) / 3) * 0.09, -Math.cos((i * Math.PI * 2) / 3) * 0.09, 0);
    steeringWheel.add(sp);
  }

  // Leather Bench Seat + Driver Seat Mount
  const seatCushion = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.12, 8, 14), seatLeatherMat);
  seatCushion.rotation.z = Math.PI / 2;
  seatCushion.scale.set(0.65, 1.0, 1.0);
  seatCushion.position.set(0, 0.34, 0.02);
  body.add(seatCushion);
  const seatBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.12, 8, 14), seatLeatherMat);
  seatBack.rotation.z = Math.PI / 2;
  seatBack.scale.set(0.45, 1.0, 1.35);
  seatBack.position.set(0, 0.66, 0.22);
  body.add(seatBack);

  const driverSeat = new THREE.Group();
  driverSeat.position.set(-0.36, 0.02, 0.0);
  body.add(driverSeat);

  // Slatted Weathered Timber Rear Cargo Bed (Kasa)
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 1.72), woodMat);
  bedFloor.position.set(0, 0.24, 1.24);
  bedFloor.castShadow = true;
  bedFloor.receiveShadow = true;
  body.add(bedFloor);

  [-0.9, 0.9].forEach((sx) => {
    [0.44, 0.66, 0.88].forEach((ry) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.72), woodMat);
      slat.position.set(sx, ry, 1.24);
      slat.castShadow = true;
      body.add(slat);
    });
    [0.42, 1.24, 2.06].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.72, 10), ironMat);
      post.position.set(sx, 0.62, pz);
      body.add(post);
    });
  });
  [0.42, 2.08].forEach((sz) => {
    [0.44, 0.66, 0.88].forEach((ry) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.14, 0.06), woodMat);
      slat.position.set(0, ry, sz);
      body.add(slat);
    });
  });

  // Dynamic Visual Fruit Cargo Pile in the Rear Bed!
  const cargoFruitGroup = new THREE.Group();
  cargoFruitGroup.position.set(0, 0.36, 1.24);
  body.add(cargoFruitGroup);

  // 4 Realistic Agricultural Tires (front 2 steer, all 4 roll)
  const wheelSpinMeshes = [];
  const frontSteerPivots = [];
  const wheelCoords = [
    [-0.96, 0.44, -1.32, true],
    [0.96, 0.44, -1.32, true],
    [-0.98, 0.48, 1.26, false],
    [0.98, 0.48, 1.26, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    root.add(pivot);
    if (isFront) frontSteerPivots.push(pivot);

    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);
    wheelSpinMeshes.push(spinGroup);

    const r = isFront ? 0.34 : 0.38;
    const t = isFront ? 0.12 : 0.14;
    const tire = new THREE.Mesh(new THREE.TorusGeometry(r, t, 14, 28), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, t * 1.4, 18), brassMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, t * 1.85, 14), ironMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    // 5 lug nuts on outside face so wheel rotation is unmistakably clear!
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), chromeMat);
      lug.position.set(wx < 0 ? -t * 0.85 : t * 0.85, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
      spinGroup.add(lug);
    }
  }

  return {
    root,
    body,
    driverSeat,
    steeringWheel,
    wheelSpinMeshes,
    frontSteerPivots,
    cargoFruitGroup,
    pos: new THREE.Vector3(),
    yaw: 0,
    speed: 0,
    steer: 0,
    pitch: 0,
    roll: 0,
  };
}
