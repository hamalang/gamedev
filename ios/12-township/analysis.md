# Township — analysis and implementation notes

## Evidence reviewed

This prototype uses the supplied Apple App Store snapshot and research profile for Township (app ID 638689075, version 41.0.0 in the captured metadata). The listing describes a casual town builder combining farming, buildings, match-3 puzzles, events, collections, social play and offline access. The analysis profile maps its basic resource chain as crops → factory goods → neighbor deliveries → coins and experience → town growth. The store screenshots and description support the recognizable farm/town presentation, but the supplied materials do not expose a live game recording or the detailed economy and level rules.

The review snapshot is a recent US English sample, not a representative survey. Some reviewers enjoy farming and town building; others criticize puzzle gating, difficulty, purchase pressure, advertising expectations, and removed long-term content. Those comments identify risks worth considering, but they do not establish population-wide rates or prove that a system caused an outcome.

## Implemented loop

The local browser game starts with a small town and a six-plot wheat patch. The player plants or harvests wheat, uses two wheat to queue bread at the mill, and completes changing helicopter neighbor orders for coins and experience. Coins can build a cottage that visibly changes the town and population. A separate match-3 board offers an optional short activity and awards a small coin and experience reward. Town, farm, order, and puzzle tabs provide activity navigation. Resource counts and timers are saved in local storage; crop and mill timers continue against the device clock while the page is closed.

The map, characters, crop plots, mill, town identity, and puzzle artwork are original emoji/CSS compositions. The interaction and page layout respond to narrow phone widths as well as desktop browsers.

## Assumptions and fidelity limits

The 14-second wheat crop, 12-second loaf, starting resource counts, recipe size, order contents/rewards, level thresholds, cottage cost, puzzle board size/goal, and daily demo coin gift are invented values for a quick playable demonstration. They are not claims about Township’s live balance. The puzzle is an original match-3 minigame; the reference describes match-3 but does not provide exact levels, boosters, move counts, or board generation rules. Orders are generated locally from four templates. “T-Cash” is only a displayed starting counter and is not spent.

This is not a replica of the production client. It omits official art/audio and licensed characters, remote account synchronization, friends and regatta services, train/airplane routes, live events, full building/land catalogs, warehouse constraints, monetization, analytics, and the original puzzle economy. Nothing in the collected references allows verification of 100% behavior or visual equivalence. All implementation is an independently composed interpretation of the documented loops.

## Checks

The authoring pass checks JavaScript syntax and runs an in-browser smoke covering screen navigation, initial farm harvest, bread production/collection, and a responsive-width overflow check. These checks confirm this local prototype’s interactions only; they do not compare it to the live game.
