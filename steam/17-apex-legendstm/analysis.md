# Apex Legends — evidence and prototype notes

## Evidence reviewed

The supplied December 18, 2026 Steam snapshot describes Apex Legends as a free-to-play hero shooter. Its short description highlights an expanding roster of characters with distinct abilities, squad strategy, and a Battle Royale experience. The full listing also discloses optional virtual currency and random virtual items, says unused Apex Coins expire 180 days after acquisition, and notes that Apex Packs cannot be purchased in Belgium. The captured concurrent-player sample is a single point in time and should not be read as sales, retention, or the success of any one feature.

The attached review sample contains one English-language review dated November 18, 2026. That player reports that missing or late audio cues made enemy movement and ability use difficult to anticipate. It is one person’s report from a non-random sample, so it cannot establish how often this occurs or describe the present version’s general audio quality.

The supplied snapshot does not establish the current roster, match population, map rotation, detailed encounter tuning, zone timing, matchmaking, bot behavior, or full match rules. These details remain open questions. The attached research profile discusses a prior activity snapshot with a different rank and population, so this folder uses the store-evidence JSON for the December 18 rank and does not combine those captures into one current claim.

## Prototype loop

Frontier Drop is a short local match exercise:

1. Choose one of three fictional Legend roles and a landing site.
2. Drop onto a hand-drawn top-down map with two local squadmates and six simulated opponents split into three rival squads.
3. Move, aim, fire, reload, collect nearby health, shield, or ammunition supplies, and use a role-specific tactical.
4. Stay inside the shrinking safe zone while squadmates and rivals reposition and trade fire.
5. Finish by eliminating the rival squads, surviving the local match timer, or being eliminated; the result records knockdowns and survival time locally.

Phase can make a short protected dash, Medic heals nearby squad members, and Scout briefly reveals rival positions. These abilities express broad skirmisher, support, and recon roles. They are not copies of specific official Legend kits. The game is deliberately keyboard-and-mouse first, with a small touch movement pad and action buttons for narrow screens.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Characters have different abilities | Three selectable fictional roles with different tactical effects | Names, effects, cooldowns, and balance are invented; this is not the current Legend roster. |
| Deep-tactical squad play | A three-person local squad, follow behavior, and ally fire support | The two squadmates are simple offline companions with no voice, ping, matchmaking, or human teammates. |
| Battle Royale positioning | A short ring timer, safe-zone boundary, and three competing local squads | The six simulated opponents, ring schedule, squads, and win conditions are local assumptions; the snapshot does not document exact match rules. |
| Hero-shooter positioning and combat | One demo automatic weapon plus pickups for ammunition, health, and shield | Weapon naming and tuning, item behavior, loot distribution, and inventory rules are simplified local choices that are not established by the snapshot. |
| Optional virtual currency and random items in the listing | No purchase flow is included | The local prototype does not reproduce currencies, packs, storefronts, prices, or expiry rules. |
| A captured audio-clarity complaint | Visible labels, health indicators, hit flashes, and a combat feed | The demo has no sound. These visuals are a prototype response to a single report, not proof of a widespread live-game issue. |

## Open questions for a fuller product study

The supplied snapshot cannot establish how players learn the current Legend roster, interpret audio cues, coordinate with strangers, choose a landing site, or understand why they lost a fight. A fuller study should examine first-session comprehension, visual and audio threat recognition, squad survival by role mix, weapon readability, accessibility across input devices, and the clarity of currency expiry and random-item disclosures. The one-review sample is too small for population-level conclusions.

## Scope and provenance

The interface, terrain illustration, role names, character silhouettes, fictional squads, map, controls, combat rules, enemy behavior, scoring, and local record were created for this prototype. Product descriptions above are paraphrased from the supplied reference JSON. No official Apex Legends art, sounds, models, services, or game code are included.
