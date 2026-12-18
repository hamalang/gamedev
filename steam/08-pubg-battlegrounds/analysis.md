# PUBG: BATTLEGROUNDS — evidence and prototype analysis

## Evidence reviewed

This analysis uses the Steam evidence snapshot collected on December 18, 2026 and the accompanying research profile. The captured listing describes PUBG: BATTLEGROUNDS as a free-to-play action, adventure and massively multiplayer game. Its store text organizes the main experience around three verbs: land, loot and survive. It describes a choice between safer outskirts with less equipment and dense cities with better loot and immediate fights; weapons, supplies, attachments and care packages; and an ever-smaller safe zone that forces survivors together. Elimination ends the match, with the last survivor claiming victory. The listing also names Team Deathmatch, Arcade, seasonal events and custom lobbies as additional ways to play.

The snapshot records rank 8, 91,652 current players and an 824,845 peak in the captured Steam concurrent-player data. These are dated participation measurements, not evidence that a particular mechanic caused success. The aggregate review summary is marked Mixed, with 176,219 positive and 101,257 negative recommendations out of 277,476 captured total reviews. The attached sample is only eight English reviews from the source endpoint, collected by a non-random default sort. A long positive review praises gunplay, final-circle tension and playing with friends, while several negative reviews report cheating, bans, bugs or unclear currency rules. These reports show themes in the sample; they do not estimate frequency or establish service-wide causes.

The research profile also records a December 2026 update that added a permanent 5v5 Demolition mode with up to 13 rounds and a first-to-seven objective, and it discusses map and weapon rotation, seasonal activities and cosmetic purchases. Those details are documented context, not a complete specification of match rules. The evidence does not provide exact map geometry, weapon recoil, damage, loot tables, circle timings, movement speed, bot behavior, matchmaking, team revive rules, vehicle handling or anti-cheat implementation.

## Product loop and design observations

The core loop is a sequence of risk choices: choose a landing area, search for a usable loadout, read the safe zone, decide whether to fight or rotate, and try to remain alive as the playable space contracts. Hot drops can create early combat and fast learning at the cost of survival; quiet drops can offer time to prepare but may leave a player under-equipped. The shrinking zone turns distance and timing into pressure, while elimination makes each decision consequential.

These are design interpretations of the store description and research profile. The captured player comments suggest that satisfying gunplay, tension in late circles and social play can support replay, while cheating, unclear rules and performance concerns can damage trust. The review sample is too small and self-selected to prove that any one theme drives retention or commercial performance.

## What this prototype implements

The local prototype presents an original top-down island with two landing choices: Outskirts and Harbor Yard. Deploying starts a short solo drill with local survivor bots, supply markers, three weapon slots, ammunition, armor and first-aid items. The player moves with WASD or arrow keys, aims with the pointer, fires with the mouse, reloads with R, loots nearby supplies with E, uses a med kit with Q and can use the on-screen controls on narrow screens. The safe zone contracts in phases, damages players outside it, and bots can be eliminated by the player or by the local simulation. A run ends in a placement result; best placement and career eliminations save locally.

The two drop choices intentionally make the documented tradeoff visible. Harbor starts closer to more loot and more bots; Outskirts starts quieter with a smaller equipment spread. Loot, weapon damage, magazine size, bot movement, zone movement, health, armor, phase interval, match duration, placement logic and all reward values are invented demonstration rules. The canvas map, visual language, names and interface are original CSS and JavaScript work.

## Fidelity limits

This is an offline single-player practice game. It does not reproduce PUBG maps, official art, sound, animation, recoil, vehicles, squads, revive systems, networking, matchmaking, server events, the full weapon and attachment catalogue, official modes, anti-cheat, progression, purchases or live-service economy. It does not claim that its bots, circle schedule or weapon behavior match the production game. A higher-fidelity study would need an authorized gameplay capture across several maps and modes, with controls, weapon handling, loot distribution, zone transitions, team rules and update version recorded separately.
