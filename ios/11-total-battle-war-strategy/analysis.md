# Total Battle: War Strategy — evidence analysis and prototype notes

## Evidence reviewed

The supplied U.S. App Store listing was captured on December 18, 2026. It identifies Total Battle: War Strategy by Scorewarrior as a free-to-download strategy and role-playing game with in-app purchases, including random-item purchases. The task snapshot ranks it 11th in its captured games grossing list. The separately collected December 17 research profile records rank 14 in a different chart observation. These rank values refer to distinct snapshots and are kept separate; neither establishes which product system caused a ranking.

The store description presents a fantasy MMO/RTS about developing a castle base, choosing guardsmen and catapults, recruiting captains, and sending an army into a large map. It names resource sites, abandoned forts, monsters, crypts, PvE and PvP, dragon-led creatures, clans, competitions, and chat. The research profile adds an interpretation of how city, army, heroes, exploration, and social competition can connect. It also notes that the store copy and some recent review expectations differ, while comments mention waiting, difficult competition, and connection issues.

The App Store snapshot contains up to 50 recent U.S. reviews collected December 17, 2026, mostly dated November 30 through December 15. This region-, language-, recency-, and self-selection-limited sample describes individual reviewers' experiences. It cannot establish the share of players affected, prove a live game's rules or technical defect, or support causal claims about retention, monetization, and rank.

The references do not supply the full city tree, troop statistics, battle formula, map schedule, PvP protection rules, loss and recovery rates, clan permissions, event calendar, purchase catalogue, or complete onboarding. Those mechanics remain unknown.

## Product loop interpretation

The short loop is to collect production, choose a city improvement or troop training action, then dispatch a captain and force to a world-map objective. The return converts exploration into resources and captain growth, which can support stronger companies and additional city development. A longer loop comes from progressing the base, learning doctrines, upgrading captains, joining a clan, and taking part in recurring competition.

The main design tension is between asynchronous planning and the time or loss costs implied by long upgrades and risky marches. Reviews in the supplied sample report both enjoyment of sustained castle and army growth and frustration with waits, imbalance, or map behavior. These accounts suggest questions for prototype testing; they are not verified global rules.

## Prototype mapping

index.html, style.css, and game.js implement Crownfall Orders, a local browser strategy slice. The citadel view includes four resources, six upgradeable buildings, a single construction queue, troop training, field doctrine research, and three campaign orders. The world map presents resource sites, a monster camp, ancient sites, and a fort. A player chooses a captain and troop composition, dispatches one of up to two short expeditions, and receives a field report with resources or losses. The captain view supports selection and training. The clan view provides a shared supply goal and a browser-local campfire note log.

The prototype mirrors the documented categories of castle growth, guardsmen, catapults, captains, map exploration, clan cooperation, and progression. It uses original fantasy names and locally invented resource values and outcomes. The local notes imitate a social affordance without contacting other players or claiming to be a real clan service.

## Design questions

1. Does showing expedition strength beside the destination difficulty help players decide between a safe resource run and a riskier fort or crypt?
2. Do short construction and research timers make the relationship between city investment and map progress easy to understand?
3. Does a shared clan objective create useful cooperation cues while keeping the contribution optional?
4. Does the field report explain the outcome and losses clearly enough to support a sensible next action?

## Fidelity limits

All starting resources, production rates, upgrade costs, timers, troop strength, captain names and abilities, doctrine effects, map locations, expedition formulas, rewards, casualty counts, order rewards, and clan contributions are invented local demonstration rules. The browser game does not implement real-time multiplayer, the live kingdom map, player-versus-player battles, actual historical-era progression, dragons or the full unit roster, server events, purchases, clan membership, or account persistence. Store references establish feature categories, not the live balance or detailed rules. A faithful production recreation would require authorized, version-specific gameplay and interface capture across onboarding, city progression, combat, map events, social play, and free and paid progression.
