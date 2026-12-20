(() => {
  'use strict';
  const SAVE_KEY = 'garden-days-local-demo-v1';
  const SIZE = 8;
  const TYPES = [
    { id: 'apple', name: 'apple' },
    { id: 'lemon', name: 'lemon' },
    { id: 'grape', name: 'grapes' },
    { id: 'flower', name: 'flower' },
    { id: 'leaf', name: 'leaf' },
    { id: 'water', name: 'water drop' }
  ];
  const TILE_ART = [
    '<path d="M24 40C13 34 9 25 12 18c3-7 11-7 14-2 5-5 13-4 15 3 2 8-6 16-17 21Z" fill="#e95f5e"/><path d="M25 15c1-6 6-9 12-8-1 6-5 9-12 8Z" fill="#64a768"/><path d="M25 14v-4" stroke="#6b523c" stroke-width="3" stroke-linecap="round"/>',
    '<path d="M10 24c0-9 7-15 14-15s14 6 14 15-7 15-14 15S10 33 10 24Z" fill="#f4c447"/><path d="M15 13 9 8m23 5 6-5M12 22l-5 1m29-1 5 1M17 35l-3 5m17-5 3 5" stroke="#dc9d35" stroke-width="3" stroke-linecap="round"/><path d="M24 12c2-4 6-5 10-4-1 5-4 7-9 7" fill="#6cad67"/>',
    '<circle cx="24" cy="25" r="15" fill="#7658a4"/><circle cx="16" cy="18" r="6" fill="#8b6bb4"/><circle cx="29" cy="15" r="6" fill="#9a79c1"/><circle cx="34" cy="25" r="6" fill="#6b5194"/><circle cx="17" cy="30" r="6" fill="#8c6ab8"/><path d="M24 10c0-5 3-7 7-8" fill="none" stroke="#63a56c" stroke-width="4" stroke-linecap="round"/>',
    '<g fill="#ee90a8"><ellipse cx="24" cy="13" rx="6" ry="11"/><ellipse cx="24" cy="35" rx="6" ry="11"/><ellipse cx="13" cy="24" rx="11" ry="6"/><ellipse cx="35" cy="24" rx="11" ry="6"/><ellipse cx="16" cy="16" rx="6" ry="10" transform="rotate(-45 16 16)"/><ellipse cx="32" cy="16" rx="6" ry="10" transform="rotate(45 32 16)"/><ellipse cx="16" cy="32" rx="6" ry="10" transform="rotate(45 16 32)"/><ellipse cx="32" cy="32" rx="6" ry="10" transform="rotate(-45 32 32)"/></g><circle cx="24" cy="24" r="6" fill="#f4cb62"/>',
    '<path d="M39 9C18 7 8 18 9 37c19 1 30-9 30-28Z" fill="#79b875"/><path d="M11 37 34 13M19 29l-1-9m8 2 1-7m-9 17-8-2" fill="none" stroke="#e4f0ce" stroke-width="2.5" stroke-linecap="round"/>',
    '<path d="M24 5C20 14 10 24 10 32a14 14 0 0 0 28 0C38 24 28 14 24 5Z" fill="#6ebbc9"/><path d="M17 32c1 5 4 7 8 8" fill="none" stroke="#d8f4ef" stroke-width="3" stroke-linecap="round"/>'
  ];
  const $ = selector => document.querySelector(selector);
  let selected = null;
  let toastTimer = 0;
  let state;
  const goalFor = level => Math.min(26, 18 + Math.floor((level - 1) / 3) * 2);
  function randomType() { return Math.floor(Math.random() * TYPES.length); }
  function makeBoard() {
    const board = Array(SIZE * SIZE).fill(null);
    for (let i = 0; i < board.length; i += 1) {
      let type = randomType();
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const col = i % SIZE; const row = Math.floor(i / SIZE);
        const horizontal = col > 1 && board[i - 1] && board[i - 2] && board[i - 1].type === type && board[i - 2].type === type;
        const vertical = row > 1 && board[i - SIZE] && board[i - SIZE * 2] && board[i - SIZE].type === type && board[i - SIZE * 2].type === type;
        if (!horizontal && !vertical) break;
        type = randomType();
      }
      board[i] = { type, special: null };
    }
    return board;
  }
  const freshState = () => ({ level: 1, hearts: 5, coins: 250, stars: 0, restored: false, booster: 1, board: makeBoard(), apples: 0, moves: 20, complete: false });
  function loadState() {
    const base = freshState();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      const number = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Math.floor(Number(value)))) : fallback;
      base.level = number(saved.level, 1, 9999, 1);
      base.hearts = number(saved.hearts, 0, 5, 5);
      base.coins = number(saved.coins, 0, 999999, 250);
      base.stars = number(saved.stars, 0, 999, 0);
      base.restored = saved.restored === true;
      base.booster = number(saved.booster, 0, 99, 1);
      base.apples = number(saved.apples, 0, goalFor(base.level), 0);
      base.moves = number(saved.moves, 0, 99, 20);
      base.complete = saved.complete === true;
      if (Array.isArray(saved.board) && saved.board.length === SIZE * SIZE) {
        base.board = saved.board.map(cell => cell && Number.isInteger(cell.type) && TYPES[cell.type] ? { type: cell.type, special: ['row', 'column', 'burst', 'rainbow'].includes(cell.special) ? cell.special : null } : { type: randomType(), special: null });
      }
    } catch { /* Invalid or unavailable local storage falls back to a fresh level. */ }
    return base;
  }
  state = loadState();
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Storage may be disabled in private browsing. */ } };
  function toast(message) {
    $('#game-message').textContent = message;
    const node = $('#toast'); if (node) { node.textContent = message; node.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('visible'), 2100); }
  }
  function adjacent(a, b) { return Math.abs(a % SIZE - b % SIZE) + Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)) === 1; }
  function findRuns() {
    const runs = [];
    for (let row = 0; row < SIZE; row += 1) {
      let start = 0;
      while (start < SIZE) {
        const type = state.board[row * SIZE + start]?.type; let end = start + 1;
        while (type !== undefined && end < SIZE && state.board[row * SIZE + end]?.type === type) end += 1;
        if (type !== undefined && end - start >= 3) runs.push({ axis: 'row', type, cells: Array.from({ length: end - start }, (_, n) => row * SIZE + start + n) });
        start = end;
      }
    }
    for (let col = 0; col < SIZE; col += 1) {
      let start = 0;
      while (start < SIZE) {
        const type = state.board[start * SIZE + col]?.type; let end = start + 1;
        while (type !== undefined && end < SIZE && state.board[end * SIZE + col]?.type === type) end += 1;
        if (type !== undefined && end - start >= 3) runs.push({ axis: 'column', type, cells: Array.from({ length: end - start }, (_, n) => (start + n) * SIZE + col) });
        start = end;
      }
    }
    return runs;
  }
  function addSpecialArea(index, matched) {
    const cell = state.board[index]; if (!cell || !cell.special) return;
    const row = Math.floor(index / SIZE); const col = index % SIZE;
    if (cell.special === 'row' || cell.special === 'burst' || cell.special === 'rainbow') {
      for (let x = 0; x < SIZE; x += 1) matched.add(row * SIZE + x);
    }
    if (cell.special === 'column' || cell.special === 'burst') {
      for (let y = 0; y < SIZE; y += 1) matched.add(y * SIZE + col);
    }
    if (cell.special === 'rainbow') {
      for (let i = 0; i < state.board.length; i += 1) if (state.board[i]?.type === TYPES.findIndex(type => type.id === 'apple')) matched.add(i);
    }
  }
  function resolveMatches(anchor) {
    let clearedApples = 0;
    let runs = findRuns();
    if (!runs.length && ![state.board[anchor[0]]?.special, state.board[anchor[1]]?.special].some(Boolean)) return false;
    for (let chain = 0; chain < 8; chain += 1) {
      runs = findRuns();
      const matched = new Set(runs.flatMap(run => run.cells));
      for (const index of [...matched]) addSpecialArea(index, matched);
      for (const index of anchor) if (state.board[index]?.special) addSpecialArea(index, matched);
      if (!matched.size) break;
      let created = null;
      const largeRun = runs.filter(run => run.cells.length >= 4).sort((a, b) => b.cells.length - a.cells.length)[0];
      if (largeRun && chain === 0) {
        const keep = largeRun.cells.includes(anchor[1]) ? anchor[1] : largeRun.cells[Math.floor(largeRun.cells.length / 2)];
        const special = largeRun.cells.length >= 5 ? 'rainbow' : largeRun.axis;
        created = { index: keep, special };
        matched.delete(keep);
      }
      for (const index of matched) {
        const cell = state.board[index];
        if (cell && cell.type === 0) clearedApples += 1;
        state.board[index] = null;
      }
      if (created) state.board[created.index] = { type: 2, special: created.special };
      dropAndFill();
    }
    if (clearedApples) state.apples = Math.min(goalFor(state.level), state.apples + clearedApples);
    return true;
  }
  function dropAndFill() {
    for (let col = 0; col < SIZE; col += 1) {
      let write = SIZE - 1;
      for (let row = SIZE - 1; row >= 0; row -= 1) {
        const index = row * SIZE + col;
        if (state.board[index]) { const cell = state.board[index]; state.board[index] = null; state.board[write * SIZE + col] = cell; write -= 1; }
      }
      for (let row = write; row >= 0; row -= 1) state.board[row * SIZE + col] = { type: randomType(), special: null };
    }
  }
  function renderBoard() {
    const board = $('#board'); board.replaceChildren();
    state.board.forEach((cell, index) => {
      const type = TYPES[cell.type]; const tile = document.createElement('button');
      tile.type = 'button'; tile.className = 'tile ' + type.id + (cell.special ? ' special' : '');
      tile.dataset.index = String(index); tile.setAttribute('aria-label', type.name + (cell.special ? ', ' + cell.special + ' power-up' : '') + ', row ' + (Math.floor(index / SIZE) + 1) + ', column ' + (index % SIZE + 1));
      tile.setAttribute('aria-pressed', String(selected === index));
      tile.innerHTML = '<svg class="tile-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + TILE_ART[cell.type] + '</svg>';
      tile.disabled = state.complete;
      tile.addEventListener('click', () => chooseTile(index));
      tile.addEventListener('keydown', event => {
        const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE };
        if (!(event.key in offsets)) return;
        const next = index + offsets[event.key];
        if (next >= 0 && next < SIZE * SIZE && (Math.abs(next % SIZE - index % SIZE) + Math.abs(Math.floor(next / SIZE) - Math.floor(index / SIZE)) === 1)) { event.preventDefault(); board.querySelector('[data-index="' + next + '"]')?.focus(); }
      });
      board.append(tile);
    });
  }
  function render() {
    $('#heart-count').textContent = String(state.hearts); $('#coin-count').textContent = state.coins.toLocaleString();
    $('#level-number').textContent = String(state.level); $('#puzzle-level').textContent = String(state.level);
    $('#apple-count').textContent = String(state.apples); $('#apple-goal').textContent = String(goalFor(state.level)); $('#moves-count').textContent = String(state.moves);
    $('.moves-card').classList.toggle('low', state.moves <= 5);
    $('#booster-count').textContent = String(state.booster); $('#booster-button').disabled = state.booster < 1 || state.complete;
    $('#restore-button').disabled = state.stars < 1 || state.restored;
    $('#garden-art').dataset.restored = String(state.restored);
    $('#garden-status').textContent = state.restored ? 'FOUNTAIN RESTORED' : 'WAITING FOR A LITTLE TLC';
    $('#task-state').textContent = state.restored ? '· COMPLETE' : '· IN PROGRESS';
    $('#task-title').textContent = state.restored ? 'The fountain is sparkling' : 'Restore the old fountain';
    $('#task-description').textContent = state.restored ? 'A quiet corner is lovely again.' : 'Earn a star by clearing the apple goal.';
    $('#restore-label').textContent = state.restored ? 'Restored' : '1 star';
    $('#progress-label').textContent = state.restored ? '1 / 1 tasks' : '0 / 1 tasks';
    $('#garden-progress-fill').style.width = state.restored ? '100%' : '0%';
    renderBoard();
  }
  function closeModal() { $('#modal-backdrop').hidden = true; }
  function showResult(won) {
    const primary = $('#result-primary'); const secondary = $('#result-secondary');
    if (won) {
      $('#result-mark').textContent = '✦'; $('#result-kicker').textContent = 'A LOVELY LITTLE WIN';
      $('#result-title').textContent = 'The garden is one step brighter.'; $('#result-copy').textContent = 'You cleared the apple goal and earned a garden star.';
      primary.textContent = state.stars > 0 && !state.restored ? 'Use star on the fountain' : 'Back to the garden';
    } else {
      $('#result-mark').textContent = '↻'; $('#result-kicker').textContent = 'ONE MORE TRY';
      $('#result-title').textContent = 'The apples can wait a little.'; $('#result-copy').textContent = state.hearts > 0 ? 'Start this small puzzle again with a fresh board.' : 'This demo keeps hearts local. Start a new puzzle whenever you like.';
      primary.textContent = 'Try the level again';
    }
    secondary.textContent = 'Keep exploring'; $('#modal-backdrop').hidden = false; primary.focus();
  }
  function finishLevel(won) {
    state.complete = true;
    if (won) { state.stars += 1; state.coins += 50; $('#austin-line').textContent = '“That little courtyard is already looking brighter.”'; }
    else { state.hearts = Math.max(0, state.hearts - 1); $('#austin-line').textContent = '“Take a breath. We can try a different path.”'; }
    selected = null; save(); render(); showResult(won);
  }
  function performSwap(a, b) {
    if (!adjacent(a, b) || state.complete) return;
    const temp = state.board[a]; state.board[a] = state.board[b]; state.board[b] = temp;
    const matched = resolveMatches([a, b]);
    if (!matched) {
      state.board[b] = state.board[a]; state.board[a] = temp;
      selected = null; render(); toast('That swap needs a match of three.'); return;
    }
    state.moves -= 1; selected = null;
    if (state.apples >= goalFor(state.level)) { render(); finishLevel(true); return; }
    if (state.moves <= 0) { render(); finishLevel(false); return; }
    save(); render(); toast('Nice match. ' + Math.max(0, goalFor(state.level) - state.apples) + ' apples to go.');
  }
  function chooseTile(index) {
    if (state.complete) return;
    if ($('#booster-button').classList.contains('active')) {
      if (state.booster < 1) return;
      const cell = state.board[index]; if (cell.type === 0) state.apples = Math.min(goalFor(state.level), state.apples + 1);
      state.board[index] = null; state.booster -= 1; dropAndFill(); selected = null;
      if (state.apples >= goalFor(state.level)) finishLevel(true); else { save(); render(); toast('Trowel used. One tile cleared.'); }
      $('#booster-button').classList.remove('active'); return;
    }
    if (selected === null) { selected = index; renderBoard(); return; }
    if (selected === index) { selected = null; renderBoard(); return; }
    const from = selected; selected = null; performSwap(from, index);
  }
  function useBooster() {
    if (state.booster < 1 || state.complete) return;
    const button = $('#booster-button'); const active = button.classList.toggle('active');
    toast(active ? 'Trowel ready. Choose one tile to clear.' : 'Trowel put away.');
  }
  function restoreGarden() {
    if (state.stars < 1 || state.restored) return;
    state.stars -= 1; state.restored = true; save(); closeModal(); render();
    $('#austin-line').textContent = '“Look at that fountain. We did it together.”'; toast('The fountain is sparkling again.');
  }
  function newLevel() {
    if (state.complete) state.level += 1;
    state.apples = 0; state.moves = 20; state.complete = false; state.board = makeBoard(); selected = null;
    $('#booster-button').classList.remove('active'); $('#austin-line').textContent = '“We can make this place lovely again.”'; closeModal(); save(); render(); toast('A fresh garden puzzle is ready.');
  }
  $('#restore-button').addEventListener('click', restoreGarden);
  $('#booster-button').addEventListener('click', useBooster);
  $('#new-level-button').addEventListener('click', newLevel);
  $('#result-primary').addEventListener('click', () => {
    if (state.stars > 0 && !state.restored) restoreGarden();
    else { closeModal(); if (state.complete) newLevel(); }
  });
  $('#result-secondary').addEventListener('click', closeModal);
  $('.profile-button')?.addEventListener('click', () => toast('Austin is cheering from the courtyard.'));
  $('#modal-backdrop').addEventListener('click', event => { if (event.target === $('#modal-backdrop')) closeModal(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });
  render(); save();
})();
