(function () {
  'use strict';

  var STORAGE_KEY = 'royal-match-ios-prototype-v1';
  var SIZE = 8;
  var COLORS = ['red', 'blue', 'yellow', 'green', 'purple'];
  var state;
  var selected = null;
  var busy = false;
  var toastTimer = 0;
  var modalAction = null;

  function freshState() {
    return {
      level: 12,
      moves: 24,
      lives: 5,
      coins: 120,
      stars: 7,
      goals: { red: 12, blue: 12, yellow: 12, crates: 4 },
      hammer: 2,
      shuffle: 1,
      board: createBoard(),
      won: false
    };
  }

  function loadState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.board) && saved.board.length === 64) {
        return saved;
      }
    } catch (error) { /* fall through to a fresh local session */ }
    return freshState();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* storage is optional */ }
  }

  function randomPiece() {
    return { kind: 'piece', color: COLORS[Math.floor(Math.random() * COLORS.length)], power: null };
  }

  function createBoard() {
    var board = [];
    var crates = [18, 19, 44, 45];
    for (var i = 0; i < SIZE * SIZE; i++) board.push(crates.indexOf(i) >= 0 ? { kind: 'crate', hp: 1 } : randomPiece());
    var attempts = 0;
    while (findMatchesFor(board).size && attempts < 500) {
      for (var j = 0; j < board.length; j++) {
        if (board[j].kind === 'piece') board[j] = randomPiece();
      }
      attempts++;
    }
    return board;
  }

  function index(row, col) { return row * SIZE + col; }
  function rowOf(i) { return Math.floor(i / SIZE); }
  function colOf(i) { return i % SIZE; }
  function inBounds(row, col) { return row >= 0 && row < SIZE && col >= 0 && col < SIZE; }
  function neighbors(i) {
    var r = rowOf(i), c = colOf(i), out = [];
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(function (pair) {
      if (inBounds(pair[0], pair[1])) out.push(index(pair[0], pair[1]));
    });
    return out;
  }

  function findMatchesFor(board) {
    var matched = new Set();
    for (var r = 0; r < SIZE; r++) {
      var run = [];
      for (var c = 0; c <= SIZE; c++) {
        var current = c < SIZE ? board[index(r, c)] : null;
        var same = current && current.kind === 'piece' && run.length && board[run[0]].color === current.color;
        if (same) run.push(index(r, c));
        else {
          if (run.length >= 3) run.forEach(function (cell) { matched.add(cell); });
          run = current && current.kind === 'piece' ? [index(r, c)] : [];
        }
      }
    }
    for (var c2 = 0; c2 < SIZE; c2++) {
      var run2 = [];
      for (var r2 = 0; r2 <= SIZE; r2++) {
        var current2 = r2 < SIZE ? board[index(r2, c2)] : null;
        var same2 = current2 && current2.kind === 'piece' && run2.length && board[run2[0]].color === current2.color;
        if (same2) run2.push(index(r2, c2));
        else {
          if (run2.length >= 3) run2.forEach(function (cell) { matched.add(cell); });
          run2 = current2 && current2.kind === 'piece' ? [index(r2, c2)] : [];
        }
      }
    }
    return matched;
  }

  function matchingGroups(board) {
    var groups = [];
    for (var r = 0; r < SIZE; r++) {
      var run = [];
      for (var c = 0; c <= SIZE; c++) {
        var current = c < SIZE ? board[index(r, c)] : null;
        var same = current && current.kind === 'piece' && run.length && board[run[0]].color === current.color;
        if (same) run.push(index(r, c));
        else {
          if (run.length >= 3) groups.push(run.slice());
          run = current && current.kind === 'piece' ? [index(r, c)] : [];
        }
      }
    }
    for (var c2 = 0; c2 < SIZE; c2++) {
      var run2 = [];
      for (var r2 = 0; r2 <= SIZE; r2++) {
        var current2 = r2 < SIZE ? board[index(r2, c2)] : null;
        var same2 = current2 && current2.kind === 'piece' && run2.length && board[run2[0]].color === current2.color;
        if (same2) run2.push(index(r2, c2));
        else {
          if (run2.length >= 3) groups.push(run2.slice());
          run2 = current2 && current2.kind === 'piece' ? [index(r2, c2)] : [];
        }
      }
    }
    return groups;
  }

  function adjacent(a, b) { return neighbors(a).indexOf(b) >= 0; }
  function swap(a, b) { var temp = state.board[a]; state.board[a] = state.board[b]; state.board[b] = temp; }
  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  function render() {
    document.getElementById('lives').textContent = Math.max(0, state.lives) + '/5';
    document.getElementById('coins').textContent = state.coins.toLocaleString('en-US');
    document.getElementById('level').textContent = state.level;
    document.getElementById('level-label').textContent = state.level;
    document.getElementById('moves').textContent = state.moves;
    document.getElementById('stars').textContent = state.stars;
    document.getElementById('castle-progress').style.width = Math.min(100, state.stars / 20 * 100) + '%';
    ['red', 'blue', 'yellow'].forEach(function (color) {
      document.getElementById('goal-' + color).textContent = Math.max(0, state.goals[color]);
    });
    document.getElementById('goal-crates').textContent = Math.max(0, state.goals.crates);
    document.getElementById('hammer-count').textContent = state.hammer;
    document.getElementById('shuffle-count').textContent = state.shuffle;
    renderBoard();
    document.getElementById('hammer').disabled = busy || state.hammer <= 0;
    document.getElementById('shuffle').disabled = busy || state.shuffle <= 0;
    document.getElementById('extra-moves').disabled = busy || state.coins < 60;
  }

  function renderBoard() {
    var host = document.getElementById('board');
    host.replaceChildren();
    state.board.forEach(function (rawCell, i) {
      var cell = rawCell || { kind: 'empty' };
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell' + (selected === i ? ' selected' : '') + (cell.kind === 'crate' ? ' crate' : '') + (cell.power ? ' power' : '');
      button.setAttribute('role', 'gridcell');
      button.dataset.index = i;
      button.setAttribute('aria-label', cell.kind === 'crate' ? '木箱' : (cell.kind === 'empty' ? '空格' : ((cell.color || '') + ' 棋子' + (cell.power ? ' 助推器' : ''))));
      if (cell.kind === 'piece') {
        var piece = document.createElement('span');
        piece.className = 'piece ' + cell.color;
        button.appendChild(piece);
        if (cell.power) {
          var mark = document.createElement('span');
          mark.className = 'power-mark power-' + cell.power;
          button.appendChild(mark);
        }
      }
      button.addEventListener('click', function () { choose(i); });
      host.appendChild(button);
    });
  }

  function choose(i) {
    if (busy || state.won || state.board[i].kind === 'crate') return;
    if (selected === null) {
      selected = i;
      renderBoard();
      return;
    }
    if (selected === i) {
      selected = null;
      renderBoard();
      return;
    }
    if (!adjacent(selected, i)) {
      selected = i;
      renderBoard();
      showToast('只能交换相邻棋子');
      return;
    }
    var first = selected;
    selected = null;
    performSwap(first, i);
  }

  async function performSwap(a, b) {
    busy = true;
    swap(a, b);
    render();
    await wait(140);
    var specialSwap = state.board[a].power && state.board[b].power;
    var matches = findMatchesFor(state.board);
    if (!matches.size && !specialSwap && !(state.board[a].power || state.board[b].power)) {
      swap(a, b);
      busy = false;
      render();
      showToast('这一步没有形成三消');
      return;
    }
    state.moves = Math.max(0, state.moves - 1);
    if (specialSwap) {
      var both = new Set();
      triggerPower(a, state.board[a], both);
      triggerPower(b, state.board[b], both);
      await clearCells(both, new Map());
    } else if (state.board[a].power && !matches.size) {
      var onlyA = new Set(); triggerPower(a, state.board[a], onlyA); await clearCells(onlyA, new Map());
    } else if (state.board[b].power && !matches.size) {
      var onlyB = new Set(); triggerPower(b, state.board[b], onlyB); await clearCells(onlyB, new Map());
    } else {
      await resolveMatches();
    }
    busy = false;
    render();
    save();
    if (checkWin()) finishWin();
    else if (state.moves <= 0) finishLoss();
  }

  async function resolveMatches() {
    var safety = 0;
    while (safety++ < 10) {
      var groups = matchingGroups(state.board);
      if (!groups.length) break;
      var matched = new Set();
      var crossings = new Map();
      groups.forEach(function (group) { group.forEach(function (i) { matched.add(i); }); });
      groups.forEach(function (group) {
        group.forEach(function (i) { crossings.set(i, (crossings.get(i) || 0) + 1); });
      });
      var powers = new Map();
      groups.forEach(function (group) {
        var origin = group[Math.floor(group.length / 2)];
        var cell = state.board[origin];
        if (!cell || cell.kind !== 'piece') return;
        if (group.length >= 5) powers.set(origin, { power: 'light', color: cell.color });
        else if (group.length === 4) powers.set(origin, { power: 'rocket', color: cell.color, dir: Math.random() > .5 ? 'row' : 'col' });
      });
      crossings.forEach(function (count, origin) {
        if (count < 2) return;
        var cell = state.board[origin];
        if (cell && cell.kind === 'piece') powers.set(origin, { power: 'tnt', color: cell.color });
      });
      state.board.forEach(function (cell, i) {
        if (cell && cell.kind === 'piece' && cell.power && matched.has(i)) triggerPower(i, cell, matched);
      });
      await clearCells(matched, powers);
      if (checkWin()) break;
    }
  }

  function triggerPower(i, cell, affected) {
    if (!cell || cell.kind !== 'piece') return;
    var r = rowOf(i), c = colOf(i);
    if (cell.power === 'rocket') {
      if (cell.dir === 'col') for (var rr = 0; rr < SIZE; rr++) affected.add(index(rr, c));
      else for (var cc = 0; cc < SIZE; cc++) affected.add(index(r, cc));
    } else if (cell.power === 'tnt') {
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) if (inBounds(r + dr, c + dc)) affected.add(index(r + dr, c + dc));
    } else if (cell.power === 'light') {
      var target = COLORS[Math.floor(Math.random() * COLORS.length)];
      state.board.forEach(function (other, j) { if (other && other.kind === 'piece' && other.color === target) affected.add(j); });
    }
    affected.add(i);
  }

  async function clearCells(cells, powers) {
    var normalized = new Set(cells);
    var extra = new Set();
    normalized.forEach(function (i) {
      var cell = state.board[i];
      if (cell && cell.kind === 'piece' && cell.power) triggerPower(i, cell, extra);
    });
    extra.forEach(function (i) { normalized.add(i); });
    normalized.forEach(function (i) {
      var cell = state.board[i];
      if (cell && cell.kind === 'piece' && state.goals[cell.color] > 0) state.goals[cell.color] = Math.max(0, state.goals[cell.color] - 1);
      neighbors(i).forEach(function (n) {
        var near = state.board[n];
        if (near && near.kind === 'crate') {
          near.hp -= 1;
          if (near.hp <= 0) { state.board[n] = null; state.goals.crates = Math.max(0, state.goals.crates - 1); }
        }
      });
    });
    normalized.forEach(function (i) {
      var p = powers.get(i);
      state.board[i] = p ? { kind: 'piece', color: p.color, power: p.power, dir: p.dir || null } : null;
    });
    render();
    await wait(165);
    dropPieces();
    render();
    await wait(110);
  }

  function dropPieces() {
    for (var c = 0; c < SIZE; c++) {
      var stack = [];
      for (var r = SIZE - 1; r >= 0; r--) {
        var cell = state.board[index(r, c)];
        if (cell) stack.push(cell);
      }
      for (var r2 = SIZE - 1; r2 >= 0; r2--) {
        state.board[index(r2, c)] = stack[SIZE - 1 - r2] || randomPiece();
      }
    }
  }

  function checkWin() { return state.goals.red <= 0 && state.goals.blue <= 0 && state.goals.yellow <= 0 && state.goals.crates <= 0; }

  function finishWin() {
    state.won = true;
    state.stars += 1;
    state.coins += 75;
    showModal('level-win', '关卡完成！', '城堡又恢复了一点光彩。你获得了 1 颗星星和 75 枚金币。', [{ text: '继续下一关', action: nextLevel }]);
    save();
  }

  function finishLoss() {
    if (state.won) return;
    state.lives = Math.max(0, state.lives - 1);
    state.won = true;
    showModal('level-loss', '步数用完了', '再试一次，先制造助推器，再处理角落里的木箱。', [{ text: '重新挑战', action: retryLevel }, { text: '加 5 步 · 60 金币', secondary: true, action: buyMoves }]);
    save();
  }

  function nextLevel() {
    state.level += 1;
    state.moves = 24;
    state.goals = { red: 12, blue: 12, yellow: 12, crates: 4 };
    state.board = createBoard();
    state.won = false;
    closeModal();
    render();
    save();
  }

  function retryLevel() {
    state.moves = 24;
    state.goals = { red: 12, blue: 12, yellow: 12, crates: 4 };
    state.board = createBoard();
    state.won = false;
    closeModal();
    render();
    save();
  }

  function buyMoves() {
    if (state.coins < 60) { showToast('金币不足'); return; }
    state.coins -= 60;
    state.moves += 5;
    state.won = false;
    closeModal();
    render();
    save();
    showToast('获得 5 步，继续挑战！');
  }

  function useHammer() {
    if (busy || state.hammer <= 0 || state.won) return;
    state.hammer -= 1;
    var candidates = state.board.map(function (cell, i) { return cell && cell.kind === 'piece' ? i : -1; }).filter(function (i) { return i >= 0; });
    var target = candidates[Math.floor(Math.random() * candidates.length)];
    if (target !== undefined) {
      if (state.goals[state.board[target].color] > 0) state.goals[state.board[target].color] -= 1;
      state.board[target] = randomPiece();
      render(); save(); showToast('锤子敲掉了一个棋子');
    }
  }

  function useShuffle() {
    if (busy || state.shuffle <= 0 || state.won) return;
    state.shuffle -= 1;
    state.board = createBoard();
    render(); save(); showToast('棋盘已重新洗牌');
  }

  function showToast(message) {
    var el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }

  function showModal(icon, title, copy, actions) {
    document.getElementById('modal-icon').textContent = icon === 'level-win' ? '♛' : '↻';
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-copy').textContent = copy;
    var host = document.getElementById('modal-actions');
    host.replaceChildren();
    actions.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'modal-action' + (item.secondary ? ' secondary' : '');
      button.textContent = item.text;
      button.addEventListener('click', item.action);
      host.appendChild(button);
    });
    document.getElementById('modal').hidden = false;
    modalAction = actions[0] && actions[0].action;
  }

  function closeModal() { document.getElementById('modal').hidden = true; modalAction = null; }

  function openSettings() {
    showModal('settings', '本地棋盘设置', '进度保存在当前浏览器。清除进度会回到第 12 关的演示状态。', [{ text: '关闭', action: closeModal }, { text: '清除进度', secondary: true, action: function () { localStorage.removeItem(STORAGE_KEY); state = freshState(); closeModal(); render(); showToast('已清除本地进度'); } }]);
  }

  document.getElementById('hammer').addEventListener('click', useHammer);
  document.getElementById('shuffle').addEventListener('click', useShuffle);
  document.getElementById('extra-moves').addEventListener('click', buyMoves);
  document.getElementById('coin-plus').addEventListener('click', function () { state.coins += 30; render(); save(); showToast('每日补给：+30 金币'); });
  document.getElementById('castle-button').addEventListener('click', function () { showToast('再获得 ' + Math.max(0, 20 - state.stars) + ' 颗星星即可完成花园'); });
  document.getElementById('settings').addEventListener('click', openSettings);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal').addEventListener('click', function (event) { if (event.target === this) closeModal(); });
  window.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeModal(); });

  state = loadState();
  render();
  save();
})();
