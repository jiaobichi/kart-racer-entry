# kart-racer-entry

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/jiaobichi/kart-racer-entry/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/jiaobichi/kart-racer-entry/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Sunset Kart Grand Prix** is an original pseudo-3D kart racer. Eight racers,
three laps of the Peach Coast Circuit at golden hour: drift the hairpins to
charge a boost, smash mystery crates for rockets, shields, stars and bananas,
and cross the chequered line first.

![Racing the Peach Coast Circuit](screenshots/2-race.jpg)

## Run it
Requires Node 22.18+ and a desktop browser. No network, no dependencies.

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly.

## How to play
- **↑ / W** accelerate, **← →** steer, **↓ / S** brake.
- **SHIFT + steer** drift; release after 0.7s+ for a drift boost (longer drift, bigger boost).
- **SPACE** use the item from a mystery crate: 🚀 rocket boost, 🛡️ shield,
  ⭐ star power (invincible, bump rivals aside), 🍌 banana (slips the kart ahead).
- Off-road grass slows you down; rival karts rubber-band so races stay close.
- HUD shows position, lap, race/best-lap time, held item and speed. **M** mutes
  the synth engine and effects.

## The circuit
A hand-built segment track with hills, sweepers and hairpins past palms, lamps
and chevron signs, under a sunset sky over the sea. Seven named AI rivals
(MIO, PIP, ZED, NOVA, KAI, UMA, REX) start ahead of you on the grid.
