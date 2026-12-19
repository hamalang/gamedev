(() => {
  const $ = (selector) => document.querySelector(selector);
  const SUITS = ["♠", "♥", "♦", "♣"];
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const SAVE_KEY = "storybook-tripeaks-save-v1";
  const SCENES = ["The Moonlit Kingdom", "The Starry Harbor", "The Cloud Garden", "The Lantern Woods", "The Storybook Sky"];
  const ui = {
    peaks: $("#peak-groups"), base: $("#base-row"), waste: $("#waste-card"), stock: $("#stock-button"),
    message: $("#table-message"), modal: $("#modal"), modalTitle: $("#modal-title"), modalKicker: $("#modal-kicker"),
    modalBody: $("#modal-body"), modalActions: $("#modal-actions"), modalArt: $("#modal-art"), toast: $("#toast")
  };
  const today = new Date().toLocaleDateString("en-CA");
  const freshSave = () => ({ coins: 180, wilds: 1, wins: 0, level: 1, pieces: 1, daily: 0, dailyDate: today, event: 0 });
  let progress = loadSave();
  let state = null;
  let targetingWild = false;
  let toastTimer = 0;

  function loadSave() {
    try {
      const value = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!value || typeof value !== "object") return freshSave();
      const save = { ...freshSave(), ...value };
      if (save.dailyDate !== today) { save.daily = 0; save.dailyDate = today; }
      return save;
    } catch { return freshSave(); }
  }
  function save() { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); }
  function shuffle(cards) {
    for (let i = cards.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    return cards;
  }
  function makeDeal() {
    const deck = shuffle(SUITS.flatMap((suit, suitIndex) => RANKS.map((rank, value) => ({ suit, suitIndex, rank, value: value + 1, removed: false }))));
    const table = deck.splice(0, 28);
    const nodes = [];
    let cursor = 0;
    for (let peak = 0; peak < 3; peak += 1) {
      const rows = [];
      for (let row = 0; row < 3; row += 1) {
        const rowCards = [];
        for (let col = 0; col <= row; col += 1) {
          const node = { ...table[cursor++], peak, row, col, blockers: [] };
          rowCards.push(node); nodes.push(node);
        }
        rows.push(rowCards);
      }
      state.peaks.push(rows);
    }
    state.base = table.slice(18).map((card, index) => ({ ...card, row: 3, col: index, blockers: [] }));
    // Each bottom peak card is covered by the two nearby cards in the final row.
    nodes.filter((node) => node.row === 2).forEach((node, index) => {
      const left = Math.min(index, 8);
      node.blockers.push(state.base[left], state.base[left + 1]);
      state.base[left].covers = [...(state.base[left].covers || []), node];
      state.base[left + 1].covers = [...(state.base[left + 1].covers || []), node];
    });
    for (const peak of state.peaks) {
      peak[0][0].blockers = peak[1];
      peak[1][0].blockers = [peak[2][0], peak[2][1]];
      peak[1][1].blockers = [peak[2][1], peak[2][2]];
    }
    state.stock = deck;
    state.waste = [{ ...deck.pop() }];
    state.streak = 0;
    state.cleared = 0;
    state.status = "playing";
  }
  function newGame(message = "Choose a highlighted card, or draw from the pile.") {
    state = { peaks: [], base: [], stock: [], waste: [], streak: 0, cleared: 0, status: "playing" };
    targetingWild = false; makeDeal(); render(); ui.message.textContent = message;
  }
  function isOpen(card) { return !card.removed && (card.blockers || []).every((blocker) => blocker.removed); }
  function playable(card) {
    if (!isOpen(card) || state.status !== "playing") return false;
    if (targetingWild) return true;
    const top = state.waste.at(-1);
    const gap = Math.abs(card.value - top.value);
    return gap === 1 || gap === 12;
  }
  function allTableau() { return [...state.peaks.flat(2), ...state.base]; }
  function cardMarkup(card, clickable, faceDown = false) {
    if (faceDown) return `<div class="playing-card face-down" aria-label="Face-down card"><span class="card-back">✦</span></div>`;
    const red = card.suit === "♥" || card.suit === "♦";
    const accessible = `${card.rank} of ${({ "♠": "spades", "♥": "hearts", "♦": "diamonds", "♣": "clubs" })[card.suit]}`;
    const content = `<span class="corner">${card.rank}<i class="card-suit">${card.suit}</i></span><span class="center-suit">${card.suit}</span><span class="corner corner-bottom">${card.rank}<i class="card-suit">${card.suit}</i></span>`;
    const cls = `playing-card${red ? " red" : ""}${clickable ? " playable" : " blocked"}${targetingWild && clickable ? " selected-target" : ""}`;
    return clickable ? `<button class="${cls}" data-card="${card.suitIndex}-${card.value}-${card.row}-${card.col}" aria-label="${accessible}${targetingWild ? ", use wild star" : ", play card"}">${content}</button>` : `<div class="${cls}" aria-label="${accessible}, covered">${content}</div>`;
  }
  function renderTableau() {
    ui.peaks.innerHTML = state.peaks.map((rows, peakIndex) => `<div class="peak-group" aria-label="Peak ${peakIndex + 1}">${rows.map((row, rowIndex) => `<div class="peak-row">${row.map((card) => card.removed ? `<span class="empty-space" aria-hidden="true"></span>` : cardMarkup(card, playable(card), !isOpen(card))).join("")}</div>`).join("")}</div>`).join("");
    ui.base.innerHTML = state.base.map((card) => card.removed ? `<span class="empty-space base-space" aria-hidden="true"></span>` : cardMarkup(card, playable(card))).join("");
    const top = state.waste.at(-1);
    ui.waste.innerHTML = top ? cardMarkup(top, false).replace(" blocked", "") : `<span class="empty-waste">—</span>`;
    $("#stock-count").textContent = state.stock.length;
    $("#stock-label-count").textContent = state.stock.length;
    $("#wild-count").textContent = progress.wilds;
    $("#wild-button").disabled = progress.wilds < 1 || state.status !== "playing";
    $("#extra-cards-button").disabled = progress.coins < 75 || state.status !== "playing";
    ui.stock.disabled = state.stock.length === 0 || state.status !== "playing";
  }
  function renderProgress() {
    $("#coin-count").textContent = progress.coins;
    $("#level-title").innerHTML = `Level ${progress.level} <span class="level-star">✦</span>`;
    $("#streak-count").textContent = state?.streak ?? 0;
    const pieces = Math.min(progress.pieces, 5);
    $("#postcard-progress-text").textContent = `${pieces} / 5`;
    $("#postcard-progress").style.width = `${pieces * 20}%`;
    $("#chapter-label").textContent = `CHAPTER ${String(Math.ceil(progress.level / 5)).padStart(2, "0")}`;
    $("#story-title").textContent = SCENES[Math.min(Math.floor((progress.level - 1) / 5), SCENES.length - 1)];
    $("#daily-count").textContent = `${Math.min(progress.daily, 8)} / 8`;
    $("#daily-progress").style.width = `${Math.min(progress.daily / 8, 1) * 100}%`;
    $("#daily-button").disabled = progress.daily >= 8;
    $("#event-count").textContent = `${Math.min(progress.event, 3)} / 3`;
    $("#event-progress").style.width = `${Math.min(progress.event / 3, 1) * 100}%`;
    $("#album-scene-count").textContent = `${Math.floor(progress.wins / 5)} ${Math.floor(progress.wins / 5) === 1 ? "scene" : "scenes"} complete`;
  }
  function render() { renderProgress(); renderTableau(); }
  function canContinue() { return allTableau().some((card) => playable(card)); }
  function checkEnd() {
    if (allTableau().every((card) => card.removed)) { winDeal(); return; }
    if (!canContinue() && state.stock.length === 0) loseDeal();
  }
  function playCard(card) {
    if (!playable(card)) { ui.message.textContent = "That card is covered. Clear the cards below it first."; return; }
    if (targetingWild) {
      if (progress.wilds < 1) { targetingWild = false; render(); return; }
      progress.wilds -= 1; targetingWild = false;
    } else {
      const top = state.waste.at(-1);
      const gap = Math.abs(card.value - top.value);
      if (gap !== 1 && gap !== 12) { ui.message.textContent = "Choose a card one rank above or below the waste card."; return; }
    }
    card.removed = true; state.waste.push({ ...card }); state.streak += 1; state.cleared += 1;
    progress.daily = Math.min(progress.daily + 1, 8);
    ui.message.textContent = state.streak >= 3 ? `Lovely run of ${state.streak} cards!` : "Nice! Find the next open card.";
    save(); render(); checkEnd();
  }
  function drawCard() {
    if (!state.stock.length || state.status !== "playing") return;
    state.waste.push(state.stock.pop()); state.streak = 0;
    ui.message.textContent = canContinue() ? "A fresh card. Look for a neighboring rank." : "No match yet. Draw again or try your wild star.";
    render(); checkEnd();
  }
  function winDeal() {
    state.status = "won"; progress.wins += 1; progress.level += 1; progress.pieces = progress.pieces >= 5 ? 1 : progress.pieces + 1; progress.coins += 35; progress.event = Math.min(progress.event + 1, 3);
    if (progress.event === 3) { progress.coins += 80; progress.event = 0; }
    save(); render();
    showModal({ kicker: "POSTCARD PIECE FOUND", title: "A story takes shape!", art: "✦", body: `<p>You cleared the peaks and found a little more of the postcard.</p><div class="result-stars">✦ ✦ ✦</div><p><b>+35 gold</b> · Postcard ${Math.min(progress.pieces, 5)} of 5${progress.wins % 3 === 0 ? " · Starfall reward +80 gold" : ""}</p>`, actions: [{ label: "Play next deal", action: "next-deal" }, { label: "View postcard album", action: "collection", secondary: true }] });
  }
  function loseDeal() {
    state.status = "lost"; save(); render();
    showModal({ kicker: "DEAL COMPLETE", title: "The peaks are still waiting", art: "♧", body: `<p>You cleared ${state.cleared} card${state.cleared === 1 ? "" : "s"}. Start a fresh deal whenever you’re ready.</p><p>No coins were spent on this deal.</p>`, actions: [{ label: "Try another deal", action: "next-deal" }, { label: "Close", action: "close", secondary: true }] });
  }
  function showModal({ kicker, title, art = "✦", body = "", actions = [] }) {
    ui.modalKicker.textContent = kicker; ui.modalTitle.textContent = title; ui.modalArt.textContent = art; ui.modalBody.innerHTML = body;
    ui.modalActions.innerHTML = actions.map(({ label, action, secondary }) => `<button class="modal-action${secondary ? " secondary" : ""}" data-action="${action}">${label}</button>`).join("");
    ui.modal.hidden = false; $("#modal-close").focus();
  }
  function closeModal() { ui.modal.hidden = true; }
  function showCollection() {
    const unlocked = Math.min(Math.ceil(progress.wins / 5), 3);
    showModal({ kicker: "YOUR KEEPSAKES", title: "Postcard album", art: "▧", body: `<p>Little scenes gathered one cleared deal at a time.</p><div class="album-grid"><div class="album-tile"><b>✦</b><small>MOONLIT KINGDOM<br>${progress.pieces} / 5 PIECES</small></div><div class="album-tile${unlocked < 1 ? " locked" : ""}"><b>${unlocked > 0 ? "✧" : "🔒"}</b><small>STARRY HARBOR<br>${unlocked > 0 ? "IN PROGRESS" : "LOCKED"}</small></div><div class="album-tile locked"><b>🔒</b><small>CLOUD GARDEN<br>LOCKED</small></div></div>`, actions: [{ label: "Back to the table", action: "close" }] });
  }
  function action(name) {
    if (name === "close") { closeModal(); return; }
    if (name === "next-deal") { closeModal(); newGame(); return; }
    if (name === "collection") { showCollection(); return; }
    if (name === "settings") {
      showModal({ kicker: "SETTINGS", title: "A quiet little table", art: "⚙", body: "<p>Progress and coins are saved in this browser on this device.</p><p>Resetting clears every earned postcard piece and resource.</p>", actions: [{ label: "Reset local progress", action: "reset", secondary: true }, { label: "Back to the table", action: "close" }] }); return;
    }
    if (name === "reset") { progress = freshSave(); save(); closeModal(); newGame("A new storybook begins. Choose a card or draw."); return; }
    if (name === "daily") {
      showModal({ kicker: "A LITTLE EACH DAY", title: progress.daily >= 8 ? "Daily star found!" : "Today’s sky challenge", art: "☀", body: `<p>Clear 8 cards across your deals today to reveal the hidden star.</p><p><b>Progress: ${Math.min(progress.daily, 8)} / 8 cards</b> · This challenge resets with the local calendar day.</p>`, actions: [{ label: progress.daily >= 8 ? "Claim daily star" : "Back to the table", action: progress.daily >= 8 ? "daily-reward" : "close" }] }); return;
    }
    if (name === "daily-reward") { progress.daily = 0; progress.coins += 50; progress.wilds += 1; save(); closeModal(); render(); toast("Daily star collected · +50 gold and one wild star"); return; }
    if (name === "event") {
      showModal({ kicker: "LIMITED-TIME EVENT", title: "Starfall festival", art: "✧", body: `<p>Clear a deal to collect a festival star. Gather 3 stars for an extra gold reward.</p><p><b>Progress: ${Math.min(progress.event, 3)} / 3 stars</b></p><small>This local demo uses a repeating event meter; no live calendar or server is connected.</small>`, actions: [{ label: "Back to the table", action: "close" }] }); return;
    }
  }
  function toast(message) { clearTimeout(toastTimer); ui.toast.textContent = message; ui.toast.classList.add("show"); toastTimer = setTimeout(() => ui.toast.classList.remove("show"), 2600); }
  function extraCards() {
    if (progress.coins < 75 || state.status !== "playing") return;
    progress.coins -= 75;
    const deck = shuffle(SUITS.flatMap((suit, suitIndex) => RANKS.map((rank, value) => ({ suit, suitIndex, rank, value: value + 1 }))));
    state.stock.push(...deck.slice(0, 5)); save(); render(); ui.message.textContent = "Five extra cards joined the draw pile."; toast("Five extra cards added · 75 gold");
  }
  ui.peaks.addEventListener("click", (event) => { const button = event.target.closest("[data-card]"); if (button) { const key = button.dataset.card.split("-").map(Number); const card = allTableau().find((item) => item.suitIndex === key[0] && item.value === key[1] && item.row === key[2] && item.col === key[3] && !item.removed); if (card) playCard(card); } });
  ui.base.addEventListener("click", (event) => { const button = event.target.closest("[data-card]"); if (button) { const key = button.dataset.card.split("-").map(Number); const card = state.base.find((item) => item.suitIndex === key[0] && item.value === key[1] && item.row === key[2] && item.col === key[3] && !item.removed); if (card) playCard(card); } });
  ui.stock.addEventListener("click", drawCard);
  $("#restart-button").addEventListener("click", () => newGame("Fresh deal. Choose a highlighted card, or draw."));
  $("#wild-button").addEventListener("click", () => { if (progress.wilds < 1 || state.status !== "playing") return; targetingWild = !targetingWild; render(); ui.message.textContent = targetingWild ? "Choose any uncovered card to spend your wild star." : "Wild star saved for later."; });
  $("#extra-cards-button").addEventListener("click", extraCards);
  document.addEventListener("click", (event) => { const target = event.target.closest("[data-action]"); if (target) action(target.dataset.action); });
  $("#modal-close").addEventListener("click", closeModal);
  ui.modal.addEventListener("click", (event) => { if (event.target === ui.modal) closeModal(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !ui.modal.hidden) closeModal(); });
  newGame();
})();
