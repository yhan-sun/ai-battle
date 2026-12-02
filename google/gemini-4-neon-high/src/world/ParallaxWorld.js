import * as THREE from 'three';
import { BIOMES, BONUS_PALETTES } from '../core/Config.js';

export class ParallaxWorld {
  constructor(scene) {
    this.scene = scene;
    this.mode = 'normal'; // 'normal' | 'super' | 'warp'
    this.currentBiomeIndex = 0;

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.15);
    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    this.sunLight.position.set(14, 24, 18);
    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    this.rimLight.position.set(-14, 8, -14);
    scene.add(this.hemiLight, this.sunLight, this.rimLight);

    this.fog = new THREE.FogExp2(BIOMES[0].fogColor, 0.011);
    scene.fog = this.fog;

    this._buildSkyBackdrop();
    this._buildNormalParallax();
    this._buildSuperWorld();
    this._buildWarpTunnel();

    this.setSceneMode('normal', 0);
  }

  _buildSkyBackdrop() {
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 4;
    this.skyCanvas.height = 256;
    this.skyCtx = this.skyCanvas.getContext('2d');
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = this.skyTex;

    this._topColor = new THREE.Color(BIOMES[0].skyTop);
    this._horizonColor = new THREE.Color(BIOMES[0].skyHorizon);
    this._targetTop = new THREE.Color(BIOMES[0].skyTop);
    this._targetHorizon = new THREE.Color(BIOMES[0].skyHorizon);
    this._targetFog = new THREE.Color(BIOMES[0].fogColor);
    this._lastGradientKey = '';
    this._paintSkyGradient();
  }

  _paintSkyGradient() {
    const key = `${this._topColor.getHexString()}_${this._horizonColor.getHexString()}`;
    if (key === this._lastGradientKey) return;
    this._lastGradientKey = key;
    const grad = this.skyCtx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, `#${this._topColor.getHexString()}`);
    grad.addColorStop(0.68, `#${this._horizonColor.getHexString()}`);
    grad.addColorStop(1, `#${this._horizonColor.clone().multiplyScalar(0.85).getHexString()}`);
    this.skyCtx.fillStyle = grad;
    this.skyCtx.fillRect(0, 0, 4, 256);
    this.skyTex.needsUpdate = true;
  }

  _buildNormalParallax() {
    this.normalGroup = new THREE.Group();
    this.scene.add(this.normalGroup);

    // Layer 1: Distant mountains / skyline silhouettes
    this.farProps = [];
    const peakGeo = new THREE.ConeGeometry(7.5, 16, 5);
    const towerGeo = new THREE.BoxGeometry(4.2, 18, 4.2);
    const farMatSky = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.9, flatShading: true });
    const farMatCity = new THREE.MeshStandardMaterial({ color: 0x312e81, emissive: 0x1e1b4b, emissiveIntensity: 0.4, roughness: 0.6 });
    const farMatCave = new THREE.MeshStandardMaterial({ color: 0x581c87, emissive: 0x7e22ce, emissiveIntensity: 0.35, roughness: 0.4 });
    this.farMats = [farMatSky, farMatCity, farMatCave];

    for (let i = 0; i < 14; i += 1) {
      const holder = new THREE.Group();
      const peak = new THREE.Mesh(peakGeo, farMatSky);
      peak.scale.set(0.7 + (i % 3) * 0.35, 0.75 + ((i * 7) % 5) * 0.2, 0.8);
      peak.name = 'peak';

      const tower = new THREE.Mesh(towerGeo, farMatCity);
      tower.scale.set(0.8 + (i % 2) * 0.4, 0.65 + ((i * 5) % 4) * 0.25, 0.9);
      tower.name = 'tower';
      tower.visible = false;

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(4.8, 0), farMatCave);
      crystal.scale.set(0.65, 2.3 + (i % 3) * 0.45, 0.65);
      crystal.name = 'crystal';
      crystal.visible = false;

      holder.add(peak, tower, crystal);
      holder.position.set(-40 + i * 16, -2.5, -24 - (i % 3) * 6);
      this.normalGroup.add(holder);
      this.farProps.push({ node: holder, parallax: 0.22, span: 224 });
    }

    // Layer 2: Mid floating islands & clouds
    this.midProps = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, transparent: true, opacity: 0.88 });
    const islandTopMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.6 });
    const islandRockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });

    for (let i = 0; i < 12; i += 1) {
      const node = new THREE.Group();
      if (i % 2 === 0) {
        // Stylized 3D Cloud
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), cloudMat);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), cloudMat);
        c2.position.set(1.5, -0.2, 0);
        const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), cloudMat);
        c3.position.set(-1.4, -0.25, 0);
        node.add(c1, c2, c3);
        node.position.set(-30 + i * 15, 7.5 + (i % 4) * 2.2, -13 - (i % 3) * 3);
      } else {
        // Floating Sky Island
        const rock = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.8, 6), islandRockMat);
        rock.rotation.x = Math.PI;
        const grass = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.2, 0.55, 6), islandTopMat);
        grass.position.y = 2.0;
        node.add(rock, grass);
        node.position.set(-30 + i * 15, 3.2 + (i % 3) * 2.4, -14 - (i % 2) * 4);
      }
      this.normalGroup.add(node);
      this.midProps.push({ node, parallax: 0.45, span: 180, baseY: node.position.y, phase: i });
    }

    // Underground glowing ceiling arches (only visible in underground biome)
    this.caveCeilingGroup = new THREE.Group();
    const archMat = new THREE.MeshStandardMaterial({
      color: 0x312e81,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.45,
      roughness: 0.5,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.9,
    });
    this.caveArches = [];
    for (let i = 0; i < 10; i += 1) {
      const arch = new THREE.Group();
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 12), archMat);
      beam.position.y = 11.2;
      const stal = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.6, 5), gemMat);
      stal.rotation.x = Math.PI;
      stal.position.set(0, 9.2, -3.5);
      arch.add(beam, stal);
      arch.position.set(-20 + i * 14, 0, -2);
      this.caveCeilingGroup.add(arch);
      this.caveArches.push({ node: arch, parallax: 0.72, span: 140 });
    }
    this.caveCeilingGroup.visible = false;
    this.normalGroup.add(this.caveCeilingGroup);
  }

  _buildSuperWorld() {
    this.superGroup = new THREE.Group();
    this.superGroup.visible = false;
    this.scene.add(this.superGroup);

    // Giant Radiant Sun Halo behind runner
    this.sunRings = [];
    const ringMat1 = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.5 });
    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.42 });
    const ringMat3 = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 });
    [
      { r: 11, mat: ringMat1, speed: 0.4 },
      { r: 14.5, mat: ringMat2, speed: -0.3 },
      { r: 18, mat: ringMat3, speed: 0.22 },
    ].forEach((cfg) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, 0.32, 10, 48), cfg.mat);
      ring.position.set(12, 4, -22);
      this.superGroup.add(ring);
      this.sunRings.push({ mesh: ring, speed: cfg.speed });
    });

    // Golden Pillars & Fluffy Cloud Sanctuary banks
    this.superProps = [];
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.65,
      roughness: 0.2,
    });
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef3c7, emissiveIntensity: 0.25, roughness: 0.5 });

    for (let i = 0; i < 14; i += 1) {
      const node = new THREE.Group();
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 10), cloudMat);
      cloud.scale.set(1.6, 0.75, 1.1);
      node.add(cloud);

      if (i % 2 === 0) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 12, 10), goldMat);
        pillar.position.y = 5.5;
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), goldMat);
        cap.position.y = 12.2;
        node.add(pillar, cap);
      }

      node.position.set(-25 + i * 13, -1.5 + (i % 3) * 1.4, -10 - (i % 3) * 4);
      this.superGroup.add(node);
      this.superProps.push({ node, parallax: 0.52, span: 182 });
    }
  }

  _buildWarpTunnel() {
    this.warpGroup = new THREE.Group();
    this.warpGroup.visible = false;
    this.scene.add(this.warpGroup);

    // 26 Huge Glowing 3D Octagonal Tunnel Rings surrounding the entire running track!
    this.warpRings = [];
    const ringGeo = new THREE.TorusGeometry(9.6, 0.26, 8, 8);
    ringGeo.rotateY(Math.PI / 2);

    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });
    const pinkMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });
    const violetMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const mats = [cyanMat, pinkMat, violetMat];

    for (let i = 0; i < 24; i += 1) {
      const ring = new THREE.Mesh(ringGeo, mats[i % mats.length]);
      ring.position.set(-18 + i * 5.2, 3.2, 0);
      ring.rotation.x = i * 0.22;
      this.warpGroup.add(ring);
      this.warpRings.push({ mesh: ring, span: 24 * 5.2 });
    }

    // Longitudinal Energy Guide Beams & Hyper-speed Star Streaks
    this.warpBeams = [];
    const beamGeo = new THREE.BoxGeometry(10, 0.14, 0.14);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    const beamPinkMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });

    for (let i = 0; i < 28; i += 1) {
      const angle = (i / 28) * Math.PI * 2;
      const radius = 6.2 + (i % 3) * 1.4;
      const beam = new THREE.Mesh(beamGeo, i % 2 === 0 ? beamMat : beamPinkMat);
      beam.position.set(-20 + (i * 7) % 110, 3.2 + Math.sin(angle) * radius, Math.cos(angle) * radius);
      this.warpGroup.add(beam);
      this.warpBeams.push({ mesh: beam, speedMult: 1.8 + (i % 4) * 0.45, span: 120 });
    }
  }

  setSceneMode(mode, biomeIndex = this.currentBiomeIndex, anchorX = 0) {
    this.mode = mode;
    this.currentBiomeIndex = biomeIndex;

    this.normalGroup.visible = mode === 'normal';
    this.superGroup.visible = mode === 'super';
    this.warpGroup.visible = mode === 'warp';

    this._reanchorProps(mode, anchorX);

    if (mode === 'super') {
      const p = BONUS_PALETTES.super;
      this._targetTop.setHex(p.skyTop);
      this._targetHorizon.setHex(p.skyHorizon);
      this._targetFog.setHex(p.fogColor);
      this.fog.density = 0.0085;
      this.hemiLight.color.setHex(p.ambientColor);
      this.sunLight.color.setHex(p.sunColor);
      this.sunLight.intensity = 1.6;
    } else if (mode === 'warp') {
      const p = BONUS_PALETTES.warp;
      this._targetTop.setHex(p.skyTop);
      this._targetHorizon.setHex(p.skyHorizon);
      this._targetFog.setHex(p.fogColor);
      this.fog.density = 0.015;
      this.hemiLight.color.setHex(p.ambientColor);
      this.sunLight.color.setHex(p.sunColor);
      this.sunLight.intensity = 1.5;
    } else {
      this.applyBiome(biomeIndex);
    }
  }

  _reanchorProps(mode, anchorX) {
    if (mode === 'normal') {
      this.farProps.forEach((item, i) => {
        item.node.position.x = anchorX - 40 + i * 16;
      });
      this.midProps.forEach((item, i) => {
        item.node.position.x = anchorX - 30 + i * 15;
      });
      this.caveArches.forEach((item, i) => {
        item.node.position.x = anchorX - 20 + i * 14;
      });
    } else if (mode === 'super') {
      this.superProps.forEach((item, i) => {
        item.node.position.x = anchorX - 25 + i * 13;
      });
    } else if (mode === 'warp') {
      this.warpRings.forEach((item, i) => {
        item.mesh.position.x = anchorX - 18 + i * 5.2;
      });
      this.warpBeams.forEach((item, i) => {
        item.mesh.position.x = anchorX - 20 + ((i * 7) % 110);
      });
    }
  }

  applyBiome(biomeIndex) {
    this.currentBiomeIndex = biomeIndex % BIOMES.length;
    const b = BIOMES[this.currentBiomeIndex];
    this._targetTop.setHex(b.skyTop);
    this._targetHorizon.setHex(b.skyHorizon);
    this._targetFog.setHex(b.fogColor);
    this.fog.density = b.id === 'underground' ? 0.014 : 0.0105;
    this.hemiLight.color.setHex(b.ambientColor);
    this.sunLight.color.setHex(b.sunColor);
    this.sunLight.intensity = b.id === 'underground' ? 1.15 : 1.38;

    this.caveCeilingGroup.visible = b.id === 'underground';
    for (const item of this.farProps) {
      item.node.getObjectByName('peak').visible = b.id === 'skyline';
      item.node.getObjectByName('tower').visible = b.id === 'overpass';
      item.node.getObjectByName('crystal').visible = b.id === 'underground';
    }
  }

  update(dt, playerX, speed, time) {
    // Smooth sky & fog color interpolation
    const lerpFactor = Math.min(1, dt * 3.5);
    this._topColor.lerp(this._targetTop, lerpFactor);
    this._horizonColor.lerp(this._targetHorizon, lerpFactor);
    this.fog.color.lerp(this._targetFog, lerpFactor);
    this._paintSkyGradient();

    // Keep directional sun tracking runner X
    this.sunLight.position.set(playerX + 14, 24, 18);
    this.sunLight.target.position.set(playerX + 4, 0, 0);
    this.sunLight.target.updateMatrixWorld();

    if (this.mode === 'normal') {
      for (const item of this.farProps) {
        item.node.position.x += speed * (1 - item.parallax) * dt;
        if (item.node.position.x < playerX - 65) {
          item.node.position.x += item.span;
        }
      }
      for (const item of this.midProps) {
        item.node.position.x += speed * (1 - item.parallax) * dt;
        item.node.position.y = item.baseY + Math.sin(time * 1.4 + item.phase) * 0.45;
        if (item.node.position.x < playerX - 50) {
          item.node.position.x += item.span;
        }
      }
      if (this.caveCeilingGroup.visible) {
        for (const item of this.caveArches) {
          item.node.position.x += speed * (1 - item.parallax) * dt;
          if (item.node.position.x < playerX - 40) {
            item.node.position.x += item.span;
          }
        }
      }
    } else if (this.mode === 'super') {
      for (const ring of this.sunRings) {
        ring.mesh.position.x = playerX + 10;
        ring.mesh.rotation.z += dt * ring.speed;
      }
      for (const item of this.superProps) {
        item.node.position.x += speed * (1 - item.parallax) * dt;
        if (item.node.position.x < playerX - 45) {
          item.node.position.x += item.span;
        }
      }
    } else if (this.mode === 'warp') {
      for (const item of this.warpRings) {
        item.mesh.rotation.x += dt * 1.1;
        if (item.mesh.position.x < playerX - 24) {
          item.mesh.position.x += item.span;
        }
      }
      for (const item of this.warpBeams) {
        item.mesh.position.x -= speed * item.speedMult * dt;
        if (item.mesh.position.x < playerX - 26) {
          item.mesh.position.x += item.span;
        }
      }
    }
  }
}
