(function () {
  'use strict';

  var STORAGE_KEY = 'gossip-harbor-ios-prototype-v1';
  var ROWS = 6;
  var COLS = 5;
  var TOTAL = ROWS * COLS;
  var itemInfo = {
    coffee: { label: '咖啡', icon: '☕', color: 'coffee', tiers: ['咖啡豆', '黑咖啡', '拿铁', '海湾特调'] },
    bread: { label: '面包', icon: '▰', color: 'bread', tiers: ['面粉', '面包', '三明治', '海港拼盘'] },
    fish: { label: '海鲜', icon: '✦', color: 'fish', tiers: ['鲜鱼', '烤鱼', '鱼排', '海鲜盛宴'] }
  };
  var storyBeats = [
    { title: '回到 Brimwave', text: 'Quinn 站在旧餐厅门口。招牌还在，厨房却只剩半箱咖啡豆。先把订单做起来，岛民才愿意开口。' },
    { title: '一张匿名便笺', text: '送出第一批餐点后，柜台下露出一张便笺：“别相信码头边的笑脸。” 字迹像是 Quinn 认识的人。' },
    { title: '海风里的秘密', text: '餐厅恢复了一点光亮。有人在夜里动过后门，旧账本也少了一页。下一章的线索，藏在更远的海湾。' }
  ];
  var state;
  var selected = null;
  var toastTimer = 0;

  function freshState() {
    var board = Array(TOTAL).fill(null);
    board[2] = { type: 'coffee', tier: 1 }; board[3] = { type: 'coffee', tier: 1 };
    board[7] = { type: 'bread', tier: 1 }; board[8] = { type: 'bread', tier: 1 };
    board[12] = { type: 'fish', tier: 1 }; board[13] = { type: 'fish', tier: 1 };
    board[17] = { type: 'coffee', tier: 2 }; board[19] = { type: 'bread', tier: 2 };
    board[22] = { type: 'fish', tier: 2 };
    return { energy: 24, coins: 220, gems: 5, stars: 2, chapter: 1, clues: 0, renovation: 0, board: board, orders: [
      { type: 'coffee', tier: 2, reward: 55, done: false },
      { type: 'bread', tier: 2, reward: 65, done: false },
      { type: 'fish', tier: 2, reward: 75, done: false }
    ] };
  }

  function loadState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.board) && saved.board.length === TOTAL && Array.isArray(saved.orders)) return Object.assign(freshState(), saved);
    } catch (error) { /* use a clean local session */ }
    return freshState();
  }

  function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* storage is optional */ } }
  function moneyText(value) { return '₡' + Math.max(0, Math.floor(value)).toLocaleString('en-US'); }
  function itemName(item) { return itemInfo[item.type].tiers[Math.min(item.tier - 1, 3)]; }
  function showToast(message) { var el = document.getElementById('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300); }

  function render() {
    document.getElementById('energy').textContent = Math.max(0, state.energy) + '/50';
    document.getElementById('coins').textContent = state.coins.toLocaleString('en-US');
    document.getElementById('gems').textContent = state.gems;
    document.getElementById('chapter').textContent = state.chapter;
    document.getElementById('story-points').textContent = state.clues;
    document.getElementById('story-progress').style.width = Math.min(100, state.clues / 3 * 100) + '%';
    document.getElementById('story-title').textContent = state.renovation ? '海湾咖啡馆重新开张' : '修好海湾咖啡馆';
    document.getElementById('story-copy').textContent = state.renovation ? '新招牌亮起来了，但后门的秘密还没有解开。' : 'Quinn 回到岛上，先从一杯咖啡开始。';
    renderOrders(); renderBoard();
    var cost = renovationCost();
    document.getElementById('renovate-cost').textContent = state.renovation >= 4 ? '已完成' : moneyText(cost) + ' 翻修';
    document.getElementById('renovate-button').disabled = state.renovation >= 4 || state.coins < cost;
    document.getElementById('generate-food').disabled = state.energy < 2 || !state.board.some(function (cell) { return cell === null; });
  }

  function renderOrders() {
    var host = document.getElementById('order-list'); host.replaceChildren();
    var done = state.orders.filter(function (order) { return order.done; }).length;
    document.getElementById('order-count').textContent = done + ' / ' + state.orders.length;
    state.orders.forEach(function (order, index) {
      var info = itemInfo[order.type]; var card = document.createElement('article'); card.className = 'order-card' + (order.done ? ' done' : '');
      card.innerHTML = '<div class="order-top"><span class="order-icon ' + info.color + '">' + info.icon + '</span><span class="eyebrow">ORDER 0' + (index + 1) + '</span></div>' +
        '<strong>' + info.tiers[order.tier - 1] + '</strong><small>' + (order.done ? '已送达' : '奖励 ' + moneyText(order.reward)) + '</small>' +
        '<button class="serve-button" type="button" data-order="' + index + '" ' + (order.done ? 'disabled' : '') + '>' + (order.done ? '完成' : '交付订单') + '</button>';
      host.appendChild(card);
    });
    host.querySelectorAll('[data-order]').forEach(function (button) { button.addEventListener('click', function () { serveOrder(Number(button.dataset.order)); }); });
  }

  function renderBoard() {
    var host = document.getElementById('merge-board'); host.replaceChildren();
    state.board.forEach(function (cell, index) {
      var button = document.createElement('button'); button.type = 'button'; button.className = 'merge-cell'; button.dataset.index = index; button.setAttribute('role', 'gridcell');
      if (selected === index) button.classList.add('selected');
      if (!cell) { button.classList.add('empty'); button.setAttribute('aria-label', '空位'); }
      else {
        var info = itemInfo[cell.type]; button.setAttribute('aria-label', itemName(cell) + '，等级 ' + cell.tier);
        button.innerHTML = '<span class="cell-icon ' + info.color + '">' + info.icon + '</span><span class="tier-badge">T' + cell.tier + '</span>';
      }
      button.addEventListener('click', function () { chooseCell(index); }); host.appendChild(button);
    });
    var empty = document.createElement('button'); empty.type = 'button'; empty.className = 'merge-cell generator'; empty.setAttribute('role', 'gridcell'); empty.setAttribute('aria-label', '厨房车，生成食材'); empty.innerHTML = '<span class="cell-icon generator">☕</span><span class="tier-badge">厨房车</span>'; empty.addEventListener('click', generateFood);
    host.replaceChild(empty, host.children[0]);
  }

  function chooseCell(index) {
    var cell = state.board[index];
    if (!cell) { showToast('这里还没有食材'); return; }
    if (selected === null) { selected = index; document.getElementById('selection-hint').textContent = '再选一个同类食材'; renderBoard(); return; }
    if (selected === index) { selected = null; document.getElementById('selection-hint').textContent = '选择两个同类物品'; renderBoard(); return; }
    var first = state.board[selected]; var second = state.board[index];
    if (!first || !second || first.type !== second.type || first.tier !== second.tier) { selected = index; showToast('需要两个同类、同等级物品'); renderBoard(); return; }
    var target = Math.max(selected, index); var source = Math.min(selected, index);
    state.board[target] = { type: first.type, tier: Math.min(4, first.tier + 1) }; state.board[source] = null; selected = null;
    document.getElementById('selection-hint').textContent = '选择两个同类物品';
    save(); render(); showToast('合并成功：' + itemName(state.board[target]));
  }

  function generateFood() {
    if (state.energy < 2) { showToast('能量不足，先领取补给'); return; }
    var empty = state.board.findIndex(function (cell) { return cell === null; });
    if (empty < 0) { showToast('棋盘已满'); return; }
    var types = ['coffee', 'bread', 'fish']; var type = types[(state.energy + state.clues + empty) % types.length];
    state.energy -= 2; state.board[empty] = { type: type, tier: 1 }; save(); render(); showToast('厨房车产出：' + itemInfo[type].tiers[0]);
  }

  function findOrderItem(order) { return state.board.findIndex(function (cell) { return cell && cell.type === order.type && cell.tier === order.tier; }); }
  function serveOrder(index) {
    var order = state.orders[index]; if (!order || order.done) return;
    var found = findOrderItem(order); if (found < 0) { showToast('还没有 ' + itemInfo[order.type].tiers[order.tier - 1] + '，继续合并吧'); return; }
    state.board[found] = null; order.done = true; state.coins += order.reward; state.stars += 1; state.clues = Math.min(3, state.clues + 1);
    if (state.clues >= 3) state.chapter = 2;
    save(); render(); showToast('订单完成：+' + moneyText(order.reward) + '，获得一条线索');
  }

  function renovationCost() { return 180 + state.renovation * 140; }
  function renovate() {
    if (state.renovation >= 4) { showToast('餐厅已经焕然一新'); return; }
    var cost = renovationCost(); if (state.coins < cost) { showToast('金币不足，先完成顾客订单'); return; }
    state.coins -= cost; state.renovation += 1; state.clues = Math.min(3, state.clues + 1); save(); render(); showToast('餐厅翻修完成：第 ' + state.renovation + ' 项');
  }

  function showModal(icon, eyebrow, title, copy, actions) {
    document.getElementById('modal-icon').textContent = icon; document.getElementById('modal-eyebrow').textContent = eyebrow; document.getElementById('modal-title').textContent = title; document.getElementById('modal-copy').textContent = copy;
    var host = document.getElementById('modal-actions'); host.replaceChildren();
    (actions || [{ text: '关闭', action: closeModal }]).forEach(function (item) { var button = document.createElement('button'); button.type = 'button'; button.className = 'modal-action' + (item.secondary ? ' secondary' : ''); button.textContent = item.text; button.addEventListener('click', item.action); host.appendChild(button); });
    document.getElementById('modal').hidden = false;
  }
  function closeModal() { document.getElementById('modal').hidden = true; }
  function openStory() { var beat = storyBeats[Math.min(state.clues, storyBeats.length - 1)]; showModal('☼', 'ISLAND NOTES', beat.title, beat.text, [{ text: '记住了', action: closeModal }]); }
  function openFriends() { showModal('♧', 'BRIMWAVE CHAT', '岛民消息', '海风把几句闲话带到餐厅：码头附近有人见过一辆陌生的蓝色小船。完成更多订单，也许能问出它的主人。', [{ text: '关闭', action: closeModal }]); }
  function openSettings() { showModal('⚙', 'LOCAL SAVE', '本地棋盘设置', '进度保存在当前浏览器。清除进度会回到第一章的演示状态。', [{ text: '关闭', action: closeModal }, { text: '清除进度', secondary: true, action: function () { localStorage.removeItem(STORAGE_KEY); state = freshState(); selected = null; closeModal(); render(); showToast('本地进度已清除'); } }]); }

  document.getElementById('generate-food').addEventListener('click', generateFood);
  document.getElementById('energy-plus').addEventListener('click', function () { state.energy = Math.min(50, state.energy + 10); save(); render(); showToast('岛屿补给：+10 能量'); });
  document.getElementById('renovate-button').addEventListener('click', renovate);
  document.getElementById('friends-button').addEventListener('click', openFriends);
  document.getElementById('story-button').addEventListener('click', openStory);
  document.getElementById('settings').addEventListener('click', openSettings);
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal').addEventListener('click', function (event) { if (event.target === this) closeModal(); });
  window.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeModal(); });

  state = loadState(); render(); save();
})();
