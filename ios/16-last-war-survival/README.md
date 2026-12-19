# Last War:Survival · Shelter 07 prototype

- Platform reference: iOS
- Captured listing date: December 18, 2026
- Task rank: 16
- App Store ID / research key: 6448786147 / ios-6448786147
- Store page: https://apps.apple.com/us/app/last-war-survival/id6448786147?uo=4
- Reference material: references/store-evidence.json and references/research-profile.json

## Run locally

Serve this directory with Python 3:

    python3 -m http.server 8000

Open http://127.0.0.1:8000/ in a desktop or mobile browser. There is no build step or runtime dependency. The page uses system fonts, inline SVG shelter art, and an original canvas road scene. It makes no external requests and can run offline after the files have loaded.

## Play

Deploy a crew to the old road and choose a lane in each of eight sectors. Click or tap a lane, press 1/2/3 or A/S/D, or use Left/Down/Right. Each button previews crew loss, recruits, and stores before you commit. Zombies offer more stores at a crew cost; a larger crew reduces zombie losses. Debris, supplies, open road, and survivor signals create safer alternatives. Losing the last crew member ends the route and returns half the collected stores. Returning to the shelter early keeps all stores collected so far. Escape recalls the crew or closes the result dialog.

Spend rewards on four buildings: the command post improves return fuel, barracks add starting crew, the supply depot adds stores per pickup, and the workshop adds return parts. Select and train Nova for extra supplies, Knox for protection against zombies, or June for protection from debris. Building and hero levels cap at five.

Contribute 10 rations at the coalition relay. The initial three filled slots are staged local story progress. Filling all six slots adds two crew to the next deployment, then empties the cache. All messages, contributions, and allies are local demo activity. Deployments are free, so the resource economy cannot prevent another run.

The result modal awards rations from recovered stores, parts from stores and the workshop, and fuel from the command post. A complete route adds a small ration/fuel bonus and three shelter residents. A successful, failed, or partially recalled run advances the local day. Refresh resets all progress; there is no account or persistent save.

## Evidence and limits

The supplied store snapshot supports road lanes with zombies and obstacles, shelter construction and army growth, heroes with distinct skills across three military branches, and global alliance cooperation. The research profile discusses how those loops may connect, while marking many production details as unverified. See analysis.md for the mapping and assumptions.

This is an independent, original browser prototype. Eight sectors, heroes, branch labels, resources, buildings, upgrades, outcomes, loss protection, contributions, rewards, and every numerical value are demonstration rules. It does not reproduce the production game, real-time combat, proprietary art/audio, actual maps or hero roster, online alliances, PvP, matchmaking, events, accounts, purchases, or ads. The task's requested 100% fidelity cannot be established from a store snapshot; no such equivalence is claimed here.

## Verification

JavaScript syntax was checked with Node. A text-only Playwright smoke test in Chromium exercised all eight sectors, complete and failed runs, partial and empty recall, exact resource rewards, all three hero skills, four building effects, relay bonuses, repeated-input protection, and modal focus. Layout checks covered 1440px, 760px, 390px and 320px widths, including touch lane selection and the result at 390px. The run produced no browser errors, external requests, or screenshots.
