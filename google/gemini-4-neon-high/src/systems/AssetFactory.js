import * as THREE from 'three';

export class AssetFactory {
  constructor() {
    this.geo = {};
    this.mat = {};
    this._initGeometries();
    this._initMaterials();
  }

  _initGeometries() {
    this.geo.coin = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16);
    this.geo.coin.rotateX(Math.PI / 2);

    this.geo.coinCore = new THREE.CylinderGeometry(0.25, 0.25, 0.17, 12);
    this.geo.coinCore.rotateX(Math.PI / 2);

    this.geo.giantCoin = new THREE.OctahedronGeometry(0.62, 0);
    this.geo.giantRing = new THREE.TorusGeometry(0.68, 0.08, 8, 20);
    this.geo.prism = new THREE.OctahedronGeometry(0.5, 0);

    this.geo.powerupOrb = new THREE.IcosahedronGeometry(0.52, 1);
    this.geo.powerupHalo = new THREE.TorusGeometry(0.72, 0.07, 8, 22);

    this.geo.warpOuter = new THREE.TorusGeometry(1.55, 0.18, 12, 28);
    this.geo.warpInner = new THREE.TorusGeometry(1.15, 0.1, 10, 24);
    this.geo.warpCore = new THREE.CircleGeometry(1.08, 24);

    this.geo.unitBox = new THREE.BoxGeometry(1, 1, 1);
    this.geo.spikeCone = new THREE.ConeGeometry(0.32, 0.95, 6);
    this.geo.barrierPost = new THREE.CylinderGeometry(0.16, 0.2, 1, 8);
    this.geo.laserBeam = new THREE.CylinderGeometry(0.18, 0.18, 1, 10);
    this.geo.laserBeam.rotateZ(Math.PI / 2);

    this.geo.missileBody = new THREE.CylinderGeometry(0.24, 0.28, 1.45, 10);
    this.geo.missileBody.rotateZ(Math.PI / 2);
    this.geo.missileNose = new THREE.ConeGeometry(0.24, 0.55, 10);
    this.geo.missileNose.rotateZ(Math.PI / 2);
    this.geo.missileFin = new THREE.BoxGeometry(0.35, 0.55, 0.06);

    this.geo.slimeBody = new THREE.SphereGeometry(0.62, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68);
    this.geo.slimeEye = new THREE.SphereGeometry(0.12, 8, 8);
    this.geo.slimeHorn = new THREE.ConeGeometry(0.14, 0.38, 6);

    this.geo.droneBody = new THREE.SphereGeometry(0.5, 12, 10);
    this.geo.droneWing = new THREE.BoxGeometry(0.65, 0.06, 0.3);
    this.geo.droneCrown = new THREE.TorusGeometry(0.36, 0.07, 6, 12);
    this.geo.droneCrown.rotateX(Math.PI / 2);

    this.geo.crabShell = new THREE.CylinderGeometry(0.68, 0.78, 0.52, 8);
    this.geo.crabWeakSpot = new THREE.SphereGeometry(0.34, 10, 8);

    this.geo.springBase = new THREE.CylinderGeometry(0.75, 0.85, 0.2, 14);
    this.geo.springTop = new THREE.CylinderGeometry(0.78, 0.72, 0.18, 14);
    this.geo.springCoil = new THREE.TorusGeometry(0.42, 0.08, 6, 14);
    this.geo.springCoil.rotateX(Math.PI / 2);
  }

  _initMaterials() {
    this.mat.coinGold = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      metalness: 0.72,
      roughness: 0.22,
    });
    this.mat.coinInner = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      metalness: 0.5,
      roughness: 0.25,
    });
    this.mat.giantCoin = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.18,
    });
    this.mat.prism = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.65,
      metalness: 0.4,
      roughness: 0.15,
    });
    this.mat.warpCoin = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.8,
      metalness: 0.5,
      roughness: 0.15,
    });

    this.mat.powerSprint = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    this.mat.powerMagnet = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    this.mat.powerShield = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    this.mat.powerBonus = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.8,
      roughness: 0.15,
    });

    this.mat.warpOuter = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.5,
    });
    this.mat.warpInner = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.15,
    });
    this.mat.warpCore = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    });

    this.mat.hazardBody = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.45,
    });
    this.mat.hazardRed = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    this.mat.hazardLaser = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });
    this.mat.hazardGold = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });

    this.mat.slime = new THREE.MeshStandardMaterial({
      color: 0x9333ea,
      emissive: 0x581c87,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    this.mat.drone = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0x854d0e,
      emissiveIntensity: 0.35,
      metalness: 0.5,
      roughness: 0.3,
    });
    this.mat.crab = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.3,
      metalness: 0.55,
      roughness: 0.35,
    });
    this.mat.weakSpot = new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x16a34a,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    this.mat.eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mat.eyeDark = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    this.mat.springBase = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.5,
      roughness: 0.4,
    });
    this.mat.springTop = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    this.mat.springCoil = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      metalness: 0.7,
      roughness: 0.25,
    });

    this.mat.platformSets = {
      skyline: {
        top: new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 }),
        body: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 }),
        trim: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.3 }),
      },
      overpass: {
        top: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.35 }),
        body: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.5 }),
        trim: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75 }),
      },
      underground: {
        top: new THREE.MeshStandardMaterial({ color: 0x4338ca, metalness: 0.35, roughness: 0.4 }),
        body: new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.7 }),
        trim: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.85 }),
      },
      super: {
        top: new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.25 }),
        body: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
        trim: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55 }),
      },
      warp: {
        top: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9, roughness: 0.15 }),
        body: new THREE.MeshStandardMaterial({ color: 0x312e81, emissive: 0x4c1d95, emissiveIntensity: 0.5, transparent: true, opacity: 0.72 }),
        trim: new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.95 }),
      },
    };
  }

  createPlatformMesh(width, height, style = 'skyline', isFloating = false) {
    const set = this.mat.platformSets[style] || this.mat.platformSets.skyline;
    const group = new THREE.Group();
    const depth = isFloating ? 2.7 : 3.4;

    const topH = 0.34;
    const bodyH = Math.max(0.35, height - topH);

    const topMesh = new THREE.Mesh(this.geo.unitBox, set.top);
    topMesh.scale.set(width, topH, depth);
    topMesh.position.y = -topH * 0.5;
    group.add(topMesh);

    const bodyMesh = new THREE.Mesh(this.geo.unitBox, set.body);
    bodyMesh.scale.set(width * 0.985, bodyH, depth * 0.94);
    bodyMesh.position.y = -topH - bodyH * 0.5;
    group.add(bodyMesh);

    const trimMesh = new THREE.Mesh(this.geo.unitBox, set.trim);
    trimMesh.scale.set(width + 0.04, 0.14, depth + 0.08);
    trimMesh.position.y = -topH - 0.04;
    group.add(trimMesh);

    return group;
  }

  createCoinMesh(variant = 'coin') {
    const group = new THREE.Group();
    if (variant === 'giant') {
      const core = new THREE.Mesh(this.geo.giantCoin, this.mat.giantCoin);
      const ring = new THREE.Mesh(this.geo.giantRing, this.mat.coinGold);
      group.add(core, ring);
    } else if (variant === 'prism') {
      const core = new THREE.Mesh(this.geo.prism, this.mat.prism);
      const ring = new THREE.Mesh(this.geo.giantRing, this.mat.warpInner);
      ring.scale.setScalar(0.8);
      group.add(core, ring);
    } else if (variant === 'warp_orb') {
      const core = new THREE.Mesh(this.geo.giantCoin, this.mat.warpCoin);
      core.scale.setScalar(0.75);
      const ring = new THREE.Mesh(this.geo.giantRing, this.mat.prism);
      ring.scale.setScalar(0.78);
      group.add(core, ring);
    } else {
      const outer = new THREE.Mesh(this.geo.coin, this.mat.coinGold);
      const inner = new THREE.Mesh(this.geo.coinCore, this.mat.coinInner);
      group.add(outer, inner);
    }
    return group;
  }

  createPowerupMesh(kind) {
    const group = new THREE.Group();
    if (kind === 'warp_portal') {
      const outer = new THREE.Mesh(this.geo.warpOuter, this.mat.warpOuter);
      const inner = new THREE.Mesh(this.geo.warpInner, this.mat.warpInner);
      const core = new THREE.Mesh(this.geo.warpCore, this.mat.warpCore);
      group.add(outer, inner, core);
      return group;
    }

    const matMap = {
      sprint: this.mat.powerSprint,
      magnet: this.mat.powerMagnet,
      shield: this.mat.powerShield,
      bonus_orb: this.mat.powerBonus,
    };
    const orb = new THREE.Mesh(this.geo.powerupOrb, matMap[kind] || this.mat.powerBonus);
    const halo = new THREE.Mesh(this.geo.powerupHalo, this.mat.coinInner);
    halo.rotation.x = Math.PI * 0.35;
    group.add(orb, halo);
    return group;
  }

  createGroundBarrier(width = 1.2, height = 1.35) {
    const group = new THREE.Group();
    const base = new THREE.Mesh(this.geo.unitBox, this.mat.hazardBody);
    base.scale.set(width, 0.42, 1.5);
    base.position.y = 0.21;
    group.add(base);

    const stripe = new THREE.Mesh(this.geo.unitBox, this.mat.hazardGold);
    stripe.scale.set(width + 0.04, 0.14, 1.54);
    stripe.position.y = 0.36;
    group.add(stripe);

    const spikeCount = Math.max(2, Math.round(width * 2));
    for (let i = 0; i < spikeCount; i += 1) {
      const spike = new THREE.Mesh(this.geo.spikeCone, this.mat.hazardRed);
      const t = spikeCount === 1 ? 0 : i / (spikeCount - 1) - 0.5;
      spike.position.set(t * (width * 0.7), 0.42 + (height - 0.42) * 0.5, 0);
      spike.scale.set(1, (height - 0.42) / 0.95, 1);
      group.add(spike);
    }
    return group;
  }

  createOverheadBarrier(width = 2.6, clearance = 1.28, beamHeight = 1.35) {
    const group = new THREE.Group();
    // Side warning pillars positioned slightly behind/front in Z so runner slides cleanly through Z=0
    const postH = clearance + beamHeight + 0.6;
    for (const zSign of [-1, 1]) {
      const post = new THREE.Mesh(this.geo.barrierPost, this.mat.hazardBody);
      post.scale.set(1, postH, 1);
      post.position.set(-width * 0.42, postH * 0.5, zSign * 1.15);
      group.add(post);

      const postR = new THREE.Mesh(this.geo.barrierPost, this.mat.hazardBody);
      postR.scale.set(1, postH, 1);
      postR.position.set(width * 0.42, postH * 0.5, zSign * 1.15);
      group.add(postR);
    }

    // Overhead solid energy block
    const block = new THREE.Mesh(this.geo.unitBox, this.mat.hazardBody);
    block.scale.set(width, beamHeight, 2.3);
    block.position.y = clearance + beamHeight * 0.5;
    group.add(block);

    // Bright warning laser strip along bottom edge so slide height is unmistakable
    const laser = new THREE.Mesh(this.geo.laserBeam, this.mat.hazardLaser);
    laser.scale.set(width + 0.12, 1, 1);
    laser.position.set(0, clearance + 0.14, 0.95);
    group.add(laser);

    const laserFront = new THREE.Mesh(this.geo.laserBeam, this.mat.hazardGold);
    laserFront.scale.set(width + 0.12, 0.7, 0.7);
    laserFront.position.set(0, clearance + beamHeight - 0.12, 0.95);
    group.add(laserFront);

    return group;
  }

  createMissileMesh() {
    const group = new THREE.Group();
    const body = new THREE.Mesh(this.geo.missileBody, this.mat.hazardBody);
    const nose = new THREE.Mesh(this.geo.missileNose, this.mat.hazardRed);
    nose.position.x = -0.98;
    const finTop = new THREE.Mesh(this.geo.missileFin, this.mat.hazardGold);
    finTop.position.set(0.55, 0.24, 0);
    const finBot = new THREE.Mesh(this.geo.missileFin, this.mat.hazardGold);
    finBot.position.set(0.55, -0.24, 0);
    const thruster = new THREE.Mesh(this.geo.slimeEye, this.mat.powerSprint);
    thruster.scale.set(1.8, 1.5, 1.5);
    thruster.position.x = 0.85;
    group.add(body, nose, finTop, finBot, thruster);
    return group;
  }

  createMonsterMesh(kind = 'slime') {
    const group = new THREE.Group();
    if (kind === 'drone') {
      const body = new THREE.Mesh(this.geo.droneBody, this.mat.drone);
      const wingL = new THREE.Mesh(this.geo.droneWing, this.mat.eyeWhite);
      wingL.position.set(0, 0.22, 0.52);
      wingL.name = 'wingL';
      const wingR = new THREE.Mesh(this.geo.droneWing, this.mat.eyeWhite);
      wingR.position.set(0, 0.22, -0.52);
      wingR.name = 'wingR';
      const crown = new THREE.Mesh(this.geo.droneCrown, this.mat.weakSpot);
      crown.position.y = 0.52;
      const eye = new THREE.Mesh(this.geo.slimeEye, this.mat.hazardLaser);
      eye.position.set(-0.44, 0.02, 0);
      eye.scale.setScalar(1.3);
      group.add(body, wingL, wingR, crown, eye);
    } else if (kind === 'crab') {
      const shell = new THREE.Mesh(this.geo.crabShell, this.mat.crab);
      shell.position.y = 0.42;
      const weak = new THREE.Mesh(this.geo.crabWeakSpot, this.mat.weakSpot);
      weak.position.y = 0.78;
      const eyeL = new THREE.Mesh(this.geo.slimeEye, this.mat.eyeWhite);
      eyeL.position.set(-0.62, 0.46, 0.22);
      const eyeR = new THREE.Mesh(this.geo.slimeEye, this.mat.eyeWhite);
      eyeR.position.set(-0.62, 0.46, -0.22);
      group.add(shell, weak, eyeL, eyeR);
    } else {
      const body = new THREE.Mesh(this.geo.slimeBody, this.mat.slime);
      body.position.y = 0.12;
      const horn = new THREE.Mesh(this.geo.slimeHorn, this.mat.weakSpot);
      horn.position.y = 0.85;
      const eyeL = new THREE.Mesh(this.geo.slimeEye, this.mat.eyeWhite);
      eyeL.position.set(-0.46, 0.42, 0.22);
      const eyeR = new THREE.Mesh(this.geo.slimeEye, this.mat.eyeWhite);
      eyeR.position.set(-0.46, 0.42, -0.22);
      const pupilL = new THREE.Mesh(this.geo.slimeEye, this.mat.eyeDark);
      pupilL.scale.setScalar(0.55);
      pupilL.position.set(-0.54, 0.42, 0.22);
      const pupilR = new THREE.Mesh(this.geo.slimeEye, this.mat.eyeDark);
      pupilR.scale.setScalar(0.55);
      pupilR.position.set(-0.54, 0.42, -0.22);
      group.add(body, horn, eyeL, eyeR, pupilL, pupilR);
    }
    return group;
  }

  createSpringMesh() {
    const group = new THREE.Group();
    const base = new THREE.Mesh(this.geo.springBase, this.mat.springBase);
    base.position.y = 0.1;
    const coil = new THREE.Mesh(this.geo.springCoil, this.mat.springCoil);
    coil.position.y = 0.28;
    const top = new THREE.Mesh(this.geo.springTop, this.mat.springTop);
    top.position.y = 0.46;
    top.name = 'springTop';
    group.add(base, coil, top);
    return group;
  }
}
