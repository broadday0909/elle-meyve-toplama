import * as THREE from '../vendor/three.module.min.js';
import {
  createWoodTexture,
  createBurlapTexture,
  createWickerTexture,
  createMetalBucketTexture,
} from './textures.js';

export const GEAR_TIERS = [
  {
    id: 'kova',
    slot: 1,
    emoji: '🪣',
    name: 'Kova',
    cost: 45,
    capacity: 22,
    speedMult: 1.0,
    reachBonus: 0.6,
    magnet: 0,
    req: null,
    desc: 'Dayanıklı çinko kova. 22 meyve taşır, toplama mesafesini artırır.',
  },
  {
    id: 'cuval',
    slot: 2,
    emoji: '🎒',
    name: 'Çuval',
    cost: 140,
    capacity: 48,
    speedMult: 1.08,
    reachBonus: 1.1,
    magnet: 0,
    req: 'kova',
    desc: 'Geniş dokulu keten hasat çuvalı. 48 meyve taşır ve hafifletir.',
  },
  {
    id: 'el_arabasi',
    slot: 3,
    emoji: '🛒',
    name: 'El Arabası',
    cost: 340,
    capacity: 95,
    speedMult: 1.2,
    reachBonus: 1.8,
    magnet: 2.2,
    req: 'cuval',
    desc: 'Tek tekerlekli ahşap el arabası. 95 meyve, +%20 hız ve yakın çekim.',
  },
  {
    id: 'tasima_arabasi',
    slot: 4,
    emoji: '🚚',
    name: 'Taşıma Arabası',
    cost: 760,
    capacity: 185,
    speedMult: 1.35,
    reachBonus: 2.6,
    magnet: 3.8,
    req: 'el_arabasi',
    desc: '4 tekerlekli büyük hasat arabası. 185 meyve, +%35 hız ve güçlü mıknatıs.',
  },
];

export function getGearById(id) {
  return GEAR_TIERS.find((g) => g.id === id) || null;
}

const woodTex = createWoodTexture('#9b6b3f');
const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, bumpMap: woodTex, bumpScale: 0.04, roughness: 0.78 });
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b3019, roughness: 0.85 });
const burlapTex = createBurlapTexture();
const burlapMat = new THREE.MeshStandardMaterial({ map: burlapTex, bumpMap: burlapTex, bumpScale: 0.06, roughness: 0.94 });
const wickerTex = createWickerTexture();
const wickerMat = new THREE.MeshStandardMaterial({ map: wickerTex, bumpMap: wickerTex, bumpScale: 0.08, roughness: 0.86, side: THREE.DoubleSide });
const metalTex = createMetalBucketTexture();
const metalMat = new THREE.MeshStandardMaterial({ map: metalTex, roughness: 0.28, metalness: 0.82 });
const ironMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.38, metalness: 0.84 });
const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.94 });
const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0be86, roughness: 0.56, metalness: 0.02 });

function makeSpokedWheel(radius = 0.28, thickness = 0.06) {
  const w = new THREE.Group();
  w.add(new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 10, 24), ironMat));
  w.add(new THREE.Mesh(new THREE.TorusGeometry(radius - thickness * 0.65, 0.028, 8, 22), darkWoodMat));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 12), ironMat);
  hub.rotation.x = Math.PI / 2;
  w.add(hub);
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, radius * 1.85, 8), darkWoodMat);
    sp.rotation.z = (i * Math.PI) / 6;
    w.add(sp);
  }
  return w;
}

export function buildGearMesh(gearId, isFirstPerson = false) {
  const root = new THREE.Group();
  const wheels = [];
  const fruitMount = new THREE.Group();
  root.add(fruitMount);

  if (gearId === 'kova') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 24), metalMat);
    body.castShadow = true;
    root.add(body);
    [0.09, -0.08].forEach((by, i) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(i === 0 ? 0.222 : 0.192, 0.013, 8, 24), ironMat);
      band.rotation.x = Math.PI / 2; band.position.y = by; root.add(band);
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.022, 10, 24), metalMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.17; root.add(rim);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.226, 22), new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.9 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.145; root.add(inner);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.013, 8, 24, Math.PI), ironMat);
    handle.position.y = 0.16; root.add(handle);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 12), darkWoodMat);
    grip.rotation.z = Math.PI / 2; grip.position.y = 0.4; root.add(grip);
    fruitMount.position.y = 0.17;
  } else if (gearId === 'cuval') {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), burlapMat);
    sack.scale.set(1.06, 1.28, 0.92); sack.castShadow = true; root.add(sack);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.12, 18), burlapMat);
    bottom.position.y = -0.24; root.add(bottom);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.03, 10, 22), ropeMat);
    rope.rotation.x = Math.PI / 2; rope.position.y = 0.24; root.add(rope);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.16, 18, 1, true), burlapMat);
    cuff.position.y = 0.31; root.add(cuff);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.16, 18), new THREE.MeshStandardMaterial({ color: 0x3b2a17, roughness: 1 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.26; root.add(inner);
    fruitMount.position.y = 0.295;
  } else if (gearId === 'el_arabasi') {
    const s = isFirstPerson ? 0.52 : 0.95;
    const g = new THREE.Group(); g.scale.setScalar(s);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 1.05), woodMat);
    tray.position.y = 0.05; tray.castShadow = true; g.add(tray);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 1.08), woodMat);
    sideL.position.set(-0.44, 0.24, 0); sideL.rotation.z = 0.14; g.add(sideL);
    const sideR = sideL.clone(); sideR.position.x = 0.44; sideR.rotation.z = -0.14; g.add(sideR);
    const fw = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.07), woodMat);
    fw.position.set(0, 0.24, -0.54); fw.rotation.x = -0.18; g.add(fw);
    const bw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.36, 0.07), woodMat);
    bw.position.set(0, 0.21, 0.52); g.add(bw);
    [[-0.44, -0.52], [0.44, -0.52], [-0.44, 0.5], [0.44, 0.5]].forEach(([bx, bz]) => {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), ironMat);
      br.position.set(bx, 0.22, bz); g.add(br);
    });
    [-0.36, 0.36].forEach((hx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.85, 8), darkWoodMat);
      pole.rotation.x = Math.PI / 2; pole.position.set(hx, -0.02, 0.35); g.add(pole);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }));
      grip.rotation.x = Math.PI / 2; grip.position.set(hx, -0.02, 1.24); g.add(grip);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), ironMat);
      leg.position.set(hx, -0.22, 0.46); g.add(leg);
    });
    const wheel = makeSpokedWheel(0.32, 0.055);
    wheel.rotation.y = Math.PI / 2; wheel.position.set(0, -0.14, -0.78);
    g.add(wheel); wheels.push(wheel);
    fruitMount.position.set(0, 0.22 * s, 0);
    root.add(g);
  } else if (gearId === 'tasima_arabasi') {
    const s = isFirstPerson ? 0.38 : 0.85;
    const g = new THREE.Group(); g.scale.setScalar(s);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 2.0), woodMat);
    bed.position.y = 0.2; bed.castShadow = true; g.add(bed);
    [-0.66, 0.66].forEach((sx) => {
      [0.42, 0.68].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 2.04), woodMat);
        rail.position.set(sx, ry, 0); g.add(rail);
      });
      [-0.95, 0, 0.95].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.09), darkWoodMat);
        post.position.set(sx, 0.5, pz); g.add(post);
      });
    });
    [-0.98, 0.98].forEach((sz) => {
      [0.42, 0.68].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.07), woodMat);
        rail.position.set(0, ry, sz); g.add(rail);
      });
    });
    const brass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }));
    brass.position.set(0, 0.42, 1.03); g.add(brass);
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), ironMat);
    pull.rotation.x = Math.PI / 2; pull.position.set(0, 0.22, -1.35); g.add(pull);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.58, 10), darkWoodMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.22, -1.8); g.add(bar);
    [[-0.76, -0.66], [0.76, -0.66], [-0.76, 0.66], [0.76, 0.66]].forEach(([wx, wz]) => {
      const w = makeSpokedWheel(0.35, 0.06);
      w.rotation.y = Math.PI / 2; w.position.set(wx, 0.02, wz);
      g.add(w); wheels.push(w);
    });
    fruitMount.position.set(0, 0.36 * s, 0);
    root.add(g);
  } else {
    // Sculpted Starter Braided Wicker Basket (replaces flat pouch!)
    const pts = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.14, -0.135),
      new THREE.Vector2(0.20, -0.05),
      new THREE.Vector2(0.23, 0.08),
      new THREE.Vector2(0.215, 0.115),
    ];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), wickerMat);
    bowl.castShadow = true;
    root.add(bowl);

    // Braided thick rim torus
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.024, 10, 28), darkWoodMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.105;
    root.add(rim);

    // Curved woven handle arch
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 10, 24, Math.PI), wickerMat);
    arch.position.y = 0.11;
    root.add(arch);

    // Dark recessed woven interior bottom shadow
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.198, 22), new THREE.MeshStandardMaterial({ color: 0x3b200a, roughness: 0.96 }));
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.02;
    root.add(inner);

    fruitMount.position.y = 0.07;
  }

  return { root, wheels, fruitMount };
}

/**
 * Sculpted stylized smooth 1st-person right hand (rounded forearm, shirt sleeve, cuff,
 * leather watch with brass dial, smooth palm, articulated rounded capsule fingers!).
 */
export function buildFirstPersonHand() {
  const handGroup = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.5 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22 });

  // Smooth rounded forearm
  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.34, 8, 14), shirtMat);
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, -0.04, 0.26);
  handGroup.add(forearm);

  // Rolled white shirt cuff
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.086, 0.08, 16), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.032, 0.065);
  handGroup.add(cuff);

  // Wrist & watch band + golden dial
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.08, 16), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, -0.022, 0.0);
  handGroup.add(wrist);

  const watch = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.011, 8, 18), strapMat);
  watch.position.set(0, -0.022, 0.005);
  handGroup.add(watch);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 14), brassMat);
  dial.position.set(0, 0.052, 0.005);
  handGroup.add(dial);

  // Sculpted smooth palm
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), skinMat);
  palm.scale.set(1.08, 0.52, 1.15);
  palm.position.set(0, -0.005, -0.1);
  handGroup.add(palm);

  // 4 smooth capsule fingers
  const fingerObjs = [];
  const lengths = [0.068, 0.082, 0.078, 0.062];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group();
    f.position.set(-0.062 + i * 0.041, 0.008, -0.185);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, lengths[i], 6, 10), skinMat);
    seg.rotation.x = Math.PI / 2 - 0.14;
    seg.position.set(0, -0.004, -lengths[i] * 0.55);
    f.add(seg);
    handGroup.add(f);
    fingerObjs.push(f);
  }

  // Smooth thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.065, 6, 10), skinMat);
  thumb.position.set(-0.105, -0.01, -0.095);
  thumb.rotation.set(Math.PI / 2 - 0.1, 0, -0.65);
  handGroup.add(thumb);

  return { handGroup, fingerObjs };
}

/**
 * Smooth stylized 3rd-person farmer rig with rounded limbs, denim overalls, straw hat & ribbon.
 */
export function buildCharacter() {
  const avatar = new THREE.Group();
  const denimMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.78 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xc82820, roughness: 0.76 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x452613, roughness: 0.65 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.88 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.24 });

  const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.44, 10, 16), shirtMat);
  shirt.position.y = 1.24; shirt.castShadow = true; avatar.add(shirt);
  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.48), denimMat);
  bib.position.set(0, 1.08, 0); bib.castShadow = true; avatar.add(bib);

  [-0.2, 0.2].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.49), denimMat);
    strap.position.set(sx, 1.42, 0); avatar.add(strap);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), brassMat);
    btn.rotation.x = Math.PI / 2; btn.position.set(sx, 1.32, -0.26); avatar.add(btn);
  });

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 12), skinMat);
  neck.position.y = 1.72; avatar.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 16), skinMat);
  head.position.y = 2.02; head.castShadow = true; avatar.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.358, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.88 }));
  hair.position.set(0, 2.04, 0.04); avatar.add(hair);

  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1e1b18 }));
    eye.position.set(ex, 2.05, -0.31); avatar.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(ex - 0.012, 2.065, -0.345); avatar.add(glint);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.055, 10), new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.52 }));
    cheek.position.set(ex * 1.45, 1.97, -0.315); cheek.rotation.y = Math.PI; avatar.add(cheek);
  });

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.07, 24), strawMat);
  hatBrim.position.y = 2.26; hatBrim.castShadow = true; avatar.add(hatBrim);
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.39, 0.3, 20), strawMat);
  hatCrown.position.y = 2.43; hatCrown.castShadow = true; avatar.add(hatCrown);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.386, 0.396, 0.08, 20), ribbonMat);
  ribbon.position.y = 2.33; avatar.add(ribbon);

  function makeLeg(xOff) {
    const g = new THREE.Group(); g.position.set(xOff, 0.85, 0);
    const pants = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.42, 6, 12), denimMat);
    pants.position.y = -0.3; pants.castShadow = true; g.add(pants);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.16, 6, 12), bootMat);
    boot.rotation.x = Math.PI / 2; boot.position.set(0, -0.7, -0.05); boot.castShadow = true; g.add(boot);
    return g;
  }
  const legL = makeLeg(-0.2); const legR = makeLeg(0.2); avatar.add(legL, legR);

  function makeArm(xOff) {
    const g = new THREE.Group(); g.position.set(xOff, 1.56, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.42, 6, 12), shirtMat);
    sleeve.position.y = -0.26; sleeve.castShadow = true; g.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skinMat);
    hand.position.y = -0.58; g.add(hand);
    return g;
  }
  const armL = makeArm(-0.52); const armR = makeArm(0.52); avatar.add(armL, armR);

  const gearMount = new THREE.Group(); avatar.add(gearMount);
  return { avatar, legL, legR, armL, armR, gearMount };
}
