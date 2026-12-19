# Last War:Survival · evidence and prototype analysis

## Evidence reviewed

The local references/store-evidence.json is a U.S. App Store snapshot collected on December 18, 2026. It identifies FUNFLY PTE. LTD., version 1.0.374, a zero USD listing price, age rating 12+, and a rating of 4.73793 from 453,623 ratings. Its task ranking is 16. The supplied references/research-profile.json was researched on December 17, 2026 and describes rank 15 in that captured ranking context. These different dated contexts are preserved; neither is a current ranking or a measurement of revenue, retention, or causality.

The listing explicitly describes dodging and fighting zombie waves on lanes with distinct obstacles; customizing a shelter and expanding an army; recruiting heroes with unique skills across three military branches; and partnering with players worldwide while navigating complex alliances. It does not establish exact inputs, automatic shooting behavior, lane-event balance, resource types, building costs or prerequisites, roster names, branch names, progression limits, loss rules, or alliance contribution rewards.

The research profile proposes a loop from road combat to shelter economy, army and hero growth, and alliance activity. That is a product interpretation grounded in the description, not direct observation of its complete implementation. Its review analysis contains individual reports about social enjoyment, free resources, advertising expectations, PvP pressure, spending, time demands, repetitive events, and service issues. The recent RSS sample is self-selected and region/time limited. Those reports cannot establish prevalence, verify accusations, or define precise game rules.

The captured iOS listing is free to download but does not provide a verified IAP catalogue, price range, or advertising configuration. Free listing price does not imply that the production game lacks purchases. The prototype makes no inference from another platform's commercial disclosures.

## Evidence-to-prototype mapping

| Supplied evidence | Playable expression | Boundary |
| --- | --- | --- |
| Lanes with zombies and distinct obstacles | Eight-sector road with three choices, original canvas illustration, crew losses, debris, and visible outcome previews | A deliberate turn-based lane drill, not verified production input, timing, or shooting behavior |
| Shelter customization and army expansion | Four upgradeable local buildings; barracks increase the next starting crew | Building names, roles, costs, currency types, cap and resident growth are invented |
| Heroes with unique skills and three military branches | Three original specialists with different supply, zombie-protection, and debris-protection skills; selectable leader and training | Demo branch labels 01–03 do not identify actual military branches; there is no real roster or multi-hero composition |
| Worldwide cooperation and complex alliances | Ration contributions fill a local relay cache and give a one-run crew bonus | Initial progress and radio messages are staged fiction; there are no other players, chat, alliance diplomacy, or PvP |
| A possible relationship between short action and long growth | Runs generate stores; returned resources fund upgrades that change later runs | The resource flow and all reward equations are local design decisions |

## Prototype rules and assumptions

The player begins with 90 fuel, 105 rations, 72 parts, level-one buildings and heroes, and a five-person road crew. A full local relay cache provides two additional crew and is consumed on deployment. It starts at three of six staged contributions; each player contribution costs ten rations. Later caches start empty. Deployment has no resource cost or timer.

Each of eight sectors offers three predefined events. Their lane order rotates across attempts. A supply cache or open road grants stores; Nova adds two stores per hero level on those event types. The depot adds one extra store per level above one to any event that grants stores. A zombie event removes its listed base crew loss minus one per four current crew, minus Knox's level when selected, with a minimum loss of one. June reduces debris losses by her level, to a minimum of zero. Survivor signals add the stated crew up to a limit of 30. Buttons display these calculated outcomes before input, and a short transition prevents duplicate sector resolution.

Reaching sector eight with crew remaining completes a run. Running out of crew ends the drill and preserves half the stores; partial recall preserves all stores. Returning before taking a lane grants no rewards and does not advance the day. A started run that ends grants recovered stores as rations, one part per three stores plus four parts per workshop level, and six fuel plus two per command-post level. Completing all sectors adds twelve rations and six fuel, advances the day, and adds three shelter residents. Failed and partial runs also advance the day. The shelter population is a visual progression measure; road losses do not remove shelter residents.

Building upgrade costs scale linearly with the current level. Hero training costs 12 parts, 8 rations, and 4 fuel times the current hero level. All levels cap at five. Resources and progress remain only in page memory and reset on reload. No real-time production, waiting, monetization, or live activity is simulated.

## Fidelity limits

The art, interface, heroes, labels, events and balance are original. This prototype does not recreate production 3D combat, proprietary visuals or sound, the real shelter layout, complete progression trees, squads of real heroes, simultaneous combat, online alliances, server authority, protection shields, PvP, live events, seasonal content, accounts, persistence, purchases, or ads. The supplied sources cannot substantiate 100% visual or functional fidelity, and this implementation does not claim it.

Further fidelity work would require authorized, version- and region-specific observations of the road controls and firing loop, early shelter onboarding, actual resource and building progression, army deployment, hero branches and composition, and alliance workflows. Commercial conclusions would require observed product disclosures and purchase flows. Review complaints were retained as research questions rather than encoded as verified facts.
