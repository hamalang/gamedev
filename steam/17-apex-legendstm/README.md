# Apex Legends™ · Frontier Drop

- Platform: Steam
- Snapshot date: 2026-12-18
- Captured rank: 17 in the Steam concurrent-player snapshot
- Research key: steam-1172470
- Store: https://store.steampowered.com/app/1172470/

## Reference material

- references/store-evidence.json contains the captured Steam description, screenshots, metadata, concurrent-player snapshot, and one public review.
- references/research-profile.json records the supplied product analysis, source notes, review caveat, and open questions.
- [analysis.md](analysis.md) maps the evidence to the demo and records its limits.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. The prototype uses plain HTML, CSS, Canvas 2D, and JavaScript with no build step or external asset dependency.

## Play

Choose one of the three local Legend roles and a landing site, then select **Drop into the Ring**. Fight six simulated opponents across three small squads, collect nearby supplies, use the selected tactical, and try to eliminate every rival squad or survive the full local round.

- **WASD / arrow keys:** move
- **Mouse:** aim; hold left mouse button in the arena to fire
- **Space:** fire
- **R:** reload
- **Q:** use the selected tactical
- **E:** collect nearby supplies
- **Touch:** move with the on-screen pad, aim and fire by dragging the arena, and use **FIRE**, the tactical, **Reload**, and **Collect Supplies** buttons
- **Return to lobby:** start another match with a different role or landing site

The three local roles are **Phase** (short dash with temporary damage immunity), **Medic** (close-range squad healing), and **Scout** (briefly reveals rivals). Knockdowns and time survived add to a local field record stored in browser storage when available.

## Scope

The supplied Steam listing describes a free-to-play hero shooter with Legends who have different abilities, tactical squad play, and Battle Royale. This prototype translates those broad ideas into a short, offline top-down exercise. Its three Legends are original role stand-ins, and its fictional Rift Coast map, six opponents, two allies, demo automatic weapon, ring schedule, loot, combat tuning, controls, and scoring are invented for this page.

The supplied store snapshot does not define the current live map rotation, matchmaking, weapon balance, complete roster behavior, server-side combat rules, or account progression. The demo has no networking, matchmaking, accounts, Steam integration, official game assets, purchases, or server-backed progression, and it does not establish production parity with the live game.
