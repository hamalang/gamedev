# Bongo Cat

- Platform: Steam
- Snapshot date: 2026-12-18
- Rank: 5
- Research key: steam-3419430
- Store: https://store.steampowered.com/app/3419430/

## Reference material

- references/store-evidence.json: captured Steam description, screenshots, metadata, and review sample.
- references/research-profile.json: evidence-based product analysis.

## Prototype

Run `python3 -m http.server 8000` from this directory and open `http://127.0.0.1:8000/` in a browser. While the page is open, press keys or click the desk scene to make Bongo Cat bop and gain points. Spend 25 demo points on a hat roll, then open Inventory or Customize to equip found hats and change fur colors. Progress is saved in this browser.

The browser can hear input only while this page is open and focused; this prototype does not run on the operating-system taskbar or listen to other apps. Drop frequency is an explicitly local demo choice because the snapshot does not give a points-to-hat exchange rate. The prototype uses original SVG and CSS art and has no accounts, online friends, external input monitoring, trading, or Steam integration. See analysis.md for evidence and fidelity limits.
