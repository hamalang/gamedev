(function () {
  'use strict';

  var STORAGE_KEY = 'dice-districts-google-play-v1';
  var multipliers = [1, 2, 5, 10];
  var landmarks = [
    { name: '海湾码头', icon: '≈', baseCost: 220 },
    { name: '灯塔广场', icon: '▲', baseCost: 340 },
    { name: '云帆酒店', icon: '▥', baseCost: 480 }
  ];
  var stickers = [
    { id: 'compass', name: '旧城罗盘', icon: '⌖' },
    { id: 'ferry', name: '海湾渡轮', icon: '≈' },
    { id: 'cafe', name: '街角咖啡', icon: '●' },
    { id: 'lantern', name: '金色灯笼', icon: '✦' },
    { id: 'parade', name: '嘉年华', icon: '◎' },
    { id: 'star', name: '城市之星', icon: '★' }
  ];
  var tiles = [
    { name: 'GO', icon: '➜', kind: 'start', short: '出发' },
    { name: '海风街', icon: '⌂', kind: 'rent', landmark: 0 },
    { name: '嘉年华', icon: '★', kind: 'event' },
    { name: '渡轮站', icon: '▰', kind: 'rail' },
    { name: '灯塔路', icon: '▲', kind: 'rent', landmark: 1 },
    { name: '城市税', icon: '¤', kind: 'tax' },
    { name: '惊喜箱', icon: '◇', kind: 'chest' },
    { name: '港湾巷', icon: '⌂', kind: 'rent', landmark: 0 },
    { name: '机会', icon: '✦', kind: 'chance' },
    { name: '中央车站', icon: '▰', kind: 'rail' },
    { name: '灯塔路', icon: '▲', kind: 'rent', landmark: 1 },
    { name: '突袭', icon: '▣', kind: 'bank' },
    { name: '云帆街', icon: '▥', kind: 'rent', landmark: 2 },
    { name: '社区日', icon: '★', kind: 'event' },
    { name: '海洋馆', icon: '◉', kind: 'rent', landmark: 2 },
    { name: '维修费', icon: '¤', kind: 'tax' },
    { name: '惊喜箱', icon: '◇', kind: 'chest' },
    { name: '晨光路', icon: '⌂', kind: 'rent', landmark: 0 },
    { name: '机会', icon: '✦', kind: 'chance' },
    { name: '滨海铁路', icon: '▰', kind: 'rail' },
    { name: '云帆街', icon: '▥', kind: 'rent', landmark: 2 },
    { name: '停工', icon: '⚑', kind: 'shutdown' },
    { name: '灯塔路', icon: '▲', kind: 'rent', landmark: 1 },
    { name: '嘉年华', icon: '★', kind: 'event' }
  ];
  var path = [];
  for (var c = 6; c >= 0; c--) path.push([6, c]);
  for (var r = 5; r >= 0; r--) path.push([r, 0]);
  for (var c2 = 1; c2 <= 6; c2++) path.push([0, c2]);
  for (var r2 = 1; r2 <= 5; r2++) path.push([r2, 6]);

  var state = loadState();
  var busy = false;
  var toastTimer = 0;
  var eventTiles = {
    start: '经过 GO 获得现金和骰子',
    rent: '地标街区收取租金',
    rail: '铁路为嘉年华增加人气',
    event: '参加海湾嘉年华',
    bank: '翻开金库卡牌，带走奖励',
    shutdown: '尝试让对手地标停工',
    tax: '支付城市维护费用',
    chest: '打开一个城市惊喜箱',
    chance: '抽取一张机会卡'
  };

  function freshState() {
    return {
      position: 0, money: 1250, dice: 35, multiplier: 1, shields: 2,
      levels: [0, 0, 0], event: 0, netWorth: 1250, board: 1,
      rounds: 0, stickers: [], heists: 0, cityCompleted: 0
    };
  }

  function loadState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.levels) && saved.levels.length === 3) {
        return Object.assign(freshState(), saved);
      }
    } catch (error) { /* Start a clean local game when saved data is unreadable. */ }
    return freshState();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* The session still works without storage. */ }
  }

  function moneyText(value) {
    var amount = Math.floor(value);
    if (amount >= 1000000) return '$' + (amount / 1000000).toFixed(1) + 'M';
    if (amount >= 10000) return '$' + (amount / 1000).toFixed(1) + 'K';
    return '$' + amount.toLocaleString('en-US');
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (char) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
    });
  }

  function upgradeCost(index) {
    return Math.round(landmarks[index].baseCost * Math.pow(1.46, state.levels[index]));
  }

  function getTotalLevels() {
    return state.levels.reduce(function (sum, level) { return sum + level; }, 0);
  }

  function render() {
    document.getElementById('money').textContent = moneyText(state.money);
    document.getElementById('dice').textContent = state.dice;
    document.getElementById('net-worth').textContent = moneyText(state.netWorth);
    document.getElementById('shields').textContent = state.shields;
    document.getElementById('city-title').textContent = state.board === 1 ? '海湾新城' : '云顶海岸';
    document.getElementById('board-number').textContent = String(state.board).padStart(2, '0');
    var built = state.levels.filter(function (level) { return level > 0; }).length;
    document.getElementById('landmark-count').textContent = built + ' / 3';
    var completion = Math.min(100, Math.round(getTotalLevels() / 9 * 100));
    document.getElementById('city-progress-label').textContent = completion + '%';
    document.getElementById('city-progress').style.width = completion + '%';
    document.getElementById('event-points').textContent = Math.min(state.event, 40) + ' / 40';
    document.getElementById('event-progress').style.width = Math.min(100, state.event / 40 * 100) + '%';
    document.getElementById('roll-cost').textContent = '消耗 ' + state.multiplier + ' 🎲';
    renderMultipliers();
    renderBoard();
    var hasSticker = state.stickers.length > 0;
    document.getElementById('album-dot').classList.toggle('visible', hasSticker && state.stickers.length < stickers.length);
    document.getElementById('roll-button').disabled = busy || state.dice < state.multiplier;
  }

  function renderMultipliers() {
    var host = document.getElementById('multipliers');
    host.replaceChildren();
    multipliers.forEach(function (value) {
      var button = document.createElement('button');
      button.className = 'mult-button' + (state.multiplier === value ? ' selected' : '');
      button.type = 'button';
      button.textContent = '×' + value;
      button.disabled = busy || state.dice < value;
      button.addEventListener('click', function () { state.multiplier = value; save(); render(); });
      host.appendChild(button);
    });
  }

  function renderLandmarks() {
    return landmarks.map(function (item, index) {
      var level = state.levels[index];
      var cost = upgradeCost(index);
      var dots = '';
      for (var i = 0; i < 5; i++) dots += '<i class="' + (i < level ? 'on' : '') + '"></i>';
      var disabled = busy || level >= 5 || state.money < cost;
      var label = level >= 5 ? '已满级' : moneyText(cost);
      return '<article class="landmark-card"><div class="landmark-emoji">' + item.icon + '</div>' +
        '<strong>' + item.name + '</strong><div class="landmark-level" aria-label="等级 ' + level + '">' + dots + '</div>' +
        '<button class="upgrade-button" type="button" data-upgrade="' + index + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button></article>';
    }).join('');
  }

  function renderBoard() {
    var board = document.getElementById('board');
    board.replaceChildren();
    var core = document.createElement('div');
    core.className = 'city-core';
    core.style.gridRow = '2 / 7';
    core.style.gridColumn = '2 / 7';
    core.innerHTML = '<div class="core-heading"><span>🏗 城镇建造</span><span>× ' + (state.board === 1 ? '01' : '02') + '</span></div>' +
      '<div class="city-art" aria-hidden="true"><i class="sun"></i><i class="building">⌂</i><i class="building">✦</i><i class="building">⌂</i></div>' +
      '<div class="landmarks">' + renderLandmarks() + '</div>' +
      '<div class="core-footer"><span>升级地标可增加租金</span><b>' + getTotalLevels() + ' / 15 ⭐</b></div>';
    board.appendChild(core);
    path.forEach(function (coords, index) {
      var tile = tiles[index];
      var cell = document.createElement('div');
      cell.className = 'tile tile-kind-' + tile.kind + (state.position === index ? ' player-here' : '');
      cell.style.gridRow = String(coords[0] + 1);
      cell.style.gridColumn = String(coords[1] + 1);
      cell.title = eventTiles[tile.kind];
      cell.setAttribute('aria-label', tile.name + '：' + eventTiles[tile.kind]);
      var badge = tile.kind === 'rent' && state.levels[tile.landmark] > 0 ? '<span class="tile-badge">+' + state.levels[tile.landmark] + '</span>' : '';
      var token = state.position === index ? '<span class="player-token">M</span>' : '';
      cell.innerHTML = badge + '<span class="tile-icon">' + tile.icon + '</span><span class="tile-name">' + tile.name + '</span>' + token;
      board.appendChild(cell);
    });
    board.querySelectorAll('[data-upgrade]').forEach(function (button) {
      button.addEventListener('click', function () { upgradeLandmark(Number(button.dataset.upgrade)); });
    });
  }

  function showToast(message) {
    var el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function addMoney(amount, reason) {
    state.money = Math.max(0, state.money + amount);
    state.netWorth = Math.max(0, state.netWorth + amount);
    if (amount >= 0) showToast((reason ? reason + ' · ' : '') + '获得 ' + moneyText(amount));
    else showToast((reason ? reason + ' · ' : '') + '支付 ' + moneyText(-amount));
  }

  function addEvent(amount) {
    state.event += amount;
    while (state.event >= 40) {
      state.event -= 40;
      state.money += 240;
      state.netWorth += 240;
      state.dice = Math.min(100, state.dice + 3);
      awardSticker(false);
      showToast('嘉年华里程碑达成：现金、骰子和一张贴纸！');
    }
  }

  function awardSticker(forceToast) {
    var missing = stickers.filter(function (item) { return state.stickers.indexOf(item.id) === -1; });
    if (!missing.length) {
      state.money += 180;
      state.netWorth += 180;
      if (forceToast) showToast('贴纸重复兑换成 ' + moneyText(180));
      return;
    }
    var picked = missing[Math.floor(Math.random() * missing.length)];
    state.stickers.push(picked.id);
    if (forceToast) showToast('新贴纸入册：' + picked.name + '！');
  }

  function upgradeLandmark(index) {
    if (busy) return;
    var cost = upgradeCost(index);
    if (state.levels[index] >= 5) return showToast(landmarks[index].name + ' 已达到最高等级');
    if (state.money < cost) return showToast('现金不足，再掷几轮收取租金吧');
    state.money -= cost;
    state.levels[index] += 1;
    state.netWorth += Math.round(cost * .9);
    state.rounds += 1;
    save();
    render();
    showToast(landmarks[index].name + ' 升级到 Lv.' + state.levels[index]);
    if (state.levels.every(function (level) { return level >= 2; })) completeCity();
  }

  function completeCity() {
    state.cityCompleted += 1;
    state.board += 1;
    state.money += 850;
    state.netWorth += 850;
    state.dice = Math.min(100, state.dice + 12);
    state.levels = [0, 0, 0];
    state.position = 0;
    save();
    render();
    openModal('CITY COMPLETE', '新城镇已解锁！', '<p>你完成了海湾新城的三处地标。奖励已加入现金和骰子，新棋盘「云顶海岸」现在开放。</p><p class="note">当前原型保存本地进度。真实活动规则、奖励数量和关卡结构未在商店材料中完整公开。</p>', [{ text: '继续开拓', action: closeModal }]);
  }

  function delay(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  async function moveBy(steps) {
    for (var i = 0; i < steps; i++) {
      var previous = state.position;
      state.position = (state.position + 1) % tiles.length;
      if (state.position === 0) {
        state.money += 180 * state.multiplier;
        state.netWorth += 180 * state.multiplier;
        state.dice = Math.min(100, state.dice + 2);
      }
      render();
      await delay(70);
      if (previous === 0 && state.position !== 0) save();
    }
  }

  function tileReward(index, multiplier) {
    var tile = tiles[index];
    var reward;
    if (tile.kind === 'start') {
      state.money += 220 * multiplier;
      state.netWorth += 220 * multiplier;
      state.dice = Math.min(100, state.dice + 2);
      return '抵达 GO：获得现金与 2 颗骰子';
    }
    if (tile.kind === 'rent') {
      var level = state.levels[tile.landmark];
      reward = Math.round((38 + level * 42) * multiplier);
      state.money += reward;
      state.netWorth += reward;
      addEvent(2 * multiplier);
      return '街区收租 +' + moneyText(reward);
    }
    if (tile.kind === 'rail') {
      reward = 80 * multiplier;
      state.money += reward;
      state.netWorth += reward;
      addEvent(5 * multiplier);
      return '铁路通行奖 +' + moneyText(reward) + ' · 嘉年华进度提升';
    }
    if (tile.kind === 'event') {
      reward = 45 * multiplier;
      state.money += reward;
      state.netWorth += reward;
      addEvent(12 * multiplier);
      return '嘉年华摊位奖励 +' + moneyText(reward);
    }
    if (tile.kind === 'tax') {
      reward = Math.min(state.money, 70 * multiplier);
      state.money -= reward;
      state.netWorth = Math.max(0, state.netWorth - reward);
      return '城市维护费 −' + moneyText(reward);
    }
    if (tile.kind === 'chest') {
      var chest = Math.random();
      if (chest < .48) { reward = 150 * multiplier; state.money += reward; state.netWorth += reward; return '惊喜箱：发现 +' + moneyText(reward); }
      if (chest < .78) { state.dice = Math.min(100, state.dice + 2 * multiplier); return '惊喜箱：找到 ' + (2 * multiplier) + ' 颗骰子'; }
      awardSticker(false); return '惊喜箱：获得一张新贴纸';
    }
    if (tile.kind === 'chance') {
      var chance = Math.random();
      if (chance < .62) { reward = 120 * multiplier; state.money += reward; state.netWorth += reward; return '机会卡：海湾基金 +' + moneyText(reward); }
      reward = Math.min(state.money, 55 * multiplier); state.money -= reward; state.netWorth = Math.max(0, state.netWorth - reward); return '机会卡：临时维修 −' + moneyText(reward);
    }
    if (tile.kind === 'bank') return 'bank';
    if (tile.kind === 'shutdown') {
      if (state.shields > 0 && Math.random() < .45) { state.shields -= 1; return '对手反击：护盾挡下了停工攻击'; }
      reward = 110 * multiplier; state.money += reward; state.netWorth += reward; state.heists += 1; addEvent(3 * multiplier); return '停工成功：收取 +' + moneyText(reward);
    }
    return '再掷一次，继续拓展城市';
  }

  async function roll() {
    if (busy) return;
    var mult = state.multiplier;
    if (state.dice < mult) return showToast('骰子不足；点击骰子旁的加号领取每日补给');
    busy = true;
    state.dice -= mult;
    var button = document.getElementById('roll-button');
    var result = document.getElementById('dice-result');
    var dieOne = document.getElementById('die-one');
    var dieTwo = document.getElementById('die-two');
    button.disabled = true;
    result.classList.add('rolling');
    var faces = ['1', '2', '3', '4', '5', '6'];
    for (var n = 0; n < 5; n++) {
      dieOne.textContent = faces[Math.floor(Math.random() * 6)];
      dieTwo.textContent = faces[Math.floor(Math.random() * 6)];
      await delay(85);
    }
    var first = Math.floor(Math.random() * 6) + 1;
    var second = Math.floor(Math.random() * 6) + 1;
    dieOne.textContent = faces[first - 1];
    dieTwo.textContent = faces[second - 1];
    var total = first + second;
    document.getElementById('roll-message').textContent = '掷出 ' + first + ' + ' + second + ' = ' + total;
    result.classList.remove('rolling');
    await moveBy(total);
    var landing = state.position;
    var message = tileReward(landing, mult);
    state.rounds += 1;
    state.netWorth += 16 * mult;
    state.money += 16 * mult;
    if (message === 'bank') {
      busy = false;
      save(); render();
      openHeist();
      return;
    }
    document.getElementById('roll-message').textContent = message;
    if (state.dice <= 0) state.multiplier = 1;
    save();
    render();
    busy = false;
    render();
  }

  function openModal(kicker, title, content, actions) {
    document.getElementById('modal-kicker').textContent = kicker;
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-content').innerHTML = content;
    var host = document.getElementById('modal-actions');
    host.replaceChildren();
    (actions || [{ text: '关闭', action: closeModal }]).forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'modal-action' + (item.secondary ? ' secondary' : '');
      button.textContent = item.text;
      button.addEventListener('click', item.action);
      host.appendChild(button);
    });
    document.getElementById('modal-backdrop').hidden = false;
    document.getElementById('modal-close').focus();
  }

  function closeModal() {
    document.getElementById('modal-backdrop').hidden = true;
  }

  function openHeist() {
    var content = '<p>你发现了一间装满现金的海湾金库。翻开一张保险柜卡，看看能拿到多少。</p><div class="reward-choice">' +
      '<button class="vault-button" data-vault="0">🔐<span>保险柜 A</span></button>' +
      '<button class="vault-button" data-vault="1">🔐<span>保险柜 B</span></button>' +
      '<button class="vault-button" data-vault="2">🔐<span>保险柜 C</span></button></div>';
    openModal('BANK HEIST', '银行突袭', content, [{ text: '先收下小额奖金', secondary: true, action: function () { resolveHeist(0); } }]);
    document.querySelectorAll('[data-vault]').forEach(function (button) {
      button.addEventListener('click', function () { resolveHeist(Number(button.dataset.vault)); });
    });
  }

  function resolveHeist(choice) {
    var prize = [180, 360, 650][choice] * state.multiplier;
    if (Math.random() > .54) prize = Math.round(prize * (1 + Math.random()));
    state.money += prize;
    state.netWorth += prize;
    state.heists += 1;
    addEvent(8 * state.multiplier);
    save(); render();
    openModal('BANK HEIST', '突袭成功！', '<p>保险柜里有 <b>' + moneyText(prize) + '</b>。奖励计入本地进度，嘉年华徽章也增加了。</p>', [{ text: '回到棋盘', action: closeModal }]);
  }

  function openAlbum() {
    var content = '<p>海湾城市贴纸册 · ' + state.stickers.length + ' / ' + stickers.length + ' 张。收集重复贴纸会自动换成少量现金。</p><div class="album-grid">' +
      stickers.map(function (item) {
        var owned = state.stickers.indexOf(item.id) >= 0;
        return '<div class="sticker ' + (owned ? 'owned' : '') + '"><span class="sticker-art">' + item.icon + '</span><strong>' + (owned ? item.name : '待发现') + '</strong></div>';
      }).join('') + '</div><p class="note">商店资料确认该产品包含主题专辑和贴纸交易，但没有公开完整掉落概率或交易限制。本地原型只展示个人收集页。</p>';
    var actions = [];
    if (state.stickers.length === stickers.length) actions.push({ text: '完成专辑 · 领取 6 骰', action: function () { state.dice += 6; state.stickers = []; save(); render(); closeModal(); showToast('专辑奖励：6 颗骰子！开始下一册'); } });
    actions.push({ text: '返回棋盘', secondary: true, action: closeModal });
    openModal('STICKER ALBUM', '城市漫游手册', content, actions);
  }

  function openEvents() {
    var pct = Math.min(100, Math.round(state.event / 40 * 100));
    var content = '<p>限时活动把掷骰行动接到阶段奖励与排行目标。这里用本地嘉年华模拟一个简化活动。</p>' +
      '<ul class="modal-list"><li><b>当前进度：</b> ' + state.event + ' / 40 徽章（' + pct + '%）</li><li><b>阶段奖励：</b> 达到 40 徽章，获得现金、3 颗骰子和一张贴纸。</li><li><b>活动策略：</b> 铁路、街区租金和活动格都会累积徽章。</li></ul>' +
      '<p class="note">商店当前描述列出 Peg-E、Juggle Jam、Fortune Flip、Treasures、Partners、Racers 等玩法；持续时间、奖励曲线和实时活动在本地版本里无法确认。</p>';
    openModal('LIMITED EVENT', '海湾嘉年华', content);
  }

  function openFriends() {
    var content = '<p>好友互动为原产品中的社交延伸。此原型以本地对手模拟银行突袭与地标停工，不会连接账号或向真实玩家发送操作。</p>' +
      '<ul class="modal-list"><li><b>当前对手：</b> 海风俱乐部 · 在线</li><li><b>突袭次数：</b> ' + state.heists + '</li><li><b>护盾：</b> ' + state.shields + ' 面；落在停工格可能消耗护盾。</li><li><b>交易：</b> 当前版本展示个人贴纸收藏，不模拟真实贴纸交换。</li></ul>' +
      '<p class="note">玩家评论中的社交和组队感受属于便利样本，不能代表全体玩家。</p>';
    openModal('FRIENDS', '好友街区', content);
  }

  function openReward() {
    openModal('EVENT REWARD', '嘉年华里程碑', '<p>每收集 40 枚徽章，领取 240 现金、3 颗骰子和 1 张贴纸。当前进度为 <b>' + state.event + ' / 40</b>。</p>', [{ text: '知道了', action: closeModal }]);
  }

  function claimDice() {
    if (state.dice >= 100) return showToast('骰子已达到本地上限 100');
    state.dice = Math.min(100, state.dice + 5);
    save(); render();
    showToast('每日补给到账：+5 🎲');
  }

  function openSettings() {
    openModal('LOCAL SETTINGS', '本地游戏设置', '<p>当前进度保存在这台设备的浏览器中。清除浏览器存储会重置进度。</p><p class="note">这是一个单机玩法样机，未接入官方服务、真实玩家、购买或服务器存档。</p>', [
      { text: '重置本地进度', secondary: true, action: function () { localStorage.removeItem(STORAGE_KEY); state = freshState(); save(); render(); closeModal(); showToast('本地棋盘已重置'); } },
      { text: '继续', action: closeModal }
    ]);
  }

  document.getElementById('roll-button').addEventListener('click', roll);
  document.getElementById('dice-plus').addEventListener('click', claimDice);
  document.getElementById('wallet').addEventListener('click', function () { showToast('现金来自掷骰奖励、收租和本地活动'); });
  document.getElementById('settings').addEventListener('click', openSettings);
  document.getElementById('event-reward').addEventListener('click', openReward);
  document.getElementById('nav-album').addEventListener('click', openAlbum);
  document.getElementById('nav-events').addEventListener('click', openEvents);
  document.getElementById('nav-friends').addEventListener('click', openFriends);
  document.getElementById('nav-board').addEventListener('click', function () { showToast('棋盘已在前台'); });
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', function (event) {
    if (event.target === event.currentTarget) closeModal();
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeModal(); });
  save();
  render();
}());
