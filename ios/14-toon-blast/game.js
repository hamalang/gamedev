(function () {
  'use strict';

  var SAVE_KEY = 'pop-parade-prototype-v1';
  var SIZE = 8;
  var COLORS = ['berry', 'sky', 'lime', 'sun', 'grape'];
  var GLYPHS = ['●', '◆', '▲', '✦', '♥'];
  var COLOR_NAMES = ['berry', 'sky', 'lime', 'sunshine', 'grape'];
  var BOX_SPOTS = [10, 13, 50, 53];
  var selectedBooster = null;
  var hintTimer = 0;
  var toastTimer = 0;
  var audio = null;
  var state = loadState();

  function byId(id) { return document.getElementById(id); }
  function randomColor() { return COLORS[Math.floor(Math.random() * COLORS.length)]; }
  function levelTargets(level) {
    var step = Math.floor((level - 1) / 3);
    return { berry: 24 + step * 2, sky: 20 + step * 2, boxes: 4, moves: Math.max(18, 24 - step) };
  }
  function makeBoard() {
    var board = new Array(SIZE * SIZE);
    var crates = new Set(BOX_SPOTS);
    for (var i = 0; i < board.length; i++) board[i] = crates.has(i) ? { kind: 'box', hp: 1 } : { kind: 'cube', color: randomColor() };
    return board;
  }
  function makeLevel(level) {
    var goals = levelTargets(level);
    return {
      board: makeBoard(),
      moves: goals.moves,
      startMoves: goals.moves,
      berryLeft: goals.berry,
      berryTotal: goals.berry,
      skyLeft: goals.sky,
      skyTotal: goals.sky,
      boxesLeft: goals.boxes,
      boxesTotal: goals.boxes,
      status: 'playing',
      score: 0,
      lastStars: 0
    };
  }
  function defaultState() {
    return {
      level: 1, coins: 120, lives: 5, wins: 0, dailyPops: 0, dailyClaimed: false,
      teamGiftClaimed: false, soundOn: false,
      boosters: { rocket: 2, bomb: 1, disco: 1 },
      game: makeLevel(1)
    };
  }
  function normalizeGame(game, level) {
    if (!game || !Array.isArray(game.board) || game.board.length !== SIZE * SIZE) return makeLevel(level);
    var goals = levelTargets(level);
    game.board = game.board.map(function (cell) {
      if (!cell) return { kind: 'cube', color: randomColor() };
      if (cell.kind === 'box') return { kind: 'box', hp: 1 };
      if (cell.kind === 'special' && ['rocket', 'bomb', 'disco'].indexOf(cell.booster) >= 0) {
        return { kind: 'special', booster: cell.booster, color: COLORS.indexOf(cell.color) >= 0 ? cell.color : randomColor(), orientation: cell.orientation === 'column' ? 'column' : 'row' };
      }
      if (cell.kind === 'cube' && COLORS.indexOf(cell.color) >= 0) return { kind: 'cube', color: cell.color };
      return { kind: 'cube', color: randomColor() };
    });
    game.moves = Math.max(0, Math.min(40, Number(game.moves) || goals.moves));
    game.startMoves = Math.max(goals.moves, Number(game.startMoves) || goals.moves);
    game.berryTotal = Math.max(1, Number(game.berryTotal) || goals.berry);
    game.berryLeft = Math.max(0, Math.min(game.berryTotal, Number(game.berryLeft) || 0));
    game.skyTotal = Math.max(1, Number(game.skyTotal) || goals.sky);
    game.skyLeft = Math.max(0, Math.min(game.skyTotal, Number(game.skyLeft) || 0));
    game.boxesTotal = Math.max(0, Number(game.boxesTotal) || goals.boxes);
    game.boxesLeft = Math.max(0, Math.min(game.boxesTotal, Number(game.boxesLeft) || 0));
    game.status = ['playing', 'won', 'lost'].indexOf(game.status) >= 0 ? game.status : 'playing';
    game.score = Math.max(0, Number(game.score) || 0);
    game.lastStars = Math.max(0, Math.min(3, Number(game.lastStars) || 0));
    return game;
  }
  function loadState() {
    var base = defaultState();
    try {
      var saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      base.level = Math.max(1, Math.floor(Number(saved.level) || 1));
      base.coins = Math.max(0, Math.floor(Number(saved.coins) || 0));
      base.lives = Math.max(0, Math.min(5, Math.floor(Number(saved.lives) || 0)));
      base.wins = Math.max(0, Math.floor(Number(saved.wins) || 0));
      base.dailyPops = Math.max(0, Math.min(30, Math.floor(Number(saved.dailyPops) || 0)));
      base.dailyClaimed = !!saved.dailyClaimed;
      base.teamGiftClaimed = !!saved.teamGiftClaimed;
      base.soundOn = !!saved.soundOn;
      var counts = saved.boosters || {};
      base.boosters = {
        rocket: Math.max(0, Math.min(9, Number(counts.rocket) || 0)),
        bomb: Math.max(0, Math.min(9, Number(counts.bomb) || 0)),
        disco: Math.max(0, Math.min(9, Number(counts.disco) || 0))
      };
      base.game = normalizeGame(saved.game, base.level);
    } catch (error) { return base; }
    return base;
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) { /* Browser storage may be unavailable. */ }
  }
  function neighbors(index) {
    var row = Math.floor(index / SIZE), col = index % SIZE, result = [];
    if (row > 0) result.push(index - SIZE);
    if (row < SIZE - 1) result.push(index + SIZE);
    if (col > 0) result.push(index - 1);
    if (col < SIZE - 1) result.push(index + 1);
    return result;
  }
  function groupAt(start) {
    var first = state.game.board[start];
    if (!first || first.kind !== 'cube') return [];
    var seen = new Set([start]), queue = [start];
    while (queue.length) {
      var current = queue.pop();
      neighbors(current).forEach(function (next) {
        var tile = state.game.board[next];
        if (!seen.has(next) && tile && tile.kind === 'cube' && tile.color === first.color) { seen.add(next); queue.push(next); }
      });
    }
    return Array.from(seen);
  }
  function anyGroup() {
    for (var i = 0; i < state.game.board.length; i++) {
      var cell = state.game.board[i];
      if (cell && cell.kind === 'cube' && groupAt(i).length >= 2) return i;
    }
    return -1;
  }
  function showToast(message) {
    var toast = byId('toast');
    toast.textContent = message; toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('show'); }, 1900);
  }
  function playTone(size) {
    if (!state.soundOn) return;
    try {
      var AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!audio) audio = new AudioCtor();
      var oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = Math.min(900, 420 + size * 25);
      gain.gain.setValueAtTime(.045, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .12);
      oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + .13);
    } catch (error) { /* Sound is optional in this local demo. */ }
  }
  function renderBoard() {
    var host = byId('board'); host.replaceChildren();
    state.game.board.forEach(function (cell, index) {
      var button = document.createElement('button');
      button.type = 'button'; button.className = 'tile'; button.dataset.index = String(index); button.setAttribute('role', 'gridcell');
      if (cell.kind === 'box') {
        button.classList.add('crate'); button.setAttribute('aria-label', 'Parcel box, one hit'); button.textContent = '▧';
      } else if (cell.kind === 'special') {
        button.classList.add('special', cell.booster); button.dataset.special = cell.booster;
        button.setAttribute('aria-label', cell.booster + ' booster');
        button.textContent = cell.booster === 'rocket' ? (cell.orientation === 'row' ? '➤' : '⬆') : cell.booster === 'bomb' ? '✹' : '✦';
      } else {
        var colorIndex = COLORS.indexOf(cell.color);
        button.classList.add('c-' + cell.color); button.dataset.color = cell.color;
        button.setAttribute('aria-label', COLOR_NAMES[colorIndex] + ' block');
        button.textContent = GLYPHS[colorIndex];
      }
      if (state.game.status !== 'playing') button.disabled = true;
      host.appendChild(button);
    });
  }
  function render() {
    byId('level').textContent = state.level;
    byId('coins').textContent = state.coins;
    byId('lives').textContent = state.lives;
    byId('moves').textContent = state.game.moves;
    byId('berry-goal').textContent = state.game.berryLeft;
    byId('berry-total').textContent = state.game.berryTotal;
    byId('sky-goal').textContent = state.game.skyLeft;
    byId('sky-total').textContent = state.game.skyTotal;
    byId('box-goal').textContent = state.game.boxesLeft;
    byId('box-total').textContent = state.game.boxesTotal;
    byId('rocket-count').textContent = state.boosters.rocket;
    byId('bomb-count').textContent = state.boosters.bomb;
    byId('disco-count').textContent = state.boosters.disco;
    byId('daily-progress').textContent = state.dailyPops;
    byId('daily-help').textContent = state.dailyPops >= 30 && !state.dailyClaimed ? 'Claim' : '›';
    byId('coin-reward').textContent = 40 + 20 * estimatedStars();
    byId('star-progress').style.width = starPercent() + '%';
    byId('sound-label').textContent = state.soundOn ? 'SOUND ON' : 'SOUND OFF';
    byId('sound-button').setAttribute('aria-pressed', String(state.soundOn));
    document.querySelectorAll('.star-meter span').forEach(function (star, i) { star.classList.toggle('earned', estimatedStars() > i); });
    document.querySelectorAll('.booster').forEach(function (button) {
      var kind = button.dataset.booster;
      button.classList.toggle('active', selectedBooster === kind);
      button.disabled = state.game.status !== 'playing' || state.boosters[kind] <= 0;
    });
    byId('reset-button').textContent = state.game.status === 'playing' ? 'Restart level' : 'Play this level';
    byId('daily-help').classList.toggle('claim-ready', state.dailyPops >= 30 && !state.dailyClaimed);
    renderBoard();
  }
  function estimatedStars() {
    var remaining = state.game.moves;
    if (state.game.status === 'won') return state.game.lastStars;
    if (remaining >= 15) return 3;
    if (remaining >= 8) return 2;
    return 1;
  }
  function starPercent() {
    if (state.game.status === 'won') return state.game.lastStars / 3 * 100;
    return Math.min(100, state.game.moves / state.game.startMoves * 100);
  }
  function clearGroup(start, cells) {
    var game = state.game;
    if (!cells || cells.length < 2) { showToast('Choose two or more touching blocks.'); return; }
    var anchor = start, power = null;
    if (cells.length >= 9) power = 'disco';
    else if (cells.length >= 7) power = 'bomb';
    else if (cells.length >= 5) power = 'rocket';
    var remove = new Set(cells);
    if (power) remove.delete(anchor);
    game.moves -= 1;
    var hitBoxes = new Set(), direct = new Set();
    remove.forEach(function (i) {
      var cell = game.board[i];
      if (cell && cell.kind === 'cube') {
        if (cell.color === 'berry') { game.berryLeft = Math.max(0, game.berryLeft - 1); state.dailyPops = Math.min(30, state.dailyPops + 1); }
        if (cell.color === 'sky') game.skyLeft = Math.max(0, game.skyLeft - 1);
        game.score += 10;
        neighbors(i).forEach(function (next) { if (game.board[next] && game.board[next].kind === 'box') hitBoxes.add(next); });
      }
      game.board[i] = null;
    });
    if (power) {
      var sameRowCount = cells.filter(function (i) { return Math.floor(i / SIZE) === Math.floor(anchor / SIZE); }).length;
      var sameColCount = cells.filter(function (i) { return i % SIZE === anchor % SIZE; }).length;
      game.board[anchor] = { kind: 'special', booster: power, color: game.board[anchor] && game.board[anchor].color || randomColor(), orientation: sameRowCount >= sameColCount ? 'row' : 'column' };
      showToast(power === 'rocket' ? 'A rocket is ready for your next pop!' : power === 'bomb' ? 'Pop bomb made from that big group!' : 'A disco star is ready!');
    } else { showToast(cells.length + ' blocks popped!'); }
    hitBoxes.forEach(function (i) { if (game.board[i] && game.board[i].kind === 'box') { game.board[i] = null; game.boxesLeft = Math.max(0, game.boxesLeft - 1); game.score += 100; } });
    applyGravity();
    playTone(cells.length);
    checkLevel();
    if (state.game.status === 'playing' && anyGroup() < 0) { shuffleCubes(); showToast('A fresh puzzle layout is ready.'); }
    save(); render();
  }
  function useSpecial(index) {
    var special = state.game.board[index];
    if (!special || special.kind !== 'special') return false;
    var cells = affectedBy(special.booster, index, special.color, special.orientation);
    state.game.moves -= 1;
    clearBlast(cells);
    playTone(cells.length + 4);
    showToast(special.booster === 'rocket' ? 'Rocket blast!' : special.booster === 'bomb' ? 'Boom! Big burst!' : 'Disco star cleared the color!');
    checkLevel();
    if (state.game.status === 'playing' && anyGroup() < 0) shuffleCubes();
    save(); render();
    return true;
  }
  function affectedBy(kind, index, color, orientation) {
    var cells = new Set();
    if (kind === 'rocket') {
      if (orientation === 'column') for (var row = 0; row < SIZE; row++) cells.add(row * SIZE + index % SIZE);
      else for (var col = 0; col < SIZE; col++) cells.add(Math.floor(index / SIZE) * SIZE + col);
    } else if (kind === 'bomb') {
      for (var y = Math.max(0, Math.floor(index / SIZE) - 1); y <= Math.min(SIZE - 1, Math.floor(index / SIZE) + 1); y++) {
        for (var x = Math.max(0, index % SIZE - 1); x <= Math.min(SIZE - 1, index % SIZE + 1); x++) cells.add(y * SIZE + x);
      }
    } else {
      var target = color;
      if (!target) {
        var counts = {};
        state.game.board.forEach(function (cell) { if (cell && cell.kind === 'cube') counts[cell.color] = (counts[cell.color] || 0) + 1; });
        target = COLORS.sort(function (a, b) { return (counts[b] || 0) - (counts[a] || 0); })[0];
      }
      state.game.board.forEach(function (cell, i) { if (cell && cell.kind === 'cube' && cell.color === target) cells.add(i); });
      cells.add(index);
    }
    return cells;
  }
  function clearBlast(cells) {
    var game = state.game, boxes = new Set();
    cells.forEach(function (i) {
      var cell = game.board[i];
      if (cell && cell.kind === 'cube') {
        if (cell.color === 'berry') { game.berryLeft = Math.max(0, game.berryLeft - 1); state.dailyPops = Math.min(30, state.dailyPops + 1); }
        if (cell.color === 'sky') game.skyLeft = Math.max(0, game.skyLeft - 1);
        game.score += 10;
        neighbors(i).forEach(function (next) { if (game.board[next] && game.board[next].kind === 'box') boxes.add(next); });
      } else if (cell && cell.kind === 'box') boxes.add(i);
      game.board[i] = null;
    });
    boxes.forEach(function (i) { if (game.board[i] && game.board[i].kind === 'box') { game.board[i] = null; game.boxesLeft = Math.max(0, game.boxesLeft - 1); game.score += 100; } });
    applyGravity();
  }
  function useTool(kind, index) {
    if (state.game.status !== 'playing') return;
    if (state.boosters[kind] < 1) { showToast('No ' + kind + ' boosters left.'); return; }
    var color = state.game.board[index] && state.game.board[index].color;
    state.boosters[kind] -= 1; state.game.moves -= 1;
    clearBlast(affectedBy(kind, index, color, kind === 'rocket' && Math.random() < .5 ? 'column' : 'row'));
    selectedBooster = null; playTone(6);
    showToast(kind === 'rocket' ? 'Rocket cleared a lane!' : kind === 'bomb' ? 'Pop bomb cleared a burst!' : 'Disco star cleared a color!');
    checkLevel();
    if (state.game.status === 'playing' && anyGroup() < 0) shuffleCubes();
    save(); render();
  }
  function applyGravity() {
    for (var col = 0; col < SIZE; col++) {
      var end = SIZE - 1;
      while (end >= 0) {
        if (state.game.board[end * SIZE + col] && state.game.board[end * SIZE + col].kind === 'box') { end -= 1; continue; }
        var top = end;
        while (top >= 0 && !(state.game.board[top * SIZE + col] && state.game.board[top * SIZE + col].kind === 'box')) top -= 1;
        var segment = [];
        for (var row = end; row > top; row--) {
          var cell = state.game.board[row * SIZE + col];
          if (cell) segment.push(cell);
        }
        for (var fillRow = end; fillRow > top; fillRow--) {
          state.game.board[fillRow * SIZE + col] = segment[end - fillRow] || { kind: 'cube', color: randomColor() };
        }
        end = top - 1;
      }
    }
  }
  function shuffleCubes() {
    var slots = [], colors = [];
    state.game.board.forEach(function (cell, i) { if (cell && cell.kind === 'cube') { slots.push(i); colors.push(cell.color); } });
    for (var i = colors.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var temp = colors[i]; colors[i] = colors[j]; colors[j] = temp; }
    slots.forEach(function (slot, index) { state.game.board[slot].color = colors[index]; });
    if (anyGroup() < 0) state.game.board[slots[0]].color = state.game.board[slots[1]].color;
  }
  function checkLevel() {
    var game = state.game;
    if (game.berryLeft <= 0 && game.skyLeft <= 0 && game.boxesLeft <= 0) { winLevel(); return; }
    if (game.moves <= 0) { loseLevel(); }
  }
  function winLevel() {
    if (state.game.status !== 'playing') return;
    var stars = state.game.moves >= 15 ? 3 : state.game.moves >= 8 ? 2 : 1;
    state.game.status = 'won'; state.game.lastStars = stars;
    state.coins += 40 + 20 * stars; state.wins += 1;
    openModal('★', 'LEVEL CLEARED', 'A great big pop!', 'The parcel goals are done! Poppy and the puzzle pals earned ' + stars + ' star' + (stars === 1 ? '' : 's') + ' for the Toybox Trail.', '✦ ' + stars + ' stars · ● ' + (40 + 20 * stars) + ' coins', [
      { label: 'Next level', run: function () { state.level += 1; state.game = makeLevel(state.level); closeModal(); selectedBooster = null; save(); render(); } },
      { label: 'Stay on this level', secondary: true, run: closeModal }
    ]);
    save(); render();
  }
  function loseLevel() {
    if (state.game.status !== 'playing') return;
    state.game.status = 'lost'; state.lives = Math.max(0, state.lives - 1);
    var actions = [];
    if (state.coins >= 50) actions.push({ label: 'Add five moves · 50 coins', run: function () { state.coins -= 50; state.game.moves = 5; state.game.status = 'playing'; closeModal(); save(); render(); } });
    if (state.lives > 0) actions.push({ label: 'Try a fresh board', run: function () { state.game = makeLevel(state.level); closeModal(); save(); render(); } });
    else if (state.coins >= 80) actions.push({ label: 'Use 80 coins for one life', run: function () { state.coins -= 80; state.lives = 1; state.game = makeLevel(state.level); closeModal(); save(); render(); } });
    actions.push({ label: 'Keep looking at the board', secondary: true, run: closeModal });
    openModal('↻', 'PUZZLE PAUSED', state.lives > 0 ? 'Almost had it!' : 'Take a little break', 'This local level ran out of moves. Start a fresh board or use local demo coins to add a few more.', '', actions);
    save(); render();
  }
  function openModal(icon, kicker, title, copy, reward, actions) {
    byId('modal-icon').textContent = icon; byId('modal-kicker').textContent = kicker;
    byId('modal-title').textContent = title; byId('modal-copy').textContent = copy;
    byId('modal-reward').textContent = reward || '';
    var buttons = byId('modal-buttons'); buttons.replaceChildren();
    (actions || []).forEach(function (action, i) {
      var button = document.createElement('button'); button.type = 'button';
      button.className = 'modal-action' + (action.secondary ? ' secondary' : ''); button.textContent = action.label;
      button.addEventListener('click', function () { action.run(); }); buttons.appendChild(button);
    });
    byId('modal').hidden = false;
    var first = buttons.querySelector('button'); if (first) first.focus();
  }
  function closeModal() { byId('modal').hidden = true; }
  function showInfo(title, copy, action) { openModal('✦', 'PUZZLE PAL NOTE', title, copy, '', [{ label: action || 'Got it', run: closeModal }]); }
  function clickTile(index) {
    if (state.game.status !== 'playing') return;
    if (selectedBooster) { useTool(selectedBooster, index); return; }
    var tile = state.game.board[index];
    if (tile && tile.kind === 'special') { useSpecial(index); return; }
    var group = groupAt(index);
    if (group.length < 2) { showToast('That block needs a same-color neighbor.'); byId('board-message').textContent = 'Look for two or more blocks touching up, down, left, or right.'; return; }
    clearGroup(index, group);
  }
  function showHint() {
    var candidate = anyGroup();
    if (candidate < 0) { shuffleCubes(); render(); showToast('Blocks rearranged to reveal a move.'); return; }
    var group = new Set(groupAt(candidate));
    document.querySelectorAll('.tile').forEach(function (tile) { tile.classList.toggle('hint', group.has(Number(tile.dataset.index))); });
    byId('board-message').textContent = 'Poppy found a group of ' + group.size + ' blocks.';
    window.clearTimeout(hintTimer); hintTimer = window.setTimeout(function () { document.querySelectorAll('.tile.hint').forEach(function (tile) { tile.classList.remove('hint'); }); }, 1100);
  }
  function selectBooster(kind) {
    if (state.game.status !== 'playing') return;
    if (state.boosters[kind] <= 0) { showToast('No ' + kind + ' boosters left.'); return; }
    selectedBooster = selectedBooster === kind ? null : kind;
    byId('board-message').textContent = selectedBooster ? 'Choose a block to use the ' + (kind === 'disco' ? 'disco star' : kind) + '.' : 'Tap two or more touching blocks.';
    render();
  }
  function claimDaily() {
    if (state.dailyClaimed) { showInfo('Challenge complete', 'You already claimed today’s local mini-challenge reward.'); return; }
    if (state.dailyPops < 30) { showInfo('Daily mini-challenge', 'Pop ' + (30 - state.dailyPops) + ' more berry blocks in levels. The local reward is 40 coins.'); return; }
    state.dailyClaimed = true; state.coins += 40; save(); render();
    showInfo('A little bonus!', 'You collected 40 local coins for the daily mini-challenge.');
  }
  function sendCheer() {
    if (state.teamGiftClaimed) { showInfo('Cloud Club', 'Your pals already shared their one local demo life today. Keep popping blocks!'); return; }
    state.teamGiftClaimed = true; state.lives = Math.min(5, state.lives + 1); save(); render();
    showInfo('A cheer from Cloud Club!', state.lives === 5 ? 'Your life meter is full, but your pals sent a cheer anyway.' : 'Your pals shared one local demo life.');
  }
  function resetLevel() {
    if (state.game.status === 'playing' && state.game.moves !== state.game.startMoves) {
      openModal('↻', 'RESET LEVEL', 'Start this board again?', 'This restarts the current local puzzle and keeps your coins, lives, and boosters.', '', [
        { label: 'Restart level', run: function () { state.game = makeLevel(state.level); closeModal(); selectedBooster = null; save(); render(); } },
        { label: 'Keep playing', secondary: true, run: closeModal }
      ]);
      return;
    }
    state.game = makeLevel(state.level); selectedBooster = null; save(); render(); showToast('A fresh board is ready.');
  }
  function wireEvents() {
    byId('board').addEventListener('click', function (event) {
      var tile = event.target.closest('.tile'); if (tile) clickTile(Number(tile.dataset.index));
    });
    document.querySelectorAll('.booster').forEach(function (button) {
      button.addEventListener('click', function () { selectBooster(button.dataset.booster); });
    });
    byId('hint-button').addEventListener('click', showHint);
    byId('reset-button').addEventListener('click', resetLevel);
    byId('team-open').addEventListener('click', sendCheer);
    byId('cheer-button').addEventListener('click', sendCheer);
    byId('daily-help').addEventListener('click', claimDaily);
    byId('coin-help').addEventListener('click', function () { showInfo('Puzzle coins', 'Coins are local prototype points. Level wins and the daily mini-challenge add more; no purchase is connected.'); });
    byId('lives-help').addEventListener('click', function () { showInfo('Puzzle lives', 'A failed local level uses one life. Cloud Club can share one demo life, and an 80-coin refill is available when lives run out.'); });
    byId('sound-button').addEventListener('click', function () { state.soundOn = !state.soundOn; save(); render(); showToast(state.soundOn ? 'Sound cues on.' : 'Sound cues off.'); });
    byId('map-button').addEventListener('click', function () { showInfo('Toybox Trail', 'Level ' + state.level + ' is open. More trail stops would appear here in the full game.'); });
    byId('modal-x').addEventListener('click', closeModal);
    byId('modal').addEventListener('click', function (event) { if (event.target === byId('modal')) closeModal(); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !byId('modal').hidden) closeModal(); });
    byId('board').addEventListener('pointerover', function (event) {
      var tile = event.target.closest('.tile');
      if (!tile || selectedBooster || state.game.status !== 'playing') return;
      var group = groupAt(Number(tile.dataset.index));
      document.querySelectorAll('.tile.hover-group').forEach(function (node) { node.classList.remove('hover-group'); });
      if (group.length > 1) group.forEach(function (i) { var node = byId('board').querySelector('[data-index="' + i + '"]'); if (node) node.classList.add('hover-group'); });
    });
    byId('board').addEventListener('pointerleave', function () { document.querySelectorAll('.tile.hover-group').forEach(function (node) { node.classList.remove('hover-group'); }); });
  }
  wireEvents();
  render();
  save();
  if (state.game.status === 'won') {
    openModal('★', 'LEVEL CLEARED', 'A great big pop!', 'This saved local level was already cleared. Continue along the Toybox Trail.', '✦ ' + state.game.lastStars + ' stars', [
      { label: 'Next level', run: function () { state.level += 1; state.game = makeLevel(state.level); closeModal(); save(); render(); } },
      { label: 'Close', secondary: true, run: closeModal }
    ]);
  } else if (state.game.status === 'lost') {
    openModal('↻', 'PUZZLE PAUSED', 'Almost had it!', 'This saved local level ran out of moves. Restart the board to try again.', '', [{ label: 'Fresh board', run: function () { state.game = makeLevel(state.level); closeModal(); save(); render(); } }]);
  }
})();
