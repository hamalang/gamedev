# Rust — First Night prototype

- Platform: Steam
- Snapshot date: 2026-12-18
- Captured rank: 9
- Research key: steam-252490
- Store page: https://store.steampowered.com/app/252490/

## Reference material

- references/store-evidence.json preserves the captured store description, metadata and public review sample.
- references/research-profile.json records the evidence-based product analysis and sources.
- analysis.md explains how the documented survival loop maps to this prototype.

## Run locally

From this directory, run:

    python3 -m http.server 8000

Open http://127.0.0.1:8000/ in a browser. The prototype has no build step, external assets or network service.

Wake on a small island, gather wood, stone, fiber, food and water, craft a stone hatchet or campfire, and build a shelter before night. Move with WASD or the arrow keys. Press E to gather, F to eat, G to drink and R to rest in a shelter. Aim with the mouse and hold the button to defend against local wolves and raiders. Touch movement controls are available on narrow screens. Progress is saved in this browser.

This is an original offline survival drill. It does not include Rust assets, maps, networking, servers, wipes, vehicles, electricity, farming, monuments, clans, trading, raids, anti-cheat, or the full production economy. Resource values, combat, timing and craft recipes are local demonstration rules. See analysis.md for the evidence scope and fidelity limits.
