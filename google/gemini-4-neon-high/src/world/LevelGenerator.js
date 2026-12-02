import { BIOMES } from '../core/Config.js';

export class LevelGenerator {
  constructor(worldGroup, assets) {
    this.worldGroup = worldGroup;
    this.assets = assets;
    this.reset();
  }

  reset() {
    this.clearAll();
    this.cursorX = -10;
    this.lastY = 0;
    this.chunkCount = 0;
    this.chunksSinceWarp = 0;
    this.chunksSincePowerup = 0;
    this.lastPattern = '';
  }

  clearAll() {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.platforms = [];
    this.coins = [];
    this.obstacles = [];
    this.monsters = [];
    this.powerups = [];
    this.springs = [];
    this.missiles = [];
  }

  spawnSafeRunway(startX, y = 0, width = 34, style = 'skyline') {
    this.cursorX = startX;
    this.lastY = y;
    this._addPlatform(startX, y, width, 6, style, false);

    // Friendly introductory coin arc
    this._addCoinLine(startX + 10, y + 1.15, 7, 1.5, 'coin');
    this.cursorX = startX + width;
  }

  ensureAhead(playerX, speed, mode, biomeIndex) {
    const horizon = playerX + Math.max(76, speed * 3.1);
    while (this.cursorX < horizon) {
      if (mode === 'super') {
        this._spawnSuperChunk();
      } else if (mode === 'warp') {
        this._spawnWarpChunk();
      } else {
        this._spawnNormalChunk(speed, biomeIndex);
      }
    }
  }

  pruneBehind(cutoffX) {
    const pruneList = (list) => {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        const item = list[i];
        const rightEdge = item.x + (item.width || 1);
        if (item.removed || rightEdge < cutoffX) {
          if (item.mesh && item.mesh.parent) {
            item.mesh.parent.remove(item.mesh);
          }
          list.splice(i, 1);
        }
      }
    };

    pruneList(this.platforms);
    pruneList(this.coins);
    pruneList(this.obstacles);
    pruneList(this.monsters);
    pruneList(this.powerups);
    pruneList(this.springs);
    pruneList(this.missiles);
  }

  _addPlatform(x, topY, width, thickness, style, isFloating = false) {
    const mesh = this.assets.createPlatformMesh(width, thickness, style, isFloating);
    mesh.position.set(x + width * 0.5, topY, 0);
    this.worldGroup.add(mesh);

    const plat = {
      x,
      width,
      topY,
      thickness,
      isFloating,
      mesh,
      removed: false,
    };
    this.platforms.push(plat);
    return plat;
  }

  _addCoin(x, y, variant = 'coin') {
    const mesh = this.assets.createCoinMesh(variant);
    mesh.position.set(x, y, 0);
    this.worldGroup.add(mesh);
    const item = {
      x,
      y,
      baseY: y,
      variant,
      radius: variant === 'giant' || variant === 'prism' ? 0.78 : 0.56,
      collected: false,
      magnetized: false,
      mesh,
      removed: false,
    };
    this.coins.push(item);
    return item;
  }

  _addCoinLine(startX, y, count, spacing = 1.45, variant = 'coin') {
    for (let i = 0; i < count; i += 1) {
      this._addCoin(startX + i * spacing, y, variant);
    }
  }

  _addCoinArc(centerX, baseY, spanX, peakH, count = 7, variant = 'coin') {
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0 : i / (count - 1);
      const u = (t - 0.5) * 2;
      const x = centerX + u * (spanX * 0.5);
      const y = baseY + (1 - u * u) * peakH;
      this._addCoin(x, y, i === Math.floor(count / 2) && variant === 'coin_star' ? 'giant' : variant === 'coin_star' ? 'coin' : variant);
    }
  }

  _addGroundBarrier(x, groundY, width = 1.15, height = 1.32) {
    const mesh = this.assets.createGroundBarrier(width, height);
    mesh.position.set(x, groundY, 0);
    this.worldGroup.add(mesh);
    this.obstacles.push({
      type: 'ground',
      x,
      y: groundY,
      width,
      height,
      minX: x - width * 0.44,
      maxX: x + width * 0.44,
      minY: groundY,
      maxY: groundY + height * 0.88,
      mesh,
      removed: false,
    });
  }

  _addOverheadBarrier(x, groundY, width = 2.7, clearance = 1.38, beamHeight = 1.35) {
    const mesh = this.assets.createOverheadBarrier(width, clearance, beamHeight);
    mesh.position.set(x, groundY, 0);
    this.worldGroup.add(mesh);
    this.obstacles.push({
      type: 'overhead',
      x,
      y: groundY,
      width,
      height: beamHeight,
      minX: x - width * 0.45,
      maxX: x + width * 0.45,
      minY: groundY + clearance,
      maxY: groundY + clearance + beamHeight,
      mesh,
      removed: false,
    });
  }

  _addMonster(x, groundY, kind = 'slime', patrolRange = 1.6) {
    const mesh = this.assets.createMonsterMesh(kind);
    const y = kind === 'drone' ? groundY + 2.35 : groundY;
    mesh.position.set(x, y, 0);
    this.worldGroup.add(mesh);
    this.monsters.push({
      kind,
      x,
      y,
      originX: x,
      baseY: y,
      patrolRange,
      patrolDir: -1,
      patrolSpeed: kind === 'crab' ? 2.4 : kind === 'drone' ? 1.8 : 1.5,
      radiusX: kind === 'crab' ? 0.72 : 0.62,
      height: kind === 'drone' ? 0.96 : 0.95,
      alive: true,
      phase: Math.random() * Math.PI * 2,
      mesh,
      removed: false,
    });
  }

  _addSpring(x, groundY) {
    const mesh = this.assets.createSpringMesh();
    mesh.position.set(x, groundY, 0);
    this.worldGroup.add(mesh);
    this.springs.push({
      x,
      y: groundY,
      width: 1.5,
      triggered: false,
      bounceAnim: 0,
      mesh,
      removed: false,
    });
  }

  _addPowerup(x, y, kind) {
    const mesh = this.assets.createPowerupMesh(kind);
    mesh.position.set(x, y, 0);
    this.worldGroup.add(mesh);
    this.powerups.push({
      kind,
      x,
      y,
      baseY: y,
      radius: kind === 'warp_portal' ? 1.5 : 0.86,
      collected: false,
      mesh,
      removed: false,
    });
  }

  spawnMissile(spawnX, y, speed) {
    const mesh = this.assets.createMissileMesh();
    mesh.position.set(spawnX, y, 0);
    this.worldGroup.add(mesh);
    this.missiles.push({
      x: spawnX,
      y,
      speed,
      radiusX: 0.9,
      radiusY: 0.34,
      mesh,
      removed: false,
    });
  }

  _safeGap(speed) {
    // Kinematic guarantee: always comfortably clearable with a single jump
    const minG = 3.2;
    const maxG = Math.min(7.8, speed * 0.44);
    return minG + Math.random() * Math.max(0.8, maxG - minG);
  }

  _safeReactionSpacing(speed) {
    return Math.max(8.8, speed * 0.56);
  }

  _pickRandomPowerup() {
    const pool = ['sprint', 'magnet', 'shield', 'bonus_orb'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  _spawnNormalChunk(speed, biomeIndex) {
    const style = BIOMES[biomeIndex % BIOMES.length].id;
    this.chunkCount += 1;
    this.chunksSinceWarp += 1;
    this.chunksSincePowerup += 1;

    // Guarantee periodic Warp Portal (first appears early around chunk 3 so players experience Warp Bonus reliably)
    const forceWarp =
      this.chunkCount === 3 ||
      (this.chunksSinceWarp >= 5 && Math.random() < 0.6) ||
      this.chunksSinceWarp >= 6;

    const patterns =
      style === 'underground'
        ? ['duck_corridor', 'stomp_chain', 'split_tiers', 'flat_rhythm']
        : ['flat_rhythm', 'duck_corridor', 'stomp_chain', 'split_tiers', 'sky_stepping'];

    let pattern = forceWarp ? 'warp_approach' : patterns[Math.floor(Math.random() * patterns.length)];
    if (pattern === this.lastPattern && !forceWarp) {
      pattern = patterns[(patterns.indexOf(pattern) + 1) % patterns.length];
    }
    this.lastPattern = pattern;

    const gap = this.chunkCount === 1 ? 0 : this._safeGap(speed);
    const startX = this.cursorX + gap;

    // Elevation step strictly clamped within comfortable single-jump reach
    let nextY = this.lastY;
    if (gap > 0) {
      const delta = (Math.random() - 0.46) * 2.8;
      nextY = Math.max(-1.2, Math.min(3.4, this.lastY + Math.max(-2.2, Math.min(1.9, delta))));
    }

    // Guiding coin arc over gap
    if (gap > 2.5) {
      const midX = this.cursorX + gap * 0.5;
      const baseArcY = Math.max(this.lastY, nextY) + 1.0;
      this._addCoinArc(midX, baseArcY, gap * 0.72, 2.0, 5, 'coin');
    }

    const spacing = this._safeReactionSpacing(speed);

    if (pattern === 'warp_approach') {
      const width = 28;
      this._addPlatform(startX, nextY, width, 6, style, false);
      // Guiding arrow coins leading directly into a glowing Warp Portal!
      this._addCoinLine(startX + 4, nextY + 1.2, 5, 1.5, 'coin');
      this._addPowerup(startX + 14.5, nextY + 2.3, 'warp_portal');
      // High bonus route if player jumps over portal
      this._addPlatform(startX + 18, nextY + 3.0, 8, 1.1, style, true);
      this._addCoinLine(startX + 19.5, nextY + 4.1, 4, 1.5, 'giant');
      this.chunksSinceWarp = 0;
      this.cursorX = startX + width;
      this.lastY = nextY;
      return;
    }

    if (pattern === 'flat_rhythm') {
      const width = Math.max(26, spacing * 2.6 + 8);
      this._addPlatform(startX, nextY, width, 6, style, false);

      const h1 = startX + 6.5;
      const h2 = h1 + spacing;
      this._addGroundBarrier(h1, nextY, 1.2, 1.3);
      this._addCoinArc(h1, nextY + 1.35, 5.2, 2.25, 5, 'coin_star');

      if (h2 < startX + width - 4.5) {
        if (Math.random() < 0.5) {
          this._addMonster(h2, nextY, 'slime', 1.4);
          this._addCoinArc(h2, nextY + 2.2, 4.4, 1.6, 5, 'coin');
        } else {
          this._addGroundBarrier(h2, nextY, 1.35, 1.35);
          this._addCoinArc(h2, nextY + 1.35, 5.4, 2.3, 5, 'coin');
        }
      }

      if (this.chunksSincePowerup >= 2) {
        this._addPowerup(startX + width - 4, nextY + 2.1, this._pickRandomPowerup());
        this.chunksSincePowerup = 0;
      }

      this.cursorX = startX + width;
      this.lastY = nextY;
      return;
    }

    if (pattern === 'duck_corridor') {
      const width = Math.max(28, spacing * 2.5 + 9);
      this._addPlatform(startX, nextY, width, 6, style, false);

      const o1 = startX + 7.2;
      this._addOverheadBarrier(o1, nextY, 3.0, 1.38, 1.35);
      // Low coin line shows player to slide!
      this._addCoinLine(o1 - 2.6, nextY + 0.62, 6, 1.15, 'coin');

      const o2 = o1 + spacing + 1.2;
      if (o2 < startX + width - 5.2) {
        if (Math.random() < 0.55) {
          this._addGroundBarrier(o2, nextY, 1.15, 1.28);
          this._addCoinArc(o2, nextY + 1.4, 4.8, 2.1, 5, 'coin_star');
        } else {
          this._addOverheadBarrier(o2, nextY, 3.2, 1.38, 1.35);
          this._addCoinLine(o2 - 2.4, nextY + 0.62, 5, 1.2, 'coin');
        }
      }

      this.cursorX = startX + width;
      this.lastY = nextY;
      return;
    }

    if (pattern === 'stomp_chain') {
      const width = 32;
      this._addPlatform(startX, nextY, width, 6, style, false);

      this._addMonster(startX + 7.5, nextY, 'slime', 1.2);
      this._addMonster(startX + 14.5, nextY, 'drone', 1.4);
      this._addMonster(startX + 22.5, nextY, 'crab', 1.5);

      // Reward high coin path above monsters for chain stomping!
      this._addCoinArc(startX + 11.2, nextY + 3.2, 5.5, 1.8, 5, 'coin_star');
      this._addCoinArc(startX + 18.8, nextY + 3.6, 5.5, 1.7, 5, 'coin_star');
      if (this.chunksSincePowerup >= 2) {
        this._addPowerup(startX + 27, nextY + 3.2, this._pickRandomPowerup());
        this.chunksSincePowerup = 0;
      }

      this.cursorX = startX + width;
      this.lastY = nextY;
      return;
    }

    if (pattern === 'split_tiers') {
      const width = 34;
      // Safe continuous lower deck
      this._addPlatform(startX, nextY, width, 6, style, false);
      // Spring pad launches onto upper treasure deck!
      this._addSpring(startX + 5.0, nextY);

      const upperY = nextY + 3.8;
      this._addPlatform(startX + 9.5, upperY, 18, 1.05, style, true);
      this._addCoinLine(startX + 11.2, upperY + 1.15, 9, 1.55, 'coin');
      this._addCoin(startX + 18.5, upperY + 2.45, 'giant');
      this._addPowerup(startX + 24.5, upperY + 1.5, this._pickRandomPowerup());
      this.chunksSincePowerup = 0;

      // Lower deck has a single clearable obstacle + patrol slime
      this._addOverheadBarrier(startX + 14, nextY, 2.8, 1.38, 1.2);
      this._addCoinLine(startX + 11.5, nextY + 0.62, 5, 1.2, 'coin');
      this._addMonster(startX + 24, nextY, 'slime', 1.5);

      this.cursorX = startX + width;
      this.lastY = nextY;
      return;
    }

    // sky_stepping: Floating sky-island chain across scenic chasm
    let localX = startX;
    let localY = nextY;
    for (let i = 0; i < 3; i += 1) {
      const islandW = 7.5 + Math.random() * 2.5;
      this._addPlatform(localX, localY, islandW, 1.2, style, true);
      this._addCoinLine(localX + 1.4, localY + 1.1, 4, 1.45, i === 1 ? 'giant' : 'coin');
      if (i === 1 && Math.random() < 0.5) {
        this._addMonster(localX + islandW * 0.55, localY, 'drone', 1.0);
      }
      const stepGap = this._safeGap(speed) * 0.85;
      if (i < 2) {
        const nextIslandY = Math.max(0.2, Math.min(3.8, localY + (Math.random() - 0.45) * 2.2));
        this._addCoinArc(localX + islandW + stepGap * 0.5, Math.max(localY, nextIslandY) + 1.0, stepGap * 0.7, 1.7, 3, 'coin');
        localX += islandW + stepGap;
        localY = nextIslandY;
      } else {
        localX += islandW;
      }
    }
    this.cursorX = localX;
    this.lastY = localY;
  }

  _spawnSuperChunk() {
    // Continuous safe golden cloud bridge — ZERO lethal pits, pure high-density choreographed coin arrays!
    const width = 26;
    const startX = this.cursorX;
    this._addPlatform(startX, 0, width, 4.5, 'super', false);

    // Upper cloud walkway
    this._addPlatform(startX + 6, 4.2, 13, 0.9, 'super', true);
    this._addSpring(startX + 3.2, 0);

    const formation = this.chunkCount % 4;
    this.chunkCount += 1;

    if (formation === 0) {
      // Sine wave ribbons + star apexes
      for (let i = 0; i < 14; i += 1) {
        const x = startX + 2 + i * 1.6;
        const y1 = 1.4 + Math.sin(i * 0.65) * 1.1;
        const y2 = 5.4 + Math.cos(i * 0.65) * 0.9;
        this._addCoin(x, y1, i % 4 === 0 ? 'giant' : 'coin');
        this._addCoin(x, y2, i % 3 === 0 ? 'prism' : 'coin');
      }
    } else if (formation === 1) {
      // Diamond matrix
      const cx = startX + 12.5;
      const cy = 3.2;
      for (let r = -2; r <= 2; r += 1) {
        const span = 2 - Math.abs(r);
        for (let c = -span; c <= span; c += 1) {
          const isCenter = r === 0 && c === 0;
          this._addCoin(cx + c * 1.65, cy + r * 1.15, isCenter ? 'prism' : Math.abs(c) === span ? 'giant' : 'coin');
        }
      }
      this._addCoinLine(startX + 3, 1.1, 12, 1.65, 'coin');
    } else if (formation === 2) {
      // Heart / Crown Cloud Array
      const offsets = [
        [-3, 3.6], [-2, 4.7], [-1, 4.7], [0, 3.8], [1, 4.7], [2, 4.7], [3, 3.6],
        [-2.5, 2.5], [2.5, 2.5], [-1.5, 1.6], [1.5, 1.6], [0, 0.9],
      ];
      for (const [ox, oy] of offsets) {
        this._addCoin(startX + 13 + ox * 1.65, oy + 0.8, oy > 4.4 ? 'giant' : 'coin');
      }
      this._addCoin(startX + 13, 3.6, 'prism');
    } else {
      // Triple Rainbow Parallel Lanes
      this._addCoinLine(startX + 2.5, 1.1, 13, 1.6, 'coin');
      this._addCoinLine(startX + 4.5, 3.0, 10, 1.75, 'giant');
      this._addCoinLine(startX + 6.5, 5.4, 8, 1.6, 'prism');
    }

    this.cursorX = startX + width;
    this.lastY = 0;
  }

  _spawnWarpChunk() {
    // High-speed 3D Cyber-Warp Tunnel track: continuous energy rail + elevated hover rail + smashable Chrono Drones
    const width = 32;
    const startX = this.cursorX;
    this._addPlatform(startX, 0, width, 1.4, 'warp', true);

    // Alternating upper holographic warp rails
    const highRailY = this.chunkCount % 2 === 0 ? 3.5 : 4.2;
    this._addPlatform(startX + 6, highRailY, 18, 0.85, 'warp', true);
    this.chunkCount += 1;

    // Blazing warp orb streams on both tiers
    for (let i = 0; i < 12; i += 1) {
      const x = startX + 2.5 + i * 2.2;
      const waveY = 1.2 + Math.abs(Math.sin(i * 0.55)) * 1.4;
      this._addCoin(x, waveY, i % 4 === 0 ? 'prism' : 'warp_orb');
    }
    for (let i = 0; i < 8; i += 1) {
      this._addCoin(startX + 7.5 + i * 2.0, highRailY + 1.2, i % 2 === 0 ? 'prism' : 'warp_orb');
    }

    // Chrono drones inside the warp tunnel that shatter for mega combo bursts on contact/stomp!
    this._addMonster(startX + 14, 0, 'drone', 1.2);
    this._addMonster(startX + 24, highRailY - 1.2, 'drone', 1.0);

    this.cursorX = startX + width;
    this.lastY = 0;
  }
}
