(() => {
  'use strict';

  const SIZE = 8;
  const CELLS = SIZE * SIZE;
  const COLORS = ['red', 'blue', 'yellow', 'green', 'purple'];
  const COLOR_NAMES = { red: 'coral', blue: 'sky blue', yellow: 'sunshine', green: 'leaf green', purple: 'berry purple' };
  const SAVE_KEY = 'toon-blast-bubble-bay-local-v1';
  const CRATE_SPOTS = [10, 13, 18, 21, 42, 45, 50, 53, 26, 29, 34, 37, 4];
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  let toastTimer = 0, hintTimer = 0, selectedBooster = null, audioContext = null;
  let state = loadState();
  const el = { board: $('#board'), message: $('#board-message'), modal: $('#modal'), title: $('#modal-title'), kicker: $('#modal-kicker'), body: $('#modal-body'), actions: $('#modal-actions'), art: $('#modal-art'), toast: $('#toast') };

  function randColor() { return COLORS[Math.floor(Math.random() * COLORS.length)]; }
  function clampInt(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : fallback;
  }
  function objectivesFor(level) {
    const step = Math.floor((level - 1) / 3);
    return { crates: Math.min(13, 8 + step), stars: Math.min(10, 6 + Math.floor(step / 2)), moves: Math.max(18, 24 - step) };
  }
  function makeLevel(level) {
    const goals = objectivesFor(level);
    const board = Array.from({ length: CELLS }, (_, i) => CRATE_SPOTS.slice(0, goals.crates).includes(i)
      ? { kind: 'crate', hp: level >= 4 && i % 2 === 0 ? 2 : 1 }
      : { kind: 'cube', color: randColor(), star: false });
    const pool = board.map((cell, i) => cell.kind === 'cube' ? i : -1).filter((i) => i >= 0);
    for (let i = pool.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    pool.slice(0, 18).forEach((i) => { board[i].star = true; });
    const game = { board, moves: goals.moves, startMoves: goals.moves, cratesLeft: goals.crates, cratesTotal: goals.crates, starsLeft: goals.stars, starsTotal: goals.stars, status: 'playing', score: 0, lastStars: 0, popped: 0 };
    ensurePlayable(game);
    return game;
  }
  function defaultState() {
    return { level: 1, coins: 120, lives: 5, totalStars: 0, wins: 0, totalPopped: 0, teamGiftClaimed: false, soundOn: false, boosters: { hammer: 3, glove: 2, anvil: 2 }, game: makeLevel(1) };
  }
  function normalizeGame(value, level) {
    if (!value || !Array.isArray(value.board) || value.board.length !== CELLS) return makeLevel(level);
    const board = value.board.map((cell) => {
      if (cell === null) return null;
      if (cell && cell.kind === 'crate') return { kind: 'crate', hp: cell.hp === 2 ? 2 : 1 };
      if (cell && cell.kind === 'cube' && COLORS.includes(cell.color)) return { kind: 'cube', color: cell.color, star: !!cell.star };
      if (cell && cell.kind === 'special' && ['rocket', 'bomb', 'disco'].includes(cell.special) && COLORS.includes(cell.color)) return { kind: 'special', special: cell.special, color: cell.color, orientation: cell.orientation === 'column' ? 'column' : 'row', star: !!cell.star };
      return { kind: 'cube', color: randColor(), star: false };
    });
    const goals = objectivesFor(level);
    return { board, moves: clampInt(value.moves, 0, 40, goals.moves), startMoves: clampInt(value.startMoves, goals.moves, 40, goals.moves), cratesLeft: clampInt(value.cratesLeft, 0, 20, goals.crates), cratesTotal: clampInt(value.cratesTotal, 1, 20, goals.crates), starsLeft: clampInt(value.starsLeft, 0, 20, goals.stars), starsTotal: clampInt(value.starsTotal, 1, 20, goals.stars), status: ['playing', 'won', 'lost'].includes(value.status) ? value.status : 'playing', score: clampInt(value.score, 0, 9999999, 0), lastStars: clampInt(value.lastStars, 0, 3, 0), popped: clampInt(value.popped, 0, 9999999, 0) };
  }
  function loadState() {
    const fresh = defaultState();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return fresh;
      fresh.level = clampInt(saved.level, 1, 99999, 1); fresh.coins = clampInt(saved.coins, 0, 999999, 120); fresh.lives = clampInt(saved.lives, 0, 5, 5);
      fresh.totalStars = clampInt(saved.totalStars, 0, 999999, 0); fresh.wins = clampInt(saved.wins, 0, 999999, 0); fresh.totalPopped = clampInt(saved.totalPopped, 0, 9999999, 0);
      fresh.teamGiftClaimed = !!saved.teamGiftClaimed; fresh.soundOn = !!saved.soundOn;
      const b = saved.boosters || {}; fresh.boosters = { hammer: clampInt(b.hammer, 0, 9, 3), glove: clampInt(b.glove, 0, 9, 2), anvil: clampInt(b.anvil, 0, 9, 2) };
      fresh.game = normalizeGame(saved.game, fresh.level);
      return fresh;
    } catch { return fresh; }
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Storage is optional. */ } }
  function neighbors(i) {
    const r = Math.floor(i / SIZE), c = i % SIZE, out = [];
    if (r > 0) out.push(i - SIZE); if (r < SIZE - 1) out.push(i + SIZE); if (c > 0) out.push(i - 1); if (c < SIZE - 1) out.push(i + 1);
    return out;
  }
  function groupAt(start, game = state.game) {
    const first = game.board[start]; if (!first || first.kind !== 'cube') return [];
    const seen = new Set([start]), queue = [start];
    while (queue.length) {
      const i = queue.pop();
      neighbors(i).forEach((j) => { const cell = game.board[j]; if (!seen.has(j) && cell && cell.kind === 'cube' && cell.color === first.color) { seen.add(j); queue.push(j); } });
    }
    return [...seen];
  }
  function anyMove(game = state.game) {
    for (let i = 0; i < CELLS; i += 1) { const cell = game.board[i]; if (cell && (cell.kind === 'special' || (cell.kind === 'cube' && groupAt(i, game).length >= 2))) return i; }
    return -1;
  }
  function ensurePlayable(game = state.game) {
    if (anyMove(game) >= 0) return;
    for (let i = 0; i < CELLS; i += 1) if (game.board[i] && game.board[i].kind === 'cube') {
      const j = neighbors(i).find((n) => game.board[n] && game.board[n].kind === 'cube');
      if (j !== undefined) { game.board[j].color = game.board[i].color; return; }
    }
  }
  function toast(message) {
    el.toast.textContent = message; el.toast.classList.add('show'); window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.toast.classList.remove('show'), 1800);
  }
  function playSound(size) {
    if (!state.soundOn) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
      audioContext ||= new Ctor(); const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = 'sine'; osc.frequency.value = Math.min(930, 420 + size * 20); gain.gain.setValueAtTime(.045, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .13);
      osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + .14);
    } catch { /* Audio is optional. */ }
  }
  function renderBoard() {
    const fragment = document.createDocumentFragment();
    state.game.board.forEach((cell, index) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'tile'; button.dataset.index = String(index); button.setAttribute('role', 'gridcell');
      if (!cell) { button.classList.add('empty'); button.disabled = true; button.tabIndex = -1; button.setAttribute('aria-hidden', 'true'); }
      else if (cell.kind === 'crate') { button.classList.add('crate'); if (cell.hp > 1) button.classList.add('crate-damaged'); button.setAttribute('aria-label', 'Wooden crate, ' + cell.hp + (cell.hp === 1 ? ' hit remaining' : ' hits remaining')); button.innerHTML = '<span class="crate-glyph">' + (cell.hp > 1 ? '▩' : '▧') + '</span>'; }
      else if (cell.kind === 'special') { button.classList.add('special', cell.special); const glyph = cell.special === 'rocket' ? (cell.orientation === 'row' ? '➤' : '⬆') : cell.special === 'bomb' ? '✹' : '✦'; const name = cell.special === 'disco' ? 'Disco star' : cell.special === 'bomb' ? 'Pop bomb' : 'Rocket'; button.setAttribute('aria-label', name + (cell.star ? ', with a star' : '')); button.innerHTML = '<span class="special-symbol">' + glyph + '</span>' + (cell.star ? '<span class="tile-star">★</span>' : ''); }
      else { button.classList.add('cube-' + cell.color); button.setAttribute('aria-label', COLOR_NAMES[cell.color] + ' cube' + (cell.star ? ', star token' : '')); button.innerHTML = '<span class="tile-face"></span>' + (cell.star ? '<span class="tile-star">★</span>' : ''); }
      if (state.game.status !== 'playing') button.disabled = true;
      if (selectedBooster && cell) button.classList.add('targeting');
      fragment.appendChild(button);
    });
    el.board.replaceChildren(fragment);
  }
  function boosterName(kind) { return ({ hammer: 'hammer', glove: 'row blast', anvil: 'column blast' })[kind] || 'booster'; }
  function render() {
    const game = state.game;
    $('#level-heading').textContent = 'Level ' + state.level; $('#level-number').textContent = 'LEVEL ' + state.level;
    $('#coin-count').textContent = state.coins; $('#lives-count').textContent = state.lives; $('#lives-button').setAttribute('aria-label', 'Lives: ' + state.lives + ' of 5');
    $('#moves-count').textContent = game.moves; $('#crate-goal').textContent = game.cratesLeft; $('#star-goal').textContent = game.starsLeft;
    $('#hammer-count').textContent = state.boosters.hammer; $('#glove-count').textContent = state.boosters.glove; $('#anvil-count').textContent = state.boosters.anvil;
    $$('.booster-button').forEach((button) => { const kind = button.dataset.booster; button.classList.toggle('selected', selectedBooster === kind); button.disabled = game.status !== 'playing' || state.boosters[kind] < 1; button.setAttribute('aria-pressed', String(selectedBooster === kind)); });
    const episode = Math.floor(state.totalStars / 12) + 1, stars = state.totalStars % 12;
    $('#episode-stars-text').textContent = stars + ' / 12'; $('#episode-stars-progress').style.width = (stars / 12 * 100) + '%';
    $('.episode-ribbon').textContent = 'EPISODE ' + String(episode).padStart(2, '0') + ' · BUBBLE BAY';
    $('#team-progress').textContent = state.teamGiftClaimed ? '3 friends · gift claimed' : '3 friends · 2 lives shared today';
    $('#restart-button').textContent = game.status === 'playing' ? '↻ Restart level' : '↻ Play this level';
    if (game.status === 'playing' && selectedBooster) el.message.textContent = 'Choose a cube or crate for the ' + boosterName(selectedBooster) + '.';
    renderBoard();
  }
  function showModal(config) {
    el.kicker.textContent = config.kicker || 'BUBBLE BAY'; el.title.textContent = config.title; el.art.textContent = config.art || '✦'; el.body.innerHTML = config.body || '';
    el.actions.replaceChildren(...(config.actions || []).map((item) => { const button = document.createElement('button'); button.className = 'modal-action' + (item.secondary ? ' secondary' : ''); button.textContent = item.label; button.dataset.modalAction = item.action; button.disabled = !!item.disabled; return button; }));
    el.modal.hidden = false; $('#modal-close').focus();
  }
  function closeModal() { el.modal.hidden = true; }
  function helpModal() {
    showModal({ kicker: 'HOW TO PLAY', title: 'Pop, plan, and power up', art: '💥', body: '<p>Tap a connected group of two or more matching cubes. Groups of 5, 7, and 9 can make a rocket, bomb, or disco star.</p><p>Cubes carry star tokens, and clearing cubes next to wooden crates chips them. Finish both goals before moves run out.</p><p>Choose a booster, then tap the board to aim it. Boosters use one move in this demo.</p>', actions: [{ label: 'Got it!', action: 'close' }] });
  }
  function teamModal() {
    const giftLabel = state.teamGiftClaimed ? 'Team gift already collected' : state.lives < 5 ? 'Ask pals for one life' : 'Collect a team thank-you';
    showModal({ kicker: 'BUBBLE PALS', title: 'Your team is cheering', art: '♧', body: '<p><b>Bubble Pals</b> has 3 friendly players. Teammates can share lives and cheer each other through tricky levels.</p><p>This local demo keeps team activity on this device; no other players are connected.</p>', actions: [{ label: giftLabel, action: 'team-gift', disabled: state.teamGiftClaimed }, { label: 'Close', action: 'close', secondary: true }] });
  }
  function shopModal() {
    showModal({ kicker: 'LOCAL DEMO SHOP', title: 'A few extra tools', art: '✦', body: '<p>You have <b>' + state.coins + ' coins</b>. This prototype uses coins earned in play; it does not connect to billing or show ads.</p><p>Trade 40 coins for a hammer, or 60 coins for five extra moves.</p>', actions: [{ label: 'Hammer · 40 coins', action: 'buy-hammer', disabled: state.coins < 40 }, { label: 'Extra moves · 60 coins', action: 'buy-moves', disabled: state.coins < 60 || state.game.status !== 'playing' }, { label: 'Close', action: 'close', secondary: true }] });
  }
  function eventsModal() {
    const remaining = 20 - (state.totalPopped % 20);
    showModal({ kicker: 'BUBBLE BAY EVENT', title: 'The Star Sprinkle', art: '🌟', body: '<p>Pop ' + remaining + ' more cubes in this local event to fill the sprinkle meter.</p><p>Levels clear cubes and award stars; this demo previews the event loop without a live event service.</p>', actions: [{ label: 'Back to the puzzle', action: 'close' }] });
  }
  function checkOutcome() {
    const game = state.game;
    if (game.cratesLeft <= 0 && game.starsLeft <= 0) {
      game.status = 'won'; game.lastStars = game.moves >= 15 ? 3 : game.moves >= 8 ? 2 : 1; state.totalStars += game.lastStars; state.wins += 1;
      const reward = 20 + game.lastStars * 10; state.coins += reward; selectedBooster = null; save(); render();
      showModal({ kicker: 'LEVEL COMPLETE', title: 'That was a super pop!', art: '🏆', body: '<p>You cleared the crates and collected every star with <b>' + game.moves + '</b> moves left.</p><p>Episode stars: <b>+' + game.lastStars + ' ★</b> · Coins: <b>+' + reward + ' ✦</b></p>', actions: [{ label: 'Next level · ' + (state.level + 1), action: 'next-level' }] }); return true;
    }
    if (game.moves <= 0) {
      game.moves = 0; game.status = 'lost'; state.lives = Math.max(0, state.lives - 1); selectedBooster = null; save(); render();
      showModal({ kicker: 'OUT OF MOVES', title: 'One more try?', art: '🧩', body: '<p>' + game.cratesLeft + ' crate' + (game.cratesLeft === 1 ? '' : 's') + ' and ' + game.starsLeft + ' star' + (game.starsLeft === 1 ? '' : 's') + ' left. Your level progress is saved on this device.</p><p>Lives in this demo: <b>' + state.lives + ' / 5</b>.</p>', actions: [{ label: 'Try this level again', action: 'retry-level' }, { label: 'Continue · 5 moves · 60 coins', action: 'continue-level', disabled: state.coins < 60 }, { label: 'Close', action: 'close', secondary: true }] }); return true;
    }
    return false;
  }
  function collect(cell) { if (cell && cell.star && state.game.starsLeft > 0) { state.game.starsLeft -= 1; cell.star = false; } }
  function hitCrates(clearSet) {
    const hits = new Set(); clearSet.forEach((i) => neighbors(i).forEach((n) => { if (state.game.board[n] && state.game.board[n].kind === 'crate') hits.add(n); }));
    hits.forEach((i) => { const crate = state.game.board[i]; if (!crate || crate.kind !== 'crate') return; crate.hp -= 1; if (crate.hp <= 0) { state.game.board[i] = null; state.game.cratesLeft = Math.max(0, state.game.cratesLeft - 1); state.game.score += 100; } });
  }
  function clearCells(indices) {
    const set = new Set(indices.filter((i) => state.game.board[i] && state.game.board[i].kind !== 'crate'));
    set.forEach((i) => { const cell = state.game.board[i]; collect(cell); state.game.score += 10; state.game.popped += 1; state.totalPopped += 1; state.game.board[i] = null; });
    hitCrates(set); return set.size;
  }
  function gravity() {
    for (let col = 0; col < SIZE; col += 1) {
      let bottom = SIZE - 1;
      while (bottom >= 0) {
        if (state.game.board[bottom * SIZE + col] && state.game.board[bottom * SIZE + col].kind === 'crate') { bottom -= 1; continue; }
        let separator = bottom; while (separator >= 0 && !(state.game.board[separator * SIZE + col] && state.game.board[separator * SIZE + col].kind === 'crate')) separator -= 1;
        const top = separator + 1, tiles = [];
        for (let row = bottom; row >= top; row -= 1) { const cell = state.game.board[row * SIZE + col]; if (cell) tiles.push(cell); }
        for (let row = bottom; row >= top; row -= 1) state.game.board[row * SIZE + col] = tiles[bottom - row] || null;
        for (let row = top; row <= bottom; row += 1) { const i = row * SIZE + col; if (!state.game.board[i]) state.game.board[i] = { kind: 'cube', color: randColor(), star: state.game.starsLeft > 0 && Math.random() < .18 }; }
        bottom = separator - 1;
      }
    }
    ensurePlayable(state.game);
  }
  function finishAction(cleared, note) {
    state.game.moves = Math.max(0, state.game.moves - 1); gravity(); playSound(cleared); selectedBooster = null;
    if (note) el.message.textContent = note;
    if (!checkOutcome()) { save(); render(); if (anyMove() < 0) toast('A little cube shuffle made a new group.'); }
  }
  function popGroup(index) {
    const group = groupAt(index); if (group.length < 2) { toast('Tap a group of two or more matching cubes.'); return; }
    const anchor = state.game.board[index], special = group.length >= 9 ? 'disco' : group.length >= 7 ? 'bomb' : group.length >= 5 ? 'rocket' : null;
    const clearing = special ? group.filter((i) => i !== index) : group; const cleared = clearCells(clearing);
    if (special) {
      const rowCount = group.filter((i) => Math.floor(i / SIZE) === Math.floor(index / SIZE)).length, colCount = group.filter((i) => i % SIZE === index % SIZE).length;
      state.game.board[index] = { kind: 'special', special, color: anchor.color, orientation: rowCount >= colCount ? 'row' : 'column', star: !!anchor.star };
      el.message.textContent = (special === 'rocket' ? 'Rocket' : special === 'bomb' ? 'Pop bomb' : 'Disco star') + ' ready — tap it to blast!'; toast((special === 'rocket' ? 'Rocket' : special === 'bomb' ? 'Pop bomb' : 'Disco star') + ' made!');
    } else { el.message.textContent = group.length + ' cubes popped!'; toast(group.length + ' cubes popped!'); }
    finishAction(cleared, el.message.textContent);
  }
  function specialTargets(index, cell) {
    const row = Math.floor(index / SIZE), col = index % SIZE;
    if (cell.special === 'rocket') return Array.from({ length: SIZE }, (_, n) => cell.orientation === 'column' ? n * SIZE + col : row * SIZE + n);
    if (cell.special === 'bomb') { const out = []; for (let r = Math.max(0, row - 1); r <= Math.min(SIZE - 1, row + 1); r += 1) for (let c = Math.max(0, col - 1); c <= Math.min(SIZE - 1, col + 1); c += 1) out.push(r * SIZE + c); return out; }
    return state.game.board.map((other, i) => other && other.kind !== 'crate' && other.color === cell.color ? i : -1).filter((i) => i >= 0);
  }
  function activateSpecial(index) {
    const queue = [index], seen = new Set(), clear = new Set();
    while (queue.length) { const i = queue.pop(); if (seen.has(i)) continue; seen.add(i); const cell = state.game.board[i]; if (!cell || cell.kind === 'crate') continue; clear.add(i); if (cell.kind === 'special') specialTargets(i, cell).forEach((j) => { if (!seen.has(j)) queue.push(j); }); }
    const name = state.game.board[index].special; const cleared = clearCells([...clear]);
    finishAction(cleared, (name === 'disco' ? 'Disco star' : name === 'bomb' ? 'Pop bomb' : 'Rocket') + ' blast!'); toast('Special cube blast!');
  }
  function useBooster(kind, index) {
    const game = state.game, target = game.board[index];
    if (!target) { toast('Choose a cube or crate to aim at.'); return; }
    if (state.boosters[kind] < 1) { toast('You are out of that booster.'); selectedBooster = null; render(); return; }
    state.boosters[kind] -= 1; let cleared = 0;
    if (kind === 'hammer') {
      if (target.kind === 'crate') { target.hp -= 1; if (target.hp <= 0) { game.board[index] = null; game.cratesLeft = Math.max(0, game.cratesLeft - 1); } }
      else cleared = clearCells([index]);
    } else {
      const row = Math.floor(index / SIZE), col = index % SIZE;
      const targets = Array.from({ length: SIZE }, (_, n) => kind === 'glove' ? row * SIZE + n : n * SIZE + col);
      cleared = clearCells(targets);
    }
    finishAction(cleared || 1, kind === 'hammer' ? 'Hammer bonk!' : kind === 'glove' ? 'Row blast!' : 'Column blast!');
  }
  function onTile(index) {
    if (state.game.status !== 'playing') return;
    if (selectedBooster) { useBooster(selectedBooster, index); return; }
    const cell = state.game.board[index]; if (!cell) return;
    if (cell.kind === 'crate') { toast('Pop a cube next to a crate to break it.'); return; }
    if (cell.kind === 'special') { activateSpecial(index); return; }
    popGroup(index);
  }
  function hint() {
    window.clearTimeout(hintTimer); $$('.hinted', el.board).forEach((node) => node.classList.remove('hinted'));
    const i = anyMove(); if (i < 0) return; const cell = state.game.board[i], group = cell.kind === 'cube' ? groupAt(i) : [i];
    group.forEach((n) => $('.tile[data-index="' + n + '"]', el.board)?.classList.add('hinted'));
    el.message.textContent = cell.kind === 'special' ? 'Tap a special cube to activate it.' : 'Here is a group of ' + group.length + ' matching cubes.';
    hintTimer = window.setTimeout(() => $$('.hinted', el.board).forEach((node) => node.classList.remove('hinted')), 1500);
  }
  function restart() { closeModal(); selectedBooster = null; state.game = makeLevel(state.level); save(); render(); el.message.textContent = 'A fresh board! Find a group of two or more.'; }
  function nextLevel() { closeModal(); state.level += 1; selectedBooster = null; state.game = makeLevel(state.level); save(); render(); el.message.textContent = 'Level ' + state.level + ': collect stars and clear the crates.'; toast('A new puzzle is ready!'); }
  function handleAction(name) {
    if (name === 'close') closeModal();
    else if (name === 'next-level') nextLevel();
    else if (name === 'retry-level') restart();
    else if (name === 'continue-level') { if (state.coins < 60) return; state.coins -= 60; state.game.status = 'playing'; state.game.moves = 5; closeModal(); save(); render(); el.message.textContent = 'Five extra moves — finish those goals!'; }
    else if (name === 'team-gift') { if (state.teamGiftClaimed) return; state.teamGiftClaimed = true; if (state.lives < 5) state.lives += 1; else state.coins += 10; closeModal(); save(); render(); toast(state.lives < 5 ? 'A teammate shared one life!' : 'Your pals sent 10 bonus coins!'); }
    else if (name === 'buy-hammer') { if (state.coins < 40) return; state.coins -= 40; state.boosters.hammer += 1; closeModal(); save(); render(); toast('Hammer added to your booster tray!'); }
    else if (name === 'buy-moves') { if (state.coins < 60 || state.game.status !== 'playing') return; state.coins -= 60; state.game.moves += 5; state.game.startMoves += 5; closeModal(); save(); render(); toast('Five extra moves added!'); }
    else if (name === 'toggle-sound') { state.soundOn = !state.soundOn; save(); closeModal(); toast('Sound ' + (state.soundOn ? 'on.' : 'off.')); }
  }
  function switchPage(page) {
    $$('.nav-item').forEach((button) => button.classList.toggle('selected', button.dataset.page === page));
    if (page === 'teams') teamModal(); else if (page === 'events') eventsModal(); else if (page === 'shop') shopModal(); else { closeModal(); $('#game').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  el.board.addEventListener('click', (event) => { const tile = event.target.closest('.tile[data-index]'); if (tile) onTile(Number(tile.dataset.index)); });
  el.board.addEventListener('pointerover', (event) => {
    if (selectedBooster || state.game.status !== 'playing') return;
    const tile = event.target.closest('.tile[data-index]'); if (!tile) return;
    const i = Number(tile.dataset.index); if (state.game.board[i]?.kind !== 'cube') return;
    const group = groupAt(i); if (group.length >= 2) group.forEach((n) => $('.tile[data-index="' + n + '"]', el.board)?.classList.add('hinted'));
  });
  el.board.addEventListener('pointerout', (event) => { if (!event.relatedTarget || !el.board.contains(event.relatedTarget)) $$('.hinted', el.board).forEach((node) => node.classList.remove('hinted')); });
  $$('.booster-button').forEach((button) => button.addEventListener('click', () => {
    const kind = button.dataset.booster; if (state.game.status !== 'playing' || state.boosters[kind] < 1) return;
    selectedBooster = selectedBooster === kind ? null : kind; render();
    el.message.textContent = selectedBooster ? 'Choose a cube or crate for the ' + boosterName(kind) + '.' : 'Tap a group of two or more matching cubes.';
  }));
  $('#help-button').addEventListener('click', helpModal); $('#hint-button').addEventListener('click', hint); $('#restart-button').addEventListener('click', restart);
  $('#lives-button').addEventListener('click', teamModal); $('#coins-button').addEventListener('click', shopModal); $('#team-button').addEventListener('click', teamModal);
  $('#settings-button').addEventListener('click', () => showModal({ kicker: 'SETTINGS', title: 'Your puzzle settings', art: '⚙', body: '<p>Progress saves in this browser on this device.</p>', actions: [{ label: state.soundOn ? 'Turn sound off' : 'Turn sound on', action: 'toggle-sound' }, { label: 'Close', action: 'close', secondary: true }] }));
  $('#modal-close').addEventListener('click', closeModal); el.modal.addEventListener('click', (event) => { if (event.target === el.modal) closeModal(); });
  el.actions.addEventListener('click', (event) => { const button = event.target.closest('[data-modal-action]'); if (button) handleAction(button.dataset.modalAction); });
  $$('.nav-item').forEach((button) => button.addEventListener('click', () => switchPage(button.dataset.page)));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !el.modal.hidden) closeModal(); });
  render(); save();
  if (state.game.status === 'won') {
    showModal({ kicker: 'LEVEL COMPLETE', title: 'That was a super pop!', art: '🏆', body: '<p>This level is complete. Your stars and coins are saved on this device.</p>', actions: [{ label: 'Next level · ' + (state.level + 1), action: 'next-level' }] });
  } else if (state.game.status === 'lost') {
    showModal({ kicker: 'OUT OF MOVES', title: 'One more try?', art: '🧩', body: '<p>' + state.game.cratesLeft + ' crates and ' + state.game.starsLeft + ' stars were left. Your level progress is saved on this device.</p><p>Lives in this demo: <b>' + state.lives + ' / 5</b>.</p>', actions: [{ label: 'Try this level again', action: 'retry-level' }, { label: 'Continue · 5 moves · 60 coins', action: 'continue-level', disabled: state.coins < 60 }, { label: 'Close', action: 'close', secondary: true }] });
  }
})();
