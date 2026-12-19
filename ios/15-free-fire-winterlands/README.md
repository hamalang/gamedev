# Free Fire: Winterlands · Last Drop prototype

- Platform reference: iOS
- Captured listing date: December 18, 2026
- Captured task rank: 15
- App Store ID: 1300146617
- Store page: https://apps.apple.com/us/app/free-fire-winterlands/id1300146617?uo=4

## Run locally

Serve this directory with Python 3:

    python3 -m http.server 8000

Open http://127.0.0.1:8000/ in a current desktop or mobile browser. The prototype has no build step, network calls, external fonts, libraries, or downloaded art. Its canvas battlefield and interface graphics are drawn locally.

## Play

Choose Frost Castle for quick access to the seasonal objective, or Snowy Ridge for a quieter starting route, then select **Drop into Bermuda**. Move with WASD or the arrow keys; on touch screens, press and hold the directional pad. Aim with the pointer or touch position and hold **Fire** or Space/F. Press **E** or **Interact** near marked items. Hold still within the Yeti marker to capture it, collect two supply crates, then reach the Owl updraft and interact to extract. **H** or **Use Medkit** restores health. Moving while capturing cancels the capture.

This is a compressed practice round, not the storefront's ten-minute production match. A full local match concludes after the final zone closes; eliminating all local rivals can also win the survival drill. The Winterlands event extraction awards the demo's event token.

## Included

- A responsive top-down winter island with two selectable landing areas.
- Ten locally simulated rivals, aiming and firing, ammunition, a sidearm-to-rifle upgrade, armor, medkits, and supply crates.
- A five-stage shrinking safe zone, outside-zone damage, and a short match clock.
- The documented seasonal Yeti capture, supply-gathering, and Snowy Owl escape objective, plus local event-token feedback.
- Keyboard, pointer, and touch controls with objective, health, armor, ammunition, and inventory feedback.

Starting positions, bot count and behavior, combat balance, loot placements, damage, inventory limits, zone schedule, capture duration, and event rewards are demonstration values. The game resets on refresh and does not save progress.

## Evidence and limits

The supplied references/store-evidence.json records the December 18, 2026 store snapshot and its description of ten-minute matches with 50 players, parachute landing choices, weapons and supplies, a shrinking safe zone, and last-player survival. Its Winterlands text describes the Frost Castle/Yeti capture-and-escape event, supplies, the Snowy Owl updraft, and daily tokens leading to a dice-based Snowy Board. The listing also describes four-player squads with voice chat and a 4v4 Clash Squad mode. This prototype focuses on the survival and Winterlands event loop; it does not recreate either online mode. The supplied references/research-profile.json provides an analysis of these loops and explicitly treats recent reviews as self-selected reports rather than verified prevalence data. See analysis.md for the evidence-to-feature mapping, assumptions, and omissions.

This independent browser demo uses original visuals and text. It does not connect to Garena, reproduce Free Fire assets, offer matchmaking, multiplayer, squads, voice, accounts, purchases, ads, live events, ranked results, or the actual Snowy Board economy. The store description and snapshot are dated evidence; they are not claims about the game's current live state.
