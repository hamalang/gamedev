# Evony · Governor's Ledger prototype

- Platform: Google Play
- Snapshot date: 2026-12-18
- Captured rank: 10
- Research key: `android-com.topgamesinc.evony`
- Store: https://play.google.com/store/apps/details?id=com.topgamesinc.evony&hl=en&gl=us

## Reference material

- `references/store-evidence.json` contains the captured Google Play listing, metadata, screenshots, and recent review sample.
- `references/research-profile.json` contains the product analysis and reported feedback themes.
- [analysis.md](analysis.md) maps those findings to the local prototype and describes the evidence limits.

## Run locally

From this folder, start a local static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a desktop or mobile browser. No build step, external asset, or runtime dependency is required.

## Play the prototype

- **City:** Collect production, improve a building, train frontier guards, and start an eight-second research project. Building and research queues resolve locally; completed upgrades advance the city and its governor's orders.
- **World:** Select a marked map tile to send up to eight guards on an eight-second gathering, exploration, or scout march. Two marches can be active at once. Claim the report to return the guards and local rewards.
- **Generals:** Recruit original generals with gold, then assign a governor and captain. Their combined Might adds a small bonus to march reports.
- **Alliance:** Spend food to add local aid points and supplies, and post short notes to the locally saved council chat.
- **Governor profile:** Open the profile button to see the local-save disclosure. Progress is stored in this browser's local storage.

The research, economy, construction, march, and alliance values are demonstration rules. This prototype does not connect to Evony accounts or servers and does not include PvP, purchases, ads, voice chat, the advertised shooter levels, or puzzle stages. It uses original CSS art and text symbols. See [analysis.md](analysis.md) for the feature mapping and fidelity limits.
