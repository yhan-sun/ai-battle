import { PHYSICS } from './Config.js';

export class InputManager {
  constructor() {
    this.jumpBufferTimer = 0;
    this.jumpHeld = false;
    this.duckHeld = false;
    this.duckJustPressed = false;
    this.skillRequested = false;
    this.pauseRequested = false;
    this.muteRequested = false;
    this.confirmRequested = false;
    this.reviveRequested = false;

    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundBlur = this._onBlur.bind(this);

    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundBlur);
  }

  bindTouchControls({ jumpBtn, duckBtn, skillBtn }) {
    const bindHold = (el, onDown, onUp) => {
      if (!el) return;
      const start = (e) => {
        e.preventDefault();
        el.classList.add('active');
        onDown();
      };
      const end = (e) => {
        e.preventDefault();
        el.classList.remove('active');
        onUp();
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointerleave', end);
      el.addEventListener('pointercancel', end);
    };

    bindHold(
      jumpBtn,
      () => this.triggerJumpDown(),
      () => this.triggerJumpUp(),
    );
    bindHold(
      duckBtn,
      () => this.triggerDuckDown(),
      () => this.triggerDuckUp(),
    );

    if (skillBtn) {
      skillBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.skillRequested = true;
      });
    }
  }

  triggerJumpDown() {
    this.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
    this.jumpHeld = true;
  }

  triggerJumpUp() {
    this.jumpHeld = false;
  }

  triggerDuckDown() {
    if (!this.duckHeld) {
      this.duckJustPressed = true;
    }
    this.duckHeld = true;
  }

  triggerDuckUp() {
    this.duckHeld = false;
  }

  _onKeyDown(e) {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!e.repeat) {
        this.triggerJumpDown();
        if (code === 'Space') this.confirmRequested = true;
      }
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      if (!e.repeat) {
        this.triggerDuckDown();
      }
    } else if (code === 'KeyE' || code === 'KeyK' || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!e.repeat) {
        this.skillRequested = true;
      }
    } else if (code === 'KeyP' || code === 'Escape') {
      if (!e.repeat) {
        this.pauseRequested = true;
      }
    } else if (code === 'KeyM') {
      if (!e.repeat) {
        this.muteRequested = true;
      }
    } else if (code === 'Enter') {
      if (!e.repeat) {
        this.confirmRequested = true;
      }
    } else if (code === 'KeyR') {
      if (!e.repeat) {
        this.reviveRequested = true;
      }
    }
  }

  _onKeyUp(e) {
    const code = e.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.triggerJumpUp();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      this.triggerDuckUp();
    }
  }

  _onBlur() {
    this.jumpHeld = false;
    this.duckHeld = false;
    this.jumpBufferTimer = 0;
  }

  update(dt) {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
  }

  consumeJump() {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  consumeDuckJustPressed() {
    const val = this.duckJustPressed;
    this.duckJustPressed = false;
    return val;
  }

  consumeSkill() {
    const val = this.skillRequested;
    this.skillRequested = false;
    return val;
  }

  consumePause() {
    const val = this.pauseRequested;
    this.pauseRequested = false;
    return val;
  }

  consumeMute() {
    const val = this.muteRequested;
    this.muteRequested = false;
    return val;
  }

  consumeConfirm() {
    const val = this.confirmRequested;
    this.confirmRequested = false;
    return val;
  }

  consumeRevive() {
    const val = this.reviveRequested;
    this.reviveRequested = false;
    return val;
  }

  clearTransient() {
    this.jumpBufferTimer = 0;
    this.duckJustPressed = false;
    this.skillRequested = false;
    this.pauseRequested = false;
    this.confirmRequested = false;
    this.reviveRequested = false;
  }

  dispose() {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundBlur);
  }
}
