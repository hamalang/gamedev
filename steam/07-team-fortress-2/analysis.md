# Team Fortress 2: evidence analysis and prototype notes

## Evidence and limits

This analysis uses the Steam evidence snapshot collected on 2026-12-18 and the accompanying research profile. The captured listing identifies Team Fortress 2 as a free-to-play action game and describes nine distinct classes with different tactical abilities and personalities. It names training and offline practice as ways to hone skills and lists Capture the Flag, Control Point, Payload, Arena, King of the Hill, and other modes. The store also describes ongoing free content, equipment, and collectible hats. The snapshot records rank 7 in the captured global concurrent-player listing, with 108,305 current players and a 119,528 peak value.

These are one-time captured values. Rank and concurrent players are participation signals; they do not show why people play, how long they stay, or whether a specific system caused the game's popularity. The rating summary in the evidence file reports 21,557 positive and 6,397 negative recommendations out of 27,954 total reviews. The attached sample contains up to 50 English reviews and is a convenience sample rather than a random survey. Review themes should be read as individual reports, not estimates of how often an experience occurs.

The store evidence supports the broad loop of choosing a class, joining a team match, using class differences to support the team, and pursuing the selected mode's objective. The research profile further notes that players can change class as team needs shift and that items add collection and identity goals beyond matches. The source snapshot does not define the exact controls, class statistics, weapon damage, ability cooldowns, maps, scoring values, match lengths, matchmaking rules, or server behavior used here. It also does not verify every detail of the original combat simulation.

## Product loop and design observations

The documented modes put different purposes around team combat: Capture the Flag asks players to take and return an objective, Control Point centers on holding an area, and Payload centers on escorting a cart. Nine classes create team composition choices around attack, defense, movement, and support. Training and offline practice offer an entry point for learning, while equipment and hats create longer-term collection and customization goals.

The research profile highlights class identity, varied objectives, humor and social stories, and a free core game paired with collecting as possible strengths. These are hypotheses about appeal, not causal conclusions. Its review sample includes praise for class variety, chaotic matches, humor, and playing with friends, alongside reports of difficult onboarding, skill gaps, bots, moderation, balance, and maintenance concerns. Because the sample is small, self-selected, and recently collected, it cannot establish the prevalence of any concern.

## What this prototype implements

The browser demo turns the documented practice and objective concepts into a short local drill. It presents all nine class names, a top-down original-art arena, WASD or arrow-key movement, mouse aim and firing, local bot teams, respawns, and three selectable modes: Control Point, Payload, and Capture the Flag. A match ends at three points. The selected class, mode, and career-win count are kept in browser storage when available.

The exact arena layout, bot count and behavior, movement and weapon values, class stats, ammo, score limit, respawn delay, and all Q-key abilities are prototype assumptions. The ability names and effects are demonstration mechanics, not claims about the original game's weapon and item rules. Control Point progress, payload movement, and flag pickup and return are simplified local scoring rules. The bots are not players and do not use networking or matchmaking.

## Prototype boundaries and follow-up evidence

This implementation does not reproduce the original game's maps, art, animations, sound, physics, full set of modes, actual class loadouts, inventory, crafting, trading, achievements, multiplayer, servers, community features, or moderation systems. It has no Steam integration or remote data collection. The local win counter is a small practice reward and is not an equivalent to the original game's item or achievement progression.

For higher fidelity, capture an authorized gameplay session and record the actual controls, class loadouts, mode-specific scoring and timing, respawn and class-change behavior, and how match outcomes lead into the next round. Compare each observation with its game mode and build version. Item acquisition and trading need separate evidence from gameplay capture. Until those details are observed, the prototype should be understood as an original browser practice game inspired by the store-documented concepts, not a faithful reproduction of the full game.
