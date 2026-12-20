# Overwatch — evidence and prototype notes

## Evidence reviewed

The supplied Steam snapshot, collected December 18, 2026, describes Overwatch as an always-on and evolving free-to-play team action game in an optimistic future. It explicitly names 5v5 and 6v6 battlefield brawls. The captured activity fields report 40,576 concurrent players and a peak of 50,341; these are point-in-time platform figures and do not establish sales, retention, or feature impact. The snapshot includes six English-language reviews.

Those reviews mention account-linking and SMS friction, a disconnect suspension rule, hitbox consistency and perceived balance, the emotions of competitive play, and long-term social connection. The comments are a small, self-selected sample. They cannot establish the frequency of account problems, disconnects, balance complaints, or positive social outcomes in the wider player base.

The accompanying research profile synthesizes the store evidence and review sample into product hypotheses. The store evidence still does not specify the current hero roster or abilities, game modes, map layouts, weapon behavior, objective rules, team composition, matchmaking, penalties, progression, or round duration. I treat those as unknown rather than filling them in as facts.

## Prototype loop

Beaconfall Drill is a compact local control match: choose one of three original heroes and a 5v5 or 6v6 size; move toward a central Beacon; fight simulated opponents and support bots; capture and hold the point to earn team score; and finish when a team reaches 100 or time runs out. The player can move, aim, fire, reload, use one hero ability, and respawn after a short delay.

Warden gains a temporary personal shield, Medic restores nearby allies, and Ranger dashes toward the aim point with a short damage-protection window. The role names, kits, figures, opponents, allies, map, timing, scoring, and bot behavior are all original demo rules.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Free-to-play team-based action | Offline match UI with allied bots and opposing bots | There is no network play, matchmaking, accounts, or commercial store. |
| 5v5 or 6v6 battlefield brawls | Choose a local team size; the demo spawns the selected number of units per team | Team count is represented with simple bots, not the live roster, pace, or player skill distribution. |
| Optimistic future setting | A bright, fictional Meridian outpost with a central beacon | The map, text, palette, and visual details are original and are not a live Overwatch map. |
| Player comments on account linking and SMS | README and interface state that this is a local offline drill | No account or phone flow exists here; the small review sample cannot measure how common account friction is. |
| Player comments on disconnect penalties, hitboxes, and balance | The prototype records a self-contained round and uses readable hit flashes and objective feedback | It does not model suspensions, networking, authoritative hit registration, or hero balance. |
| Long-running social play noted by a reviewer | Squad panel and simple companion behavior make team roles visible | Local bots cannot reproduce friendships, voice chat, human cooperation, or long-term play. |

## Questions for a fuller study

The supplied files do not answer how the current game teaches role selection, how objective modes differ, what players expect from 5v5 versus 6v6, how disconnect suspensions are applied, or how frequently hit registration and balance issues occur. A fuller study would inspect the live client and official current documentation, then compare comprehension, objective participation, and team coordination across modes and experience levels. Account setup and reconnection should be studied separately from combat quality.

## Scope and provenance

The snapshot facts above come from `references/store-evidence.json`. Review text is treated as individual feedback, not a representative survey. All code, map art, characters, interface labels, combat behavior, local match rules, and persistence are original prototype work. No official Overwatch assets or services are used. The available evidence cannot establish 100% equivalence with the live game.
