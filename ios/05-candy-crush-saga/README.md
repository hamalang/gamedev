# Candy Crush Saga

- Platform: iOS
- Snapshot date: 2026-12-18
- Rank: 5
- Research key: ios-553834731
- Store: https://apps.apple.com/us/app/candy-crush-saga/id553834731?uo=4

## Reference material

- `references/store-evidence.json`: captured App Store description, screenshots, metadata, and recent review sample.
- `references/research-profile.json`: evidence-based product analysis.

## Prototype

Serve this folder with `python3 -m http.server 8000`, then open `http://127.0.0.1:8000/` in a mobile-sized browser. The portrait, touch-first prototype includes a level-map entry, an 8×8 match-three board, jelly and layered toffee goals, limited moves, striped candies, color bombs, a lollipop hammer, jelly fish, a daily reward, life and gold-bar counters, level stars, and local progress saving. Select two adjacent candies or swipe between them to swap.

The visual assets, demonstration level, random rules, rewards, and economy are original local simulations based on the captured product evidence. No official artwork, game assets, accounts, network play, purchases, advertising, events, or original level catalog are included. See `analysis.md` for the evidence boundaries and implementation choices.
