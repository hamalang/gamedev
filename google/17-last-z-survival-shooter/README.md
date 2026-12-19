# Last Z: Survival Shooter — The Broken Causeway

- Platform: Google Play / Android
- Evidence snapshot: 2026-12-18
- Captured rank: 17 in the US Google Play games grossing snapshot
- Research key: android-com.readygo.barrel.gp
- Store listing: https://play.google.com/store/apps/details?id=com.readygo.barrel.gp&hl=en&gl=us

## Reference material

- references/store-evidence.json holds the captured listing, screenshots, store metadata, and recent review sample.
- references/research-profile.json contains the product analysis and review-sample caveats.
- analysis.md explains which reference themes this prototype uses and where its rules are original.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. The demo uses HTML, CSS, Canvas 2D, and JavaScript with no build step or network services.

## Play

Deploy to the Broken Causeway. Steer between three lanes to collect survivor gates and supply crates, dodge barricades, and line up the automatic squad fire with infected. Bring parts and rations back to reinforce the shelter and improve the rifle kit. A full crossing adds rescued recruits to the saved roster.

- A / D or left / right arrows: change lane
- Touch or mouse: tap a lane control or drag on the road
- Escape or Evacuate: leave the route early with a partial salvage return
- Automatic fire: the squad shoots threats in its current lane

Progress is saved in this browser. Clear the entire 900 m route to keep new recruits and earn the full salvage bundle. An early evacuation returns part of collected salvage; a defeated squad returns half, and its roster loses one member down to a minimum of three.

## Scope

The store listing describes dodging and shooting through zombie waves, exploring and expanding a shelter, forming bonds with companions, and improving economic, technological, and military capabilities. The prototype expresses those themes through an original lane-based bridge expedition joined to two shelter upgrades.

The exact road mechanics, enemy health, upgrade prices, reward rates, shelter rules, and roster persistence are demo choices. The supplied snapshot does not establish those values or the complete live game. This offline browser slice has no official art, real accounts, purchases, multiplayer, alliance service, live economy, or server-backed progression. It does not claim 100% equivalence to the commercial game.
