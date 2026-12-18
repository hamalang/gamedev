# Township — analysis and implementation notes

## Reference basis

The product snapshot in `references/store-evidence.json` identifies Township as Playrix's free-to-play casual town-building and farming game, with match-3 puzzles, limited-time events, competitions, collections, social features, and offline play. It lists in-app purchases ($0.99–$149.99 per item in the captured US store metadata) and no in-game ads. The store description says connectivity is not required for the core game, while competitions and additional features require internet. The snapshot reports a rank of 6, a 4.685 rating, and more than 13 million ratings; the rank is a dated third-party US grossing-list position, not a measure of revenue or evidence of why the game performs well.

`references/research-profile.json` describes the central resource chain as growing crops, processing goods, filling orders, and using rewards to expand a town. Match-3, events, collections, decoration, and social systems give players parallel short- and long-term goals. It also summarizes a small, recent US English review sample. Those comments include both reports of relaxing, varied play and complaints about waiting, puzzle difficulty, purchases, prompts, or advertising expectations. The review sample is selected and cannot establish how common any sentiment is.

## Core loops represented

1. **Short session:** collect ready crops or goods, plant a new crop, start bakery production, or play a match round.
2. **Resource loop:** crops supply the bakery and some resident orders; factory goods and farm goods can be delivered for coins and experience. Order rewards and park construction make town growth visible.
3. **Puzzle loop:** swap adjacent tiles, clear matches toward a small target, and earn a one-time coin and experience reward on success. A Flower Fair meter receives progress from crops and match play.
4. **Return loop:** timers continue against the local device clock while the page is closed, and a once-per-local-date basket provides a daily check-in reward.

## Design interpretation

The implementation puts farming, production, orders, town growth, and a small match-3 board behind consistent navigation. This lets the player switch activities while a local timer runs, reflecting the reference's mix of asynchronous production and immediately playable puzzle sessions. The town overview surfaces a park project, order prompt, event meter, and daily basket as parallel goals. It favors clear feedback and quick access over a tutorial-heavy sequence, informed by the review-profile risk that repeated prompts can interrupt player autonomy.

## Monetization and risk considerations

The evidence confirms in-app purchases and the absence of in-game ads in the captured store listing, but does not establish sales, conversion, or the intent behind any individual offer. The research profile reasonably hypothesizes that timers and match-3 boosters or extra moves may make convenience spending attractive; the available snapshot cannot verify that hypothesis. This prototype has no real-money purchase, ad, booster, energy, or pay-to-continue system. Its short timers and free demo-coin button are development conveniences, not Township economy claims.

The documented product breadth raises a fidelity risk: this prototype only sketches the farming-to-order chain and offers a compact puzzle. It does not provide the persistent breadth, volume of content, town editing, collections, competitions, co-op, or social connectivity that the store listing describes. A successful run through the prototype therefore demonstrates interaction flow, not equivalent depth or retention.

## Fidelity limits and unknowns

The available evidence does not include source code, original assets, full level data, complete progression, server behavior, or exact crop and factory recipes, timer durations, order probabilities, costs, rewards, puzzle rules, or live event schedules. All prototype economy values and timing are illustrative. CSS shapes and Unicode symbols stand in for proprietary art. Persistence is local to one browser profile; the app does not sync or authenticate.

The implementation should be judged as a small playable interpretation of the documented loops. A 100% behavioral or visual match cannot be established from the collected references alone.
