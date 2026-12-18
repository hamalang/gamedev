# Kingshot — evidence and prototype analysis

## Evidence reviewed

The supplied store snapshot identifies Kingshot as a free iOS strategy game by Century Games and records a U.S. storefront snapshot collected on December 18, 2026. Its store description frames the player as a governor rebuilding after social collapse. It explicitly lists gathering supplies, assigning survivors as workers, hunters, and chefs, attending to health and happiness, responding to illness, improving defenses, establishing laws, recruiting heroes, training and assembling squads, seeking resources, and joining alliances. The research profile also points to the developer's official game page for the alliance and hero systems. The supplied evidence records a 4.61/5 aggregate rating across roughly 244,000 ratings; this is distinct from the recent review sample and does not establish player retention or revenue.

The review data is a recent, U.S. App Store sample of up to 50 reviews, collected around December 17, 2026 and mostly dated December 6–16. Several reviewers say playable ads showed a simple defense or shooting minigame while the installed game focused on town building and strategy. Other reviewers describe the city-building game as enjoyable, manageable, or rewarding without purchases. This is a recent, self-selected sample, not a representative survey; it shows a clear expectation-setting concern without establishing what most players think or why the game performs commercially.

Evidence sources included in this folder: references/store-evidence.json and references/research-profile.json. Those files preserve the snapshot and its source URLs.

## Product interpretation

The prototype follows the store-described city-management loop: assign people to work, hunting, cooking, or care; let roles change supplies and settlement wellbeing; spend supplies on a Town Hall improvement; then use the growing squad to explore and defend the settlement. The Settlement view makes residents and town growth the opening focus. Heroes gives the player a small roster and a three-hero squad choice. Frontier turns squad strength into a short resource expedition or a watch encounter. The alliance panel explains the social system without pretending the local prototype has other players.

This is an intentionally transparent interpretation of the advertised core rather than a reproduction of the playable-ad minigame. The distinction is grounded in the store description and the review theme above. CSS-built scenery and hero emblems are original placeholders; no Kingshot images, fonts, or remote services are loaded.

## Prototype rules

The prototype starts with 16 survivors, a small stock of food, timber, stone, and crowns, three original heroes, and two groups of guards. Worker and hunter assignments produce supplies over time, while food is consumed. Chefs and the selected law affect morale; medics can restore health, and treatment uses food. The Law of Plenty, Rest, and Muster alter a different part of the loop. A Town Hall upgrade spends timber and stone, takes eight seconds, and increases the settlement's population capacity. An expedition lasts ten seconds and pays a resource bundle on return. A watch action resolves immediately, then has a short cooldown. The local browser saves progress with local storage.

These rates, costs, durations, starting values, power thresholds, reward bundles, and cooldowns are demo choices for a usable prototype. The provided store material confirms the types of systems but gives no exact economy, combat formula, progression schedule, or detailed failure rules. The prototype therefore does not claim balance or feature parity with the live game.

## Fidelity limits

This is a single-device, single-player browser experience. It does not implement the production game's world map, full building roster, technology tree, long-term hero progression, server events, social chat, alliances, player raids, matchmaking, purchases, or online persistence. Expeditions and defense are lightweight local interactions, not the live game's multiplayer or battle simulation. Its original visual language borrows broad medieval settlement themes only; layout, art, names, and balance are not copied assets. The interface runs without a build step and is intended for desktop and mobile browser widths.
