# Dota 2

- Platform: Steam
- Snapshot date: 2026-12-18
- Rank: 3
- Research key: steam-570
- Store: https://store.steampowered.com/app/570/

## Reference material

- references/store-evidence.json: collected Steam description, metadata, screenshots, and review sample.
- references/research-profile.json: evidence-based product analysis.

## Prototype

Serve this directory with python3 -m http.server 8000, then open http://127.0.0.1:8000/. The browser prototype is an original-art lane-push slice: choose a lane, move a hero, last-hit waves for gold and experience, cast four skills, buy items, defend allied towers, and push toward the enemy Ancient. It includes a small bot wave, towers, a Grove Titan neutral objective, level-ups, and local progress.

The prototype expresses the documented Dota 2 loop without Valve assets, original heroes, online matchmaking, a server-authoritative simulation, or the complete hero/item/map catalog. Exact balance, matchmaking, rules, and live events are unknown from the supplied references and are recorded in analysis.md.

