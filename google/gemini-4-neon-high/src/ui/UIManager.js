import { CHARACTERS, GAME_STATES, MOUNTS, PETS, UPGRADES } from '../core/Config.js';

export class UIManager {
  constructor(storage) {
    this.storage = storage;
    this.handlers = {};
    this._cacheElements();
    this._lastBuffKey = '';
  }

  _cacheElements() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      hud: $('hud'),
      menu: $('menu-screen'),
      pause: $('pause-screen'),
      revive: $('revive-screen'),
      gameover: $('gameover-screen'),
      transitionOverlay: $('transition-overlay'),
      transitionBanner: $('transition-banner'),
      transitionKicker: $('transition-kicker'),
      transitionTitle: $('transition-title'),
      transitionSub: $('transition-sub'),
      damageVignette: $('damage-vignette'),
      speedLines: $('speed-lines'),
      floatingTexts: $('floating-texts'),
      missileWarnings: $('missile-warnings'),

      // HUD
      totalScore: $('hud-total-score'),
      distance: $('hud-distance'),
      perf: $('hud-perf'),
      coins: $('hud-coins'),
      speed: $('hud-speed'),
      biome: $('hud-biome'),
      superGaugeWrap: $('super-gauge-wrap'),
      superGaugePct: $('super-gauge-pct'),
      superGaugeFill: $('super-gauge-fill'),
      bonusTimerBar: $('bonus-timer-bar'),
      bonusModeBadge: $('bonus-mode-badge'),
      bonusTimeLeft: $('bonus-time-left'),
      bonusTimerFill: $('bonus-timer-fill'),
      combo: $('hud-combo'),
      comboCount: $('hud-combo-count'),
      buffs: $('hud-buffs'),
      skillBtn: $('btn-skill'),
      skillFill: $('skill-fill'),
      skillName: $('hud-skill-name'),
      skillStatus: $('hud-skill-status'),
      equipMini: $('hud-equip-mini'),
      btnMute: $('btn-mute'),
      btnMenuMute: $('btn-menu-mute'),
      btnPause: $('btn-pause'),
      btnJump: $('btn-jump'),
      btnDuck: $('btn-duck'),

      // Menu
      menuHighScore: $('menu-highscore'),
      menuBestDist: $('menu-bestdist'),
      menuWallet: $('menu-wallet'),
      charSelector: $('character-selector'),
      mountSelector: $('mount-selector'),
      petSelector: $('pet-selector'),
      upgradeList: $('upgrade-list'),
      recentRuns: $('recent-runs'),
      btnStart: $('btn-start'),

      // Pause
      pauseScore: $('pause-score'),
      pauseDistance: $('pause-distance'),
      pauseCoins: $('pause-coins'),
      btnResume: $('btn-resume'),
      btnPauseRestart: $('btn-pause-restart'),
      btnPauseMenu: $('btn-pause-menu'),

      // Revive
      reviveReason: $('revive-reason'),
      reviveTimer: $('revive-timer'),
      reviveScore: $('revive-score'),
      reviveDistance: $('revive-distance'),
      reviveWallet: $('revive-wallet'),
      reviveCostLabel: $('revive-cost-label'),
      btnReviveConfirm: $('btn-revive-confirm'),
      btnReviveSkip: $('btn-revive-skip'),

      // Game Over
      newRecordRibbon: $('new-record-ribbon'),
      summaryTotalScore: $('summary-total-score'),
      summaryDistM: $('summary-dist-m'),
      summaryDistScore: $('summary-dist-score'),
      summaryPerfScore: $('summary-perf-score'),
      summaryCoins: $('summary-coins'),
      summaryStomps: $('summary-stomps'),
      summaryBonuses: $('summary-bonuses'),
      summaryBestScore: $('summary-best-score'),
      btnRestart: $('btn-restart'),
      btnGameoverMenu: $('btn-gameover-menu'),
    };
  }

  bindActions(handlers) {
    this.handlers = handlers;

    const click = (el, fn) => {
      if (!el) return;
      el.addEventListener('click', (e) => {
        e.currentTarget.blur();
        fn();
      });
    };

    click(this.el.btnStart, () => handlers.onStart?.());
    click(this.el.btnPause, () => handlers.onTogglePause?.());
    click(this.el.btnResume, () => handlers.onTogglePause?.());
    click(this.el.btnPauseRestart, () => handlers.onStart?.());
    click(this.el.btnPauseMenu, () => handlers.onMenu?.());
    click(this.el.btnMute, () => handlers.onToggleMute?.());
    click(this.el.btnMenuMute, () => handlers.onToggleMute?.());
    click(this.el.btnReviveConfirm, () => handlers.onConfirmRevive?.());
    click(this.el.btnReviveSkip, () => handlers.onSkipRevive?.());
    click(this.el.btnRestart, () => handlers.onStart?.());
    click(this.el.btnGameoverMenu, () => handlers.onMenu?.());
  }

  getTouchElements() {
    return {
      jumpBtn: this.el.btnJump,
      duckBtn: this.el.btnDuck,
      skillBtn: this.el.skillBtn,
    };
  }

  syncMute(muted) {
    const icon = muted ? '🔇' : '🔊';
    if (this.el.btnMute) this.el.btnMute.textContent = icon;
    if (this.el.btnMenuMute) this.el.btnMenuMute.textContent = icon;
  }

  syncAll(snap) {
    this.syncMute(snap.save.muted);

    const isMenu = snap.state === GAME_STATES.MENU;
    const isPaused = snap.state === GAME_STATES.PAUSED;
    const isRevive = snap.state === GAME_STATES.REVIVE_PROMPT;
    const isGameOver = snap.state === GAME_STATES.GAME_OVER;
    const showHud = !isMenu;

    this.el.menu.classList.toggle('hidden', !isMenu);
    this.el.hud.classList.toggle('hidden', !showHud);
    this.el.pause.classList.toggle('hidden', !isPaused);
    this.el.revive.classList.toggle('hidden', !isRevive);
    this.el.gameover.classList.toggle('hidden', !isGameOver);

    if (isMenu) {
      this._renderMenu(snap.save);
    }
    if (isPaused) {
      this.el.pauseScore.textContent = snap.totalScore.toLocaleString();
      this.el.pauseDistance.textContent = `${snap.distanceMeters}m`;
      this.el.pauseCoins.textContent = snap.coins.toLocaleString();
    }
    if (isRevive) {
      this.el.reviveReason.textContent = `${snap.deathReason} — 复活将获得 3 秒无敌护航 + 能量护盾`;
      this.el.reviveScore.textContent = snap.totalScore.toLocaleString();
      this.el.reviveDistance.textContent = `${snap.distanceMeters}m`;
      this.el.reviveWallet.textContent = snap.save.totalCoins.toLocaleString();
      this.el.reviveTimer.textContent = Math.ceil(snap.reviveCountdown);
      const canAfford = snap.reviveCost === 0 || snap.save.totalCoins >= snap.reviveCost;
      this.el.reviveCostLabel.textContent =
        snap.reviveCost === 0 ? '免费紧急复活 [R]' : `消耗 ${snap.reviveCost} 金币复活 [R]`;
      this.el.btnReviveConfirm.disabled = !canAfford;
    }
    if (isGameOver && snap.summary) {
      const s = snap.summary;
      this.el.newRecordRibbon.classList.toggle('hidden', !s.isNewRecord);
      this.el.summaryTotalScore.textContent = s.totalScore.toLocaleString();
      this.el.summaryDistM.textContent = `${s.distanceMeters}m`;
      this.el.summaryDistScore.textContent = s.distanceScore.toLocaleString();
      this.el.summaryPerfScore.textContent = s.perfScore.toLocaleString();
      this.el.summaryCoins.textContent = `+${s.coins.toLocaleString()}`;
      this.el.summaryStomps.textContent = `${s.stomps} / x${s.maxCombo}`;
      this.el.summaryBonuses.textContent = `${s.superCount} / ${s.warpCount}`;
      this.el.summaryBestScore.textContent = s.highScore.toLocaleString();
    }

    if (showHud) {
      this.updateHud(snap);
    }
  }

  _renderMenu(save) {
    this.el.menuHighScore.textContent = save.highScore.toLocaleString();
    this.el.menuBestDist.textContent = `${save.bestDistance}m`;
    this.el.menuWallet.textContent = save.totalCoins.toLocaleString();

    this.el.charSelector.innerHTML = '';
    for (const c of CHARACTERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-card ${save.selectedCharacter === c.id ? 'selected' : ''}`;
      btn.innerHTML = `
        <div class="choice-head">
          <span class="swatch" style="background:#${c.primaryColor.toString(16).padStart(6, '0')}"></span>
          <strong>${c.name}</strong>
        </div>
        <div class="choice-tag">技能：${c.title} (${c.cooldown}s)</div>
        <div class="choice-desc">${c.desc}</div>
      `;
      btn.addEventListener('click', () => {
        btn.blur();
        this.storage.data.selectedCharacter = c.id;
        this.storage.save();
        this.handlers.onLoadoutChanged?.();
        this._renderMenu(this.storage.data);
      });
      this.el.charSelector.appendChild(btn);
    }

    this.el.mountSelector.innerHTML = '';
    for (const m of MOUNTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-card ${save.selectedMount === m.id ? 'selected' : ''}`;
      btn.innerHTML = `
        <div class="choice-head">
          <span class="swatch" style="background:#${m.primaryColor.toString(16).padStart(6, '0')}"></span>
          <strong>${m.name}</strong>
        </div>
        <div class="choice-desc">${m.perk}</div>
      `;
      btn.addEventListener('click', () => {
        btn.blur();
        this.storage.data.selectedMount = m.id;
        this.storage.save();
        this.handlers.onLoadoutChanged?.();
        this._renderMenu(this.storage.data);
      });
      this.el.mountSelector.appendChild(btn);
    }

    this.el.petSelector.innerHTML = '';
    for (const p of PETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-card ${save.selectedPet === p.id ? 'selected' : ''}`;
      btn.innerHTML = `
        <div class="choice-head">
          <span class="swatch" style="background:#${p.color.toString(16).padStart(6, '0')}"></span>
          <strong>${p.name}</strong>
        </div>
        <div class="choice-desc">${p.perk}</div>
      `;
      btn.addEventListener('click', () => {
        btn.blur();
        this.storage.data.selectedPet = p.id;
        this.storage.save();
        this.handlers.onLoadoutChanged?.();
        this._renderMenu(this.storage.data);
      });
      this.el.petSelector.appendChild(btn);
    }

    // Upgrades
    this.el.upgradeList.innerHTML = '';
    for (const up of UPGRADES) {
      const lv = save.upgrades[up.id] || 0;
      const maxed = lv >= up.maxLevel;
      const cost = this.storage.getUpgradeCost(up.id);
      const canBuy = !maxed && save.totalCoins >= cost;

      const row = document.createElement('div');
      row.className = 'upgrade-row';
      row.innerHTML = `
        <div class="upgrade-info">
          <div class="upgrade-title">
            <strong>${up.name}</strong>
            <span class="upgrade-lv">Lv.${lv}/${up.maxLevel}</span>
            <span class="upgrade-unit">${up.unitLabel}</span>
          </div>
          <div class="upgrade-desc">${up.desc}</div>
        </div>
        <button type="button" class="upgrade-btn" ${canBuy ? '' : 'disabled'}>
          ${maxed ? '已满级' : `🪙 ${cost}`}
        </button>
      `;
      row.querySelector('.upgrade-btn').addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (this.storage.purchaseUpgrade(up.id)) {
          this.handlers.onUpgradePurchased?.();
          this._renderMenu(this.storage.data);
        }
      });
      this.el.upgradeList.appendChild(row);
    }

    // Recent Top Runs
    if (save.recentRuns.length > 0) {
      const best = save.recentRuns[0];
      this.el.recentRuns.innerHTML = `
        <span class="recent-label">历史最佳战绩：</span>
        <strong>${best.score.toLocaleString()} 分</strong> · ${best.distance}m · 踩怪 ${best.stomps} · 共游玩 ${save.totalRuns} 局
      `;
    } else {
      this.el.recentRuns.textContent = '准备好起跑了吗？吃金币、踩怪物、冲进云端超级奖励与时空虫洞！';
    }
  }

  updateReviveCountdown(seconds) {
    if (this.el.reviveTimer) {
      this.el.reviveTimer.textContent = Math.max(0, Math.ceil(seconds));
    }
  }

  updateHud(snap) {
    this.el.totalScore.textContent = snap.totalScore.toLocaleString();
    this.el.distance.textContent = `${snap.distanceMeters}m`;
    this.el.perf.textContent = snap.perfScore.toLocaleString();
    this.el.coins.textContent = snap.coins.toLocaleString();
    this.el.speed.textContent = `${snap.speedRatio}x`;
    this.el.biome.textContent = snap.biomeName;
    this.el.biome.dataset.mode = snap.mode;

    const inBonus = snap.mode === 'super' || snap.mode === 'warp';
    this.el.superGaugeWrap.classList.toggle('hidden', inBonus);
    this.el.bonusTimerBar.classList.toggle('hidden', !inBonus);

    if (!inBonus) {
      this.el.superGaugePct.textContent = `${snap.superGauge}%`;
      this.el.superGaugeFill.style.width = `${snap.superGauge}%`;
    } else {
      this.el.bonusModeBadge.textContent = snap.mode === 'super' ? '云端超级奖励 · x3 表现分' : '时空虫洞穿越 · x4 表现分';
      this.el.bonusTimeLeft.textContent = `${Math.max(0, snap.bonusTimer).toFixed(1)}s`;
      const pct = Math.max(0, Math.min(100, (snap.bonusTimer / Math.max(0.1, snap.bonusDuration)) * 100));
      this.el.bonusTimerFill.style.width = `${pct}%`;
      this.el.bonusTimerFill.dataset.mode = snap.mode;
    }

    // Combo badge
    this.el.combo.classList.toggle('hidden', snap.combo < 2);
    if (snap.combo >= 2) {
      this.el.comboCount.textContent = `x${snap.combo}`;
    }

    // Active buffs
    const buffs = [];
    if (snap.sprintTimer > 0) buffs.push({ cls: 'buff-sprint', text: `🔥 冲刺 ${snap.sprintTimer.toFixed(1)}s` });
    if (snap.magnetTimer > 0) buffs.push({ cls: 'buff-magnet', text: `🧲 磁铁 ${snap.magnetTimer.toFixed(1)}s` });
    if (snap.hasShield) buffs.push({ cls: 'buff-shield', text: '🛡 能量护盾' });
    if (snap.mountActive) buffs.push({ cls: 'buff-mount', text: `⚡ ${snap.mount.name}` });
    const buffKey = buffs.map((b) => b.text).join('|');
    if (buffKey !== this._lastBuffKey) {
      this._lastBuffKey = buffKey;
      this.el.buffs.innerHTML = buffs.map((b) => `<span class="buff-pill ${b.cls}">${b.text}</span>`).join('');
    }

    // Skill button
    const ready = snap.skillCooldown <= 0;
    const readyPct = ready ? 100 : Math.max(0, (1 - snap.skillCooldown / snap.skillMaxCooldown) * 100);
    this.el.skillName.textContent = snap.character.title;
    this.el.skillStatus.textContent = ready ? '就绪 [E]' : `${snap.skillCooldown.toFixed(1)}s`;
    this.el.skillFill.style.width = `${readyPct}%`;
    this.el.skillBtn.classList.toggle('ready', ready);
    this.el.equipMini.textContent = `${snap.character.name} · ${snap.pet.name}`;
  }

  showTransition(kicker, title, sub, theme = 'super') {
    this.el.transitionKicker.textContent = kicker;
    this.el.transitionTitle.textContent = title;
    this.el.transitionSub.textContent = sub;
    this.el.transitionOverlay.dataset.theme = theme;
    this.el.transitionOverlay.classList.add('visible');
  }

  hideTransition() {
    this.el.transitionOverlay.classList.remove('visible');
  }

  flashDamage() {
    this.el.damageVignette.classList.remove('flash');
    void this.el.damageVignette.offsetWidth;
    this.el.damageVignette.classList.add('flash');
  }

  setSpeedLines(active) {
    this.el.speedLines.classList.toggle('active', active);
  }

  spawnFloatingText(text, leftPct = 50, topPct = 44, tone = 'gold') {
    const node = document.createElement('div');
    node.className = `float-text tone-${tone}`;
    node.textContent = text;
    const safeTop = Math.max(42, topPct);
    node.style.left = `${leftPct + (Math.random() - 0.5) * 6}%`;
    node.style.top = `${safeTop}%`;
    this.el.floatingTexts.appendChild(node);
    window.setTimeout(() => {
      node.remove();
    }, 1050);
  }

  showMissileWarning(worldY) {
    const node = document.createElement('div');
    node.className = 'missile-alert';
    node.textContent = '⚠ 导弹来袭';
    const topPct = Math.max(20, Math.min(72, 68 - worldY * 8));
    node.style.top = `${topPct}%`;
    this.el.missileWarnings.appendChild(node);
    window.setTimeout(() => {
      node.remove();
    }, 1150);
  }
}
