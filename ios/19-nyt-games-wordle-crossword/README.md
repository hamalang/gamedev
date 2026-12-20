# NYT Games: Wordle & Crossword · Daily Letter Club

- Platform: iOS
- Evidence snapshot: December 18, 2026
- Captured US App Store rank: 19
- Research key: `ios-307569751`
- Store listing: https://apps.apple.com/us/app/nyt-games-wordle-crossword/id307569751?uo=4

## Reference material

- `references/store-evidence.json` contains the captured App Store listing, screenshots, metadata, and up to fifty recent US reviews. `references/research-profile.json` records the evidence-based product profile and review caveats.
- [analysis.md](analysis.md) maps the available evidence to this local prototype and records what remains unknown.

## Run locally

From this directory, start a static server:

~~~sh
python3 -m http.server 8000
~~~

Open http://127.0.0.1:8000/ in a current browser. The prototype uses HTML, CSS, and JavaScript with no build step or external asset request.

## Play

Choose **Wordle** and guess the five-letter sample word in six tries. Type letters on a keyboard or use the on-screen keys; Enter submits and Backspace removes a letter. Green means the letter is in the right spot, gold means it appears elsewhere, and gray means it does not appear in the answer. The local sample answer is **PLANT**.

Choose **Mini Crossword** to fill the four-by-four grid. Select an Across or Down clue, tap a square, or type letters directly. Arrow keys move along the current answer, Tab switches direction, and **Check puzzle** gives feedback when the grid is full. The sample answers are original.

The Stats page records local sample plays, wins, and a daily completion streak in this browser. Use **Replay sample** or **Clear grid** to play again. Clearing this site’s local storage resets the demo.

## Scope

The prototype expresses the broad puzzle-collection themes in the supplied listing through a Wordle-style guessing game, an original mini crossword, and local progress stats. It does not contain official NYT puzzle content, a daily feed, Connections, Spelling Bee, Sudoku, Strands, Pips, Tiles, Letter Boxed, Wordle Bot, leaderboards, archives, account services, subscriptions, or live rankings. The store snapshot cannot establish those systems’ current puzzle rules, access boundaries, or live content, so this project does not claim production parity.
