# Royal Kingdom (iOS): analysis and prototype notes

## Evidence scope

This analysis uses the captured United States App Store evidence and research profile in the references folder. The store snapshot is dated December 18, 2026 and identifies Royal Kingdom (app ID 1606549505) as a free Dream Games puzzle title. The listing describes King Richard, Princess Bella, the Wizard, the Dark King, limited-move match-three puzzles, coins, kingdom construction, districts including Parliament Square, the University and Princess Tower, leaderboards, events, and in-app purchases. The research profile describes daily calendars, collections, a pass, character journeys and friend/team activities as current supporting systems. Store rank, rating and version are point-in-time listing fields; they do not establish active users, retention or why the game is popular.

The review file contains at most 50 recently sorted US App Store reviews. It includes reports of sparse advertised rescue puzzles, hard levels or low rewards, price changes for extra moves, control issues and slow loading, along with positive comments about the art, story and casual challenge. These are individual reports from a time- and language-skewed sample. They do not establish how common a problem is, prove that difficulty is manipulated, or reveal the behavior of other regions and builds.

## Core loop and product interpretation

The documented core loop is a sequence of short match-three levels. Players swap neighboring pieces, make matches against a limited move budget, clear level-specific obstacles and receive coins for victories. Coins and stars then support construction, opening districts and extending the kingdom story. The Dark King conflict and the named royal characters supply a light narrative reason to continue. Lives, boosters and extra moves can shape retries; the store evidence also lists events, collection and social systems that layer additional goals over the puzzle route.

The supplied material does not specify exact board rules, level catalog, score thresholds, obstacle interactions, booster effects, life refill timing, reward balance or progression costs. The sample implements plausible demonstration values for those details and labels them as local prototype choices. Store copy and research support the broad loop, while particular puzzle mechanics in the playable slice are original approximations.

## Prototype behavior

The index.html, style.css and game.js files form a portrait-first, original-art browser prototype. The kingdom map opens a playable 8×8 match-three board. Players tap two adjacent gems or swipe between them. Matches remove garden tiles and crates, drop and refill columns, trigger cascades, and can create rockets, TNT and a color-clearing light gem from larger matches. A Builder’s Hammer, free shuffle and coin-funded five-move refill provide puzzle tools. A win awards stars and coins; stars can build the fountain, garden, clocktower, University and Princess Tower in sequence. A daily calendar grants one local reward per date. Lives refill over time and can be restored with earned coins. Level, best-star, coin, life, hammer, calendar and building progress persist in browser localStorage.

The map’s event, story, collection, team and profile panels give context for systems documented by the listing. They are informational previews rather than connected features. All board goals, move counts, reward values, prices, life timing, level progression, special-gem behavior, landmark art and panel details are demonstration decisions, not claims about the original game’s exact tuning.

## Limits

This is a small playable interpretation of the documented match-three and kingdom-building structure, not a complete reproduction of Royal Kingdom. It uses newly authored CSS shapes and text glyphs rather than Dream Games assets, and has no original level catalog, sound, account sync, server, live event schedule, friend/team play, leaderboard, chat, advertising or purchases. The supplied evidence cannot establish exact game feel or justify a claim of 100% equivalence. The optional purchases and online systems in the commercial game are not implemented here.
