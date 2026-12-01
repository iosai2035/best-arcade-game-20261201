// Every sound in Lumen Drift is synthesised with the Web Audio API — no audio files, no
// network. One tiny helper builds a tone (oscillator + gain envelope); each game event gets
// its own small phrase on top of it. The context is created on the first user gesture, so
// the browser's autoplay rules never silence the game, and M mutes everything.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;
  let pad = null;

  /** A quiet two-note drone under the game, so the sky never sounds empty. */
  function startPad() {
    const ctx = ensure();
    if (!ctx || !master || pad) return;
    pad = ctx.createGain();
    pad.gain.value = 0.035;
    pad.connect(master);
    for (const freq of [110, 164.81]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(pad);
      osc.start();
    }
  }

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ type = 'sine', from = 440, to = null, seconds = 0.12, volume = 0.2, when = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || !master) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    unlock() {
      ensure();
      startPad();
    },
    toggleMute() {
      muted = !muted;
      if (context) {
        if (muted) void context.suspend();
        else void context.resume();
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A catch blip that climbs in pitch with the combo, so a hot streak sounds hot. */
    catch(combo) {
      const base = 520 + Math.min(combo, 8) * 55;
      tone({ type: 'sine', from: base, to: base * 1.5, seconds: 0.14, volume: 0.22 });
      tone({ type: 'triangle', from: base * 2, seconds: 0.08, volume: 0.08 });
    },
    nearMiss() {
      tone({ type: 'sine', from: 880, to: 1320, seconds: 0.16, volume: 0.14 });
      tone({ type: 'sine', from: 1320, to: 1760, seconds: 0.14, volume: 0.1, when: 0.05 });
    },
    hit() {
      tone({ type: 'sawtooth', from: 180, to: 55, seconds: 0.28, volume: 0.3 });
      tone({ type: 'square', from: 90, to: 40, seconds: 0.22, volume: 0.18 });
    },
    shieldBreak() {
      tone({ type: 'triangle', from: 700, to: 240, seconds: 0.2, volume: 0.22 });
    },
    pickup() {
      tone({ type: 'sine', from: 660, seconds: 0.1, volume: 0.18 });
      tone({ type: 'sine', from: 990, seconds: 0.12, volume: 0.18, when: 0.08 });
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((freq, index) => {
        tone({ type: 'triangle', from: freq, seconds: 0.18, volume: 0.16, when: index * 0.07 });
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((freq, index) => {
        tone({ type: 'sawtooth', from: freq, seconds: 0.3, volume: 0.12, when: index * 0.16 });
      });
    },
    start() {
      tone({ type: 'triangle', from: 440, to: 880, seconds: 0.18, volume: 0.18 });
    },
  };
}
