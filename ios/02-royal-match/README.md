# Royal Match

- Platform: iOS
- Snapshot date: 2026-12-18
- Rank: 2
- Research key: ios-1482155847
- Store: https://apps.apple.com/us/app/royal-match/id1482155847?uo=4

## Reference material

- `references/store-evidence.json`: App Store description, screenshots, metadata, and review sample.
- `references/research-profile.json`: evidence-based product analysis.

## Prototype

Serve this directory with `python3 -m http.server 8000`, then open `http://127.0.0.1:8000/` in a browser. The mobile-first prototype implements an original-art match-3 slice: adjacent swaps, limited moves, color goals, crates, rockets, TNT, light balls, cascades, coins, lives, castle stars, local saving, and a few local boosters.

This is a self-contained recreation of the documented loop. It does not use Royal Match assets, network services, advertisements, accounts, purchases, or the original level catalog. Unknown economy values, server events, and exact obstacle rules are recorded in `analysis.md`.
