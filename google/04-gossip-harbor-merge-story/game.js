(function () {
  'use strict';
  var KEY = 'gossip-harbor-google-prototype-v1';
  var COLS = 6, ROWS = 5, CAPACITY = COLS * ROWS;
  var TYPES = { bean: { label: '咖啡豆', icons: ['🫘', '☕', '🥤'] }, bread: { label: '面包', icons: ['🍞', '🥪', '🌯'] }, fish: { label: '鲜鱼', icons: ['🐟', '🍣', '🍽️'] } };
  var ORDERS = [
    { id: 'coffee', name: '海盐咖啡', icon: '☕', type: 'bean', level: 2, reward: 75 },
    { id: 'sandwich', name: '海风三明治', icon: '🥪', type: 'bread', level: 2, reward: 90 },
    { id: 'seafood', name: '码头海鲜碗', icon: '🍣', type: 'fish', level: 2, reward: 110 }
  ];
  var state, selected = null, busy = false, toastTimer = 0;
  function emptyBoard() { return Array(CAPACITY).fill(null); }
  function fresh() {
    var b = emptyBoard();
    b[2] = { type: 'bean', level: 1 }; b[3] = { type: 'bean', level: 1 };
    b[8] = { type: 'bread', level: 1 }; b[9] = { type: 'bread', level: 1 };
    b[14] = { type: 'fish', level: 1 }; b[15] = { type: 'fish', level: 1 };
    return { energy: 24, maxEnergy: 24, coins: 160, stars: 3, clues: 0, orders: [], board: b, story: 0, renovation: 0, log: ['Quinn：新的一天，从清理厨房开始。'] };
  }
  function load() { try { var saved = JSON.parse(localStorage.getItem(KEY)); if (saved && Array.isArray(saved.board) && saved.board.length === CAPACITY) return Object.assign(fresh(), saved); } catch (e) {} return fresh(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function money(n) { return '◆ ' + Math.max(0, Math.floor(n)).toLocaleString('en-US'); }
  function itemName(item) { return TYPES[item.type].label + ' Lv.' + item.level; }
  function showToast(text) { var el = document.getElementById('toast'); el.textContent = text; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300); }
  function addLog(text) { state.log.unshift(text); state.log = state.log.slice(0, 4); }
  function render() {
    document.getElementById('energy').textContent = state.energy + '/' + state.maxEnergy;
    document.getElementById('coins').textContent = state.coins.toLocaleString('en-US');
    document.getElementById('stars').textContent = state.stars;
    document.getElementById('clues').textContent = state.clues;
    document.getElementById('story-progress').style.width = Math.min(100, state.clues / 4 * 100) + '%';
    document.getElementById('occupied').textContent = state.board.filter(Boolean).length;
    document.getElementById('renovation-level').textContent = state.renovation + '/3';
    document.getElementById('renovate').disabled = state.stars < 2 || state.renovation >= 3;
    document.getElementById('renovation-copy').textContent = state.renovation >= 3 ? '餐厅重新亮起灯光，海港的人们开始说起真相。' : '用星星擦亮旧招牌，海风会带来新客人。';
    renderBoard(); renderOrders(); renderLog();
  }
  function renderBoard() {
    var host = document.getElementById('board'); host.replaceChildren();
    state.board.forEach(function (item, i) {
      var button = document.createElement('button'); button.type = 'button'; button.className = 'cell' + (selected === i ? ' selected' : '') + (!item ? ' empty' : ''); button.dataset.index = i; button.setAttribute('role', 'gridcell'); button.setAttribute('aria-label', item ? itemName(item) : '空位');
      if (item) { var icon = document.createElement('span'); icon.className = 'item-icon'; icon.textContent = TYPES[item.type].icons[Math.min(item.level - 1, 2)]; button.appendChild(icon); var label = document.createElement('span'); label.className = 'item-label'; label.textContent = TYPES[item.type].label; button.appendChild(label); var level = document.createElement('span'); level.className = 'item-level'; level.textContent = 'L' + item.level; button.appendChild(level); }
      button.addEventListener('click', function () { choose(i); }); host.appendChild(button);
    });
  }
  function renderOrders() {
    var host = document.getElementById('orders-list'); host.replaceChildren(); var done = 0;
    ORDERS.forEach(function (order) {
      var completed = state.orders.indexOf(order.id) >= 0; if (completed) done++;
      var row = document.createElement('div'); row.className = 'order' + (completed ? ' done' : '');
      row.innerHTML = '<span class="order-icon">' + order.icon + '</span><div><b>' + order.name + '</b><small>' + (completed ? '已交付 · ' + money(order.reward) : '需要 ' + TYPES[order.type].label + ' Lv.' + order.level) + '</small></div><button type="button" ' + (completed ? 'disabled' : '') + '>' + (completed ? '完成' : '交付') + '</button>';
      if (!completed) row.querySelector('button').addEventListener('click', function () { deliver(order); }); host.appendChild(row);
    });
    document.getElementById('orders-done').textContent = done + '/' + ORDERS.length;
  }
  function renderLog() { var host = document.getElementById('log'); host.replaceChildren(); state.log.forEach(function (line) { var li = document.createElement('li'); li.textContent = line; host.appendChild(li); }); }
  function choose(i) {
    if (busy || !state.board[i]) return;
    if (selected === null) { selected = i; renderBoard(); return; }
    if (selected === i) { selected = null; renderBoard(); return; }
    if (state.board[selected].type !== state.board[i].type || state.board[selected].level !== state.board[i].level) { selected = i; renderBoard(); showToast('只能合并相同食材和等级'); return; }
    merge(selected, i);
  }
  function merge(a, b) {
    busy = true; var item = state.board[a]; state.board[a] = { type: item.type, level: Math.min(3, item.level + 1) }; state.board[b] = null; selected = null;
    if (item.level >= 3) { state.coins += 18; showToast('最高等级菜品换成 18 金币'); addLog('厨房：一份精致的' + TYPES[item.type].label + '完成了。'); } else { showToast('合并成功：' + itemName(state.board[a])); addLog('厨房：' + itemName(state.board[a]) + '准备好了。'); }
    save(); render(); setTimeout(function () { busy = false; render(); }, 120);
  }
  function generator() {
    if (state.energy < 2) { showToast('能量不足，稍后再来'); return; }
    var index = state.board.indexOf(null); if (index < 0) { showToast('棋盘已满，请先合并'); return; }
    var types = ['bean', 'bread', 'fish']; var type = types[(state.story + state.clues + index) % types.length]; state.board[index] = { type: type, level: 1 }; state.energy -= 2; addLog('厨房：找到一份' + TYPES[type].label + '。'); save(); render(); showToast('找到 ' + TYPES[type].label);
  }
  function hasItem(type, level) { return state.board.some(function (item) { return item && item.type === type && item.level >= level; }); }
  function deliver(order) {
    if (!hasItem(order.type, order.level)) { showToast('还缺少 ' + TYPES[order.type].label + ' Lv.' + order.level); return; }
    var idx = state.board.findIndex(function (item) { return item && item.type === order.type && item.level >= order.level; }); state.board[idx] = null; state.orders.push(order.id); state.coins += order.reward; state.clues = Math.min(4, state.clues + 1); state.story = Math.min(4, state.story + 1); addLog('顾客：订单已送达，得到一条新传闻。'); save(); render(); showToast('订单完成 · +' + order.reward + ' 金币');
    if (state.clues === 4) showModal('线索拼起来了', '后门的钥匙', '四条线索都指向码头仓库。Quinn 决定明天一早去看看。', [{ text: '继续调查', action: closeModal, primary: true }]);
  }
  function renovate() { if (state.renovation >= 3) return; if (state.stars < 2) { showToast('还需要 2 颗星星'); return; } state.stars -= 2; state.renovation++; addLog('翻修：餐厅的一处角落重新开放。'); save(); render(); showToast('翻修完成 · 餐厅更明亮了'); }
  function showModal(title, copy, actions) { var modal = document.getElementById('modal'); document.getElementById('modal-title').textContent = title; document.getElementById('modal-copy').textContent = copy; var host = document.getElementById('modal-actions'); host.replaceChildren(); (actions || [{ text: '关闭', action: closeModal }]).forEach(function (item) { var b = document.createElement('button'); b.type = 'button'; b.textContent = item.text; if (item.primary) b.className = 'primary'; b.addEventListener('click', item.action); host.appendChild(b); }); modal.hidden = false; }
  function closeModal() { document.getElementById('modal').hidden = true; }
  function openStory() { showModal('Brimwave Island · Chapter 1', state.clues ? state.clues + ' 条线索记录在 Quinn 的笔记里。' : 'Quinn 需要更多订单和邻居的消息，才能拼出昨晚发生的事。', [{ text: '查看笔记', action: function () { closeModal(); showToast('线索会在订单完成时更新'); } }, { text: '关闭', action: closeModal }]); }
  function openSettings() { showModal('本地餐厅设置', '这是一个单机原型，进度保存在当前浏览器。', [{ text: '关闭', action: closeModal }, { text: '清除进度', action: function () { localStorage.removeItem(KEY); state = fresh(); selected = null; closeModal(); save(); render(); showToast('进度已清除'); } }]); }
  document.getElementById('generator').addEventListener('click', generator); document.getElementById('clear-selection').addEventListener('click', function () { selected = null; renderBoard(); }); document.getElementById('renovate').addEventListener('click', renovate); document.getElementById('story-button').addEventListener('click', openStory); document.getElementById('settings').addEventListener('click', openSettings); document.getElementById('modal-close').addEventListener('click', closeModal); document.getElementById('modal').addEventListener('click', function (event) { if (event.target === this) closeModal(); }); document.getElementById('energy-plus').addEventListener('click', function () { state.energy = state.maxEnergy; save(); render(); showToast('潮汐补给：能量已恢复'); }); window.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeModal(); });
  state = load(); render(); save();
})();
