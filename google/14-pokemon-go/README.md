# Pokémon GO · Field Day neighborhood explorer

- Platform: Google Play
- Snapshot date: 2026-12-18
- Captured rank: 14 in the supplied Google Play snapshot
- Research key: android-com.nianticlabs.pokemongo
- Store: https://play.google.com/store/apps/details?id=com.nianticlabs.pokemongo&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured listing, metadata, screenshots, and review sample.
- `references/research-profile.json` summarizes the product, review themes, risks, and open questions.
- [analysis.md](analysis.md) maps the supplied evidence to this prototype and records its limits.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8002
~~~

Open http://127.0.0.1:8002/. The prototype uses plain HTML, CSS, and JavaScript and has no build step or external runtime dependency. Progress is saved in this browser's local storage.

## Play

Use the direction pad to walk one local block at a time. Select a nearby wild marker or its **Catch** action to open an encounter; a berry can help before you throw a ball. Visit a nearby stop for supplies. The Pokédex, Buddy, and Gym tabs show your collection, walking companion, and local battle practice. Catch a creature before visiting the Gym.

## Scope

Field Day is an offline neighborhood simulation with a small synthetic map, invented creatures, and local battle rules. The supplied listing supports exploration, catching, a Pokédex, walking Buddy rewards, Gyms, and team Raids, and states that the live game uses GPS and network access. This prototype uses neither. It has no real-world map, GPS, live spawns or events, official Pokémon art or assets, other trainers, cooperative battles, account sync, or server-backed progress.
