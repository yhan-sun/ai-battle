import * as THREE from 'three';

const MAX_PARTICLES = 420;

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.cursor = 0;

    const geo = new THREE.OctahedronGeometry(0.18, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      this.particles.push({
        alive: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        age: 0,
        life: 0.5,
        size: 1,
        spin: 0,
      });
      this._dummy.position.set(0, -999, 0);
      this._dummy.scale.setScalar(0.0001);
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
      this.mesh.setColorAt(i, this._color.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    scene.add(this.mesh);
  }

  emit({
    x,
    y,
    z = 0,
    count = 8,
    color = 0xfacc15,
    speedMin = 2,
    speedMax = 7,
    upBias = 2,
    gravity = -16,
    life = 0.55,
    size = 1.0,
    spreadZ = 1.6,
  }) {
    for (let i = 0; i < count; i += 1) {
      const p = this.particles[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;

      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);

      p.alive = true;
      p.x = x + (Math.random() - 0.5) * 0.35;
      p.y = y + (Math.random() - 0.5) * 0.35;
      p.z = z + (Math.random() - 0.5) * 0.45;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd * 0.8 + upBias;
      p.vz = (Math.random() - 0.5) * spreadZ * 2;
      p.gravity = gravity;
      p.age = 0;
      p.life = life * (0.75 + Math.random() * 0.5);
      p.size = size * (0.7 + Math.random() * 0.65);
      p.spin = (Math.random() - 0.5) * 14;

      this._color.setHex(color);
      this.mesh.setColorAt(this.cursor === 0 ? MAX_PARTICLES - 1 : this.cursor - 1, this._color);
    }
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  emitRing({ x, y, z = 0, count = 14, color = 0x67e8f9, radius = 0.4, speed = 4.2, life = 0.38, size = 0.9 }) {
    for (let i = 0; i < count; i += 1) {
      const idx = this.cursor;
      const p = this.particles[idx];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;

      const angle = (i / count) * Math.PI * 2;
      p.alive = true;
      p.x = x + Math.cos(angle) * radius;
      p.y = y;
      p.z = z + Math.sin(angle) * radius;
      p.vx = Math.cos(angle) * speed;
      p.vy = -0.8;
      p.vz = Math.sin(angle) * speed;
      p.gravity = -3;
      p.age = 0;
      p.life = life;
      p.size = size;
      p.spin = 8;

      this._color.setHex(color);
      this.mesh.setColorAt(idx, this._color);
    }
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  clear() {
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      this.particles[i].alive = false;
      this._dummy.position.set(0, -999, 0);
      this._dummy.scale.setScalar(0.0001);
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      const p = this.particles[i];
      if (!p.alive) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        this._dummy.position.set(0, -999, 0);
        this._dummy.scale.setScalar(0.0001);
        this._dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }

      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const ratio = 1 - p.age / p.life;
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(p.age * p.spin, p.age * p.spin * 0.7, 0);
      this._dummy.scale.setScalar(Math.max(0.001, p.size * ratio));
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
