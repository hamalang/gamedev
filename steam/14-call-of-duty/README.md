# Call of Duty® · Signal Break field simulation

- Platform: Steam
- Snapshot date: 2026-12-18
- Captured rank: 14 in the Steam concurrent-player snapshot
- Research key: steam-1938090
- Store: https://store.steampowered.com/app/1938090/

## Reference material

- references/store-evidence.json contains the captured Steam listing, concurrent-player snapshot, screenshots, and up to 50 recent English-language reviews.
- references/research-profile.json summarizes sourced features, review signals, and open questions.
- [analysis.md](analysis.md) explains the evidence-to-prototype mapping and its limits.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/. The prototype uses plain HTML, CSS, Canvas 2D, and JavaScript; it has no build step or external runtime dependency.

## Play

Choose **Battle Royale** or **Resurgence**, then select **Deploy to training**. Fight the six local opponents, watch the safe area, collect nearby supply packs, and try to be the last operator standing. Resurgence gives the player two local redeploys. Kills and survival time are stored as a small local field record.

- **WASD / arrow keys:** move
- **Mouse:** aim; hold left mouse button in the arena to fire
- **R:** reload
- **Q:** use an armor plate
- **E:** collect the nearest supply pack
- **Touch:** move with the lower-left stick, tap the arena to aim, and hold **FIRE**; use the on-screen reload and armor buttons

## Scope

This is an original top-down training scenario. The store evidence identifies Warzone as a free-to-play combat arena with Battle Royale and Resurgence, but it does not document the live modes' maps, player counts, weapon tuning, circle timing, inventory, redeploy rules, or controls. All such demo values, the fictional training map, enemies, interface, and progression are local assumptions. The supplied Call of Duty listing also references separate Modern Warfare and Black Ops experiences; this prototype does not reproduce those campaigns or their live services. It contains no official art, network play, account data, matchmaking, storefront, or purchases.
