# Whiteout Survival · Frosthaven prototype

- Platform: iOS
- Snapshot date: 2026-12-18
- Captured rank: 8
- Research key: ios-6443575749
- Store: https://apps.apple.com/us/app/whiteout-survival/id6443575749?uo=4

## Reference material

- references/store-evidence.json contains the captured App Store description, screenshots, metadata, and recent review sample.
- references/research-profile.json contains the evidence-based product analysis and feedback notes.
- analysis.md explains how the documented systems map to this local prototype and which values are assumptions.

## Run locally

Serve this folder with Python 3:

    python3 -m http.server 8000

Open http://127.0.0.1:8000/ in a desktop or mobile browser. The prototype has no build step and no external asset or runtime dependency.

## Included loop

- Manage woodcutters, hunters, cooks, and medics; role changes affect supplies and morale.
- Keep the central furnace warm and start an eight-second upgrade project.
- Restore shelter and a cookhouse with local resource costs.
- Collect a daily supply cache and mark three small settlement tasks.
- Switch between Settlement, Heroes, and Frontier views.
- Recruit from a small original hero roster, select a squad, and train the shared hero level.
- Send an eight-second expedition, go ice fishing, dig one hidden cache, and request simulated alliance help.
- Save settlement progress in this browser's local storage.

The visuals are original CSS illustrations. Production rules, costs, timings, rewards, and progression values are demonstration choices because the captured evidence describes system types but does not publish the live economy. The prototype has no Century Games artwork, account, alliance network, purchases, advertisements, server events, or multiplayer combat. See analysis.md for the fidelity boundary.
