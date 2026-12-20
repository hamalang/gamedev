# Gardenscapes — local prototype

This folder contains an offline browser prototype inspired by the supplied Google Play snapshot. It combines an eight-by-eight match-three level with garden restoration: collect apples, earn a star, then spend it to repair the courtyard fountain. Characters, art, values, and level content are original.

## Run

Open `index.html` in a modern browser, or serve the repository from this folder:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/`. There are no build steps, remote services, or third-party assets. Progress is stored in this browser's local storage.

## Play

- Tap or click two neighboring tiles to try a swap. Matches of three or more clear; matched apples count toward the level goal. A swap that makes no match is returned to its original position and does not use a move.
- A match of four leaves a row or column power-up; a match of five leaves a rainbow power-up. Activate a special tile in a match to trigger its clear.
- Clear the apple target before the move counter reaches zero to earn a star. Spend a star on the garden task card to restore the fountain.
- Use the trowel booster to remove one tile, then keep matching. **New level** starts another locally generated level.

Progress is saved in this browser. See [analysis.md](analysis.md) for evidence mapping and limits.
