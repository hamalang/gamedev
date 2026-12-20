# Overwatch® · Beaconfall Drill

- Platform: Steam
- Evidence snapshot: 2026-12-18
- Captured rank: 18 in the Steam concurrent-player snapshot
- Research key: steam-2357570
- Store listing: https://store.steampowered.com/app/2357570/

## Reference material

- `references/store-evidence.json` contains the captured listing, metadata, player snapshot, screenshots, and six public reviews. `references/research-profile.json` records the evidence-based product profile and review caveats.
- [analysis.md](analysis.md) summarizes the evidence and maps it to this local prototype.

## Run locally

From this directory, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. The prototype uses plain HTML, CSS, Canvas 2D, and JavaScript, with no build step or external asset dependency.

## Play

Choose Warden, Medic, or Ranger and start a 5v5 or 6v6 local control match. Move into the Beacon ring, help your simulated team capture and hold it, and stop the rival bots from scoring. The short demo round ends when a team reaches 50 points or the 90-second timer runs out.

- **WASD / arrow keys:** move
- **Mouse:** aim; hold the left mouse button in the arena to fire
- **Space:** fire
- **R:** reload
- **Q:** use your selected hero ability
- **Touch:** use the movement pad, drag in the arena to aim and fire, and hold **FIRE**
- **Back to hero select:** choose a different hero or team size for another match

Warden gains a temporary shield, Medic restores nearby allies, and Ranger makes a short protected dash. These original kits express three broad team roles and do not copy current Overwatch heroes.

## Scope

The supplied Steam description identifies Overwatch as a free-to-play, always-on, evolving team-based action game set in an optimistic future, with 5v5 or 6v6 battlefield brawls. Beaconfall Drill translates those broad cues into a short, offline objective match. Its heroes, Meridian map, team behavior, objective rules, scores, timers, weapons, combat balance, and controls are prototype assumptions.

There is no matchmaking, account linking, human team, network service, live roster, official art or audio, store, purchases, or server-side progression. The small snapshot does not establish the live client’s current hero roster, maps, modes, matchmaking, penalty rules, or balance, so this prototype does not claim production parity.
