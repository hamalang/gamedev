# Total Battle: Strategy Games — evidence analysis and prototype notes

## Evidence reviewed

The supplied Google Play U.S. snapshot is dated December 18, 2026. It records Total Battle at rank 13 in the captured games grossing list, free to download, with more than 50 million installs, a 4.05 rating from about 360,000 ratings, and in-app purchases listed from $0.09 to $249.99 per item. The listing marks the game as containing no ads. These are dated storefront observations and do not show which feature caused the game's ranking or performance.

The listing describes a long-running strategy MMO that joins castle and military-base building, resource management, research, troop training, captains and heroes, a world map, PvE and PvP battles, dragons, and clan cooperation. It names gold mines, ancient crypts, monsters, arenas, and rival castles as world-map encounters. The supplied research profile interprets these systems as a cycle of developing a keep, preparing a force, exploring the map, and investing the results into longer-term growth.

The evidence includes up to 50 recent English-language U.S. reviews, captured newest-first. The research profile groups comments about worldbuilding, music, heroes, strategy, and active alliances as positive themes, alongside reports about waiting and spending pressure, difficult competition, technical issues, and a mismatch between advertised battles and city management. This is a region-, language-, recency-, and self-selection-limited sample of reported experience, not a representative measure of player sentiment or verified defect rates.

The sources do not provide the complete building tree, economy rates, troop statistics, combat formula, casualty rules, captain skills, dragon progression, PvP protection, alliance permissions, event calendar, or purchase catalogue. These details remain unknown.

## Product loop interpretation

The short-session loop implied by the listing is to collect resources, choose a building or research project, muster a force, and send a captain to a map objective. A successful march returns supplies that help prepare the next company, while losses call for troop training and infirmary care. Longer-term goals include developing the keep and army, growing a captain and dragon roster, and coordinating with an alliance.

The prototype puts settlement development and active expeditions together so a player can see how construction, training, research, and map activity feed one another. Its map, alliance board, and other player names are explicitly local simulations. The sampled reviews raise a question about whether the balance between city management and combat matches player expectations, but they do not establish the live game's actual time split or typical experience.

## Prototype mapping

`index.html`, `style.css`, and `game.js` implement Ironwood Realm, a local browser strategy slice. The castle view shows food, wood, stone, and gold, six upgradeable buildings, a construction timer, field research, guard training, wounded-troop care, and a daily supply cache. The world map offers a safe set of local PvE expeditions and one simulated rival keep. Players select a captain, optionally call a young dragon, and receive a timed march report with supplies, renown, and possible losses. The captains view offers a small original roster and local dragon trust progression. The alliance view has a shared supply chest and a short browser-local message board.

Progress persists in browser local storage. The visual theme and castle/map scenes are original CSS and text-symbol artwork; no official game artwork or remote runtime assets are used. The prototype covers documented feature categories but is not a recreation of the live client.

## Fidelity limits

Starting resources, production rates, upgrade costs and timers, research effects, barracks capacity, troop strength, captain names and bonuses, dragon trust, map locations, battle odds, casualties, rewards, renown, and alliance contribution rules are invented local demonstration values. The game does not implement the live service's city and technology trees, historical periods, full troop roster, hero recruitment and equipment, real-time battle animations, player-versus-player combat, open kingdom map, territory wars, cross-player alliance, events, accounts, purchases, or server-backed persistence. Local notes are not sent to other players.

The store listing supports the feature categories above, not exact mechanics or balance; the supplied evidence therefore cannot establish a 100% replica. Higher fidelity would require authorized, version-tagged observation of onboarding, construction and research prerequisites, army composition, battle outcomes, protection and recovery rules, dragon and captain progression, alliance permissions, and free and paid advancement.
