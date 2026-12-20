# RAID: Shadow Legends — evidence and prototype notes

## Evidence reviewed

The supplied US Google Play snapshot was collected December 18, 2026. It records RAID: Shadow Legends at captured games grossing rank 19, with 50 million or more installs, a 4.65 average from about 2.28 million ratings, and in-app purchases. The listing says purchases include random items and the captured price range is $0.59–$199.99 per item. Those are dated store fields; they do not reveal revenue, purchase frequency, retention, summon odds, or why the game reached that rank.

The store listing emphasizes collecting Champions from sixteen factions; assembling and training a party; artifact equipment; turn-based battles; dungeon bosses; a story campaign; Arena PvP; Clan challenges; and Bastion management. It also describes a twelve-location campaign and a cast of more than one thousand Champions. The product has online modes and the store description links its long-running updates to those systems.

The supplied reference set contains up to fifty recent English-language US reviews gathered with latest-sort settings. Some sampled players praise the graphics, tactical battles, collecting, and long-term play. Others describe confusing systems, purchase pressure, content fatigue, account problems, or reward and equipment concerns. The sample is self-selected and limited by region, language, and sorting; it cannot establish how common these experiences are or verify the game’s actual summon odds, gear drops, account behavior, or combat balance. Statements in the research profile about causes and success factors are hypotheses, not store facts.

## Prototype loop

Ashen Oath is a local browser RPG exercise. Choose three champions and deploy to one of three encounters: a short campaign fight, a single-boss dungeon, or an offline practice Arena. Units act from fastest to slowest each round. The player can choose a target, use a champion’s basic strike or skill, or guard to gain a temporary shield. Skill cooldowns and boss attacks create simple team decisions. Victory grants silver and champion XP; a dungeon victory also awards a local relic and summoning shard. The Champion Hall lets the player recruit an original champion, spend silver to train a level, and equip a relic. Progress is stored in local browser storage.

## Evidence-to-prototype mapping

| Supplied evidence | Prototype expression | Boundary |
| --- | --- | --- |
| Collect Champions and assemble a raiding party | Six original champions, a small local shard summon, and a three-person squad picker | This is not the live roster, faction set, summon pool, or chance model. |
| Turn-based tactical combat | Speed-ordered rounds, target selection, basic strikes, distinct skills, guard shields, burn, healing, weakening, and a battle chronicle | Skill values, cooldowns, defenses, AI, and battle outcomes are invented local rules. |
| Story campaign across a large world | Ruinwatch Trail is a short three-foe campaign encounter | The original Northern Marches scene is one encounter, not the twelve-location story or live narrative. |
| Dungeon bosses award loot and growth | Ember Vault presents a scaled single boss and a local relic/shard reward | No Magma Dragon, Fire Knight, Ice Golem, real drop table, energy economy, or repeat-farm system is modeled. |
| Arena PvP | Hall of Echoes uses three scripted practice opponents | There are no human opponents, matchmaking, rankings, or server rewards. |
| Train Champions and equip artifacts | Spend silver to raise one level; equip a relic to add local health or attack | Skill upgrades, star ranks, sets, substats, and artifact farming are out of scope. |
| Bastion management | A small resources panel and Champion Hall act as the local preparation hub | Buildings, Shards management, missions, Clan, and live services are not present. |
| Random paid items and purchase concerns in reviews | Shards can recruit a remaining champion; no payment or store interface is included | Summoning has no live rarity tiers, rates, pity rules, monetization, or account inventory. |

## Open questions for a fuller study

The store snapshot does not provide exact Champion abilities, speed and affinity rules, status effect durations, summon odds, duplicate treatment, artifact set bonuses, energy recovery, or boss and Arena matchmaking behavior. It also does not show how players learn the roster and Bastion systems in the live client. A fuller study would verify current client rules and measure whether players can explain turn order, build a role-balanced team, understand a loss, and identify a useful next step. Review comments can suggest questions, but cannot replace those measurements.

## Scope and provenance

Listing details and review themes above are paraphrased from the supplied store evidence; system hypotheses are drawn from the supplied research profile. All characters, names, illustrations, encounters, values, rewards, and local persistence are original prototype content. No official art, network service, or live-game code is used. The available references cannot establish 100% equivalence with the commercial game.
