# Lumen Drift

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/iosai2035/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/iosai2035/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game: steer Lumen, a little light-orb, through a night sky. Catch the
falling golden starlight, dodge the magenta void shards, and chase the combo.

## How to play

- **Move:** Arrow keys / WASD, or steer with the mouse — Lumen chases the pointer.
- **Catch** golden starlight motes: each one scores 10 points times your combo.
- **Combo:** catch motes quickly in a row to raise the multiplier, up to x8. It fades after
  2.5 seconds without a catch.
- **Near miss:** let a void shard brush past you without touching and it pays a bonus —
  the riskier the play, the richer the score.
- **Dodge** the void shards: one touch costs a life. You have 3 lantern-lives.
- **Pickups:** S = shield (survive one hit), M = magnet (pulls motes to you), T = slow time.
- **Waves:** catch each wave's quota of motes to clear it for a bonus; the storm gets
  faster, denser and trickier every wave.
- **P** pauses, **M** mutes, **Space / Enter / click** starts and restarts instantly.

## Scoring

- Starlight mote: 10 points × current combo (x1–x8)
- Near miss (a shard brushes past): 25 points × current combo
- Wave clear bonus: 100 points × the wave just cleared
- Combo builds by catching motes within 2.5 seconds of each other and resets when a
  shard hits you or the timer runs out

Open `game/index.html` in desktop Chrome, or serve the folder:

```
node serve.ts
```

then open http://localhost:8080. No network requests, no build step, no files outside
`game/` — all sound is synthesised live with the Web Audio API.

## Layout

- `game/index.html` — the page, a 960x640 canvas that fits the window
- `game/src/config.js` — tuning, colours and wave balance
- `game/src/random.js` — seeded random, so a seed replays the same sky
- `game/src/audio.js` — synthesised sound effects (Web Audio, no audio files)
- `game/src/input.js` — keyboard and mouse, edge-triggered actions
- `game/src/world.js` — simulation: spawning, collision, combo, waves, lives
- `game/src/render.js` — canvas painting: sky, entities, HUD, title/pause/game-over
- `game/src/shots.js` — staged screenshot scenes with an autopilot
- `game/src/main.js` — boot and the fixed-timestep game loop
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game's own code in a browser

---

<sub>Entered on [make.fun](https://make.fun/?ref=57z043hx&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
