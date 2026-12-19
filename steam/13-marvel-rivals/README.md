# Marvel Rivals

- Platform: steam
- Snapshot date: 2026-12-18
- Rank: 13
- Research key: steam-2767030
- Store: https://store.steampowered.com/app/2767030/

## Reference material

- references/store-evidence.json: collected store description, screenshots, metadata, and review sample.
- references/research-profile.json: current product analysis, when available.

This standalone prototype turns the advertised team-shooter loop into a short local arena match: choose one of three original hero kits, deploy with a simulated squad, fight for a central control point, combine team-up charge, and break cover to open lanes.

## Run

Open `index.html` in a modern browser, or serve this folder with any static file server. For example, run `python3 -m http.server 8000` from this directory and open `http://localhost:8000`. No build step or dependencies are required.

## Controls

- WASD or arrow keys: move
- Pointer: aim; hold the left mouse button on the arena to fire
- Q: use the selected hero's ability
- E: activate Comet Link when the team-up meter is full
- Touch screens: use the on-screen movement pad and Fire button; tap the arena to set your aim
- Reset Match: restore the local match and return to hero selection

Deploy the squad, then stay near the Rift Core to build capture progress. A match ends when the Azure squad fills the capture meter or when the two-minute clock expires. The red squad and both teams' five AI allies are local simulations.

## Scope

The hero names, abilities, arena, capture rules, damage, health, recharge, AI, respawns, and match timing are original prototype assumptions. This is not the live game's roster, art, multiplayer, matchmaking, or backend. The supplied references do not document detailed modes, control bindings, balance values, progression rules, or monetization beyond free-to-play store pricing. See [analysis.md](analysis.md) for the evidence mapping and limits.
