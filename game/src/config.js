// LUMEN DRIFT — tuning and look. One place for every number the game balances on, so a
// change to the feel of the game is a change here, never a hunt through the logic.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;
export const BEST_KEY = 'lumen-drift-best';

export const PLAYER = {
  radius: 15,
  speed: 430,
  startX: FIELD.width / 2,
  startY: FIELD.height - 110,
  invulnSeconds: 1.6,
  magnetSeconds: 6,
  slowSeconds: 5,
};

export const LIVES = 3;
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 8;
export const NEAR_MISS_RADIUS = 58;
export const NEAR_MISS_POINTS = 25;

export const MOTE_POINTS = 10;
export const WAVE_BONUS = 100;

/** Fall speed and spawn pressure grow with the wave; the numbers below keep wave 1 gentle. */
export function waveTuning(wave) {
  return {
    fallSpeed: 92 + wave * 15,
    shardSpeed: 150 + wave * 18,
    spawnInterval: Math.max(0.3, 0.92 - wave * 0.055),
    shardChance: Math.min(0.52, 0.24 + wave * 0.03),
    quota: 12 + wave * 3,
  };
}

export const COLORS = {
  backgroundTop: '#0a1030',
  backgroundBottom: '#05060f',
  hudBar: 'rgba(4, 8, 24, 0.72)',
  hudText: '#eaf2ff',
  hudDim: '#8fa3c8',
  mote: '#ffd76a',
  moteCore: '#fff3c4',
  shard: '#ff4d7e',
  shardCore: '#ff8fb0',
  player: '#7fe7ff',
  playerCore: '#ffffff',
  shield: '#5df2c8',
  magnet: '#c98bff',
  slow: '#8dff6a',
  danger: '#ff5a5a',
  gold: '#ffd76a',
};
