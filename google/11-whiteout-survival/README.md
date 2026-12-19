# Whiteout Survival · Frosthaven prototype

- Platform: Google Play
- Snapshot date: 2026-12-18
- Captured rank: 11 in the U.S. Google Play games grossing snapshot
- Research key: `android-com.gof.global`
- Store: https://play.google.com/store/apps/details?id=com.gof.global&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured Google Play listing, metadata, screenshots, and recent review sample.
- `references/research-profile.json` contains the dated product analysis, review themes, and design hypotheses.
- [analysis.md](analysis.md) explains how the evidence maps to this prototype and where its rules are assumptions.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open `http://127.0.0.1:8000/` in a desktop or mobile browser. No build step, external assets, or runtime dependency is required.

## Play the prototype

- **Settlement:** Assign residents to woodcutting, hunting, cooking, and care. Gather idle supplies, keep the central furnace warm, and restore the shelter and cookhouse.
- **Progression:** Claim a local supply cache, complete three settlement tasks, and use resources for timed furnace upgrades.
- **Heroes:** Select up to three original heroes from the roster. Their levels are shared, so a squad change does not require separate local leveling.
- **Frontier:** Send a short expedition, go ice fishing, or search a snow drift for a cache.
- **Alliance:** Open a local support panel that describes the live game's cooperative roles and simulates a neighboring camp's supplies.

The production economy, upgrade costs, timing, catches, expedition rewards, and alliance response are invented local demonstration rules. This independent browser prototype does not connect to a Google Play account, live realm, alliance, purchase service, or multiplayer combat. It uses original CSS illustrations and text rather than Whiteout Survival art. See [analysis.md](analysis.md) for the evidence mapping and limits.
