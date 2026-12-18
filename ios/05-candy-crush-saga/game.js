(function () {
  'use strict';

  var SAVE_KEY = 'candy-crush-ios-local-v1';
  var SIZE = 8;
  var COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
  var SYMBOLS = { red: '♥', orange: '◆', yellow: '✦', green: '✿', blue: '✧', purple: '●' };
  var JELLY_SPOTS = [0, 7, 8, 15, 16, 23, 40, 47, 48, 55, 56, 57, 62, 63];
  var TOFFEE_SPOTS = [27, 28, 35, 36];
  var state = loadState();
  var selected = null;
  var activeBooster = null;
  var locked = false;
  var pointerStart = null;
  var ignoreClickUntil = 0;
  var toastTimer = 0;

  function el(id) { return document.getElementById(id); }
  function defaultState() {
    return { level: 147, lives: 5, goldBars: 38, hammer: 2, fish: 2, dailyDate: '', dailyStreak: 0, levelStars: {}, view: 'map', game: null };
  }
  function loadState() {
    var base = defaultState();
    try {
      var saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      Object.keys(base).forEach(function (key) { if (saved[key] !== undefined) base[key] = saved[key]; });
      if (!Number.isInteger(base.level) || base.level < 1) base.level = 147;
      base.lives = Math.max(0, Math.min(5, Number(base.lives) || 0));
      base.goldBars = Math.max(0, Number(base.goldBars) || 0);
      base.hammer = Math.max(0, Number(base.hammer) || 0);
      base.fish = Math.max(0, Number(base.fish) || 0);
      if (!base.levelStars || typeof base.levelStars !== 'object') base.levelStars = {};
      if (base.view !== 'game') base.view = 'map';
      if (base.game && (!Array.isArray(base.game.board) || base.game.board.length !== SIZE * SIZE)) base.game = null;
    } catch (error) { return defaultState(); }
    return base;
  }
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) { /* Private browsing may block local storage. */ }
  }
  function index(row, col) { return row * SIZE + col; }
  function rowOf(i) { return Math.floor(i / SIZE); }
  function colOf(i) { return i % SIZE; }
  function inBounds(row, col) { return row >= 0 && row < SIZE && col >= 0 && col < SIZE; }
  function neighbors(i) {
    var r = rowOf(i), c = colOf(i), result = [];
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(function (p) {
      if (inBounds(p[0], p[1])) result.push(index(p[0], p[1]));
    });
    return result;
  }
  function adjacent(a, b) { return neighbors(a).indexOf(b) !== -1; }
  function randomCandy() {
    return { kind: 'candy', color: COLORS[Math.floor(Math.random() * COLORS.length)], jelly: false, power: null };
  }
  function completesRun(board, i, color) {
    var r = rowOf(i), c = colOf(i);
    if (c >= 2) {
      var leftA = board[index(r, c - 1)], leftB = board[index(r, c - 2)];
      if (leftA && leftB && leftA.kind === 'candy' && leftB.kind === 'candy' && leftA.color === color && leftB.color === color) return true;
    }
    if (r >= 2) {
      var upA = board[index(r - 1, c)], upB = board[index(r - 2, c)];
      if (upA && upB && upA.kind === 'candy' && upB.kind === 'candy' && upA.color === color && upB.color === color) return true;
    }
    return false;
  }
  function buildBoard() {
    var tries = 0;
    while (tries++ < 120) {
      var board = new Array(SIZE * SIZE);
      var blockerSet = new Set(TOFFEE_SPOTS);
      for (var i = 0; i < board.length; i++) {
        if (blockerSet.has(i)) { board[i] = { kind: 'toffee', hits: 2 }; continue; }
        var choices = COLORS.filter(function (color) { return !completesRun(board, i, color); });
        var candy = randomCandy();
        candy.color = choices.length ? choices[Math.floor(Math.random() * choices.length)] : COLORS[Math.floor(Math.random() * COLORS.length)];
        board[i] = candy;
      }
      JELLY_SPOTS.forEach(function (spot) { if (board[spot] && board[spot].kind === 'candy') board[spot].jelly = true; });
      if (findMatches(board).groups.length === 0 && hasMove(board)) return board;
    }
    return new Array(SIZE * SIZE).fill(null).map(function (_, i) { return TOFFEE_SPOTS.indexOf(i) >= 0 ? { kind: 'toffee', hits: 2 } : randomCandy(); });
  }
  function makeGame() {
    return { board: buildBoard(), moves: 24, score: 0, goals: { jelly: JELLY_SPOTS.length, blue: 14 }, finished: null };
  }
  function findMatches(board) {
    var groups = [], all = new Set();
    function check(run, direction) {
      if (run.length >= 3) {
        groups.push({ cells: run.slice(), direction: direction });
        run.forEach(function (i) { all.add(i); });
      }
    }
    for (var r = 0; r < SIZE; r++) {
      var rowRun = [];
      for (var c = 0; c <= SIZE; c++) {
        var cell = c < SIZE ? board[index(r, c)] : null;
        if (cell && cell.kind === 'candy' && rowRun.length && board[rowRun[0]].color === cell.color) rowRun.push(index(r, c));
        else {
          check(rowRun, 'row');
          rowRun = cell && cell.kind === 'candy' ? [index(r, c)] : [];
        }
      }
    }
    for (var c2 = 0; c2 < SIZE; c2++) {
      var colRun = [];
      for (var r2 = 0; r2 <= SIZE; r2++) {
        var cell2 = r2 < SIZE ? board[index(r2, c2)] : null;
        if (cell2 && cell2.kind === 'candy' && colRun.length && board[colRun[0]].color === cell2.color) colRun.push(index(r2, c2));
        else {
          check(colRun, 'column');
          colRun = cell2 && cell2.kind === 'candy' ? [index(r2, c2)] : [];
        }
      }
    }
    return { groups: groups, all: all };
  }
  function hasMove(board) {
    for (var i = 0; i < board.length; i++) {
      if (!board[i] || board[i].kind !== 'candy') continue;
      var next = [i + 1, i + SIZE];
      for (var n = 0; n < next.length; n++) {
        var j = next[n];
        if (j >= board.length || (n === 0 && colOf(i) === SIZE - 1) || !board[j] || board[j].kind !== 'candy') continue;
        var temp = board[i]; board[i] = board[j]; board[j] = temp;
        var valid = findMatches(board).groups.length > 0 || !!board[i].power || !!board[j].power;
        temp = board[i]; board[i] = board[j]; board[j] = temp;
        if (valid) return true;
      }
    }
    return false;
  }
  function render() {
    el('life-count').textContent = state.lives;
    el('gold-count').textContent = state.goldBars;
    el('streak-count').textContent = state.dailyStreak;
    el('map-screen').hidden = state.view === 'game';
    el('game-screen').hidden = state.view !== 'game' || !state.game;
    el('play-level-number').textContent = state.level;
    el('route-current').textContent = state.level;
    var currentStars = Number(state.levelStars[String(state.level)] || 0);
    el('level-stars').textContent = '★'.repeat(currentStars) + '☆'.repeat(3 - currentStars);
    el('level-stars').setAttribute('aria-label', currentStars + ' of 3 stars');
    var playText = state.game && !state.game.finished ? 'Resume level ' : 'Play level ';
    el('play-level').querySelector('span').innerHTML = playText + '<b id="play-level-number">' + state.level + '</b>';
    if (state.game && state.view === 'game') renderGame();
  }
  function renderGame() {
    var game = state.game;
    if (!game) return;
    el('level-number').textContent = state.level;
    el('move-count').textContent = game.moves;
    el('score-count').textContent = game.score.toLocaleString('en-US');
    el('jelly-count').textContent = Math.max(0, game.goals.jelly);
    el('blue-count').textContent = Math.max(0, game.goals.blue);
    el('hammer-count').textContent = state.hammer;
    el('fish-count').textContent = state.fish;
    renderBoard();
    el('hammer-button').disabled = locked || !!game.finished || state.hammer <= 0;
    el('fish-button').disabled = locked || !!game.finished || state.fish <= 0;
    el('shuffle-button').disabled = locked || !!game.finished;
    el('hammer-button').classList.toggle('active', activeBooster === 'hammer');
    el('fish-button').classList.toggle('active', activeBooster === 'fish');
  }
  function renderBoard() {
    var boardEl = el('board');
    boardEl.replaceChildren();
    var game = state.game;
    if (!game) return;
    game.board.forEach(function (cell, i) {
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.index = String(i);
      tile.setAttribute('role', 'gridcell');
      if (selected === i) tile.classList.add('selected');
      if (!cell) {
        tile.disabled = true;
        tile.setAttribute('aria-label', 'Empty candy space');
      } else if (cell.kind === 'toffee') {
        tile.classList.add('toffee');
        tile.disabled = locked || !!game.finished;
        tile.setAttribute('aria-label', 'Toffee blocker, ' + cell.hits + ' layers');
        var mark = document.createElement('span'); mark.className = 'toffee-mark'; mark.textContent = String(cell.hits); tile.appendChild(mark);
      } else {
        if (cell.jelly) tile.classList.add('jelly');
        if (cell.power) tile.classList.add('power-' + cell.power);
        tile.disabled = locked || !!game.finished;
        var description = cell.color + ' candy';
        if (cell.jelly) description += ' on jelly';
        if (cell.power) description += ', ' + cell.power.replace('-', ' ') + ' special';
        tile.setAttribute('aria-label', description);
        var gummy = document.createElement('span');
        gummy.className = 'gummy candy-' + cell.color;
        gummy.setAttribute('aria-hidden', 'true');
        gummy.textContent = SYMBOLS[cell.color];
        tile.appendChild(gummy);
      }
      boardEl.appendChild(tile);
    });
  }
  function toast(message) {
    var target = el('toast');
    target.textContent = message;
    target.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { target.classList.remove('show'); }, 1850);
  }
  function modal(icon, eyebrow, title, copy, actions) {
    el('modal-icon').textContent = icon;
    el('modal-eyebrow').textContent = eyebrow;
    el('modal-title').textContent = title;
    el('modal-copy').textContent = copy;
    var host = el('modal-actions');
    host.replaceChildren();
    actions.forEach(function (action) {
      var button = document.createElement('button');
      button.type = 'button'; button.className = 'modal-action' + (action.secondary ? ' secondary' : '');
      button.textContent = action.text; button.disabled = !!action.disabled;
      button.addEventListener('click', action.run);
      host.appendChild(button);
    });
    el('modal').hidden = false;
  }
  function closeModal() { el('modal').hidden = true; }
  function infoModal(icon, title, copy) {
    modal(icon, 'SUGAR COVE', title, copy, [{ text: 'Got it', run: closeModal }]);
  }
  function startOrResume() {
    if (state.game && !state.game.finished) {
      state.view = 'game'; activeBooster = null; selected = null; saveState(); render(); return;
    }
    if (state.lives <= 0) { openLives(); return; }
    state.game = makeGame(); state.view = 'game'; selected = null; activeBooster = null;
    saveState(); render();
  }
  function backToMap(clearGame) {
    state.view = 'map';
    if (clearGame) state.game = null;
    selected = null; activeBooster = null; closeModal(); saveState(); render();
  }
  function swap(a, b) {
    var temp = state.game.board[a]; state.game.board[a] = state.game.board[b]; state.game.board[b] = temp;
  }
  function wait(ms) { return new Promise(function (resolve) { window.setTimeout(resolve, ms); }); }
  async function performSwap(a, b) {
    if (locked || !state.game || state.game.finished) return;
    var board = state.game.board;
    if (!board[a] || !board[b] || board[a].kind !== 'candy' || board[b].kind !== 'candy' || !adjacent(a, b)) return;
    locked = true; selected = null; swap(a, b); renderGame();
    await wait(80);
    var matches = findMatches(board);
    var specialSwap = !!board[a].power || !!board[b].power;
    if (!matches.groups.length && !specialSwap) {
      swap(a, b); locked = false; renderGame(); toast('Try a swap that makes three or more.'); return;
    }
    state.game.moves = Math.max(0, state.game.moves - 1);
    renderGame();
    var forced = [];
    if (board[a].power) forced.push(a);
    if (board[b].power) forced.push(b);
    await resolveMatches(forced);
    locked = false; renderGame();
    endIfNeeded();
    if (state.game && !state.game.finished && !hasMove(state.game.board)) shuffleBoard(true);
    saveState();
  }
  async function resolveMatches(forced) {
    var loops = 0;
    forced = forced || [];
    while (loops++ < 16) {
      var game = state.game;
      if (!game) break;
      var match = findMatches(game.board);
      if (!match.groups.length && !forced.length) break;
      var clear = new Set(match.all);
      var keepers = new Map();
      match.groups.forEach(function (group) {
        var pivot = group.cells[Math.floor(group.cells.length / 2)];
        var cell = game.board[pivot];
        if (!cell || cell.kind !== 'candy') return;
        if (group.cells.length >= 5) keepers.set(pivot, 'bomb');
        else if (group.cells.length === 4) keepers.set(pivot, group.direction === 'row' ? 'row' : 'column');
      });
      var activated = new Set();
      function addBlast(i) {
        var cell = game.board[i];
        if (!cell || cell.kind !== 'candy') return;
        clear.add(i);
        if (!cell.power || activated.has(i)) return;
        activated.add(i);
        if (cell.power === 'row') {
          for (var c = 0; c < SIZE; c++) addBlast(index(rowOf(i), c));
        } else if (cell.power === 'column') {
          for (var r = 0; r < SIZE; r++) addBlast(index(r, colOf(i)));
        } else if (cell.power === 'bomb') {
          game.board.forEach(function (other, j) { if (other && other.kind === 'candy' && other.color === cell.color) addBlast(j); });
        }
      }
      forced.forEach(addBlast); forced = [];
      Array.from(clear).forEach(addBlast);
      keepers.forEach(function (_, i) { clear.delete(i); });
      clear.forEach(function (i) {
        var cell = game.board[i];
        if (!cell || cell.kind !== 'candy') return;
        game.score += 60;
        if (cell.jelly) { cell.jelly = false; game.goals.jelly = Math.max(0, game.goals.jelly - 1); }
        if (cell.color === 'blue') game.goals.blue = Math.max(0, game.goals.blue - 1);
        damageToffeeNeighbors(i);
        game.board[i] = null;
      });
      keepers.forEach(function (power, i) {
        if (game.board[i] && game.board[i].kind === 'candy') game.board[i].power = power;
      });
      dropBoard(game.board); renderGame(); await wait(105);
    }
  }
  function damageToffeeNeighbors(i) {
    neighbors(i).forEach(function (j) {
      var cell = state.game.board[j];
      if (!cell || cell.kind !== 'toffee') return;
      cell.hits -= 1;
      if (cell.hits <= 0) state.game.board[j] = null;
    });
  }
  function dropBoard(board) {
    for (var c = 0; c < SIZE; c++) {
      var bottom = SIZE - 1;
      while (bottom >= 0) {
        if (board[index(bottom, c)] && board[index(bottom, c)].kind === 'toffee') { bottom--; continue; }
        var top = bottom;
        while (top >= 0 && !(board[index(top, c)] && board[index(top, c)].kind === 'toffee')) top--;
        var candies = [];
        for (var r = bottom; r > top; r--) {
          var existing = board[index(r, c)];
          if (existing && existing.kind === 'candy') candies.push(existing);
        }
        for (var fill = bottom; fill > top; fill--) board[index(fill, c)] = candies[bottom - fill] || randomCandy();
        bottom = top - 1;
      }
    }
  }
  function endIfNeeded() {
    if (!state.game || state.game.finished) return;
    if (state.game.goals.jelly <= 0 && state.game.goals.blue <= 0) { finishWin(); return; }
    if (state.game.moves <= 0) finishLose();
  }
  function finishWin() {
    if (!state.game) return;
    if (state.game.finished === 'win') { showWinOutcome(); return; }
    if (state.game.finished) return;
    state.game.finished = 'win';
    var stars = state.game.score >= 2500 ? 3 : state.game.score >= 1500 ? 2 : 1;
    state.levelStars[String(state.level)] = Math.max(Number(state.levelStars[String(state.level)] || 0), stars);
    state.goldBars += 3;
    saveState(); render();
    showWinOutcome();
  }
  function showWinOutcome() {
    var stars = Number(state.levelStars[String(state.level)] || 1);
    modal('🏆', 'LEVEL COMPLETE', 'Sweet success!', 'You cleared the jelly and collected the blue candies. ' + stars + ' star' + (stars === 1 ? '' : 's') + ' earned, plus 3 demonstration gold bars.', [
      { text: 'Next level', run: function () { state.level += 1; backToMap(true); } },
      { text: 'Back to map', secondary: true, run: function () { backToMap(true); } }
    ]);
  }
  function finishLose() {
    if (!state.game) return;
    if (state.game.finished === 'lose') { showLoseOutcome(); return; }
    if (state.game.finished) return;
    state.game.finished = 'lose';
    state.lives = Math.max(0, state.lives - 1);
    saveState(); render();
    showLoseOutcome();
  }
  function showLoseOutcome() {
    var actions = [];
    if (state.lives > 0) actions.push({ text: 'Try again', run: retryLevel });
    else actions.push({ text: 'Use 9 gold bars for one life', disabled: state.goldBars < 9, run: function () { if (state.goldBars < 9) return; state.goldBars -= 9; state.lives = 1; saveState(); retryLevel(); } });
    actions.push({ text: 'Back to map', secondary: true, run: function () { backToMap(true); } });
    modal('💜', 'LEVEL FAILED', 'Out of moves', state.lives > 0 ? 'One life was used. Try the puzzle again with a fresh board.' : 'Your lives are empty. Refill one with demonstration gold bars or collect a daily treat.', actions);
  }
  function retryLevel() {
    closeModal(); state.game = makeGame(); state.view = 'game'; state.lives = Math.max(state.lives, 0);
    activeBooster = null; selected = null; locked = false; saveState(); render();
  }
  function nextDayKey(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function claimDaily() {
    var today = nextDayKey();
    if (state.dailyDate === today) { infoModal('🎁', 'Daily treat claimed', 'Come back tomorrow for another small reward. This prototype tracks the reward locally in this browser.'); return; }
    var yesterdayDate = new Date(); yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    state.dailyStreak = state.dailyDate === nextDayKey(yesterdayDate) ? state.dailyStreak + 1 : 1;
    state.dailyDate = today;
    var lifeRestored = state.lives < 5;
    if (lifeRestored) state.lives += 1;
    state.hammer += 1; state.fish += 1;
    saveState(); render();
    modal('🎁', 'DAILY TREAT', 'A little something sweet', 'You received one lollipop hammer and one jelly fish.' + (lifeRestored ? ' One life was restored.' : ' Your lives were already full.'), [{ text: 'Lovely!', run: closeModal }]);
  }
  function refillLife() {
    if (state.lives >= 5) { infoModal('♥', 'Lives are full', 'You already have five demonstration lives.'); return; }
    modal('♥', 'LIFE REFILL', 'Need another try?', 'Spend 9 local demonstration gold bars to add one life. No payment is connected.', [
      { text: 'Use 9 gold bars', disabled: state.goldBars < 9, run: function () { state.goldBars -= 9; state.lives += 1; saveState(); render(); closeModal(); toast('One life restored.'); } },
      { text: 'Cancel', secondary: true, run: closeModal }
    ]);
  }
  function openLives() {
    modal('♥', 'LIVES', state.lives + ' of 5 lives', 'A failed level uses one life. This local demo has no real timers, accounts, or purchases.', [
      { text: 'Use 9 gold bars for one life', disabled: state.lives >= 5 || state.goldBars < 9, run: function () { if (state.lives >= 5 || state.goldBars < 9) return; state.goldBars -= 9; state.lives += 1; saveState(); render(); closeModal(); } },
      { text: 'Daily treat', secondary: true, run: function () { closeModal(); claimDaily(); } },
      { text: 'Close', secondary: true, run: closeModal }
    ]);
  }
  function openGoldInfo() {
    infoModal('▰', 'Gold bars', 'Your ' + state.goldBars + ' gold bars are local demonstration currency. The prototype does not connect to the App Store or sell items.');
  }
  function selectCell(i) {
    if (!state.game || locked || state.game.finished) return;
    if (activeBooster) { useBooster(i); return; }
    var cell = state.game.board[i];
    if (!cell || cell.kind !== 'candy') { selected = null; renderBoard(); return; }
    if (selected === null) { selected = i; renderBoard(); return; }
    if (selected === i) { selected = null; renderBoard(); return; }
    if (!adjacent(selected, i)) { selected = i; renderBoard(); return; }
    var a = selected; selected = null; performSwap(a, i);
  }
  async function useBooster(i) {
    if (!state.game || locked || state.game.finished) return;
    var cell = state.game.board[i];
    if (!cell) return;
    locked = true;
    if (activeBooster === 'hammer') {
      if (state.hammer <= 0) { locked = false; activeBooster = null; renderGame(); return; }
      state.hammer -= 1;
      if (cell.kind === 'toffee') { cell.hits -= 1; if (cell.hits <= 0) state.game.board[i] = null; }
      else clearCandyAt(i);
      toast('The lollipop hammer made a little space.');
    } else if (activeBooster === 'fish') {
      if (state.fish <= 0) { locked = false; activeBooster = null; renderGame(); return; }
      state.fish -= 1;
      var targets = [];
      state.game.board.forEach(function (other, j) { if (other && other.kind === 'candy' && (other.jelly || other.color === 'blue')) targets.push(j); });
      targets.sort(function (a, b) {
        var ca = state.game.board[a], cb = state.game.board[b];
        return Number(!!cb.jelly) - Number(!!ca.jelly);
      });
      var picked = targets.slice(0, 3);
      if (!picked.length && cell.kind === 'candy') picked = [i];
      picked.forEach(clearCandyAt);
      toast('Jelly fish swam to the goals.');
    }
    activeBooster = null; selected = null;
    dropBoard(state.game.board); renderGame(); await wait(110); await resolveMatches([]);
    locked = false; renderGame(); endIfNeeded();
    if (state.game && !state.game.finished && !hasMove(state.game.board)) shuffleBoard(true);
    saveState();
  }
  function clearCandyAt(i) {
    var game = state.game, cell = game.board[i];
    if (!cell || cell.kind !== 'candy') return;
    game.score += 35;
    if (cell.jelly) { cell.jelly = false; game.goals.jelly = Math.max(0, game.goals.jelly - 1); }
    if (cell.color === 'blue') game.goals.blue = Math.max(0, game.goals.blue - 1);
    damageToffeeNeighbors(i); game.board[i] = null;
  }
  function toggleBooster(which) {
    if (!state.game || state.game.finished || locked) return;
    activeBooster = activeBooster === which ? null : which;
    selected = null; renderGame();
    el('game-hint').textContent = activeBooster === 'hammer' ? 'Tap a candy or toffee tile to clear one layer.' : activeBooster === 'fish' ? 'Tap a candy; jelly fish will seek the level goals.' : 'Swap two neighboring candies to match three or more.';
  }
  function shuffleBoard(showMessage) {
    if (!state.game || state.game.finished) return;
    var board = state.game.board;
    var slots = [];
    board.forEach(function (cell, i) { if (cell && cell.kind === 'candy') slots.push(i); });
    var colors = slots.map(function (i) { return board[i].color; });
    var attempt = 0, success = false;
    while (attempt++ < 100 && !success) {
      var pool = colors.slice();
      for (var k = pool.length - 1; k > 0; k--) { var rand = Math.floor(Math.random() * (k + 1)); var tmp = pool[k]; pool[k] = pool[rand]; pool[rand] = tmp; }
      slots.forEach(function (slot, n) { board[slot].color = pool[n]; });
      success = findMatches(board).groups.length === 0 && hasMove(board);
    }
    if (!success) {
      var topPattern = ['red', 'blue', 'red', 'green', 'purple', 'yellow', 'orange', 'blue'];
      var secondPattern = ['purple', 'red', 'red', 'blue', 'green', 'orange', 'yellow', 'purple'];
      for (var r = 0; r < SIZE; r++) {
        for (var c = 0; c < SIZE; c++) {
          var at = index(r, c), tile = board[at];
          if (!tile || tile.kind !== 'candy') continue;
          if (r === 0) tile.color = topPattern[c];
          else if (r === 1) tile.color = secondPattern[c];
          else {
            var available = COLORS.filter(function (color) { return !completesRun(board, at, color); });
            tile.color = available.length ? available[(r + c) % available.length] : COLORS[(r + c) % COLORS.length];
          }
        }
      }
    }
    selected = null; activeBooster = null; renderGame();
    if (showMessage) toast('The candies have been shuffled.');
    saveState();
  }
  function setupEvents() {
    el('play-level').addEventListener('click', startOrResume);
    el('back-button').addEventListener('click', function () {
      if (state.game && state.game.finished) { backToMap(true); return; }
      state.view = 'map'; activeBooster = null; selected = null; saveState(); render();
    });
    el('pause-button').addEventListener('click', function () {
      modal('Ⅱ', 'PAUSED', 'Take your time', 'Your board is saved in this browser. Resume when you are ready.', [
        { text: 'Resume puzzle', run: closeModal },
        { text: 'Back to map', secondary: true, run: function () { backToMap(false); } }
      ]);
    });
    el('help-button').addEventListener('click', function () { infoModal('🍬', 'How to play', 'Swap two neighboring candies to make a line of three or more. Match candies on jelly to clear it, collect blue candies, and finish both goals before the moves run out. Four in a row makes a striped candy; five makes a color bomb.'); });
    el('lives-button').addEventListener('click', openLives);
    el('gold-button').addEventListener('click', openGoldInfo);
    el('daily-button').addEventListener('click', claimDaily);
    el('event-button').addEventListener('click', function () { infoModal('🍓', 'Berry Parade', 'This weekly challenge card is a local preview. The store snapshot mentions themed events and tournaments, but this prototype does not connect to live events or leaderboards.'); });
    el('events-nav').addEventListener('click', function () { infoModal('✦', 'Events', 'The captured store listing describes time-limited events and tournaments. This prototype shows a local preview only.'); });
    el('friends-nav').addEventListener('click', function () { infoModal('♧', 'Friends', 'Friend scores and shared lives are online features. This offline prototype keeps the puzzle and progress in your browser.'); });
    el('shop-nav').addEventListener('click', openGoldInfo);
    el('hammer-button').addEventListener('click', function () { toggleBooster('hammer'); });
    el('fish-button').addEventListener('click', function () { toggleBooster('fish'); });
    el('shuffle-button').addEventListener('click', function () { shuffleBoard(true); });
    el('board').addEventListener('click', function (event) {
      if (Date.now() < ignoreClickUntil) return;
      var tile = event.target.closest('.tile');
      if (tile) selectCell(Number(tile.dataset.index));
    });
    el('board').addEventListener('pointerdown', function (event) {
      var tile = event.target.closest('.tile');
      pointerStart = tile ? Number(tile.dataset.index) : null;
    });
    el('board').addEventListener('pointerup', function (event) {
      var endTarget = document.elementFromPoint(event.clientX, event.clientY);
      var tile = endTarget && endTarget.closest('.tile');
      var start = pointerStart; pointerStart = null;
      if (start === null || !tile) return;
      var end = Number(tile.dataset.index);
      if (start !== end && adjacent(start, end)) {
        ignoreClickUntil = Date.now() + 350; selected = null; performSwap(start, end);
      }
    });
    el('board').addEventListener('pointercancel', function () { pointerStart = null; });
    el('modal-close').addEventListener('click', closeModal);
    el('modal').addEventListener('click', function (event) { if (event.target === el('modal')) closeModal(); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !el('modal').hidden) closeModal();
    });
  }
  setupEvents();
  render();
  if (state.game && state.view === 'game' && state.game.finished === 'win') finishWin();
  else if (state.game && state.view === 'game' && state.game.finished === 'lose') finishLose();
})();
