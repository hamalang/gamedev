# Royal Kingdom

- Platform: Google Play
- Snapshot date: 2026-12-18
- Captured rank: 8
- Research key: android-com.dreamgames.royalkingdom
- Store page: https://play.google.com/store/apps/details?id=com.dreamgames.royalkingdom&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured Google Play description, metadata, screenshots, and recent review sample.
- `references/research-profile.json` records the accompanying product and player-feedback analysis.
- `analysis.md` summarizes the evidence and separates documented systems from this prototype's demonstration rules.

## Run the prototype

From this directory, run:

```sh
python3 -m http.server 8000
```

Open `http://127.0.0.1:8000/` in a current browser. There is no build step or external dependency.

Play a short match-three level by selecting a tile and then an adjacent tile to swap. Make a match of three or more pieces, gather crowns, and clear the Dark King's crates before moves run out. Four-piece matches clear a row; larger matches create a cross blast. Wins give coins and stars. Spend stars on Parliament Square, the University, and the Princess Tower in the Kingdom view. The puzzle, lives, boosters, rewards, and kingdom progress save in this browser.

This is an original-art, offline prototype with illustrative rules. It does not use Dream Games assets or services and does not include online rankings, purchases, social features, live events, or the complete level catalog. See `analysis.md` for the evidence scope and limitations.
