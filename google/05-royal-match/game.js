(() => {
  "use strict";
  const SIZE = 8, COUNT = 64, COLORS = ["rose", "sun", "sky", "leaf", "violet", "peach"];
  const ICONS = ["✦", "◆", "●", "♥", "✿", "◈"], KEY = "royal-match-prototype-v1";
  const ROOMS = [
    { name: "The King's Bedroom", description: "Bring a little sparkle back to the royal chambers.", tasks: ["Polish the royal canopy", "Restore the grand bed", "Hang the royal portraits", "Finish the royal chambers"] },
    { name: "The Royal Kitchen", description: "Make the castle kitchen fit for a royal feast.", tasks: ["Repair the marble counter", "Refresh the dining table", "Light the kitchen hearth", "Set the royal banquet"] },
    { name: "The Rose Garden", description: "Help the castle gardens bloom again.", tasks: ["Plant a row of roses", "Restore the garden fountain", "Welcome the songbirds", "Open the palace garden"] },
    { name: "The King's Garage", description: "Give the royal carriage a grand place to rest.", tasks: ["Repair the stable doors", "Polish the carriage", "Lay a golden path", "Complete the royal garage"] }
  ];
  const $ = (s) => document.querySelector(s), boardView = $("#board"), modal = $("#modal"), toast = $("#toast");
  let selected = null, hammerMode = false, toastTimer = 0;
  const freshState = () => ({ coins: 180, stars: 0, lives: 5, lifeStamp: Date.now(), level: 1, wins: 0, eventPoints: 0, teamWins: 0, teamLifeDay: "", dailyClaimedDay: "", roomIndex: 0, roomTask: 0, completedRooms: 0, round: null });
  function load() {
    try {
      const old = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!old || typeof old !== "object") return freshState();
      const s = Object.assign(freshState(), old);
      s.coins = Math.max(0, Number(s.coins) || 0); s.stars = Math.max(0, Number(s.stars) || 0);
      s.lives = Math.max(0, Math.min(5, Number(s.lives) || 0)); s.level = Math.max(1, Number(s.level) || 1);
      if (s.round && (!Array.isArray(s.round.board) || s.round.board.length !== COUNT)) s.round = null;
      if (s.round) s.round.busy = false;
      return s;
    } catch (_) { return freshState(); }
  }
  let state = load(), round;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} }
  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
  const rand = (n) => Math.floor(Math.random() * n), row = (i) => Math.floor(i / SIZE), col = (i) => i % SIZE;
  const candy = () => ({ color: rand(COLORS.length), special: "", axis: "h", wild: false });
  function neighbors(i) {
    const r = row(i), c = col(i), a = [];
    if (r) a.push(i - SIZE); if (r < SIZE - 1) a.push(i + SIZE); if (c) a.push(i - 1); if (c < SIZE - 1) a.push(i + 1);
    return a;
  }
  function groupsOn(board) {
    const groups = [];
    for (let r = 0; r < SIZE; r++) {
      let run = [];
      for (let c = 0; c <= SIZE; c++) {
        const i = r * SIZE + c, tile = c < SIZE ? board[i].candy : null, first = run.length ? board[run[0]].candy : null;
        if (tile && !tile.wild && first && !first.wild && tile.color === first.color) run.push(i);
        else { if (run.length >= 3) groups.push({ indices: run, dir: "h" }); run = tile && !tile.wild ? [i] : []; }
      }
    }
    for (let c = 0; c < SIZE; c++) {
      let run = [];
      for (let r = 0; r <= SIZE; r++) {
        const i = r * SIZE + c, tile = r < SIZE ? board[i].candy : null, first = run.length ? board[run[0]].candy : null;
        if (tile && !tile.wild && first && !first.wild && tile.color === first.color) run.push(i);
        else { if (run.length >= 3) groups.push({ indices: run, dir: "v" }); run = tile && !tile.wild ? [i] : []; }
      }
    }
    for (let r = 0; r < SIZE - 1; r++) for (let c = 0; c < SIZE - 1; c++) {
      const square = [r * SIZE + c, r * SIZE + c + 1, (r + 1) * SIZE + c, (r + 1) * SIZE + c + 1], color = board[square[0]].candy.color;
      if (square.every((i) => board[i].candy && !board[i].candy.wild && board[i].candy.color === color)) groups.push({ indices: square, dir: "square" });
    }
    return groups;
  }
  function matchSet(groups) { const set = new Set(); groups.forEach((g) => g.indices.forEach((i) => set.add(i))); return set; }
  function hasMove(board) {
    for (let i = 0; i < COUNT; i++) for (const j of neighbors(i)) {
      const a = board[i].candy, b = board[j].candy;
      if (a.special || b.special) return true;
      board[i].candy = b; board[j].candy = a;
      const valid = groupsOn(board).length > 0;
      board[i].candy = a; board[j].candy = b;
      if (valid) return true;
    }
    return false;
  }
  function makeBoard(level) {
    let board, tries = 0;
    do { board = Array.from({ length: COUNT }, () => ({ candy: candy(), grass: false, crate: 0 })); tries++; }
    while ((groupsOn(board).length || !hasMove(board)) && tries < 300);
    const positions = Array.from({ length: COUNT }, (_, i) => i).sort(() => Math.random() - 0.5);
    const grass = Math.min(12 + Math.floor((level - 1) / 3), 20), crates = Math.min(6 + Math.floor((level - 1) / 4), 11);
    positions.slice(0, grass).forEach((i) => { board[i].grass = true; });
    positions.slice(grass, grass + crates).forEach((i) => { board[i].crate = 1; });
    return board;
  }
  function makeRound(level) { return { level, moves: Math.max(18, 24 - Math.floor((level - 1) / 8)), board: makeBoard(level), hammer: 1, shuffle: 1, extra: 1, status: "playing", busy: false }; }
  if (!state.round || state.round.level !== state.level) state.round = makeRound(state.level);
  round = state.round;
  function goals() { return round.board.reduce((g, cell) => { if (cell.grass) g.grass++; if (cell.crate > 0) g.crate++; return g; }, { grass: 0, crate: 0 }); }
  function iconFor(tile) {
    if (tile.special === "orb") return "✹"; if (tile.special === "rocket") return tile.axis === "v" ? "⬆" : "➤";
    if (tile.special === "tnt") return "✹"; if (tile.special === "propeller") return "✿"; return ICONS[tile.color] || "✦";
  }
  function renderBoard() {
    boardView.replaceChildren();
    round.board.forEach((cell, i) => {
      const button = document.createElement("button");
      button.type = "button"; button.className = "cell" + (cell.grass ? " has-grass" : "") + (!cell.candy ? " empty-cell" : "") + (selected === i ? " selected" : "") + (hammerMode ? " booster-target" : "");
      const names = ["pink", "yellow", "blue", "green", "purple", "orange"];
      const description = cell.candy ? (cell.candy.special ? cell.candy.special + " power-up" : names[cell.candy.color] + " candy") : "empty tile";
      button.setAttribute("role", "gridcell"); button.setAttribute("aria-label", description + (cell.grass ? ", grass" : "") + (cell.crate ? ", crate" : ""));
      button.disabled = round.busy || round.status !== "playing"; button.addEventListener("click", () => tapCell(i));
      if (cell.candy) { const sweet = document.createElement("span"); sweet.className = "candy candy-" + cell.candy.color + (cell.candy.special ? " special " + cell.candy.special : ""); sweet.textContent = iconFor(cell.candy); button.append(sweet); }
      if (cell.crate) { const obstacle = document.createElement("span"); obstacle.className = "blocker"; obstacle.textContent = "▧"; obstacle.setAttribute("aria-hidden", "true"); button.append(obstacle); }
      boardView.append(button);
    });
  }
  function updateUI() {
    const g = goals(), room = ROOMS[Math.min(state.roomIndex, ROOMS.length - 1)], step = Math.min(state.roomTask, room.tasks.length);
    $("#lives").textContent = state.lives + "/5"; $("#coins").textContent = state.coins.toLocaleString(); $("#stars").textContent = state.stars.toLocaleString();
    $("#level-title").textContent = "Level " + round.level; $("#moves").textContent = round.moves; $("#grass-goal").textContent = g.grass; $("#crate-goal").textContent = g.crate;
    $("#room-title").textContent = room.name; $("#room-copy").textContent = room.description; $("#room-badge").textContent = (Math.min(step + 1, room.tasks.length)) + "/" + room.tasks.length;
    $("#castle-progress").style.width = Math.round(step / room.tasks.length * 100) + "%";
    $("#decorate-cost").textContent = state.roomIndex >= ROOMS.length ? "complete" : (state.roomTask === 3 ? "2 stars" : "1 star");
    $("#event-points").textContent = Math.min(state.eventPoints, 5); $("#event-progress").style.width = Math.min(100, state.eventPoints * 20) + "%";
    $("#team-label").textContent = (3 + Math.min(2, state.teamWins)) + " friends online"; $(".team-members small").textContent = "Team Battle · " + Math.min(state.teamWins, 5) + "/5 wins";
    $("#hammer-count").textContent = round.hammer; $("#shuffle-count").textContent = round.shuffle; $("#extra-count").textContent = round.extra;
    $("#hammer").disabled = !round.hammer || round.status !== "playing"; $("#shuffle").disabled = !round.shuffle || round.status !== "playing"; $("#extra-move").disabled = !round.extra || round.status !== "playing";
    $("#hammer").classList.toggle("active", hammerMode); $("#hammer").setAttribute("aria-pressed", String(hammerMode));
    const today = new Date().toISOString().slice(0, 10); $("#daily-claim").disabled = state.dailyClaimedDay === today;
    $("#daily-claim").textContent = state.dailyClaimedDay === today ? "Reward claimed today" : "Claim 50 coins ◆";
    $("#request-life").disabled = state.teamLifeDay === today; $("#request-life").innerHTML = state.teamLifeDay === today ? "Team gift requested <span>♥</span>" : "Ask team for a life <span>♥</span>";
    $("#board-help").textContent = hammerMode ? "Choose a tile to use your Hammer booster." : (round.status === "playing" ? "Tap a candy, then an adjacent candy to swap. Match 3 or more!" : "The level is finished. Continue from the royal notice.");
    renderBoard(); save();
  }
  function updateLives() {
    const now = Date.now(), last = Number(state.lifeStamp) || now;
    if (state.lives < 5) {
      const restored = Math.floor(Math.max(0, now - last) / 1800000);
      if (restored) { state.lives = Math.min(5, state.lives + restored); state.lifeStamp = state.lives === 5 ? now : last + restored * 1800000; save(); }
    } else state.lifeStamp = now;
    const remaining = Math.max(0, 1800000 - (now - Number(state.lifeStamp || now)));
    $("#lives").textContent = state.lives + "/5" + (state.lives < 5 ? " · " + Math.ceil(remaining / 60000) + "m" : "");
  }
  function showToast(message) { toast.textContent = message; toast.classList.add("show"); window.clearTimeout(toast._timer); toast._timer = window.setTimeout(() => toast.classList.remove("show"), 1900); }
  function closeModal() { modal.hidden = true; }
  function showModal(config) {
    $("#modal-title").textContent = config.title; $("#modal-copy").textContent = config.copy; $("#modal-art").textContent = config.art || "♔";
    $("#modal-eyebrow").textContent = config.eyebrow || "ROYAL NOTICE";
    const list = $("#modal-actions"); list.replaceChildren();
    (config.actions || []).forEach((action) => {
      const button = document.createElement("button"); button.type = "button"; button.className = "modal-action " + (action.style || ""); button.disabled = Boolean(action.disabled);
      if (action.html) button.innerHTML = action.html; else button.textContent = action.label;
      button.addEventListener("click", () => { closeModal(); if (action.run) action.run(); }); list.append(button);
    });
    modal.hidden = false; const first = list.querySelector("button"); if (first) first.focus({ preventScroll: true });
  }
  function specialsFor(groups, preferred) {
    const remaining = matchSet(groups), comps = [];
    while (remaining.size) {
      const first = remaining.values().next().value, comp = new Set([first]), queue = [first]; remaining.delete(first);
      while (queue.length) for (const n of neighbors(queue.shift())) if (remaining.has(n)) { remaining.delete(n); comp.add(n); queue.push(n); }
      comps.push(comp);
    }
    const result = new Map();
    for (const comp of comps) {
      const gs = groups.filter((x) => x.indices.some((i) => comp.has(i))), hs = gs.filter((x) => x.dir === "h"), vs = gs.filter((x) => x.dir === "v");
      const h = Math.max(0, ...hs.map((x) => x.indices.length)), v = Math.max(0, ...vs.map((x) => x.indices.length)); let type = "", axis = "h";
      if (hs.length && vs.length && comp.size >= 5) type = "tnt";
      else if (gs.some((x) => x.dir === "square")) type = "propeller";
      else if (Math.max(h, v) >= 5) type = "orb";
      else if (Math.max(h, v) === 4) { type = "rocket"; axis = v > h ? "v" : "h"; }
      if (type) { const cells = [...comp].sort((a, b) => a - b), keep = preferred !== null && comp.has(preferred) ? preferred : cells[Math.floor(cells.length / 2)]; result.set(keep, { type, axis }); }
    }
    return result;
  }
  function expandSpecial(i, cleared, queue, orbColor) {
    const tile = round.board[i].candy; if (!tile.special) return;
    if (tile.special === "rocket") {
      for (let n = 0; n < SIZE; n++) cleared.add(tile.axis === "v" ? n * SIZE + col(i) : row(i) * SIZE + n);
    } else if (tile.special === "tnt") {
      for (let r = Math.max(0, row(i) - 1); r <= Math.min(7, row(i) + 1); r++) for (let c = Math.max(0, col(i) - 1); c <= Math.min(7, col(i) + 1); c++) cleared.add(r * SIZE + c);
    } else if (tile.special === "propeller") {
      const targets = round.board.map((cell, n) => ({ cell, n })).filter((x) => x.cell.grass || x.cell.crate);
      targets.sort((a, b) => (Math.abs(row(a.n) - row(i)) + Math.abs(col(a.n) - col(i))) - (Math.abs(row(b.n) - row(i)) + Math.abs(col(b.n) - col(i))));
      const center = targets.length ? targets[0].n : rand(COUNT);
      for (let r = Math.max(0, row(center) - 1); r <= Math.min(7, row(center) + 1); r++) for (let c = Math.max(0, col(center) - 1); c <= Math.min(7, col(center) + 1); c++) cleared.add(r * SIZE + c);
    } else if (tile.special === "orb") {
      let color = orbColor;
      if (color === undefined) { const counts = Array(COLORS.length).fill(0); round.board.forEach((cell) => { if (!cell.candy.special) counts[cell.candy.color]++; }); color = counts.indexOf(Math.max(...counts)); }
      round.board.forEach((cell, n) => { if (!cell.candy.special && cell.candy.color === color) cleared.add(n); });
    }
    cleared.forEach((n) => queue.add(n));
  }
  async function settle(groups, preferred, direct, orbTargets) {
    round.busy = true; selected = null; hammerMode = false; updateUI();
    let pendingGroups = groups, pending = direct, cycles = 0;
    while ((pendingGroups.length || pending.size) && cycles < 12) {
      cycles++;
      const created = specialsFor(pendingGroups, cycles === 1 ? preferred : null), clear = matchSet(pendingGroups);
      pending.forEach((i) => clear.add(i)); const queue = new Set(clear), seen = new Set();
      while (queue.size) {
        const i = queue.values().next().value; queue.delete(i); if (seen.has(i) || created.has(i)) continue; seen.add(i);
        if (round.board[i].candy.special) expandSpecial(i, clear, queue, orbTargets.get(i));
      }
      for (const i of clear) {
        const cell = round.board[i]; if (cell.grass) cell.grass = false; if (cell.crate) cell.crate--;
        if (created.has(i)) { const power = created.get(i); cell.candy.special = power.type; cell.candy.axis = power.axis; cell.candy.wild = power.type === "orb"; }
        else cell.candy = null;
      }
      updateUI(); await wait(120);
      if (!goals().grass && !goals().crate) break;
      dropCandies(); updateUI(); await wait(130); pendingGroups = groupsOn(round.board); pending = new Set(); orbTargets = new Map();
    }
    round.busy = false; selected = null; updateUI(); const g = goals();
    if (!g.grass && !g.crate) finishWin(); else if (round.moves <= 0) finishLoss();
    else if (!hasMove(round.board)) { shuffle(false); showToast("No moves left — the board has been refreshed!"); }
    save();
  }
  function dropCandies() {
    for (let c = 0; c < SIZE; c++) {
      const stack = []; for (let r = SIZE - 1; r >= 0; r--) { const t = round.board[r * SIZE + c].candy; if (t) stack.push(t); }
      for (let r = SIZE - 1; r >= 0; r--) round.board[r * SIZE + c].candy = stack[SIZE - 1 - r] || candy();
    }
  }
  function adjacent(a, b) { return neighbors(a).includes(b); }
  function bump(index) { const el = boardView.children[index]; if (!el) return; el.classList.add("shake"); window.setTimeout(() => el.classList.remove("shake"), 260); }
  async function swap(aIndex, bIndex) {
    if (round.busy || round.status !== "playing" || state.lives < 1) return;
    const a = round.board[aIndex].candy, b = round.board[bIndex].candy;
    round.board[aIndex].candy = b; round.board[bIndex].candy = a;
    const matches = groupsOn(round.board), power = Boolean(a.special || b.special);
    if (!matches.length && !power) { round.board[aIndex].candy = a; round.board[bIndex].candy = b; selected = null; updateUI(); bump(bIndex); showToast("Try a swap that makes a match."); return; }
    round.moves--; const direct = new Set(), orbs = new Map();
    if (a.special) { direct.add(aIndex); direct.add(bIndex); if (a.special === "orb") orbs.set(bIndex, b.color); }
    if (b.special) { direct.add(aIndex); direct.add(bIndex); if (b.special === "orb") orbs.set(aIndex, a.color); }
    await settle(matches, bIndex, direct, orbs);
  }
  function tapCell(i) {
    if (round.busy || round.status !== "playing") return;
    if (hammerMode) { useHammer(i); return; }
    if (selected === null) { selected = i; updateUI(); return; }
    if (selected === i) { selected = null; updateUI(); return; }
    if (adjacent(selected, i)) { const first = selected; swap(first, i); return; }
    selected = i; updateUI();
  }
  async function useHammer(i) { if (!round.hammer || round.busy) return; round.hammer--; await settle([], null, new Set([i]), new Map()); showToast("Hammer used!"); }
  function shuffle(useBooster) {
    if (useBooster && (!round.shuffle || round.status !== "playing")) return;
    if (useBooster) round.shuffle--;
    const candies = round.board.map((cell) => Object.assign({}, cell.candy));
    for (let attempt = 0; attempt < 120; attempt++) {
      for (let i = candies.length - 1; i > 0; i--) { const j = rand(i + 1); [candies[i], candies[j]] = [candies[j], candies[i]]; }
      round.board.forEach((cell, i) => { cell.candy = Object.assign({}, candies[i]); });
      if (!groupsOn(round.board).length && hasMove(round.board)) break;
    }
    selected = null; updateUI(); if (useBooster) showToast("The board has been reshuffled.");
  }
  function loseLife() { if (state.lives > 0) { state.lives--; if (state.lives === 4) state.lifeStamp = Date.now(); } }
  function finishWin() {
    if (round.status !== "playing") return; round.status = "won"; state.stars++; const bonus = 40 + Math.max(0, round.moves) * 4;
    state.coins += bonus; state.wins++; state.eventPoints++; state.teamWins++; state.level = round.level + 1; updateUI();
    showModal({ title: "Level cleared!", copy: "King Robert is cheering! You earned 1 star and " + bonus + " coins. Your remaining moves became a royal bonus.", art: "♛", eyebrow: "VICTORY", actions: [{ label: "Continue to Level " + state.level, style: "primary", run: nextLevel }] });
  }
  function finishLoss() {
    if (round.status !== "playing") return; round.status = "lost"; loseLife(); updateUI();
    showModal({ title: "So close!", copy: state.lives ? "One life has been used. Give the board another try when you're ready." : "One life has been used. A new life returns after the recovery timer, or your team can send a gift.", art: "♥", eyebrow: "LEVEL ENDED", actions: [
      { label: "Try again", style: "primary", disabled: !state.lives, run: () => { round = makeRound(round.level); state.round = round; updateUI(); } },
      { label: "Keep my progress", style: "secondary", run: () => showToast("Your castle and rewards are saved.") }
    ] });
  }
  function nextLevel() { if (state.lives < 1) { showToast("You need a life to start a level."); return; } round = makeRound(state.level); state.round = round; updateUI(); }
  function restartLevel() {
    if (round.status !== "playing") return;
    showModal({ title: "Restart this level?", copy: "Your current move count and board progress will reset. Starting over uses one life.", art: "↺", actions: [
      { label: "Restart · use 1 life", style: "primary", disabled: !state.lives, run: () => { loseLife(); round = makeRound(round.level); state.round = round; updateUI(); } },
      { label: "Keep playing", style: "secondary" }
    ] });
  }
  function decorate() {
    if (state.roomIndex >= ROOMS.length) { showModal({ title: "Castle complete!", copy: "You've restored every room in this castle showcase. Keep matching to collect coins and crowns.", art: "♔", actions: [{ label: "Back to the board", style: "primary" }] }); return; }
    const room = ROOMS[state.roomIndex], task = room.tasks[state.roomTask], cost = state.roomTask === 3 ? 2 : 1;
    showModal({ title: task, copy: "Spend " + cost + " star" + (cost === 1 ? "" : "s") + " to restore this part of " + room.name.toLowerCase() + ". Win levels to earn more stars.", art: "✦", eyebrow: "CASTLE TASK", actions: [
      { label: "Restore · " + cost + " ★", style: "primary", disabled: state.stars < cost, run: () => { state.stars -= cost; state.roomTask++; if (state.roomTask >= room.tasks.length) { state.roomIndex++; state.roomTask = 0; state.completedRooms++; } updateUI(); showToast("A little more of the castle shines!"); } },
      { label: "Maybe later", style: "secondary" }
    ] });
  }
  function events() {
    const left = Math.max(0, 5 - state.eventPoints);
    showModal({ title: "King's Cup", copy: left ? "Win " + left + " more level" + (left === 1 ? "" : "s") + " to finish this prototype event. Each victory adds a crown. Live events and leaderboards run online in the original game." : "You've reached the five-crown goal in this local demo. The original game includes rotating competitions such as King's Cup, Sky Race, Team Battle, and Lightning Rush.", art: "♛", eyebrow: "LIMITED TIME EVENT", actions: [{ label: "Back to the board", style: "primary" }] });
  }
  function askTeam() {
    const today = new Date().toISOString().slice(0, 10);
    if (state.teamLifeDay === today) { showToast("Your team has already sent a life today."); return; }
    state.teamLifeDay = today;
    if (state.lives < 5) { state.lives++; if (state.lives === 5) state.lifeStamp = Date.now(); updateUI(); showModal({ title: "A life from your team!", copy: "Your Royal Friends sent a heart. Team life sharing is simulated locally in this prototype.", art: "✉", actions: [{ label: "Back to the board", style: "primary" }] }); }
    else { updateUI(); showModal({ title: "Your team is ready", copy: "Your lives are already full. Royal Friends can share a heart when you need one; team activity is simulated locally here.", art: "♕", actions: [{ label: "Wonderful", style: "primary" }] }); }
  }
  function teamDetails() { showModal({ title: "Royal Friends", copy: "Your local team has won " + state.teamWins + " demo battles. In the live game, teams compete, compare progress, and exchange lives. No other players are connected to this prototype.", art: "♕", eyebrow: "TEAM BATTLE", actions: [{ label: "Ask for a life", style: "primary", run: askTeam }, { label: "Back to the board", style: "secondary" }] }); }
  function settings() {
    showModal({ title: "Game settings", copy: "Your progress saves in this browser. You've cleared " + state.wins + " levels and restored " + state.completedRooms + " castle rooms. This original-art demo runs offline and has no account or purchase flow.", art: "⚙", actions: [
      { label: "Reset local progress", style: "secondary", run: () => showModal({ title: "Start the demo again?", copy: "This clears saved coins, stars, castle tasks, and the current level from this browser.", art: "↺", actions: [
        { label: "Clear saved progress", style: "primary", run: () => { localStorage.removeItem(KEY); state = freshState(); state.round = makeRound(1); round = state.round; updateUI(); showToast("Local progress reset."); } },
        { label: "Cancel", style: "secondary" }
      ] }) },
      { label: "Back to the board", style: "primary" }
    ] });
  }
  function buyLife() {
    if (state.lives >= 5) { showToast("Your lives are already full."); return; }
    if (state.coins < 50) { showToast("You need 50 coins for a demo life refill."); return; }
    state.coins -= 50; state.lives++; if (state.lives === 5) state.lifeStamp = Date.now(); updateUI(); showToast("One life restored for 50 coins.");
  }
  function daily() {
    const today = new Date().toISOString().slice(0, 10); if (state.dailyClaimedDay === today) { showToast("Come back tomorrow for another daily gift."); return; }
    state.dailyClaimedDay = today; state.coins += 50; updateUI(); showModal({ title: "A royal welcome!", copy: "You collected 50 coins. This daily reward is stored locally in this browser.", art: "✧", eyebrow: "DAILY REWARD", actions: [{ label: "Enjoy!", style: "primary" }] });
  }
  function useExtra() { if (!round.extra || round.status !== "playing") return; round.extra--; round.moves += 5; updateUI(); showToast("Five extra moves added."); }
  $("#hammer").addEventListener("click", () => { if (!round.hammer || round.status !== "playing") return; hammerMode = !hammerMode; selected = null; updateUI(); });
  $("#shuffle").addEventListener("click", () => shuffle(true)); $("#extra-move").addEventListener("click", useExtra); $("#restart-level").addEventListener("click", restartLevel);
  $("#decorate-open").addEventListener("click", decorate); $("#stars-plus").addEventListener("click", decorate); $("#event-open").addEventListener("click", events); $("#event-details").addEventListener("click", events);
  $("#team-open").addEventListener("click", teamDetails); $("#request-life").addEventListener("click", askTeam); $("#settings-open").addEventListener("click", settings);
  $("#daily-claim").addEventListener("click", daily); $("#coins-plus").addEventListener("click", daily); $("#lives-plus").addEventListener("click", buyLife);
  $("#modal-close").addEventListener("click", closeModal); modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !modal.hidden) closeModal(); });
  updateLives(); updateUI(); window.setInterval(updateLives, 30000);
  if (round.status === "won") showModal({ title: "Level cleared!", copy: "Your victory is saved. Continue to the next royal challenge when you're ready.", art: "♛", eyebrow: "VICTORY", actions: [{ label: "Continue to Level " + state.level, style: "primary", run: nextLevel }] });
  else if (round.status === "lost") showModal({ title: "So close!", copy: "Your last level is saved. Try again when a life is available.", art: "♥", eyebrow: "LEVEL ENDED", actions: [{ label: "Try again", style: "primary", disabled: !state.lives, run: () => { round = makeRound(round.level); state.round = round; updateUI(); } }] });
})();
