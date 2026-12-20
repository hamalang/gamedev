# RAID: Shadow Legends · Ashen Oath

- Platform: Google Play
- Evidence snapshot: December 18, 2026
- Captured US Google Play games grossing rank: 19
- Research key: `android-com.plarium.raidlegends`
- Store listing: https://play.google.com/store/apps/details?id=com.plarium.raidlegends&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured listing, metadata, screenshots, and up to fifty recent English-language US reviews.
- `references/research-profile.json` contains the product analysis, hypotheses, review themes, and evidence limits.
- [analysis.md](analysis.md) maps the supplied evidence to this prototype.

## Run locally

From this directory, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. This prototype uses local HTML, CSS, and JavaScript with no build step, remote assets, account, or network service.

## Play

Choose a three-champion squad and a deployment. Ruinwatch Trail is a short campaign fight, Ember Vault is a single-boss dungeon, and Hall of Echoes is a local practice Arena. In the battle view, select an enemy and use the active champion’s basic strike, skill, or guard. Champion speed determines the turn order. Skills recover over several rounds.

Victory grants local silver and champion experience. Ember Vault also awards a made-up relic and a summoning shard. Open the Champion Hall to call one of the remaining original champions, train a level with silver, or equip a dungeon relic.

To reset the demo, clear the site’s local storage or run `localStorage.removeItem('ashen-oath-local-rpg-v1')` in the browser console, then reload.

## Scope

Ashen Oath is a small offline browser prototype expressing the store listing’s broad champion collection, team selection, speed-based turn battles, campaign, boss dungeon, Arena, training, and artifact themes. All names, art, skills, combat values, drops, progression, and local opponents are original demo content. There is no live roster, faction system, online Arena, Clan, full Bastion, story campaign, server progression, account, purchase, or summoning probability model. The supplied snapshot cannot establish production balance or exact loot and summon rules, so this prototype does not claim parity with the commercial game.
