# Ashenvale — Kingshot-inspired prototype

A small, playable browser prototype based on the settlement-building and survivor-management systems described in the supplied Kingshot store snapshot. It is an original, single-player interpretation; it does not use Kingshot artwork or connect to its services.

## Run

Open index.html directly in a current desktop or mobile browser. For a local web server, run python3 -m http.server 8000 from this folder and visit http://localhost:8000.

The prototype saves its settlement in this browser's local storage. Use the Settlement, Heroes, and Frontier tabs to switch between the three views. Assign survivors with the plus and minus buttons, collect supplies, improve the Town Hall, select a law, treat illness, recruit heroes, train guards, send an expedition, and prepare the watch.

## Scope

The interface and illustrations are built locally with HTML and CSS; game behavior is plain JavaScript. The prototype has no server, account, alliance network, multiplayer combat, purchases, or real-time synchronization. Production rates, costs, timers, squad power, rewards, and combat outcomes are demo rules chosen to make the systems playable; the supplied evidence does not document their production values or exact balance.
