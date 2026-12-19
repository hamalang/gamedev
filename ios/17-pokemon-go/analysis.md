# Pokémon GO — evidence and prototype analysis

## Evidence reviewed

The supplied U.S. App Store snapshot was collected on December 18, 2026. It records rank 17, developer Scopely Explore, Inc., version 0.441.2, price $0, age rating 9+, a 4.00484 rating from 658,976 ratings, and an update timestamp of December 14, 2026. These are dated store metadata, not current measurements of active players, retention, or product quality. The listing text promotes exploring, catching and completing a Pokédex, travelling with a Buddy for rewards, Gym battles, and team Raid Battles. It says Adventure Sync can use Health app data to count walking distance while the app is closed, with player permission; it recommends network access for accurate location and notes continued background GPS use can affect battery life. The text includes a historical compatibility note marked current as of July 11, 2019, which is not used here as a current device requirement.

The listing establishes the broad feature categories and that the game is free to download with in-app purchases. The supplied material does not provide a full encounter catalog, spawn schedule, catch or flee formulas, Buddy distance and reward table, battle damage model, Gym or Raid accessibility rules, current event schedule, or purchase catalog and prices. Store screenshots and promotional text are not a complete specification of the live app.

The research profile proposes that location-led exploration links short encounters to collection, Buddy progress, supplies, Gyms, and group Raids. That is a product interpretation, not direct observation of the production implementation. The attached recent-review sample covers a self-selected set of U.S. reviews from December 12–16, 2026. Some reviews praise collection, outdoor walks, family play and Raids; others report PvP or GPS problems, storage pressure, and remote-Raid costs. These individual comments suggest research questions, but they do not establish prevalence, causes, or verified game rules.

## Evidence-to-prototype mapping

| Supplied evidence | Playable expression | Boundary |
| --- | --- | --- |
| Explore and discover Pokémon around the player | A hand-drawn fictional neighborhood with walkable blocks and nearby encounter markers | No GPS, real map, user location, dynamic spawn data, or safety routing |
| Catch Pokémon and fill a Pokédex | Six named wild encounters, a timed shrinking ring, an optional one-throw Razz Berry bonus, ball inventory, and a local collection | Odds, CP values, inventory, ball physics, flee behavior, species availability, and collection rules are invented |
| Journey with a Buddy to earn rewards | Choose a caught Pokémon, walk a demo distance, and earn species candy; optional feed/play actions show companionship | Four blocks per kilometer, candy threshold, hearts, and interaction limits are demonstration rules; no Health integration or background tracking |
| Compete in Gym battles | Local Gym practice with quick attacks, energy, charged moves, healing, and a result | One-player turn-based example, not the live battle system, teams, or Gym control |
| Team up in Raid Battles | Solo battle against a demo Dragonite with a post-win bonus encounter | Imaginary helpers and all Raid access, combat, reward, and catch rules are invented; no other Trainers or network play |
| Stops and a short collection loop | Nearby stops replenish local balls, berries and Stardust; a small field-research task grants a bonus | Names, cooldown, currencies, amounts and task structure are original demo choices |

## Prototype rules

The player begins at block (0,0) with 12 balls, 3 berries, 220 Stardust, 2 Potions, and no caught Pokémon. Arrow keys or the direction pad move one fictional block per action, bounded to a small local grid. A marker becomes interactive at 1.45 blocks or less. Wild encounters are fixed to map locations; catching one removes that map encounter, registers the species, and grants demo XP and Stardust. The catch chance combines an invented species baseline with a bonus based on the animated ring size and a one-throw berry bonus. A failed throw consumes a ball. Encounters can be closed and retried while the map marker remains.

A PokéStop grants 3 balls, 1 berry, and 35 Stardust, then requires four local steps before it can be spun again. The field-research card asks for four steps, one catch, and one stop spin; its single claim grants 80 XP, 3 balls, and 40 Stardust. Trainer level advances every 500 XP. Choosing a Buddy tracks walk distance at four blocks per kilometer and grants one species candy per kilometer. One local berry feed and play interaction are available in the demo save.

Gym practice uses the highest-CP caught Pokémon against a Snorlax-like defender. The Raid demo uses the same partner against Dragonite with a larger HP pool. Quick attacks add charged energy; three energy enables a stronger move. The opponent returns an invented damage amount after each player attack. A Potion restores 38 HP, and battle wins grant local XP, Stardust, and a Potion. A Raid win opens a bonus Dragonite encounter. The battles can be retried locally and have no real-world teammates, ranked outcomes, or server rewards.

The game is a static HTML/CSS/JavaScript page. Progress is saved to local storage in the same browser and survives reload there. There is no account, cloud save, time-based refresh, network service, or location permission flow. Opening a fresh browser profile starts a new field journal.

## Fidelity limits and open questions

The supplied snapshot supports the broad exploration, capture, Buddy, Gym and Raid loop, but it cannot establish exact visual or behavioral parity. This prototype does not reproduce production maps, GPS, safety features, actual spawn selection, the full Pokédex, official art or audio, detailed inventory and progression, live events, team composition, Gym placement and control, real-time PvP, multiplayer Raids, accounts, Adventure Sync, Health data, backend services, purchases, or advertising. Pokémon names are shown with emoji placeholders rather than game art.

Further fidelity work would need authorized, version- and region-specific observation of onboarding, map movement and spawn behavior, capture failure and rewards, Buddy milestones, collection/storage management, current Gym/Raid workflows, and the actual purchase disclosures. The snapshot's aggregate rating and non-random review sample should remain separate from observed product rules.

