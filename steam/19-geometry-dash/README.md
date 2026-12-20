# Geometry Dash · Pulse Circuit

- Platform: Steam
- Evidence snapshot: December 18, 2026
- Captured Steam concurrent-player rank: 19
- Research key: steam-322170
- Store listing: https://store.steampowered.com/app/322170/

## Reference material

- references/store-evidence.json contains the captured listing, metadata, four screenshots, and up to fifty public English reviews.
- analysis.md maps the evidence to this local prototype and records what the snapshot leaves unknown.

## Run locally

From this directory, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a modern browser. Pulse Circuit uses HTML Canvas, CSS, and JavaScript. It has no build step, external asset request, or network dependency.

## Play

Select **Start Run** for a normal attempt or **Practice Mode** for checkpoint retries. Neon Overpass is one original demo course with cube, ship, and inverted-gravity sections. Avoid spikes and blocks, use the gold jump orb to gain extra height, and reach the finish marker.

- **Space, W, or Up Arrow:** jump in cube or flip form; hold to rise in ship form
- **Mouse click or touch:** jump or hold ship lift
- **Escape or the pause button:** pause or resume
- **Runner color and form:** choose from the menu and keep the selection locally
- **Sound:** toggle a quiet, generated beat; it starts off

Progress records and appearance are saved in this browser. Clear the site’s local storage to reset them.

## Scope

The store description supports rhythm-based automatic platforming, jump and flight hazards, gravity changes, multiple levels and soundtracks, an editor and shared levels, customization, practice, achievements, and a high challenge ceiling. Pulse Circuit expresses the movement, hazard timing, retry, practice checkpoint, and visual customization themes in one short original level. Its level layout, timing, movement physics, forms, palette, and difficulty are demo rules.

There is no official level, soundtrack, icon, editor, community content, online service, achievement sync, or Steam-specific unlock. The snapshot does not establish the live game’s current level set, physics, object rules, or difficulty ratings, so this prototype does not claim production parity.
