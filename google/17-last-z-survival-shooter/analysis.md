# Last Z: Survival Shooter — evidence and prototype notes

## Evidence reviewed

The supplied Google Play snapshot describes a free strategy game whose listing foregrounds dodging and shooting through zombie waves, exploring abandoned areas, finding treasure, growing companions, and expanding a shelter. It also describes economic, technological, and military growth. The captured US store metadata lists 10,000,000+ installs, a 4.53 rating, in-app purchases priced from $0.99 to $99.99, and no in-app ads. The research file records a rank of 17 in its captured US games grossing snapshot. These values describe the dated files, not the live store or a causal explanation for sales.

The recent review sample has both positive notes about strategy, community, and play without interruptions and negative reports about resource loss after shields expire, long recovery, uneven attacks, perceived expense, account friction, and advertising material that did not match expectations. The sample contains at most fifty recent US English-request reviews, is self-selected, and cannot estimate how common these experiences are. Store ad metadata and reviews may refer to different surfaces, so neither was used to assert that the current client shows a particular ad format.

The listing and attached screenshots do not specify the exact lane layout, route length, firing model, enemy behavior, gate values, upgrade costs, rewards, resource protection, roster persistence, or the implementation of alliance play. The review sample is not enough to reconstruct those rules.

## Prototype loop

The Broken Causeway is a short, offline 900 m road expedition linked to a local shelter:

1. Upgrade the perimeter wall for more starting squad integrity or improve the rifle kit for stronger automatic fire.
2. Deploy with a three-person squad and move through three lanes.
3. Line up with infected for squad fire, avoid barricades, and collect supply crates and survivor gates.
4. Finish the route for the full salvage bundle and permanent recruits, or evacuate early with partial salvage. If integrity reaches zero, return half the salvage and lose a roster member down to three.
5. Spend saved parts and rations on shelter upgrades before another run.

The game pauses while its browser tab is hidden. Lane controls work with touch or mouse; A/D and arrow keys are supported. All progress lives in this browser's local storage.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| “Dodge & Shoot” against zombie waves | Three-lane road, automatic squad fire, visible infected health, and lane-based obstacle avoidance | The layout, distance, timings, enemy stats, and damage numbers are original local rules. |
| Explore abandoned areas and expand a shelter | A causeway salvage mission feeds wall and armory upgrades | The shelter art, two upgrade types, prices, and resource effects are invented for this slice. |
| Bonds with companions and squad growth | Survivor gates recruit into a squad; a full crossing saves the roster increase | The names, companions, gate values, cap, and persistence do not describe the live roster system. |
| Long-term economic, technological, and military development | Parts and rations connect repeat expeditions to two visible upgrades | There is no technology tree, economic production, alliance or PvP layer. |
| Reviews describe painful losses after protection ends | Defeat reduces the haul and removes at most one local squad member; shelter stock is protected | This is a deliberately bounded demo consequence, not a claim about the original protection or recovery rules. |

## Open questions for further study

The snapshot cannot answer whether manual or assisted aiming best matches live combat, how shelter upgrades affect combat in the full game, which activities create repeat-session value, or how player-versus-player losses and protection work. A product study should verify those details in the client, compare the store's promised shooter and base play with early-session behavior, and evaluate recovery fairness separately for new and veteran players. It should also separate in-game advertising from user-acquisition creatives when interpreting reviews.

## Scope and provenance

The page's artwork, route, survivors, infected, progression, costs, controls, outcomes, and local storage format are original prototype content. The reference files support the broad shooter-plus-shelter themes only. No official assets, account system, purchases, live events, online alliance, chat, PvP, server, or commercial-game logic is included. This evidence cannot establish 100% equivalence to the live service.
