export class AudioEngine {
  constructor(muted = false) {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.muted = muted;
    this.coinStreak = 0;
    this.lastCoinTime = 0;

    this.bgmMode = 'none'; // 'none' | 'main' | 'super' | 'warp'
    this.bgmStep = 0;
    this.bgmTimer = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.bgmGain.gain.value = 0.16;
      this.sfxGain.gain.value = 0.42;
      this.masterGain.gain.value = this.muted ? 0 : 0.85;

      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
  }

  setBgmMode(mode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.bgmStep = 0;
    this.bgmTimer = 0;
  }

  update(dt) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || this.bgmMode === 'none') {
      return;
    }

    const stepDuration =
      this.bgmMode === 'warp' ? 0.115 : this.bgmMode === 'super' ? 0.13 : 0.165;
    this.bgmTimer += dt;
    while (this.bgmTimer >= stepDuration) {
      this.bgmTimer -= stepDuration;
      this._playBgmStep(this.bgmMode, this.bgmStep);
      this.bgmStep = (this.bgmStep + 1) % 16;
    }
  }

  _playBgmStep(mode, step) {
    const now = this.ctx.currentTime;

    if (mode === 'main') {
      const bass = [130.81, 0, 130.81, 164.81, 174.61, 0, 174.61, 196.0, 146.83, 0, 196.0, 0, 130.81, 164.81, 196.0, 0];
      const lead = [523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25, 659.25, 783.99, 880.0, 0, 783.99, 659.25, 587.33, 0];
      if (bass[step]) this._tone(bass[step], 0.11, 'triangle', 0.18, this.bgmGain, now);
      if (lead[step]) this._tone(lead[step], 0.09, 'sine', 0.1, this.bgmGain, now);
      if (step % 4 === 0) this._kick(now, 0.16, this.bgmGain);
      if (step % 4 === 2) this._hat(now, 0.05, this.bgmGain);
    } else if (mode === 'super') {
      const arp = [523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5, 1318.5, 1046.5];
      const note = arp[step % arp.length];
      this._tone(note, 0.1, 'triangle', 0.14, this.bgmGain, now);
      if (step % 2 === 0) {
        this._tone(note * 0.5, 0.12, 'sine', 0.12, this.bgmGain, now);
      }
      if (step % 4 === 0) this._kick(now, 0.18, this.bgmGain);
    } else if (mode === 'warp') {
      const seq = [220, 261.63, 329.63, 440, 392, 329.63, 440, 523.25, 293.66, 349.23, 440, 587.33, 523.25, 440, 392, 329.63];
      this._tone(seq[step], 0.09, 'sawtooth', 0.08, this.bgmGain, now, 1100);
      if (step % 2 === 0) this._kick(now, 0.15, this.bgmGain);
      if (step % 2 === 1) this._hat(now, 0.06, this.bgmGain);
    }
  }

  _tone(freq, duration, type = 'sine', volume = 0.25, dest = this.sfxGain, startTime = null, filterFreq = 0) {
    if (!this.ctx || this.muted) return;
    const now = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    if (filterFreq > 0) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest || this.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _sweep(startFreq, endFreq, duration, type = 'sine', volume = 0.28) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _kick(now, volume = 0.22, dest = this.sfxGain) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  _hat(now, volume = 0.06, dest = this.sfxGain) {
    if (!this.ctx || this.muted) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.035);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
  }

  playJump(jumpIndex = 1) {
    if (jumpIndex === 1) {
      this._sweep(300, 620, 0.14, 'triangle', 0.28);
    } else if (jumpIndex === 2) {
      this._sweep(460, 960, 0.16, 'sine', 0.28);
      this._tone(880, 0.1, 'triangle', 0.14);
    } else {
      this._sweep(620, 1280, 0.18, 'sine', 0.26);
      this._tone(1174, 0.12, 'triangle', 0.16);
    }
  }

  playSlide() {
    this._sweep(280, 110, 0.13, 'sawtooth', 0.12);
  }

  playCoin(isGiant = false) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCoinTime < 0.36) {
      this.coinStreak = Math.min(this.coinStreak + 1, 10);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;

    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760, 2093];
    const baseFreq = pentatonic[this.coinStreak];
    if (isGiant) {
      this._tone(baseFreq, 0.14, 'triangle', 0.28, this.sfxGain, now);
      this._tone(baseFreq * 1.25, 0.16, 'sine', 0.24, this.sfxGain, now + 0.05);
      this._tone(baseFreq * 1.5, 0.22, 'sine', 0.24, this.sfxGain, now + 0.1);
    } else {
      this._tone(baseFreq, 0.09, 'sine', 0.2, this.sfxGain, now);
      this._tone(baseFreq * 1.5, 0.08, 'triangle', 0.11, this.sfxGain, now + 0.025);
    }
  }

  playStomp(combo = 1) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._kick(now, 0.34, this.sfxGain);
    const freq = 340 + Math.min(combo, 8) * 65;
    this._sweep(freq, freq * 1.75, 0.16, 'triangle', 0.28);
  }

  playSpring() {
    this._sweep(220, 1050, 0.26, 'sine', 0.3);
  }

  playPowerup() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this._tone(f, 0.14, 'triangle', 0.22, this.sfxGain, now + idx * 0.045);
    });
  }

  playSkill() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._sweep(180, 1320, 0.35, 'sawtooth', 0.22);
    [587.33, 880, 1174.66].forEach((f, idx) => {
      this._tone(f, 0.24, 'triangle', 0.2, this.sfxGain, now + idx * 0.06);
    });
  }

  playShieldBreak() {
    this._sweep(840, 160, 0.28, 'sawtooth', 0.28);
    this._sweep(540, 110, 0.24, 'triangle', 0.22);
  }

  playWarning() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._tone(920, 0.07, 'square', 0.12, this.sfxGain, now);
    this._tone(920, 0.07, 'square', 0.12, this.sfxGain, now + 0.11);
  }

  playSuperEnter() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
      this._tone(f, 0.22, 'triangle', 0.24, this.sfxGain, now + idx * 0.055);
    });
  }

  playWarpEnter() {
    this._sweep(140, 1600, 0.5, 'sawtooth', 0.22);
    this._sweep(320, 2200, 0.45, 'sine', 0.2);
  }

  playBonusExit() {
    this._sweep(980, 360, 0.32, 'triangle', 0.24);
  }

  playHit() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._kick(now, 0.42, this.sfxGain);
    this._sweep(220, 55, 0.34, 'sawtooth', 0.28);
  }

  playRevive() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
      this._tone(f, 0.2, 'sine', 0.24, this.sfxGain, now + idx * 0.06);
    });
  }

  playClick() {
    this._tone(680, 0.06, 'triangle', 0.16);
  }
}
