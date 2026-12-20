# Genshin Impact · Whispers in the Glen

- Platform: iOS
- Captured App Store snapshot: December 18, 2026
- Captured US App Store rank: 18
- Research key: ios-1517783697
- Store listing: https://apps.apple.com/us/app/genshin-impact/id1517783697?uo=4

## Reference material

- `references/store-evidence.json` contains the captured App Store listing, metadata, screenshots, and recent review sample.
- `references/research-profile.json` contains the product analysis, hypotheses, caveats, and open questions.
- [analysis.md](analysis.md) explains how this prototype maps to the supplied evidence.

## Run locally

From this directory, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. The prototype uses HTML, CSS, Canvas 2D, and JavaScript with no build step or external asset requests.

## Play

Begin the expedition, move through Dawnpetal Vale, and defeat the three mist sprites. Switch between Lyra, Ember, Neri, and Volt to apply Anemo, Pyro, Hydro, and Electro. Use attacks and skills to trigger Swirl, Vaporize, or Charged reactions against lingering elemental auras. Open the cache and activate the wind seal to finish the local quest.

- **WASD / arrow keys:** move
- **J:** normal attack
- **F:** elemental skill
- **Q:** elemental burst when resolve is charged
- **E:** open the nearby cache or restore the seal
- **1–4:** switch party member
- **Touch:** use the direction pad and on-screen action buttons

## Scope

The App Store description supports the broad themes of open-world exploration, elemental combat and reactions, a team of characters with distinct abilities, and cooperative play. This is a short offline browser exercise that expresses those themes with an original valley, four fictional companions, three enemies, one cache, and one seal objective. Its map, story, character kits, combat tuning, rewards, and interaction distances are demo rules.

The prototype has no GPS, real Teyvat map, official characters or assets, sound, network play, co-op, account, live events, wish system, purchases, resin, or server progression. The snapshot does not establish the current game’s full world, character roster, combat values, quest flow, or live-service behavior, so this implementation does not claim production parity.
