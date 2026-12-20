(() => {
  'use strict';
  const SAVE_KEY = 'tasty-travels-local-demo-v1';
  const SIZE = 36;
  const REGEN_MS = 20000;
  const FOODS = [
    { name: 'Market tomato', note: 'A bright little start' },
    { name: 'Tomato basket', note: 'Fresh from the stall' },
    { name: 'Herbed tomato sauce', note: 'Slow-simmered with herbs' },
    { name: 'Garden soup', note: 'A warm bowl for the road' },
    { name: 'Sunlit pasta', note: 'A Lisbon kitchen favorite' },
    { name: 'Traveler’s feast', note: 'A table worth sharing' },
    { name: 'Grand market supper', note: 'A celebration of the journey' }
  ];
  const DESTINATIONS = [
    { name: 'Lisbon, Portugal', note: 'A sun-warmed table, a blue tiled street, and one more story to collect.', next: 'Florence, Italy' },
    { name: 'Florence, Italy', note: 'A little pasta, a little art, and a new page in Amara’s notebook.', next: 'Kyoto, Japan' },
    { name: 'Kyoto, Japan', note: 'Lantern light and quiet gardens make room for a fresh recipe.', next: 'Marrakesh, Morocco' },
    { name: 'Marrakesh, Morocco', note: 'A colorful market waits at the end of this winding street.', next: 'Lisbon, Portugal' }
  ];
  const PEOPLE = [
    { name: 'Nina', avatar: 'N', role: 'the market cook', tier: 2, line: '“A little tomato sauce would make my lunch.”' },
    { name: 'Marco', avatar: 'M', role: 'the postcard painter', tier: 3, line: '“I could use a warm bowl before I finish this sketch.”' },
    { name: 'Theo', avatar: 'T', role: 'the station gardener', tier: 2, line: '“Something fresh for the journey, please.”' },
    { name: 'Lina', avatar: 'L', role: 'the rooftop gardener', tier: 4, line: '“Let’s share a plate after the last train.”' },
    { name: 'Rui', avatar: 'R', role: 'the neighborhood chef', tier: 5, line: '“The whole market is coming by tonight.”' },
    { name: 'Amara', avatar: 'A', role: 'the travel vlogger', tier: 3, line: '“This is going in my family recipe journal.”' }
  ];
  const FOOD_ART = [
    '<path d="M24 42C12 35 9 25 12 17c3-7 11-7 14-2 5-5 13-4 15 3 2 9-6 18-17 24Z" fill="#e85d50"/><path d="M25 15c1-6 6-9 12-8-1 6-5 9-12 8Z" fill="#679c59"/><path d="M25 14v-4" stroke="#76523b" stroke-width="3" stroke-linecap="round"/>',
    '<path d="M7 21h34l-4 22H11L7 21Z" fill="#d8a14f"/><path d="M6 19h36v6H6z" fill="#a86f38"/><path d="M12 28h24M14 33h20M16 38h16" stroke="#fff0c7" stroke-width="2"/><circle cx="17" cy="17" r="7" fill="#e75f50"/><circle cx="29" cy="16" r="7" fill="#ec7660"/><path d="M17 10c2-4 5-4 7-3m5 2c2-4 5-4 7-2" fill="none" stroke="#6a9d5b" stroke-width="3" stroke-linecap="round"/>',
    '<path d="M11 12h26l-2 29H13l-2-29Z" fill="#e6b76b"/><path d="M9 10h30v7H9z" fill="#b96b4b"/><path d="M15 22h18v13H15z" fill="#d9684c"/><path d="M19 26c3-3 7 3 10 0" fill="none" stroke="#f6df9d" stroke-width="3" stroke-linecap="round"/><path d="M23 10c1-5 5-7 10-6-2 5-5 7-10 7" fill="#729c5b"/>',
    '<path d="M7 28c2 10 9 15 17 15s15-5 17-15H7Z" fill="#e3a65d"/><path d="M10 28c3-5 25-5 28 0-3 5-25 5-28 0Z" fill="#d96d4f"/><path d="M18 27c-4-7 9-9 5-15 9 7-3 10 1 15m2 1c-3-5 6-7 3-11 7 5-1 7 1 11" fill="none" stroke="#f6d57a" stroke-width="3" stroke-linecap="round"/><path d="M13 34h22" stroke="#f9ead1" stroke-width="2"/>',
    '<ellipse cx="24" cy="30" rx="19" ry="10" fill="#d69a4d"/><ellipse cx="24" cy="26" rx="17" ry="10" fill="#f0d58b"/><path d="M12 27c5-11 19-11 24-1-6 9-17 10-24 1Zm4 0c3-5 9-6 13-2-3 5-9 6-13 2Z" fill="none" stroke="#d97b47" stroke-width="3"/><circle cx="14" cy="18" r="3" fill="#78a75f"/><circle cx="34" cy="18" r="3" fill="#e07859"/>',
    '<ellipse cx="24" cy="29" rx="20" ry="13" fill="#f2dba7"/><ellipse cx="24" cy="29" rx="13" ry="8" fill="#e77b50"/><path d="M11 24c4-7 21-8 26 0M11 34c5 6 21 6 26 0" fill="none" stroke="#6f9a62" stroke-width="3"/><circle cx="18" cy="27" r="2" fill="#fff0ca"/><circle cx="29" cy="31" r="2" fill="#fff0ca"/>',
    '<ellipse cx="24" cy="30" rx="21" ry="12" fill="#f1d99d"/><ellipse cx="24" cy="29" rx="14" ry="7" fill="#d86748"/><path d="M10 24h28M13 36h22" stroke="#709c5e" stroke-width="3" stroke-linecap="round"/><circle cx="17" cy="28" r="2" fill="#f5e9c4"/><circle cx="28" cy="31" r="2" fill="#f5e9c4"/><path d="M24 19c2-6 7-8 12-6-3 5-7 7-12 7" fill="#75a45f"/>'
  ];
  const $ = selector => document.querySelector(selector);
  function foodIcon(tier, className) { return '<svg class="' + className + '" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + FOOD_ART[tier] + '</svg>'; }
  const clamp = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Math.floor(Number(value)))) : fallback;
  const freshState = () => {
    const board = Array(SIZE).fill(null);
    [0, 1, 6, 7].forEach(index => { board[index] = 0; });
    return { coins: 80, energy: 100, energyAt: Date.now(), board, served: 0, stamps: 0, destination: 0, storyPage: 1 };
  };
  function loadState() {
    const base = freshState();
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!data || typeof data !== 'object') return base;
      base.coins = clamp(data.coins, 0, 999999, base.coins);
      base.energy = clamp(data.energy, 0, 100, base.energy);
      base.energyAt = clamp(data.energyAt, 0, Date.now(), Date.now());
      base.board = Array.isArray(data.board) ? Array.from({ length: SIZE }, (_, i) => {
        const value = data.board[i]; return Number.isInteger(value) && value >= 0 && value < FOODS.length ? value : null;
      }) : base.board;
      base.served = clamp(data.served, 0, 9999, 0);
      base.stamps = clamp(data.stamps, 0, 2, 0);
      base.destination = clamp(data.destination, 0, DESTINATIONS.length - 1, 0);
      base.storyPage = clamp(data.storyPage, 1, 9999, 1);
    } catch { /* A damaged or unavailable save starts a fresh demo. */ }
    return base;
  }
  const state = loadState();
  let selected = null;
  let toastTimer = 0;
  let regenTimer = 0;
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Storage may be unavailable. */ } };
  function toast(message) {
    const node = $('#toast'); node.textContent = message; node.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('visible'), 2300);
  }
  function applyEnergyRegen() {
    const now = Date.now();
    if (state.energy < 100 && now > state.energyAt) {
      const gained = Math.floor((now - state.energyAt) / REGEN_MS);
      if (gained > 0) { state.energy = Math.min(100, state.energy + gained); state.energyAt += gained * REGEN_MS; }
    } else if (state.energy >= 100) state.energyAt = now;
  }
  function activeOrders() {
    return Array.from({ length: 3 }, (_, slot) => ({ id: state.served + '-' + slot, person: PEOPLE[(state.served + slot) % PEOPLE.length] }));
  }
  function countFood(tier) { return state.board.filter(value => value === tier).length; }
  function renderBoard() {
    const board = $('#merge-board'); board.replaceChildren();
    state.board.forEach((tier, index) => {
      const tile = document.createElement('button'); tile.type = 'button'; tile.className = 'food-tile' + (tier === null ? ' empty' : '') + (selected === index ? ' selected' : '');
      tile.dataset.index = String(index); tile.draggable = tier !== null; tile.setAttribute('role', 'gridcell');
      tile.setAttribute('aria-label', tier === null ? 'Empty pantry spot ' + (index + 1) : FOODS[tier].name + ', pantry spot ' + (index + 1));
      if (selected === index) tile.setAttribute('aria-pressed', 'true');
      if (tier === null) tile.innerHTML = '<span class="food-emoji empty-mark" aria-hidden="true">＋</span>';
      else tile.innerHTML = foodIcon(tier, 'food-art') + '<span class="food-name">' + FOODS[tier].name + '</span>' + (countFood(tier) > 1 ? '<span class="merge-badge" aria-hidden="true">✦</span>' : '');
      tile.addEventListener('click', () => selectTile(index));
      tile.addEventListener('dragstart', event => { if (tier === null) { event.preventDefault(); return; } event.dataTransfer.setData('text/plain', String(index)); event.dataTransfer.effectAllowed = 'move'; });
      tile.addEventListener('dragover', event => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; });
      tile.addEventListener('drop', event => { event.preventDefault(); const from = Number(event.dataTransfer.getData('text/plain')); if (Number.isInteger(from)) moveOrMerge(from, index); });
      board.append(tile);
    });
  }
  function renderOrders() {
    const holder = $('#order-list'); holder.replaceChildren();
    activeOrders().forEach(order => {
      const person = order.person; const ready = state.board.some(value => value === person.tier);
      const row = document.createElement('article'); row.className = 'order-row' + (ready ? ' ready-order' : '');
      const face = document.createElement('span'); face.className = 'visitor-face'; face.textContent = person.avatar; face.setAttribute('aria-hidden', 'true');
      const copy = document.createElement('span'); copy.className = 'order-copy';
      const name = document.createElement('b'); name.textContent = person.name + ' · ' + person.role;
      const line = document.createElement('small'); line.textContent = person.line;
      const dish = document.createElement('span'); dish.className = 'order-dish'; dish.innerHTML = foodIcon(person.tier, 'dish-art') + '<span class="dish-name">' + FOODS[person.tier].name + '</span>';
      copy.append(name, line, dish);
      const serve = document.createElement('button'); serve.type = 'button'; serve.className = 'serve-button' + (ready ? ' ready' : ''); serve.disabled = !ready;
      serve.textContent = ready ? 'Serve order' : 'Need dish'; serve.setAttribute('aria-label', (ready ? 'Serve ' : 'Make ') + FOODS[person.tier].name + ' for ' + person.name); serve.addEventListener('click', () => serveOrder(order.id));
      row.append(face, copy, serve); holder.append(row);
    });
    $('#visitor-count').textContent = activeOrders().length + ' waiting';
  }
  function renderJourney() {
    const destination = DESTINATIONS[state.destination];
    $('#destination-name').textContent = destination.name; $('#travel-note').textContent = destination.note;
    $('#next-stop-title').textContent = destination.next;
    $('#next-stop-copy').textContent = 'Serve ' + (3 - state.stamps) + ' more visitor' + (3 - state.stamps === 1 ? '' : 's') + ' to earn a journey stamp.';
    $('#journey-label').textContent = 'Journey stamps'; $('#journey-count').textContent = state.stamps + ' / 3';
    $('#journey-dots').replaceChildren(...Array.from({ length: 3 }, (_, i) => { const dot = document.createElement('i'); if (i < state.stamps) dot.className = 'done'; return dot; }));
    $('#story-page').textContent = 'PAGE ' + state.storyPage;
    const notes = ['Every city has a flavor. I think this one tastes a little like coming home.', 'The best recipes begin when someone makes room at the table.', 'I’m collecting more than postcards. I’m collecting the people who made them.'];
    $('#journal-text').textContent = '“' + notes[(state.storyPage - 1) % notes.length] + '”';
  }
  function render() {
    applyEnergyRegen();
    $('#coin-count').textContent = state.coins.toLocaleString(); $('#energy-count').textContent = String(state.energy); $('#energy-detail').textContent = String(state.energy);
    $('#energy-fill').style.width = state.energy + '%';
    const occupied = state.board.filter(value => value !== null).length; $('#board-count').textContent = occupied + ' / ' + SIZE + ' pantry spots';
    $('#gather-button').disabled = state.energy < 1 || !state.board.includes(null);
    renderBoard(); renderOrders(); renderJourney();
  }
  function merge(from, to) {
    const tier = state.board[from];
    if (tier === null || state.board[to] !== tier || tier >= FOODS.length - 1) return false;
    state.board[to] = tier + 1; state.board[from] = null; selected = null;
    toast(FOODS[tier].name + ' became ' + FOODS[tier + 1].name + '.'); return true;
  }
  function moveOrMerge(from, to) {
    if (from === to || from < 0 || from >= SIZE || to < 0 || to >= SIZE || state.board[from] === null) return;
    let changed = false;
    if (state.board[to] === state.board[from]) changed = merge(from, to);
    else if (state.board[to] === null) { state.board[to] = state.board[from]; state.board[from] = null; selected = null; changed = true; }
    else { selected = to; toast('Choose a matching food or an empty spot.'); }
    if (changed) { save(); render(); } else if (state.board[to] !== null) renderBoard();
  }
  function selectTile(index) {
    if (selected === null) { selected = index; renderBoard(); return; }
    if (selected === index) { selected = null; renderBoard(); return; }
    moveOrMerge(selected, index);
  }
  function gather() {
    applyEnergyRegen(); const index = state.board.indexOf(null);
    if (index === -1) { toast('Your pantry is full. Move or merge a food first.'); return; }
    if (state.energy < 1) { toast('The kitchen needs a moment to catch its breath.'); return; }
    state.energy -= 1; state.energyAt = Date.now(); state.board[index] = 0; save(); render(); toast('A fresh tomato joined your pantry.');
  }
  function serveOrder(id) {
    const order = activeOrders().find(value => value.id === id); if (!order) return;
    const person = order.person; const index = state.board.findIndex(value => value === person.tier);
    if (index === -1) { toast('Make a ' + FOODS[person.tier].name + ' first.'); return; }
    const reward = 25 + person.tier * 5;
    state.board[index] = null; state.coins += reward; state.served += 1; state.stamps += 1; state.storyPage += 1; selected = null;
    if (state.stamps >= 3) { state.stamps = 0; state.destination = (state.destination + 1) % DESTINATIONS.length; toast('Journey stamp earned. Welcome to ' + DESTINATIONS[state.destination].name + '!'); }
    else toast(person.name + ' loved the ' + FOODS[person.tier].name + '. +' + reward + ' coins.');
    save(); render();
  }
  function reset() { Object.assign(state, freshState()); selected = null; save(); render(); toast('Your little journey starts again in Lisbon.'); }
  $('#gather-button').addEventListener('click', gather);
  $('#reset-button').addEventListener('click', reset);
  $('#recipe-button').addEventListener('click', () => {
    $('#recipe-chain').replaceChildren(...FOODS.map((food, index) => {
      const item = document.createElement('li'); item.className = 'recipe-step' + (countFood(index) > 0 ? ' current-step' : '');
      item.innerHTML = foodIcon(index, 'recipe-art') + '<span><b>' + food.name + '</b><small>' + food.note + '</small></span><em>' + countFood(index) + ' ON BOARD</em>'; return item;
    }));
    $('#recipe-dialog').showModal();
  });
  $('#close-recipes').addEventListener('click', () => $('#recipe-dialog').close());
  $('#recipe-dialog').addEventListener('click', event => { if (event.target === $('#recipe-dialog')) $('#recipe-dialog').close(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && $('#recipe-dialog').open) $('#recipe-dialog').close();
    if (event.key.toLowerCase() === 'g' && !event.ctrlKey && !event.metaKey && !event.target.matches('input,textarea,select')) gather();
  });
  regenTimer = window.setInterval(() => { const before = state.energy; applyEnergyRegen(); if (before !== state.energy) { save(); render(); } }, 5000);
  window.addEventListener('pagehide', () => { clearInterval(regenTimer); save(); });
  render();
})();
