# Marvel Rivals — analysis and implementation notes

## Evidence reviewed

This prototype is based on the supplied Steam store snapshot and research profile in `references/`. The store describes Marvel Rivals as a free-to-play, superhero team PvP shooter built around 6v6 action, a large Marvel hero and villain roster, character abilities, Team-Up skills, destructible environments, and continued seasonal additions of heroes and maps. Store screenshots are part of the evidence bundle, but there are no gameplay recordings, official game assets, source code, or backend rules in this task folder.

The snapshot records rank 13, 62,035 concurrent players, and a peak of 69,753 for the captured leaderboard moment on 2026-12-18. These are snapshot concurrency figures, not sales, revenue, retention, or trend data. The review list is empty and its summary says “No user reviews”; this evidence cannot support positive or negative player-feedback themes.

## Core loop interpretation

The prototype represents a short team fight: choose a combat kit, deploy with five simulated allies, move and fire into a six-member rival squad, use a character ability, build a shared Team-Up meter, and contest the central objective. The capture meter gives the local match a clear win condition. Cover blocks movement and shots and can be damaged until it breaks, opening a lane. A two-minute clock ends the round if the capture point is unresolved.

The source material confirms 6v6 team PvP, character abilities, Team-Up skills, destructible battlefields, and new heroes/maps as continuing content pillars. It does not specify a capture-point mode, an objective radius, how the match ends, respawns, hero roles or controls. The capture scenario and those implementation details are a playable interpretation, not a claim about the live game's modes or rules.

## Systems and local assumptions

The three selectable kits are original placeholders: Aster is a durable nearby healing and pushback specialist, Volt dashes and attacks in a chosen direction, and Morrow heals nearby allies and disrupts nearby rivals. Comet Link is a shared squad attack that charges while the player stays near allies around the objective and when the squad eliminates rivals. Both teams have five additional AI actors. Actors move toward opponents or the center, fire simple projectiles, can be eliminated, and return after a short delay.

All detailed values are invented for this prototype: a 120-second round, capture radius and rate, hero health and movement speed, projectile damage and cadence, energy regeneration, ability costs and recharge, team-up charge, cover durability, AI behavior, invulnerability, and respawn timing. The interface's local training profile counters persist in browser storage. These mechanics are not evidence of Marvel Rivals' actual tuning, progression, account behavior, or combat rules.

## Evidence boundaries and risks

The supplied material does not define exact modes and objective rules, character rosters or statistics, controls, match duration, damage, cooldowns, progression, unlock conditions, paid content, or the detailed relationship between particular heroes' Team-Up skills. The profile describes the game as free to play at the captured store price, but does not establish how any in-game items or content are monetized. Those details remain unknown.

Team coordination and character combinations are advertised as central features, so roster balance, clear communication of synergies, and reliable online play are reasonable areas to investigate. They are product risks to validate, not observed problems: no player reviews or service-performance evidence were included. The snapshot's concurrent-player count also cannot demonstrate why players joined or stayed.

## Interaction and implementation

- Choose Aster, Volt, or Morrow before deploying. Click **Deploy Squad** to start a local match.
- Move with WASD or arrow keys, aim with the pointer, and hold the left mouse button on the arena to fire. Press Q to use the selected ability and E to activate Comet Link after the charge meter fills.
- Stay near the central Rift Core while your squad contests it. Azure capture progress reaching 100% wins; otherwise, the round resolves from the capture meter when the clock expires.
- On touch screens, use the on-screen movement pad and Fire button; tap the arena to place the aim point.
- Use **Reset Match** to return to hero selection and reset the round.

The implementation is a standalone HTML, CSS, Canvas 2D, and vanilla JavaScript prototype. It uses original drawn arena graphics and generic character silhouettes; it does not include official character art or the actual multiplayer game. It has no networking, matchmaking, server authority, account progression, full hero roster, or live-service content, so equivalence with the complete game cannot be established from this slice.
