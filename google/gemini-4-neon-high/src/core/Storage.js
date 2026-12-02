import { UPGRADES } from './Config.js';

const STORAGE_KEY = 'skybound_dash_3d_save_v1';

const DEFAULT_SAVE = {
  highScore: 0,
  bestDistance: 0,
  totalCoins: 200,
  totalRuns: 0,
  selectedCharacter: 'aero',
  selectedMount: 'lion',
  selectedPet: 'wisp',
  muted: false,
  upgrades: {
    magnet: 0,
    sprint: 0,
    bonus: 0,
    score: 0,
  },
  recentRuns: [],
};

export class Storage {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_SAVE),
        ...parsed,
        upgrades: {
          ...DEFAULT_SAVE.upgrades,
          ...(parsed.upgrades || {}),
        },
        recentRuns: Array.isArray(parsed.recentRuns) ? parsed.recentRuns.slice(0, 5) : [],
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private browsing restrictions
    }
  }

  getUpgradeCost(upgradeId) {
    const def = UPGRADES.find((u) => u.id === upgradeId);
    if (!def) return Infinity;
    const lv = this.data.upgrades[upgradeId] || 0;
    if (lv >= def.maxLevel) return Infinity;
    return def.baseCost + lv * def.costStep;
  }

  purchaseUpgrade(upgradeId) {
    const def = UPGRADES.find((u) => u.id === upgradeId);
    if (!def) return false;
    const lv = this.data.upgrades[upgradeId] || 0;
    if (lv >= def.maxLevel) return false;
    const cost = this.getUpgradeCost(upgradeId);
    if (this.data.totalCoins < cost) return false;
    this.data.totalCoins -= cost;
    this.data.upgrades[upgradeId] = lv + 1;
    this.save();
    return true;
  }

  spendCoins(amount) {
    if (amount <= 0) return true;
    if (this.data.totalCoins < amount) return false;
    this.data.totalCoins -= amount;
    this.save();
    return true;
  }

  recordRun({ totalScore, distanceMeters, coins, stomps, characterId, mountId }) {
    const isNewRecord = totalScore > this.data.highScore;
    if (isNewRecord) {
      this.data.highScore = totalScore;
    }
    if (distanceMeters > this.data.bestDistance) {
      this.data.bestDistance = distanceMeters;
    }
    this.data.totalCoins += coins;
    this.data.totalRuns += 1;

    this.data.recentRuns.unshift({
      score: totalScore,
      distance: distanceMeters,
      coins,
      stomps,
      characterId,
      mountId,
      at: Date.now(),
    });
    this.data.recentRuns = this.data.recentRuns
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    this.save();
    return { isNewRecord };
  }
}
