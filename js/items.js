import * as THREE from '../vendor/three.module.min.js';
import {
  createWoodTexture,
  createBurlapTexture,
  createWickerTexture,
  createMetalBucketTexture,
  createPlaidTexture,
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
    desc: 'Perçinli çinko hasat kovası. 22 meyve taşır, erişim menzilini artırır.',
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
    desc: 'İple bağlı kalın dokulu keten çuval. 48 meyve taşır ve hafifletir.',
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
    desc: 'Demir çemberli ahşap el arabası. 95 meyve, +%20 hız ve yakın mıknatıs.',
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
    desc: 'Tenteli 4 tekerlekli dev hasat arabası. 185 meyve, +%35 hız, güçlü mıknatıs.',
  },
];

export function getGearById(id) {
  return GEAR_TIERS.find((g) => g.id === id) || null;
}

const woodTex = createWoodTexture('#9b6b3f');
const woodMat = new THREE.MeshLambertMaterial({ map: woodTex });
const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x472d17 });
const burlapTex = createBurlapTexture();
const burlapMat = new THREE.MeshLambertMaterial({ map: burlapTex });
const wickerTex = createWickerTexture();
const wickerMat = new THREE.MeshLambertMaterial({ map: wickerTex, side: THREE.DoubleSide });
const metalTex = createMetalBucketTexture();
const metalMat = new THREE.MeshPhongMaterial({ map: metalTex, shininess: 85, specular: 0xffe8cc });
const ironMat = new THREE.MeshPhongMaterial({ color: 0x2a3542, shininess: 65, specular: 0x94a3b8 });
const ropeMat = new THREE.MeshLambertMaterial({ color: 0xdbb67d });
const skinMat = new THREE.MeshLambertMaterial({ color: 0xf0be86 });
const brassMat = new THREE.MeshPhongMaterial({ color: 0xfbbf24, shininess: 95, specular: 0xfff8dc });
const plaidMat = new THREE.MeshLambertMaterial({ map: createPlaidTexture('#b91c1c', '#1e3a5f') });

function makeSpokedWheel(radius = 0.28, thickness = 0.06) {
  const w = new THREE.Group();
  w.add(new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 10, 24), ironMat));
  w.add(new THREE.Mesh(new THREE.TorusGeometry(radius - thickness * 0.65, 0.028, 8, 22), darkWoodMat));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 12), brassMat);
  hub.rotation.x = Math.PI / 2;
  w.add(hub);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, radius * 1.85, 6), darkWoodMat);
    sp.rotation.z = (i * Math.PI) / 8;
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
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.172, 0.35, 24), metalMat);
    body.castShadow = true; root.add(body);
    [0.1, -0.08].forEach((by, i) => {
      const r = i === 0 ? 0.226 : 0.194;
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 24), ironMat);
      band.rotation.x = Math.PI / 2; band.position.y = by; root.add(band);
      // Rivet studs around band
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const rv = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), brassMat);
        rv.position.set(Math.cos(a) * (r + 0.008), by, Math.sin(a) * (r + 0.008));
        root.add(rv);
      }
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.022, 10, 24), metalMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.175; root.add(rim);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.228, 22), new THREE.MeshBasicMaterial({ color: 0x1e252e }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.15; root.add(inner);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.013, 8, 24, Math.PI), ironMat);
    handle.position.y = 0.165; root.add(handle);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 12), darkWoodMat);
    grip.rotation.z = Math.PI / 2; grip.position.y = 0.408; root.add(grip);
    fruitMount.position.y = 0.175;
  } else if (gearId === 'cuval') {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.275, 20, 16), burlapMat);
    sack.scale.set(1.06, 1.28, 0.92); sack.castShadow = true; root.add(sack);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.245, 0.12, 18), burlapMat);
    bottom.position.y = -0.24; root.add(bottom);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.03, 10, 22), ropeMat);
    rope.rotation.x = Math.PI / 2; rope.position.y = 0.24; root.add(rope);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.14, 0.16, 18, 1, true), burlapMat);
    cuff.material = burlapMat.clone(); cuff.material.side = THREE.DoubleSide;
    cuff.position.y = 0.31; root.add(cuff);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.162, 18), new THREE.MeshBasicMaterial({ color: 0x332111 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.26; root.add(inner);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.02), darkWoodMat);
    patch.position.set(0.1, -0.04, 0.245); patch.rotation.z = 0.2; root.add(patch);
    fruitMount.position.y = 0.295;
  } else if (gearId === 'el_arabasi') {
    const s = isFirstPerson ? 0.52 : 0.95;
    const g = new THREE.Group(); g.scale.setScalar(s);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 1.08), woodMat);
    tray.position.y = 0.05; tray.castShadow = true; g.add(tray);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.46, 1.1), woodMat);
    sideL.position.set(-0.45, 0.25, 0); sideL.rotation.z = 0.14; g.add(sideL);
    const sideR = sideL.clone(); sideR.position.x = 0.45; sideR.rotation.z = -0.14; g.add(sideR);
    const fw = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.48, 0.075), woodMat);
    fw.position.set(0, 0.25, -0.55); fw.rotation.x = -0.18; g.add(fw);
    const bw = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 0.075), woodMat);
    bw.position.set(0, 0.22, 0.53); g.add(bw);
    [[-0.45, -0.53], [0.45, -0.53], [-0.45, 0.51], [0.45, 0.51]].forEach(([bx, bz]) => {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.46, 0.068), ironMat);
      br.position.set(bx, 0.23, bz); g.add(br);
    });
    [-0.36, 0.36].forEach((hx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.88, 8), darkWoodMat);
      pole.rotation.x = Math.PI / 2; pole.position.set(hx, -0.02, 0.36); g.add(pole);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 12), new THREE.MeshPhongMaterial({ color: 0xb91c1c, shininess: 40 }));
      grip.rotation.x = Math.PI / 2; grip.position.set(hx, -0.02, 1.26); g.add(grip);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), ironMat);
      leg.position.set(hx, -0.22, 0.46); g.add(leg);
    });
    const wheel = makeSpokedWheel(0.32, 0.056);
    wheel.rotation.y = Math.PI / 2; wheel.position.set(0, -0.14, -0.8);
    g.add(wheel); wheels.push(wheel);
    fruitMount.position.set(0, 0.22 * s, 0);
    root.add(g);
  } else if (gearId === 'tasima_arabasi') {
    const s = isFirstPerson ? 0.36 : 0.85;
    const g = new THREE.Group(); g.scale.setScalar(s);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 2.08), woodMat);
    bed.position.y = 0.2; bed.castShadow = true; g.add(bed);
    [-0.68, 0.68].forEach((sx) => {
      [0.42, 0.7].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.12, 2.1), woodMat);
        rail.position.set(sx, ry, 0); g.add(rail);
      });
      [-0.98, 0, 0.98].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.64, 0.09), darkWoodMat);
        post.position.set(sx, 0.5, pz); g.add(post);
      });
    });
    [-1.0, 1.0].forEach((sz) => {
      [0.42, 0.7].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.075), woodMat);
        rail.position.set(0, ry, sz); g.add(rail);
      });
    });
    // Brass emblem & warm front hanging lantern
    const brass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), brassMat);
    brass.position.set(0, 0.42, 1.05); g.add(brass);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd580 }));
    lamp.position.set(0.62, 0.9, -1.0); g.add(lamp);
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.94, 8), ironMat);
    pull.rotation.x = Math.PI / 2; pull.position.set(0, 0.22, -1.4); g.add(pull);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 10), darkWoodMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.22, -1.86); g.add(bar);
    [[-0.78, -0.68], [0.78, -0.68], [-0.78, 0.68], [0.78, 0.68]].forEach(([wx, wz]) => {
      const w = makeSpokedWheel(0.36, 0.06);
      w.rotation.y = Math.PI / 2; w.position.set(wx, 0.02, wz);
      g.add(w); wheels.push(w);
    });
    fruitMount.position.set(0, 0.36 * s, 0);
    root.add(g);
  } else {
    // Sculpted Starter Braided Wicker Basket with leather rim straps
    const pts = [
      new THREE.Vector2(0.0, -0.14),
      new THREE.Vector2(0.14, -0.135),
      new THREE.Vector2(0.205, -0.05),
      new THREE.Vector2(0.235, 0.08),
      new THREE.Vector2(0.218, 0.118),
    ];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), wickerMat);
    bowl.castShadow = true; root.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.024, 10, 28), darkWoodMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.105; root.add(rim);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.019, 10, 24, Math.PI), wickerMat);
    arch.position.y = 0.112; root.add(arch);
    // Leather wrap straps anchoring the arch
    [-0.21, 0.21].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.012, 6, 12), new THREE.MeshLambertMaterial({ color: 0x3b200a }));
      strap.position.set(sx, 0.11, 0); strap.rotation.y = Math.PI / 2; root.add(strap);
    });
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.2, 22), new THREE.MeshBasicMaterial({ color: 0x331a08 }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.022; root.add(inner);
    fruitMount.position.y = 0.072;
  }

  return { root, wheels, fruitMount };
}

export function buildFirstPersonHand() {
  const handGroup = new THREE.Group();
  const cuffMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const strapMat = new THREE.MeshLambertMaterial({ color: 0x523420 });
  const nailMat = new THREE.MeshLambertMaterial({ color: 0xf0c9a8 });

  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.34, 8, 14), plaidMat);
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, -0.04, 0.26);
  handGroup.add(forearm);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.088, 0.082, 16), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.032, 0.065);
  handGroup.add(cuff);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.08, 16), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, -0.022, 0.0);
  handGroup.add(wrist);

  const watch = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.011, 8, 18), strapMat);
  watch.position.set(0, -0.022, 0.005);
  handGroup.add(watch);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.015, 16), brassMat);
  dial.position.set(0, 0.052, 0.005);
  handGroup.add(dial);

  const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), new THREE.MeshBasicMaterial({ color: 0xfff8e6 }));
  dialFace.rotation.x = -Math.PI / 2;
  dialFace.position.set(0, 0.061, 0.005);
  handGroup.add(dialFace);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), skinMat);
  palm.scale.set(1.08, 0.52, 1.15);
  palm.position.set(0, -0.005, -0.1);
  handGroup.add(palm);

  const fingerObjs = [];
  const lengths = [0.068, 0.084, 0.08, 0.064];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group();
    f.position.set(-0.062 + i * 0.041, 0.008, -0.185);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, lengths[i], 6, 10), skinMat);
    seg.rotation.x = Math.PI / 2 - 0.14;
    seg.position.set(0, -0.004, -lengths[i] * 0.55);
    const nail = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 5), nailMat);
    nail.scale.set(0.9, 0.4, 1.15);
    nail.position.set(0, 0.01, -lengths[i] - 0.002);
    f.add(seg, nail);
    handGroup.add(f);
    fingerObjs.push(f);
  }

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.065, 6, 10), skinMat);
  thumb.position.set(-0.105, -0.01, -0.095);
  thumb.rotation.set(Math.PI / 2 - 0.1, 0, -0.65);
  handGroup.add(thumb);

  return { handGroup, fingerObjs };
}

export function buildCharacter() {
  const avatar = new THREE.Group();
  const denimMat = new THREE.MeshLambertMaterial({ color: 0x1e40af });
  const bootMat = new THREE.MeshLambertMaterial({ color: 0x452613 });
  const strawMat = new THREE.MeshLambertMaterial({ color: 0xe3b857 });
  const ribbonMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });

  const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.44, 10, 16), plaidMat);
  shirt.position.y = 1.24; shirt.castShadow = true; avatar.add(shirt);
  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.48), denimMat);
  bib.position.set(0, 1.08, 0); bib.castShadow = true; avatar.add(bib);

  // Stitched chest pocket + red bandana scarf
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.03), denimMat);
  pocket.position.set(0, 1.22, -0.25); avatar.add(pocket);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 8, 16), ribbonMat);
  scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.66; avatar.add(scarf);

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
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.358, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshLambertMaterial({ color: 0x4b2e19 }));
  hair.position.set(0, 2.04, 0.04); avatar.add(hair);

  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1e1b18 }));
    eye.position.set(ex, 2.05, -0.31); avatar.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(ex - 0.012, 2.065, -0.345); avatar.add(glint);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.055, 10), new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.52 }));
    cheek.position.set(ex * 1.45, 1.97, -0.315); cheek.rotation.y = Math.PI; avatar.add(cheek);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0x6b2f1c }));
  smile.rotation.z = Math.PI; smile.position.set(0, 1.95, -0.325); avatar.add(smile);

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
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.42, 6, 12), plaidMat);
    sleeve.position.y = -0.26; sleeve.castShadow = true; g.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skinMat);
    hand.position.y = -0.58; g.add(hand);
    return g;
  }
  const armL = makeArm(-0.52); const armR = makeArm(0.52); avatar.add(armL, armR);

  const gearMount = new THREE.Group(); avatar.add(gearMount);
  return { avatar, legL, legR, armL, armR, gearMount };
}
