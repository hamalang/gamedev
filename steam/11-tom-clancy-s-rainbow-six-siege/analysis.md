# Tom Clancy's Rainbow Six Siege — evidence analysis and prototype notes

## Evidence reviewed

The supplied Steam listing snapshot was collected on December 18, 2026. It ranks Rainbow Six Siege at 11 in the captured playable-game chart, lists free access, and describes Quick Match and Unranked as the free modes available with a selection of operators. The same listing says Ranked playlists, Siege Cup, additional operators, and cosmetics require payment to unlock. Its description identifies high-stakes 5v5 attack-versus-defense rounds, operator-specific tactics, drones, reinforcements, barricades, traps, destruction, vertical play, and seasonal updates.

The research profile reports 70,771 concurrent players and a peak of 78,314 for its December 18 observation. Its lifetime review aggregate records 654,544 reviews, while the captured review excerpt is a separate set of at most 50 English-language reviews returned in Valve's default ordering. Those are snapshot values, not current service guarantees or causal explanations for the rank. The review subset includes praise for social play and tactical depth alongside strong frustration with matchmaking, learning cost, audio, updates, payment boundaries, and conduct. It is a non-random sample and cannot estimate how typical any one experience is.

The source material establishes advertised features, not the complete rules for ranked access, operator balance, destructible geometry, gadget behavior, bomb timers, matchmaking, map layouts, or economy. Review statements describe individual accounts and are not independently verified by this prototype.

## Product loop interpretation

The round loop is preparation, intelligence gathering, controlled entry, a short engagement, and a decision about the objective. Defenders can shape routes with reinforcements, barricades, and traps. Attackers can scout with drones, open walls, bypass defenses, and use vertical routes. Each side's plan matters because information, map geometry, and remaining operators change what the team can safely do.

The design's defining contrast is between the preparation phase, where teams shape the encounter, and the live phase, where they act on incomplete information. A tactical prototype can make that decision sequence visible without reproducing the original first-person controls or real-time network combat.

## Prototype mapping

index.html, style.css, and game.js implement Site Zero, an original, local tactical drill. It has a compact room grid with hard walls, soft panels, reinforcements, a bomb site, and five operators per side. Attackers may sweep with a drone and breach a soft panel. Defenders may reinforce a panel and place a trap. In live play, each operator can move, fire through a clear lane, use a small role-specific gadget, or interact with the bomb site. The opposing squad responds after the player's team cycle. Rounds alternate sides, track an attack and defense score, and end on squad elimination, detonation, or defuse.

The prototype uses the documented categories—5v5 roles, attack and defense, drones, gadgets, reinforcements, traps, destruction, and an objective—but turns them into an abstract grid exercise. It emphasizes choice sequencing and information rather than aiming skill, spatial audio, live teamwork, or precise map knowledge.

## Design questions

1. Does a single drone sweep give enough information to make the breach choice feel consequential?
2. Do reinforced panels and the trap make defenders feel able to shape the attacker's route without closing every route?
3. Does giving each operator one action per cycle create a readable team plan while preserving the tension of a fast round?
4. Can a new player understand the plant and defuse path without a long tutorial?

## Fidelity limits

All map coordinates, operator names, roles beyond the broad operator concept, abilities, health, damage, sight and movement rules, preparation limits, defuse steps, and round timing are invented local demo rules. The prototype is not a first-person shooter and omits real-time aiming, recoil, sound propagation, voice communication, online opponents, team matchmaking, operator and map rosters, ranked progression, Siege Cup, seasonal content, purchases, and Ubisoft or Steam services. Store and research references do not provide enough detail for a 100% recreation. Higher fidelity would require authorized, version-tagged gameplay and interface captures across maps, modes, operators, onboarding, progression, and paid and free access.
