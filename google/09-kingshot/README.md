# Kingshot · Ashfall County prototype

- Platform: Google Play
- Snapshot date: 2026-12-18
- Captured rank: 9
- Research key: android-com.run.tower.defense
- Store: https://play.google.com/store/apps/details?id=com.run.tower.defense&hl=en&gl=us

## Reference material

- references/store-evidence.json contains the captured Google Play description, metadata, screenshots, and recent review sample.
- references/research-profile.json contains the evidence-based product analysis and feedback notes.
- analysis.md maps the documented systems to this local prototype and records the fidelity boundary.

## Run locally

From this folder, serve the files with Python 3:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a desktop or mobile browser. There is no build step, external asset, or runtime dependency.

## Included loop

- Assign workers, hunters, chefs, and medics; roles affect resources, health, and morale.
- Collect a local supply cache and keep the settlement stocked.
- Start an eight-second Town Hall improvement that increases population capacity.
- Change between three local laws with different production and morale effects.
- Recruit original heroes, select a squad, and train guards to raise power.
- Send an eight-second expedition, prepare the watch against a patrol, and request a simulated alliance crate.
- Save county progress in local storage.

The visual language and rules are original demonstration content. Production costs, timers, rewards, combat formulas, player competition, alliances, purchases, and server behavior are not disclosed by the captured evidence and are not reproduced here. See analysis.md for the evidence scope and limitations.
