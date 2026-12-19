# Call of Duty — analysis and prototype notes

## Evidence reviewed

The supplied Steam listing describes a franchise bundle that supports Modern Warfare 4, Black Ops 7, and Call of Duty: Warzone. It specifically calls Warzone a free-to-play combat arena with Battle Royale and Resurgence. The December 18, 2026 snapshot records 58,987 concurrent players and a 66,572 peak for the listed Steam product. These are snapshot concurrency figures, not sales or retention metrics. The 50-review sample is marked mixed and includes reports about desynchronization, hit registration, matchmaking, and Call of Duty Points. It is a recent, self-selected sample; individual complaints are not verified defect rates.

The evidence does not define Warzone maps, mode rules, player counts, weapons, damage, equipment, safe-zone timing, redeploy conditions, controls, or progression. See references/research-profile.json for the evidence summary and caveats.

## Prototype loop

Signal Break is a short, local top-down survival exercise. Choose Battle Royale or Resurgence, deploy into an original arena, move around buildings, aim and fire at six simulated opponents, collect nearby ammunition, armor, and medical supplies, and remain inside a contracting signal ring. Battle Royale ends after one elimination; Resurgence adds two local redeploys. A match report records eliminations, survival time, and collected supplies in browser storage.

This makes the advertised combat-arena modes and survival framing playable. The one-life rule, redeploy count, map, bot behavior, weapon values, inventory, and ring schedule are invented demo rules. The supplied store listing does not establish that those details match current Warzone behavior.

## Implementation and limits

The prototype uses original HTML/CSS interface art, a Canvas 2D arena, generic operator markers, and vanilla JavaScript. It has keyboard and pointer controls plus a touch movement stick and action buttons. There is no networking, matchmaking, account, official character or weapon art, campaign, Black Ops content, live store, or server-backed progression. It cannot establish equivalence to the complete Call of Duty experience from the supplied evidence.
