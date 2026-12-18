# AION 2

- Platform: Steam
- Snapshot date: 2026-12-18
- Rank: 10 in the store-evidence snapshot; the separate research profile records rank 13 (raw rank 14).
- Research key: `steam-3393110`
- Store: https://store.steampowered.com/app/3393110/

## Reference material

- `references/store-evidence.json`: captured store description, screenshots, metadata, and review sample.
- `references/research-profile.json`: product analysis collected on 2026-12-17.

## Skyforge Trial prototype

Run `python3 -m http.server 8000` from this directory and open `http://127.0.0.1:8000/`. Select a combat style and deploy into the three-wave solo trial. Move with `WASD`, change altitude with `Q` and `E`, use Strike / Skybreaker / Rampage with `1`, `2`, and `3`, and evade with `Space`. The skill buttons are clickable, and a tap or click in the arena also performs Strike.

The prototype is a local browser game with original canvas art and no external assets or services. Its fight, enemy names, numbers, rewards, class tuning, and seasonal presentation are demonstration assumptions, not claims about AION 2's exact live rules. Only the broad themes described in the reference files—three-dimensional combat, skill chains, class choice, Rage and Rampage, solo instances, and seasonal progression—are evidence-backed. See `analysis.md` for sources, limits, and design notes. Progress is saved in this browser when local storage is available.
