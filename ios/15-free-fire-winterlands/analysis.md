# Free Fire: Winterlands · evidence and prototype analysis

## Evidence reviewed

The local evidence bundle contains the U.S. App Store listing snapshot in references/store-evidence.json and an analyst research profile in references/research-profile.json. The listing record is dated December 18, 2026, identifies Free Fire: Winterlands as free to download, and lists version 1.135.1, a 4.01 rating from about 371,000 ratings, and task rank 15. The research profile also mentions a rank 11 from a different captured ranking context. These values belong to their respective snapshots; neither indicates a current ranking or explains performance.

The listing says that a roughly ten-minute match places 50 players on an island. Players parachute to a starting point, search for weapons and supplies, stay in the safe zone, and try to survive longest. It also describes four-player squads with voice chat and a 4v4 Clash Squad mode with round economy and weapon purchases. Its Winterlands description features the Frost Castle battlefield, capturing Yeti sculptures, collecting supplies, escaping before area collapse, riding a Snowy Owl updraft, and daily tokens that feed a dice-based Snowy Board reward activity. The listing also says Frey gains damage reduction by landing hits.

The profile's review notes summarize a recent, self-selected sample. They report both positive experiences and complaints about fairness, connection, prices, and theme preferences. Those are individual reports rather than independently verified incidents or a representative measure of player opinion. Store evidence does not publish precise weapon balance, loot rates, zone timings, the detailed Yeti interaction, capture duration, bot behavior, or the exact activity progression and reward economy.

## Evidence-to-prototype mapping

| Store evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Parachute landing choice and open island | Player selects Frost Castle or Snowy Ridge, then drops at a distinct location on a hand-drawn island | Only two local spawn choices are provided; there is no parachute animation or full Bermuda map |
| 50 players, weapons, survival objective | A small solo field drill with simulated rivals, sidearm/rifle loot, ammo, health, armor and eliminations | Ten local bots stand in for the much larger online match; bot AI and combat values are invented |
| Safe-zone survival | Five timed contraction phases; staying outside the current ring drains health | Timings are compressed for a brief playable round and are not production timings |
| Frost Castle: capture Yeti sculptures and collect supplies | A hold-still capture objective, two supply crates, and objective progress panel | Capture duration, placement, count and event token handling are demonstration choices |
| Escape on a Snowy Owl before collapse | An Owl updraft marker becomes a successful event extraction after the local objectives are met | The extraction is a single local interaction, not the in-game traversal or full match flow |
| Daily tasks produce tokens for Snowy Board dice rolls | Successful event extraction displays one local event token | No daily reset, task system, dice board, lap rewards, or item catalogue is implemented |
| Frey gains damage reduction when landing hits | Not implemented as a character ability | The exact skill is cited in the listing, but a character roster would distract from the selected event loop; the prototype does not imply that its generic armor models Frey's skill |
| Four-player voice squads and 4v4 Clash Squad | Not implemented | Both require online players and distinct team/mode rules, so they are outside this solo field drill |

## Prototype loop and assumptions

The player chooses a risky event-site drop or a quieter perimeter route, finds gear, and fights a small set of scripted local rivals while the safe area closes. The event path adds a Yeti capture that rewards staying still and exposed, two optional route pickups, and an escape objective that rewards rotating to the Owl before the final closure. The player can instead win the survival drill by eliminating every local rival. A medkit, armor plates and a rifle pickup give the player a few readable tactical choices without simulating the production game's full inventory or weapon selection.

The round lasts about 74 seconds. Rivals move toward nearby combat and fire on a short cooldown; aim and weapon hit resolution are intentionally simplified. Loot locations, health, damage, ammunition, weapon range, the one-time event token, safe-zone centers and the compressed schedule are original demo values, not reverse-engineered production data. No account or match state persists after refresh.

## Fidelity limits and follow-up evidence

This is an original single-device browser prototype. It has no Free Fire art or audio, accounts, networking, server authority, matchmaking, human opponents, squad voice, revival, vehicles, complete weapon catalog, ranked modes, purchase flow, daily event cadence, Snowy Board, or production reward balances. Recent review complaints were not used as design facts or presented as verified system defects.

Higher fidelity would require an authorized current gameplay capture of the landing flow, exact battle and safe-zone pacing, event-site capture rules, crate contents, Owl escape conditions, token/task progression, and how the Winterlands event fits across Battle Royale and Clash Squad. Separate observation would be needed for squad communications, Frey's skill behavior, production weapon tuning, and ranked outcomes. Those specifics should be checked against version and region before adjusting these demo assumptions.
