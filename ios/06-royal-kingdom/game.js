'use strict';

(function () {
  const N = 8;
  const COUNT = N * N;
  const COLORS = ['rose', 'blue', 'gold', 'leaf', 'violet', 'aqua'];
  const GLYPHS = { rose: '♥', blue: '◆', gold: '★', leaf: '✿', violet: '✦', aqua: '●' };
  const NAMES = { rose: 'rose heart', blue: 'blue diamond', gold: 'gold star', leaf: 'green flower', violet: 'violet star', aqua: 'aqua orb' };
  const MAX_LIVES = 5;
  const LIFE_MS = 30 * 60 * 1000;
  const SAVE_KEY = 'royal-kingdom-crownfall-v1';
  const LEVELS = [
    { title: 'A Royal Welcome', brief: 'Clear the garden and crates to begin your journey.', grass: 16, crates: 6, moves: 24 },
    { title: 'The Garden Gate', brief: 'Open the path with a few clever matches.', grass: 18, crates: 7, moves: 24 },
    { title: 'A Wizard’s Errand', brief: 'Help the Wizard gather what the square needs.', grass: 20, crates: 8, moves: 25 },
    { title: 'Bella’s Courtyard', brief: 'Restore the courtyard for Princess Bella.', grass: 21, crates: 9, moves: 25 },
    { title: 'The Dark King’s Scouts', brief: 'Push back the scouts and protect the realm.', grass: 22, crates: 10, moves: 26 }
  ];
  const TASKS = [
    { name: 'Repair the fountain', cost: 1, district: 'Parliament Square', note: 'Water sparkles in the square once more.' },
    { name: 'Restore the royal garden', cost: 2, district: 'Parliament Square', note: 'The garden is blooming again.' },
    { name: 'Raise the clocktower', cost: 3, district: 'The University', note: 'A new tower watches over the valley.' },
    { name: 'Open the University', cost: 4, district: 'The University', note: 'The kingdom’s scholars return.' },
    { name: 'Build Princess Tower', cost: 5, district: 'Princess Tower', note: 'Princess Bella’s tower shines above the vale.' }
  ];
  const $ = function (id) { return document.getElementById(id); };
  const ui = {
    map: $('map-screen'), game: $('game-screen'), board: $('board'), modal: $('modal'),
    modalArt: $('modal-art'), modalEyebrow: $('modal-eyebrow'), modalTitle: $('modal-title'), modalCopy: $('modal-copy'), modalActions: $('modal-actions'),
    toast: $('toast'), lives: $('lives-count'), coins: $('coins-count'), stars: $('star-total'), level: $('map-level'), playNumber: $('play-number'),
    levelTitle: $('level-title'), levelBrief: $('level-brief'), bestStars: $('best-stars'), taskName: $('task-name'), taskCost: $('task-cost'), build: $('build-button'),
    district: $('district-name'), districtProgress: $('district-progress'), grass: $('grass-left'), crates: $('crates-left'), moves: $('moves-left'), score: $('score-value'),
    gameLevel: $('game-level'), status: $('game-status'), mission: $('mission-text'), hammerCount: $('hammer-count'), dailyDot: $('calendar-dot'),
    currentNode: $('current-node'), nextNode: $('next-node'), landmarks: $('landmarks')
  };
  const defaults = { level: 1, lives: MAX_LIVES, lifeTick: Date.now(), coins: 720, stars: 0, hammers: 2, buildings: 0, dailyClaimed: '', bestStars: {}, winStreak: 0 };
  let save = readSave();
  let round = null;
  let selected = null;
  let hammerMode = false;
  let busy = false;
  let suppressClick = false;
  let pointerStart = null;
  let toastTimer = 0;

  function readSave() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!data || typeof data !== 'object') return { ...defaults };
      return {
        ...defaults, ...data,
        level: Math.max(1, Number(data.level) || 1),
        lives: Math.max(0, Math.min(MAX_LIVES, Number(data.lives) || 0)),
        coins: Math.max(0, Number(data.coins) || 0), stars: Math.max(0, Number(data.stars) || 0),
        hammers: Math.max(0, Number(data.hammers) || 0), buildings: Math.max(0, Math.min(TASKS.length, Number(data.buildings) || 0)),
        bestStars: data.bestStars && typeof data.bestStars === 'object' ? data.bestStars : {},
        lifeTick: Number(data.lifeTick) || Date.now()
      };
    } catch (error) { return { ...defaults }; }
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (error) { /* Play remains available if storage is blocked. */ }
  }
  function today() {
    const date = new Date();
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function refreshLives() {
    if (save.lives >= MAX_LIVES) { save.lives = MAX_LIVES; save.lifeTick = Date.now(); return; }
    const elapsed = Math.max(0, Date.now() - save.lifeTick);
    const gained = Math.floor(elapsed / LIFE_MS);
    if (gained) {
      save.lives = Math.min(MAX_LIVES, save.lives + gained);
      save.lifeTick = save.lives === MAX_LIVES ? Date.now() : save.lifeTick + gained * LIFE_MS;
      persist();
    }
  }
  function configFor(level) {
    const base = LEVELS[Math.min(level - 1, LEVELS.length - 1)];
    if (level <= LEVELS.length) return base;
    const extra = level - LEVELS.length;
    return { title: ['A New Frontier', 'The Royal Crossing', 'Shadows at the Gate'][(extra - 1) % 3], brief: 'Keep the kingdom growing, one puzzle at a time.', grass: Math.min(30, base.grass + Math.floor(extra / 2)), crates: Math.min(16, base.crates + Math.floor(extra / 3)), moves: Math.max(20, base.moves - Math.floor(extra / 4)) };
  }
  function renderMap() {
    refreshLives();
    const config = configFor(save.level);
    const task = TASKS[save.buildings];
    ui.lives.textContent = String(save.lives);
    ui.coins.textContent = String(save.coins);
    ui.stars.textContent = String(save.stars);
    ui.level.textContent = String(save.level);
    ui.playNumber.textContent = String(save.level);
    ui.levelTitle.textContent = config.title;
    ui.levelBrief.textContent = config.brief;
    ui.bestStars.textContent = String(Number(save.bestStars[String(save.level)]) || 0);
    ui.currentNode.textContent = String(save.level);
    ui.nextNode.textContent = String(save.level + 1);
    ui.dailyDot.classList.toggle('claimed', save.dailyClaimed === today());
    if (task) {
      ui.taskName.textContent = task.name;
      ui.taskCost.textContent = String(task.cost);
      ui.build.disabled = save.stars < task.cost;
      ui.district.textContent = save.buildings >= 4 ? 'Princess Tower' : save.buildings >= 2 ? 'The University' : 'Parliament Square';
      ui.districtProgress.textContent = task.note;
    } else {
      ui.taskName.textContent = 'The vale is restored';
      ui.taskCost.textContent = '✓';
      ui.build.disabled = true;
      ui.district.textContent = 'Crownfall Vale';
      ui.districtProgress.textContent = 'A peaceful kingdom, restored.';
    }
    renderLandmarks();
  }
  function renderLandmarks() {
    if (!ui.landmarks) return;
    ui.landmarks.replaceChildren();
    const items = [
      ['landmark-fountain', 'fountain', '♧'], ['landmark-garden', 'flower garden', '✿ ✿'],
      ['landmark-clock', 'clocktower', '◷'], ['landmark-school', 'university banner', '⚑'],
      ['landmark-princess', 'princess tower banner', '♛']
    ];
    items.slice(0, save.buildings).forEach(function (item, index) {
      const span = document.createElement('span');
      span.className = 'landmark ' + item[0];
      span.setAttribute('aria-label', item[1]);
      span.setAttribute('data-built-index', String(index + 1));
      span.textContent = item[2];
      ui.landmarks.appendChild(span);
    });
  }
  function randomColor() { return COLORS[Math.floor(Math.random() * COLORS.length)]; }
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  }
  function makesTriple(board, index, color) {
    const row = Math.floor(index / N), col = index % N;
    if (col >= 2 && board[index - 1].gem.color === color && board[index - 2].gem.color === color) return true;
    if (row >= 2 && board[index - N].gem.color === color && board[index - N * 2].gem.color === color) return true;
    return false;
  }
  function swap(board, a, b) { const gem = board[a].gem; board[a].gem = board[b].gem; board[b].gem = gem; }
  function makeBoard(grassGoal, crateGoal) {
    const board = Array.from({ length: COUNT }, function () { return { gem: null, grass: false, crate: false }; });
    for (let i = 0; i < COUNT; i += 1) {
      let color = randomColor(), attempts = 0;
      while (attempts < 40 && makesTriple(board, i, color)) { color = randomColor(); attempts += 1; }
      board[i].gem = { color: color, special: null, axis: null };
    }
    const terrain = Array.from({ length: COUNT }, function (_, i) { return i; });
    shuffle(terrain);
    terrain.slice(0, grassGoal).forEach(function (i) { board[i].grass = true; });
    terrain.slice(grassGoal, grassGoal + crateGoal).forEach(function (i) { board[i].crate = true; });
    for (let attempt = 0; attempt < 30 && !hasLegalMove(board); attempt += 1) recolor(board);
    return board;
  }
  function findGroups(board) {
    const runs = [];
    for (let row = 0; row < N; row += 1) {
      let col = 0;
      while (col < N) {
        const start = col, gem = board[row * N + col].gem;
        if (!gem) { col += 1; continue; }
        while (col + 1 < N && board[row * N + col + 1].gem && board[row * N + col + 1].gem.color === gem.color) col += 1;
        if (col - start + 1 >= 3) runs.push({ color: gem.color, cells: Array.from({ length: col - start + 1 }, function (_, k) { return row * N + start + k; }), h: true, v: false, len: col - start + 1 });
        col += 1;
      }
    }
    for (let col = 0; col < N; col += 1) {
      let row = 0;
      while (row < N) {
        const start = row, gem = board[row * N + col].gem;
        if (!gem) { row += 1; continue; }
        while (row + 1 < N && board[(row + 1) * N + col].gem && board[(row + 1) * N + col].gem.color === gem.color) row += 1;
        if (row - start + 1 >= 3) runs.push({ color: gem.color, cells: Array.from({ length: row - start + 1 }, function (_, k) { return (start + k) * N + col; }), h: false, v: true, len: row - start + 1 });
        row += 1;
      }
    }
    const groups = [];
    runs.forEach(function (run) {
      const overlaps = groups.filter(function (group) { return group.color === run.color && run.cells.some(function (i) { return group.cells.has(i); }); });
      if (!overlaps.length) { groups.push({ color: run.color, cells: new Set(run.cells), h: run.h, v: run.v, maxRun: run.len, crosses: new Set() }); return; }
      const group = overlaps[0];
      run.cells.forEach(function (i) { if (group.cells.has(i)) group.crosses.add(i); group.cells.add(i); });
      group.h = group.h || run.h; group.v = group.v || run.v; group.maxRun = Math.max(group.maxRun, run.len);
      overlaps.slice(1).forEach(function (other) {
        other.cells.forEach(function (i) { group.cells.add(i); }); other.crosses.forEach(function (i) { group.crosses.add(i); });
        group.h = group.h || other.h; group.v = group.v || other.v; group.maxRun = Math.max(group.maxRun, other.maxRun); groups.splice(groups.indexOf(other), 1);
      });
    });
    return groups;
  }
  function hasMatches(board) { return findGroups(board).length > 0; }
  function hasLegalMove(board) {
    for (let i = 0; i < COUNT; i += 1) {
      const row = Math.floor(i / N), col = i % N;
      const neighbors = [];
      if (col < N - 1) neighbors.push(i + 1);
      if (row < N - 1) neighbors.push(i + N);
      for (const j of neighbors) {
        swap(board, i, j);
        const valid = hasMatches(board) || Boolean(board[i].gem && board[i].gem.special) || Boolean(board[j].gem && board[j].gem.special);
        swap(board, i, j);
        if (valid) return true;
      }
    }
    return false;
  }
  function recolor(board) {
    for (let i = 0; i < COUNT; i += 1) {
      let color = randomColor(), attempts = 0;
      while (attempts < 40 && makesTriple(board, i, color)) { color = randomColor(); attempts += 1; }
      if (board[i].gem) board[i].gem.color = color;
      else board[i].gem = { color: color, special: null, axis: null };
    }
  }
  function beginLevel(level) {
    refreshLives();
    if (save.lives <= 0) { showLives(); return; }
    const config = configFor(level || save.level);
    round = { level: level || save.level, moves: config.moves, score: 0, grassLeft: config.grass, cratesLeft: config.crates, board: makeBoard(config.grass, config.crates), clearing: new Set(), result: '' };
    selected = null; hammerMode = false; busy = false;
    ui.map.hidden = true; ui.game.hidden = false;
    ui.gameLevel.textContent = String(round.level);
    ui.mission.textContent = config.brief;
    ui.status.textContent = 'Match three or more royal gems to reach the goal.';
    $('streak-tag').hidden = save.winStreak < 2;
    drawBoard();
  }
  function updateGameHud() {
    if (!round) return;
    ui.grass.textContent = String(round.grassLeft); ui.crates.textContent = String(round.cratesLeft);
    ui.moves.textContent = String(round.moves); ui.score.textContent = String(round.score); ui.hammerCount.textContent = String(save.hammers);
    $('hammer-button').disabled = save.hammers <= 0 || busy;
    $('hammer-button').classList.toggle('active', hammerMode);
    $('shuffle-button').disabled = busy; $('shuffle-button').classList.remove('active');
    $('extra-button').disabled = busy || save.coins < 1900;
  }
  function drawBoard() {
    if (!round) return;
    ui.board.replaceChildren();
    round.board.forEach(function (cell, index) {
      const tile = document.createElement('button');
      const row = Math.floor(index / N) + 1, col = index % N + 1;
      tile.type = 'button'; tile.className = 'tile'; tile.dataset.index = String(index);
      tile.dataset.color = cell.gem ? cell.gem.color : ''; tile.dataset.grass = cell.grass ? 'true' : 'false';
      tile.dataset.crate = cell.crate ? 'true' : 'false'; tile.dataset.special = cell.gem && cell.gem.special ? cell.gem.special : '';
      tile.setAttribute('role', 'gridcell');
      tile.setAttribute('aria-label', 'Row ' + row + ', column ' + col + (cell.gem ? ', ' + NAMES[cell.gem.color] : ', empty') + (cell.grass ? ', garden' : '') + (cell.crate ? ', crate' : ''));
      if (cell.grass) tile.classList.add('has-grass'); if (cell.crate) tile.classList.add('has-crate');
      if (selected === index) tile.classList.add('selected'); if (round.clearing.has(index)) tile.classList.add('clearing');
      if (cell.gem && cell.gem.special) tile.classList.add('special-' + cell.gem.special);
      if (cell.gem) { const gem = document.createElement('span'); gem.className = 'gem gem-' + cell.gem.color; gem.textContent = GLYPHS[cell.gem.color]; tile.appendChild(gem); }
      if (cell.crate) { const crate = document.createElement('span'); crate.className = 'crate-mark'; crate.setAttribute('aria-hidden', 'true'); crate.textContent = '▧'; tile.appendChild(crate); }
      ui.board.appendChild(tile);
    });
    updateGameHud();
  }
  function adjacent(a, b) { return Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs((a % N) - (b % N)) === 1; }
  function select(index) { selected = selected === index ? null : index; drawBoard(); }
  async function handleTile(index) {
    if (!round || busy || round.result) return;
    if (hammerMode) {
      hammerMode = false;
      if (!save.hammers) { updateGameHud(); return; }
      save.hammers -= 1; persist(); busy = true;
      ui.status.textContent = 'The Builder’s hammer clears a gem.';
      await resolveChain([], [], { direct: [index] });
      busy = false; await afterAction(); return;
    }
    if (selected === null || selected === index) { select(index); return; }
    if (!adjacent(selected, index)) { select(index); return; }
    await attemptSwap(selected, index);
  }
  async function attemptSwap(first, second) {
    if (!round || busy || round.result) return;
    selected = null; swap(round.board, first, second);
    const groups = findGroups(round.board), one = round.board[first].gem, two = round.board[second].gem;
    const special = Boolean((one && one.special) || (two && two.special));
    if (!groups.length && !special) {
      swap(round.board, first, second); drawBoard(); ui.status.textContent = 'That swap needs a match. Try another pair.';
      const tiles = ui.board.querySelectorAll('.tile');
      [first, second].forEach(function (i) { if (tiles[i]) tiles[i].classList.add('bad-swap'); });
      return;
    }
    busy = true; round.moves = Math.max(0, round.moves - 1); updateGameHud();
    const lightColor = one && one.special ? (two && !two.special ? two.color : null) : (two && two.special && one ? one.color : null);
    await resolveChain(groups, special ? [first, second] : [], { direct: special ? [first, second] : [], lightColor: lightColor, hints: [first, second] });
    busy = false; await afterAction();
  }
  function makeSpecial(group) {
    if (group.h && group.v) return { type: 'tnt', axis: null };
    if (group.maxRun >= 5) return { type: 'light', axis: null };
    if (group.maxRun >= 4) return { type: 'rocket', axis: group.h ? 'row' : 'column' };
    return null;
  }
  async function resolveChain(groups, triggers, options) {
    const opts = options || {};
    let direct = (opts.direct || []).slice();
    let chain = 0;
    while (round && chain < 12 && (groups.length || triggers.length || direct.length)) {
      chain += 1;
      const clear = new Set(), preserved = new Map();
      groups.forEach(function (group) {
        const special = makeSpecial(group), cells = Array.from(group.cells);
        let keep = null;
        if (special) {
          keep = cells.find(function (i) { return opts.hints && opts.hints.indexOf(i) >= 0; });
          if (keep === undefined || keep === null) keep = group.crosses.values().next().value;
          if (keep === undefined || keep === null) keep = cells[Math.floor(cells.length / 2)];
          preserved.set(keep, special);
        }
        cells.forEach(function (i) { if (i !== keep) clear.add(i); });
      });
      direct.concat(triggers).forEach(function (i) { clear.add(i); });
      const queue = [], queued = new Set();
      function addCell(i) {
        if (i < 0 || i >= COUNT || preserved.has(i)) return;
        const cell = round.board[i]; if (!cell || !cell.gem) return;
        clear.add(i);
        if (cell.gem.special && !queued.has(i)) { queued.add(i); queue.push(i); }
      }
      Array.from(clear).forEach(addCell);
      triggers.forEach(addCell);
      while (queue.length) {
        const i = queue.shift(), gem = round.board[i] && round.board[i].gem;
        if (!gem || !gem.special) continue;
        const row = Math.floor(i / N), col = i % N;
        if (gem.special === 'rocket') {
          if (gem.axis === 'column') for (let r = 0; r < N; r += 1) addCell(r * N + col);
          else for (let c = 0; c < N; c += 1) addCell(row * N + c);
        } else if (gem.special === 'tnt') {
          for (let r = Math.max(0, row - 1); r <= Math.min(N - 1, row + 1); r += 1) for (let c = Math.max(0, col - 1); c <= Math.min(N - 1, col + 1); c += 1) addCell(r * N + c);
        } else if (gem.special === 'light') {
          const color = opts.lightColor || gem.color;
          round.board.forEach(function (cell, target) { if (cell.gem && cell.gem.color === color) addCell(target); });
        }
      }
      preserved.forEach(function (special, i) {
        if (round.board[i].gem) { round.board[i].gem.special = special.type; round.board[i].gem.axis = special.axis; }
        clear.delete(i);
      });
      if (!clear.size) break;
      round.clearing = new Set(clear); drawBoard(); await pause(110);
      let cleared = 0;
      clear.forEach(function (i) {
        const cell = round.board[i]; if (!cell) return;
        if (cell.grass) { cell.grass = false; round.grassLeft = Math.max(0, round.grassLeft - 1); }
        if (cell.crate) { cell.crate = false; round.cratesLeft = Math.max(0, round.cratesLeft - 1); }
        if (cell.gem) cleared += 1;
        cell.gem = null;
      });
      round.clearing.clear(); round.score += cleared * 50 + Math.max(0, cleared - 3) * 15;
      dropAndRefill(); drawBoard();
      direct = []; triggers = []; groups = findGroups(round.board);
      if (!groups.length) break;
      await pause(80);
    }
  }
  function dropAndRefill() {
    for (let col = 0; col < N; col += 1) {
      const gems = [];
      for (let row = N - 1; row >= 0; row -= 1) { const gem = round.board[row * N + col].gem; if (gem) gems.push(gem); }
      let next = 0;
      for (let row = N - 1; row >= 0; row -= 1) round.board[row * N + col].gem = next < gems.length ? gems[next++] : { color: randomColor(), special: null, axis: null };
    }
  }
  async function afterAction() {
    if (!round) return;
    drawBoard();
    if (round.grassLeft <= 0 && round.cratesLeft <= 0) { finish(true); return; }
    if (round.moves <= 0) { finish(false); return; }
    if (!hasLegalMove(round.board)) { for (let attempt = 0; attempt < 30 && !hasLegalMove(round.board); attempt += 1) recolor(round.board); drawBoard(); ui.status.textContent = 'The board has been shuffled to make a new move.'; return; }
    ui.status.textContent = 'Keep matching: ' + round.grassLeft + ' garden tiles and ' + round.cratesLeft + ' crates remain.';
  }
  function finish(won) {
    if (!round || round.result) return;
    round.result = won ? 'won' : 'lost'; busy = true;
    if (won) {
      const level = round.level, stars = round.moves >= 8 ? 3 : round.moves >= 3 ? 2 : 1;
      const previous = Number(save.bestStars[String(level)]) || 0;
      save.bestStars[String(level)] = Math.max(previous, stars);
      save.stars += Math.max(0, stars - previous);
      save.coins += 50 + Math.floor(round.score / 1000) * 10;
      save.level = Math.max(save.level, level + 1); save.winStreak += 1; persist(); renderMap();
      ui.status.textContent = 'Victory! The kingdom earns ' + stars + ' star' + (stars === 1 ? '' : 's') + '.';
      modal({ art: '♛', eyebrow: 'LEVEL COMPLETE', title: 'A splendid victory!', copy: 'You cleared the goal with ' + round.moves + ' moves left, earned ' + stars + ' star' + (stars === 1 ? '' : 's') + ', and received coins for the kingdom.', actions: [{ label: 'Continue', primary: true, run: function () { round = null; busy = false; closeModal(); ui.game.hidden = true; ui.map.hidden = false; renderMap(); } }] });
    } else {
      if (save.lives === MAX_LIVES) save.lifeTick = Date.now();
      save.lives = Math.max(0, save.lives - 1); save.winStreak = 0; persist(); renderMap();
      ui.status.textContent = 'Out of moves. The kingdom needs another try.';
      modal({ art: '⚒', eyebrow: 'LEVEL ENDED', title: 'So close, builder!', copy: 'You ran out of moves with ' + round.grassLeft + ' garden tiles and ' + round.cratesLeft + ' crates left. Your level progress is ready for another attempt.', actions: [
        { label: save.lives > 0 ? 'Try again' : 'Refill a life', primary: true, run: function () { closeModal(); if (save.lives > 0) beginLevel(round.level); else showLives(function () { if (save.lives > 0) beginLevel(round.level); }); } },
        { label: 'Kingdom', run: function () { round = null; busy = false; closeModal(); ui.game.hidden = true; ui.map.hidden = false; renderMap(); } }
      ] });
    }
  }
  function pause(ms) { return new Promise(function (resolve) { window.setTimeout(resolve, ms); }); }
  function toast(message) {
    ui.toast.textContent = message; ui.toast.classList.add('show'); window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { ui.toast.classList.remove('show'); }, 2100);
  }
  function closeModal() { ui.modal.hidden = true; }
  function modal(config) {
    ui.modalArt.textContent = config.art || '♛'; ui.modalEyebrow.textContent = config.eyebrow || 'CROWNFALL VALE';
    ui.modalTitle.textContent = config.title || 'Royal Kingdom'; ui.modalCopy.textContent = config.copy || ''; ui.modalActions.replaceChildren();
    if (config.details) {
      const list = document.createElement('div'); list.className = 'modal-list';
      config.details.forEach(function (item) {
        const article = document.createElement('article'), icon = document.createElement('span'), text = document.createElement('div'), title = document.createElement('b'), copy = document.createElement('small');
        icon.textContent = item.icon || '✦'; title.textContent = item.title; copy.textContent = item.copy; text.append(title, copy); article.append(icon, text); list.appendChild(article);
      });
      ui.modalActions.appendChild(list);
    }
    (config.actions || [{ label: 'Close', primary: true, run: closeModal }]).forEach(function (action) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'modal-action' + (action.primary ? '' : ' secondary');
      button.textContent = action.label; button.disabled = Boolean(action.disabled); button.addEventListener('click', action.run); ui.modalActions.appendChild(button);
    });
    ui.modal.hidden = false;
    const first = ui.modalActions.querySelector('button'); if (first) first.focus({ preventScroll: true });
  }
  function showLives(afterRefill) {
    refreshLives();
    const full = save.lives >= MAX_LIVES, canBuy = !full && save.coins >= 450;
    const actions = [];
    if (!full) actions.push({ label: canBuy ? 'Refill 1 life · 450 coins' : 'Need 450 coins to refill', primary: true, disabled: !canBuy, run: function () { save.coins -= 450; save.lives += 1; save.lifeTick = Date.now(); persist(); renderMap(); closeModal(); toast('One life restored.'); if (afterRefill) afterRefill(); } });
    actions.push({ label: 'Close', run: closeModal });
    modal({ art: '♥', eyebrow: 'LIVES', title: full ? 'All lives are full' : 'Take a breath, noble builder', copy: full ? 'After a loss, one life returns every 30 minutes.' : 'You have ' + save.lives + ' of 5 lives. One life returns every 30 minutes, or refill one for 450 earned coins.', actions: actions });
  }
  function showDaily() {
    const claimed = save.dailyClaimed === today();
    modal({ art: '▦', eyebrow: 'ROYAL CALENDAR', title: claimed ? 'Today’s chest is claimed' : 'A gift for the kingdom', copy: claimed ? 'Come back tomorrow for another daily reward.' : 'Claim 250 coins and one Builder’s Hammer. Your daily gift is saved on this device.', details: [{ icon: '◉', title: '250 coins', copy: 'Earned coins can refill a life or add five moves.' }, { icon: '⚒', title: '1 Builder’s Hammer', copy: 'Clear one gem from a puzzle board.' }], actions: claimed ? [{ label: 'Close', primary: true, run: closeModal }] : [
      { label: 'Claim reward', primary: true, run: function () { save.dailyClaimed = today(); save.coins += 250; save.hammers += 1; persist(); renderMap(); closeModal(); toast('Daily gift claimed: 250 coins and a hammer.'); } },
      { label: 'Later', run: closeModal }
    ] });
  }
  function buildLandmark() {
    const task = TASKS[save.buildings];
    if (!task) { toast('The valley’s landmarks are restored.'); return; }
    if (save.stars < task.cost) { toast('Earn more stars by completing levels.'); return; }
    save.stars -= task.cost; save.buildings += 1; persist(); renderMap(); toast(task.note);
  }
  function panel(name) {
    const content = {
      Events: { art: '✦', eyebrow: 'KINGDOM EVENTS', title: 'A calendar of adventures', copy: 'This offline slice shows where rotating events would live. Store evidence lists daily calendars, character journeys, collections and limited events.', details: [{ icon: '♛', title: 'King’s Journey', copy: 'Play levels to move along a short event trail.' }, { icon: '▦', title: 'Daily calendar', copy: 'Claim a local reward once per day.' }] },
      Collection: { art: '♙', eyebrow: 'ROYAL COLLECTION', title: 'The album is waiting', copy: 'Card and seasonal pass rules are not defined by the supplied evidence, so this local prototype keeps the album informational.', details: [{ icon: '✦', title: 'Royal family', copy: 'King Richard, Princess Bella and the Wizard.' }, { icon: '☾', title: 'Dark King', copy: 'The story chapter appears as the kingdom expands.' }] },
      Team: { art: '⚑', eyebrow: 'ROYAL ALLIANCE', title: 'Find your people', copy: 'The store evidence mentions friends and team activities. Accounts, chat and leaderboards need a live service and are outside this offline demo.', details: [{ icon: '♜', title: 'Kingdom friends', copy: 'Cooperative features would appear here.' }, { icon: '★', title: 'Leaderboard', copy: 'Compare progress when connected to a service.' }] },
      Profile: { art: '♙', eyebrow: 'PLAYER PROFILE', title: 'Noble Builder', copy: 'Your progress is saved in this browser. Complete levels to collect stars and coins, then use stars to restore landmarks.', details: [{ icon: '♥', title: 'Lives', copy: save.lives + ' of 5 ready.' }, { icon: '★', title: 'Stars', copy: save.stars + ' available for projects.' }] },
      Story: { art: '☾', eyebrow: 'STORY CHAPTER', title: 'The Dark King approaches', copy: 'King Richard, Princess Bella and the Wizard prepare Crownfall Vale. Clear puzzles to repair the realm and push back the Dark King’s scouts.', details: [{ icon: '♛', title: 'King Richard', copy: 'Lead the royal family through the valley.' }, { icon: '✧', title: 'The Wizard', copy: 'Keep watch for new puzzle tools.' }] },
      Journey: { art: '♛', eyebrow: 'LIMITED EVENT', title: 'King’s Journey', copy: 'A rotating event can add rewards to ordinary levels. This prototype keeps a local event card and does not connect to a server.', details: [{ icon: '✦', title: 'Next reward', copy: 'Win a level to receive coins and stars.' }, { icon: '▦', title: 'Daily gift', copy: 'Open the calendar to claim today’s gift.' }] }
    };
    const item = content[name] || content.Events;
    modal({ ...item, actions: [{ label: 'Close', primary: true, run: closeModal }] });
  }
  function shuffleBoard() {
    if (!round || busy || round.result) return;
    busy = true; let tries = 0;
    do { recolor(round.board); tries += 1; } while (tries < 30 && (hasMatches(round.board) || !hasLegalMove(round.board)));
    busy = false; drawBoard(); ui.status.textContent = 'The gems have been shuffled. Choose a new match.';
  }
  function extraMoves() {
    if (!round || busy || round.result) return;
    if (save.coins < 1900) { toast('Complete levels and daily rewards to earn coins.'); return; }
    save.coins -= 1900; round.moves += 5; persist(); updateGameHud(); toast('Five moves added.');
  }

  ui.board.addEventListener('click', function (event) {
    const tile = event.target.closest('.tile'); if (!tile) return;
    if (suppressClick) { suppressClick = false; return; }
    handleTile(Number(tile.dataset.index));
  });
  ui.board.addEventListener('pointerdown', function (event) {
    const tile = event.target.closest('.tile'); if (tile) pointerStart = { index: Number(tile.dataset.index), x: event.clientX, y: event.clientY };
  });
  ui.board.addEventListener('pointerup', function (event) {
    const start = pointerStart; pointerStart = null; if (!start) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    const next = Math.abs(dx) >= Math.abs(dy) ? start.index + (dx > 0 ? 1 : -1) : start.index + (dy > 0 ? N : -N);
    suppressClick = true;
    window.setTimeout(function () { suppressClick = false; }, 0);
    if (next >= 0 && next < COUNT && adjacent(start.index, next)) attemptSwap(start.index, next);
  });
  $('play-level').addEventListener('click', function () { beginLevel(save.level); });
  ui.build.addEventListener('click', buildLandmark);
  $('back-button').addEventListener('click', function () {
    if (!round || round.result) return;
    modal({ art: '♛', eyebrow: 'PAUSE', title: 'Return to the kingdom?', copy: 'Leaving ends this puzzle attempt. A life is only used when you run out of moves.', actions: [
      { label: 'Keep playing', primary: true, run: closeModal },
      { label: 'Leave level', run: function () { round = null; selected = null; hammerMode = false; busy = false; closeModal(); ui.game.hidden = true; ui.map.hidden = false; renderMap(); } }
    ] });
  });
  $('quit-button').addEventListener('click', function () { $('back-button').click(); });
  $('pause-button').addEventListener('click', function () {
    modal({ art: 'Ⅱ', eyebrow: 'PAUSE', title: 'Take your time', copy: 'Your current board stays ready while this pause panel is open.', actions: [
      { label: 'Resume puzzle', primary: true, run: closeModal },
      { label: 'Leave level', run: function () { round = null; busy = false; closeModal(); ui.game.hidden = true; ui.map.hidden = false; renderMap(); } }
    ] });
  });
  $('hammer-button').addEventListener('click', function () {
    if (!round || busy) return;
    if (!save.hammers) { toast('Claim the daily calendar for another hammer.'); return; }
    hammerMode = !hammerMode; updateGameHud(); ui.status.textContent = hammerMode ? 'Choose a gem to clear with the Builder’s hammer.' : 'Hammer cancelled.';
  });
  $('shuffle-button').addEventListener('click', shuffleBoard);
  $('extra-button').addEventListener('click', extraMoves);
  $('lives-button').addEventListener('click', function () { showLives(); });
  $('coins-button').addEventListener('click', function () {
    modal({ art: '◉', eyebrow: 'KINGDOM COINS', title: 'Earn coins as you play', copy: 'A level victory grants coins, and the daily calendar gives a local reward. Five extra moves cost 1,900 coins in this prototype.', details: [{ icon: '♛', title: 'Level victories', copy: 'Win a puzzle to earn coins based on your score.' }, { icon: '▦', title: 'Daily calendar', copy: 'Claim 250 coins and a hammer once each day.' }], actions: [
      { label: 'Open daily calendar', primary: true, run: function () { closeModal(); showDaily(); } }, { label: 'Close', run: closeModal }
    ] });
  });
  $('calendar-button').addEventListener('click', showDaily);
  $('profile-button').addEventListener('click', function () { panel('Profile'); });
  $('dark-king-button').addEventListener('click', function () { panel('Story'); });
  $('event-button').addEventListener('click', function () { panel('Journey'); });
  document.querySelectorAll('.nav-item[data-panel]').forEach(function (button) { button.addEventListener('click', function () { panel(button.dataset.panel); }); });
  document.querySelectorAll('.nav-item[data-screen="map"]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (round && !round.result) { toast('Finish or leave the level to return to the kingdom.'); return; }
      round = null; ui.game.hidden = true; ui.map.hidden = false; renderMap();
    });
  });
  $('modal-close').addEventListener('click', closeModal);
  ui.modal.addEventListener('click', function (event) { if (event.target === ui.modal) closeModal(); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !ui.modal.hidden) closeModal(); });

  renderMap();
  window.setInterval(function () { const lives = save.lives; refreshLives(); if (lives !== save.lives) renderMap(); }, 60000);
})();
