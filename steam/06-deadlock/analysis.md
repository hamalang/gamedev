# Deadlock (Steam) analysis and prototype notes

## Evidence and limits

This analysis uses the Steam snapshot captured on 2026-12-18 in `references/store-evidence.json` and the accompanying research profile. The store description explicitly says Deadlock is a multiplayer game in early development, that gameplay is experimental, that much of the art is temporary, and that access is limited to friend invites from playtesters. The captured listing has no public review sample. The rank and concurrent-player values are one-time platform observations; they do not establish retention, satisfaction, or commercial success.

The snapshot does not specify the game's controls, characters, map, combat, objectives, match length, win conditions, progression, matchmaking, social tools, feedback channel, data handling, resets, or release schedule. The `price` field is null while `is_free` is false, so this snapshot does not establish a purchase model. The four linked store images are included as references, but they cannot fill in systems that the store text does not explain. This implementation does not present remembered or inferred game details as verified facts.

## Product and test loop

The defensible product loop from this snapshot is a test loop: a playtester shares an invitation, a recipient enters a limited build, the tester tries whatever experimental multiplayer content is present, and the team can learn from participation. The actual in-session actions and feedback route are undisclosed, so the profile correctly treats them as unknown.

The access restriction can help keep an early test population bounded and willing to tolerate temporary content. It also creates a social gate and leaves non-invited players without a way to verify claims. Experimental changes may make prior learning or saved progress less durable. These are design risks derived from the stated access and development status, not reported player complaints; there are no reviews in the captured sample.

## Playable local prototype

The browser prototype makes the evidenced test workflow concrete without inventing a combat mode: the access screen explains the local invitation simulation, a local preview pass opens an experimental room, and a small movement lab lets the player visit three interaction probes and save a feedback note. The movement lab is an invented stand-in solely for demonstrating an experimental session and report flow. It does not depict Deadlock's actual rules, map, characters, or online multiplayer.

The invite token and feedback are local to this browser. They do not issue a Valve invite, contact a playtester, send telemetry, or persist to a server. The visual treatment uses original CSS and vector-like shapes rather than game assets. The prototype does not implement accounts, matchmaking, multiplayer networking, moderation, progression, monetization, or patch updates.

## Useful follow-up evidence

To improve fidelity, capture an authorized session with the actual build and record its movement, match objective, interface, multiplayer roles, session end, and feedback path. Each observation should include build/version and whether it came from the game or a playtest instruction. Recheck invitation behavior, saved-state resets, and any store changes in a later snapshot. Until that evidence exists, a precise imitation of gameplay cannot be verified.
