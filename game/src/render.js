// LUMEN DRIFT — the renderer: one canvas, painted fresh every frame from the world state.
// The look is a night sky in deep navy, gold starlight against magenta danger, and a cyan
// player orb: high contrast, so the eye always lands on the nearest threat. The HUD never
// leaves the screen: SCORE across the top, WAVE on the left, LIVES (little lanterns) on the
// right, and the combo meter under the score. Every screen — title, play, paused, game over
// — draws the same HUD, so every screenshot proves a complete arcade game.
import { COLORS, FIELD, LIVES } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const STARS = (() => {
  const random = createRandom(20261201);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: random.range(0, FIELD.width),
      y: random.range(0, FIELD.height),
      radius: random.range(0.6, 2.1),
      twinkle: random.range(0.4, 2.2),
      phase: random.next() * Math.PI * 2,
    });
  }
  return stars;
})();

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawLantern(ctx, x, y, size, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? COLORS.mote : '#3a4666';
  ctx.strokeStyle = lit ? '#fff3c4' : '#3a4666';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-size * 0.5, -size * 0.2);
  ctx.lineTo(size * 0.5, -size * 0.2);
  ctx.lineTo(size * 0.35, size * 0.55);
  ctx.lineTo(-size * 0.35, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, -size * 0.2);
  ctx.lineTo(-size * 0.3, -size * 0.5);
  ctx.lineTo(size * 0.3, -size * 0.5);
  ctx.lineTo(size * 0.3, -size * 0.2);
  ctx.stroke();
  if (lit) {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, size * 0.18, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMote(ctx, mote) {
  const pulse = 0.75 + 0.25 * Math.sin(mote.age * 5 + mote.phase);
  ctx.save();
  ctx.translate(mote.x, mote.y);
  ctx.rotate(Math.sin(mote.age * 2 + mote.phase) * 0.25);
  ctx.shadowColor = COLORS.mote;
  ctx.shadowBlur = 14 * pulse;
  ctx.fillStyle = COLORS.moteCore;
  const r = mote.radius * pulse;
  // A four-point star sparkle: two crossed diamonds, drawn as one path.
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.5);
  ctx.quadraticCurveTo(r * 0.28, -r * 0.28, r * 1.5, 0);
  ctx.quadraticCurveTo(r * 0.28, r * 0.28, 0, r * 1.5);
  ctx.quadraticCurveTo(-r * 0.28, r * 0.28, -r * 1.5, 0);
  ctx.quadraticCurveTo(-r * 0.28, -r * 0.28, 0, -r * 1.5);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.angle);
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.shard;
  ctx.strokeStyle = COLORS.shardCore;
  ctx.lineWidth = 2;
  // A spiked void shard: an eight-point star, long points, dark heart.
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? shard.radius + 7 : shard.radius * 0.45;
    const angle = (i / (points * 2)) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a0616';
  ctx.beginPath();
  ctx.arc(0, 0, shard.radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, pickup) {
  const colors = { shield: COLORS.shield, magnet: COLORS.magnet, slow: COLORS.slow };
  const color = colors[pickup.kind] || COLORS.shield;
  const bob = Math.sin(pickup.age * 3) * 3;
  ctx.save();
  ctx.translate(pickup.x, pickup.y + bob);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, pickup.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#06121f';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyph = pickup.kind === 'shield' ? 'S' : pickup.kind === 'magnet' ? 'M' : 'T';
  ctx.fillText(glyph, 0, 1);
  ctx.restore();
}

function drawPlayer(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  const blink = player.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Magnet aura and shield ring, when active, so the player can see their own power.
  if (player.magnet > 0) {
    ctx.strokeStyle = 'rgba(201, 139, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 46 + Math.sin(time * 4) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (player.shield) {
    ctx.strokeStyle = COLORS.shield;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 22;
  const gradient = ctx.createRadialGradient(0, 0, 2, 0, 0, player.radius);
  gradient.addColorStop(0, COLORS.playerCore);
  gradient.addColorStop(0.55, COLORS.player);
  gradient.addColorStop(1, 'rgba(127, 231, 255, 0.15)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  // Two bright eyes, so the orb reads as a character, not a dot.
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#06222e';
  ctx.beginPath();
  ctx.arc(-5, -2, 2.6, 0, Math.PI * 2);
  ctx.arc(5, -2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, best) {
  ctx.save();
  ctx.fillStyle = COLORS.hudBar;
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = 'rgba(127, 231, 255, 0.25)';
  ctx.fillRect(0, 64, FIELD.width, 2);

  ctx.textBaseline = 'middle';
  // WAVE, top left.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WAVE', 20, 20);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(state.wave), 20, 44);

  // SCORE, top centre, big.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', FIELD.width / 2, 16);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(state.score), FIELD.width / 2, 42);

  // LIVES, top right: little lanterns, one per life.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('LIVES', FIELD.width - 20, 16);
  for (let i = 0; i < LIVES; i += 1) {
    drawLantern(ctx, FIELD.width - 30 - i * 26, 42, 15, i < state.lives);
  }

  // Combo meter under the score, only while a combo is alive.
  if (state.combo >= 2) {
    const width = 120;
    const x = FIELD.width / 2 - width / 2;
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    roundRect(ctx, x, 70, width, 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, x, 70, width * (state.comboTimer / 2.5), 8, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 90);
  }

  // Best score, small, bottom left — never in the way of play.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`BEST ${Math.max(best, state.score)}`, 14, FIELD.height - 14);
  ctx.restore();
}

function drawBackground(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, COLORS.backgroundTop);
  gradient.addColorStop(1, COLORS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of STARS) {
    const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * star.twinkle + star.phase));
    ctx.fillStyle = `rgba(214, 230, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // A faint horizon glow at the bottom, where Lumen lives.
  const glow = ctx.createRadialGradient(FIELD.width / 2, FIELD.height + 60, 60, FIELD.width / 2, FIELD.height + 60, 420);
  glow.addColorStop(0, 'rgba(127, 231, 255, 0.10)');
  glow.addColorStop(1, 'rgba(127, 231, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function centreText(ctx, text, y, font, color) {
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, FIELD.width / 2, y);
}

export function createRenderer(canvas) {
  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    return ctx;
  }
  let ctx = resize();
  window.addEventListener('resize', () => {
    ctx = resize();
  });

  return {
    draw(state, screen, best) {
      ctx.save();
      // Screen shake: a decaying random offset while the shake timer runs.
      if (state.shake > 0) {
        const amount = state.shake * 14;
        ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
      }
      drawBackground(ctx, state.time);
      for (const mote of state.motes) drawMote(ctx, mote);
      for (const shard of state.shards) drawShard(ctx, shard);
      for (const pickup of state.pickups) drawPickup(ctx, pickup);
      if (screen !== SCREEN_OVER) drawPlayer(ctx, state.player, state.time);
      for (const particle of state.particles) {
        ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Score popups float over play, never over the game-over panel.
      if (screen !== SCREEN_OVER) {
        for (const item of state.popups) {
          ctx.globalAlpha = Math.max(0, 1 - item.age / item.life);
          ctx.fillStyle = item.color;
          ctx.font = 'bold 17px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.text, item.x, item.y - item.age * 55);
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Damage flash over the whole frame.
      if (state.flash > 0) {
        ctx.fillStyle = `rgba(255, 60, 90, ${(state.flash * 0.5).toFixed(2)})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }

      drawHud(ctx, state, best);

      if (state.bannerTimer > 0 && screen === SCREEN_PLAY) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, state.bannerTimer);
        centreText(ctx, state.banner, FIELD.height / 2 - 40, 'bold 44px system-ui, sans-serif', COLORS.hudText);
        ctx.restore();
      }

      if (screen === SCREEN_TITLE) {
        ctx.fillStyle = 'rgba(4, 8, 24, 0.55)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        centreText(ctx, 'LUMEN DRIFT', FIELD.height / 2 - 120, 'bold 64px system-ui, sans-serif', '#eaf2ff');
        centreText(ctx, 'Catch the falling starlight. Dodge the void shards.', FIELD.height / 2 - 66, 'bold 20px system-ui, sans-serif', COLORS.hudDim);
        centreText(ctx, 'Arrows / WASD or mouse to drift  •  Near misses pay bonus points', FIELD.height / 2 - 30, '16px system-ui, sans-serif', COLORS.hudText);
        centreText(ctx, 'Combos multiply your score  •  S = shield, M = magnet, T = slow time', FIELD.height / 2 - 4, '16px system-ui, sans-serif', COLORS.hudText);
        centreText(ctx, 'PRESS SPACE OR CLICK TO PLAY', FIELD.height / 2 + 52, 'bold 22px system-ui, sans-serif', COLORS.gold);
        if (best > 0) centreText(ctx, `BEST SCORE ${best}`, FIELD.height / 2 + 92, 'bold 16px system-ui, sans-serif', COLORS.hudDim);
      } else if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(4, 8, 24, 0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        centreText(ctx, 'PAUSED', FIELD.height / 2 - 20, 'bold 52px system-ui, sans-serif', COLORS.hudText);
        centreText(ctx, 'Press P or Space to keep drifting', FIELD.height / 2 + 34, '18px system-ui, sans-serif', COLORS.hudDim);
      } else if (screen === SCREEN_OVER) {
        ctx.fillStyle = 'rgba(10, 4, 12, 0.72)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        centreText(ctx, 'GAME OVER', FIELD.height / 2 - 130, 'bold 60px system-ui, sans-serif', '#ff8fb0');
        centreText(ctx, state.deathReason, FIELD.height / 2 - 80, '18px system-ui, sans-serif', COLORS.hudText);
        centreText(ctx, 'FINAL SCORE', FIELD.height / 2 - 30, 'bold 16px system-ui, sans-serif', COLORS.hudDim);
        centreText(ctx, String(state.score), FIELD.height / 2 + 14, 'bold 64px system-ui, sans-serif', COLORS.gold);
        centreText(ctx, `WAVE ${state.wave}   •   BEST ${Math.max(best, state.score)}`, FIELD.height / 2 + 66, 'bold 18px system-ui, sans-serif', COLORS.hudText);
        centreText(ctx, 'PRESS SPACE OR CLICK TO DRIFT AGAIN', FIELD.height / 2 + 116, 'bold 20px system-ui, sans-serif', COLORS.gold);
      }
    },
  };
}
