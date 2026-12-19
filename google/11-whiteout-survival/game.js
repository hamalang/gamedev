(function () {
  'use strict';

  var STORAGE_KEY = 'whiteout-survival-frosthaven-v1';
  var roleNames = ['woodcutters', 'hunters', 'cooks', 'medics'];
  var heroes = [
    { name: 'Molly', role: 'Hearthkeeper', icon: '♨', line: 'A steady hand for the warmest work.', selected: true },
    { name: 'Sergey', role: 'Pathfinder', icon: '➶', line: 'Knows which drifts hide a safe route.', selected: true },
    { name: 'Natalia', role: 'Medic', icon: '✚', line: 'Keeps the crew moving through the cold.', selected: false }
  ];
  var defaults = {
    day: 1, food: 420, wood: 310, coal: 180, steel: 120, gems: 10,
    furnace: 1, heat: 68, people: 16, capacity: 20, morale: 82,
    roles: { woodcutters: 4, hunters: 4, cooks: 3, medics: 1 },
    shelter: 1, kitchen: 1, cacheReady: true, tasks: { collect: false, hearth: false, expedition: false },
    heroLevel: 1, selectedHeroes: [0, 1], fishing: 3, treasureReady: true,
    expedition: null, build: null, lastTick: Date.now(), heroes: heroes
  };
  var state = loadState();
  var toastTimer = null;
  var buildTimer = null;
  var expeditionTimer = null;

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function loadState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved) return Object.assign(clone(defaults), saved, { roles: Object.assign({}, defaults.roles, saved.roles || {}), tasks: Object.assign({}, defaults.tasks, saved.tasks || {}) });
    } catch (error) { /* local storage can be unavailable */ }
    return clone(defaults);
  }
  function save() {
    state.lastTick = Date.now();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* page remains playable */ }
  }
  function number(id) { return document.getElementById(id); }
  function format(value) { return Math.max(0, Math.round(value)).toLocaleString('en-US'); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function assigned() { return roleNames.reduce(function (sum, role) { return sum + state.roles[role]; }, 0); }
  function selectedPower() { return 80 + state.heroLevel * 24 + state.selectedHeroes.length * 18; }
  function notify(message) {
    var element = number('toast'); element.textContent = message; element.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { element.classList.remove('visible'); }, 2600);
  }
  function costAllows(cost) { return Object.keys(cost).every(function (key) { return state[key] >= cost[key]; }); }
  function spend(cost) { Object.keys(cost).forEach(function (key) { state[key] -= cost[key]; }); }
  function applyIdle() {
    var elapsed = Math.max(0, Math.min(7200, (Date.now() - (state.lastTick || Date.now())) / 1000));
    if (elapsed < 5) return;
    var multiplier = Math.min(12, elapsed / 30);
    state.food += state.roles.hunters * 2 * multiplier;
    state.wood += state.roles.woodcutters * 1.5 * multiplier;
    state.coal += Math.max(1, state.furnace) * multiplier;
    state.morale = clamp(state.morale + state.roles.cooks * .2 * multiplier - elapsed / 600, 25, 100);
  }
  function renderResources() {
    number('food-count').textContent = format(state.food); number('wood-count').textContent = format(state.wood); number('coal-count').textContent = format(state.coal); number('steel-count').textContent = format(state.steel); number('gem-count').textContent = format(state.gems);
    number('day-number').textContent = String(state.day).padStart(2, '0');
    number('people-summary').textContent = state.people + ' survivors';
  }
  function renderTown() {
    var total = assigned(); var idle = Math.max(0, state.people - total);
    number('assigned-total').textContent = total; number('idle-total').textContent = idle; number('capacity-label').textContent = state.people + ' / ' + state.capacity; number('morale-value').textContent = Math.round(state.morale) + '%';
    roleNames.forEach(function (role) { number(role + '-count').textContent = state.roles[role]; });
    number('furnace-level').textContent = state.furnace; number('heat-value').textContent = Math.round(state.heat) + '°'; number('heat-meter').style.width = clamp(state.heat, 0, 100) + '%';
    number('heat-copy').textContent = state.heat >= 80 ? 'Warmth flourishing' : (state.heat >= 55 ? 'Warmth holding' : 'The fire needs fuel');
    var furnaceCost = { wood: 130 + state.furnace * 55, steel: 80 + state.furnace * 35 };
    number('furnace-cost').textContent = format(furnaceCost.wood) + ' wood · ' + format(furnaceCost.steel) + ' steel'; number('upgrade-furnace').disabled = !!state.build || !costAllows(furnaceCost);
    number('shelter-level').textContent = state.shelter + ' restored · ' + (state.shelter * 20) + ' beds'; number('kitchen-level').textContent = state.kitchen + ' restored · meals ready';
    number('build-shelter').disabled = !costAllows({ wood: 100, steel: 30 }); number('build-kitchen').disabled = !costAllows({ wood: 75, steel: 25 });
    number('town-progress').textContent = Math.min(4, state.shelter + state.kitchen - 1 + state.furnace - 1);
    number('cache-copy').textContent = state.cacheReady ? 'Collect the day’s salvaged supplies' : 'The next cache arrives tomorrow'; number('claim-cache').disabled = !state.cacheReady;
    ['collect', 'hearth', 'expedition'].forEach(function (task) { number('task-' + task).classList.toggle('done', state.tasks[task]); }); number('task-count').textContent = Object.keys(state.tasks).filter(function (key) { return state.tasks[key]; }).length;
    if (state.build) { number('build-progress').hidden = false; number('build-label').textContent = state.build.kind === 'furnace' ? 'Furnace work in progress' : 'Restoration in progress'; number('upgrade-furnace').disabled = true; }
    else number('build-progress').hidden = true;
  }
  function renderHeroes() {
    number('hero-level').textContent = state.heroLevel; number('squad-power').textContent = selectedPower();
    var roster = number('hero-roster'); roster.innerHTML = '';
    state.heroes.forEach(function (hero, index) {
      var card = document.createElement('article'); card.className = 'hero-card' + (state.selectedHeroes.indexOf(index) >= 0 ? ' selected' : '');
      card.innerHTML = '<div class="hero-portrait">' + hero.icon + '</div><div><h3>' + hero.name + '</h3><p>' + hero.line + '</p><span class="hero-tag">' + hero.role.toUpperCase() + ' · LV. ' + state.heroLevel + '</span></div><button class="hero-select" data-hero="' + index + '">' + (state.selectedHeroes.indexOf(index) >= 0 ? 'Selected' : 'Add to squad') + '</button>';
      roster.appendChild(card);
    });
    roster.querySelectorAll('[data-hero]').forEach(function (button) { button.addEventListener('click', function () { toggleHero(Number(button.dataset.hero)); }); });
    number('train-heroes').disabled = !costAllows({ food: 40, steel: 25 });
  }
  function renderFrontier() {
    var active = state.expedition && state.expedition.until > Date.now();
    number('send-expedition').disabled = !!active; number('send-expedition').textContent = active ? 'Expedition away…' : 'Send expedition ➜'; number('expedition-state').textContent = active ? 'IN THE FIELD' : 'READY'; number('expedition-state').classList.toggle('busy', !!active); number('expedition-progress').hidden = !active;
    number('fish-button').disabled = state.fishing <= 0; number('fishing-count').textContent = state.fishing; number('treasure-button').disabled = !state.treasureReady; number('treasure-status').textContent = state.treasureReady ? 'One cache ready' : 'Come back tomorrow';
  }
  function render() { renderResources(); renderTown(); renderHeroes(); renderFrontier(); }
  function changeRole(role, delta) { var next = state.roles[role] + delta; if (next < 0 || assigned() + delta > state.people) return; state.roles[role] = next; state.morale = clamp(state.morale + (delta > 0 ? .4 : -.3), 0, 100); save(); render(); }
  function watchBuild() {
    clearInterval(buildTimer); buildTimer = setInterval(function () { if (!state.build) return; var remaining = state.build.until - Date.now(); number('build-timer').textContent = Math.max(0, Math.ceil(remaining / 1000)) + 's'; number('build-meter').style.width = clamp(100 - remaining / 80, 0, 100) + '%'; if (remaining <= 0) finishBuild(); }, 250);
  }
  function startBuild(kind) {
    if (state.build) { watchBuild(); return; }
    var cost = kind === 'furnace' ? { wood: 130 + state.furnace * 55, steel: 80 + state.furnace * 35 } : (kind === 'shelter' ? { wood: 100, steel: 30 } : { wood: 75, steel: 25 });
    if (!costAllows(cost)) { notify('Your settlement needs more supplies for that project.'); return; }
    spend(cost); state.build = { kind: kind, started: Date.now(), until: Date.now() + 8000 }; state.tasks.hearth = kind === 'furnace' ? true : state.tasks.hearth; save(); render(); notify('The crew started working. Check back in a moment.');
    watchBuild();
  }
  function finishBuild() { var kind = state.build && state.build.kind; if (!kind) return; if (kind === 'furnace') { state.furnace += 1; state.heat = clamp(state.heat + 12, 0, 100); } else if (kind === 'shelter') { state.shelter += 1; state.capacity += 5; } else { state.kitchen += 1; state.morale = clamp(state.morale + 7, 0, 100); } state.build = null; save(); render(); notify(kind === 'furnace' ? 'The hearth is stronger. Every survivor feels it.' : 'Restoration complete.'); }
  function collectCache() { if (!state.cacheReady) return; state.food += 80; state.wood += 60; state.coal += 30; state.cacheReady = false; state.tasks.collect = true; save(); render(); notify('Supply cache collected: +80 rations, +60 timber, +30 coal.'); }
  function toggleHero(index) { var at = state.selectedHeroes.indexOf(index); if (at >= 0) { if (state.selectedHeroes.length <= 1) return notify('Keep at least one hero in the squad.'); state.selectedHeroes.splice(at, 1); } else if (state.selectedHeroes.length < 3) state.selectedHeroes.push(index); else return notify('The squad is full. Remove a hero before adding another.'); save(); renderHeroes(); notify('Squad updated.'); }
  function trainHeroes() { if (!costAllows({ food: 40, steel: 25 })) return notify('The training yard needs more food and steel.'); spend({ food: 40, steel: 25 }); state.heroLevel += 1; save(); render(); notify('Shared hero level increased to ' + state.heroLevel + '.'); }
  function sendExpedition() { if (state.expedition && state.expedition.until > Date.now()) return; state.expedition = { until: Date.now() + 8000 }; state.tasks.expedition = true; save(); render(); notify('The scouting party left the settlement.'); clearInterval(expeditionTimer); expeditionTimer = setInterval(function () { if (!state.expedition) return; var left = state.expedition.until - Date.now(); number('expedition-meter').style.width = clamp(100 - left / 80, 0, 100) + '%'; number('expedition-timer').textContent = left > 0 ? 'Returning in ' + Math.ceil(left / 1000) + 's' : 'Return ready'; if (left <= 0) finishExpedition(); }, 250); }
  function finishExpedition() { if (!state.expedition) return; state.expedition = null; state.food += 80; state.wood += 60; state.coal += 30; state.morale = clamp(state.morale + 3, 0, 100); save(); render(); notify('Your heroes returned with supplies.'); }
  function fish() { if (state.fishing <= 0) return; state.fishing -= 1; var catches = [{ text: 'A silver char pulled up from the ice.', food: 45 }, { text: 'A small catch, but enough for tonight.', food: 25 }, { text: 'The line found a frost pearl.', gems: 2 }]; var catchResult = catches[Math.floor(Math.random() * catches.length)]; state.food += catchResult.food || 0; state.gems += catchResult.gems || 0; save(); render(); notify(catchResult.text); }
  function startTreasure() { if (!state.treasureReady) return; showModal('Hidden supplies', 'DIG THE DRIFT', '⌕', '<p>Three drifts. One useful cache. Choose a spot.</p><div class="dig-grid"><button class="dig-spot" data-spot="0">❄</button><button class="dig-spot" data-spot="1">❄</button><button class="dig-spot" data-spot="2">❄</button></div>'); document.querySelectorAll('.dig-spot').forEach(function (button) { button.addEventListener('click', function () { var lucky = Number(button.dataset.spot) === Math.floor(Math.random() * 3); state.treasureReady = false; if (lucky) { state.steel += 45; state.gems += 1; notify('You found steel and a frost gem beneath the drift.'); } else { state.coal += 35; notify('The drift held a useful bundle of coal.'); } closeModal(); save(); render(); }); }); }
  function showModal(title, kicker, art, html, actions) { number('modal-title').textContent = title; number('modal-kicker').textContent = kicker; number('dialog-art').textContent = art; number('modal-content').innerHTML = html; var actionBox = number('modal-actions'); actionBox.innerHTML = ''; (actions || []).forEach(function (action) { var button = document.createElement('button'); button.className = action.primary ? 'primary-button' : 'secondary-button'; button.textContent = action.label; button.addEventListener('click', function () { if (action.run) action.run(); closeModal(); }); actionBox.appendChild(button); }); number('modal-backdrop').hidden = false; }
  function closeModal() { number('modal-backdrop').hidden = true; }
  function showView(id) { document.querySelectorAll('.screen').forEach(function (screen) { screen.hidden = screen.id !== id; }); document.querySelectorAll('.nav-tab').forEach(function (tab) { tab.classList.toggle('active', tab.dataset.view === id); }); }
  function alliance() { showModal('A little help from friends', 'ALLIANCE OUTPOST', '✦', '<p>In the live service, alliances can coordinate healing, growth, exploration, and competition. This local board simulates one small act of support.</p><div class="hero-note">A neighboring camp sent 35 timber and 20 coal.</div>', [{ label: 'Accept supplies', primary: true, run: function () { state.wood += 35; state.coal += 20; save(); render(); notify('Alliance help received.'); } }]); }
  function crewReport() { showModal('Crew report', 'THE PEOPLE', '♟', '<div class="crew-bars"><div class="crew-line"><span>Assigned</span><b>' + assigned() + '</b></div><div class="crew-line"><span>Resting</span><b>' + Math.max(0, state.people - assigned()) + '</b></div><div class="crew-line"><span>Morale</span><b>' + Math.round(state.morale) + '%</b></div><div class="crew-line"><span>Furnace heat</span><b>' + Math.round(state.heat) + '°</b></div></div><p>Role changes alter production and wellbeing immediately in this local demonstration.</p>'); }
  function bind() {
    document.querySelectorAll('[data-role]').forEach(function (button) { button.addEventListener('click', function () { changeRole(button.dataset.role, Number(button.dataset.delta)); }); });
    document.querySelectorAll('[data-view]').forEach(function (button) { button.addEventListener('click', function () { showView(button.dataset.view); }); });
    number('upgrade-furnace').addEventListener('click', function () { startBuild('furnace'); }); number('build-shelter').addEventListener('click', function () { startBuild('shelter'); }); number('build-kitchen').addEventListener('click', function () { startBuild('kitchen'); }); number('claim-cache').addEventListener('click', collectCache); number('train-heroes').addEventListener('click', trainHeroes); number('send-expedition').addEventListener('click', sendExpedition); number('fish-button').addEventListener('click', fish); number('treasure-button').addEventListener('click', startTreasure); number('request-help').addEventListener('click', alliance); number('alliance-button').addEventListener('click', alliance); number('crew-info').addEventListener('click', crewReport); number('gem-info').addEventListener('click', function () { showModal('Frost gems', 'LOCAL CURRENCY', '✦', '<p>Gems are a small local progression token used to make the demo feel like a long-term settlement. The captured store evidence does not disclose item prices or purchase rules.</p>'); }); number('modal-close').addEventListener('click', closeModal); number('modal-backdrop').addEventListener('click', function (event) { if (event.target === event.currentTarget) closeModal(); }); document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeModal(); });
  }
  applyIdle(); bind(); render(); save();
  if (state.build) { startBuild(state.build.kind); }
  if (state.expedition && state.expedition.until <= Date.now()) finishExpedition();
}());
