import * as THREE from '../vendor/three.module.min.js';
import {
  createWoodTexture,
  createBurlapTexture,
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

const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture('#9a6a3f'), roughness: 0.88 });
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4e321a, roughness: 0.92 });
const burlapMat = new THREE.MeshStandardMaterial({ map: createBurlapTexture(), roughness: 0.95 });
const metalMat = new THREE.MeshStandardMaterial({
  map: createMetalBucketTexture(),
  roughness: 0.36,
  metalness: 0.72,
});
const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.75 });
const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.96 });
const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.62 });

function makeSpokedWheel(radius = 0.28, thickness = 0.06) {
  const w = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 8, 18), ironMat);
  w.add(tire);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - thickness * 0.65, 0.028, 6, 16), darkWoodMat);
  w.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 10), ironMat);
  hub.rotation.x = Math.PI / 2;
  w.add(hub);
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.032, radius * 1.85, 0.032), darkWoodMat);
    sp.rotation.z = (i * Math.PI) / 6;
    w.add(sp);
  }
  return w;
}

/**
 * Builds detailed 3D equipment meshes with rotating wheels & a fruitMount group
 * whose contents dynamically reflect collected fruits in the player's load!
 */
export function buildGearMesh(gearId, isFirstPerson = false) {
  const root = new THREE.Group();
  const wheels = [];
  const fruitMount = new THREE.Group();
  root.add(fruitMount);

  if (gearId === 'kova') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 16), metalMat);
    body.castShadow = true;
    root.add(body);

    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.013, 6, 18), ironMat);
    band1.rotation.x = Math.PI / 2;
    band1.position.y = 0.09;
    root.add(band1);
    const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.013, 6, 18), ironMat);
    band2.rotation.x = Math.PI / 2;
    band2.position.y = -0.08;
    root.add(band2);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.02, 8, 18), metalMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.17;
    root.add(rim);

    // Dark recessed interior
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(0.228, 16),
      new THREE.MeshStandardMaterial({ color: 0x29323d, roughness: 0.9 })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.14;
    root.add(inner);

    // Bail wire handle + wooden grip
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 18, Math.PI), ironMat);
    handle.position.y = 0.16;
    root.add(handle);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 8), darkWoodMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.y = 0.4;
    root.add(grip);

    fruitMount.position.y = 0.165;
  } else if (gearId === 'cuval') {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), burlapMat);
    sack.scale.set(1.06, 1.28, 0.92);
    sack.castShadow = true;
    root.add(sack);

    // Flat bottom base so it sits nicely
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.12, 12), burlapMat);
    bottom.position.y = -0.24;
    root.add(bottom);

    // Tied rope collar
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 8, 16), ropeMat);
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.24;
    root.add(rope);

    // Ruffled open sack mouth
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.16, 12, 1, true), burlapMat);
    cuff.material = burlapMat.clone();
    cuff.material.side = THREE.DoubleSide;
    cuff.position.y = 0.31;
    root.add(cuff);

    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b2a17, roughness: 1 })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.26;
    root.add(inner);

    // Side patch detail
    const patch = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x8b623c, roughness: 0.95 })
    );
    patch.position.set(0.08, -0.04, 0.24);
    patch.rotation.z = 0.18;
    root.add(patch);

    fruitMount.position.y = 0.29;
  } else if (gearId === 'el_arabasi') {
    // Classic wooden wheelbarrow with front spoked wheel & twin handles
    const s = isFirstPerson ? 0.52 : 0.95;
    const g = new THREE.Group();
    g.scale.setScalar(s);

    const trayBottom = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 1.05), woodMat);
    trayBottom.position.set(0, 0.05, 0);
    trayBottom.castShadow = true;
    g.add(trayBottom);

    // Slanted wooden side walls
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 1.08), woodMat);
    sideL.position.set(-0.44, 0.24, 0);
    sideL.rotation.z = 0.14;
    g.add(sideL);
    const sideR = sideL.clone();
    sideR.position.x = 0.44;
    sideR.rotation.z = -0.14;
    g.add(sideR);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.07), woodMat);
    frontWall.position.set(0, 0.24, -0.54);
    frontWall.rotation.x = -0.18;
    g.add(frontWall);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.36, 0.07), woodMat);
    backWall.position.set(0, 0.21, 0.52);
    g.add(backWall);

    // Iron corner brackets
    [[-0.44, -0.52], [0.44, -0.52], [-0.44, 0.5], [0.44, 0.5]].forEach(([bx, bz]) => {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), ironMat);
      br.position.set(bx, 0.22, bz);
      g.add(br);
    });

    // Twin handles extending backward
    [-0.36, 0.36].forEach((hx) => {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 1.85), darkWoodMat);
      pole.position.set(hx, -0.02, 0.35);
      g.add(pole);
      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 })
      );
      grip.rotation.x = Math.PI / 2;
      grip.position.set(hx, -0.02, 1.24);
      g.add(grip);

      // Rear support legs
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), ironMat);
      leg.position.set(hx, -0.22, 0.46);
      g.add(leg);
    });

    // Front spoked wheel
    const wheel = makeSpokedWheel(0.32, 0.055);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0, -0.14, -0.78);
    g.add(wheel);
    wheels.push(wheel);

    fruitMount.position.set(0, 0.22 * s, 0);
    root.add(g);
  } else if (gearId === 'tasima_arabasi') {
    // Large 4-wheeled orchard harvest wagon
    const s = isFirstPerson ? 0.38 : 0.85;
    const g = new THREE.Group();
    g.scale.setScalar(s);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 2.0), woodMat);
    bed.position.y = 0.2;
    bed.castShadow = true;
    g.add(bed);

    // Slatted wooden side rails
    [-0.66, 0.66].forEach((sx) => {
      [0.42, 0.68].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 2.04), woodMat);
        rail.position.set(sx, ry, 0);
        g.add(rail);
      });
      [-0.95, 0, 0.95].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.09), darkWoodMat);
        post.position.set(sx, 0.5, pz);
        g.add(post);
      });
    });

    // Front & back slat rails
    [-0.98, 0.98].forEach((sz) => {
      [0.42, 0.68].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.07), woodMat);
        rail.position.set(0, ry, sz);
        g.add(rail);
      });
    });

    // Brass / iron lantern emblem on back
    const brass = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.25 })
    );
    brass.position.set(0, 0.42, 1.03);
    g.add(brass);

    // Pull bar toward player
    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.9), ironMat);
    pull.position.set(0, 0.22, -1.35);
    g.add(pull);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.58, 8), darkWoodMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.22, -1.8);
    g.add(bar);

    // 4 rotating spoked wheels
    [[-0.76, -0.66], [0.76, -0.66], [-0.76, 0.66], [0.76, 0.66]].forEach(([wx, wz]) => {
      const w = makeSpokedWheel(0.35, 0.06);
      w.rotation.y = Math.PI / 2;
      w.position.set(wx, 0.02, wz);
      g.add(w);
      wheels.push(w);
    });

    fruitMount.position.set(0, 0.36 * s, 0);
    root.add(g);
  } else {
    // Starter bare-hand woven mini pouch
    const pouch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.13, 0.22, 10),
      burlapMat
    );
    root.add(pouch);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 12), ropeMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.11;
    root.add(rim);
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(0.168, 12),
      new THREE.MeshStandardMaterial({ color: 0x452711, roughness: 0.98 })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.112;
    root.add(inner);
    fruitMount.position.y = 0.125;
  }

  return { root, wheels, fruitMount };
}

/**
 * Detailed 1st-person right hand with shirt sleeve, cuff, palm, thumb, 4 fingers, and wristband.
 */
export function buildFirstPersonHand() {
  const handGroup = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.78 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.6 });

  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.44), shirtMat);
  forearm.position.set(0, -0.04, 0.24);
  handGroup.add(forearm);

  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.165, 0.08), cuffMat);
  cuff.position.set(0, -0.035, 0.05);
  handGroup.add(cuff);

  const watch = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.045), strapMat);
  watch.position.set(0, -0.02, -0.01);
  handGroup.add(watch);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.2), skinMat);
  palm.position.set(0, 0, -0.1);
  handGroup.add(palm);

  const fingerObjs = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group();
    f.position.set(-0.064 + i * 0.043, 0.015, -0.2);
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.038, 0.085), skinMat);
    seg1.position.z = -0.042;
    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.065), skinMat);
    seg2.position.set(0, -0.008, -0.105);
    seg2.rotation.x = -0.18;
    f.add(seg1, seg2);
    handGroup.add(f);
    fingerObjs.push(f);
  }

  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.04, 0.11), skinMat);
  thumb.position.set(-0.11, -0.005, -0.11);
  thumb.rotation.y = 0.62;
  handGroup.add(thumb);

  return { handGroup, fingerObjs };
}

/**
 * Rich multi-part 3rd-person farmer character (boots, overalls, straps, brass buttons,
 * plaid/blue sleeves, neck, face with eyes/nose/smile/cheeks, straw hat with red ribbon!).
 */
export function buildCharacter() {
  const avatar = new THREE.Group();

  const denimMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.82 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x452613, roughness: 0.85 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.9 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.3 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.55 });

  // Torso (red flannel shirt + blue denim overalls bib)
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.44), shirtMat);
  shirt.position.y = 1.24;
  shirt.castShadow = true;
  avatar.add(shirt);

  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.47), denimMat);
  bib.position.set(0, 1.08, 0);
  bib.castShadow = true;
  avatar.add(bib);

  // Overalls shoulder straps + brass buttons
  [-0.22, 0.22].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.48), denimMat);
    strap.position.set(sx, 1.42, 0);
    avatar.add(strap);

    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8), brassMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(sx, 1.32, -0.25);
    avatar.add(btn);
  });

  // Neck & head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 8), skinMat);
  neck.position.y = 1.72;
  avatar.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 12), skinMat);
  head.position.y = 2.02;
  head.castShadow = true;
  avatar.add(head);

  // Hair fringe at back
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.355, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.9 })
  );
  hair.position.set(0, 2.04, 0.04);
  avatar.add(hair);

  // Face (facing -Z forward!)
  [-0.12, 0.12].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), eyeMat);
    eye.position.set(ex, 2.05, -0.31);
    avatar.add(eye);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.055, 8), cheekMat);
    cheek.position.set(ex * 1.45, 1.97, -0.315);
    cheek.rotation.y = Math.PI;
    avatar.add(cheek);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), skinMat);
  nose.position.set(0, 2.0, -0.35);
  avatar.add(nose);

  // Straw hat with red ribbon
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.07, 16), strawMat);
  hatBrim.position.y = 2.26;
  hatBrim.castShadow = true;
  avatar.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.39, 0.3, 14), strawMat);
  hatCrown.position.y = 2.43;
  hatCrown.castShadow = true;
  avatar.add(hatCrown);

  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.395, 0.08, 14), ribbonMat);
  ribbon.position.y = 2.33;
  avatar.add(ribbon);

  // Articulated legs + sturdy boots
  function makeLeg(xOff) {
    const g = new THREE.Group();
    g.position.set(xOff, 0.85, 0);
    const pants = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.28), denimMat);
    pants.position.y = -0.3;
    pants.castShadow = true;
    g.add(pants);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.4), bootMat);
    boot.position.set(0, -0.7, -0.05);
    boot.castShadow = true;
    g.add(boot);
    return g;
  }
  const legL = makeLeg(-0.2);
  const legR = makeLeg(0.2);
  avatar.add(legL, legR);

  // Articulated arms + hands
  function makeArm(xOff) {
    const g = new THREE.Group();
    g.position.set(xOff, 1.56, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.56, 0.22), shirtMat);
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    g.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7), skinMat);
    hand.position.y = -0.58;
    g.add(hand);
    return g;
  }
  const armL = makeArm(-0.52);
  const armR = makeArm(0.52);
  avatar.add(armL, armR);

  // Mount point for carried gear in 3rd-person
  const gearMount = new THREE.Group();
  avatar.add(gearMount);

  return { avatar, legL, legR, armL, armR, gearMount };
}
