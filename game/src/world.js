// LUMEN DRIFT — the world: everything that moves, collides and scores. The player is a
// little light-orb, Lumen, drifting through a night sky. Golden starlight motes fall in
// currents; catch them to score. Magenta void shards fall too; one touch costs a life.
// Catching motes quickly in a row builds a combo multiplier (up to x8). A shard that
// brushes past without touching pays a near-miss bonus — the riskier the play, the richer
// the score. Every wave's quota of motes clears the wave for a bonus and raises the storm.
//
// The world is pure simulation: step(dt, move) advances one fixed step and returns an event
// bitmask the loop turns into sound and announcements. Nothing here touches the canvas.
import {
  COMBO_MAX,
  COMBO_WINDOW,
  FIELD,
  LIVES,
  MOTE_POINTS,
  NEAR_MISS_POINTS,
  NEAR_MISS_RADIUS,
  PLAYER,
  WAVE_BONUS,
  waveTuning,
} from './config.js';

export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_NEAR_MISS = 16;
export const EVENT_PICKUP = 32;

export const KIND_MOTE = 'mote';
export const KIND_SHARD = 'shard';
export const KIND_SHIELD = 'shield';
export const KIND_MAGNET = 'magnet';
export const KIND_SLOW = 'slow';
const PICKUP_KINDS = [KIND_SHIELD, KIND_MAGNET, KIND_SLOW];

const SPAWN_PATTERNS = ['rain', 'stream', 'arc', 'gust'];

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    lives: LIVES,
    wave: 1,
    waveCaught: 0,
    waveQuota: waveTuning(1).quota,
    player: {
      x: PLAYER.startX,
      y: PLAYER.startY,
      radius: PLAYER.radius,
      invuln: 0,
      shield: false,
      magnet: 0,
      slow: 0,
    },
    motes: [],
    shards: [],
    pickups: [],
    particles: [],
    popups: [],
    spawnTimer: 0.6,
    pickupTimer: 14,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    flash: 0,
    hitStop: 0,
    over: false,
    deathReason: '',
    best: 0,
  };

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.next() * Math.PI * 2;
      const velocity = speed * (0.4 + random.next() * 0.8);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 0.5 + random.next() * 0.35,
        age: 0,
        color,
        size: 2 + random.next() * 3,
      });
    }
  }

  function popup(x, y, text, color) {
    // Keep popups on the field: one caught near the bottom edge still reads whole.
    // Cap how many float at once, so a hot streak does not print over itself.
    if (state.popups.length >= 6) state.popups.shift();
    state.popups.push({ x, y: Math.min(y, FIELD.height - 70), text, color, age: 0, life: 0.75 });
  }

  function spawnMote(x, y, speed) {
    state.motes.push({
      x: x ?? random.range(24, FIELD.width - 24),
      y: y ?? -16,
      radius: 9,
      speed: speed ?? waveTuning(state.wave).fallSpeed * random.range(0.85, 1.25),
      sway: random.range(0.6, 1.6),
      phase: random.next() * Math.PI * 2,
      age: 0,
    });
  }

  function spawnShard(x, y, speed) {
    state.shards.push({
      x: x ?? random.range(24, FIELD.width - 24),
      y: y ?? -20,
      radius: 14,
      speed: speed ?? waveTuning(state.wave).shardSpeed * random.range(0.9, 1.3),
      spin: random.range(-2.4, 2.4),
      angle: random.next() * Math.PI * 2,
      close: false,
      passed: false,
    });
  }

  function spawnPickup() {
    const kind = random.pick(PICKUP_KINDS);
    state.pickups.push({
      x: random.range(40, FIELD.width - 40),
      y: -18,
      radius: 13,
      speed: 70,
      kind,
      age: 0,
    });
  }

  /** One spawn pattern: rain scatters, stream pours a column, arc sweeps a curve, gust blows sideways. */
  function spawnPattern() {
    const tuning = waveTuning(state.wave);
    const pattern = random.pick(SPAWN_PATTERNS);
    const shard = random.next() < tuning.shardChance;
    if (pattern === 'stream') {
      const x = random.range(60, FIELD.width - 60);
      for (let i = 0; i < 3; i += 1) spawnMote(x + random.range(-14, 14), -16 - i * 34);
      if (shard) spawnShard(x + random.range(-40, 40), -16);
    } else if (pattern === 'arc') {
      const centre = random.range(140, FIELD.width - 140);
      for (let i = 0; i < 5; i += 1) {
        const t = (i / 4) * Math.PI;
        spawnMote(centre + Math.cos(t) * 130, -16 - Math.sin(t) * 40);
      }
      if (shard) spawnShard(centre, -16);
    } else if (pattern === 'gust') {
      for (let i = 0; i < 4; i += 1) spawnMote(random.range(24, FIELD.width - 24), -16 - i * 26);
      if (shard) spawnShard(random.range(24, FIELD.width - 24), -16);
    } else {
      if (shard) spawnShard();
      else spawnMote();
    }
  }

  function clearWave() {
    const bonus = WAVE_BONUS * state.wave;
    state.score += bonus;
    // The banner announces the new wave from the centre; the bonus note rides just under
    // the HUD, clear of the banner and of wherever Lumen happens to be.
    popup(FIELD.width / 2, 118, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffd76a');
    state.wave += 1;
    state.waveCaught = 0;
    state.waveQuota = waveTuning(state.wave).quota;
    state.banner = `WAVE ${state.wave}`;
    state.bannerTimer = 1.8;
  }

  function hitShard(shard) {
    const player = state.player;
    if (player.shield) {
      player.shield = false;
      burst(shard.x, shard.y, '#5df2c8', 18, 180);
      popup(player.x, player.y - 30, 'SHIELD SAVED YOU', '#5df2c8');
      shard.passed = true;
      shard.y = FIELD.height + 40;
      return EVENT_PICKUP;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    player.invuln = PLAYER.invulnSeconds;
    state.shake = 0.45;
    state.flash = 0.35;
    state.hitStop = 0.07;
    burst(player.x, player.y, '#ff4d7e', 26, 260);
    burst(player.x, player.y, '#7fe7ff', 14, 200);
    state.deathReason = state.lives === 0
      ? 'A void shard struck Lumen down.'
      : 'A void shard tore through Lumen.';
    // The shard is spent: it must not also pay a near-miss bonus as it falls away.
    shard.passed = true;
    shard.y = FIELD.height + 40;
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function catchMote(mote) {
    state.combo = Math.min(state.combo + 1, COMBO_MAX);
    state.comboTimer = COMBO_WINDOW;
    const points = MOTE_POINTS * state.combo;
    state.score += points;
    state.waveCaught += 1;
    burst(mote.x, mote.y, '#ffd76a', 10, 140);
    if (state.combo >= 3) {
      // A wider sideways jitter, so two catches in the same spot do not print on top of each other.
      popup(mote.x + random.range(-52, 52), mote.y - 14, `+${points}  x${state.combo}`, '#ffd76a');
    }
    let events = EVENT_CATCH;
    if (state.waveCaught >= state.waveQuota) {
      clearWave();
      events |= EVENT_WAVE;
    }
    return events;
  }

  function applyPickup(pickup) {
    const player = state.player;
    let events = EVENT_PICKUP;
    if (pickup.kind === KIND_SHIELD) {
      player.shield = true;
      popup(player.x, player.y - 30, 'SHIELD!', '#5df2c8');
    } else if (pickup.kind === KIND_MAGNET) {
      player.magnet = PLAYER.magnetSeconds;
      popup(player.x, player.y - 30, 'MAGNET!', '#c98bff');
    } else {
      player.slow = PLAYER.slowSeconds;
      popup(player.x, player.y - 30, 'SLOW TIME!', '#8dff6a');
    }
    burst(pickup.x, pickup.y, '#ffffff', 12, 160);
    return events;
  }

  function stepEntities(dt, slowFactor) {
    const player = state.player;
    for (const mote of state.motes) {
      mote.age += dt;
      mote.y += mote.speed * slowFactor * dt;
      mote.x += Math.sin(mote.age * mote.sway) * 26 * dt;
    }
    for (const shard of state.shards) {
      shard.angle += shard.spin * dt;
      shard.y += shard.speed * slowFactor * dt;
    }
    for (const pickup of state.pickups) {
      pickup.age += dt;
      pickup.y += pickup.speed * slowFactor * dt;
    }
    // Magnet pull: nearby motes drift toward Lumen while the magnet lasts.
    if (player.magnet > 0) {
      for (const mote of state.motes) {
        const dx = player.x - mote.x;
        const dy = player.y - mote.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 1 && distance < 240) {
          mote.x += (dx / distance) * 260 * dt;
          mote.y += (dy / distance) * 260 * dt;
        }
      }
    }
    state.motes = state.motes.filter((mote) => mote.y < FIELD.height + 24);
    state.shards = state.shards.filter((shard) => shard.y < FIELD.height + 40);
    state.pickups = state.pickups.filter((pickup) => pickup.y < FIELD.height + 30);
  }

  function stepParticles(dt) {
    for (const particle of state.particles) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.96;
      particle.vy *= 0.96;
    }
    state.particles = state.particles.filter((particle) => particle.age < particle.life);
    for (const item of state.popups) item.age += dt;
    state.popups = state.popups.filter((item) => item.age < item.life);
  }

  function stepCollisions() {
    const player = state.player;
    let events = 0;
    for (const mote of state.motes) {
      const distance = Math.hypot(mote.x - player.x, mote.y - player.y);
      if (distance < mote.radius + player.radius) {
        mote.y = FIELD.height + 40;
        events |= catchMote(mote);
      }
    }
    for (const pickup of state.pickups) {
      const distance = Math.hypot(pickup.x - player.x, pickup.y - player.y);
      if (distance < pickup.radius + player.radius) {
        pickup.y = FIELD.height + 40;
        events |= applyPickup(pickup);
      }
    }
    if (player.invuln <= 0) {
      for (const shard of state.shards) {
        const distance = Math.hypot(shard.x - player.x, shard.y - player.y);
        if (distance < shard.radius + player.radius - 3) {
          events |= hitShard(shard);
          break;
        }
      }
    }
    // Near miss: a shard that came close and then slipped past pays a bonus.
    for (const shard of state.shards) {
      const distance = Math.hypot(shard.x - player.x, shard.y - player.y);
      if (distance < NEAR_MISS_RADIUS) shard.close = true;
      if (shard.close && !shard.passed && shard.y > player.y + 30) {
        shard.passed = true;
        const points = NEAR_MISS_POINTS * Math.max(1, state.combo);
        state.score += points;
        popup(shard.x, shard.y - 16, `NEAR MISS +${points}`, '#ff8fb0');
        events |= EVENT_NEAR_MISS;
      }
    }
    return events;
  }

  return {
    state,
    reset() {
      state.time = 0;
      state.score = 0;
      state.combo = 0;
      state.comboTimer = 0;
      state.lives = LIVES;
      state.wave = 1;
      state.waveCaught = 0;
      state.waveQuota = waveTuning(1).quota;
      state.player.x = PLAYER.startX;
      state.player.y = PLAYER.startY;
      state.player.invuln = 0;
      state.player.shield = false;
      state.player.magnet = 0;
      state.player.slow = 0;
      state.motes = [];
      state.shards = [];
      state.pickups = [];
      state.particles = [];
      state.popups = [];
      state.spawnTimer = 0.6;
      state.pickupTimer = 14;
      state.banner = '';
      state.bannerTimer = 0;
      state.shake = 0;
      state.flash = 0;
      state.hitStop = 0;
      state.over = false;
      state.deathReason = '';
    },
    /** Jump straight to a wave (screenshot staging only): seeds the sky with that wave's storm. */
    jumpToWave(wave) {
      this.reset();
      state.wave = wave;
      state.waveQuota = waveTuning(wave).quota;
      state.banner = `WAVE ${wave}`;
      state.bannerTimer = 1.2;
      for (let i = 0; i < 8 + wave; i += 1) {
        spawnMote(random.range(24, FIELD.width - 24), random.range(40, FIELD.height * 0.6));
      }
      for (let i = 0; i < 3 + wave; i += 1) {
        spawnShard(random.range(24, FIELD.width - 24), random.range(20, FIELD.height * 0.5));
      }
    },
    /**
     * Advance one fixed step. `move` is a steering vector (keys or mouse chase); `demo`
     * runs the sky without deaths, for the title screen's attract mode.
     */
    step(dt, move, demo = false) {
      if (state.over) return 0;
      if (state.hitStop > 0) {
        state.hitStop -= dt;
        return 0;
      }
      state.time += dt;
      const player = state.player;
      const slowFactor = player.slow > 0 ? 0.55 : 1;
      // Steering: accelerate toward the wanted direction, then clamp inside the field.
      player.x += move.x * PLAYER.speed * dt;
      player.y += move.y * PLAYER.speed * dt;
      player.x = Math.max(player.radius, Math.min(FIELD.width - player.radius, player.x));
      // Stay clear of the HUD bar (64 px) so Lumen is never half-hidden behind it.
      player.y = Math.max(92, Math.min(FIELD.height - player.radius, player.y));
      if (player.invuln > 0) player.invuln -= dt;
      if (player.magnet > 0) player.magnet -= dt;
      if (player.slow > 0) player.slow -= dt;
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) state.combo = 0;
      }
      if (state.bannerTimer > 0) state.bannerTimer -= dt;
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);
      if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.2);

      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnPattern();
        state.spawnTimer = waveTuning(state.wave).spawnInterval * random.range(0.75, 1.25);
      }
      state.pickupTimer -= dt;
      if (state.pickupTimer <= 0) {
        spawnPickup();
        state.pickupTimer = random.range(12, 18);
      }
      stepEntities(dt, slowFactor);
      stepParticles(dt);
      if (demo) return 0;
      return stepCollisions();
    },
  };
}
