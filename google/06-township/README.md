# Township prototype

A small, responsive browser prototype inspired by the documented Township loops. It uses original CSS illustrations and local browser state. It is a playable interpretation, not a replica of the full live service.

## Run locally

From this directory, start a static server:

    python3 -m http.server 8000

Open `http://localhost:8000` in a browser. The game has no build step or external runtime dependencies. Use the top tabs or mobile navigation to move between the town, farm, bakery, orders, and match puzzle. Town progress is saved in local storage; use the browser's site data controls to reset it.

## Included loop

- Plant wheat, corn, and carrots, then harvest after short demonstration timers.
- Convert wheat to bread or corn to animal feed in the bakery.
- Fill resident orders to earn coins, experience, and population.
- Spend coins to grow Maple Park and collect a daily basket.
- Swap neighboring match tiles to clear a goal and earn a one-time round reward.
- View a Flower Fair progress meter tied to farming and match play.

## Prototype limits

Crop, production, and reward timings and values are invented for this demo because the references do not specify live economy values. The map and buildings are CSS art; the match puzzle is a compact local minigame. There is no account, server, multiplayer, competition, social feature, actual purchase flow, live event schedule, full town editor, full progression system, or official Township artwork. Offline timers advance using the device clock while the page is closed. The daily basket resets by the device's local calendar date.

See [analysis.md](analysis.md) for the reference basis, loop interpretation, and fidelity limits.
