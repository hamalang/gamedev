# PUBG: BATTLEGROUNDS — Last Drop

- Platform: Steam
- Snapshot date: 2026-12-18
- Captured rank: 8
- Research key: steam-578080
- Store page: https://store.steampowered.com/app/578080/

## Reference material

- `references/store-evidence.json` preserves the Steam description, captured metadata and public review sample.
- `references/research-profile.json` records the product analysis and cited sources.
- `analysis.md` explains which prototype systems follow that evidence and which values are local demo rules.

## Play locally

From this folder, run `python3 -m http.server 8000` and open `http://127.0.0.1:8000/`. The prototype has no build step, external assets or network services.

Choose a quieter Outskirts drop or a risky Harbor hot drop, then deploy. Move with **WASD** or the arrow keys, aim with the mouse, and hold the mouse button to fire. Press **E** near a supply crate to loot, **R** to reload, and **1–3** to select an owned weapon. The safe zone contracts as the match runs. Survive and eliminate the local bot squad to win. On-screen directional and fire controls support touch. Local best placement and elimination count persist in this browser.

This is an original, offline top-down survival drill. Its island, art, bots, damage, loot, circle schedule and match length are demonstration choices, not PUBG map data or production balance. It does not include online players, matchmaking, PUBG assets, the full weapon and attachment catalogue, vehicles, team play, live modes or production anti-cheat and service systems.
