# NYT Games — evidence and prototype notes

## Evidence reviewed

The supplied US App Store snapshot was collected on December 18, 2026. It records a free listing at captured rank 19, a 4.80 average rating from about 304,875 ratings, and a December 10, 2026 update date. These are dated listing fields; they do not establish revenue, audience behavior, or the reasons behind a chart position. The listing title is “NYT Games: Wordle & Crossword.”

The description presents a collection of word, logic, and number games with new daily puzzles. It names Wordle, the Crossword and Mini, Connections, Spelling Bee, Sudoku, Strands, Pips, Tiles, Letter Boxed, badges, stats, leaderboards, archives, and hints. It describes a five-letter Wordle guess in up to six tries and a 3×3 Sudoku rule. It also mentions increasing weekday Crossword difficulty, skill levels, an archive for subscribers, and friend score comparisons. A single listing description cannot show all current app screens, puzzle content, subscription entitlements, or ranking behavior.

The snapshot contains up to fifty recent US App Store reviews from an RSS feed. Some sampled comments describe playing daily, enjoying the games, or liking the gold-star feedback. Others object to repeated rating prompts, game ordering, access behind a paywall, Wordle dictionary choices, or crossword screen mirroring. This self-selected sample cannot establish how common those experiences are. The accompanying research profile synthesizes the store description and review sample into product hypotheses; it does not turn the sampled comments into population claims.

## Prototype loop

Daily Letter Club is an offline browser prototype with two original sample puzzles: a five-letter guessing board with six guesses and a four-by-four mini crossword with shared across and down entries. Players can use keyboard input or visible controls, check crossword entries, and view locally stored plays, wins, a recent result, and a completion streak. The fixed sample answer is PLANT. Crossword clues and answers are original.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| A collection centered on word and puzzle games | A home page with separate Wordle and Mini Crossword cards | Only two original samples are implemented. |
| Wordle asks for a five-letter answer in six guesses | Six rows of five tiles, letter feedback, keyboard, and Enter/Backspace controls | The answer bank and fixed sample answer are local demo content, not NYT’s daily puzzle or dictionary. |
| The Mini is a shorter crossword | An original four-by-four grid, clue list, crossings, and a check action | Grid, clue style, and solution are invented; production clue and editing behavior is unknown. |
| Stats and badges celebrate progress | A Stats screen tracks sample plays, wins, streak, and recent Wordle pattern | No badge collection, account sync, leaderboard, or official score format exists here. |
| New puzzles are offered daily | The interface presents a daily set and stores completion data on-device | Puzzle content is static. The date label and local streak do not deliver a new live puzzle. |
| Reviews mention app ordering, prompts, access, dictionary, and casting | Game navigation is direct, help is optional, and no paywall or review prompt appears | The sample cannot quantify those issues; the prototype does not model subscription access or casting. |

## Open questions for a fuller study

The available evidence does not specify the current daily puzzle delivery process, accepted Wordle words, clue editor behavior, crossword reveal/check tools, subscription boundaries, archive contents, or the exact scoring and streak rules. It also cannot show how players move between the many games in a single session or whether game ordering changes discovery. A fuller study would inspect the live client and official access rules, then observe first-session discovery, puzzle completion, use of hints, and navigation between game types. Review text should guide those questions rather than serve as a population estimate.

## Scope and provenance

Listing facts and review themes above are paraphrased from `references/store-evidence.json`. All UI, puzzle content, answer bank, interactions, and local stats are original prototype work. No official puzzle text, assets, account, or network service is used. The supplied evidence cannot establish 100% equivalence with the live app.
