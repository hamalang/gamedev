# Candy Crush Saga (iOS): product analysis and prototype notes

## Evidence scope

This analysis uses references/store-evidence.json and references/research-profile.json. They capture the United States App Store listing for Candy Crush Saga (app ID 553834731), collected December 18, 2026. The snapshot lists the game at rank 5 in the captured US grossing chart, free to download, rated 4.70/5 across about 4.07 million ratings, and at version 1.342.2.4. These are point-in-time listing values, not live or daily-active-player measures.

The store description presents thousands of match-three levels, jelly, toffee and jam obstacles, special candies, boosters, daily rewards, time-limited events, tournaments, friend score comparison and shared lives. It describes offline single-player play, progress sync when connected, and optional in-app purchases. The listing says the game is ad-free, while some recent reviews mention advertisements. The captured evidence does not establish whether those reports concern rewarded ads, ads for the game elsewhere, different builds, or a mismatch with the store copy.

The review evidence is a sample of up to 50 recently sorted United States reviews, mostly in English, collected around December 8–16, 2026. Some players describe the game as relaxing and easy to pick up; others report difficult levels, intrusive prompts, lost progress, or ad-related problems. These individual reports are useful research signals, but they do not measure how common an experience is or prove claims about level fairness.

## Core loop and product interpretation

The moment-to-moment loop is to inspect a compact candy board, swap neighboring pieces, make a line of three or more, and use the resulting clears and cascades to satisfy a level goal. Jelly, toffee and jam change which parts of the board deserve attention. Four- and five-candy matches create stronger pieces, while boosters such as the lollipop hammer and jelly fish can help with a difficult layout. A move limit gives each exchange a small planning tradeoff.

Levels connect into a visible long-term route. Daily rewards and rotating events add short return goals, while friend scores and shared lives add social reasons to come back. Offline play lowers the cost of starting a quick puzzle; account sync and social features extend progress across connected sessions. The listing does not describe its complete life rules, level layouts, scoring thresholds, obstacle behavior, event economy, or how offline progress merges with online state.

The main design tension is between a low-friction, relaxing puzzle and the pressure introduced by limited moves, lives, extra-move offers, and paid boosters. Recent reviews mention both satisfaction with casual play and frustration with difficulty or popups. Those comments suggest testing whether players understand the goal and see a free path through a level, and whether optional prompts delay the first move. Progress recovery is also important for players who have invested in many levels; several sampled reviews mention lost progress, but the sample cannot establish the failure rate.

## Prototype behavior

index.html, style.css, and game.js create an original-art, portrait-first browser slice. A small route map opens a named demonstration level. Its 8×8 board supports taps or swipes to swap adjacent candies, jelly and layered toffee, blue-candy and jelly goals, a move counter, score, cascades, four-match striped candies, five-match color bombs, a lollipop hammer, jelly-fish clears, a free shuffle, local lives and gold bars, a daily reward, a win/loss result, and next-level progression. The current board and player counters are stored in browser localStorage.

The board size, level name and number, 24-move budget, goal counts, obstacle placement, star thresholds, reward values, and life-refill price are demonstration choices; the store snapshot does not specify them. Gold bars are local demo currency and cannot trigger a purchase. The map's event, friends and shop cards explain that their online services are previews only.

## Limits

The prototype reproduces the documented match-three structure and selected supporting systems, not the full commercial game. It uses no official artwork, sound, level data, service backend, account sync, advertisements, payments, friends, live events, or original randomization and balancing. The evidence is not enough to verify that its presentation, economy, level behavior, or feel is 100% equivalent to the original game.
