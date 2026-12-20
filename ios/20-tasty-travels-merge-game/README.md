# Tasty Travels: Merge Game prototype

An original, responsive browser prototype inspired by the supplied App Store snapshot. It combines a food merge board, tourist orders, and a small travel journal. The characters, location art, ingredients, and dialogue are original.

## Run locally

From this folder, start a static server:

```sh
python3 -m http.server 8000
```

Open `http://127.0.0.1:8000/` in a current browser. The prototype has no build step or external asset requests.

## Play

Tap **Gather** to spend one energy and add a tomato to an open pantry square. Select two matching foods to merge them into the next recipe, or drag one food onto another. Move food into an empty square to tidy the pantry. Make a visitor’s requested dish and press **Serve order** to earn local coins and a journey stamp. Three stamps move the postcard to the next destination. Use **Recipe book** to review the food chain; energy regenerates slowly while the page is open or closed.

Board, coin, energy, and travel progress save in this browser. Use the reset icon in the top bar to clear only this prototype’s local save.

## Scope

The available evidence describes a merge board, ingredients and recipes, tourist orders, energy, coins, travel destinations, story, social features, and a separate “Launch” screenshot/event. The prototype models the merge/order/travel structure with a short original food chain. The source snapshot does not disclose exact board rules, recipes, energy costs, order generation, progression pacing, or whether the pictured launch mode is a recurring feature. This local demo has no official assets, account, online friends, events, server economy, advertisements, purchases, or production content, and does not claim equivalence with the live app. Details are in [analysis.md](analysis.md).
