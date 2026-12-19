# Toon Blast prototype analysis

## Product evidence

The supplied Google Play snapshot identifies Toon Blast as Peak's free puzzle game with ads and in-app purchases, 100M+ installs, version 24640, and a captured US grossing rank of 15. These are dated snapshot fields, not live metrics. The listing's description supports the core action of blasting cubes and making combos, varied objectives and obstacles, boosters, stars and rewards, episode unlocks, teams, teammate-shared lives, competition, and device sync. The research profile adds the three named traveling characters and reports that the provided store screenshots show colorful boards with route and obstacle variety. See `references/store-evidence.json` and `references/research-profile.json`.

The review excerpt is a small, recent, US English sample, not a representative survey. It contains comments praising colorful casual play and comments describing difficulty, resource pressure, ads, updates, or progress concerns. Those comments are individual accounts and are not used here as verified product behavior.

## Prototype mapping

| Evidence-supported loop | Local implementation |
| --- | --- |
| Tap cubes and make combos | Eight-by-eight board; flood-filled orthogonal same-color groups of at least two cubes pop in one move. |
| Unique objectives and obstacles | Each level asks for marked stars and wooden crates. Cleared neighboring cubes chip crates. These specific goal types and rules are demo choices. |
| Boosters and powerful combos | Groups of 5, 7, and 9 create a rocket, bomb, and disco star. Hammer, row blast, and column blast are targetable local boosters. |
| Stars, rewards, episodes | Wins earn one to three stars and local coins; every 12 earned stars advances the displayed episode marker. |
| Teams and shared lives | A local Bubble Pals panel offers a one-time simulated team gift. No online team or player exists. |
| Continued play and difficulty | Moves are limited, a loss consumes one local life, and a win advances to a newly generated level. The scaling and rewards are invented. |

The presentation uses an original bay illustration, colorful cube styling, a mascot-free character crew badge, and responsive phone-first layout. It does not use official game art or copied screenshots.

## Unknowns and limits

The supplied listing and snapshot do not specify the current level layouts, move budgets, obstacle damage rules, booster thresholds, booster inventories, star distributions, reward amounts, life recovery timing, event schedules, team limits, ad presentation, or purchase catalog. Bubble Bay supplies approachable sample values for these to make the board playable; they should not be mistaken for the commercial game's current rules.

The prototype is a single-player local simulation. It has no network, account, cloud save, real device synchronization, actual team competition, active event service, ad provider, store billing, or server-side level balancing. Browser local storage is the only persistence and can be cleared by the user or browser. The evidence snapshot's ranking, rating and review themes are not treated as proof of retention, monetization, fairness, or causation.

## Design considerations from the supplied research

The product summary emphasizes a low-friction tap rule plus room for planning through objectives and obstacles. The prototype keeps the group action consistent and makes the two goals visible above the board. Since the supplied review sample includes both enjoyment and frustration reports, the demo keeps boosters and extra moves understandable, shows remaining goals and moves, and avoids forced ad or purchase interruptions. This is a prototype design decision, not a statement about the live product.
