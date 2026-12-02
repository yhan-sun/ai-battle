import * as THREE from 'three';
import { getCharacterById, getMountById, getPetById } from '../core/Config.js';

export class PlayerRig {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.riderHolder = new THREE.Group();
    this.mountHolder = new THREE.Group();
    this.bodyPivot.add(this.mountHolder, this.riderHolder);

    this.petRoot = new THREE.Group();
    this.scene.add(this.petRoot);

    this.auraGroup = new THREE.Group();
    this.root.add(this.auraGroup);

    this._buildAuras();
    this._buildContactShadow();

    this.runCycle = 0;
    this.flipAngle = 0;
    this.isFlipping = false;
    this.mountActive = false;
    this.characterDef = null;
    this.mountDef = null;
    this.petDef = null;
    this.parts = {};
    this.mountParts = {};
    this.petParts = {};

    this.setLoadout('aero', 'lion', 'wisp');
  }

  _buildAuras() {
    // Shield energy bubble
    const shieldGeo = new THREE.SphereGeometry(1.45, 22, 16);
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
      depthWrite: false,
    });
    this.shieldBubble = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldBubble.position.y = 1.05;
    this.shieldBubble.visible = false;

    const shieldRingGeo = new THREE.TorusGeometry(1.45, 0.05, 8, 28);
    const shieldRingMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.72,
    });
    this.shieldRing = new THREE.Mesh(shieldRingGeo, shieldRingMat);
    this.shieldBubble.add(this.shieldRing);
    this.auraGroup.add(this.shieldBubble);

    // Magnet aura rings
    this.magnetAura = new THREE.Group();
    this.magnetAura.position.y = 1.0;
    const magMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
    });
    const magRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.045, 6, 26), magMat);
    const magRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.04, 6, 24), magMat);
    magRing2.rotation.x = Math.PI * 0.5;
    this.magnetAura.add(magRing1, magRing2);
    this.magnetAura.visible = false;
    this.auraGroup.add(this.magnetAura);

    // Sprint jet cone
    const coneGeo = new THREE.ConeGeometry(1.3, 3.2, 16, 1, true);
    coneGeo.rotateZ(-Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.sprintCone = new THREE.Mesh(coneGeo, coneMat);
    this.sprintCone.position.set(0.55, 1.0, 0);
    this.sprintCone.visible = false;
    this.auraGroup.add(this.sprintCone);
  }

  _buildContactShadow() {
    const geo = new THREE.CircleGeometry(0.82, 18);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    this.shadowDisc = new THREE.Mesh(geo, mat);
    this.scene.add(this.shadowDisc);
  }

  setLoadout(characterId, mountId, petId) {
    this.characterDef = getCharacterById(characterId);
    this.mountDef = getMountById(mountId);
    this.petDef = getPetById(petId);
    this.mountActive = this.mountDef.id !== 'none';

    this._rebuildCharacter();
    this._rebuildMount();
    this._rebuildPet();
    this._syncMountPlacement();
  }

  setMountActive(active) {
    this.mountActive = active && this.mountDef.id !== 'none';
    this.mountHolder.visible = this.mountActive;
    this._syncMountPlacement();
  }

  _syncMountPlacement() {
    const yOff = this.mountActive ? this.mountDef.heightOffset : 0;
    this.riderHolder.position.set(this.mountActive ? -0.08 : 0, yOff, 0);
    this.mountHolder.visible = this.mountActive;
    this.shieldBubble.scale.setScalar(this.mountActive ? 1.28 : 1.0);
    this.shieldBubble.position.y = this.mountActive ? 1.35 : 1.02;
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  _rebuildCharacter() {
    this._clearGroup(this.riderHolder);
    const c = this.characterDef;

    const primaryMat = new THREE.MeshStandardMaterial({
      color: c.primaryColor,
      emissive: c.primaryColor,
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.25,
    });
    const suitMat = new THREE.MeshStandardMaterial({
      color: c.suitColor,
      roughness: 0.45,
      metalness: 0.2,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: c.accentColor,
      emissive: c.accentColor,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.55 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    const characterGroup = new THREE.Group();

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.44), primaryMat);
    torso.position.y = 1.04;
    characterGroup.add(torso);

    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
    chestCore.position.set(0.28, 1.08, 0);
    characterGroup.add(chestCore);

    // Head
    const headGroup = new THREE.Group();
    headGroup.position.set(0.04, 1.56, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.44), skinMat);
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.48), primaryMat);
    helmet.position.y = 0.14;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.42), accentMat);
    visor.position.set(0.22, 0.04, 0);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 5), accentMat);
    crest.rotation.z = 0.9;
    crest.position.set(-0.24, 0.26, 0);
    headGroup.add(head, helmet, visor, crest);
    characterGroup.add(headGroup);

    // Flowing scarf
    const scarf1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.24), accentMat);
    scarf1.position.set(-0.36, 1.32, 0);
    const scarf2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.18), primaryMat);
    scarf2.position.set(-0.42, -0.04, 0);
    scarf1.add(scarf2);
    characterGroup.add(scarf1);

    // Limbs with shoulder/hip pivots
    const makeLimb = (w, h, d, mat, shoeMat) => {
      const pivot = new THREE.Group();
      const limb = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      limb.position.y = -h * 0.46;
      pivot.add(limb);
      if (shoeMat) {
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(w * 1.45, 0.16, d * 1.1), shoeMat);
        shoe.position.set(0.08, -h + 0.06, 0);
        pivot.add(shoe);
      }
      return pivot;
    };

    const armL = makeLimb(0.18, 0.56, 0.18, whiteMat, null);
    armL.position.set(0, 1.3, 0.3);
    const armR = makeLimb(0.18, 0.56, 0.18, whiteMat, null);
    armR.position.set(0, 1.3, -0.3);

    const legL = makeLimb(0.22, 0.66, 0.2, suitMat, accentMat);
    legL.position.set(0, 0.7, 0.14);
    const legR = makeLimb(0.22, 0.66, 0.2, suitMat, accentMat);
    legR.position.set(0, 0.7, -0.14);

    characterGroup.add(armL, armR, legL, legR);
    this.riderHolder.add(characterGroup);

    this.parts = { characterGroup, headGroup, scarf1, scarf2, armL, armR, legL, legR };
  }

  _rebuildMount() {
    this._clearGroup(this.mountHolder);
    this.mountParts = {};
    if (this.mountDef.id === 'none') return;

    const m = this.mountDef;
    const primaryMat = new THREE.MeshStandardMaterial({
      color: m.primaryColor,
      roughness: 0.3,
      metalness: 0.35,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: m.accentColor,
      emissive: m.accentColor,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: m.darkColor,
      roughness: 0.45,
      metalness: 0.4,
    });

    const mountGroup = new THREE.Group();

    // Main body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 0.72), primaryMat);
    body.position.y = 0.78;
    mountGroup.add(body);

    // Saddle
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.64), darkMat);
    saddle.position.set(-0.08, 1.12, 0);
    mountGroup.add(saddle);

    // Neck & Head
    const headPivot = new THREE.Group();
    headPivot.position.set(0.86, 1.02, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.48), primaryMat);
    head.position.set(0.18, 0.14, 0);
    const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.5), accentMat);
    eyeVisor.position.set(0.4, 0.2, 0);
    headPivot.add(head, eyeVisor);

    if (m.id === 'lion') {
      // Glowing Cyber Mane
      const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), accentMat);
      mane.position.set(-0.04, 0.12, 0);
      headPivot.add(mane);
    } else if (m.id === 'pegasus') {
      // Horn + Wings
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 6), accentMat);
      horn.rotation.z = -0.6;
      horn.position.set(0.42, 0.42, 0);
      headPivot.add(horn);

      const wingGeo = new THREE.BoxGeometry(0.95, 0.1, 1.15);
      const wingL = new THREE.Group();
      wingL.position.set(0.1, 1.02, 0.36);
      const wingLMesh = new THREE.Mesh(wingGeo, accentMat);
      wingLMesh.position.set(-0.2, 0.12, 0.52);
      wingL.add(wingLMesh);

      const wingR = new THREE.Group();
      wingR.position.set(0.1, 1.02, -0.36);
      const wingRMesh = new THREE.Mesh(wingGeo, accentMat);
      wingRMesh.position.set(-0.2, 0.12, -0.52);
      wingR.add(wingRMesh);

      mountGroup.add(wingL, wingR);
      this.mountParts.wingL = wingL;
      this.mountParts.wingR = wingR;
    }
    mountGroup.add(headPivot);

    // Tail
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.16), accentMat);
    tail.position.set(-1.05, 0.92, 0);
    tail.rotation.z = 0.35;
    mountGroup.add(tail);

    // 4 Articulated Legs
    const makeMountLeg = (x, z) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.56, z);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.2), darkMat);
      leg.position.y = -0.26;
      const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.22), accentMat);
      hoof.position.y = -0.54;
      pivot.add(leg, hoof);
      return pivot;
    };

    const legFL = makeMountLeg(0.56, 0.26);
    const legFR = makeMountLeg(0.56, -0.26);
    const legBL = makeMountLeg(-0.56, 0.26);
    const legBR = makeMountLeg(-0.56, -0.26);
    mountGroup.add(legFL, legFR, legBL, legBR);

    this.mountHolder.add(mountGroup);
    this.mountParts.mountGroup = mountGroup;
    this.mountParts.headPivot = headPivot;
    this.mountParts.tail = tail;
    this.mountParts.legs = [legFL, legFR, legBL, legBR];
  }

  _rebuildPet() {
    this._clearGroup(this.petRoot);
    const p = this.petDef;
    const coreMat = new THREE.MeshStandardMaterial({
      color: p.color,
      emissive: p.color,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: p.accent,
      emissive: p.accent,
      emissiveIntensity: 0.75,
      roughness: 0.18,
    });

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.045, 6, 20), accentMat);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eye.position.set(0.24, 0.04, 0);

    this.petRoot.add(core, ring, eye);
    this.petParts = { core, ring };
  }

  triggerDoubleJumpFlip() {
    this.isFlipping = true;
    this.flipAngle = 0;
  }

  update(dt, state) {
    const {
      x,
      y,
      vy,
      speed,
      grounded,
      ducking,
      sprinting,
      hasShield,
      hasMagnet,
      invulnTimer,
      groundY,
      inWarp,
      time,
    } = state;

    this.root.position.set(x, y, 0);

    // Invulnerability blink feedback
    if (invulnTimer > 0) {
      this.bodyPivot.visible = Math.floor(invulnTimer * 18) % 2 === 0;
    } else {
      this.bodyPivot.visible = true;
    }

    // Contact shadow anchored to ground beneath player
    if (groundY !== null && y - groundY < 9.5) {
      this.shadowDisc.visible = true;
      this.shadowDisc.position.set(x, groundY + 0.03, 0);
      const heightRatio = Math.max(0.25, 1 - (y - groundY) * 0.09);
      this.shadowDisc.scale.setScalar((this.mountActive ? 1.35 : 0.95) * heightRatio);
    } else {
      this.shadowDisc.visible = false;
    }

    // Ducking squash / slide tilt
    const targetScaleY = ducking ? 0.56 : 1.0;
    const targetScaleX = ducking ? 1.18 : 1.0;
    this.bodyPivot.scale.y = THREE.MathUtils.lerp(this.bodyPivot.scale.y, targetScaleY, Math.min(1, dt * 18));
    this.bodyPivot.scale.x = THREE.MathUtils.lerp(this.bodyPivot.scale.x, targetScaleX, Math.min(1, dt * 18));

    // Double jump spin
    if (this.isFlipping) {
      this.flipAngle -= dt * Math.PI * 4.4;
      if (this.flipAngle <= -Math.PI * 2 || grounded) {
        this.flipAngle = 0;
        this.isFlipping = false;
      }
    }

    const forwardLean = inWarp
      ? -0.26
      : sprinting
        ? -0.28
        : ducking
          ? 0.24
          : grounded
            ? -0.14
            : THREE.MathUtils.clamp(vy * -0.018, -0.25, 0.22);

    this.bodyPivot.rotation.z = this.isFlipping ? this.flipAngle : THREE.MathUtils.lerp(this.bodyPivot.rotation.z, forwardLean, Math.min(1, dt * 14));

    // Articulated run cycle
    this.runCycle += dt * (speed * 0.95);
    const swing = grounded && !ducking ? Math.sin(this.runCycle) : 0;

    if (this.parts.legL) {
      if (this.mountActive) {
        // Seated riding pose
        this.parts.legL.rotation.z = 0.55;
        this.parts.legR.rotation.z = 0.55;
        this.parts.armL.rotation.z = 0.65 + Math.sin(this.runCycle) * 0.1;
        this.parts.armR.rotation.z = 0.65 - Math.sin(this.runCycle) * 0.1;
        this.parts.characterGroup.position.y = Math.abs(Math.sin(this.runCycle)) * 0.08;
      } else if (ducking) {
        this.parts.legL.rotation.z = 0.95;
        this.parts.legR.rotation.z = -0.6;
        this.parts.armL.rotation.z = -0.7;
        this.parts.armR.rotation.z = -0.5;
        this.parts.characterGroup.position.y = -0.1;
      } else if (!grounded) {
        this.parts.legL.rotation.z = 0.5;
        this.parts.legR.rotation.z = -0.45;
        this.parts.armL.rotation.z = 0.85;
        this.parts.armR.rotation.z = -0.65;
        this.parts.characterGroup.position.y = 0;
      } else {
        this.parts.legL.rotation.z = swing * 0.95;
        this.parts.legR.rotation.z = -swing * 0.95;
        this.parts.armL.rotation.z = -swing * 0.85;
        this.parts.armR.rotation.z = swing * 0.85;
        this.parts.characterGroup.position.y = Math.abs(Math.cos(this.runCycle)) * 0.12;
      }

      // Scarf flutter
      this.parts.scarf1.rotation.z = Math.sin(time * 16) * 0.18 + (sprinting ? 0.18 : 0);
      this.parts.scarf2.rotation.z = Math.cos(time * 19) * 0.24;
    }

    // Mount gallop & wing flap
    if (this.mountActive && this.mountParts.legs) {
      const [fl, fr, bl, br] = this.mountParts.legs;
      const g = grounded ? Math.sin(this.runCycle * 1.1) : 0.65;
      const g2 = grounded ? Math.sin(this.runCycle * 1.1 + 0.55) : -0.65;
      fl.rotation.z = g * 0.85;
      fr.rotation.z = g2 * 0.85;
      bl.rotation.z = -g2 * 0.85;
      br.rotation.z = -g * 0.85;
      this.mountParts.headPivot.rotation.z = Math.sin(this.runCycle) * 0.08;
      this.mountParts.tail.rotation.z = 0.35 + Math.sin(time * 14) * 0.2;

      if (this.mountParts.wingL) {
        const flapRate = grounded ? 8 : 16;
        const flapAmp = grounded ? 0.35 : 0.72;
        const angle = Math.sin(time * flapRate) * flapAmp;
        this.mountParts.wingL.rotation.x = angle;
        this.mountParts.wingR.rotation.x = -angle;
      }
    }

    // Pet companion smooth follow
    const petTargetX = x - 1.75;
    const petTargetY = y + (this.mountActive ? 2.55 : 1.95) + Math.sin(time * 4.5) * 0.26;
    const petTargetZ = -0.75 + Math.cos(time * 3.1) * 0.22;
    this.petRoot.position.x = THREE.MathUtils.lerp(this.petRoot.position.x, petTargetX, Math.min(1, dt * 10));
    this.petRoot.position.y = THREE.MathUtils.lerp(this.petRoot.position.y, petTargetY, Math.min(1, dt * 8));
    this.petRoot.position.z = THREE.MathUtils.lerp(this.petRoot.position.z, petTargetZ, Math.min(1, dt * 8));
    if (this.petParts.ring) {
      this.petParts.core.rotation.y += dt * 2.8;
      this.petParts.ring.rotation.x += dt * 3.4;
      this.petParts.ring.rotation.y += dt * 2.1;
    }

    // Power-up Auras
    this.shieldBubble.visible = hasShield;
    if (hasShield) {
      this.shieldRing.rotation.y += dt * 2.8;
      this.shieldRing.rotation.x += dt * 1.9;
      const pulse = 1 + Math.sin(time * 7) * 0.04;
      this.shieldBubble.scale.setScalar((this.mountActive ? 1.28 : 1.0) * pulse);
    }

    this.magnetAura.visible = hasMagnet;
    if (hasMagnet) {
      this.magnetAura.rotation.y += dt * 4.5;
      this.magnetAura.rotation.z -= dt * 3.2;
    }

    this.sprintCone.visible = sprinting || inWarp;
    if (this.sprintCone.visible) {
      this.sprintCone.rotation.x += dt * 12;
      this.sprintCone.material.color.setHex(inWarp ? 0x22d3ee : 0xf97316);
      const s = 0.94 + Math.sin(time * 28) * 0.08;
      this.sprintCone.scale.set(1, s, s);
    }
  }
}
