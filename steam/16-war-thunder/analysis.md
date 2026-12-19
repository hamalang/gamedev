# War Thunder — evidence and prototype notes

## Evidence reviewed

The supplied Steam snapshot describes War Thunder as a free-to-play, cross-platform MMO military game spanning aviation, armoured vehicles, and naval craft, from early twentieth-century equipment through modern combat units. It advertises battles on land, in the air, and at sea, more than 3,000 vehicles, competitive PvP missions, and PvE campaigns and solo missions. The December 18, 2026 snapshot places the product at rank 16 with 43,761 concurrent players and a 97,588 peak in the captured data. Those are point-in-time activity figures, not sales, retention, or quality measures.

The attached review sample contains only two Valve English-language entries. One uses exaggerated language while describing the game as fun and expensive to keep returning to; the other is a very short negative comment with no usable explanation. This sample is self-selected and too small to estimate overall sentiment, fairness, match quality, or retention.

The evidence does not establish the current research tree, vehicle roster, maps, damage model, crew systems, matchmaking rules, economy, control scheme, or the exact boundaries between PvP and PvE modes. Those details are intentionally treated as open questions.

## Prototype loop

Northern Front is a short local battlefield exercise that turns the supplied three-branch theme into a playable loop:

1. Select a ground vehicle, fighter, or patrol craft in the hangar.
2. Deploy onto an original canvas map with three capture sectors and allied and opposing units.
3. Move, aim, fire, reload, spot targets, and use the selected branch ability.
4. Contest sectors to build allied or opposing battle points; disable hostiles for a small score bonus.
5. Finish the exercise when one side reaches 100 points or the timer expires, then add local research points to the selected branch.

The three branches are deliberately expressed through different movement speeds, health, ammo, range, firing cadence, map palette, and ability: ground uses a temporary hull-down brace, aviation has an afterburner and altitude readout, and naval uses an emergency repair crew. Touch buttons mirror the keyboard and pointer actions for a narrow screen.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Land, air, and sea battles | Ground, aviation, and naval branch tabs with distinct units and map treatments | The branch names, vehicle names, handling, and balance are original demo content. |
| Team objectives in major battles | Three capture sectors, allied support units, opposing units, and a shared battle-point score | The local six-enemy roster and scoring are illustrative; they do not represent live matchmaking or team sizes. |
| PvP and PvE variety | A short exercise combines target engagement, allied movement, and objective pressure | There are no human opponents, online sessions, historical campaigns, or solo mission catalog. |
| Large vehicle collection and long-term research | Three fictional vehicles plus a per-branch research meter saved in local storage | The demo does not implement the advertised roster, tech trees, unlock pacing, crew progression, or economy. |
| Cross-platform access | Responsive layout, pointer input, keyboard controls, and touch buttons | This is a browser-only local page and has no cross-device server, account, or network synchronization. |

## Open questions for a fuller product study

The supplied materials cannot answer how quickly new players understand armour, flight, naval positioning, target identification, repair, or research. A fuller study should compare first-session completion and repeat deployment across the three branches, measure whether damage and missed shots are explainable, and examine how research progress affects return intent. It should also segment latency, input device, region, and free versus paid participation before drawing conclusions about fairness or monetization.

## Scope and provenance

All interface art, canvas scenery, vehicle silhouettes, text, rules, numbers, enemy behavior, capture logic, and local persistence were created for this prototype. No official War Thunder assets or services are used. Product claims above are paraphrased from the supplied snapshot files in `references/`; the two review entries are retained only as limited qualitative signals.
