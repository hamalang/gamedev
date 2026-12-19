# War Thunder · Northern Front field exercise

- Platform: Steam
- Snapshot date: 2026-12-18
- Captured rank: 16 in the Steam concurrent-player snapshot
- Research key: steam-236390
- Store: https://store.steampowered.com/app/236390/

## Reference material

- `references/store-evidence.json` contains the captured Steam listing, metadata, concurrent-player snapshot, screenshots, and public review sample.
- `references/research-profile.json` contains the product analysis, research questions, and review-sample caveats.
- [analysis.md](analysis.md) records how the supplied evidence maps to this prototype and where the local interpretation stops.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. The demo is plain HTML, CSS, Canvas 2D, and JavaScript with no build step.

## Play

Choose a **Ground**, **Aviation**, or **Naval** branch in the hangar and deploy to the Northern Front. Capture the three marked sectors, damage opposing units, and help the allied section reach 100 battle points. Each branch has a different vehicle profile, firing cadence, ability, map treatment, and local research track.

- **WASD / arrow keys:** move
- **Mouse:** aim; hold the left mouse button in the arena to fire
- **Space:** fire
- **R:** reload
- **Q:** use the branch ability
- **E:** spot the nearest hostile unit
- **Touch:** use the on-screen movement pad, aim by dragging in the arena, and hold **FIRE**

After an exercise, research points are saved in browser storage for the selected branch. The result screen returns to the hangar so another branch can be tried.

## Scope

This is an original, offline combined-arms field exercise inspired by the supplied War Thunder evidence. The Steam listing confirms a free-to-play, cross-platform military game with aviation, armoured vehicles, naval craft, land, air, sea, PvP, and PvE play, and says that more than 3,000 vehicles are available. It does not define the live game's current vehicle statistics, maps, matchmaking, damage model, research economy, controls, or mode rules. The fictional vehicles, map, units, combat numbers, capture scoring, abilities, progression, art, and local save behavior here are therefore prototype assumptions.

The page has no network matchmaking, accounts, Steam integration, official game assets, purchases, multiplayer, or server-backed progression. It does not reproduce the commercial game's current content or establish parity with its live service.
