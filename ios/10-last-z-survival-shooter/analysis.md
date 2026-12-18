# Last Z: Survival Shooter — evidence analysis and prototype notes

## Evidence reviewed

The reference snapshot was collected for the U.S. App Store on December 17, 2026. It records Last Z at rank 10 on a U.S. games grossing chart, a free download, a 4.76 rating from about 105,859 ratings, and version 1.250.736. The store description presents a zombie apocalypse through three themes: dodge and shoot through enemy waves, explore abandoned areas and build a doomsday shelter, then grow across economic, technological, and military systems. These are dated store observations; they do not show which features caused the app's ranking, ratings, or retention.

The accompanying profile summarizes up to 50 recent U.S. App Store reviews, mostly dated November 29 through December 15, 2026 and sorted newest-first. Some reviewers praise the action, the number of options, and alliance friendships. Others say promotional images emphasize a shooter while their installed game centers on base building, troops, and alliance PvP; several describe spending pressure or pay-to-win competition, and some report long waits or repetitive later progression. This is a self-selected, small sample, not a representative survey. The reports identify expectations and trust concerns to investigate, not verified rates, causes, or overall player sentiment.

## Product loop interpretation

The store description implies a short action loop: move through an abandoned area, evade infected, shoot, and claim supplies. The longer progression loop brings those rewards back to a shelter, where survivors, buildings, and military systems can grow. A social layer connects individual growth to alliances and competition. The research profile's review themes suggest that players may arrive expecting the shooter preview and then encounter a broader strategy game; the prototype therefore exposes both a playable field run and the shelter, survivor, and pact views in the same local interface.

## Prototype mapping

The page pairs a canvas based infected encounter with three management views. The field view supports deployment, movement, aiming and shooting, a survivor-specific ability, a wave objective, extraction, and a supply reward. The shelter view uses local resources for building upgrades and crew care. The survivor view supports roster selection and training, while the pact view provides simulated aid and shared progress. Browser storage keeps the demo's progress on the current device.

The prototype uses original CSS shapes, canvas drawing, and interface text. It has no Last Z character art, account service, server, purchases, ads, telemetry, live alliance, PvP, or online events. Its field round is deliberately short and connects visibly to local shelter resources so a player can try the advertised action premise and its longer progression context.

## Assumptions and fidelity limits

The references do not specify the live game's encounter layout, enemy behavior, shooting model, ability cooldowns, shelter costs, upgrade prerequisites, survivor rarity, training rules, alliance permissions, event structure, or PvP resolution. The prototype invents those values and simulates alliance participation locally. It does not implement the full strategy map, troop formation, server competition, hero-fragment economy, mature alliance warfare, account recovery, notifications, or monetization. Its survivor abilities are original examples, not claims about the live roster. A 100% equivalence cannot be established from these store materials and review samples.

The capture supports treating free-to-download status and the rating count as snapshot metadata. Reviewers' statements about purchases, refunds, permissions, unfair competition, and preview mismatch remain reports from individual users; they should not be generalized to all players or treated as independently verified. A useful follow-up would compare the actual first-session sequence with the store's shooter framing, then observe whether the action run leads players into shelter upgrades and whether the free resource path remains understandable.
