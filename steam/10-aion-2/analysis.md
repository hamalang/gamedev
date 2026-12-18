# AION 2 — product analysis and prototype notes

## Evidence and limits

This analysis uses references/store-evidence.json, collected on 2026-12-18, and references/research-profile.json, researched on 2026-12-17. The two snapshots disagree on activity: the store-evidence file records Steam rank 10, 71,534 concurrent players, and a 95,113 peak; the research profile records rank 13 (raw rank 14), 64,497 concurrent players, and a 101,271 peak. The files do not provide enough information to reconcile those values, so this prototype documentation preserves both records instead of treating them as one observation.

The Steam description presents three-dimensional flight and combat as AION 2's defining feature. Height, timing, position, and chained skills shape encounters. The description covers solo instances alongside five-player and ten-player dungeons, open-world events, seasonal challenges, competitive rankings, and the Abyss faction conflict. It describes the Brawler as a class that builds Rage in battle and spends it on Rampage. The Season 2 short description highlights the Brawler, Expedition and Transcendence dungeons, the Abyss Middle Layer, and housing. Character creation, wings, outfits, mounts, pets, decor, and Shugo Festival mini-games extend play beyond combat.

The evidence establishes these advertised concepts, not their full implementation, live tuning, drop rates, or current availability. Its English review collection contains at most 50 entries selected by Valve's default ordering, collected in the 2026-12-18 snapshot and mostly dated 2026-11-17 through 2026-12-16. The reviews frequently report latency, bots and RMT, progression friction, RNG, energy limits, and dissatisfaction with communication. They also include players who praise flight, combat, world art, and character creation. This non-random and highly negative sample describes those reviewers' experiences; it cannot establish the share of all players affected, overall retention, or the cause of any activity change.

## Product loop

The immediate loop is to reposition in three dimensions, read an opponent's intent, choose a skill chain, and exploit the resulting opening. The Brawler's documented Rage-to-Rampage loop gives that decision a resource payoff: ordinary attacks build toward a larger commitment. At a broader scale, instances give players repeatable combat goals at different group sizes, while character progression, seasonal challenges, faction competition, and cosmetic collection create longer goals.

The strongest differentiator is that flight is described as part of combat and exploration rather than only transportation. That can make vertical movement a tactical decision, but the prototype only approximates that experience in a 2D canvas scene with a height value. It demonstrates changing altitude and a simple height bonus; it is not a 3D world, a complete MMORPG combat model, or a faithful recreation of the original client.

## Local prototype

index.html, style.css, and game.js implement Skyforge Trial, a self-contained browser combat slice. Its canvas uses original shapes and effects. A player can choose Brawler, Gladiator, or Ranger, deploy into a three-wave solo encounter, move horizontally and vertically, change altitude, chain Strike and Skybreaker, spend Rage on Rampage, and evade a telegraphed enemy attack. The interface tracks health, Rage, enemy health, altitude, wave progress, XP, successful runs, and Aether. The profile is saved to browser local storage when available.

The prototype reuses documented themes—flight, aerial combat, class choice, skill chains, a Brawler Rage loop, solo instances, and seasonal progression—but its encounter and tuning are demonstration assumptions. The three enemy names and waves, skill names and effects beyond the documented Brawler loop, enemy attacks, damage, cooldowns, height bonus, class balance, inter-wave healing, XP, reward amounts, level values, and all interface language about a Season 2 setting were invented for this local slice. Gladiator and Ranger behaviors are illustrative class presets, not evidence-backed descriptions of their live abilities. The page does not connect to Steam or an AION 2 service, and it has no account, multiplayer, party matching, 3D renderer, actual character creator, housing, Abyss, market, purchases, leaderboard, server persistence, or live-game assets.

## Run and controls

From this directory, run python3 -m http.server 8000 and open http://127.0.0.1:8000/. Choose a class and deploy. Use W, A, S, and D (or the arrow keys) to move, Q and E to lower or raise altitude, 1 for Strike, 2 for Skybreaker, 3 for Rampage when Rage is full, and Space to evade. The on-screen skill buttons work with a mouse or touch; clicking or tapping the arena performs Strike. Press Enter to deploy or restart, and Escape to close an information panel.

No external files or services are required. The numbers, short cooldowns, and three-wave duration are set to make the prototype easy to try; they do not claim to match AION 2's balance, progression, or expected session length.

## Design questions to test

1. Does making altitude change damage in a visible way teach players to include vertical movement in a skill chain, or does it distract from reading the enemy's warning?
2. Does the Rampage meter make ordinary attacks feel purposeful, and can players tell why changing skill order improves a chain?
3. Do warning rings and the evade window make incoming attacks readable on desktop and touch screens?
4. Do the solo encounter and visible reward progress provide a useful first step toward the source game's broader instance formats without implying that a browser slice replaces its group and social systems?

The source files for factual product claims are listed in references/store-evidence.json and references/research-profile.json; proposed experiments and prototype mechanics above are design hypotheses or local demo assumptions.
