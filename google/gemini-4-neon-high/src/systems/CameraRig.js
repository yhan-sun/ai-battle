import * as THREE from 'three';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.trauma = 0;
    this.currentFov = 50;
    this.targetFov = 50;
    this.pos = new THREE.Vector3(0, 4.6, 15.5);
    this.lookAt = new THREE.Vector3(4, 2.2, 0);
  }

  addShake(amount) {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  update(dt, { playerX, playerY, speed, mode, isMenu, sprinting, time }) {
    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    const shake = this.trauma * this.trauma;

    if (isMenu) {
      // Hero 3/4 showcase angle so character, mount & pet look great on title screen
      const targetPosX = playerX + 4.2 + Math.sin(time * 0.6) * 0.45;
      const targetPosY = playerY + 2.85;
      const targetPosZ = 9.4;
      this.pos.x = THREE.MathUtils.lerp(this.pos.x, targetPosX, Math.min(1, dt * 6));
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, targetPosY, Math.min(1, dt * 6));
      this.pos.z = THREE.MathUtils.lerp(this.pos.z, targetPosZ, Math.min(1, dt * 6));

      this.lookAt.set(playerX + 0.6, playerY + 1.35, 0);
      this.targetFov = 46;
    } else {
      const lookAhead = 5.4 + Math.min(2.6, (speed - 15) * 0.14);
      const targetPosX = playerX + lookAhead;
      const targetPosY = THREE.MathUtils.clamp(playerY * 0.52 + 3.4, 2.2, 9.8);
      const targetPosZ = mode === 'warp' ? 13.8 : mode === 'super' ? 16.4 : 15.2;

      this.pos.x = THREE.MathUtils.lerp(this.pos.x, targetPosX, Math.min(1, dt * 10));
      this.pos.y = THREE.MathUtils.lerp(this.pos.y, targetPosY, Math.min(1, dt * 6.5));
      this.pos.z = THREE.MathUtils.lerp(this.pos.z, targetPosZ, Math.min(1, dt * 5));

      const lookY = THREE.MathUtils.lerp(this.lookAt.y, Math.max(0.8, playerY * 0.45 + 1.8), Math.min(1, dt * 7));
      this.lookAt.set(playerX + lookAhead + 0.9, lookY, 0);

      this.targetFov = mode === 'warp' ? 68 : sprinting ? 59 : mode === 'super' ? 54 : 50;
    }

    this.currentFov = THREE.MathUtils.lerp(this.currentFov, this.targetFov, Math.min(1, dt * 6));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    const shakeX = (Math.random() * 2 - 1) * shake * 0.62;
    const shakeY = (Math.random() * 2 - 1) * shake * 0.62;

    this.camera.position.set(this.pos.x + shakeX, this.pos.y + shakeY, this.pos.z);
    this.camera.lookAt(this.lookAt);

    // Subtle speed roll in Warp tunnel
    if (mode === 'warp' && !isMenu) {
      this.camera.rotation.z += Math.sin(time * 2.2) * 0.025;
    }
  }
}
