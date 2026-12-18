# Royal Match: product analysis and prototype notes

## Evidence and confidence

This analysis uses the Google Play US snapshot in `references/store-evidence.json` and the product profile in `references/research-profile.json`. The captured page was collected on December 18, 2026 and lists version 41304, a December 7 update, 100 million or more installs, a 4.64/5 rating from about 11.1 million ratings, free download, in-app purchases priced from $0.49 to $99.99, and no ads. These fields describe that snapshot; they do not establish current active users, revenue, purchase rates, or retention.

The store description and official help links in the evidence file document match-three levels, castle decoration, boosters, chests, bonus levels, obstacles, team play, and events. The sample contains up to 50 recent English US reviews, primarily posted December 15–16, 2026. Its ordering and language filters create selection bias. Short positive comments coexist with complaints about difficulty, purchase pressure, and rescue-game advertising that does not match the early core loop. These reviews describe individual experiences, not overall prevalence or proof that level difficulty is deliberately manipulated.

The source package does not expose original code, the complete level catalog, board-generation probabilities, all booster-combination rules, economy tuning, or online service behavior. Prototype numbers such as the first level's 24 moves, 12 grass tiles, six crates, and reward values are demonstration settings, not claims about the shipped game.

## Product loop

The short loop is to swap neighboring pieces, make a match of at least three, and clear level targets with a limited move budget. The documented power-ups add planning choices: four in a row makes a Rocket, a two-by-two match makes a Propeller, a five-piece line makes a Light Ball, and a T/L intersection makes TNT. Some levels also include target objects such as boxes, grass, cupboards, or other obstacles. Wins award stars, coins, and boosters; unused moves may add bonus coins.

The longer loop converts stars into castle tasks. Completing a room or area opens more locations and reward chests. Lives limit repeated attempts, with five free lives and a recovery interval; teams can share lives. Events reuse level wins as progress toward races or team goals, while coins and boosters can help with difficult boards. The store's no-ad claim and offline-play claim support a low-interruption solo framing alongside optional team and leaderboard systems.

## Product observations

- **One win can advance several goals.** The board objective, castle stars, event crowns, coins, and team progress can all move from a single clear. This may make a short session feel productive. Validate with player comprehension and session-level progress feedback rather than assuming that reward density causes retention.
- **Special pieces make the basic rule grow into a strategy.** Match shapes have visible outcomes and different clearing patterns, so players can learn through cause and effect. Validate whether players understand when to create and combine each special, and whether these choices improve perceived control on harder boards.
- **Castle tasks give a concrete reason to keep clearing levels.** Visible rooms turn repeated puzzle wins into a persistent visual change. The evidence supports castle renovation as a central system, but does not quantify its effect on continued play.
- **No ads and optional team features serve different play styles.** No-ad positioning can reduce interruption during a focused puzzle; teams add help and competition for people who want it. Measure team and solo experiences separately because social play is not required for the documented core loop.

## Risks and open questions

The review sample includes both players who call the game relaxing or fun and players who describe later levels as frustrating, expensive, or difficult to progress. Since failure consumes a life, a difficult run can become a wait or spending decision. The evidence does not show how common this experience is or establish its cause. A useful product test would compare clear failure feedback and goal visibility, then measure retries, life depletion, and perceived fairness across early and later players.

Several sampled reviewers say they expected more rescue-the-king gameplay from advertisements and instead encountered match-three levels. That signals an expectation mismatch for some reviewers; it does not characterize all ads or players. Store creative tests should include post-install expectation fit alongside click-through and install rates.

Many events, leaderboards, and team goals may add variety, but overlapping timers could also make optional activities feel like chores. The references confirm that several named events exist, but do not reveal how often users see them or whether they cause fatigue. Activity completion and main-level continuation should be measured together.

## Prototype

The browser prototype uses original CSS and vector artwork and models a self-contained slice of the documented loop:

- An 8×8 board with six candy types, adjacent swaps, gravity, refill, cascades, and limited moves.
- Grass and crate targets that are damaged by clears; level completion awards a star and a move-based coin bonus.
- Four-piece Rockets, five-piece Light Balls, two-by-two Propellers, and intersecting-match TNT, plus a local Hammer, Shuffle, and Extra Move.
- Four castle rooms with sequential star-priced repair tasks, a five-crown King's Cup demo, a local team card with one daily life request, and a daily coin gift.
- Five lives with a 30-minute recovery timer and local coin-funded refill; browser `localStorage` preserves the board and progress.

All controls and rewards are local. There are no original game assets, accounts, real multiplayer, live leaderboards, purchases, advertising, or backend event timers. This implementation follows the observable loop and the evidence boundaries; the supplied materials are not sufficient to claim 100% equivalence with the commercial game.
