# Gardenscapes — analysis and implementation notes

## Evidence reviewed

The supplied Apple App Store snapshot identifies Gardenscapes (app ID 1105855019) as a free Playrix puzzle/casual game with in-app purchases. The captured US listing describes match-3 levels, garden restoration and exploration, a continuing story with Austin, more than 16,000 levels, boosters, expeditions and competitions, pets, and social play. It says an internet connection is not required for the core game, while competitions and additional features need one. The snapshot was collected on December 18, 2026; its metadata records version 10.1.5, a 4.69 rating, and about 1.7 million ratings. The research profile has an older version value, so the store snapshot is used for the captured metadata here.

The supplied research profile describes the main loop as solving match-3 boards to earn resources, spending stars on garden tasks, and using completed tasks to reveal places and story. The listing supports that broad loop but does not specify exact move counts, obstacle durability, rewards, level generation, or economy values. The prototype therefore treats every numeric rule as an implementation choice rather than an official Gardenscapes value.

The evidence also includes up to 50 recent US App Store reviews. Some describe enjoying the puzzle challenge, garden scenery, and mini-games; others criticize difficult levels, perceived purchase pressure, crowded obstacles, or advertisements that differ from the core match-3 loop. These comments are a small, self-selected sample. They are useful signals for risks to consider, but cannot establish how common an experience is or prove how a game system caused it.

Evidence files: `references/store-evidence.json` and `references/research-profile.json`. The supplied sources list Apple’s US App Store listing and lookup, the US games top-grossing feed, and the recent-review feed.

## Implemented loop

The player starts in the original Greenbriar Estate with 250 local coins, five lives, and three one-star restoration jobs. A 7×7 match-3 board asks the player to gather 18 blossoms and clear six crates in 18 moves. Neighboring flowers can be swapped by selecting two tiles or dragging across them. Four-flower matches leave a row or column special; matches of five or more leave a color-clearing bloom. A free trowel can remove one flower or crate once per level. The optional extra-move button adds five turns for 60 local coins.

A win awards one star and 80 coins, advances the level, and adds blossom clears to the daily trail. Spending a star clears one garden task and reveals a corresponding visual change and storybook memory. The trail offers 35 local coins after 12 blossoms. Failed levels consume one life; the player can retry with remaining lives or exchange local coins for another attempt. Coins and stars are local demo resources, not connected to payment.

The garden, puzzle, and storybook views are laid out for desktop and narrow mobile screens. The estate scene and story-card illustrations are composed with CSS; flowers, crates, and decorative details use Unicode symbols. Arden is an original caretaker character. Game and story progress are stored in browser local storage.

## Assumptions and fidelity limits

The 7×7 board, fixed crate placements, 18-move limit, 18-blossom and six-crate goals, one-hit crates, special-flower effects, starting wallet, five lives, one free trowel per level, extra-move price, win rewards, daily trail threshold and reward, one-star job costs, and 80-coin life refill are invented for this playable sample. The source evidence does not provide those values or the detailed behavior of a specific Gardenscapes level. The daily trail uses the device’s local calendar date; it is not a server-backed event.

This is not a replica of the production client. It uses original characters, garden art, and writing, and omits the official visual/audio assets, account sync, live level catalog, official events, social/community features, pets, remote economy, analytics, and production monetization. The prototype reflects the documented match-3-to-garden-to-story structure, but does not claim visual or mechanical equivalence.

## Checks

The authoring pass checks JavaScript syntax and runs a browser smoke for garden/puzzle/story navigation, board interaction and progression, local save behavior, and horizontal overflow at phone widths around 390px and 320px. These checks validate this prototype’s local behavior only; they are not comparisons against the live game.
