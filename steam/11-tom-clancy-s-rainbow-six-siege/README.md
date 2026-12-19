# Tom Clancy's Rainbow Six Siege — Site Zero

- Platform: Steam
- Store snapshot: December 18, 2026; captured Steam rank 11
- Research key: steam-359550
- Store: https://store.steampowered.com/app/359550/

## Evidence

- references/store-evidence.json contains the dated listing, screenshots, player sample, and 50 English-language review excerpts.
- references/research-profile.json contains the December 18 research profile and its analysis of the review sample.
- analysis.md connects the evidence to the local prototype and records fidelity limits.

## Run locally

Start a static server in this folder:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a desktop or mobile browser. The game uses original CSS visuals and has no build step or runtime dependency.

## Play Site Zero

Site Zero is a short, turn-based tactical breach drill inspired by the listing's attack-versus-defense structure:

- Play three alternating attack and defense rounds. The first team to two wins takes the match.
- During prep, attackers can sweep the site with a drone and breach a soft wall. Defenders can reinforce a soft wall and place an entry trap.
- Select an operator, choose Move, Fire, Gadget, or Objective, then select a tile on the map. Each active operator gets one action per cycle.
- Attackers can plant and protect the device. Defenders can contest the site and complete a two-action defuse.
- Start a new match at any time. Scores and round state are saved in this browser.
- Keys 1–4 select Move, Fire, Gadget, and Objective during a live round.

Operator names, gadgets, map geometry, health, damage, action timing, and round outcomes are local demonstration choices. This independent prototype does not connect to Ubisoft or Steam, reproduce licensed art, run a true networked 5v5 match, or implement ranked matchmaking, Siege Cup, purchases, voice chat, or the complete operator and map roster. See analysis.md for detail.
