# Bubble Bay · Toon Blast prototype

- Platform: Google Play
- Evidence snapshot: December 18, 2026
- Research key: `android-net.peakgames.toonblast`
- Store listing: https://play.google.com/store/apps/details?id=net.peakgames.toonblast&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured listing, screenshots, metadata, and recent review sample.
- `references/research-profile.json` describes the product loop, evidence limits, and design considerations.
- [analysis.md](analysis.md) maps supported store evidence to this local implementation and records prototype limits.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8002
~~~

Open http://127.0.0.1:8002/. The prototype uses plain HTML, CSS, and JavaScript with no build step or external runtime dependencies. The game saves progress in this browser's local storage.

## Play

Tap a connected group of two or more cubes to pop it. Larger groups leave a rocket, bomb, or disco star behind; tap that special cube for its blast. Clear cubes beside the wooden crates to chip them and collect star-marked cubes to finish both level goals before moves run out. Select Hammer, Row Blast, or Column, then tap a board cell to aim the booster. Restart resets the current level; winning opens the next level.

The Episodes, Teams, Events, and Shop controls are small local previews of the longer loops described by the listing. The team gift, coins, stars, levels, and boosters are simulated and saved locally.

## Scope

Bubble Bay is an offline, original-art puzzle prototype inspired by the public listing. Its board, level values, booster counts, obstacle behavior, star placements, rewards, and level progression are invented demo rules rather than a reconstruction of the live game. Team activity, billing, advertisements, device sync, server events, and other players are not connected. See [analysis.md](analysis.md) for the evidence mapping and unknowns.
