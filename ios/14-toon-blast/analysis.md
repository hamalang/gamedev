# Toon Blast — analysis and prototype notes

## Evidence reviewed

The supplied App Store listing and screenshots describe a casual cube-popping puzzle with level goals, obstacles, boosters, stars, teams and team help, offline play, and new episodes. The December 18, 2026 task snapshot records rank 14; the supplied research profile reports an approximately 4.72 cumulative rating from about 2.84 million ratings. These store signals do not measure retention or show which feature caused performance. The recent review sample contains praise for satisfying pops and long-term play as well as complaints about high-level difficulty, resource pressure, optional activities, and account continuity. It is a small, recent, self-selected sample: comments alleging that boards are rigged are not verified facts.

The evidence does not provide complete live level layouts, progression rules, booster-generation thresholds, life refill timing, event schedules, purchase catalog, or account-sync behavior. The profile notes those gaps and the different scope of cumulative store ratings versus recent reviews.

## Prototype loop

Pop Parade presents an 8×8 board of colored blocks and parcel boxes. The player taps orthogonally connected groups, spends one move, watches blocks fall and new blocks appear, and tracks berry, sky, and box goals. Large groups leave a rocket, bomb, or disco special; the player can also spend a tray booster to clear a lane, burst, or color. Completing goals earns stars and local coins; running out of moves uses a local life and offers a retry path. A hint, a one-time team cheer, and a berry-pop mini-challenge demonstrate supporting return and help loops.

The board, counts, rewards, special thresholds, booster effects, and retry economy are original demo rules. The team cheer and daily challenge do not connect to other players or a real calendar service.

## Implementation and limits

The prototype uses original HTML/CSS/JavaScript art and persists its local game state in browser storage. It is designed for a phone-sized browser and needs no network connection. It does not include official characters or assets, the live catalog of levels and episodes, cloud accounts, multiplayer teams, ad delivery, in-app purchases, or server-managed events. The supplied store material cannot establish that this small puzzle reproduces every live Toon Blast system or level.
