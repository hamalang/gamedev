# Dice Dreams™️

- Platform: Google Play
- Evidence snapshot: December 18, 2026
- Captured US Google Play games grossing rank: 18
- Research key: `android-com.superplaystudios.dicedreams`
- Store listing: https://play.google.com/store/apps/details?id=com.superplaystudios.dicedreams&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured listing, metadata, four screenshots, and up to fifty recent English-language US reviews.
- `references/research-profile.json` contains the product analysis, hypotheses, review themes, and evidence limits.
- [analysis.md](analysis.md) maps the supplied evidence to this prototype.

## Run locally

From this directory, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. The prototype uses plain HTML, CSS, and JavaScript. It has no build step, external asset request, account, or service dependency.

## Play

Choose a roll multiplier and spend dice to move two dice around the cloud path. Landing spaces can grant coins, craft stars, shields, bonus dice, stickers, or a choice to slingshot a practice rival or raid their coin pouch. Spend craft stars and coins to finish three landmarks and sail to the next island. Feed Mochi, collect a daily gift, complete sticker albums, and earn local Cloud Fair milestones. Progress is saved in this browser.

Use the board controls with a mouse, touch, or keyboard focus. Tab to a button and press Enter or Space to activate it. Choose **Skip this action** to close a rival choice without attacking or raiding.

To reset the demo, clear the site’s local storage in browser settings or run `localStorage.removeItem('cloudkeep-isles-dice-demo-v1')` in the browser console, then reload.

## Scope

The prototype uses an original cloud kingdom and fictional local rivals to express the store listing’s broad roll, coin, build, attack, raid, sticker, pet, and daily-reward themes. Dice outcomes, costs, rewards, progression, and the Cloud Fair are invented demo rules. It has no real players, Facebook connection, gifts between players, live tournament, server state, ads, purchases, or cash rewards. The evidence snapshot does not establish the live game’s exact probabilities, economy, event schedule, or social rules, so this project does not claim production parity.

Implementation and analysis files for this task belong in this directory.
