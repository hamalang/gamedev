# Slay the Spire 2 — Ashen Ascent

- Platform: Steam
- Snapshot date: 2026-12-17 (review sample); store snapshot release date: Mar 5, 2026
- Captured rank: 15
- Research key: steam-2868840
- Store page: https://store.steampowered.com/app/2868840/

## Reference material

- references/store-evidence.json contains the captured store description, metadata, concurrent-player snapshot, and public review sample.
- references/research-profile.json contains product analysis, research questions, and the review-sample caveats.
- analysis.md maps the supplied evidence to this prototype and records the limits of the local interpretation.

## Run locally

Serve this folder with Python 3:

~~~sh
python3 -m http.server 8000
~~~

Open <http://127.0.0.1:8000/> in a browser. There is no build step. The fonts are fetched from Google Fonts when available; system fallbacks are included.

Choose one of five original travelers, set a party size, and begin. Select a route node to enter battles, a shrine or archive event, a rest site, or a supply cache. In battle, play affordable cards from your hand, use the shown enemy intent to plan Block, then press **End Turn** or **E**. Press **1–9** to play the matching card and **Q** to use the health tonic. A battle offers three cards; the climb ends at the Ashen Regent after a short sequence of rooms.

## Prototype scope

This is an original, offline browser demo inspired by the supplied product evidence. The characters, cards, enemies, route, balance, event outcomes, relics, art, automated party echoes, and save data are prototype inventions. Party size is locally simulated, not online co-op. The demo does not connect to Steam, other players, or the commercial game; it does not reproduce the full game, its art, content, current balance, or exact rules. Local storage saves only the selected traveler and summit-clear count.
