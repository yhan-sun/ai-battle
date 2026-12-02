import * as THREE from 'three';
import {
  BIOMES,
  GAME_STATES,
  PHYSICS,
  SCORING,
  getCharacterById,
  getMountById,
  getPetById,
} from './Config.js';
import { StateMachine } from './StateMachine.js';
import { AssetFactory } from '../systems/AssetFactory.js';
import { ParticleSystem } from '../systems/ParticleSystem.js';
import { CameraRig } from '../systems/CameraRig.js';
import { PlayerRig } from '../entities/PlayerRig.js';
import { ParallaxWorld } from '../world/ParallaxWorld.js';
import { LevelGenerator } from '../world/LevelGenerator.js';

export class GameEngine {
  constructor({ container, storage, input, audio, ui }) {
    this.container = container;
    this.storage = storage;
    this.input = input;
    this.audio = audio;
    this.ui = ui;

    this.fsm = new StateMachine(GAME_STATES.MENU);
    this.time = 0;
    this.lastFrameTime = 0;
    this.rafId = null;

    this._initRenderer();
    this._initScene();
    this._bindEvents();

    this._resetRunState();
    this._setupMenuPreview();
    this.ui.syncAll(this.getSnapshot());
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(
      50,
      (this.container.clientWidth || window.innerWidth) / Math.max(1, this.container.clientHeight || window.innerHeight),
      0.1,
      240,
    );
    this.cameraRig = new CameraRig(this.camera);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.assets = new AssetFactory();
    this.parallax = new ParallaxWorld(this.scene);
    this.particles = new ParticleSystem(this.scene);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.level = new LevelGenerator(this.worldGroup, this.assets);

    this.playerRig = new PlayerRig(this.scene);
  }

  _bindEvents() {
    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);

    this.fsm.onChange((next, prev) => {
      this._onStateChanged(next, prev);
    });
  }

  _setupMenuPreview() {
    this.level.reset();
    this.level.spawnSafeRunway(-12, 0, 120, 'skyline');
    this.parallax.setSceneMode('normal', 0);
    this.applyLoadout();
    this.player.x = 0;
    this.player.y = 0;
    this.player.vy = 0;
    this.player.grounded = true;
    this.audio.setBgmMode('none');
  }

  applyLoadout() {
    const { selectedCharacter, selectedMount, selectedPet } = this.storage.data;
    this.characterDef = getCharacterById(selectedCharacter);
    this.mountDef = getMountById(selectedMount);
    this.petDef = getPetById(selectedPet);
    this.playerRig.setLoadout(selectedCharacter, selectedMount, selectedPet);
    this.player.mountActive = this.mountDef.id !== 'none';
  }

  _resetRunState() {
    const upgrades = this.storage.data.upgrades;
    this.characterDef = getCharacterById(this.storage.data.selectedCharacter);
    this.mountDef = getMountById(this.storage.data.selectedMount);
    this.petDef = getPetById(this.storage.data.selectedPet);

    this.player = {
      x: 0,
      y: 0,
      vy: 0,
      grounded: true,
      ducking: false,
      jumpsUsed: 0,
      coyoteTimer: 0,
      mountActive: this.mountDef.id !== 'none',
      invulnTimer: 0,
      sprintTimer: 0,
      magnetTimer: 0,
      hasShield: false,
      skillCooldown: 0,
    };

    this.run = {
      distanceMeters: 0,
      perfScore: 0,
      coins: 0,
      stomps: 0,
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      speed: PHYSICS.BASE_SPEED,
      elapsed: 0,
      biomeIndex: 0,
      superGauge: this.mountDef.startGauge || 0,
      bonusTimer: 0,
      bonusDuration: SCORING.SUPER_DURATION,
      superCount: 0,
      warpCount: 0,
      revivesUsed: 0,
      reviveCountdown: 8,
      deathReason: '',
      missileTimer: 11,
      petTimer: 0,
      autoShieldTimer: 0,
      transitionTimer: 0,
      savedMainProgressX: 0,
      upgradeBonusMult: 1 + (upgrades.score || 0) * 0.08,
      upgradeGaugeMult: 1 + (upgrades.bonus || 0) * 0.1,
      upgradeMagnetExtra: (upgrades.magnet || 0) * 1.2,
      upgradeSprintExtra: (upgrades.sprint || 0) * 0.8,
      summary: null,
    };
  }

  startRun() {
    this.audio.unlock();
    this.audio.playClick();
    this.particles.clear();
    this._resetRunState();
    this.applyLoadout();

    this.level.reset();
    this.level.spawnSafeRunway(-8, 0, 34, BIOMES[0].id);
    this.level.ensureAhead(this.player.x, this.run.speed, 'normal', 0);
    this.parallax.setSceneMode('normal', 0);

    this.input.clearTransient();
    this.fsm.force(GAME_STATES.PLAYING);
    this.audio.setBgmMode('main');
    this.ui.syncAll(this.getSnapshot());
  }

  returnToMenu() {
    this.audio.playClick();
    this.particles.clear();
    this._resetRunState();
    this._setupMenuPreview();
    this.fsm.force(GAME_STATES.MENU);
    this.ui.hideTransition();
    this.ui.syncAll(this.getSnapshot());
  }

  togglePause() {
    if (this.fsm.isActiveRun()) {
      this.audio.playClick();
      this.fsm.transition(GAME_STATES.PAUSED);
    } else if (this.fsm.is(GAME_STATES.PAUSED)) {
      this.audio.playClick();
      this.fsm.transition(this.fsm.resumeTarget || GAME_STATES.PLAYING);
    }
  }

  toggleMute() {
    this.audio.unlock();
    const next = !this.storage.data.muted;
    this.storage.data.muted = next;
    this.storage.save();
    this.audio.setMuted(next);
    this.ui.syncMute(next);
  }

  confirmRevive() {
    if (!this.fsm.is(GAME_STATES.REVIVE_PROMPT)) return;
    const cost = SCORING.REVIVE_COSTS[this.run.revivesUsed] ?? 150;
    if (cost > 0 && !this.storage.spendCoins(cost)) {
      this.ui.spawnFloatingText('金币不足！', 50, 40, 'warn');
      return;
    }

    this.run.revivesUsed += 1;
    this.audio.playRevive();

    // Clear hazards near player and ensure guaranteed safe platform beneath player
    const rescueX = this.player.x;
    this.level.reset();
    this.level.spawnSafeRunway(rescueX - 6, 0, 38, BIOMES[this.run.biomeIndex].id);
    this.level.ensureAhead(rescueX, this.run.speed, 'normal', this.run.biomeIndex);

    this.player.y = 1.2;
    this.player.vy = 2;
    this.player.grounded = false;
    this.player.jumpsUsed = 0;
    this.player.invulnTimer = 3.2;
    this.player.hasShield = true;

    this.particles.emitRing({ x: this.player.x, y: 1.4, color: 0x34d399, count: 22, speed: 6.5, size: 1.2 });
    this.cameraRig.addShake(0.35);
    this.ui.spawnFloatingText('复活成功！无敌护航', 50, 36, 'cyan');

    this.input.clearTransient();
    this.fsm.transition(GAME_STATES.PLAYING);
    this.audio.setBgmMode('main');
  }

  skipRevive() {
    if (!this.fsm.is(GAME_STATES.REVIVE_PROMPT)) return;
    this._finalizeGameOver();
  }

  _onStateChanged(next) {
    if (next === GAME_STATES.PAUSED) {
      this.audio.setBgmMode('none');
    } else if (next === GAME_STATES.PLAYING) {
      this.audio.setBgmMode('main');
    } else if (next === GAME_STATES.SUPER_BONUS) {
      this.audio.setBgmMode('super');
    } else if (next === GAME_STATES.WARP_BONUS) {
      this.audio.setBgmMode('warp');
    } else if (next === GAME_STATES.REVIVE_PROMPT || next === GAME_STATES.GAME_OVER) {
      this.audio.setBgmMode('none');
    }
    this.ui.syncAll(this.getSnapshot());
  }

  start() {
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  update(dt) {
    this.time += dt;
    this.input.update(dt);
    this.fsm.update(dt);
    this.audio.update(dt);

    if (this.input.consumeMute()) {
      this.toggleMute();
    }

    const state = this.fsm.current;

    if (state === GAME_STATES.MENU) {
      if (this.input.consumeConfirm()) {
        this.startRun();
        return;
      }
      this._updateMenu(dt);
      return;
    }

    if (this.input.consumePause()) {
      if (this.fsm.isActiveRun() || state === GAME_STATES.PAUSED) {
        this.togglePause();
        return;
      }
      if (state === GAME_STATES.REVIVE_PROMPT) {
        this.skipRevive();
        return;
      }
    }

    if (state === GAME_STATES.PAUSED) {
      return;
    }

    if (state === GAME_STATES.REVIVE_PROMPT) {
      this.run.reviveCountdown -= dt;
      if (this.input.consumeRevive()) {
        this.confirmRevive();
        return;
      }
      if (this.run.reviveCountdown <= 0) {
        this._finalizeGameOver();
        return;
      }
      this.particles.update(dt);
      this.ui.updateReviveCountdown(this.run.reviveCountdown);
      return;
    }

    if (state === GAME_STATES.GAME_OVER) {
      if (this.input.consumeConfirm()) {
        this.startRun();
        return;
      }
      this.particles.update(dt);
      return;
    }

    if (this.fsm.isTransitioning()) {
      this._updateTransition(dt);
      return;
    }

    // Active run: PLAYING, SUPER_BONUS, or WARP_BONUS
    this._updateActiveRun(dt);
  }

  _updateMenu(dt) {
    this.player.x += 5.5 * dt;
    if (this.player.x > 48) {
      this.player.x = 0;
    }
    this.parallax.update(dt, this.player.x, 5.5, this.time);
    this.playerRig.update(dt, {
      x: this.player.x,
      y: 0,
      vy: 0,
      speed: 13.5,
      grounded: true,
      ducking: false,
      sprinting: false,
      hasShield: false,
      hasMagnet: false,
      invulnTimer: 0,
      groundY: 0,
      inWarp: false,
      time: this.time,
    });
    this.cameraRig.update(dt, {
      playerX: this.player.x,
      playerY: 0,
      speed: 13.5,
      mode: 'normal',
      isMenu: true,
      sprinting: false,
      time: this.time,
    });
  }

  _beginSuperBonusTransition() {
    this.audio.playSuperEnter();
    this.run.savedMainProgressX = this.player.x;
    this.run.transitionTimer = 0.95;
    this.run.superCount += 1;
    this.cameraRig.addShake(0.42);
    this.ui.showTransition('SUPER BONUS · x3 表现分', '云端金殿 · 超级奖励', '疯狂收集云端金币阵列！', 'super');
    this.fsm.transition(GAME_STATES.TRANSITION_TO_SUPER);
  }

  _beginWarpBonusTransition() {
    this.audio.playWarpEnter();
    this.run.savedMainProgressX = this.player.x;
    this.run.transitionTimer = 0.9;
    this.run.warpCount += 1;
    this.cameraRig.addShake(0.5);
    this.ui.showTransition('HYPER WARP · x4 表现分', '时空虫洞 · 极速穿越', '全速穿越虫洞轨道，粉碎时空浮蜂！', 'warp');
    this.fsm.transition(GAME_STATES.TRANSITION_TO_WARP);
  }

  _updateTransition(dt) {
    this.run.transitionTimer -= dt;
    this.particles.update(dt);

    const state = this.fsm.current;
    // Dramatic ascent/warp motion during transition
    this.player.x += this.run.speed * 0.7 * dt;
    if (state === GAME_STATES.TRANSITION_TO_SUPER) {
      this.player.y += 14 * dt;
    } else if (state === GAME_STATES.TRANSITION_FROM_SUPER) {
      this.player.y = THREE.MathUtils.lerp(this.player.y, 1.5, dt * 4);
    }

    this.playerRig.update(dt, {
      x: this.player.x,
      y: this.player.y,
      vy: 6,
      speed: this.run.speed,
      grounded: false,
      ducking: false,
      sprinting: true,
      hasShield: this.player.hasShield,
      hasMagnet: this.player.magnetTimer > 0,
      invulnTimer: 0,
      groundY: null,
      inWarp: state === GAME_STATES.TRANSITION_TO_WARP,
      time: this.time,
    });

    const previewMode =
      state === GAME_STATES.TRANSITION_TO_SUPER
        ? 'super'
        : state === GAME_STATES.TRANSITION_TO_WARP
          ? 'warp'
          : 'normal';

    this.cameraRig.update(dt, {
      playerX: this.player.x,
      playerY: this.player.y,
      speed: this.run.speed * 1.4,
      mode: previewMode,
      isMenu: false,
      sprinting: true,
      time: this.time,
    });

    if (this.run.transitionTimer > 0) return;

    this.ui.hideTransition();

    if (state === GAME_STATES.TRANSITION_TO_SUPER) {
      // Swap into true Super Bonus Cloud Vault scene
      this.level.reset();
      this.parallax.setSceneMode('super', this.run.biomeIndex, 0);
      this.player.x = 0;
      this.player.y = 1.6;
      this.player.vy = 0;
      this.player.grounded = false;
      this.player.jumpsUsed = 0;
      this.level.cursorX = -8;
      this.level.ensureAhead(0, this.run.speed, 'super', this.run.biomeIndex);
      this.run.bonusDuration = SCORING.SUPER_DURATION;
      this.run.bonusTimer = SCORING.SUPER_DURATION;
      this.run.superGauge = 0;
      this.fsm.transition(GAME_STATES.SUPER_BONUS);
    } else if (state === GAME_STATES.TRANSITION_TO_WARP) {
      // Swap into true 3D Hyper-Warp Tunnel scene
      this.level.reset();
      this.parallax.setSceneMode('warp', this.run.biomeIndex, 0);
      this.player.x = 0;
      this.player.y = 1.4;
      this.player.vy = 0;
      this.player.grounded = false;
      this.player.jumpsUsed = 0;
      this.level.cursorX = -8;
      this.level.ensureAhead(0, this.run.speed * PHYSICS.WARP_SPEED_MULT, 'warp', this.run.biomeIndex);
      this.run.bonusDuration = SCORING.WARP_DURATION;
      this.run.bonusTimer = SCORING.WARP_DURATION;
      this.fsm.transition(GAME_STATES.WARP_BONUS);
    } else if (state === GAME_STATES.TRANSITION_FROM_SUPER || state === GAME_STATES.TRANSITION_FROM_WARP) {
      // Return cleanly to main world on guaranteed safe landing runway + invulnerability shield
      this.level.reset();
      this.player.x = this.run.savedMainProgressX + 6;
      this.parallax.setSceneMode('normal', this.run.biomeIndex, this.player.x);
      this.player.y = 2.4;
      this.player.vy = 0;
      this.player.grounded = false;
      this.player.jumpsUsed = 0;
      this.player.invulnTimer = 2.8;
      this.level.spawnSafeRunway(this.player.x - 8, 0, 36, BIOMES[this.run.biomeIndex].id);
      this.level.ensureAhead(this.player.x, this.run.speed, 'normal', this.run.biomeIndex);
      this.ui.spawnFloatingText('安全返回主世界！', 50, 34, 'cyan');
      this.fsm.transition(GAME_STATES.PLAYING);
    }
  }

  _updateActiveRun(dt) {
    const mode = this.fsm.is(GAME_STATES.SUPER_BONUS)
      ? 'super'
      : this.fsm.is(GAME_STATES.WARP_BONUS)
        ? 'warp'
        : 'normal';

    this.run.elapsed += dt;

    // Progressive base speed increase
    if (mode === 'normal') {
      this.run.speed = Math.min(PHYSICS.MAX_SPEED, this.run.speed + PHYSICS.SPEED_RAMP_PER_SEC * dt);
    }

    // Active timers
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    if (this.player.sprintTimer > 0) this.player.sprintTimer = Math.max(0, this.player.sprintTimer - dt);
    if (this.player.magnetTimer > 0) this.player.magnetTimer = Math.max(0, this.player.magnetTimer - dt);
    if (this.player.skillCooldown > 0) this.player.skillCooldown = Math.max(0, this.player.skillCooldown - dt);
    if (this.run.comboTimer > 0) {
      this.run.comboTimer -= dt;
      if (this.run.comboTimer <= 0) this.run.combo = 0;
    }

    // Pet passive triggers
    this._updatePetPassives(dt);

    // Character active skill input
    if (this.input.consumeSkill()) {
      this._tryActivateSkill(mode);
    }

    // Effective speed calculation
    let effectiveSpeed = this.run.speed;
    if (mode === 'super') effectiveSpeed *= PHYSICS.SUPER_SPEED_MULT;
    else if (mode === 'warp') effectiveSpeed *= PHYSICS.WARP_SPEED_MULT;
    if (this.player.sprintTimer > 0) effectiveSpeed *= PHYSICS.SPRINT_SPEED_MULT;

    // Advance player X and distance
    const dx = effectiveSpeed * dt;
    this.player.x += dx;
    this.run.distanceMeters += dx * 0.55;

    // Biome progression every 420m in main world
    if (mode === 'normal') {
      const targetBiome = Math.floor(this.run.distanceMeters / 420) % BIOMES.length;
      if (targetBiome !== this.run.biomeIndex) {
        this.run.biomeIndex = targetBiome;
        this.parallax.applyBiome(targetBiome);
        this.ui.spawnFloatingText(`进入区域：${BIOMES[targetBiome].name}`, 50, 26, 'cyan');
      }
    }

    // Bonus mode countdown & exit trigger
    if (mode === 'super' || mode === 'warp') {
      this.run.bonusTimer -= dt;
      if (this.run.bonusTimer <= 0) {
        this.audio.playBonusExit();
        this.run.transitionTimer = 0.72;
        if (mode === 'super') {
          this.ui.showTransition('BONUS COMPLETE', '超级奖励结束', '正在返回主赛道并展开护航...', 'return');
          this.fsm.transition(GAME_STATES.TRANSITION_FROM_SUPER);
        } else {
          this.ui.showTransition('WARP COMPLETE', '时空穿越结束', '脱离虫洞，安全着陆中...', 'return');
          this.fsm.transition(GAME_STATES.TRANSITION_FROM_WARP);
        }
        return;
      }
    }

    // Vertical movement, Jump / Double / Triple Jump, Slide & Fast-Fall
    this._updatePlayerPhysics(dt, mode, effectiveSpeed);

    // Ensure infinite map ahead & prune behind
    this.level.ensureAhead(this.player.x, effectiveSpeed, mode, this.run.biomeIndex);
    this.level.pruneBehind(this.player.x - 24);

    // Periodic incoming missile hazard in main world after 180m
    if (mode === 'normal' && this.run.distanceMeters > 160) {
      this.run.missileTimer -= dt;
      if (this.run.missileTimer <= 0) {
        this.run.missileTimer = Math.max(6.2, 12.5 - this.run.distanceMeters * 0.0025) + Math.random() * 4;
        const laneY = this.player.y + (Math.random() < 0.5 ? 1.05 : 2.35);
        this.level.spawnMissile(this.player.x + 42, laneY, effectiveSpeed * 0.62 + 12);
        this.audio.playWarning();
        this.ui.showMissileWarning(laneY);
      }
    }

    // Animate & collide world entities
    this._updateWorldEntities(dt, mode, effectiveSpeed);

    // Check Super Bonus full trigger (only in normal mode)
    if (mode === 'normal' && this.run.superGauge >= SCORING.SUPER_GAUGE_MAX) {
      this._beginSuperBonusTransition();
      return;
    }

    // Check pit fall death (only lethal in normal mode; bonus modes bounce safely!)
    if (this.player.y < PHYSICS.KILL_Y) {
      if (mode === 'normal') {
        this._handleFatalEvent('跌入深渊断崖');
        return;
      }
      this.player.y = 1.6;
      this.player.vy = 14;
    }

    // Trail particles
    if (this.player.sprintTimer > 0 || mode === 'warp') {
      this.particles.emit({
        x: this.player.x - 0.7,
        y: this.player.y + 0.9,
        count: 2,
        color: mode === 'warp' ? 0x22d3ee : 0xf97316,
        speedMin: 1,
        speedMax: 4,
        upBias: 0.2,
        gravity: 0,
        life: 0.24,
        size: 0.75,
      });
    } else if (this.player.grounded && this.player.ducking && Math.random() < 0.45) {
      this.particles.emit({
        x: this.player.x - 0.5,
        y: this.player.y + 0.12,
        count: 1,
        color: 0xfde047,
        speedMin: 1,
        speedMax: 3,
        upBias: 1.5,
        gravity: -10,
        life: 0.22,
        size: 0.55,
      });
    }

    // Update visuals
    const groundBelow = this._findGroundSurfaceBelow(this.player.x, this.player.y + 0.4);
    this.particles.update(dt);
    this.parallax.update(dt, this.player.x, effectiveSpeed, this.time);
    this.playerRig.update(dt, {
      x: this.player.x,
      y: this.player.y,
      vy: this.player.vy,
      speed: effectiveSpeed,
      grounded: this.player.grounded,
      ducking: this.player.ducking,
      sprinting: this.player.sprintTimer > 0,
      hasShield: this.player.hasShield,
      hasMagnet: this.player.magnetTimer > 0 || mode === 'super',
      invulnTimer: this.player.invulnTimer,
      groundY: groundBelow,
      inWarp: mode === 'warp',
      time: this.time,
    });

    this.cameraRig.update(dt, {
      playerX: this.player.x,
      playerY: this.player.y,
      speed: effectiveSpeed,
      mode,
      isMenu: false,
      sprinting: this.player.sprintTimer > 0,
      time: this.time,
    });

    this.ui.updateHud(this.getSnapshot());
  }

  _updatePetPassives(dt) {
    if (this.petDef.id === 'wisp') {
      this.run.petTimer += dt;
      if (this.run.petTimer >= this.petDef.pulseInterval) {
        this.run.petTimer = 0;
        // Pull nearby coins with sparkle burst
        for (const c of this.level.coins) {
          if (!c.collected && Math.hypot(c.x - this.player.x, c.y - this.player.y) < 12) {
            c.magnetized = true;
          }
        }
        this.particles.emitRing({
          x: this.player.x - 1.4,
          y: this.player.y + 2.0,
          color: 0x38bdf8,
          count: 10,
          speed: 3.8,
          size: 0.7,
        });
      }
    } else if (this.petDef.id === 'aegis') {
      if (!this.player.hasShield) {
        this.run.autoShieldTimer += dt;
        if (this.run.autoShieldTimer >= this.petDef.autoShieldInterval) {
          this.run.autoShieldTimer = 0;
          this.player.hasShield = true;
          this.audio.playPowerup();
          this.ui.spawnFloatingText('护盾机偶：自动充能护盾！', 50, 32, 'green');
        }
      }
    }
  }

  _tryActivateSkill(mode) {
    if (this.player.skillCooldown > 0) return;
    this.player.skillCooldown = this.characterDef.cooldown;
    this.audio.playSkill();
    this.cameraRig.addShake(0.45);

    if (this.characterDef.skillType === 'star_dash') {
      this.player.sprintTimer = Math.max(this.player.sprintTimer, 3.2 + this.run.upgradeSprintExtra * 0.4);
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 3.6);
      this._convertNearbyHazardsToCoins(34, 'giant');
      this.ui.spawnFloatingText('极速星冲！障碍化金', 50, 30, 'gold');
    } else {
      // Gravity Nova
      this._convertNearbyHazardsToCoins(42, 'prism');
      this.player.magnetTimer = Math.max(this.player.magnetTimer, 5.2 + this.run.upgradeMagnetExtra * 0.5);
      this.player.hasShield = true;
      this.ui.spawnFloatingText('引力星爆！全屏化晶 + 护盾', 50, 30, 'cyan');
    }

    this.particles.emitRing({
      x: this.player.x,
      y: this.player.y + 1.0,
      color: this.characterDef.primaryColor,
      count: 24,
      speed: 7.5,
      size: 1.25,
    });

    if (mode === 'normal') {
      this._addSuperGauge(10);
    }
  }

  _convertNearbyHazardsToCoins(rangeX, coinVariant = 'giant') {
    for (const obs of this.level.obstacles) {
      if (!obs.removed && obs.x >= this.player.x - 2 && obs.x <= this.player.x + rangeX) {
        obs.removed = true;
        if (obs.mesh && obs.mesh.parent) obs.mesh.parent.remove(obs.mesh);
        this.level._addCoin(obs.x, obs.minY + 1.0, coinVariant);
        this.particles.emit({ x: obs.x, y: obs.minY + 1.0, count: 10, color: 0xfacc15, speedMax: 7 });
      }
    }
    for (const m of this.level.monsters) {
      if (m.alive && !m.removed && m.x >= this.player.x - 2 && m.x <= this.player.x + rangeX) {
        m.alive = false;
        m.removed = true;
        if (m.mesh && m.mesh.parent) m.mesh.parent.remove(m.mesh);
        this.level._addCoin(m.x, m.y + 1.0, 'prism');
        this.particles.emit({ x: m.x, y: m.y + 0.8, count: 12, color: 0xf472b6, speedMax: 8 });
      }
    }
    for (const mis of this.level.missiles) {
      if (!mis.removed && mis.x >= this.player.x - 2 && mis.x <= this.player.x + rangeX) {
        mis.removed = true;
        if (mis.mesh && mis.mesh.parent) mis.mesh.parent.remove(mis.mesh);
        this.level._addCoin(mis.x, mis.y, 'prism');
      }
    }
  }

  _updatePlayerPhysics(dt, mode, effectiveSpeed) {
    const prevY = this.player.y;
    const maxJumps = 2 + (this.player.mountActive ? this.mountDef.extraJumps : 0);

    if (this.player.grounded) {
      this.player.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      this.player.coyoteTimer = Math.max(0, this.player.coyoteTimer - dt);
    }

    // Handle Jump / Double Jump / Triple Jump
    if (this.input.consumeJump()) {
      if (this.player.grounded || this.player.coyoteTimer > 0) {
        this.player.vy = PHYSICS.JUMP_VELOCITY;
        this.player.grounded = false;
        this.player.coyoteTimer = 0;
        this.player.jumpsUsed = 1;
        this.player.ducking = false;
        this.audio.playJump(1);
        this.particles.emit({ x: this.player.x, y: this.player.y + 0.1, count: 7, color: 0xe0f2fe, speedMax: 4.5, upBias: 1.4, life: 0.3 });
      } else if (this.player.jumpsUsed < maxJumps) {
        this.player.jumpsUsed += 1;
        this.player.vy = this.player.jumpsUsed === 2 ? PHYSICS.DOUBLE_JUMP_VELOCITY : PHYSICS.TRIPLE_JUMP_VELOCITY;
        this.player.ducking = false;
        this.playerRig.triggerDoubleJumpFlip();
        this.audio.playJump(this.player.jumpsUsed);
        this.particles.emitRing({
          x: this.player.x,
          y: this.player.y + 0.15,
          color: this.player.jumpsUsed === 3 ? 0x38bdf8 : 0xfef08a,
          count: 14,
          speed: 4.8,
          size: 0.85,
        });
      }
    }

    // Handle Duck / Slide & Air Fast-Fall Slam
    const duckJustPressed = this.input.consumeDuckJustPressed();
    if (this.input.duckHeld) {
      if (this.player.grounded) {
        if (!this.player.ducking) {
          this.audio.playSlide();
        }
        this.player.ducking = true;
      } else if (duckJustPressed && this.player.vy > PHYSICS.FAST_FALL_VELOCITY * 0.65) {
        this.player.vy = PHYSICS.FAST_FALL_VELOCITY;
        this.player.ducking = true;
        this.audio.playSlide();
      }
    } else {
      this.player.ducking = false;
    }

    // Gravity (buoyant in Super Bonus, snappy in main world; Sprint air-runs smoothly over pits!)
    const gravity = mode === 'super' ? PHYSICS.SUPER_GRAVITY : PHYSICS.GRAVITY;
    this.player.vy += gravity * dt;

    // Sprint safely hovers over pits instead of dropping into abyss
    if (this.player.sprintTimer > 0 && this.player.y < 0 && this.player.vy < 0) {
      this.player.y = 0;
      this.player.vy = 0;
      this.player.grounded = true;
      this.player.jumpsUsed = 0;
    }

    this.player.y += this.player.vy * dt;

    // One-way platform landing resolution (allows jumping UP through floating upper platforms!)
    let landedY = null;
    if (this.player.vy <= 0) {
      for (const plat of this.level.platforms) {
        if (this.player.x + 0.36 >= plat.x && this.player.x - 0.36 <= plat.x + plat.width) {
          if (prevY >= plat.topY - 0.28 && this.player.y <= plat.topY + 0.08) {
            if (landedY === null || plat.topY > landedY) {
              landedY = plat.topY;
            }
          }
        }
      }
    }

    if (landedY !== null) {
      const wasAirborne = !this.player.grounded;
      this.player.y = landedY;
      this.player.vy = 0;
      this.player.grounded = true;
      this.player.jumpsUsed = 0;
      if (wasAirborne) {
        this.particles.emit({
          x: this.player.x,
          y: landedY + 0.08,
          count: 5,
          color: 0xf8fafc,
          speedMin: 1,
          speedMax: 3.2,
          upBias: 1.0,
          life: 0.24,
          size: 0.6,
        });
      }
    } else {
      this.player.grounded = false;
    }

    // Prevent flying out of top ceiling in Warp Tunnel
    if (mode === 'warp' && this.player.y > 7.4) {
      this.player.y = 7.4;
      this.player.vy = Math.min(0, this.player.vy);
    }

    // Subtle speed line intensity
    this.ui.setSpeedLines(this.player.sprintTimer > 0 || mode === 'warp' || effectiveSpeed > 25);
  }

  _findGroundSurfaceBelow(x, y) {
    let best = null;
    for (const plat of this.level.platforms) {
      if (x >= plat.x - 0.3 && x <= plat.x + plat.width + 0.3 && plat.topY <= y + 0.25) {
        if (best === null || plat.topY > best) {
          best = plat.topY;
        }
      }
    }
    return best;
  }

  _getPlayerBox() {
    const h = this.player.ducking ? PHYSICS.PLAYER_DUCK_HEIGHT : PHYSICS.PLAYER_STAND_HEIGHT;
    const hw = PHYSICS.PLAYER_WIDTH * 0.5;
    return {
      minX: this.player.x - hw,
      maxX: this.player.x + hw,
      minY: this.player.y,
      maxY: this.player.y + h,
      centerY: this.player.y + h * 0.5,
    };
  }

  _modeScoreMult(mode) {
    let mult = this.run.upgradeBonusMult;
    if (!this.player.mountActive && this.mountDef.basePerfBonus) {
      mult *= this.mountDef.basePerfBonus;
    }
    if (mode === 'super') mult *= SCORING.SUPER_MULTIPLIER;
    else if (mode === 'warp') mult *= SCORING.WARP_MULTIPLIER;
    return mult;
  }

  _addPerfScore(basePoints, mode) {
    const gained = Math.round(basePoints * this._modeScoreMult(mode));
    this.run.perfScore += gained;
    return gained;
  }

  _addSuperGauge(amount) {
    if (!this.fsm.is(GAME_STATES.PLAYING)) return;
    const petMult = this.petDef.gaugeMult || 1;
    this.run.superGauge = Math.min(
      SCORING.SUPER_GAUGE_MAX,
      this.run.superGauge + amount * this.run.upgradeGaugeMult * petMult,
    );
  }

  _updateWorldEntities(dt, mode, effectiveSpeed) {
    const pBox = this._getPlayerBox();
    const magnetActive = this.player.magnetTimer > 0 || mode === 'super' || mode === 'warp';
    const magnetRadius = mode === 'super' ? 10.5 : mode === 'warp' ? 9.5 : 8.5 + (this.storage.data.upgrades.magnet || 0) * 1.1;

    // 1. Coins & Prisms
    for (const c of this.level.coins) {
      if (c.collected || c.removed) continue;
      c.mesh.rotation.y += dt * 3.2;
      c.y = c.baseY + Math.sin(this.time * 4 + c.x * 0.5) * 0.14;

      const dx = this.player.x - c.x;
      const dy = pBox.centerY - c.y;
      const dist = Math.hypot(dx, dy);

      if ((magnetActive && dist < magnetRadius) || c.magnetized) {
        c.magnetized = true;
        const pull = Math.min(1, dt * (15 + effectiveSpeed * 0.45));
        c.x += dx * pull;
        c.baseY += (pBox.centerY - c.baseY) * pull;
        c.y = c.baseY;
      }
      c.mesh.position.set(c.x, c.y, 0);

      if (dist < c.radius + 0.72) {
        c.collected = true;
        c.removed = true;
        if (c.mesh.parent) c.mesh.parent.remove(c.mesh);

        const isGiant = c.variant === 'giant' || c.variant === 'prism';
        const coinValue = c.variant === 'prism' ? 8 : c.variant === 'giant' ? 5 : 1;
        let basePerf =
          c.variant === 'prism'
            ? SCORING.PRISM_PERF
            : c.variant === 'giant'
              ? SCORING.GIANT_COIN_PERF
              : SCORING.COIN_PERF;
        if (!this.player.grounded && this.player.mountActive && this.mountDef.flightCoinBonus) {
          basePerf *= this.mountDef.flightCoinBonus;
        }

        this.run.coins += coinValue;
        this._addPerfScore(basePerf, mode);
        this._addSuperGauge(c.variant === 'prism' ? 4.2 : c.variant === 'giant' ? 3.0 : 1.15);
        this.audio.playCoin(isGiant);

        this.particles.emit({
          x: c.x,
          y: c.y,
          count: isGiant ? 10 : 4,
          color: c.variant === 'prism' ? 0xf472b6 : c.variant === 'warp_orb' ? 0x22d3ee : 0xfacc15,
          speedMin: 1.5,
          speedMax: isGiant ? 6.5 : 4.2,
          upBias: 1.5,
          gravity: -10,
          life: 0.34,
          size: isGiant ? 0.9 : 0.6,
        });
      }
    }

    // 2. Springs
    for (const sp of this.level.springs) {
      if (sp.removed) continue;
      if (sp.bounceAnim > 0) {
        sp.bounceAnim = Math.max(0, sp.bounceAnim - dt * 4);
        const top = sp.mesh.getObjectByName('springTop');
        if (top) top.position.y = 0.46 + Math.sin(sp.bounceAnim * Math.PI) * 0.42;
      }
      if (
        !sp.triggered &&
        Math.abs(this.player.x - sp.x) < 1.05 &&
        this.player.y >= sp.y - 0.3 &&
        this.player.y <= sp.y + 1.05 &&
        this.player.vy <= 2
      ) {
        sp.triggered = true;
        sp.bounceAnim = 1;
        this.player.vy = PHYSICS.SPRING_VELOCITY;
        this.player.grounded = false;
        this.player.jumpsUsed = 1;
        this.audio.playSpring();
        this.particles.emitRing({ x: sp.x, y: sp.y + 0.5, color: 0x34d399, count: 14, speed: 5 });
      }
    }

    // 3. Powerups & Warp Portals
    for (const p of this.level.powerups) {
      if (p.collected || p.removed) continue;
      p.mesh.rotation.y += dt * 2.4;
      if (p.kind === 'warp_portal') {
        p.mesh.children[0].rotation.z += dt * 2.2;
        p.mesh.children[1].rotation.z -= dt * 3.5;
      } else {
        p.y = p.baseY + Math.sin(this.time * 3.8 + p.x) * 0.22;
        p.mesh.position.y = p.y;
      }

      const dist = Math.hypot(this.player.x - p.x, pBox.centerY - p.y);
      if (dist < p.radius + 0.78) {
        p.collected = true;
        p.removed = true;
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);

        if (p.kind === 'warp_portal' && mode === 'normal') {
          this._beginWarpBonusTransition();
          return;
        }
        this._applyPowerup(p.kind);
      }
    }

    // 4. Monsters (Stompable!)
    for (const m of this.level.monsters) {
      if (!m.alive || m.removed) continue;

      // Patrol & idle animation
      m.x += m.patrolDir * m.patrolSpeed * dt;
      if (m.x < m.originX - m.patrolRange) m.patrolDir = 1;
      if (m.x > m.originX + m.patrolRange) m.patrolDir = -1;

      if (m.kind === 'drone') {
        m.y = m.baseY + Math.sin(this.time * 5.2 + m.phase) * 0.35;
        const wL = m.mesh.getObjectByName('wingL');
        const wR = m.mesh.getObjectByName('wingR');
        if (wL && wR) {
          const flap = Math.sin(this.time * 24) * 0.5;
          wL.rotation.x = flap;
          wR.rotation.x = -flap;
        }
      } else if (m.kind === 'slime') {
        const hop = Math.abs(Math.sin(this.time * 4.5 + m.phase));
        m.mesh.scale.set(1 + (1 - hop) * 0.14, 0.88 + hop * 0.22, 1 + (1 - hop) * 0.14);
      }
      m.mesh.position.set(m.x, m.y, 0);

      const mMinX = m.x - m.radiusX;
      const mMaxX = m.x + m.radiusX;
      const mMinY = m.y;
      const mMaxY = m.y + m.height;

      const overlaps =
        pBox.maxX > mMinX && pBox.minX < mMaxX && pBox.maxY > mMinY && pBox.minY < mMaxY;

      if (!overlaps) continue;

      // In Warp Tunnel or while Sprinting, player blasts right through monsters for huge bonus!
      const isStomp =
        this.player.sprintTimer > 0 ||
        mode === 'warp' ||
        (this.player.vy <= 3.5 && pBox.minY >= mMinY + m.height * 0.34);

      if (isStomp) {
        this._stompMonster(m, mode);
      } else {
        this._handleHazardCollision('撞到巡逻怪物', m);
        if (!this.fsm.isActiveRun()) return;
      }
    }

    // 5. Static Obstacles (Ground spikes & Overhead laser gates)
    for (const obs of this.level.obstacles) {
      if (obs.removed) continue;
      const overlaps =
        pBox.maxX > obs.minX && pBox.minX < obs.maxX && pBox.maxY > obs.minY && pBox.minY < obs.maxY;
      if (!overlaps) continue;

      if (this.player.sprintTimer > 0) {
        obs.removed = true;
        if (obs.mesh.parent) obs.mesh.parent.remove(obs.mesh);
        this._addPerfScore(80, mode);
        this.audio.playStomp(2);
        this.cameraRig.addShake(0.24);
        this.particles.emit({ x: obs.x, y: obs.minY + 0.8, count: 14, color: 0xf97316, speedMax: 9 });
      } else {
        this._handleHazardCollision(obs.type === 'overhead' ? '未及时下蹲撞到光栅' : '撞到地面障碍', obs);
        if (!this.fsm.isActiveRun()) return;
      }
    }

    // 6. Incoming Missiles
    for (const mis of this.level.missiles) {
      if (mis.removed) continue;
      mis.x -= mis.speed * dt;
      mis.mesh.position.set(mis.x, mis.y, 0);

      if (Math.random() < 0.6) {
        this.particles.emit({
          x: mis.x + 1.0,
          y: mis.y,
          count: 1,
          color: 0xf97316,
          speedMin: 1,
          speedMax: 3,
          upBias: 0,
          gravity: 0,
          life: 0.2,
          size: 0.55,
        });
      }

      const overlaps =
        pBox.maxX > mis.x - mis.radiusX &&
        pBox.minX < mis.x + mis.radiusX &&
        pBox.maxY > mis.y - mis.radiusY &&
        pBox.minY < mis.y + mis.radiusY;

      if (!overlaps) continue;

      if (this.player.sprintTimer > 0 || (this.player.vy < -2 && pBox.minY >= mis.y)) {
        mis.removed = true;
        if (mis.mesh.parent) mis.mesh.parent.remove(mis.mesh);
        this._addPerfScore(180, mode);
        this.audio.playStomp(3);
        this.cameraRig.addShake(0.32);
        this.particles.emit({ x: mis.x, y: mis.y, count: 16, color: 0xfacc15, speedMax: 9 });
        this.ui.spawnFloatingText('击毁导弹 +180', 52, 34, 'gold');
      } else {
        this._handleHazardCollision('被高速导弹击中', mis);
        if (!this.fsm.isActiveRun()) return;
      }
    }
  }

  _stompMonster(m, mode) {
    m.alive = false;
    m.removed = true;
    if (m.mesh.parent) m.mesh.parent.remove(m.mesh);

    this.run.stomps += 1;
    this.run.combo += 1;
    this.run.maxCombo = Math.max(this.run.maxCombo, this.run.combo);
    this.run.comboTimer = 4.2;

    if (this.player.sprintTimer <= 0 && mode !== 'warp') {
      this.player.vy = PHYSICS.STOMP_BOUNCE_VELOCITY;
      this.player.grounded = false;
      this.player.jumpsUsed = 1;
    }

    const base =
      m.kind === 'crab'
        ? SCORING.CRAB_STOMP_PERF
        : m.kind === 'drone'
          ? SCORING.DRONE_STOMP_PERF
          : SCORING.SLIME_STOMP_PERF;
    const mountMult = this.player.mountActive ? this.mountDef.stompBonus : 1.0;
    const comboMult = 1 + Math.min(this.run.combo - 1, 6) * 0.18;
    const gained = this._addPerfScore(base * mountMult * comboMult, mode);

    this._addSuperGauge(9.5);
    this.audio.playStomp(this.run.combo);
    this.cameraRig.addShake(0.28);

    // Spawn bonus prism on stomp!
    this.level._addCoin(m.x + 1.8, m.y + 1.5, 'prism');

    this.particles.emit({
      x: m.x,
      y: m.y + 0.6,
      count: 16,
      color: m.kind === 'drone' ? 0xfacc15 : 0xc084fc,
      speedMin: 2.5,
      speedMax: 8.5,
      upBias: 3,
      life: 0.45,
      size: 0.95,
    });

    // Blaze Mecha-Lion shockwave perk
    if (this.player.mountActive && this.mountDef.id === 'lion') {
      this.particles.emitRing({ x: m.x, y: m.y + 0.3, color: 0xf97316, count: 16, speed: 6.2, size: 1.0 });
    }

    this.ui.spawnFloatingText(`踩踏 +${gained}${this.run.combo > 1 ? ` x${this.run.combo}` : ''}`, 48, 38, 'gold');
  }

  _applyPowerup(kind) {
    this.audio.playPowerup();
    if (kind === 'sprint') {
      this.player.sprintTimer = Math.max(this.player.sprintTimer, 4.4 + this.run.upgradeSprintExtra);
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 4.6 + this.run.upgradeSprintExtra);
      this.ui.spawnFloatingText('冲刺加速！无敌破障', 50, 32, 'gold');
    } else if (kind === 'magnet') {
      const dur = (7.5 + this.run.upgradeMagnetExtra) * (this.petDef.magnetMult || 1);
      this.player.magnetTimer = Math.max(this.player.magnetTimer, dur);
      this.ui.spawnFloatingText('强力磁铁激活！', 50, 32, 'cyan');
    } else if (kind === 'shield') {
      this.player.hasShield = true;
      this.ui.spawnFloatingText('能量护盾展开！', 50, 32, 'green');
    } else if (kind === 'bonus_orb') {
      this._addSuperGauge(28);
      this.ui.spawnFloatingText('超级能量 +28%！', 50, 32, 'gold');
    }

    this.particles.emitRing({
      x: this.player.x,
      y: this.player.y + 1.0,
      color: kind === 'shield' ? 0x34d399 : kind === 'magnet' ? 0x38bdf8 : 0xfacc15,
      count: 16,
      speed: 5.5,
      size: 0.95,
    });
  }

  _handleHazardCollision(reason, hazardObj) {
    if (this.player.invulnTimer > 0) return;

    // Remove the collided obstacle so it doesn't double-hit
    if (hazardObj) {
      hazardObj.removed = true;
      if (hazardObj.mesh && hazardObj.mesh.parent) {
        hazardObj.mesh.parent.remove(hazardObj.mesh);
      }
    }

    // 1. Shield absorbs hit
    if (this.player.hasShield) {
      this.player.hasShield = false;
      this.player.invulnTimer = 1.8;
      this.audio.playShieldBreak();
      this.cameraRig.addShake(0.42);
      this.particles.emit({ x: this.player.x, y: this.player.y + 1.0, count: 20, color: 0x34d399, speedMax: 9 });
      this.ui.spawnFloatingText('护盾抵挡撞击！', 50, 34, 'green');
      return;
    }

    // 2. Mount absorbs 1 fatal hit (dismount rescue!)
    if (this.player.mountActive) {
      this.player.mountActive = false;
      this.playerRig.setMountActive(false);
      this.player.invulnTimer = 2.2;
      this.player.vy = 11.5;
      this.audio.playShieldBreak();
      this.cameraRig.addShake(0.5);
      this.particles.emit({ x: this.player.x, y: this.player.y + 0.9, count: 24, color: this.mountDef.primaryColor, speedMax: 9 });
      this.ui.spawnFloatingText('坐骑护主脱险！', 50, 34, 'warn');
      return;
    }

    this._handleFatalEvent(reason);
  }

  _handleFatalEvent(reason) {
    this.audio.playHit();
    this.cameraRig.addShake(0.75);
    this.ui.flashDamage();
    this.run.deathReason = reason;

    if (this.run.revivesUsed < SCORING.REVIVE_COSTS.length) {
      this.run.reviveCountdown = 8.0;
      this.fsm.transition(GAME_STATES.REVIVE_PROMPT);
    } else {
      this._finalizeGameOver();
    }
  }

  _finalizeGameOver() {
    const distanceMeters = Math.floor(this.run.distanceMeters);
    const distanceScore = distanceMeters * SCORING.DISTANCE_MULT;
    const totalScore = distanceScore + this.run.perfScore;

    const { isNewRecord } = this.storage.recordRun({
      totalScore,
      distanceMeters,
      coins: this.run.coins,
      stomps: this.run.stomps,
      characterId: this.characterDef.id,
      mountId: this.mountDef.id,
    });

    this.run.summary = {
      totalScore,
      distanceMeters,
      distanceScore,
      perfScore: this.run.perfScore,
      coins: this.run.coins,
      stomps: this.run.stomps,
      maxCombo: this.run.maxCombo,
      superCount: this.run.superCount,
      warpCount: this.run.warpCount,
      isNewRecord,
      highScore: this.storage.data.highScore,
    };

    this.fsm.force(GAME_STATES.GAME_OVER);
  }

  getSnapshot() {
    const distanceMeters = Math.floor(this.run.distanceMeters);
    const distanceScore = distanceMeters * SCORING.DISTANCE_MULT;
    const totalScore = distanceScore + this.run.perfScore;
    const mode = this.fsm.is(GAME_STATES.SUPER_BONUS)
      ? 'super'
      : this.fsm.is(GAME_STATES.WARP_BONUS)
        ? 'warp'
        : 'normal';

    return {
      state: this.fsm.current,
      mode,
      totalScore,
      distanceMeters,
      distanceScore,
      perfScore: this.run.perfScore,
      coins: this.run.coins,
      speedRatio: (this.run.speed / PHYSICS.BASE_SPEED).toFixed(1),
      biomeName:
        mode === 'super'
          ? '云端金殿 · 超级奖励'
          : mode === 'warp'
            ? '时空虫洞 · 穿越奖励'
            : BIOMES[this.run.biomeIndex].name,
      superGauge: Math.round(this.run.superGauge),
      bonusTimer: this.run.bonusTimer,
      bonusDuration: this.run.bonusDuration,
      combo: this.run.combo,
      sprintTimer: this.player.sprintTimer,
      magnetTimer: this.player.magnetTimer,
      hasShield: this.player.hasShield,
      mountActive: this.player.mountActive,
      skillCooldown: this.player.skillCooldown,
      skillMaxCooldown: this.characterDef.cooldown,
      character: this.characterDef,
      mount: this.mountDef,
      pet: this.petDef,
      revivesUsed: this.run.revivesUsed,
      reviveCost: SCORING.REVIVE_COSTS[this.run.revivesUsed] ?? 150,
      reviveCountdown: this.run.reviveCountdown,
      deathReason: this.run.deathReason,
      summary: this.run.summary,
      save: this.storage.data,
    };
  }
}
