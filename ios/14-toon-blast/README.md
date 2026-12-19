# Toon Blast · Pop Parade

- Platform: iOS
- Snapshot date: 2026-12-18
- Captured rank: 14 in the supplied App Store snapshot
- Research key: ios-1176027022
- Store: https://apps.apple.com/us/app/toon-blast/id1176027022?uo=4

## Reference material

- `references/store-evidence.json` contains the captured listing, metadata, screenshots, and recent review sample.
- `references/research-profile.json` summarizes the product, review themes, risks, and open questions.
- [analysis.md](analysis.md) maps the supplied evidence to this prototype and records its limits.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8001
~~~

Open http://127.0.0.1:8001/. The prototype uses plain HTML, CSS, and JavaScript and has no build step or external runtime dependency. Progress is stored in this browser.

## Play

Tap a connected group of two or more same-color blocks to pop it. Meet the berry, sky, and parcel-box goals before moves run out. Larger groups create rocket, bomb, or disco specials that can be tapped later; the booster tray can also spend a local booster immediately. Use the hint, reset, team cheer, and daily challenge controls to explore the supporting loop.

## Scope

This is an original browser puzzle with an 8×8 board, local goals, demo currencies, and original interface art. The store evidence supports cube popping, changing goals and obstacles, boosters, stars, team help, offline play, and episodes, but it does not include full level data, authoritative special-generation rules, or complete current event and economy rules. Team help and daily progress are local stand-ins. There is no official character art, online team, account sync, real purchase, ad service, or full episode map. Recent player allegations about rigged boards are opinions in a small self-selected sample and are not treated as verified behavior.
