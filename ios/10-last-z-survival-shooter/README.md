# Last Z: Survival Shooter prototype

- Platform: iOS
- Snapshot date: 2026-12-17
- Captured rank: 10
- Research key: `ios-6503272652`
- Store: https://apps.apple.com/us/app/last-z-survival-shooter/id6503272652?uo=4

## Reference material

- `references/store-evidence.json` contains the captured App Store listing, screenshots, metadata, and recent U.S. review sample.
- `references/research-profile.json` contains the product analysis, reported review themes, and design hypotheses.
- See [analysis.md](analysis.md) for the evidence mapping and prototype limitations.

## Run locally

From this folder, start a static web server:

~~~sh
python3 -m http.server 8000
~~~

Open `http://127.0.0.1:8000/` in a desktop or mobile browser. The prototype uses local HTML, CSS, canvas, and JavaScript; it needs no build step or external assets.

## Play the prototype

- **Field run:** Deploy into an eight-infected block, move with the on-screen directional pad or WASD / arrow keys, and tap an infected or use FIRE / Space to shoot. Use the ability button or E for the selected survivor's skill. Extract after clearing the wave.
- **Shelter:** Claim a local supply cache, upgrade the field armory and perimeter, and share a meal with the crew.
- **Survivors:** Choose a survivor with a distinct field ability and train that survivor with saved parts.
- **Pact:** Send or request simulated aid and review the local pact progress.

The run, resource costs, upgrades, roster, and pact are local demonstration rules. The prototype does not connect to an App Store account, online server, PvP system, or payment service. It demonstrates a short dodge-and-shoot entry point linked to shelter growth and social progress, while omitting the production game's full strategy, alliance, event, and multiplayer systems.
