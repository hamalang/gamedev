# Pokémon GO · Cedarvale Field Journal

- Platform: iOS
- Captured listing date: December 18, 2026
- Captured App Store rank: 17
- Research key: ios-1094591345
- App Store ID: 1094591345
- Store evidence: [references/store-evidence.json](references/store-evidence.json)
- Research profile: [references/research-profile.json](references/research-profile.json)

## Run locally

From this directory, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/. The prototype uses HTML, CSS, and JavaScript with no build step, runtime dependency, or network request. Your demo progress is stored in this browser's local storage.

## Play

Walk the fictional Cedarvale blocks with the direction pad or arrow keys. Nearby wild Pokémon and stops become interactive as you approach. Tap a wild marker or Catch, optionally use a Razz Berry, then throw a ball. The animated ring demonstrates throw timing. A caught Pokémon appears in the Pokédex and can walk with you as a Buddy. Four local blocks count as one demo kilometer and award one Buddy candy.

Visit a nearby PokéStop for three balls, one berry, and Stardust. It refreshes after four more local steps. Complete the short field research by walking four blocks, catching a Pokémon, and spinning a stop. Gym practice and a solo Raid demo are available from the Gyms tab after walking within range; use quick and charged moves and Potions. Winning the demo Raid unlocks a Dragonite encounter.

## Evidence and limits

The supplied December 18, 2026 App Store snapshot lists exploration, catching, Pokédex collection, Buddy walking rewards, Gym battles, and cooperative Raid Battles. It also says the live game uses network connectivity and location information, and that Adventure Sync can use Health data with permission. See [analysis.md](analysis.md) for the feature mapping and assumptions.

This is an original, fictional offline neighborhood demo. The map, movement distance, encounter set and odds, rewards, resource quantities, research task, Buddy candy threshold, Gym defenders, Raid helpers and combat rules are illustrative. It does not use GPS, Health data, real locations, live spawns, events, other Trainers, cooperative or PvP battles, accounts, official game artwork or audio, server progression, purchases, or ads. The included snapshot cannot establish full production behavior or 100% parity; this prototype makes no such claim.

## Verification

Node syntax validation passed. A text-only Playwright check exercised map movement, catching, Pokédex updates, stop rewards, Buddy selection and walking candy, Gym and Raid outcomes, research rewards, keyboard controls, storage persistence, modal focus, and narrow-screen layout. It reported no browser errors, external requests, or horizontal overflow at 320, 390, 768, and 1440 pixels. No screenshots were saved.
