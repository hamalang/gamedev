# Total Battle: Strategy Games · Ironwood Realm prototype

- Platform: Google Play
- Snapshot date: 2026-12-18
- Captured rank: 13 in the U.S. games grossing snapshot
- Research key: `android-com.totalbattle`
- Store: https://play.google.com/store/apps/details?id=com.totalbattle&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured Google Play listing, metadata, screenshots, and recent review sample.
- `references/research-profile.json` contains the dated product analysis, feedback themes, and design hypotheses.
- [analysis.md](analysis.md) maps the evidence to the prototype and documents its assumptions and limits.

## Run locally

From this folder, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open `http://127.0.0.1:8000/` in a desktop or mobile browser. The prototype has no build step or external runtime dependency.

## Play the prototype

- **Castle:** Collect local supplies, improve one of six buildings, research field logistics, train guards, and tend wounded troops.
- **World map:** Select an expedition, choose a captain, optionally call Emberwing, then review the timed march report and its local reward or losses.
- **Captains:** Choose an original leader for the next march and build trust with a small dragon companion.
- **Alliance:** Contribute wood to a shared supply chest, claim a reward when it is ready, and post a short note to the local message board.

The game saves progress in this browser's local storage. All economy values, requirements, timers, battle odds, troop losses, rewards, captain abilities, and alliance activity are invented demo rules. Map combat and alliance messages are local simulations; there is no account, online service, or live multiplayer connection. See [analysis.md](analysis.md) for the evidence mapping and fidelity limits.
