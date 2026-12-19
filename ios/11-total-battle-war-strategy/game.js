(() => {
  'use strict';

  const SAVE_KEY = 'total-battle-crownfall-orders-v1';
  const $ = (id) => document.getElementById(id);
  const now = () => Date.now();
  const fmt = (value) => Math.max(0, Math.floor(value)).toLocaleString('en-US');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const COST_KEYS = ['food', 'wood', 'stone', 'gold'];
  const BUILDINGS = [
    { id: 'keep', name: 'Citadel', icon: '♜', label: 'COMMAND', description: 'The seat of your march and the heart of the capital.', cost: { wood: 82, stone: 74 }, unlock: 'Raises capital level.' },
    { id: 'barracks', name: 'Barracks', icon: '♟', label: 'MUSTER', description: 'Prepare a larger company of guardsmen for the road.', cost: { food: 72, wood: 48 }, unlock: 'Adds troop might.' },
    { id: 'farm', name: 'Granary', icon: '◆', label: 'PROVISIONS', description: 'Store grain gathered from the western fields.', cost: { wood: 54, stone: 30 }, unlock: 'Improves food production.' },
    { id: 'lumber', name: 'Lumber Camp', icon: '▰', label: 'SUPPLY', description: 'Cut timber for siege engines and strong walls.', cost: { food: 34, stone: 45 }, unlock: 'Improves wood production.' },
    { id: 'quarry', name: 'Stone Quarry', icon: '⬟', label: 'SUPPLY', description: 'Bring dressed stone from the northern ridge.', cost: { food: 38, wood: 42 }, unlock: 'Improves stone production.' },
    { id: 'college', name: 'War College', icon: '⌘', label: 'DOCTRINE', description: 'Study field practice and improve expedition strength.', cost: { wood: 55, stone: 55 }, unlock: 'Unlocks field doctrine.' }
  ];
  const CAPTAINS = [
    { id: 'elowen', name: 'Captain Elowen', mark: 'E', skill: 'Trail Sense', might: 140, line: 'A measured hand for a long march.', tags: ['SCOUTING', 'BALANCED'] },
    { id: 'torren', name: 'Captain Torren', mark: 'T', skill: 'Stone Breaker', might: 168, line: 'Knows where a siege line will give way.', tags: ['SIEGE', 'BREACH'] },
    { id: 'lysa', name: 'Captain Lysa', mark: 'L', skill: 'Field Medic', might: 132, line: 'Keeps a tired company on the road.', tags: ['SUPPORT', 'RECOVERY'] }
  ];
  const NODES = [
    { id: 'capital', x: 2, y: 2, name: 'Ironvale Keep', kind: 'CAPITAL', icon: '♜', difficulty: 0, description: 'Your capital. Collect supplies here and prepare the next march.', reward: 'Kingdom stores' },
    { id: 'pine', x: 1, y: 1, name: 'Pine Hollow', kind: 'RESOURCE SITE', icon: '▰', difficulty: 1, description: 'A timber stand beside a quiet road. A small guard detail should be enough.', reward: '+105 wood' },
    { id: 'mine', x: 3, y: 1, name: 'Old Gold Mine', kind: 'RESOURCE SITE', icon: '✦', difficulty: 2, description: 'An abandoned mine with a sealed store room and scattered sentries.', reward: '+75 gold · +55 stone' },
    { id: 'crypt', x: 4, y: 2, name: 'Hollow Crypt', kind: 'ANCIENT SITE', icon: '◇', difficulty: 2, description: 'A barrow entrance stands open. Reports mention restless guardians.', reward: '+95 stone · captain XP' },
    { id: 'wolves', x: 3, y: 3, name: 'Wolfpack Camp', kind: 'MONSTER CAMP', icon: '✣', difficulty: 1, description: 'Tracks lead to a den in the firs. A trained company can clear it.', reward: '+110 food · +45 wood' },
    { id: 'fort', x: 1, y: 3, name: 'Ashen Watch', kind: 'ABANDONED FORT', icon: '⬟', difficulty: 3, description: 'A damaged watchfort overlooks the road. Its defenders may still be near.', reward: '+80 gold · +70 stone' },
    { id: 'barrow', x: 0, y: 2, name: 'Whispering Barrow', kind: 'ANCIENT SITE', icon: '⌖', difficulty: 2, description: 'A sealed chamber may hold a captain’s old field notes.', reward: '+60 gold · captain XP' },
    { id: 'marsh', x: 4, y: 3, name: 'Mistfen Crossing', kind: 'RESOURCE SITE', icon: '◆', difficulty: 1, description: 'A narrow ford. Scouts report baskets of food left behind.', reward: '+125 food' }
  ];
  const DEFAULT = {
    resources: { food: 420, wood: 360, stone: 280, gold: 180 },
    buildings: { keep: 3, barracks: 2, farm: 2, lumber: 2, quarry: 2, college: 1 },
    guards: 32, catapults: 14, doctrine: 0, selectedCaptain: 'elowen', captainLevels: { elowen: 1, torren: 1, lysa: 1 },
    selectedTarget: null, construction: null, research: null, marches: [], collectAt: now(), clanProgress: 0,
    orders: { upgrade: false, train: false, expedition: false, claimed: false }, chat: ['<b>Kara</b> The north road is quiet for now.', '<b>Dain</b> Scouts saw lights near the old crypt.'],
    lastTick: now()
  };

  function safeState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return structuredClone(DEFAULT);
      return { ...structuredClone(DEFAULT), ...saved,
        resources: { ...DEFAULT.resources, ...(saved.resources || {}) },
        buildings: { ...DEFAULT.buildings, ...(saved.buildings || {}) },
        captainLevels: { ...DEFAULT.captainLevels, ...(saved.captainLevels || {}) },
        orders: { ...DEFAULT.orders, ...(saved.orders || {}) },
        marches: Array.isArray(saved.marches) ? saved.marches : [],
        chat: Array.isArray(saved.chat) ? saved.chat.slice(-12) : DEFAULT.chat.slice()
      };
    } catch { return structuredClone(DEFAULT); }
  }
  const state = safeState();
  let toastTimer = 0;
  let activeView = 'city-view';

  function save() {
    state.lastTick = now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Storage is optional. */ }
  }
  function notify(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('visible');
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => el.classList.remove('visible'), 2600);
  }
  function captain(id) { return CAPTAINS.find((item) => item.id === id) || CAPTAINS[0]; }
  function might() {
    return 80 + state.guards * 5 + state.catapults * 11 + state.doctrine * 45 + CAPTAINS.reduce((sum, item) => sum + (state.captainLevels[item.id] || 1) * (item.id === state.selectedCaptain ? 11 : 3), 0);
  }
  function freeGuards() { return Math.max(0, state.guards - state.marches.reduce((sum, march) => sum + march.guards, 0)); }
  function freeCatapults() { return Math.max(0, state.catapults - state.marches.reduce((sum, march) => sum + march.catapults, 0)); }
  function productionPerMinute() {
    return { food: 4 + state.buildings.farm * 3, wood: 3 + state.buildings.lumber * 2, stone: 2 + state.buildings.quarry * 2, gold: state.buildings.keep >= 4 ? 1 : 0 };
  }
  function accrue() {
    const elapsed = clamp((now() - (state.collectAt || now())) / 60000, 0, 1440);
    if (elapsed <= 0) return;
    const rates = productionPerMinute();
    COST_KEYS.forEach((key) => { state.resources[key] += Math.floor(rates[key] * elapsed); });
    state.collectAt = now();
  }
  function canAfford(cost) { return Object.entries(cost).every(([key, value]) => (state.resources[key] || 0) >= value); }
  function spend(cost) { Object.entries(cost).forEach(([key, value]) => { state.resources[key] -= value; }); }
  function formatCost(cost) { return Object.entries(cost).map(([key, value]) => value + ' ' + key).join(' · '); }

  function renderResources() {
    accrue();
    COST_KEYS.forEach((key) => { const el = $(key); if (el) el.textContent = fmt(state.resources[key]); });
    $('might').textContent = fmt(might());
    $('garrison').textContent = fmt(state.guards + state.catapults);
    $('city-level').textContent = fmt(state.buildings.keep);
    $('guard-count').textContent = fmt(freeGuards()) + ' ready' + (freeGuards() !== state.guards ? ' · ' + fmt(state.guards - freeGuards()) + ' marching' : '');
    $('catapult-count').textContent = fmt(freeCatapults()) + ' ready' + (freeCatapults() !== state.catapults ? ' · ' + fmt(state.catapults - freeCatapults()) + ' marching' : '');
    $('clan-player-might').innerHTML = fmt(might()) + ' <small>MIGHT</small>';
    const ready = Math.min(100, Math.round((now() - state.collectAt) / 600));
    $('collect-resources').title = 'Collect kingdom production · ' + ready + '% accumulated';
  }

  function renderBuildings() {
    const grid = $('building-grid');
    grid.innerHTML = BUILDINGS.map((building) => {
      const level = state.buildings[building.id];
      const cost = Object.fromEntries(Object.entries(building.cost).map(([key, value]) => [key, value * level]));
      const busy = state.construction && state.construction.id === building.id;
      const locked = Boolean(state.construction);
      const canPay = canAfford(cost);
      const progress = busy ? clamp(100 - ((state.construction.endsAt - now()) / 9000) * 100, 0, 100) : 0;
      const button = busy ? 'WORKING ' + Math.ceil(Math.max(0, state.construction.endsAt - now()) / 1000) + 's' : locked ? 'QUEUE BUSY' : 'UPGRADE<small>' + formatCost(cost) + '</small>';
      return '<article class="building-card"><div class="building-top"><span class="building-icon">' + building.icon + '</span><div><b>' + building.name + '</b><small>' + building.label + ' · LVL ' + level + '</small></div></div><p class="building-desc">' + building.description + '</p><div class="building-foot"><span>' + (busy ? '<span class="meter"><i style="width:' + progress + '%"></i></span>' : building.unlock) + '</span><button data-upgrade="' + building.id + '" ' + (locked || !canPay ? 'disabled' : '') + '>' + button + '</button></div></article>';
    }).join('');
    const badge = $('queue-badge');
    badge.textContent = state.construction ? 'BUILDING · ' + Math.ceil(Math.max(0, state.construction.endsAt - now()) / 1000) + 's' : 'QUEUE OPEN';
  }

  function updateOrders() {
    const orders = [
      { id: 'upgrade', icon: '♜', title: 'Raise the citadel', detail: 'Improve any building once.' },
      { id: 'train', icon: '♟', title: 'Muster a company', detail: 'Train at least 8 guards.' },
      { id: 'expedition', icon: '⌖', title: 'Scout the marches', detail: 'Complete one expedition.' }
    ];
    const done = orders.filter((item) => state.orders[item.id]).length;
    $('order-count').textContent = done + ' / 3';
    $('orders-list').innerHTML = orders.map((item) => '<div class="order-row"><span class="order-icon">' + item.icon + '</span><span><b>' + item.title + '</b><small>' + item.detail + '</small></span><span class="order-state">' + (state.orders[item.id] ? '✓ DONE' : 'OPEN') + '</span></div>').join('');
    const reward = document.querySelector('.order-reward');
    if (done === 3 && !state.orders.claimed) {
      state.orders.claimed = true; state.resources.food += 90; state.resources.gold += 35;
      notify('Campaign complete: supplies and gold added.');
    }
    reward.innerHTML = state.orders.claimed ? 'CAMPAIGN REWARD <b>CLAIMED</b><span>✓</span>' : 'REWARD <b>+90 food</b><span>✦</span>';
  }

  function renderResearch() {
    const names = ['Marching Orders', 'Field Signals', 'Siege Formation'];
    const title = names[state.doctrine] || 'Doctrine Complete';
    $('research-title').textContent = state.research ? state.research.name + ' · ' + Math.ceil(Math.max(0, state.research.endsAt - now()) / 1000) + 's' : title;
    $('research-meter').style.width = state.research ? clamp(100 - ((state.research.endsAt - now()) / 8000) * 100, 0, 100) + '%' : (state.doctrine * 33) + '%';
    $('research-status').textContent = state.research ? 'Doctrine study underway.' : state.doctrine >= 3 ? 'All local doctrine studies complete.' : 'Doctrine level ' + state.doctrine + ' · each study improves march strength.';
    $('research-button').disabled = Boolean(state.research) || state.doctrine >= 3 || state.resources.gold < 70 + state.doctrine * 45;
    $('research-button').innerHTML = state.doctrine >= 3 ? 'DOCTRINE COMPLETE' : state.research ? 'STUDY IN PROGRESS' : 'STUDY DOCTRINE<small>' + (70 + state.doctrine * 45) + ' gold</small>';
  }

  function renderTargets() {
    $('world-map').innerHTML = NODES.map((node) => {
      const classes = ['map-tile'];
      if (node.id === 'capital') classes.push('capital');
      else if (node.kind === 'MONSTER CAMP') classes.push('monster');
      else if (node.kind === 'ANCIENT SITE' || node.kind === 'ABANDONED FORT') classes.push('ruin');
      if (state.selectedTarget === node.id) classes.push('selected');
      return '<button class="' + classes.join(' ') + '" style="grid-column:' + (node.x + 1) + ';grid-row:' + (node.y + 1) + '" data-node="' + node.id + '" aria-label="' + node.name + '"><span class="poi-icon">' + node.icon + '</span><small>' + node.name + '</small></button>';
    }).join('');
    const node = NODES.find((item) => item.id === state.selectedTarget);
    if (!node) {
      $('target-icon').textContent = '⌖'; $('target-name').textContent = 'Choose a map location'; $('target-kind').textContent = 'SCOUT REPORT';
      $('target-description').textContent = 'Select a marked location to read the scout report.'; $('target-reward').innerHTML = '<span>Potential haul</span><b>—</b>';
    } else {
      $('target-icon').textContent = node.icon; $('target-name').textContent = node.name; $('target-kind').textContent = node.kind;
      $('target-description').textContent = node.description; $('target-reward').innerHTML = '<span>Potential haul</span><b>' + node.reward + '</b>';
    }
    const select = $('march-captain');
    const previous = select.value || state.selectedCaptain;
    select.innerHTML = CAPTAINS.map((item) => '<option value="' + item.id + '">' + item.name + ' · ' + item.skill + '</option>').join('');
    select.value = CAPTAINS.some((item) => item.id === previous) ? previous : state.selectedCaptain;
    const allowed = Boolean(node && node.id !== 'capital' && state.marches.length < 2);
    $('send-march').disabled = !allowed;
    $('march-hint').textContent = state.marches.length >= 2 ? 'Both expedition slots are occupied.' : node ? 'Difficulty ' + node.difficulty + ' · choose a captain and company.' : 'A destination must be selected.';
  }

  function renderMarches() {
    $('active-march-count').textContent = state.marches.length + ' / 2';
    if (!state.marches.length) { $('march-list').innerHTML = '<p class="empty-state">No expeditions underway.</p>'; return; }
    $('march-list').innerHTML = state.marches.map((march) => {
      const node = NODES.find((item) => item.id === march.target) || NODES[1];
      const remaining = march.endsAt - now();
      const width = clamp(100 - remaining / march.duration * 100, 0, 100);
      return '<article class="march-card"><div class="march-card-head"><b>' + node.name + '</b><small>' + (remaining > 0 ? Math.ceil(remaining / 1000) + 's · EN ROUTE' : 'RETURNING') + '</small></div><small>' + captain(march.captain).name + ' · ' + march.guards + ' guards · ' + march.catapults + ' catapults</small><div class="march-progress"><i style="width:' + width + '%"></i></div>' + (remaining <= 0 ? '<button data-return="' + march.id + '">READ FIELD REPORT</button>' : '') + '</article>';
    }).join('');
  }

  function renderCaptains() {
    $('captain-grid').innerHTML = CAPTAINS.map((item) => {
      const level = state.captainLevels[item.id] || 1;
      const selected = state.selectedCaptain === item.id;
      return '<button class="captain-card ' + (selected ? 'selected' : '') + '" data-captain="' + item.id + '" aria-pressed="' + selected + '"><span class="captain-portrait">' + item.mark + '</span><h3>' + item.name + '</h3><p>' + item.line + '</p><div class="captain-tags">' + item.tags.map((tag) => '<span>' + tag + '</span>').join('') + '<span>LV ' + level + '</span></div>' + (selected ? '<small class="active-label">FIELD COMMAND</small>' : '') + '</button>';
    }).join('');
    const selected = captain(state.selectedCaptain);
    const level = state.captainLevels[selected.id] || 1;
    const power = selected.might + (level - 1) * 35;
    $('featured-captain').textContent = selected.name; $('featured-mark').textContent = selected.mark; $('captain-summary-copy').textContent = selected.line;
    $('captain-detail-name').textContent = selected.name; $('captain-detail-copy').textContent = selected.line; $('captain-level').textContent = fmt(level);
    $('captain-skill').textContent = selected.skill; $('captain-detail-might').textContent = fmt(power); $('captain-might').textContent = fmt(CAPTAINS.reduce((sum, item) => sum + item.might + ((state.captainLevels[item.id] || 1) - 1) * 35, 0));
    $('train-captain').disabled = state.resources.gold < 50;
  }

  function renderClan() {
    $('clan-progress').textContent = fmt(state.clanProgress) + ' / 500'; $('clan-meter').style.width = clamp(state.clanProgress / 5, 0, 100) + '%';
    $('clan-contribute').disabled = state.resources.food < 80 || state.clanProgress >= 500;
    $('clan-contribute').textContent = state.clanProgress >= 500 ? 'ROAD SECURED · THANK YOU' : 'CONTRIBUTE 80 FOOD';
    $('chat-log').innerHTML = state.chat.slice(-12).map((line) => '<div class="chat-message">' + line + '</div>').join('');
  }

  function render() {
    renderResources(); renderBuildings(); updateOrders(); renderResearch(); renderTargets(); renderMarches(); renderCaptains(); renderClan();
    document.querySelectorAll('.view').forEach((view) => { view.hidden = view.id !== activeView; view.classList.toggle('active', view.id === activeView); });
    document.querySelectorAll('.tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.view === activeView));
  }

  function train(kind) {
    if (kind === 'guards') {
      if (state.resources.food < 60) return notify('You need 60 food to muster guards.');
      spend({ food: 60 }); state.guards += 8; state.orders.train = state.guards >= 40;
      $('training-status').textContent = 'Eight guardsmen joined the company.'; notify('Guardsmen ready for the road.');
    } else {
      if (state.resources.wood < 45) return notify('You need 45 wood to assemble catapults.');
      spend({ wood: 45 }); state.catapults += 2; $('training-status').textContent = 'Two catapults rolled out of the yard.'; notify('Siege engines prepared.');
    }
    save(); render();
  }

  function startUpgrade(id) {
    if (state.construction) return notify('The construction queue is occupied.');
    const building = BUILDINGS.find((item) => item.id === id); if (!building) return;
    const level = state.buildings[id]; const cost = Object.fromEntries(Object.entries(building.cost).map(([key, value]) => [key, value * level]));
    if (!canAfford(cost)) return notify('Need ' + formatCost(cost) + ' to upgrade ' + building.name + '.');
    spend(cost); state.construction = { id, name: building.name, endsAt: now() + 9000 }; save(); render();
    notify(building.name + ' upgrade started.');
  }

  function studyDoctrine() {
    const cost = 70 + state.doctrine * 45;
    if (state.doctrine >= 3 || state.research) return;
    if (state.resources.gold < cost) return notify('Need ' + cost + ' gold to study this doctrine.');
    spend({ gold: cost }); const names = ['Marching Orders', 'Field Signals', 'Siege Formation'];
    state.research = { name: names[state.doctrine], endsAt: now() + 8000 }; save(); render(); notify('Doctrine study started.');
  }

  function troopPreset() {
    const preset = $('march-size').value;
    if (preset === 'balanced') return { guards: 16, catapults: 4 };
    if (preset === 'heavy') return { guards: 24, catapults: 8 };
    return { guards: 8, catapults: 0 };
  }

  function sendMarch() {
    const node = NODES.find((item) => item.id === state.selectedTarget); if (!node || node.id === 'capital') return notify('Choose a destination first.');
    if (state.marches.length >= 2) return notify('Both expedition slots are occupied.');
    const troops = troopPreset();
    if (freeGuards() < troops.guards || freeCatapults() < troops.catapults) return notify('The selected company is larger than your ready garrison.');
    const person = captain($('march-captain').value);
    const duration = 10000 + node.difficulty * 1800;
    const strength = troops.guards * 5 + troops.catapults * 11 + person.might + (state.captainLevels[person.id] - 1) * 35 + state.doctrine * 45;
    state.marches.push({ id: String(now()) + '-' + Math.random().toString(36).slice(2, 7), target: node.id, captain: person.id, guards: troops.guards, catapults: troops.catapults, difficulty: node.difficulty, strength, duration, endsAt: now() + duration });
    state.selectedCaptain = person.id; save(); render(); notify(person.name + ' has begun the march to ' + node.name + '.');
  }

  function returnMarch(id) {
    const index = state.marches.findIndex((item) => item.id === id); if (index < 0) return;
    const march = state.marches[index]; if (march.endsAt > now()) return;
    state.marches.splice(index, 1);
    const node = NODES.find((item) => item.id === march.target) || NODES[1];
    const defense = 115 + node.difficulty * 83;
    const win = march.strength >= defense;
    const loss = win ? Math.max(0, Math.floor(march.guards * node.difficulty / 20)) : Math.ceil(march.guards * 0.28);
    state.guards = Math.max(0, state.guards - loss);
    if (win) {
      if (node.id === 'pine') state.resources.wood += 105;
      else if (node.id === 'mine') { state.resources.gold += 75; state.resources.stone += 55; }
      else if (node.id === 'crypt') { state.resources.stone += 95; state.captainLevels[march.captain] = (state.captainLevels[march.captain] || 1) + 1; }
      else if (node.id === 'wolves') { state.resources.food += 110; state.resources.wood += 45; }
      else if (node.id === 'fort') { state.resources.gold += 80; state.resources.stone += 70; }
      else if (node.id === 'barrow') { state.resources.gold += 60; state.captainLevels[march.captain] = (state.captainLevels[march.captain] || 1) + 1; }
      else if (node.id === 'marsh') state.resources.food += 125;
      state.orders.expedition = true;
      $('city-caption').textContent = node.name + ' secured. Your company returned with supplies.';
      notify(node.name + ' secured. ' + (loss ? loss + ' guards were lost.' : 'The company returned intact.'));
    } else {
      $('city-caption').textContent = 'The march at ' + node.name + ' was repelled. Regroup and send a stronger company.';
      notify('The company withdrew from ' + node.name + '; ' + loss + ' guards were lost.');
    }
    save(); render();
  }

  function tick() {
    let changed = false;
    if (state.construction && state.construction.endsAt <= now()) {
      state.buildings[state.construction.id] += 1;
      if (state.construction.id === 'keep') state.orders.upgrade = true;
      $('city-caption').textContent = state.construction.name + ' raised to level ' + state.buildings[state.construction.id] + '.';
      notify(state.construction.name + ' upgrade complete.'); state.construction = null; changed = true;
    }
    if (state.research && state.research.endsAt <= now()) { state.doctrine += 1; notify(state.research.name + ' completed.'); state.research = null; changed = true; }
    state.marches.filter((march) => march.endsAt <= now()).forEach((march) => returnMarch(march.id));
    if (changed) save();
    render();
  }

  function openModal(title, copy) { $('modal-title').textContent = title; $('modal-copy').textContent = copy; $('modal-backdrop').hidden = false; }
  function closeModal() { $('modal-backdrop').hidden = true; }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.view) { activeView = button.dataset.view; return render(); }
    if (button.dataset.go) { activeView = button.dataset.go; return render(); }
    if (button.dataset.upgrade) return startUpgrade(button.dataset.upgrade);
    if (button.dataset.node) { state.selectedTarget = button.dataset.node; save(); return render(); }
    if (button.dataset.captain) { state.selectedCaptain = button.dataset.captain; save(); return render(); }
    if (button.dataset.return) return returnMarch(button.dataset.return);
    if (button.id === 'collect-resources') {
      const before = { ...state.resources }; accrue(); const rates = productionPerMinute();
      COST_KEYS.forEach((key) => { if (state.resources[key] === before[key]) state.resources[key] += Math.max(1, Math.floor(rates[key] / 2)); });
      save(); render(); notify('Kingdom production collected.'); return;
    }
    if (button.id === 'train-guards') return train('guards');
    if (button.id === 'train-catapults') return train('catapults');
    if (button.id === 'research-button') return studyDoctrine();
    if (button.id === 'send-march') return sendMarch();
    if (button.id === 'train-captain') {
      if (state.resources.gold < 50) return notify('Need 50 gold to train a captain.');
      spend({ gold: 50 }); state.captainLevels[state.selectedCaptain] += 1; save(); render(); notify(captain(state.selectedCaptain).name + ' gained a level.'); return;
    }
    if (button.id === 'clan-contribute') {
      if (state.resources.food < 80) return notify('Need 80 food to contribute.');
      if (state.clanProgress >= 500) return;
      spend({ food: 80 }); state.clanProgress = Math.min(500, state.clanProgress + 80);
      if (state.clanProgress >= 500) { state.resources.wood += 75; notify('The old road is secure. Clan stores sent 75 wood.'); }
      else notify('Supplies added to the clan expedition.');
      save(); render(); return;
    }
    if (button.id === 'modal-close' || event.target.id === 'modal-backdrop') return closeModal();
    if (button.id === 'info-button') return openModal('Scouts and expeditions', 'Choose a point of interest, select a captain and force size, then send the company. Each route has a local difficulty and returns a report after a short timer. Stronger companies improve the odds, while the map and reward values here are local prototype rules.');
  });
  $('march-captain').addEventListener('change', (event) => { state.selectedCaptain = event.target.value; save(); renderCaptains(); });
  $('chat-form').addEventListener('submit', (event) => {
    event.preventDefault(); const input = $('chat-input'); const message = input.value.trim(); if (!message) return;
    const escaped = message.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    state.chat.push('<b>You</b> ' + escaped); state.chat = state.chat.slice(-12); input.value = ''; save(); renderClan();
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModal(); });

  render();
  window.setInterval(tick, 500);
  window.setInterval(save, 5000);
})();
