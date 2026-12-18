# Kingshot — evidence analysis and prototype notes

## Evidence reviewed

This analysis uses the Google Play evidence snapshot collected on December 18, 2026 for Kingshot (research key android-com.run.tower.defense) and its accompanying research profile. The store description presents an idle medieval survival strategy game in which a governor rebuilds after rebellion and social collapse. It explicitly names invasion defense, resource gathering, survivor roles such as workers, hunters, and chefs, health and happiness, illness treatment, laws, alliances, heroes, squads, technology recovery, and competition with other governors. The snapshot records a U.S. strategy ranking of 9, a 4.37 rating, 50 million-plus installs, free download, no ads, and in-app purchases. These are dated store facts; they do not prove that any one system causes retention or revenue.

The attached review sample contains recent U.S. Google Play comments. Some players describe a fun social game and a manageable opening, while others say advertisements show a different single-player or defense experience, that the actual product becomes online PvP city management, that spending can determine power, or that connection and device checks interrupt progress. Reviews are self-selected and sorted by the source service, so they show reported themes rather than prevalence, revenue, or failure rates.

The evidence does not publish the live resource economy, building costs, hero statistics, technology tree, battle formula, protection rules, alliance permissions, purchase catalogue, or event schedule. The prototype marks all such values as local demonstration rules.

## Product loop interpretation

The documented loop is a town-management cycle: collect idle resources, assign survivors to roles, keep health and morale stable, upgrade the town and defenses, choose a law, recruit and train heroes, and send a squad beyond the walls. In a longer session, defense and alliance actions turn individual progress into shared or competitive goals. The prototype keeps settlement management visible from the first screen because the review sample repeatedly reports disappointment when advertisements suggest a different mini-game.

A short visit can collect supplies, change one role, begin a Town Hall project, choose a law, train guards, or request local alliance help. The Frontier view turns squad power into an expedition and a simple watch resolution. Heroes use a small original roster with a selectable squad; shared training echoes the evidence-supported idea that growth spans a group of companions, while the exact formula is invented.

## What the prototype implements

- Settlement resources for rations, timber, stone, crowns, population, health, and morale.
- Worker, hunter, chef, and medic assignment with passive production and wellbeing effects.
- A timed Town Hall improvement that increases population capacity.
- Three original laws with different food and morale effects.
- A Heroes view with recruitment, squad selection, shared training, and local squad power.
- A Frontier view with a timed expedition, a watch encounter, and a local alliance supply request.
- Local browser persistence and short timers so the complete loop can be explored without a server.

The interface uses original CSS illustrations and text glyphs. No Kingshot artwork, remote fonts, external assets, account, or network service is loaded.

## Fidelity limits

Starting resources, role rates, costs, durations, rewards, power thresholds, law effects, combat outcomes, and the hero roster are assumptions chosen for a playable demonstration. The prototype does not implement the production game's world map, technology tree, full building roster, battle system, PvP, alliances, chat, events, rankings, purchases, server persistence, or anti-cheat and device checks. It is an independent local interpretation of the systems documented by the store snapshot, not a claim of full parity.

Higher fidelity would require an authorized gameplay capture covering the tutorial, idle timers, building dependencies, laws, hero skills, defense and PvP rules, alliance permissions, technology progression, event cadence, and free versus paid paths. Those observations should be tied to game version and server context before replacing the demonstration rules.
