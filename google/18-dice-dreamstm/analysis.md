# Dice Dreams — evidence and prototype notes

## Evidence reviewed

The supplied US Google Play snapshot was collected on December 18, 2026. It records a free listing at captured games grossing rank 18, 50 million or more installs, a 4.69 average from about 1.97 million ratings, in-app purchases, and ads. The listed in-app item range is $0.49–$349.99. These are dated store fields; they do not show revenue, purchase frequency, retention, or why the game reached that rank.

The store description presents a lightweight loop of rolling dice, collecting coins, building a kingdom board, attacking rivals with a slingshot, raiding coins, and seeking revenge. It also promotes Facebook friends, gifts, tournaments, stickers and albums, pet feeding, daily events, and free rolls. The listing says an internet connection is required.

The evidence file includes up to fifty recent English-language US reviews, collected with the store request’s latest-sort settings. Some sampled comments call the game fun, cute, or easy to play. Others mention repetitive animations, purchase offers, limited rolls, progression costs, connection failures, or crashes. This is a small, self-selected sample shaped by region, language, and sorting; it cannot establish how often any experience occurs or verify the game’s actual probabilities, economy, network rules, or offer schedule. The research profile’s interpretations and experiment ideas are hypotheses, not store facts.

## Prototype loop

Cloudkeep Isles is a local browser exercise. The player chooses to spend one, two, or five dice, rolls two dice, and moves a marker around a sixteen-space path. A landing space awards coins, craft stars, shields, bonus dice, a sticker, or a local rival action. Craft stars and coins buy landmark stages; completing three landmarks advances the island. Stickers fill a six-piece album, Mochi grows through cookies, and a daily gift and local Cloud Fair provide additional goals. State persists in browser local storage.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Dice rolls award coins and progress | Two dice move the player around a sixteen-space loop with visible landing rewards | Roll outcomes, reward values, multipliers, and board spaces are invented. |
| Build a kingdom board with coins | Three named landmarks have three local build stages each; completion advances to a new island | The island art, structures, costs, and stage progression are original. |
| Slingshot attacks, raids, and revenge | An Action space opens a choice to attack or raid one of three practice rivals | Rivals are fictional and local; no other player loses resources and there is no revenge or shield-defense system. |
| Collect stickers and finish albums | Six original sticker tiles can be collected; a completed set grants demo resources | Collection probabilities and duplicate behavior do not reproduce the live album economy. |
| Feed a pet for growth and bonuses | Mochi gains bond from cookies and grants a small local milestone reward | The pet, bond scale, and reward cadence are original. |
| Daily rewards and events | A once-per-local-day gift and a repeatable Cloud Fair milestone | There is no live clocked event, tournament, ranking, or server reward. |
| Friends, gifts, Facebook, and online play | Nearby kingdoms are presented as offline practice rivals | Social accounts, gifting, trading, and multiplayer are not implemented. |
| In-app purchases and ads appear in the listing | The prototype exposes no purchase, ad, cash, or payment flow | It cannot test monetization, offer frequency, or player response to spending prompts. |

## Open questions for a fuller study

The captured sources do not give the live dice probabilities, how often free rolls return, how attacks select or protect targets, what a completed sticker set grants at each stage, or how pet and event rewards change over time. They also do not show the true frequency and timing of offers or technical failures. A fuller study would inspect current client behavior and official rules, then measure roll comprehension, build completion, attack recovery, offer interruption time, and play after dice are exhausted. Review comments should be treated as leads for those measurements, not population estimates.

## Scope and provenance

Facts about the listing and sampled reviews above are paraphrased from `references/store-evidence.json`; product-system hypotheses are drawn from `references/research-profile.json`. The interface, island, characters, rewards, rules, and persistence code are original. No official assets or network services are used. The available references cannot establish 100% equivalence with the live game.
