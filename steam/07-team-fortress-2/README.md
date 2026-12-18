# Team Fortress 2

- Platform: Steam
- Snapshot date: 2026-12-18
- Captured rank: 7
- Research key: steam-440
- Store page: https://store.steampowered.com/app/440/

## Reference material

- references/store-evidence.json contains the captured store description, metadata, images, concurrent-player snapshot, and public review sample.
- references/research-profile.json contains the accompanying product analysis and evidence notes.
- analysis.md explains which mechanics are documented and which rules in this prototype are assumptions.

## Local prototype

Serve this folder with Python 3:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a browser. The page has no build step or external asset dependency.

Choose one of the nine classes, select Control Point, Payload, or Capture the Flag, and deploy into a local bot drill. Move with **WASD** or the arrow keys, aim with the mouse, click to fire, and press **Q** for the selected class's demo ability. The class, selected mode, and career wins are saved in this browser when local storage is available.

The arena, characters, interface, bot logic, combat tuning, abilities, and scoring are original simplified demo content. This is an offline practice prototype; it does not connect to Team Fortress 2, Steam, other players, or a server and does not implement the game's full mode list, weapons, maps, item economy, or progression.
