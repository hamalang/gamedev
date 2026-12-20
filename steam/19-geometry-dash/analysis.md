# Geometry Dash — evidence and prototype notes

## Evidence reviewed

The supplied Steam snapshot was collected on December 18, 2026. It identifies Geometry Dash by RobTop Games as a paid Action/Indie game at captured concurrent-player rank 19. At capture, 39,102 players were online and the reported peak was 49,767. The review summary recorded 315,301 total reviews, a “Very Positive” score, and 50 returned English reviews. These are dated Steam fields; concurrent players, review sentiment, and chart rank do not establish sales, retention, or why people play.

The store description calls the game a rhythm-based action platformer. It names jumping, flying, flipping gravity, dangerous passages, levels with unique soundtracks, a level editor and shared user-generated levels, icon/color customization, practice mode, achievements, and a near-impossible challenge. Sampled reviews often describe the frustration and reward of completing levels, precision, variety, and long play. The review fetch uses Valve’s English default ordering, capped at fifty, so it is not a random or representative sample.

The snapshot does not document exact level geometry, input windows, speed, physics, trigger behavior, checkpoint rules, song timing, editor tools, achievement conditions, or current progression. Those details remain unknown rather than being inferred from store copy or anecdotes.

## Prototype loop

Pulse Circuit is a compact, offline Canvas course called Neon Overpass. The runner moves forward automatically. The player times jumps to avoid spikes and blocks, taps a gold orb for extra height, then holds input to control a ship through a short gate passage. A later portal flips gravity before returning the runner to cube mode. A finish marker completes the run. A failed normal attempt records progress and can be retried immediately; Practice Mode saves checkpoints and respawns at them. The menu lets players choose an original color and shape, and a generated beat is optional and muted by default.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Rhythm-based action platforming | Automatic forward motion, a regular visual beat lane, timed jump hazards, and optional generated tones | The beat, course timing, and jump windows are original and are not synced to a licensed soundtrack. |
| Jump, fly, and flip gravity | Cube jump sections, a hold-controlled ship passage, and an inverted-gravity section | These are simplified original forms and do not reproduce the live game’s physics or portal/object rules. |
| Dangerous passages and high challenge | Spikes, blocks, and a ship corridor with narrow gaps | The short course is tuned for this prototype and is not a production level or difficulty rating. |
| Practice mode | Checkpoint markers and local respawn after a collision | Checkpoint locations and behavior are demo rules. Normal mode begins a new attempt after a collision. |
| Icon and color customization | Local color swatches and cube, diamond, and ring appearance | Choices are original cosmetics with no official icons or unlock economy. |
| Many levels and soundtracks | One authored demo level with an optional synthesized pulse | There is no level browser, licensed music, editor, or shared course service. |
| Achievements and rewards | Attempt, best-progress, and clear records persist locally | There are no achievement conditions, unlock rewards, Steam sync, or account progression. |
| Large player-created level catalog | Not represented beyond the single authored course | User accounts, publishing, moderation, browsing, and sharing need live-service evidence and are outside this offline prototype. |

## Open questions for a fuller study

The store evidence does not explain how music and obstacle timing align, which course objects alter movement, what assist options exist, how practice checkpoints are set, or how user-made levels are surfaced and rated. It also cannot show the distribution of level completion times, retries, or difficulty labels. A fuller study would inspect a current client and official documentation, then test input latency, obstacle readability, practice-to-normal transfer, and how players find and assess shared levels. Review comments should guide questions rather than serve as population estimates.

## Scope and provenance

Listing facts and review themes above are paraphrased from references/store-evidence.json. The course, art, timing, movement, controls, sound synthesis, and local save format are original prototype work. No official assets or network services are used. Available evidence cannot establish 100% equivalence with the live game.
