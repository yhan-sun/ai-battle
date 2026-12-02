import { GAME_STATES } from './Config.js';

const VALID_TRANSITIONS = new Map([
  [GAME_STATES.MENU, [GAME_STATES.PLAYING]],
  [
    GAME_STATES.PLAYING,
    [
      GAME_STATES.PAUSED,
      GAME_STATES.TRANSITION_TO_SUPER,
      GAME_STATES.TRANSITION_TO_WARP,
      GAME_STATES.REVIVE_PROMPT,
      GAME_STATES.GAME_OVER,
      GAME_STATES.MENU,
    ],
  ],
  [
    GAME_STATES.PAUSED,
    [
      GAME_STATES.PLAYING,
      GAME_STATES.SUPER_BONUS,
      GAME_STATES.WARP_BONUS,
      GAME_STATES.MENU,
    ],
  ],
  [GAME_STATES.TRANSITION_TO_SUPER, [GAME_STATES.SUPER_BONUS, GAME_STATES.MENU]],
  [
    GAME_STATES.SUPER_BONUS,
    [GAME_STATES.PAUSED, GAME_STATES.TRANSITION_FROM_SUPER, GAME_STATES.MENU],
  ],
  [GAME_STATES.TRANSITION_FROM_SUPER, [GAME_STATES.PLAYING, GAME_STATES.MENU]],
  [GAME_STATES.TRANSITION_TO_WARP, [GAME_STATES.WARP_BONUS, GAME_STATES.MENU]],
  [
    GAME_STATES.WARP_BONUS,
    [GAME_STATES.PAUSED, GAME_STATES.TRANSITION_FROM_WARP, GAME_STATES.MENU],
  ],
  [GAME_STATES.TRANSITION_FROM_WARP, [GAME_STATES.PLAYING, GAME_STATES.MENU]],
  [GAME_STATES.REVIVE_PROMPT, [GAME_STATES.PLAYING, GAME_STATES.GAME_OVER, GAME_STATES.MENU]],
  [GAME_STATES.GAME_OVER, [GAME_STATES.PLAYING, GAME_STATES.MENU]],
]);

export class StateMachine {
  constructor(initialState = GAME_STATES.MENU) {
    this.current = initialState;
    this.previous = null;
    this.resumeTarget = GAME_STATES.PLAYING;
    this.stateTime = 0;
    this.listeners = new Set();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  canTransition(nextState) {
    if (nextState === this.current) return false;
    const allowed = VALID_TRANSITIONS.get(this.current);
    return allowed ? allowed.includes(nextState) : false;
  }

  transition(nextState, payload = {}) {
    if (!this.canTransition(nextState)) {
      return false;
    }
    const prev = this.current;
    if (nextState === GAME_STATES.PAUSED) {
      this.resumeTarget = prev;
    }
    this.previous = prev;
    this.current = nextState;
    this.stateTime = 0;

    for (const listener of this.listeners) {
      listener(nextState, prev, payload);
    }
    return true;
  }

  force(nextState, payload = {}) {
    const prev = this.current;
    this.previous = prev;
    this.current = nextState;
    this.stateTime = 0;
    for (const listener of this.listeners) {
      listener(nextState, prev, payload);
    }
  }

  update(dt) {
    this.stateTime += dt;
  }

  is(state) {
    return this.current === state;
  }

  isActiveRun() {
    return (
      this.current === GAME_STATES.PLAYING ||
      this.current === GAME_STATES.SUPER_BONUS ||
      this.current === GAME_STATES.WARP_BONUS
    );
  }

  isTransitioning() {
    return (
      this.current === GAME_STATES.TRANSITION_TO_SUPER ||
      this.current === GAME_STATES.TRANSITION_FROM_SUPER ||
      this.current === GAME_STATES.TRANSITION_TO_WARP ||
      this.current === GAME_STATES.TRANSITION_FROM_WARP
    );
  }
}
