# Genshin Impact — evidence and prototype notes

## Evidence reviewed

The supplied US App Store snapshot, captured December 18, 2026, describes a free role-playing and adventure game set in Teyvat. Its listing emphasizes open-world movement, exploration, puzzles, a broad character cast, and a seven-element combat system in which Anemo, Electro, Hydro, Pyro, Cryo, Dendro, and Geo can react. It also describes a continuing story, character growth, and cooperative domains and boss fights. The task list records captured rank 18; the rank is a dated chart position, not a revenue amount or proof of a particular feature’s effect.

The same listing sets an iOS 15 minimum and recommends at least 40 GB of available storage (60 GB recommended). The accompanying recent-review sample contains both praise for scenery, music, story, combat, and long-term memories, and complaints about storage pressure, limited wish resources, missed event stories, and narrative pacing. It is a self-selected sample of at most fifty recent US App Store reviews and cannot establish the prevalence or cause of those experiences.

The supplied material does not document exact current movement physics, elemental gauge values, skill cooldowns, enemy behavior, quest scripting, drop rates, or the rules and creator tools in Miliastra Wonderland. Those details remain unknown rather than being inferred from the listing.

## Prototype loop

Whispers in the Glen is a short local action-adventure exercise:

1. Start in a fictional meadow with a four-member party.
2. Move through the landscape and clear three mist sprites.
3. Switch between four original companions and apply their elements with normal attacks and skills.
4. Combine those applications with a sprite’s lingering aura to trigger simple Swirl, Vaporize, Electro-Charged, or Overloaded effects.
5. Open a nearby cache, then restore the wind seal to complete the expedition.

The player can move with keyboard controls or an on-screen direction pad. Combat actions and party switching are exposed as buttons for touch play. The prototype keeps a compact objective log, enemy status, health, burst energy, and reward summary visible throughout the run.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Explore a large fantasy world | A hand-drawn valley with paths, water, clearings, landmarks, and a visible objective | The map is a small original Canvas scene, not a Teyvat region or a claim about its scale. |
| Seven elements can interact | Four selectable local companions use Anemo, Pyro, Hydro, and Electro; a few readable reactions are playable | Four original kits and simplified reactions do not model the full seven-element system, gauges, or live balance. |
| Build a team from characters with different abilities | Four original party members, quick switching, distinct health and skill cooldowns | Names, designs, stats, attacks, and cooldowns are invented. |
| Discover chests and strange mechanisms | A cache and a wind seal form optional and final exploration interactions | These are original quest objects with local rewards. |
| Co-op domains and boss fights | Enemy encounters use a local solo loop | No other players, network, matchmaking, co-op, or boss system is included. |
| Continuing progression and rewards | A short objective chain yields local Prism and a field emblem | These are demo rewards; there is no wish system, resin, account inventory, or server progression. |

## Open questions for a fuller study

The snapshot cannot show how players learn elemental reactions, how much combat feedback comes from animation and sound, or how much exploration is guided by map markers versus visual landmarks. It also cannot determine how storage and optional downloads affect iOS installation or return behavior. A fuller study would observe first-session navigation, reaction recognition, touch combat comfort, and quest completion, while separating isolated review reports from population-level behavior.

## Scope and provenance

All scenery, characters, UI, story, combat rules, enemy behavior, rewards, and local persistence are original prototype content. Product facts and review themes above are paraphrased from the supplied reference files. No official game assets, music, code, or service calls are used. The available evidence cannot establish 100% equivalence to the commercial game.
