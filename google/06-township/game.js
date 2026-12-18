(function () {
  'use strict';

  const SAVE_KEY = 'sunnybrook-township-v1';
  const cropData = {
    wheat: { name: 'Wheat', icon: '🌾', time: 8, yield: 2, color: '#efcb78' },
    corn: { name: 'Corn', icon: '🌽', time: 15, yield: 2, color: '#f2bf55' },
    carrot: { name: 'Carrot', icon: '🥕', time: 20, yield: 1, color: '#ec9b62' }
  };
  const goodData = {
    wheat: { name: 'Wheat', icon: '🌾', letter: 'W' },
    corn: { name: 'Corn', icon: '🌽', letter: 'C' },
    carrot: { name: 'Carrot', icon: '🥕', letter: 'R' },
    bread: { name: 'Bread', icon: '🍞', letter: 'B' },
    feed: { name: 'Animal feed', icon: '◈', letter: 'F' },
    milk: { name: 'Milk', icon: '🥛', letter: 'M' }
  };
  const orderSeeds = [
    { name: 'Mia’s Picnic', request: { wheat: 2, bread: 1 }, coins: 42, xp: 12, face: 'M' },
    { name: 'Baker Leo', request: { corn: 2, carrot: 1 }, coins: 36, xp: 10, face: 'L' },
    { name: 'Riverside Cafe', request: { bread: 2, carrot: 1 }, coins: 54, xp: 16, face: 'R' },
    { name: 'Ollie’s Farmstand', request: { wheat: 1, corn: 2 }, coins: 31, xp: 9, face: 'O' }
  ];
  const cropNames = Object.keys(cropData);
  const goodsNames = Object.keys(goodData);
  const colors = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'];
  const glyphs = ['✿', '●', '◆', '✦', '⬟', '♥'];
  const screen = document.getElementById('screen');
  let view = 'town';
  let toastTimer = 0;

  function defaultState() {
    return {
      coins: 145, cash: 3, xp: 28, population: 84, houses: 2, parkCount: 1,
      inventory: { wheat: 4, corn: 3, carrot: 2, bread: 1, feed: 0, milk: 0 },
      plots: [null, null, null, null], factory: null,
      orders: orderSeeds.slice(0, 3).map(function (x, i) { return Object.assign({ id: i + 1, done: false }, x); }),
      eventCrops: 0, eventMatches: 0, dailyClaim: '', match: { active: false, board: [], moves: 15, cleared: 0, won: false, lost: false, selected: null, rewarded: false }
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return defaultState();
      const fresh = defaultState();
      const s = Object.assign(fresh, saved);
      s.inventory = Object.assign(fresh.inventory, saved.inventory || {});
      s.plots = Array.isArray(saved.plots) && saved.plots.length === 4 ? saved.plots : fresh.plots;
      s.orders = Array.isArray(saved.orders) && saved.orders.length ? saved.orders : fresh.orders;
      s.match = Object.assign(fresh.match, saved.match || {});
      if (!Array.isArray(s.match.board) || s.match.board.length !== 7) s.match.board = [];
      return s;
    } catch (_) { return defaultState(); }
  }

  let state = loadState();
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) { /* storage may be disabled */ }
    updateHeader();
  }
  function $(selector) { return document.querySelector(selector); }
  function today() {
    const date = new Date();
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function escapeHTML(value) { return String(value).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fmtTime(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    return sec < 60 ? sec + 's' : Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function levelNumber() { return 3 + Math.floor(state.xp / 100); }
  function updateHeader() {
    $('#coins-label').textContent = state.coins;
    $('#cash-label').textContent = state.cash;
    $('#level-label').textContent = 'Level ' + levelNumber();
    $('#xp-label').textContent = (state.xp % 100) + ' / 100 XP';
    $('#xp-fill').style.width = (state.xp % 100) + '%';
    $('#population-label').textContent = 'Pop. ' + state.population;
  }
  function toast(text) {
    const el = $('#toast'); el.textContent = text; el.classList.add('show');
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(function () { el.classList.remove('show'); }, 1900);
  }
  function setView(next) {
    view = next;
    document.querySelectorAll('[data-view]').forEach(function (button) { button.classList.toggle('active', button.dataset.view === view); });
    const titles = { town: ['Sunnybrook', 'A little growing town, made by you.'], farm: ['The Farm', 'Plant a little now, harvest it in a moment.'], factory: ['Little Bakery', 'Turn farm produce into something delicious.'], orders: ['Town Orders', 'Pack what your neighbors need and earn town coins.'], match: ['Meadow Match', 'A quick puzzle can earn supplies for your town.'] };
    $('#screen-title').textContent = titles[view][0]; $('#screen-subtitle').textContent = titles[view][1];
    render();
  }
  function heading(title, description, right) {
    return '<div class="section-heading"><div><h2>' + title + '</h2><p>' + description + '</p></div>' + (right || '') + '</div>';
  }
  function inventoryRows() {
    return goodsNames.map(function (key) {
      const data = goodData[key];
      return '<div class="inventory-row"><span><i class="inventory-dot">' + data.letter + '</i>' + data.name + '</span><b>' + (state.inventory[key] || 0) + '</b></div>';
    }).join('');
  }
  function mapTile(name, detail, art, target) {
    return '<button class="map-tile" data-view="' + target + '"><span class="building-art"><i class="' + art + '"></i></span><strong>' + name + '</strong><small>' + detail + '</small></button>';
  }
  function renderTown() {
    const dailyReady = state.dailyClaim !== today();
    const parkCost = 55 + state.parkCount * 20;
    const eventTotal = Math.min(5, Math.floor((state.eventCrops + state.eventMatches) / 4));
    return heading('Town overview', 'Your fields, bakery, and neighbors are all in one place.', '<span class="pill">✦ ' + state.xp + ' total XP</span>') +
      '<div class="town-layout"><div class="town-map"><div class="map-river"></div><div class="map-path"></div><div class="map-grid">' +
      mapTile('Town Hall', 'Sunnybrook', 'house-shape', 'town') + mapTile('Farm', '4 fields', 'barn-shape', 'farm') + mapTile('Little Bakery', state.factory ? 'Baking now' : 'Ready to bake', 'factory-shape', 'factory') +
      mapTile('Market', 'Town orders', 'house-shape', 'orders') + mapTile('Maple Park', state.parkCount + ' garden plots', 'park-shape', 'town') + mapTile('Meadow Match', 'Play for supplies', '', 'match') +
      '</div></div><div class="town-side"><article class="card town-summary"><div class="summary-top"><h3>Town projects</h3><span class="pill">Level ' + levelNumber() + '</span></div>' +
      '<div class="task-row"><span class="task-badge">⌂</span><span><strong>Grow Maple Park</strong><small>Build a new garden patch · ' + parkCost + ' coins</small></span><button data-action="build-park" ' + (state.coins < parkCost ? 'disabled' : '') + '>Build</button></div>' +
      '<div class="task-row"><span class="task-badge">▣</span><span><strong>Fill a neighbor order</strong><small>' + state.orders.filter(function (o) { return !o.done; }).length + ' orders are waiting</small></span><button data-view="orders">Open</button></div>' +
      '<div class="task-row"><span class="task-badge">♧</span><span><strong>Harvest for Flower Fair</strong><small>' + eventTotal + ' / 5 fair bundles</small></span></div></article>' +
      '<div class="town-actions"><button class="action-card" data-view="farm"><span>🌱</span><strong>Plant crops</strong><small>4 sunny plots</small></button><button class="action-card" data-view="factory"><span>▤</span><strong>Make goods</strong><small>Fresh from the farm</small></button><button class="action-card" data-view="match"><span>✦</span><strong>Play a puzzle</strong><small>Earn supplies</small></button></div></div></div>' +
      '<div class="town-bottom"><article class="card event-card"><span class="mini-label">LIMITED EVENT</span><h3>Flower Fair</h3><p>Harvest crops and clear meadow matches to prepare bundles.</p><div class="event-bar"><span style="width:' + (eventTotal * 20) + '%"></span></div><p>' + eventTotal + ' of 5 bundles ready · next prize: 25 coins</p></article>' +
      '<article class="card daily-card"><span class="mini-label">A LITTLE GIFT</span><h3>Sunny day bonus</h3><p>Take a daily basket of coins and seeds.</p><div class="section-actions"><button class="primary-button" data-action="daily" ' + (!dailyReady ? 'disabled' : '') + '>' + (dailyReady ? 'Collect gift · +30 coins' : 'Come back tomorrow') + '</button></div></article></div>';
  }
  function renderFarm() {
    const plotMarkup = state.plots.map(function (plot, index) {
      if (!plot) return '<article class="plot empty"><span class="plot-icon">＋</span><strong>Open field</strong><small>Choose a crop below</small></article>';
      const data = cropData[plot.crop]; const ready = Date.now() >= plot.readyAt;
      return '<article class="plot ' + (ready ? 'plant-ready' : '') + '"><span class="plot-icon">' + data.icon + '</span><strong>' + (ready ? 'Ready to harvest' : data.name + ' growing') + '</strong><small>' + (ready ? 'Collect ' + data.yield + ' ' + data.name.toLowerCase() : '<span class="countdown" data-time="' + plot.readyAt + '">' + fmtTime(plot.readyAt - Date.now()) + '</span> · harvest ' + data.yield) + '</small>' + (ready ? '<button data-action="harvest" data-plot="' + index + '">Harvest +' + data.yield + '</button>' : '') + '</article>';
    }).join('');
    return heading('Farm fields', 'Pick a crop; it keeps growing while you’re away.', '<span class="pill">4 fields</span>') +
      '<div class="farm-layout"><article class="card"><div class="plot-grid">' + plotMarkup + '</div><div class="crop-picker">' + cropNames.map(function (crop) { const data = cropData[crop]; return '<button class="crop-choice" data-action="plant" data-crop="' + crop + '"><span>' + data.icon + '</span><b>Plant ' + data.name + '</b><small>' + data.time + ' sec · harvest ' + data.yield + '</small></button>'; }).join('') + '</div></article>' +
      '<aside class="side-stack"><article class="card"><span class="mini-label">YOUR BARN</span><h3 style="margin:7px 0 12px;font-size:14px">Town inventory</h3><div class="inventory-list">' + inventoryRows() + '</div></article>' +
      '<article class="card"><span class="mini-label">PLANTING TIP</span><p class="match-advice">Wheat is quick for bakery recipes. Corn and carrots help fill market orders. The crop timer runs locally while this browser is closed.</p><button class="secondary-button" data-action="harvest-all">Harvest everything ready</button></article></aside></div>';
  }
  function renderFactory() {
    const active = state.factory;
    const ready = active && Date.now() >= active.readyAt;
    let production = '<p>Choose a recipe. Your bakery makes one item at a time.</p>';
    if (active) production = '<p>' + goodData[active.product].icon + ' ' + goodData[active.product].name + ' is ' + (ready ? 'ready to collect.' : 'in the oven · <span class="countdown" data-time="' + active.readyAt + '">' + fmtTime(active.readyAt - Date.now()) + '</span> left.') + '</p><div class="section-actions">' + (ready ? '<button class="primary-button" data-action="collect-factory">Collect ' + goodData[active.product].name + '</button>' : '<button class="secondary-button" disabled>Oven busy</button>') + '</div>';
    const recipes = [
      { key: 'bread', label: 'Bake bread', input: '2 Wheat', needs: { wheat: 2 }, time: 12 },
      { key: 'feed', label: 'Mix animal feed', input: '2 Corn', needs: { corn: 2 }, time: 10 }
    ];
    return heading('Little Bakery', 'A simple factory turns farm harvests into town goods.', '<span class="pill">Production ' + (active ? 'busy' : 'idle') + '</span>') +
      '<div class="farm-layout"><article class="card"><div class="factory-card"><div class="factory-machine"><div class="machine-building"></div></div><div class="factory-info"><span class="mini-label">SUNNYBROOK BAKERY</span><h3>Good things take time.</h3>' + production + '</div></div><div class="recipe-list">' + recipes.map(function (recipe) { const can = !active && Object.keys(recipe.needs).every(function (k) { return state.inventory[k] >= recipe.needs[k]; }); return '<button class="recipe-button" data-action="make" data-product="' + recipe.key + '" ' + (!can ? 'disabled' : '') + '>' + recipe.label + '<small>Needs ' + recipe.input + ' · ' + recipe.time + ' sec</small></button>'; }).join('') + '</div></article>' +
      '<aside class="side-stack"><article class="card"><span class="mini-label">IN THE BARN</span><h3 style="margin:7px 0 12px;font-size:14px">Available supplies</h3><div class="inventory-list">' + inventoryRows() + '</div></article><article class="card"><span class="mini-label">PRODUCTION NOTE</span><p class="match-advice">While a batch bakes, send a market order or play a meadow puzzle. The timer continues while you do other things.</p><button class="secondary-button" data-view="orders">See town orders</button></article></aside></div>';
  }
  function canFill(order) {
    return Object.keys(order.request).every(function (key) { return state.inventory[key] >= order.request[key]; });
  }
  function renderOrders() {
    const cards = state.orders.map(function (order) {
      const ready = canFill(order); const goods = Object.keys(order.request).map(function (key) { const n = order.request[key]; const ok = state.inventory[key] >= n; return '<span class="goods-tag ' + (ok ? '' : 'missing') + '">' + goodData[key].icon + ' ' + goodData[key].name + ' ×' + n + '</span>'; }).join('');
      return '<article class="order-card"><div class="order-head"><span class="customer-avatar">' + order.face + '</span><span>Town resident</span></div><div><h3>' + order.name + '</h3><p>' + (order.done ? 'Delivered · thanks!' : 'Would you pack these?') + '</p></div><div class="order-goods">' + goods + '</div><div class="order-footer"><span class="reward">¢ ' + order.coins + ' · ' + order.xp + ' XP</span><button class="small-button" data-action="fill-order" data-order="' + order.id + '" ' + (!ready || order.done ? 'disabled' : '') + '>' + (order.done ? 'Done' : 'Deliver') + '</button></div></article>';
    }).join('');
    return heading('Neighbor orders', 'Deliver what your town makes to earn coins and experience.', '<span class="pill">' + state.orders.filter(function (o) { return !o.done; }).length + ' open</span>') +
      '<div class="orders-grid">' + cards + '</div><div class="section-actions"><button class="secondary-button" data-action="new-orders">Ask for new orders</button><span class="soft-alert">Orders are a local demo of the farm → bakery → town delivery loop.</span></div>';
  }
  function randomColor(excludeA, excludeB) {
    let value = Math.floor(Math.random() * colors.length);
    while (value === excludeA || value === excludeB) value = Math.floor(Math.random() * colors.length);
    return value;
  }
  function newBoard() {
    const board = [];
    for (let r = 0; r < 7; r++) {
      const row = [];
      for (let c = 0; c < 7; c++) {
        const leftA = c >= 2 && row[c - 1] === row[c - 2] ? row[c - 1] : -1;
        const upA = r >= 2 && board[r - 1][c] === board[r - 2][c] ? board[r - 1][c] : -1;
        row.push(randomColor(leftA, upA));
      }
      board.push(row);
    }
    return board;
  }
  function matchCells(board) {
    const found = new Set();
    for (let r = 0; r < 7; r++) {
      let c = 0;
      while (c < 7) { let end = c + 1; while (end < 7 && board[r][end] === board[r][c]) end++; if (board[r][c] !== null && end - c >= 3) for (let x = c; x < end; x++) found.add(r + '-' + x); c = end; }
    }
    for (let c = 0; c < 7; c++) {
      let r = 0;
      while (r < 7) { let end = r + 1; while (end < 7 && board[end][c] === board[r][c]) end++; if (board[r][c] !== null && end - r >= 3) for (let y = r; y < end; y++) found.add(y + '-' + c); r = end; }
    }
    return found;
  }
  function compact(board) {
    for (let c = 0; c < 7; c++) {
      const values = [];
      for (let r = 6; r >= 0; r--) if (board[r][c] !== null) values.push(board[r][c]);
      while (values.length < 7) values.push(Math.floor(Math.random() * colors.length));
      for (let r = 6; r >= 0; r--) board[r][c] = values[6 - r];
    }
  }
  function startMatch() {
    state.match = { active: true, board: newBoard(), moves: 15, cleared: 0, won: false, lost: false, selected: null, rewarded: false };
    save(); render();
  }
  function adjacent(a, b) {
    const aa = a.split('-').map(Number); const bb = b.split('-').map(Number);
    return Math.abs(aa[0] - bb[0]) + Math.abs(aa[1] - bb[1]) === 1;
  }
  function swapCells(a, b) {
    const match = state.match; const aa = a.split('-').map(Number); const bb = b.split('-').map(Number);
    const temp = match.board[aa[0]][aa[1]]; match.board[aa[0]][aa[1]] = match.board[bb[0]][bb[1]]; match.board[bb[0]][bb[1]] = temp;
    let found = matchCells(match.board);
    if (!found.size) { const undo = match.board[aa[0]][aa[1]]; match.board[aa[0]][aa[1]] = match.board[bb[0]][bb[1]]; match.board[bb[0]][bb[1]] = undo; match.selected = b; toast('That swap didn’t make a match. Try another neighbor.'); save(); render(); return; }
    match.moves--;
    let loops = 0;
    while (found.size && loops < 5) {
      match.cleared += found.size;
      found.forEach(function (cell) { const rc = cell.split('-').map(Number); match.board[rc[0]][rc[1]] = null; });
      compact(match.board); found = matchCells(match.board); loops++;
    }
    match.selected = null;
    if (match.cleared >= 18) {
      match.won = true; match.active = false;
      if (!match.rewarded) { state.coins += 35; state.xp += 12; state.eventMatches += 1; match.rewarded = true; toast('Meadow cleared! +35 coins and +12 XP.'); }
    } else if (match.moves <= 0) { match.lost = true; match.active = false; toast('Nice try! Start another meadow round whenever you like.'); }
    else toast('Lovely match! ' + match.cleared + ' meadow tiles cleared.');
    save(); render();
  }
  function renderMatch() {
    const m = state.match;
    if (!m.active) {
      const result = m.won ? '<div class="soft-alert">Meadow cleared! Your town received 35 coins and 12 XP.</div>' : (m.lost ? '<div class="soft-alert">That round is over. The farm and town are ready when you are.</div>' : '<p class="match-advice">Match 3 or more meadow blooms in a row. Clear 18 tiles before your moves run out to earn a town reward.</p>');
      return heading('Meadow Match', 'A short puzzle for a little extra town progress.', '<span class="pill">✦ +35 coins on a win</span>') + '<div class="match-layout"><article class="card"><div class="factory-machine" style="height:180px;background:linear-gradient(150deg,#c6edc0,#a8dce1)"><div style="font-size:58px;color:#5aab6a">✿</div></div><h3 style="margin:14px 0 5px">A field of little surprises</h3>' + result + '<div class="section-actions"><button class="primary-button" data-action="start-match">' + (m.won || m.lost ? 'Play again' : 'Start puzzle') + '</button><button class="secondary-button" data-view="town">Back to town</button></div></article><aside class="side-stack"><article class="card"><span class="mini-label">HOW TO PLAY</span><h3 style="font-size:13px;margin:8px 0">Swap neighboring blooms</h3><p class="match-advice">Tap a tile, then tap one directly beside it. A match clears tiles, adds to your goal, and uses one move. Invalid swaps don’t use moves.</p></article><article class="card"><span class="mini-label">TOWN REWARD</span><div class="inventory-row"><span>Town coins</span><b>+35</b></div><div class="inventory-row"><span>Experience</span><b>+12 XP</b></div></article></aside></div>';
    }
    const board = m.board.map(function (row, r) { return row.map(function (value, c) { const key = r + '-' + c; return '<button class="match-tile ' + (value === null ? '' : colors[value]) + (m.selected === key ? ' selected' : '') + '" data-cell="' + key + '" aria-label="Meadow tile ' + (r + 1) + ', ' + (c + 1) + '"><span>' + (value === null ? '' : glyphs[value]) + '</span></button>'; }).join(''); }).join('');
    return heading('Meadow Match', 'Swap neighboring blooms to clear 18 meadow tiles.', '<span class="pill">Reward · 35 coins</span>') + '<div class="match-layout"><article class="match-board-card"><div class="match-info"><span>Moves left <b>' + m.moves + '</b></span><span>Meadow <b>' + Math.min(m.cleared, 18) + ' / 18</b></span></div><div class="match-board">' + board + '</div></article><aside class="match-side"><article class="card"><span class="mini-label">MEADOW GOAL</span><div class="goal-meter"><span style="width:' + Math.min(100, Math.round(m.cleared / 18 * 100)) + '%"></span></div><div class="goal-meta"><span>' + Math.min(m.cleared, 18) + ' tiles cleared</span><span>18 needed</span></div><p class="match-advice">Find a line of three or more matching blooms. Cascades can clear extra tiles for free.</p></article><article class="card"><span class="mini-label">REWARDS ON CLEAR</span><div class="badge-row"><span>+35 coins</span><span>+12 XP</span><span>Flower Fair</span></div><div class="section-actions"><button class="secondary-button" data-view="town">Town</button><button class="secondary-button" data-action="start-match">Restart</button></div></article></aside></div>';
  }
  function render() {
    if (view === 'town') screen.innerHTML = renderTown();
    else if (view === 'farm') screen.innerHTML = renderFarm();
    else if (view === 'factory') screen.innerHTML = renderFactory();
    else if (view === 'orders') screen.innerHTML = renderOrders();
    else screen.innerHTML = renderMatch();
    document.querySelectorAll('.section-tabs [data-view], .mobile-nav [data-view]').forEach(function (button) { button.classList.toggle('active', button.dataset.view === view); });
  }
  function plant(crop) {
    const plot = state.plots.indexOf(null);
    if (plot < 0) { toast('All fields are growing. Harvest one first.'); return; }
    state.plots[plot] = { crop: crop, readyAt: Date.now() + cropData[crop].time * 1000 };
    save(); toast(cropData[crop].name + ' planted.'); render();
  }
  function harvest(index) {
    const plot = state.plots[index];
    if (!plot || Date.now() < plot.readyAt) return;
    const data = cropData[plot.crop]; state.inventory[plot.crop] += data.yield; state.plots[index] = null; state.eventCrops += 1; state.xp += 2;
    save(); toast(data.name + ' harvested · +' + data.yield); render();
  }
  function harvestAll() {
    let count = 0;
    state.plots.forEach(function (plot, index) { if (plot && Date.now() >= plot.readyAt) { state.inventory[plot.crop] += cropData[plot.crop].yield; state.plots[index] = null; state.eventCrops++; state.xp += 2; count++; } });
    save(); toast(count ? count + ' field' + (count > 1 ? 's' : '') + ' harvested.' : 'Nothing is ready quite yet.'); render();
  }
  function startProduction(product) {
    if (state.factory) { toast('The bakery oven is busy.'); return; }
    const needs = product === 'bread' ? { wheat: 2 } : { corn: 2 };
    const enough = Object.keys(needs).every(function (k) { return state.inventory[k] >= needs[k]; });
    if (!enough) { toast('Harvest the ingredients first.'); return; }
    Object.keys(needs).forEach(function (k) { state.inventory[k] -= needs[k]; });
    state.factory = { product: product, readyAt: Date.now() + (product === 'bread' ? 12 : 10) * 1000 };
    save(); toast(product === 'bread' ? 'Bread is in the oven.' : 'Animal feed is mixing.'); render();
  }
  function collectFactory() {
    if (!state.factory || Date.now() < state.factory.readyAt) return;
    const product = state.factory.product; state.inventory[product] = (state.inventory[product] || 0) + 1; state.factory = null; state.xp += 3;
    save(); toast(goodData[product].name + ' added to the barn.'); render();
  }
  function fillOrder(id) {
    const order = state.orders.find(function (o) { return String(o.id) === String(id); });
    if (!order || order.done || !canFill(order)) return;
    Object.keys(order.request).forEach(function (key) { state.inventory[key] -= order.request[key]; });
    order.done = true; state.coins += order.coins; state.xp += order.xp; state.population += 1;
    save(); toast('Order delivered · +' + order.coins + ' coins'); render();
  }
  function refreshOrders() {
    const available = orderSeeds.filter(function (seed) { return !state.orders.some(function (o) { return o.name === seed.name && !o.done; }); });
    if (!available.length) { toast('Your neighbors have all placed an order.'); return; }
    const next = available[Math.floor(Math.random() * available.length)];
    const open = state.orders.findIndex(function (o) { return o.done; });
    if (open >= 0) state.orders[open] = Object.assign({ id: Date.now(), done: false }, next);
    else { state.orders.shift(); state.orders.push(Object.assign({ id: Date.now(), done: false }, next)); }
    save(); render(); toast('A new neighbor order arrived.');
  }
  function buildPark() {
    const cost = 55 + state.parkCount * 20;
    if (state.coins < cost) { toast('Save a few more town coins first.'); return; }
    state.coins -= cost; state.parkCount++; state.population += 6; state.xp += 14;
    save(); toast('Maple Park grew by one sunny patch!'); render();
  }
  function claimDaily() {
    if (state.dailyClaim === today()) { toast('You already collected today’s basket.'); return; }
    state.dailyClaim = today(); state.coins += 30; state.inventory.carrot += 1; state.xp += 4;
    save(); toast('Daily basket collected · +30 coins and a carrot seed.'); render();
  }
  function giveCoins() { state.coins += 25; save(); toast('Demo coins added for your town.'); render(); }
  function onClick(event) {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) { event.preventDefault(); setView(viewButton.dataset.view); return; }
    const cell = event.target.closest('[data-cell]');
    if (cell && view === 'match' && state.match.active) {
      const current = cell.dataset.cell;
      if (!state.match.selected) { state.match.selected = current; render(); return; }
      if (state.match.selected === current) { state.match.selected = null; render(); return; }
      if (adjacent(state.match.selected, current)) swapCells(state.match.selected, current);
      else { state.match.selected = current; render(); }
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'plant') plant(button.dataset.crop);
    else if (action === 'harvest') harvest(Number(button.dataset.plot));
    else if (action === 'harvest-all') harvestAll();
    else if (action === 'make') startProduction(button.dataset.product);
    else if (action === 'collect-factory') collectFactory();
    else if (action === 'fill-order') fillOrder(button.dataset.order);
    else if (action === 'new-orders') refreshOrders();
    else if (action === 'build-park') buildPark();
    else if (action === 'daily') claimDaily();
    else if (action === 'earn-coins') giveCoins();
    else if (action === 'start-match') startMatch();
  }
  document.addEventListener('click', onClick);
  function tick() {
    let transitioned = false; const now = Date.now();
    state.plots.forEach(function (plot) { if (plot && plot.readyAt <= now && !plot.wasReady) { plot.wasReady = true; transitioned = true; } });
    if (state.factory && state.factory.readyAt <= now && !state.factory.wasReady) { state.factory.wasReady = true; transitioned = true; }
    if (transitioned) { save(); render(); return; }
    document.querySelectorAll('.countdown[data-time]').forEach(function (el) { const left = Number(el.dataset.time) - now; el.textContent = fmtTime(left); });
  }
  updateHeader(); render(); window.setInterval(tick, 500);
})();
