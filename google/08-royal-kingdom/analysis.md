# Royal Kingdom: evidence analysis and prototype scope

## Evidence reviewed

The supplied Google Play snapshot was collected on December 18, 2026. It identifies Royal Kingdom as a free puzzle game from Dream Games, Ltd., with a captured U.S. grossing rank of 8, 100,000,000+ installs, a 4.83 rating from about 2.95 million ratings, and in-app purchases listed at $0.99–$99.99 per item. The store metadata marks the listing as containing no ads. These are dated store facts; they do not establish current retention, revenue causality, or the frequency of any player experience.

The listing describes a match-three adventure starring King Richard, Princess Bella, the Wizard, and the Dark King. Its documented loop is to solve match-three levels, overcome unique obstacles, earn coins, build and explore kingdoms, defeat the Dark King and his army, and uncover new lands. Parliament Square, the University, and the Princess Tower are named examples of districts. The copy also mentions leaderboards and generous rewards. The accompanying research profile describes short sessions, lives, boosters, extra moves, and chapter progression as themes appearing in player feedback, while noting that the supplied store material does not publish their exact values.

The recent review sample contains very short positive comments about the game being fun, challenging, relaxing, and free of ads. It also contains complaints about advertising or screenshots promising rescue puzzles that players do not encounter often, late-game move limits and booster pressure, missing team chat or event features, and perceived unfair contests. These are individual reports from a small, newest-first U.S. English sample. They indicate themes worth investigating; they cannot be used as population percentages or proof of intentional manipulation.

## Product loop interpretation

The prototype uses the documented structure as its spine:

1. A player swaps adjacent colored pieces on an 8×8 board.
2. Matches of three or more clear pieces, advance crown and crate goals, and consume a move.
3. Cascades provide a larger score; the local demonstration also gives stronger effects to larger matches.
4. Completing both goals awards coins and stars, advances the chapter, and refreshes the next level.
5. Stars buy named kingdom districts, while the campaign meter connects construction to the Dark King objective.

The game is intentionally readable as a short mobile session: the current goals, remaining moves, score, boosters, lives, and next construction choices stay visible. The Kingdom tab provides the longer-term reason to replay levels without pretending to be the complete live service.

## Implementation choices and assumptions

The board uses six original CSS gem styles, deterministic crate placement for the current level, local cascades, a hammer that clears one tile, and a shuffle booster. A four-or-more match is treated as a stronger local event through the prototype's illustrative rules. Winning awards 20–36 coins and three stars; building costs are 6, 9, and 12 stars. Three demonstration levels use goals of 12/18/24 crowns and 5/7/9 crates. Lives, moves, scoring, booster counts, district costs, and the level catalogue are invented because the evidence does not disclose them.

All visuals are CSS and text symbols created for this prototype. Progress is stored in local browser storage; no account, network call, ranking service, purchase flow, ad delivery, team chat, event calendar, original asset, or official game balance is included. The browser demo is therefore an independent interpretation of the documented match-three-to-kingdom loop.

## Fidelity limits and follow-up evidence

The supplied references cannot prove the original board generation, obstacle rules, special-piece combinations, life recovery, level progression, chapter timing, economy, leaderboard scoring, or purchase presentation. They also cannot establish how often the advertised rescue scenes appear in the live game. A higher-fidelity study would capture an authorized gameplay session across early and late levels, record every objective and special-piece interaction, compare the visible store promise with the first twenty levels, and measure how wins, failures, lives, boosters, and construction rewards connect. Until those observations exist, this implementation should be judged as a playable original-art prototype that makes the documented systems legible, not as a verified replica.
