# Last War:Survival Game — Shelter Command

- Platform: Google Play / Android
- Evidence snapshot: 2026-12-18
- Task: 16 · com.fun.lastwar.gp
- Reference files: references/store-evidence.json and references/research-profile.json

Serve this directory with `python3 -m http.server 8000` and open `http://127.0.0.1:8000/`, or open index.html in a modern browser.

The original local prototype connects a shelter hub, building upgrades, a survivor roster, a simulated alliance relay, and a playable three-lane zombie patrol. Use the arrow keys or A/D to change lanes and hold Space or the fire control to shoot. Controls also work by touch or mouse. Progress is stored in this browser.

## Demo rules

The patrol lasts 30 seconds. Use the left/right buttons, arrow keys, or A/D to move; tapping a lane in the road selects it. Hold Space or the fire control to shoot. A zombie has 2 HP, deals 20 squad HP if it reaches your lane, and takes fire only while in that lane. A striped barricade deals 24 HP. Other-lane hazards pass safely. Gold boxes add one supply crate; larger marked crates add two. A patrol begins with 100 HP, plus 20 from Mara, 8 per Command Post level above one, and any relay bonus. Reaching 30 seconds completes it; running out of HP evacuates the squad. Recall ends the patrol early; recalling in its first second gives no payout.

On a full completion, the local payout is 25 rations + 3 per infected defeated + 8 per crate, 12 alloy + 1 per infected + 3 per crate, 4 fuel + 2 per Generator level, and 3 intel. Sol adds 12 rations, plus 4 per training level above one. Defeat returns half of the food, alloy and fuel payout and 1 intel. Recall returns a portion of those resources based on elapsed time and no intel. A patrol that lasts at least one second advances the local day and refreshes the daily crate. The crate gives 20 + 10 per Ration Garden level in rations, 8 + 4 per Generator level in fuel, and 12 alloy.

Each building level costs its listed base amount multiplied by its current level. Command Post upgrades add 8 starting HP, the Ration Garden adds 10 daily rations per level, the Generator adds 4 daily crate fuel and 2 patrol fuel per level, and the Training Yard adds 0.25 damage per shot per level. Each hero trains to level five; training costs 18 alloy and 12 rations multiplied by its current level. Ivan costs 5 intel to recruit and shortens the shot interval by 0.04 seconds per level. Sol costs 8 intel and improves the full-patrol ration reward. Mara is the default lead and adds squad HP.

The local Dawn Watch relay starts at 4,200/6,000 staged defense stores. Joining allows one simulated daily support claim (20 rations and 10 fuel). Each 10-alloy contribution adds 600 defense stores; filling the meter grants +15 HP on the next patrol, then consumes that bonus and resets the meter. Completing one patrol and upgrading a building fulfills both starter orders and grants 2 intel and 12 alloy.

The supplied store evidence describes lane obstacles and zombie combat, shelter building, heroes across three military branches, and alliances. Exact lane rules, durations, economy, branch names, and progression parameters are not disclosed. This implementation uses demo choices and original CSS/canvas art. It has no real purchases, accounts, PvP, chat, or live alliance service. It does not claim 100% parity with the online game. See analysis.md for the evidence boundary.
