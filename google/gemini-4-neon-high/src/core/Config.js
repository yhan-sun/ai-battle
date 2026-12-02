export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  TRANSITION_TO_SUPER: 'TRANSITION_TO_SUPER',
  SUPER_BONUS: 'SUPER_BONUS',
  TRANSITION_FROM_SUPER: 'TRANSITION_FROM_SUPER',
  TRANSITION_TO_WARP: 'TRANSITION_TO_WARP',
  WARP_BONUS: 'WARP_BONUS',
  TRANSITION_FROM_WARP: 'TRANSITION_FROM_WARP',
  REVIVE_PROMPT: 'REVIVE_PROMPT',
  GAME_OVER: 'GAME_OVER',
});

export const PHYSICS = Object.freeze({
  GRAVITY: -52,
  SUPER_GRAVITY: -36,
  JUMP_VELOCITY: 18.6,
  DOUBLE_JUMP_VELOCITY: 17.2,
  TRIPLE_JUMP_VELOCITY: 16.0,
  STOMP_BOUNCE_VELOCITY: 16.8,
  SPRING_VELOCITY: 24.5,
  FAST_FALL_VELOCITY: -30.0,
  BASE_SPEED: 15.5,
  MAX_SPEED: 31.5,
  SPEED_RAMP_PER_SEC: 0.145,
  SPRINT_SPEED_MULT: 1.72,
  SUPER_SPEED_MULT: 1.15,
  WARP_SPEED_MULT: 1.82,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER: 0.13,
  PLAYER_STAND_HEIGHT: 1.75,
  PLAYER_DUCK_HEIGHT: 0.88,
  PLAYER_WIDTH: 0.82,
  KILL_Y: -10.5,
});

export const SCORING = Object.freeze({
  DISTANCE_MULT: 12,
  COIN_PERF: 12,
  GIANT_COIN_PERF: 75,
  PRISM_PERF: 140,
  SLIME_STOMP_PERF: 160,
  DRONE_STOMP_PERF: 200,
  CRAB_STOMP_PERF: 240,
  SUPER_MULTIPLIER: 3,
  WARP_MULTIPLIER: 4,
  SUPER_DURATION: 10.5,
  WARP_DURATION: 9.5,
  SUPER_GAUGE_MAX: 100,
  REVIVE_COSTS: [0, 80],
});

export const CHARACTERS = [
  {
    id: 'aero',
    name: '风行者 · 凌',
    title: '极速星冲',
    desc: '释放 3.2s 无敌光速冲刺，前方障碍化为星光金币',
    cooldown: 14,
    primaryColor: 0x38bdf8,
    accentColor: 0xfde047,
    suitColor: 0x1e3a8a,
    skillType: 'star_dash',
  },
  {
    id: 'lumi',
    name: '星织者 · 汐',
    title: '引力星爆',
    desc: '震碎视野内所有障碍与怪物化作高分棱镜，并激活 5s 超级磁铁',
    cooldown: 16,
    primaryColor: 0xf43f5e,
    accentColor: 0x67e8f9,
    suitColor: 0x4c1d95,
    skillType: 'gravity_nova',
  },
];

export const MOUNTS = [
  {
    id: 'lion',
    name: '赤焰机甲狮',
    perk: '踩怪震荡波 +60% 踩怪分 · 可抵挡 1 次致命撞击',
    primaryColor: 0xf97316,
    accentColor: 0xfef08a,
    darkColor: 0x7c2d12,
    stompBonus: 1.6,
    extraJumps: 0,
    startGauge: 18,
    heightOffset: 0.92,
  },
  {
    id: 'pegasus',
    name: '苍穹天马',
    perk: '解锁三段跳 · 空中金币 +30% · 可抵挡 1 次致命撞击',
    primaryColor: 0xe0f2fe,
    accentColor: 0x38bdf8,
    darkColor: 0x0284c7,
    stompBonus: 1.15,
    extraJumps: 1,
    flightCoinBonus: 1.3,
    startGauge: 10,
    heightOffset: 0.96,
  },
  {
    id: 'none',
    name: '轻装徒步',
    perk: '纯粹灵动手感 · 全程基础表现分 +15%',
    primaryColor: 0x94a3b8,
    accentColor: 0xe2e8f0,
    darkColor: 0x334155,
    stompBonus: 1.0,
    extraJumps: 0,
    basePerfBonus: 1.15,
    startGauge: 0,
    heightOffset: 0,
  },
];

export const PETS = [
  {
    id: 'wisp',
    name: '磁力星灵',
    perk: '磁铁持续 +35%，每 10 秒脉冲吸附附近金币',
    color: 0x38bdf8,
    accent: 0xfef08a,
    magnetMult: 1.35,
    pulseInterval: 10,
  },
  {
    id: 'aegis',
    name: '护盾机偶',
    perk: '超级奖励充能 +22%，每 38 秒自动补充一层护盾',
    color: 0x34d399,
    accent: 0x6ee7b7,
    gaugeMult: 1.22,
    autoShieldInterval: 38,
  },
];

export const UPGRADES = [
  {
    id: 'magnet',
    name: '磁力核心',
    desc: '延长磁铁持续时间与吸附半径',
    maxLevel: 5,
    baseCost: 80,
    costStep: 70,
    unitLabel: '+1.2s / 级',
  },
  {
    id: 'sprint',
    name: '星能推进',
    desc: '延长冲刺持续时间并提升摧毁得分',
    maxLevel: 5,
    baseCost: 90,
    costStep: 80,
    unitLabel: '+0.8s / 级',
  },
  {
    id: 'bonus',
    name: '超级充能',
    desc: '加快超级奖励槽蓄能速度与倍率收益',
    maxLevel: 5,
    baseCost: 100,
    costStep: 90,
    unitLabel: '+10% / 级',
  },
  {
    id: 'score',
    name: '表现增幅',
    desc: '永久提升金币、踩怪与奖励关表现得分',
    maxLevel: 5,
    baseCost: 120,
    costStep: 110,
    unitLabel: '+8% / 级',
  },
];

export const BIOMES = [
  {
    id: 'skyline',
    name: '晴空浮岛',
    skyTop: 0x1d4ed8,
    skyHorizon: 0x7dd3fc,
    fogColor: 0x93c5fd,
    ambientColor: 0xe0f2fe,
    sunColor: 0xfff7ed,
    groundTop: 0x22c55e,
    groundBody: 0x92400e,
    groundTrim: 0xfacc15,
    accentGlow: 0x38bdf8,
  },
  {
    id: 'overpass',
    name: '霓虹高架',
    skyTop: 0x312e81,
    skyHorizon: 0xfb7185,
    fogColor: 0xfda4af,
    ambientColor: 0xfce7f3,
    sunColor: 0xfdba74,
    groundTop: 0x334155,
    groundBody: 0x1e293b,
    groundTrim: 0x38bdf8,
    accentGlow: 0xf43f5e,
  },
  {
    id: 'underground',
    name: '星晶地脉',
    skyTop: 0x1e1b4b,
    skyHorizon: 0x4c1d95,
    fogColor: 0x3b0764,
    ambientColor: 0xc4b5fd,
    sunColor: 0x67e8f9,
    groundTop: 0x4338ca,
    groundBody: 0x1e1b4b,
    groundTrim: 0x22d3ee,
    accentGlow: 0xa855f7,
  },
];

export const BONUS_PALETTES = {
  super: {
    name: '云端金殿 · 超级奖励',
    skyTop: 0xf59e0b,
    skyHorizon: 0xfef08a,
    fogColor: 0xfde68a,
    ambientColor: 0xfffbeb,
    sunColor: 0xffffff,
  },
  warp: {
    name: '时空虫洞 · 穿越奖励',
    skyTop: 0x090418,
    skyHorizon: 0x2e1065,
    fogColor: 0x1e1b4b,
    ambientColor: 0xa5f3fc,
    sunColor: 0xf472b6,
  },
};

export function getCharacterById(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export function getMountById(id) {
  return MOUNTS.find((m) => m.id === id) || MOUNTS[0];
}

export function getPetById(id) {
  return PETS.find((p) => p.id === id) || PETS[0];
}
