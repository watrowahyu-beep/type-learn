import * as THREE from 'three';
import { EnemyType } from '../types/game';

/**
 * Procedural 3D multi-part actors (3–12 distinct PBR components per hero/enemy).
 * Zero external asset dependencies; every model varies roughness/metalness for crisp specular reads.
 */

export function createFishermanBoat3D(): THREE.Group {
  const group = new THREE.Group();

  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.72,
    metalness: 0.05,
  });
  const woodTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.15,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.85,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.45,
    metalness: 0.1,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.6,
    metalness: 0.0,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.65,
    metalness: 0.05,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.85,
  });
  const spearMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
  });

  // 1. Sculpted beveled hull (ExtrudeGeometry)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.35, 0.35);
  hullShape.lineTo(1.55, 0.35);
  hullShape.quadraticCurveTo(1.3, -0.35, 0.85, -0.45);
  hullShape.lineTo(-0.95, -0.45);
  hullShape.quadraticCurveTo(-1.3, -0.25, -1.35, 0.35);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.15,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 3,
  });
  hullGeo.center();
  const hull = new THREE.Mesh(hullGeo, woodDarkMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // 2. Golden upper rail trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 1.32), woodTrimMat);
  trim.position.set(0.05, 0.42, 0);
  trim.castShadow = true;
  group.add(trim);

  // 3. Wooden bench / cabin deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 0.96), woodDarkMat);
  deck.position.set(-0.45, 0.56, 0);
  group.add(deck);

  // 4. Mast pole
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.5, 10), woodDarkMat);
  mast.position.set(-0.25, 1.65, 0);
  mast.castShadow = true;
  group.add(mast);

  // 5. Curved billowing sail + red stripe
  const sailGeo = new THREE.PlaneGeometry(1.45, 1.85, 10, 8);
  const sPos = sailGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const bulge = Math.cos((y / 1.85) * Math.PI) * 0.28 + Math.cos((x / 1.45) * Math.PI) * 0.14;
    sPos.setZ(i, bulge);
  }
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.position.set(0.32, 1.78, 0);
  sail.rotation.y = Math.PI * 0.12;
  sail.castShadow = true;
  group.add(sail);

  const sailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.06), redAccentMat);
  sailStripe.position.set(0.28, 1.78, 0.34);
  sailStripe.rotation.y = Math.PI * 0.12;
  group.add(sailStripe);

  // 6. Cheerful fisherman character (body + head + wide-brim straw hat)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.36, 6, 10), redAccentMat);
  body.position.set(0.42, 0.88, 0);
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 14), skinMat);
  head.position.set(0.42, 1.38, 0);
  group.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.06, 16), hatMat);
  hatBrim.position.set(0.42, 1.56, 0);
  group.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.22, 14), hatMat);
  hatCrown.position.set(0.42, 1.68, 0);
  group.add(hatCrown);

  // 7. Harpoon launcher turret on the bow
  const harpoonMount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 10), metalMat);
  harpoonMount.position.set(1.12, 0.62, 0);
  group.add(harpoonMount);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 10), metalMat);
  barrel.rotation.z = -Math.PI / 2;
  barrel.position.set(1.48, 0.78, 0);
  group.add(barrel);

  const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), spearMat);
  spearTip.rotation.z = -Math.PI / 2;
  spearTip.position.set(2.08, 0.78, 0);
  group.add(spearTip);

  group.userData.sail = sail;
  return group;
}

export function createSpaceship3D(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.9,
    clearcoatRoughness: 0.15,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.35,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.25,
    metalness: 0.75,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.22,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.3,
    metalness: 0.85,
  });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88,
  });
  const flameInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  });

  // 1. Sculpted fuselage (LatheGeometry rotated horizontally)
  const lathePts = [
    new THREE.Vector2(0.02, -1.55),
    new THREE.Vector2(0.38, -1.25),
    new THREE.Vector2(0.56, -0.45),
    new THREE.Vector2(0.54, 0.45),
    new THREE.Vector2(0.32, 1.2),
    new THREE.Vector2(0.01, 1.65),
  ];
  const fuselageGeo = new THREE.LatheGeometry(lathePts, 18);
  fuselageGeo.rotateZ(-Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  fuselage.castShadow = true;
  group.add(fuselage);

  // 2. Glowing cockpit canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), canopyMat);
  canopy.scale.set(1.5, 0.72, 0.82);
  canopy.position.set(0.28, 0.36, 0);
  group.add(canopy);

  // 3. Swept crimson wings (ExtrudeGeometry)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.9, 0);
  wingShape.lineTo(0.45, 0);
  wingShape.lineTo(-0.55, 1.45);
  wingShape.lineTo(-1.15, 1.25);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  wingGeo.center();

  const topWing = new THREE.Mesh(wingGeo, wingMat);
  topWing.position.set(-0.32, 0.02, -0.92);
  topWing.rotation.x = Math.PI / 2;
  group.add(topWing);

  const bottomWing = new THREE.Mesh(wingGeo, wingMat);
  bottomWing.position.set(-0.32, 0.02, 0.92);
  bottomWing.rotation.x = -Math.PI / 2;
  group.add(bottomWing);

  // 4. Vertical stabilizer fin
  const dorsalFin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.1), wingMat);
  dorsalFin.position.set(-0.78, 0.52, 0);
  dorsalFin.rotation.z = -0.35;
  group.add(dorsalFin);

  // 5. Dual laser cannon pods + glowing emitters
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.05, 10), nozzleMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(-0.1, -0.05, side * 1.15);
    group.add(pod);

    const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), trimMat);
    emitter.position.set(0.45, -0.05, side * 1.15);
    group.add(emitter);
  }

  // 6. Nose tip accent ring
  const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 16), trimMat);
  noseRing.rotation.y = Math.PI / 2;
  noseRing.position.set(1.05, 0, 0);
  group.add(noseRing);

  // 7. Rear thruster nozzle & animated dual flame cones
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.45, 14), nozzleMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(-1.55, 0, 0);
  group.add(nozzle);

  const flameGroup = new THREE.Group();
  flameGroup.position.set(-1.75, 0, 0);

  const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.35, 12), flameOuterMat);
  outerFlame.rotation.z = Math.PI / 2;
  outerFlame.position.set(-0.65, 0, 0);
  flameGroup.add(outerFlame);

  const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.9, 10), flameInnerMat);
  innerFlame.rotation.z = Math.PI / 2;
  innerFlame.position.set(-0.42, 0, 0);
  flameGroup.add(innerFlame);

  group.add(flameGroup);
  group.userData.flames = flameGroup;

  return group;
}

export function createEnemyMesh3D(
  type: EnemyType,
  hexColor: string,
  hexAccent: string
): THREE.Group {
  const group = new THREE.Group();
  const baseColor = new THREE.Color(hexColor);
  const accentColor = new THREE.Color(hexAccent);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: 0.34,
    metalness: 0.12,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.48,
    metalness: 0.08,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.15,
    metalness: 0.0,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.2,
  });

  const addEyes = (x: number, y: number, zSpread: number, size: number) => {
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 10), eyeWhiteMat);
      eye.position.set(x, y, side * zSpread);
      group.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(size * 0.56, 8, 8), pupilMat);
      pupil.position.set(x - size * 0.55, y, side * (zSpread + size * 0.25));
      group.add(pupil);
    }
  };

  if (type === 'minnow' || type === 'clownfish') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 14), bodyMat);
    body.scale.set(1.35, 0.86, 0.65);
    body.castShadow = true;
    group.add(body);

    if (type === 'clownfish') {
      const stripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.12, 8, 18), accentMat);
      stripe1.rotation.y = Math.PI / 2;
      stripe1.scale.set(0.75, 1.05, 1);
      stripe1.position.set(-0.12, 0, 0);
      group.add(stripe1);

      const stripe2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.1, 8, 16), accentMat);
      stripe2.rotation.y = Math.PI / 2;
      stripe2.scale.set(0.72, 1.02, 1);
      stripe2.position.set(0.42, 0, 0);
      group.add(stripe2);
    }

    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.58, 5), accentMat);
    dorsal.position.set(0.05, 0.68, 0);
    dorsal.rotation.z = -0.35;
    group.add(dorsal);

    const tail = new THREE.Group();
    tail.position.set(0.92, 0, 0);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.72, 4), accentMat);
    tailMesh.rotation.z = Math.PI / 2;
    tailMesh.scale.set(1, 1, 0.35);
    tailMesh.position.set(0.32, 0, 0);
    tail.add(tailMesh);
    group.add(tail);
    group.userData.animTail = tail;

    addEyes(-0.62, 0.14, 0.32, 0.16);
  } else if (type === 'puffer') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.88, 18, 16), bodyMat);
    body.castShadow = true;
    group.add(body);

    const spineGeo = new THREE.ConeGeometry(0.11, 0.36, 6);
    const dirs = [
      [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1],
      [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0],
      [0, 0.7, 0.7], [0, 0.7, -0.7],
    ];
    for (const [dx, dy, dz] of dirs) {
      const sp = new THREE.Mesh(spineGeo, accentMat);
      const v = new THREE.Vector3(dx, dy, dz).normalize();
      sp.position.copy(v).multiplyScalar(0.95);
      sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      group.add(sp);
    }

    const tail = new THREE.Group();
    tail.position.set(0.88, 0, 0);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 5), accentMat);
    fin.rotation.z = Math.PI / 2;
    fin.position.set(0.25, 0, 0);
    tail.add(fin);
    group.add(tail);
    group.userData.animTail = tail;

    addEyes(-0.66, 0.22, 0.38, 0.19);
  } else if (type === 'turtle') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), bodyMat);
    shell.scale.set(1.18, 0.76, 0.96);
    shell.position.set(0, -0.05, 0);
    shell.castShadow = true;
    group.add(shell);

    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.85, 0.2, 14), accentMat);
    belly.scale.set(1.12, 1, 0.92);
    belly.position.set(0, -0.15, 0);
    group.add(belly);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 12), accentMat);
    head.position.set(-1.12, 0.05, 0);
    group.add(head);

    const flipperGroup = new THREE.Group();
    for (const side of [-1, 1]) {
      const frontFlipper = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.85), accentMat);
      frontFlipper.position.set(-0.42, -0.14, side * 0.92);
      frontFlipper.rotation.y = side * 0.35;
      flipperGroup.add(frontFlipper);

      const backFlipper = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.52), accentMat);
      backFlipper.position.set(0.65, -0.15, side * 0.65);
      flipperGroup.add(backFlipper);
    }
    group.add(flipperGroup);
    group.userData.animFlippers = flipperGroup;

    addEyes(-1.26, 0.16, 0.18, 0.11);
  } else if (type === 'octopus') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 16), bodyMat);
    dome.scale.set(0.95, 1.15, 0.95);
    dome.position.set(0, 0.28, 0);
    dome.castShadow = true;
    group.add(dome);

    const tentacleGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tentacle = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.72, 5, 8), bodyMat);
      tentacle.position.set(Math.cos(ang) * 0.55, -0.58, Math.sin(ang) * 0.55);
      tentacle.rotation.z = Math.cos(ang) * 0.45;
      tentacle.rotation.x = Math.sin(ang) * 0.45;
      tentacleGroup.add(tentacle);
    }
    group.add(tentacleGroup);
    group.userData.animTentacles = tentacleGroup;

    addEyes(-0.62, 0.16, 0.34, 0.18);
  } else if (type === 'shark' || type === 'whale') {
    const isWhale = type === 'whale';
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 18, 16), bodyMat);
    body.scale.set(isWhale ? 1.72 : 1.58, isWhale ? 0.95 : 0.76, isWhale ? 0.88 : 0.68);
    body.castShadow = true;
    group.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.82, 14, 12), accentMat);
    belly.scale.set(isWhale ? 1.5 : 1.35, 0.42, 0.62);
    belly.position.set(-0.08, -0.34, 0);
    group.add(belly);

    const dorsal = new THREE.Mesh(
      new THREE.ConeGeometry(isWhale ? 0.28 : 0.42, isWhale ? 0.55 : 0.95, 5),
      bodyMat
    );
    dorsal.position.set(0.05, isWhale ? 0.82 : 0.86, 0);
    dorsal.rotation.z = -0.35;
    group.add(dorsal);

    for (const side of [-1, 1]) {
      const pec = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.95), bodyMat);
      pec.position.set(-0.18, -0.22, side * 0.82);
      pec.rotation.y = side * 0.4;
      group.add(pec);
    }

    const tail = new THREE.Group();
    tail.position.set(isWhale ? 1.45 : 1.35, 0, 0);
    const tailFluke = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.92, 4), bodyMat);
    tailFluke.rotation.z = Math.PI / 2;
    tailFluke.scale.set(isWhale ? 0.55 : 1.1, 1, isWhale ? 1.2 : 0.35);
    tailFluke.position.set(0.38, 0, 0);
    tail.add(tailFluke);
    group.add(tail);
    group.userData.animTail = tail;

    addEyes(isWhale ? -1.12 : -0.95, 0.1, 0.46, 0.17);
  } else if (type === 'meteor') {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x7c2d12,
      roughness: 0.88,
      metalness: 0.15,
      emissive: 0xea580c,
      emissiveIntensity: 0.35,
      flatShading: true,
    });
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), rockMat);
    core.castShadow = true;
    group.add(core);

    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.78,
    });
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.25, 10), flameMat);
    plume.rotation.z = -Math.PI / 2;
    plume.position.set(1.25, 0, 0);
    group.add(plume);

    const innerPlume = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.4, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 })
    );
    innerPlume.rotation.z = -Math.PI / 2;
    innerPlume.position.set(0.95, 0, 0);
    group.add(innerPlume);

    group.userData.spinRock = core;
  } else {
    // UFO Green or UFO Purple Mothership
    const isPurple = type === 'ufo_purple';
    const saucerMat = new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness: 0.2,
      metalness: 0.78,
      clearcoat: 0.8,
    });
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      emissive: isPurple ? 0xc084fc : 0x38bdf8,
      emissiveIntensity: 0.3,
    });
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(isPurple ? 0.78 : 0.65, isPurple ? 1.35 : 1.15, 0.36, 20),
      saucerMat
    );
    disc.castShadow = true;
    group.add(disc);

    const lowerDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(isPurple ? 1.3 : 1.1, 0.45, 0.24, 20),
      saucerMat
    );
    lowerDisc.position.set(0, -0.28, 0);
    group.add(lowerDisc);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(isPurple ? 0.68 : 0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      domeMat
    );
    dome.position.set(0, 0.14, 0);
    group.add(dome);

    if (isPurple) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.07, 8, 28),
        new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.75 })
      );
      ring.rotation.x = Math.PI / 2;
      group.add(ring);
    }

    const lightsRing = new THREE.Group();
    const bulbCount = isPurple ? 8 : 6;
    const bulbR = isPurple ? 1.24 : 1.06;
    for (let i = 0; i < bulbCount; i++) {
      const ang = (i / bulbCount) * Math.PI * 2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), orbMat);
      bulb.position.set(Math.cos(ang) * bulbR, -0.04, Math.sin(ang) * bulbR);
      lightsRing.add(bulb);
    }
    group.add(lightsRing);
    group.userData.spinLights = lightsRing;
  }

  group.userData.bodyMat = bodyMat;
  group.userData.baseColor = baseColor.clone();
  return group;
}

export function createTargetLockRing3D(): THREE.Group {
  const group = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.06, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.85,
    })
  );
  group.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.32, 0.035, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.7,
    })
  );
  group.add(innerRing);

  group.visible = false;
  return group;
}
