# Path of Exile 2 — Ashen Reach prototype

- Platform: Steam
- Snapshot date: 2026-12-18
- Rank: 2
- Research key: steam-2694490
- Store: https://store.steampowered.com/app/2694490/

## Reference material

- references/store-evidence.json: captured Steam store description, screenshots, metadata, and review sample.
- references/research-profile.json: evidence-based product analysis and open questions.

## Run

Serve this directory with a static server, for example:

~~~bash
python3 -m http.server 8000
~~~

Then open http://127.0.0.1:8000/. The prototype is a single-player browser slice and stores character progression in local storage.

## Controls

- WASD or arrow keys: move.
- Click inside the arena: cast the selected active skill gem.
- 1, 2, 3: select Ember Lance, Storm Arc, or Frost Orb.
- Space: short dodge dash.
- Pick a support gem, spend passive points after level-ups, and walk over glowing equipment to equip it.

Defeat eight corrupted enemies to call out the Corrupted Warden. The original-art implementation focuses on the documented action RPG loop: deliberate real-time combat, boss mechanics, skill and support combinations, passive growth, loot, and a campaign objective.
