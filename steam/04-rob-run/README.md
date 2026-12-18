# ROB RUN

- Platform: Steam
- Snapshot date: 2026-12-18
- Rank: 4
- Research key: steam-4262460
- Store: https://store.steampowered.com/app/4262460/

## Reference material

- references/store-evidence.json: collected Steam description, metadata, screenshots, and review sample.
- references/research-profile.json: evidence-based product analysis.

## Prototype

Serve this directory with python3 -m http.server 8000, then open http://127.0.0.1:8000/ in a modern browser. Enter the city, move with WASD or arrow keys, and complete the bank contract from the right panel or by clicking the bank on the map. The prototype includes an original-art single-player slice of scouting, robbery, police heat, hideout upgrades, clan membership, territory raids, truces, and local saving.

The implementation models the documented core loop without original assets, online players, accounts, chat, real police matchmaking, server wipes, or backend economy. Unknowns and fidelity limits are recorded in analysis.md.
