import './styles/main.css';
import { Storage } from './core/Storage.js';
import { InputManager } from './core/InputManager.js';
import { AudioEngine } from './systems/AudioEngine.js';
import { UIManager } from './ui/UIManager.js';
import { GameEngine } from './core/GameEngine.js';

function bootstrap() {
  const container = document.getElementById('canvas-container');
  const storage = new Storage();
  const audio = new AudioEngine(storage.data.muted);
  const input = new InputManager();
  const ui = new UIManager(storage);

  const engine = new GameEngine({
    container,
    storage,
    input,
    audio,
    ui,
  });

  input.bindTouchControls(ui.getTouchElements());

  ui.bindActions({
    onStart: () => engine.startRun(),
    onMenu: () => engine.returnToMenu(),
    onTogglePause: () => engine.togglePause(),
    onToggleMute: () => engine.toggleMute(),
    onConfirmRevive: () => engine.confirmRevive(),
    onSkipRevive: () => engine.skipRevive(),
    onLoadoutChanged: () => {
      audio.unlock();
      audio.playClick();
      engine.applyLoadout();
    },
    onUpgradePurchased: () => {
      audio.unlock();
      audio.playPowerup();
    },
  });

  // Unlock Web Audio cleanly on first pointer/key interaction
  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  engine.start();
}

bootstrap();
