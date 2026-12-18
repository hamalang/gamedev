# Pokémon TCG Pocket: evidence and prototype analysis

## Evidence reviewed

This analysis uses the supplied U.S. App Store snapshot collected on December 18, 2026 for Pokémon TCG Pocket and its accompanying research profile. The listing positions the product as a mobile collection and battle experience available in many regions. It explicitly describes two daily booster packs, a weekly special pack, nostalgic and digital-exclusive illustrations, binders and display boards, limited gifting and trading, casual and ranked battles, and an auto-battle option. The snapshot records rank 9 in the captured U.S. games grossing list, a 4.79 rating, and 721,692 ratings. Those are dated storefront facts; they do not establish retention, revenue amount, or the causal value of any one feature.

The recent review sample contains up to 50 U.S. App Store reviews collected around December 17, 2026. Positive entries often mention pack-opening suspense, attractive card art, collecting and short battles. Negative entries report frustration with repeated cards, limited pack access, trade restrictions, device layout, account recovery, and perceived unfairness in AI or coin outcomes. Reviews are self-selected and concentrated in a short period. They document the experiences found in the sample, not their prevalence or proof that the battle system is manipulated.

The evidence does not provide the full card pool, official drop rates, deck construction rules, energy system, battle scoring, ranked rewards, trading eligibility by card, account recovery design, or purchase catalogue. The prototype treats those details as unknown.

## Product loop interpretation

The core loop is collect, inspect, organize, and use. A daily pack creates a predictable return point while its unknown contents create a reveal moment. Newly found cards can fill a binder, become a display item, or be selected for a short battle. A weekly featured pack and local battle rewards add longer return goals. This links the visual pleasure of collecting with a lightweight reason to use the cards.

The prototype uses original creature names and CSS art so the interactions can be demonstrated without copying Pokémon assets. It keeps the documented shape of the experience visible: two daily pack slots, a weekly slot, binder completion, a three-card pocket deck, and a short battle with an optional auto action.

## Prototype rules

The local demo starts with an empty 12-card original set and two daily pack opportunities. Each daily pack reveals five cards; the weekly feature reveals one higher-rarity card. Revealed cards are stored as owned entries, duplicate reveals collapse into the local collection count, and tickets provide a small local progression reward. A three-card deck can be selected from discovered cards.

The battle uses a compact 30-health rival and player, a card power value, a charge action, a retreat-free local turn, and a simple rival response. Wins grant tickets and experience, and every three wins increase the local rank. The binder shows discovered and undiscovered cards, with type, rarity, and original symbols. Local storage preserves collection, deck, tickets, rank, and battle record.

All card names, art, pack weights, health, power, battle rules, reward amounts, rank thresholds, and duplicate handling are invented demonstration values. They are not claims about the live game. The prototype does not simulate official Pokémon rules, card text, weaknesses, energy, status effects, trade restrictions, ranked matchmaking, or account services.

## Fidelity limits and follow-up evidence

This is a single-device browser prototype. It has no official Pokémon artwork, card data, account, server, social feed, gifting, trading, purchases, advertisements, live events, or network battles. The battle is an original pocket-sized interaction rather than a replica of the production rules. The local daily and weekly windows are demonstration gates based on the system clock.

Higher fidelity would require an authorized session capture across pack opening, collection, deck construction, casual and ranked battles, auto battle, trading, display boards, account recovery, and current device layouts. Each observation should be tied to the app version and server configuration before changing the assumed rules.
