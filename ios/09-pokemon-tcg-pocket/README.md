# Pokémon TCG Pocket — Pocket Atlas prototype

- Platform: iOS
- Snapshot date: 2026-12-18
- Captured rank: 9
- Research key: ios-6479970832
- Store: https://apps.apple.com/us/app/pok%C3%A9mon-tcg-pocket/id6479970832?uo=4

## Evidence and prototype

The supplied `references/store-evidence.json` preserves the App Store description, screenshots, metadata, and recent review sample. `references/research-profile.json` records the evidence-based product analysis. `analysis.md` maps those documented loops to this local implementation and records the unknowns.

This folder contains an original-art browser prototype inspired by the documented daily pack, collection, binder, and short battle loops. It uses invented creature names and CSS illustrations rather than Pokémon artwork or game assets.

## Run locally

From this folder, run:

```sh
python3 -m http.server 8000
```

Open `http://127.0.0.1:8000/` in a current browser. There is no build step, external dependency, account, or network service.

## Included loop

- Open two daily card packs with a reveal sequence and a weekly featured pack.
- Add cards to the local binder, inspect rarity and type, and track collection progress.
- Build a three-card pocket deck from collected cards.
- Play a short solo battle with attack, charge, retreat, and auto-battle actions.
- Earn local tickets and experience from battles; progress persists in browser storage.

The live game's exact card pool, rules, drop rates, trade eligibility, battle economy, ranked rewards, account recovery, and social services are not disclosed by the captured evidence and are not reproduced here.
