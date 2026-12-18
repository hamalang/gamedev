# Evony: The King's Return — evidence analysis and prototype notes

## Evidence reviewed

This analysis uses the Google Play U.S. snapshot collected on December 18, 2026 and its accompanying research profile. The snapshot records Evony at rank 10 on a third-party U.S. Google Play strategy grossing chart; the store listing marks it free to download, with 100 million-plus installs, no ads, and in-app purchases priced from $0.49 to $299.99 per item. It records a 4.05 rating from about 834,000 ratings and version 5.41.0. These are dated listing and ranking observations, not proof that any one feature caused the app's commercial performance.

The store description presents a long-running strategy MMO built around seven civilization styles, city administration, resource management, research, four or more troop types, famous historical generals, a real-time world map, and alliance communication by voice and text. It also advertises Survivor Levels, movement and shooting, weapon evolution, and puzzle solving. The prototype below concentrates on the city and map strategy loop; it does not implement those advertised shooter or puzzle modes.

The evidence contains up to 50 recent English-language U.S. reviews, captured with newest-first sorting. The research profile groups reports about city strategy and historical heroes as positive themes, alongside complaints about ad-to-gameplay mismatch, time-gated growth, spending fairness, connectivity, cheating, and moderation. Reviews are self-selected and filtered by language, region, and service behavior; these comments indicate reported themes, not their frequency among all players or verified defect rates.

The captured sources do not document resource rates, building prerequisites, troop costs, march outcomes, research timers, general bonuses, alliance permissions, battle formulas, or event schedules. All numbers and outcomes for those systems in this prototype are invented local demonstration rules.

## Product loop interpretation

The short-session loop implied by the listing is to collect city resources, choose an upgrade or research project, muster troops, and send a force to the world map. Generals add a collection and assignment choice, while alliances turn individual growth into cooperation and communication. Longer-term goals include growing the city, developing an army and general roster, and competing with other players and kingdoms. The store snapshot supports these feature categories, but does not expose the exact pacing, balance, or battle rules.

The research profile highlights a meaningful expectation risk: the listing gives prominent space to shooting and puzzles while describing a much broader city MMO. The prototype opens directly on city management and labels its world map and alliance interactions as local simulations, so its opening flow demonstrates the strategy loop it implements without suggesting that it recreates the advertised mini-games or live competition.

## What the prototype implements

- A city screen with food, wood, stone, iron, gold, and Might; local production collection; six upgradeable buildings; a two-slot construction queue; timed research; and troop training.
- A clickable frontier map with resource, ruin, and watch locations. Marches occupy one of two local slots, temporarily commit guards, resolve after a short timer, and return a saved report and supplies.
- An original general roster with governor and captain assignments. Their combined Might adds a small, visible bonus to each local march report.
- A simulated alliance board with local aid contributions and a short, persistent council chat.
- Browser-local save data for resources, city growth, research, marches, generals, orders, and messages.

The art is drawn with original CSS shapes and text symbols. The prototype uses no Evony image assets, remote fonts, account service, game server, live chat, or network gameplay.

## Monetization and feedback implications

The captured listing is free, contains in-app purchases, and contains no ads. It also discloses a wide per-item purchase range, but provides no purchase catalogue or evidence about conversion, spending distribution, or competitive impact. A reasonable design hypothesis is that items that shorten waits, replenish resources, or improve generals and armies can matter in a persistent competitive game; the snapshot alone cannot confirm which items have that effect.

Several sampled reviewers describe progress or competitive power as dependent on spending, and others say promotional material led them to expect a different game. Those comments justify testing a clear onboarding explanation, visible free progression, and transparent wait and protection rules. They do not establish how common these experiences are.

## Fidelity limits

The local economy, construction and research durations, rewards, general Might, council bonus, troop costs, two-slot limits, march rewards, and order progression are assumptions selected to make this prototype playable. It does not implement seven civilization choices, the production game's full city and technology trees, four-plus troop classes, historical general recruitment, captured generals, animated real-time combat, PvP or cross-kingdom competition, voice or translated chat, Survivor Levels, shooting, puzzle stages, purchases, advertisements, server accounts, or events. It is an original local strategy prototype based on the store-described categories, not a full replica of the live game.

A closer model would require authorized gameplay observation across the tutorial, resource production, building prerequisites, research tree, troop composition, general skills, march resolution, protection rules, alliance permissions, and free and paid progression. Those observations should include the game version and server context because live service rules can change.
