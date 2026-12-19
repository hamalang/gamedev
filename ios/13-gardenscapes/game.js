(function () {
  'use strict';

  var SAVE_KEY = 'greenbriar-garden-prototype-v1';
  var SIZE = 7;
  var BLOOM_TARGET = 18;
  var START_MOVES = 18;
  var COLORS = ['rose', 'gold', 'sky', 'leaf', 'lilac'];
  var SYMBOLS = ['✿', '✦', '❀', '❋', '✼'];
  var NAMES = ['rose blossom', 'golden bloom', 'blue flower', 'green sprig', 'lilac flower'];
  var CRATE_SPOTS = [9, 13, 19, 27, 34, 39];
  var TASKS = [
    { title: 'Clear the brambles', detail: 'Uncover the rosewalk path', icon: '♣', cost: 1 },
    { title: 'Mend the fountain', detail: 'Bring water back to the old basin', icon: '⛲', cost: 1 },
    { title: 'Plant the rose beds', detail: 'Add a little colour by the path', icon: '✿', cost: 1 }
  ];
  var MEMORIES = [
    { title: 'The hidden rosewalk', detail: 'A path appears beneath the brambles.' },
    { title: 'Water for the fountain', detail: 'A bright trickle returns to Greenbriar.' },
    { title: 'A garden in bloom', detail: 'The first rose beds welcome the spring.' }
  ];
  var state = loadState();
  var selected = null;
  var activeBooster = false;
  var locked = false;
  var pointerStart = null;
  var ignoreClickUntil = 0;
  var toastTimer = 0;
  var modalReturnFocus = null;

  function el(id) { return document.getElementById(id); }
  function todayKey(date) {
    var value = date || new Date();
    return value.getFullYear() + '-' + String(value.getMonth() + 1).padStart(2, '0') + '-' + String(value.getDate()).padStart(2, '0');
  }
  function defaultState() {
    return {
      view: 'garden', level: 1, coins: 250, stars: 0, lives: 5, wins: 0,
      tasksDone: [], trowelUsed: false, daily: { date: todayKey(), blossoms: 0, claimed: false }, game: null
    };
  }
  function cleanGame(game) {
    if (!game || !Array.isArray(game.board) || game.board.length !== SIZE * SIZE) return null;
    game.board = game.board.map(function (cell) {
      if (!cell || cell.kind === 'crate') return cell && cell.kind === 'crate' ? { kind: 'crate' } : null;
      if (cell.kind !== 'flower' || COLORS.indexOf(cell.color) < 0) return null;
      return { kind: 'flower', color: cell.color, power: cell.power === 'row' || cell.power === 'column' || cell.power === 'bloom' ? cell.power : null };
    });
    game.moves = Math.max(0, Math.min(30, Number(game.moves) || 0));
    game.level = Math.max(1, Math.floor(Number(game.level) || 1));
    game.blooms = Math.max(0, Math.min(BLOOM_TARGET, Number(game.blooms) || 0));
    game.crates = Math.max(0, Math.min(CRATE_SPOTS.length, Number(game.crates) || 0));
    game.collected = Math.max(0, Number(game.collected) || 0);
    game.trowelUsed = !!game.trowelUsed;
    if (game.finished !== null && game.finished !== 'win' && game.finished !== 'lose') game.finished = null;
    return game;
  }
  function loadState() {
    var base = defaultState();
    try {
      var saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      ['view', 'level', 'coins', 'stars', 'lives', 'wins', 'tasksDone', 'trowelUsed', 'daily', 'game'].forEach(function (key) {
        if (saved[key] !== undefined) base[key] = saved[key];
      });
      if (['garden', 'puzzle', 'story'].indexOf(base.view) < 0) base.view = 'garden';
      base.level = Math.max(1, Math.floor(Number(base.level) || 1));
      base.coins = Math.max(0, Math.floor(Number(base.coins) || 0));
      base.stars = Math.max(0, Math.floor(Number(base.stars) || 0));
      base.lives = Math.max(0, Math.min(5, Math.floor(Number(base.lives) || 0)));
      base.wins = Math.max(0, Math.floor(Number(base.wins) || 0));
      base.tasksDone = Array.isArray(base.tasksDone) ? base.tasksDone.filter(function (n) { return Number.isInteger(n) && n >= 0 && n < TASKS.length; }) : [];
      base.tasksDone = Array.from(new Set(base.tasksDone));
      base.daily = base.daily && typeof base.daily === 'object' ? base.daily : { date: todayKey(), blossoms: 0, claimed: false };
      if (base.daily.date !== todayKey()) base.daily = { date: todayKey(), blossoms: 0, claimed: false };
      base.daily.blossoms = Math.max(0, Math.min(12, Math.floor(Number(base.daily.blossoms) || 0)));
      base.daily.claimed = !!base.daily.claimed;
      base.game = cleanGame(base.game);
    } catch (error) { return defaultState(); }
    return base;
  }
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) { /* Storage may be unavailable in private browsing. */ }
  }
  function index(row, col) { return row * SIZE + col; }
  function rowOf(i) { return Math.floor(i / SIZE); }
  function colOf(i) { return i % SIZE; }
  function inBounds(row, col) { return row >= 0 && row < SIZE && col >= 0 && col < SIZE; }
  function neighbors(i) {
    var row = rowOf(i), col = colOf(i), result = [];
    [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]].forEach(function (point) {
      if (inBounds(point[0], point[1])) result.push(index(point[0], point[1]));
    });
    return result;
  }
  function adjacent(a, b) { return neighbors(a).indexOf(b) >= 0; }
  function makeFlower(color) { return { kind: 'flower', color: color, power: null }; }
  function completesRun(board, i, color) {
    var row = rowOf(i), col = colOf(i);
    if (col >= 2) {
      var leftA = board[index(row, col - 1)], leftB = board[index(row, col - 2)];
      if (leftA && leftB && leftA.kind === 'flower' && leftB.kind === 'flower' && leftA.color === color && leftB.color === color) return true;
    }
    if (row >= 2) {
      var upA = board[index(row - 1, col)], upB = board[index(row - 2, col)];
      if (upA && upB && upA.kind === 'flower' && upB.kind === 'flower' && upA.color === color && upB.color === color) return true;
    }
    return false;
  }
  function findMatches(board) {
    var groups = [], all = new Set();
    function add(run, direction) {
      if (run.length < 3) return;
      groups.push({ cells: run.slice(), direction: direction });
      run.forEach(function (cell) { all.add(cell); });
    }
    for (var row = 0; row < SIZE; row++) {
      var run = [];
      for (var col = 0; col <= SIZE; col++) {
        var cell = col < SIZE ? board[index(row, col)] : null;
        if (cell && cell.kind === 'flower' && run.length && board[run[0]].color === cell.color) run.push(index(row, col));
        else { add(run, 'row'); run = cell && cell.kind === 'flower' ? [index(row, col)] : []; }
      }
    }
    for (var col2 = 0; col2 < SIZE; col2++) {
      var columnRun = [];
      for (var row2 = 0; row2 <= SIZE; row2++) {
        var cell2 = row2 < SIZE ? board[index(row2, col2)] : null;
        if (cell2 && cell2.kind === 'flower' && columnRun.length && board[columnRun[0]].color === cell2.color) columnRun.push(index(row2, col2));
        else { add(columnRun, 'column'); columnRun = cell2 && cell2.kind === 'flower' ? [index(row2, col2)] : []; }
      }
    }
    return { groups: groups, all: all };
  }
  function hasMove(board) {
    for (var i = 0; i < board.length; i++) {
      var cell = board[i];
      if (!cell || cell.kind !== 'flower') continue;
      var options = [i + 1, i + SIZE];
      for (var n = 0; n < options.length; n++) {
        var j = options[n];
        if (j >= board.length || (n === 0 && colOf(i) === SIZE - 1) || !board[j] || board[j].kind !== 'flower') continue;
        var temp = board[i]; board[i] = board[j]; board[j] = temp;
        var valid = findMatches(board).groups.length > 0 || !!board[i].power || !!board[j].power;
        temp = board[i]; board[i] = board[j]; board[j] = temp;
        if (valid) return true;
      }
    }
    return false;
  }
  function buildBoard(cratePositions) {
    var crateSet = new Set(cratePositions || CRATE_SPOTS);
    for (var attempt = 0; attempt < 180; attempt++) {
      var board = new Array(SIZE * SIZE);
      for (var i = 0; i < board.length; i++) {
        if (crateSet.has(i)) { board[i] = { kind: 'crate' }; continue; }
        var choices = COLORS.filter(function (color) { return !completesRun(board, i, color); });
        board[i] = makeFlower(choices[Math.floor(Math.random() * choices.length)] || COLORS[Math.floor(Math.random() * COLORS.length)]);
      }
      if (findMatches(board).groups.length === 0 && hasMove(board)) return board;
    }
    return fallbackBoard(crateSet);
  }
  function fallbackBoard(crateSet) {
    var board = new Array(SIZE * SIZE);
    for (var row = 0; row < SIZE; row++) {
      for (var col = 0; col < SIZE; col++) {
        var i = index(row, col);
        if (crateSet.has(i)) board[i] = { kind: 'crate' };
        else if (i === 0) board[i] = makeFlower(COLORS[0]);
        else if (i === 1) board[i] = makeFlower(COLORS[1]);
        else if (i === 2 || i === 7 || i === 8) board[i] = makeFlower(COLORS[0]);
        else {
          var choices = COLORS.filter(function (color) { return !completesRun(board, i, color); });
          board[i] = makeFlower(choices[(row + col) % choices.length] || COLORS[(row + col) % COLORS.length]);
        }
      }
    }
    if (hasMove(board)) return board;
    return board;
  }
  function newGame() {
    return { board: buildBoard(), level: state.level, moves: START_MOVES, blooms: 0, crates: CRATE_SPOTS.length, collected: 0, trowelUsed: false, finished: null };
  }
  function restoreBoard(board) {
    for (var col = 0; col < SIZE; col++) {
      var bottom = SIZE - 1;
      while (bottom >= 0) {
        if (board[index(bottom, col)] && board[index(bottom, col)].kind === 'crate') { bottom--; continue; }
        var top = bottom;
        while (top >= 0 && !(board[index(top, col)] && board[index(top, col)].kind === 'crate')) top--;
        var flowers = [];
        for (var row = bottom; row > top; row--) {
          var existing = board[index(row, col)];
          if (existing && existing.kind === 'flower') flowers.push(existing);
        }
        for (var fill = bottom; fill > top; fill--) board[index(fill, col)] = flowers[bottom - fill] || makeFlower(COLORS[Math.floor(Math.random() * COLORS.length)]);
        bottom = top - 1;
      }
    }
  }
  function renderBoard() {
    var host = el('match-board');
    host.replaceChildren();
    if (!state.game) return;
    state.game.board.forEach(function (cell, i) {
      var tile = document.createElement('button');
      tile.type = 'button'; tile.className = 'tile'; tile.dataset.index = String(i); tile.setAttribute('role', 'gridcell');
      tile.disabled = locked || !!state.game.finished;
      if (selected === i) tile.classList.add('selected');
      if (!cell) { tile.disabled = true; tile.setAttribute('aria-label', 'Empty garden space'); }
      else if (cell.kind === 'crate') { tile.classList.add('crated'); tile.setAttribute('aria-label', 'Garden crate'); tile.textContent = '▦'; }
      else {
        tile.classList.add('gem-' + COLORS.indexOf(cell.color));
        tile.setAttribute('aria-label', NAMES[COLORS.indexOf(cell.color)] + (cell.power ? ', special flower' : ''));
        tile.textContent = SYMBOLS[COLORS.indexOf(cell.color)];
        if (cell.power) {
          var marker = document.createElement('span'); marker.className = 'power-marker'; marker.setAttribute('aria-hidden', 'true');
          marker.textContent = cell.power === 'bloom' ? '✧' : '✦'; tile.appendChild(marker);
        }
      }
      host.appendChild(tile);
    });
  }
  function renderTasks() {
    var host = el('task-list'); host.replaceChildren();
    TASKS.forEach(function (task, i) {
      var done = state.tasksDone.indexOf(i) >= 0;
      var lockedByStory = i > 0 && state.tasksDone.indexOf(i - 1) < 0;
      var row = document.createElement('div'); row.className = 'job-row' + (done ? ' done' : '');
      var icon = document.createElement('span'); icon.className = 'job-icon'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = done ? '✓' : task.icon;
      var copy = document.createElement('span'); copy.className = 'job-copy';
      var title = document.createElement('b'); title.textContent = task.title;
      var detail = document.createElement('small'); detail.textContent = done ? 'Added to the garden story' : task.detail;
      copy.appendChild(title); copy.appendChild(detail);
      var action = document.createElement('button'); action.type = 'button'; action.className = 'job-action'; action.dataset.task = String(i);
      action.disabled = done || lockedByStory || state.stars < task.cost;
      action.setAttribute('aria-label', done ? task.title + ' complete' : lockedByStory ? task.title + ' locked until the previous garden job is complete' : 'Spend ' + task.cost + ' star to ' + task.title.toLowerCase());
      action.innerHTML = done ? 'Done ✓' : lockedByStory ? 'Soon' : state.stars < task.cost ? 'Need <span>★ ' + task.cost + '</span>' : 'Restore <span>★ ' + task.cost + '</span>';
      row.appendChild(icon); row.appendChild(copy); row.appendChild(action); host.appendChild(row);
    });
  }
  function renderMemories() {
    var host = el('memory-list'); host.replaceChildren();
    MEMORIES.forEach(function (memory, i) {
      var unlocked = state.tasksDone.indexOf(i) >= 0;
      var row = document.createElement('div'); row.className = 'memory-item';
      var thumb = document.createElement('span'); thumb.className = 'memory-thumb'; thumb.textContent = unlocked ? ['⌁', '⛲', '✿'][i] : '✧';
      var copy = document.createElement('span'); var title = document.createElement('b'); var detail = document.createElement('small');
      title.textContent = unlocked ? memory.title : 'A garden memory'; detail.textContent = unlocked ? memory.detail : 'Finish a garden job to uncover this note.';
      copy.appendChild(title); copy.appendChild(detail);
      var status = document.createElement('span'); status.className = 'memory-lock'; status.setAttribute('aria-label', unlocked ? 'Unlocked' : 'Locked'); status.textContent = unlocked ? '✓' : '⌑';
      row.appendChild(thumb); row.appendChild(copy); row.appendChild(status); host.appendChild(row);
    });
  }
  function renderGame() {
    var game = state.game;
    if (!game) return;
    el('level-label').textContent = game.level || state.level;
    el('bloom-count').textContent = Math.max(0, game.blooms);
    el('bloom-target').textContent = BLOOM_TARGET;
    el('bloom-fill').style.width = (Math.min(BLOOM_TARGET, game.blooms) / BLOOM_TARGET * 100) + '%';
    el('crate-count').textContent = Math.max(0, game.crates);
    el('crate-fill').style.width = ((CRATE_SPOTS.length - Math.min(CRATE_SPOTS.length, game.crates)) / CRATE_SPOTS.length * 100) + '%';
    el('moves-count').textContent = game.moves;
    el('shovel-count').textContent = game.trowelUsed ? 'Used this level' : '1 free helper';
    el('shovel-button').disabled = locked || !!game.finished || game.trowelUsed;
    el('extra-moves-button').disabled = locked || !!game.finished || state.coins < 60;
    el('extra-moves-button').title = state.coins < 60 ? 'Earn more coins from a level win' : 'Add five moves for 60 local coins';
    el('match-board').setAttribute('aria-disabled', String(locked || !!game.finished));
    renderBoard();
  }
  function render() {
    el('coin-count').textContent = state.coins;
    el('star-count').textContent = state.stars;
    el('life-count').textContent = state.lives;
    document.querySelectorAll('.view').forEach(function (view) { view.classList.toggle('active', view.id === state.view + '-view'); });
    document.querySelectorAll('[data-view]').forEach(function (button) {
      var active = button.dataset.view === state.view;
      if (button.classList.contains('nav-button') || button.classList.contains('mobile-tab')) button.classList.toggle('active', active);
    });
    var done = state.tasksDone.length;
    el('garden-art').dataset.completed = String(done);
    el('garden-progress').textContent = done + ' / ' + TASKS.length;
    el('task-count').textContent = done + ' / ' + TASKS.length;
    el('story-jobs').textContent = done + ' / ' + TASKS.length;
    el('story-levels').textContent = state.wins;
    el('story-pieces').textContent = done + ' / ' + MEMORIES.length;
    el('memory-count').textContent = done;
    el('scene-caption').textContent = [
      'The path is hidden, and the fountain has gone quiet.',
      'A clear path now winds through the old meadow.',
      'The fountain is singing again in the sunlight.',
      'Rosewalk Meadow is ready for a new season.'
    ][done];
    el('neighbor-message').textContent = [
      '“That fountain used to be the prettiest spot on the grounds. Perhaps a few stars could help us uncover it.”',
      '“Now we can reach the fountain. I wonder what else this garden remembers.”',
      '“Listen—the water is running again. The rose beds are the last touch.”',
      '“You brought the whole rosewalk back to life. There are more corners of Greenbriar to discover.”'
    ][done];
    el('daily-progress').textContent = Math.min(12, state.daily.blossoms);
    el('daily-fill').style.width = Math.min(100, state.daily.blossoms / 12 * 100) + '%';
    el('daily-reward').textContent = state.daily.claimed ? 'claimed today' : state.daily.blossoms >= 12 ? 'Claim +35 coins' : '+35 coins';
    el('daily-button').textContent = state.daily.claimed ? 'Trail complete for today' : state.daily.blossoms >= 12 ? 'Claim garden trail reward ›' : 'View trail details ›';
    el('level-number').textContent = Math.floor(state.wins / 3) + 1;
    el('level-seal').textContent = Math.floor(state.wins / 3) + 1;
    var xp = (state.wins % 3) * 35;
    el('xp-label').textContent = xp + ' / 100';
    el('xp-fill').style.width = xp + '%';
    renderTasks(); renderMemories();
    if (state.view === 'puzzle' && !state.game && state.lives > 0) state.game = newGame();
    if (state.view === 'puzzle' && state.game) renderGame();
    if (state.view === 'puzzle' && !state.game) renderBoard();
  }
  function toast(message) {
    var target = el('toast'); target.textContent = message; target.classList.add('show');
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(function () { target.classList.remove('show'); }, 1800);
  }
  function closeModal() {
    el('modal-backdrop').hidden = true;
    if (modalReturnFocus && typeof modalReturnFocus.focus === 'function') modalReturnFocus.focus();
    modalReturnFocus = null;
  }
  function showModal(icon, kicker, title, copy, actions) {
    modalReturnFocus = document.activeElement;
    el('modal-flower').textContent = icon; el('modal-kicker').textContent = kicker;
    el('modal-title').textContent = title; el('modal-copy').textContent = copy;
    var host = el('modal-actions'); host.replaceChildren();
    (actions || []).forEach(function (action, i) {
      var button = document.createElement('button'); button.type = 'button';
      button.className = (i === 0 && !action.secondary ? 'primary-button' : 'secondary-button') + ' modal-action';
      button.textContent = action.label; button.disabled = !!action.disabled;
      button.addEventListener('click', function () { if (action.run) action.run(); }); host.appendChild(button);
    });
    el('modal-backdrop').hidden = false;
    var first = host.querySelector('button:not(:disabled)'); if (first) first.focus();
  }
  function infoModal(title, copy) { showModal('✿', 'GARDEN NOTE', title, copy, [{ label: 'Lovely', run: closeModal }]); }
  function setView(view) {
    if (view === 'puzzle' && !state.game && state.lives <= 0) { openLifeModal(); return; }
    state.view = view; selected = null; activeBooster = false;
    if (view === 'puzzle' && !state.game) state.game = newGame();
    saveState(); render();
    if (view === 'puzzle' && state.game && state.game.finished === 'win') showWinModal();
    else if (view === 'puzzle' && state.game && state.game.finished === 'lose') showLoseModal();
  }
  function swap(a, b) { var temp = state.game.board[a]; state.game.board[a] = state.game.board[b]; state.game.board[b] = temp; }
  function wait(ms) { return new Promise(function (resolve) { window.setTimeout(resolve, ms); }); }
  function damageCratesAround(i) {
    neighbors(i).forEach(function (neighbor) {
      var cell = state.game.board[neighbor];
      if (!cell || cell.kind !== 'crate') return;
      state.game.board[neighbor] = null; state.game.crates = Math.max(0, state.game.crates - 1);
    });
  }
  function addBlooms(count) {
    var game = state.game; if (!game) return;
    var collected = Math.min(count, BLOOM_TARGET - game.blooms);
    game.blooms += collected; game.collected += collected;
    state.daily.blossoms = Math.min(12, state.daily.blossoms + count);
  }
  async function resolveMatches(forced) {
    var loops = 0; forced = forced || [];
    while (loops++ < 15) {
      var game = state.game; if (!game) return;
      var match = findMatches(game.board);
      if (!match.groups.length && !forced.length) break;
      var clear = new Set(match.all); var keepers = new Map();
      match.groups.forEach(function (group) {
        var pivot = group.cells[Math.floor(group.cells.length / 2)];
        if (group.cells.length >= 5) keepers.set(pivot, 'bloom');
        else if (group.cells.length === 4) keepers.set(pivot, group.direction);
      });
      var queue = forced.concat(Array.from(clear)); var activated = new Set();
      while (queue.length) {
        var indexToClear = queue.pop();
        if (activated.has(indexToClear)) continue;
        activated.add(indexToClear);
        var cell = game.board[indexToClear];
        if (!cell || cell.kind !== 'flower' || !cell.power) continue;
        clear.add(indexToClear);
        if (cell.power === 'row') { for (var c = 0; c < SIZE; c++) clear.add(index(rowOf(indexToClear), c)); }
        else if (cell.power === 'column') { for (var r = 0; r < SIZE; r++) clear.add(index(r, colOf(indexToClear))); }
        else game.board.forEach(function (other, j) { if (other && other.kind === 'flower' && other.color === cell.color) clear.add(j); });
        clear.forEach(function (nextIndex) { if (!activated.has(nextIndex)) queue.push(nextIndex); });
      }
      keepers.forEach(function (_, i) { clear.delete(i); });
      var cleared = 0;
      clear.forEach(function (i) {
        var cell = game.board[i];
        if (!cell || cell.kind !== 'flower') return;
        cleared++; damageCratesAround(i); game.board[i] = null;
      });
      addBlooms(cleared);
      keepers.forEach(function (power, i) { if (game.board[i] && game.board[i].kind === 'flower') game.board[i].power = power; });
      restoreBoard(game.board); renderGame(); await wait(95);
    }
  }
  async function performSwap(a, b) {
    if (locked || !state.game || state.game.finished) return;
    var board = state.game.board;
    if (!board[a] || !board[b] || board[a].kind !== 'flower' || board[b].kind !== 'flower' || !adjacent(a, b)) return;
    locked = true; selected = null; swap(a, b); renderGame(); await wait(65);
    var match = findMatches(board); var powerSwap = !!board[a].power || !!board[b].power;
    if (!match.groups.length && !powerSwap) {
      swap(a, b); locked = false; renderGame(); el('board-message').textContent = 'That swap did not make three. Try another pair.'; return;
    }
    state.game.moves = Math.max(0, state.game.moves - 1);
    await resolveMatches([board[a].power ? a : -1, board[b].power ? b : -1].filter(function (i) { return i >= 0; }));
    locked = false; renderGame(); saveState(); endIfNeeded();
    if (state.game && !state.game.finished && !hasMove(state.game.board)) shuffleBoard(true);
  }
  function finishWin() {
    if (!state.game || state.game.finished) return;
    state.game.finished = 'win'; state.stars += 1; state.coins += 80; state.wins += 1;
    state.level += 1; saveState(); render(); showWinModal();
  }
  function showWinModal() {
    showModal('★', 'LEVEL COMPLETE', 'The garden glows!', 'Both goals are complete. You earned one star and 80 local coins. Spend a star on a garden job, or play the next little puzzle.', [
      { label: 'Next level', run: function () { state.game = null; state.view = 'puzzle'; closeModal(); state.game = newGame(); saveState(); render(); } },
      { label: 'Visit the garden', secondary: true, run: function () { state.game = null; closeModal(); setView('garden'); } },
      { label: 'Read the story', secondary: true, run: function () { state.game = null; closeModal(); setView('story'); } }
    ]);
  }
  function loseLife() {
    if (!state.game || state.game.finished) return;
    state.game.finished = 'lose'; state.lives = Math.max(0, state.lives - 1); saveState(); render(); showLoseModal();
  }
  function showLoseModal() {
    var actions = [];
    if (state.coins >= 60) actions.push({ label: 'Continue with 5 moves · 60 coins', run: addExtraMoves });
    if (state.lives > 0) actions.push({ label: 'Try a fresh board', run: retryLevel });
    else if (state.coins >= 80) actions.push({ label: 'Use 80 coins for a life', run: function () { state.coins -= 80; state.lives = 1; retryLevel(); } });
    actions.push({ label: 'Back to garden', secondary: true, run: function () { state.game = null; closeModal(); setView('garden'); } });
    showModal('✿', 'LEVEL PAUSED', state.lives > 0 ? 'Out of moves' : 'Your garden energy is resting', state.lives > 0 ? 'This try used one life. Start a fresh board when you are ready; the level goals stay the same.' : 'This try used your last life. You can use local coins for one more try or come back after you collect a garden trail reward.', actions);
  }
  function retryLevel() {
    closeModal(); state.game = newGame(); state.view = 'puzzle'; selected = null; activeBooster = false; locked = false; saveState(); render();
  }
  function endIfNeeded() {
    if (!state.game || state.game.finished) return;
    if (state.game.blooms >= BLOOM_TARGET && state.game.crates <= 0) { finishWin(); return; }
    if (state.game.moves <= 0) loseLife();
  }
  function clearCell(i) {
    var cell = state.game.board[i]; if (!cell || cell.kind !== 'flower') return 0;
    damageCratesAround(i); state.game.board[i] = null; return 1;
  }
  async function useTrowel(i) {
    if (!state.game || locked || state.game.finished || state.game.trowelUsed) return;
    var cell = state.game.board[i]; if (!cell) return;
    locked = true; state.game.trowelUsed = true;
    if (cell.kind === 'crate') { state.game.board[i] = null; state.game.crates = Math.max(0, state.game.crates - 1); toast('One old crate is out of the way.'); }
    else { addBlooms(clearCell(i)); toast('The trowel gathered one blossom.'); }
    activeBooster = false; selected = null; restoreBoard(state.game.board); renderGame(); await wait(80); await resolveMatches([]);
    locked = false; renderGame(); saveState(); endIfNeeded();
    if (state.game && !state.game.finished && !hasMove(state.game.board)) shuffleBoard(true);
  }
  function chooseCell(i) {
    if (!state.game || locked || state.game.finished) return;
    if (activeBooster) { useTrowel(i); return; }
    var cell = state.game.board[i];
    if (!cell || cell.kind !== 'flower') { selected = null; renderBoard(); return; }
    if (selected === null || selected === i || !adjacent(selected, i)) { selected = selected === i ? null : i; renderBoard(); return; }
    var a = selected; selected = null; performSwap(a, i);
  }
  function toggleTrowel() {
    if (!state.game || state.game.finished || locked || state.game.trowelUsed) return;
    activeBooster = !activeBooster; selected = null; renderGame();
    el('board-message').textContent = activeBooster ? 'Choose a crate or flower to clear with the free trowel.' : 'Swap neighboring flowers to make a match of three.';
  }
  function addExtraMoves() {
    if (!state.game || state.coins < 60) { toast('You need 60 coins for five extra moves.'); return; }
    state.coins -= 60; state.game.moves += 5;
    if (state.game.finished === 'lose') { state.game.finished = null; state.lives = Math.min(5, state.lives + 1); }
    closeModal(); selected = null; activeBooster = false; render(); saveState();
    el('board-message').textContent = 'Five extra moves added. Keep tending the garden.';
  }
  function shuffleBoard(showMessage) {
    if (!state.game || state.game.finished) return;
    var board = state.game.board; var slots = [];
    board.forEach(function (cell, i) { if (cell && cell.kind === 'flower') slots.push(i); });
    var colors = slots.map(function (i) { return board[i].color; }); var attempt = 0; var success = false;
    while (attempt++ < 150 && !success) {
      var pool = colors.slice();
      for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
      slots.forEach(function (slot, n) { board[slot].color = pool[n]; });
      success = findMatches(board).groups.length === 0 && hasMove(board);
    }
    if (!success) {
      var crates = []; board.forEach(function (cell, i) { if (cell && cell.kind === 'crate') crates.push(i); });
      var replacement = buildBoard(crates);
      state.game.board = replacement;
    }
    selected = null; renderGame(); if (showMessage) toast('A fresh set of garden flowers is ready.'); saveState();
  }
  function performTask(i) {
    var task = TASKS[i]; if (!task || state.tasksDone.indexOf(i) >= 0) return;
    if (i > 0 && state.tasksDone.indexOf(i - 1) < 0) { toast('Finish the previous garden job first.'); return; }
    if (state.stars < task.cost) { toast('Finish a level to earn a garden star.'); return; }
    state.stars -= task.cost; state.tasksDone.push(i); saveState(); render();
    showModal('✿', 'GARDEN RESTORED', task.title + '!', task.detail + '. A new note has been added to your storybook.', [
      { label: 'See the garden', run: function () { closeModal(); setView('garden'); } },
      { label: 'Read the note', secondary: true, run: function () { closeModal(); setView('story'); } }
    ]);
  }
  function claimDailyTrail() {
    if (state.daily.claimed) { infoModal('Garden trail complete', 'Your 35-coin trail reward has already been collected today. Blossom progress resets with the next local calendar day.'); return; }
    if (state.daily.blossoms < 12) {
      infoModal('Today’s garden trail', 'Collect 12 blossoms in match-3 levels. You have gathered ' + state.daily.blossoms + ' of 12 so far. The trail reward is 35 local coins.'); return;
    }
    state.daily.claimed = true; state.coins += 35; saveState(); render();
    showModal('🦋', 'GARDEN TRAIL', 'A little trail treat', 'You collected 12 blossoms and found 35 local coins along the path.', [{ label: 'Lovely', run: closeModal }]);
  }
  function openLifeModal() {
    var actions = [];
    if (state.coins >= 80) actions.push({ label: 'Use 80 coins for a life', run: function () { state.coins -= 80; state.lives = 1; state.game = newGame(); state.view = 'puzzle'; closeModal(); saveState(); render(); } });
    actions.push({ label: 'Back to the garden', secondary: true, run: function () { closeModal(); setView('garden'); } });
    showModal('♥', 'GARDEN ENERGY', 'Take a little break', 'There are no timers or purchases in this demo. Level wins and the daily garden trail add local coins; use 80 coins to start a fresh try.', actions);
  }
  function resetGame() {
    showModal('↻', 'START OVER', 'Reset this garden?', 'This clears the progress saved in this browser and starts Greenbriar from the beginning.', [
      { label: 'Reset local progress', run: function () { try { localStorage.removeItem(SAVE_KEY); } catch (error) { /* Storage may be unavailable. */ } state = defaultState(); selected = null; activeBooster = false; locked = false; closeModal(); render(); saveState(); toast('Greenbriar is ready for a fresh start.'); } },
      { label: 'Keep my progress', secondary: true, run: closeModal }
    ]);
  }
  function setupEvents() {
    document.addEventListener('click', function (event) {
      var viewButton = event.target.closest('[data-view]');
      if (viewButton) { event.preventDefault(); setView(viewButton.dataset.view); return; }
      var taskButton = event.target.closest('[data-task]');
      if (taskButton) { performTask(Number(taskButton.dataset.task)); return; }
      var tile = event.target.closest('.tile');
      if (tile && !tile.disabled && Date.now() >= ignoreClickUntil) chooseCell(Number(tile.dataset.index));
    });
    el('match-board').addEventListener('pointerdown', function (event) {
      var tile = event.target.closest('.tile'); pointerStart = tile ? Number(tile.dataset.index) : null;
    });
    el('match-board').addEventListener('pointerup', function (event) {
      var endTarget = document.elementFromPoint(event.clientX, event.clientY); var tile = endTarget && endTarget.closest('.tile');
      var start = pointerStart; pointerStart = null; if (start === null || !tile) return;
      var end = Number(tile.dataset.index);
      if (start !== end && adjacent(start, end)) { ignoreClickUntil = Date.now() + 350; selected = null; if (activeBooster) useTrowel(end); else performSwap(start, end); }
    });
    el('match-board').addEventListener('pointercancel', function () { pointerStart = null; });
    el('shovel-button').addEventListener('click', toggleTrowel);
    el('extra-moves-button').addEventListener('click', function () {
      if (!state.game || state.game.finished) return;
      if (state.coins < 60) { toast('You need 60 coins for five extra moves.'); return; }
      state.coins -= 60; state.game.moves += 5; saveState(); render();
      el('board-message').textContent = 'Five extra moves added. Keep tending the garden.'; toast('Five extra moves added.');
    });
    el('reset-level').addEventListener('click', function () {
      if (!state.game || state.game.finished) { state.game = newGame(); saveState(); render(); return; }
      showModal('↻', 'RESTART LEVEL', 'Start this level again?', 'This fresh board keeps your coins and stars, but resets the level goals and moves.', [
        { label: 'Restart level', run: function () { state.game = newGame(); selected = null; activeBooster = false; closeModal(); saveState(); render(); } },
        { label: 'Keep playing', secondary: true, run: closeModal }
      ]);
    });
    el('daily-button').addEventListener('click', claimDailyTrail);
    el('reset-game').addEventListener('click', resetGame);
    el('modal-close').addEventListener('click', closeModal);
    el('modal-backdrop').addEventListener('click', function (event) { if (event.target === el('modal-backdrop')) closeModal(); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !el('modal-backdrop').hidden) closeModal(); });
  }
  setupEvents();
  render();
  saveState();
  if (state.game && state.view === 'puzzle' && state.game.finished === 'win') showWinModal();
  else if (state.game && state.view === 'puzzle' && state.game.finished === 'lose') showLoseModal();
})();
