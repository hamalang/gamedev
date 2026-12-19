(function () {
  'use strict';

  var SAVE_KEY = 'field-day-neighborhood-explorer-v1';
  var STEP_LIMIT = 4;
  var INTERACTION_RANGE = 1.55;
  var species = [
    { id: 'mossling', name: 'Mossling', type: 'Leaf', mark: '🍃', tint: '#e6f2df', cp: 48, catchRate: .9 },
    { id: 'cinderpup', name: 'Cinderpup', type: 'Ember', mark: '🐾', tint: '#f9e6da', cp: 72, catchRate: .82 },
    { id: 'ripplet', name: 'Ripplet', type: 'Water', mark: '💧', tint: '#e1f1f6', cp: 55, catchRate: .88 },
    { id: 'voltik', name: 'Voltik', type: 'Spark', mark: '⚡', tint: '#f8f0d4', cp: 91, catchRate: .72 },
    { id: 'moonmote', name: 'Moonmote', type: 'Dream', mark: '🌙', tint: '#ede6f7', cp: 84, catchRate: .76 },
    { id: 'pebblet', name: 'Pebblet', type: 'Stone', mark: '🪨', tint: '#ece9e0', cp: 63, catchRate: .84 },
    { id: 'windkit', name: 'Windkit', type: 'Breeze', mark: '☁️', tint: '#eaf0f4', cp: 78, catchRate: .79 },
    { id: 'glimmerfin', name: 'Glimmerfin', type: 'Water', mark: '🐟', tint: '#e0f0ec', cp: 103, catchRate: .68 },
    { id: 'auralynx', name: 'Auralynx', type: 'Aurora', mark: '🦊', tint: '#eee8fa', cp: 248, catchRate: .6 }
  ];
  var wilds = [
    { id: 'wild-mossling', speciesId: 'mossling', x: 1, y: 0 },
    { id: 'wild-cinderpup', speciesId: 'cinderpup', x: -2, y: 1 },
    { id: 'wild-ripplet', speciesId: 'ripplet', x: 1, y: -2 },
    { id: 'wild-voltik', speciesId: 'voltik', x: 2, y: 2 },
    { id: 'wild-moonmote', speciesId: 'moonmote', x: -1, y: -2 },
    { id: 'wild-pebblet', speciesId: 'pebblet', x: 2, y: 0 },
    { id: 'wild-windkit', speciesId: 'windkit', x: -2, y: -2 },
    { id: 'wild-glimmerfin', speciesId: 'glimmerfin', x: 3, y: -1 }
  ];
  var places = [
    { id: 'cedar-fountain', kind: 'stop', name: 'Cedar Park Fountain', mark: '✿', x: -1, y: 0, detail: 'A quiet place to collect supplies.' },
    { id: 'little-library', kind: 'stop', name: 'Willow Street Library', mark: '▤', x: 0, y: 2, detail: 'A neighborhood stop with a fresh bag.' },
    { id: 'garden-gate', kind: 'stop', name: 'Community Garden Gate', mark: '♧', x: -2, y: -1, detail: 'A leafy corner along the loop.' },
    { id: 'willow-gym', kind: 'gym', name: 'Willow Trail Gym', mark: '⌂', x: 0, y: -2, detail: 'A friendly local practice battle.' },
    { id: 'riverside-raid', kind: 'raid', name: 'Riverside Raid', mark: '✦', x: 2, y: 1, detail: 'A larger team challenge awaits.' }
  ];
  var state = loadState();
  var activeEncounter = null;
  var toastTimer = 0;
  var dexFilter = 'all';

  function el(id) { return document.getElementById(id); }
  function getSpecies(id) { return species.find(function (item) { return item.id === id; }) || species[0]; }
  function defaultState() {
    return {
      view: 'map', xp: 0, balls: 8, berries: 3, dust: 120, potions: 2, coins: 0,
      position: { x: 0, y: 0 }, steps: 0, caught: {}, caughtWilds: [], seen: [],
      spunStops: [], buddyId: null, buddyDistance: {}, buddyCandy: {}, gymWins: 0, raidWins: 0,
      research: { steps: 0, catches: 0, stops: 0, claimed: false }
    };
  }
  function cleanCount(value, max) {
    var n = Math.floor(Number(value));
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, max === undefined ? n : Math.min(max, n));
  }
  function loadState() {
    var base = defaultState();
    try {
      var saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      base.view = ['map', 'dex', 'buddy', 'battle'].indexOf(saved.view) >= 0 ? saved.view : 'map';
      base.xp = cleanCount(saved.xp);
      base.balls = cleanCount(saved.balls, 999);
      base.berries = cleanCount(saved.berries, 999);
      base.dust = cleanCount(saved.dust, 999999);
      base.potions = cleanCount(saved.potions, 999);
      base.coins = cleanCount(saved.coins, 999999);
      base.position = saved.position && typeof saved.position === 'object' ? {
        x: Math.max(-STEP_LIMIT, Math.min(STEP_LIMIT, Math.floor(Number(saved.position.x) || 0))),
        y: Math.max(-STEP_LIMIT, Math.min(STEP_LIMIT, Math.floor(Number(saved.position.y) || 0)))
      } : base.position;
      base.steps = cleanCount(saved.steps);
      base.caughtWilds = Array.isArray(saved.caughtWilds) ? saved.caughtWilds.filter(function (id) { return wilds.some(function (wild) { return wild.id === id; }); }) : [];
      base.seen = Array.isArray(saved.seen) ? saved.seen.filter(function (id) { return species.some(function (item) { return item.id === id; }); }) : [];
      base.spunStops = Array.isArray(saved.spunStops) ? saved.spunStops.filter(function (id) { return places.some(function (place) { return place.id === id && place.kind === 'stop'; }); }) : [];
      base.caught = {};
      if (saved.caught && typeof saved.caught === 'object') species.forEach(function (item) { base.caught[item.id] = cleanCount(saved.caught[item.id], 999); });
      base.buddyId = saved.buddyId && species.some(function (item) { return item.id === saved.buddyId; }) && base.caught[saved.buddyId] > 0 ? saved.buddyId : null;
      base.buddyDistance = {};
      base.buddyCandy = {};
      species.forEach(function (item) {
        base.buddyDistance[item.id] = Math.max(0, Math.min(9999, Number(saved.buddyDistance && saved.buddyDistance[item.id]) || 0));
        base.buddyCandy[item.id] = cleanCount(saved.buddyCandy && saved.buddyCandy[item.id], 999);
      });
      base.gymWins = cleanCount(saved.gymWins);
      base.raidWins = cleanCount(saved.raidWins);
      var research = saved.research && typeof saved.research === 'object' ? saved.research : {};
      base.research = { steps: cleanCount(research.steps), catches: cleanCount(research.catches), stops: cleanCount(research.stops), claimed: !!research.claimed };
    } catch (error) { return defaultState(); }
    return base;
  }
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) { /* Local progress is optional when browser storage is unavailable. */ }
  }
  function notify(message) {
    var toast = el('toast');
    if (!toast) return;
    toast.textContent = message; toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  function xpForLevel() { return 250; }
  function trainerLevel() { return 1 + Math.floor(state.xp / xpForLevel()); }
  function xpProgress() { return state.xp % xpForLevel(); }
  function addXp(amount) {
    var oldLevel = trainerLevel();
    state.xp += amount;
    if (trainerLevel() > oldLevel) notify('Level up! You reached Trainer level ' + trainerLevel() + '.');
  }
  function getCaughtSpecies() {
    return species.filter(function (item) { return (state.caught[item.id] || 0) > 0; }).sort(function (a, b) { return b.cp - a.cp; });
  }
  function totalCaught() { return Object.keys(state.caught).reduce(function (sum, id) { return sum + (state.caught[id] || 0); }, 0); }
  function distanceTo(point) { return Math.hypot(point.x - state.position.x, point.y - state.position.y); }
  function distanceLabel(distance) { return distance < .01 ? 'Right here' : distance.toFixed(1) + ' blocks away'; }
  function inRange(point) { return distanceTo(point) <= INTERACTION_RANGE; }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function mapPosition(point) {
    return {
      left: clamp(50 + (point.x - state.position.x) * 15, 7, 93),
      top: clamp(50 + (point.y - state.position.y) * 14, 7, 91)
    };
  }
  function byPointId(id) { return places.find(function (place) { return place.id === id; }); }
  function byWildId(id) { return wilds.find(function (wild) { return wild.id === id; }); }
  function iconsByKind(kind) { return kind === 'stop' ? '✿' : kind === 'gym' ? '⌂' : kind === 'raid' ? '✦' : '✧'; }

  function renderHeader() {
    var level = trainerLevel();
    el('trainer-level').textContent = level;
    el('xp-fill').style.width = (xpProgress() / xpForLevel() * 100) + '%';
    el('ball-count').textContent = state.balls;
    el('dust-count').textContent = state.dust;
    el('berry-count').textContent = state.berries;
    var dexCount = species.filter(function (item) { return state.seen.indexOf(item.id) >= 0 || (state.caught[item.id] || 0) > 0; }).length;
    el('dex-nav-count').textContent = dexCount;
    el('mobile-dex-count').textContent = dexCount;
  }
  function renderNavigation() {
    document.querySelectorAll('[data-view]').forEach(function (button) {
      var active = button.dataset.view === state.view;
      button.classList.toggle('active', active);
    });
    document.querySelectorAll('.screen').forEach(function (screen) {
      screen.classList.toggle('active', screen.id === state.view + '-screen');
    });
  }
  function renderMap() {
    var mapMarkers = el('map-markers');
    var pins = [];
    places.forEach(function (place) {
      var pos = mapPosition(place);
      pins.push('<button class="map-marker marker-' + place.kind + '" type="button" data-action="visit" data-kind="' + place.kind + '" data-id="' + place.id + '" style="left:' + pos.left + '%;top:' + pos.top + '%" aria-label="' + place.name + ', ' + distanceLabel(distanceTo(place)) + '"><span class="marker-icon"><span>' + place.mark + '</span></span><span class="marker-label">' + place.name + '</span></button>');
    });
    wilds.forEach(function (wild) {
      if (state.caughtWilds.indexOf(wild.id) >= 0) return;
      var item = getSpecies(wild.speciesId); var pos = mapPosition(wild);
      pins.push('<button class="map-marker marker-wild" type="button" data-action="visit" data-kind="wild" data-id="' + wild.id + '" style="left:' + pos.left + '%;top:' + pos.top + '%" aria-label="Wild ' + item.name + ', ' + distanceLabel(distanceTo(wild)) + '"><span class="marker-icon"><span>' + item.mark + '</span></span><span class="marker-label">Wild ' + item.name + '</span></button>');
    });
    mapMarkers.innerHTML = pins.join('');
    var player = mapPosition({ x: state.position.x, y: state.position.y });
    el('player-pin').style.left = player.left + '%';
    el('player-pin').style.top = player.top + '%';
    el('step-count').innerHTML = state.steps + ' <small>steps</small>';
    el('map-distance').textContent = state.steps + ' local steps';
    el('walk-hint').textContent = state.steps === 0 ? 'Tap a direction to stroll one block.' : 'Route position: ' + (state.position.x >= 0 ? '+' : '') + state.position.x + ', ' + (state.position.y >= 0 ? '+' : '') + state.position.y;
    renderNearby();
    renderResearch();
  }
  function nearbyEntries() {
    var entries = [];
    places.forEach(function (place) { entries.push({ id: place.id, kind: place.kind, name: place.name, detail: place.detail, point: place, mark: place.mark }); });
    wilds.forEach(function (wild) {
      if (state.caughtWilds.indexOf(wild.id) >= 0) return;
      var item = getSpecies(wild.speciesId);
      entries.push({ id: wild.id, kind: 'wild', name: item.name, detail: item.type + ' type · wild sighting', point: wild, mark: item.mark });
    });
    return entries.map(function (entry) { entry.distance = distanceTo(entry.point); return entry; }).sort(function (a, b) { return a.distance - b.distance; });
  }
  function renderNearby() {
    var list = el('nearby-list');
    var entries = nearbyEntries().slice(0, 5);
    el('nearby-count').textContent = entries.filter(function (entry) { return entry.distance <= INTERACTION_RANGE; }).length;
    if (!entries.length) { list.innerHTML = '<div class="empty-nearby">The trail is quiet. Try walking another block.</div>'; return; }
    list.innerHTML = entries.map(function (entry) {
      var label = entry.kind === 'wild' ? 'Catch' : entry.kind === 'stop' ? (state.spunStops.indexOf(entry.id) >= 0 ? 'Visited' : 'Spin') : entry.kind === 'gym' ? 'Practice' : 'Raid';
      var disabled = entry.distance > INTERACTION_RANGE || (entry.kind === 'stop' && state.spunStops.indexOf(entry.id) >= 0);
      return '<div class="nearby-row"><span class="nearby-icon">' + entry.mark + '</span><span class="nearby-copy"><b>' + (entry.kind === 'wild' ? 'Wild ' : '') + entry.name + '</b><small>' + (entry.kind === 'wild' ? entry.detail + ' · ' : '') + distanceLabel(entry.distance) + '</small></span><button class="nearby-action" type="button" data-action="visit" data-kind="' + entry.kind + '" data-id="' + entry.id + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button></div>';
    }).join('');
  }
  function researchCompleteCount() {
    var research = state.research;
    return [research.steps >= 4, research.catches >= 1, research.stops >= 1].filter(Boolean).length;
  }
  function renderResearch() {
    var count = researchCompleteCount();
    el('research-fill').style.width = (count / 3 * 100) + '%';
    var summary = state.research.claimed ? 'Field note complete. Take another stroll tomorrow.' : count === 3 ? 'All three field notes are ready to claim.' : 'Walk ' + Math.min(4, state.research.steps) + '/4 · Catch ' + Math.min(1, state.research.catches) + '/1 · Spin ' + Math.min(1, state.research.stops) + '/1';
    el('research-summary').textContent = summary;
    var button = el('research-button');
    button.disabled = state.research.claimed || count < 3;
    button.textContent = state.research.claimed ? 'Reward claimed' : count === 3 ? 'Claim 80 XP + 3 balls' : 'Reward: 80 XP + 3 balls';
  }
  function renderDex() {
    var grid = el('dex-grid');
    var visible = species.filter(function (item) { return dexFilter !== 'caught' || (state.caught[item.id] || 0) > 0; });
    var discovered = species.filter(function (item) { return state.seen.indexOf(item.id) >= 0 || (state.caught[item.id] || 0) > 0; }).length;
    el('dex-progress-count').textContent = discovered + ' / ' + species.length;
    el('dex-caption').textContent = dexFilter === 'caught' ? 'Your current collection has ' + totalCaught() + ' creatures.' : 'Eight trail species and one raid visitor are in this local field guide.';
    document.querySelectorAll('.filter-button').forEach(function (button) { button.classList.toggle('active', button.dataset.filter === dexFilter); });
    grid.innerHTML = visible.map(function (item) {
      var caught = state.caught[item.id] || 0;
      var seen = state.seen.indexOf(item.id) >= 0 || caught > 0;
      var unknown = !seen;
      var name = seen ? item.name : 'Undiscovered';
      var mark = seen ? item.mark : '✦';
      var countLabel = caught ? caught + (caught === 1 ? ' caught' : ' caught') : seen ? 'Seen' : 'Not seen';
      var action = caught ? (state.buddyId === item.id ? 'Current buddy' : 'Set as buddy') : 'Find on the map';
      var disabled = !caught || state.buddyId === item.id;
      return '<article class="dex-card ' + (unknown ? 'unknown' : '') + '"><div class="dex-art" style="--card-tint:' + item.tint + '"><span class="creature-mark">' + mark + '</span></div><h2>' + name + '</h2><span class="dex-type">' + (seen ? item.type : '???') + '</span><div class="dex-meta"><span>' + countLabel + '</span><span>' + (seen ? 'CP ' + (item.cp + Math.max(0, caught - 1) * 8) : '—') + '</span></div><button type="button" data-action="set-buddy" data-id="' + item.id + '" ' + (disabled ? 'disabled' : '') + '>' + action + '</button></article>';
    }).join('');
    if (!visible.length) grid.innerHTML = '<div class="empty-nearby">No caught friends yet. Explore the map to meet one.</div>';
  }
  function renderBuddy() {
    var hero = el('buddy-hero');
    var roster = getCaughtSpecies();
    if (!state.buddyId || !state.caught[state.buddyId]) {
      hero.innerHTML = '<div class="buddy-hero-copy"><p class="eyebrow">A FRIEND FOR THE ROAD</p><h2>Choose your first buddy</h2><p>Catch a wild friend on the Explore map, then choose it here. Each four local steps add a kilometer to your buddy route.</p><div class="buddy-art"><span class="creature-mark">♡</span></div><div class="buddy-distance"><div class="distance-label"><span>Buddy route</span><b>0.0 / 1.0 km</b></div><div class="distance-track"><i style="width:0"></i></div></div></div>';
      el('buddy-next-reward').textContent = 'Catch a friend to start walking.';
    } else {
      var buddy = getSpecies(state.buddyId);
      var distance = Number(state.buddyDistance[buddy.id]) || 0;
      var progress = distance % 1;
      var toGo = 1 - progress;
      var candy = state.buddyCandy[buddy.id] || 0;
      hero.innerHTML = '<div class="buddy-hero-copy"><p class="eyebrow">YOUR TRAIL COMPANION</p><h2>' + buddy.name + '</h2><p>' + buddy.name + ' is walking the Cedarvale Loop with you. Keep exploring to find a little species candy together.</p><div class="buddy-art" style="--card-tint:' + buddy.tint + '"><span class="creature-mark">' + buddy.mark + '</span></div><div class="buddy-distance"><div class="distance-label"><span>Route to next candy</span><b>' + progress.toFixed(1) + ' / 1.0 km</b></div><div class="distance-track"><i style="width:' + (progress * 100) + '%"></i></div></div><p class="buddy-candy-note">✦ ' + candy + ' buddy candy found · ' + distance.toFixed(1) + ' km walked together</p></div>';
      el('buddy-next-reward').textContent = toGo.toFixed(1) + ' km to go';
    }
    var rosterHost = el('buddy-roster');
    if (!roster.length) rosterHost.innerHTML = '<div class="empty-nearby">Catch a wild friend to add it to your walking roster.</div>';
    else rosterHost.innerHTML = roster.map(function (item) {
      var isBuddy = state.buddyId === item.id;
      return '<div class="buddy-row"><span class="mini-creature">' + item.mark + '</span><div><b>' + item.name + '</b><small>' + (state.caught[item.id] || 0) + ' collected · ' + item.type + '</small></div><button type="button" data-action="set-buddy" data-id="' + item.id + '" ' + (isBuddy ? 'disabled' : '') + '>' + (isBuddy ? 'Walking' : 'Choose') + '</button></div>';
    }).join('');
  }
  function renderTeamPreview() {
    var host = el('team-preview');
    var best = getCaughtSpecies()[0];
    if (!best) { host.innerHTML = '<div class="empty-nearby">Catch one local species to build a practice team.</div>'; return; }
    host.innerHTML = '<div class="team-preview"><span class="mini-creature">' + best.mark + '</span><span><b>' + best.name + '</b><small>CP ' + (best.cp + Math.max(0, (state.caught[best.id] || 1) - 1) * 8) + ' · ' + best.type + '</small></span></div>';
  }
  function battleChoice(kind, placeId, title, symbol, copy) {
    var place = byPointId(placeId); var close = place && inRange(place); var hasTeam = getCaughtSpecies().length > 0;
    var disabled = !close || !hasTeam;
    var status = !hasTeam ? 'Catch a friend first' : close ? (kind === 'gym' ? 'Start friendly practice' : 'Join local raid') : 'Walk closer to enter';
    return '<article class="battle-choice ' + (kind === 'raid' ? 'raid' : '') + '"><span>' + symbol + '</span><h3>' + title + '</h3><p>' + copy + '</p><button type="button" data-action="start-battle" data-kind="' + kind + '" ' + (disabled ? 'disabled' : '') + '>' + status + '</button></article>';
  }
  function renderBattle() {
    var host = el('battle-card');
    var team = getCaughtSpecies()[0];
    if (!state.battle) {
      host.innerHTML = '<p class="eyebrow">A LOCAL TEAM CHALLENGE</p><h2>Choose a practice ground</h2><p>Walk near a Gym or Raid marker on the map, then try a short turn-based battle with your strongest collected friend.</p><div class="battle-choices">' +
        battleChoice('gym', 'willow-gym', 'Willow Trail Gym', '⌂', 'A quick sparring match with a friendly neighborhood defender.') +
        battleChoice('raid', 'riverside-raid', 'Riverside Raid', '✦', 'Team up with three imaginary helpers to challenge Auralynx.') + '</div>';
      return;
    }
    var battle = state.battle;
    var enemy = getSpecies(battle.enemyId);
    if (battle.result) {
      var win = battle.result === 'win';
      var winCopy = battle.kind === 'raid' ? 'Your local raid party earned a bonus capture encounter.' : 'You earned 60 XP and 40 Stardust for the friendly match.';
      host.innerHTML = '<div class="battle-result"><p class="eyebrow">' + (battle.kind === 'raid' ? 'RAID REPORT' : 'GYM REPORT') + '</p><b>' + (win ? 'A good team effort!' : 'The trail can wait.') + '</b><p>' + (win ? winCopy : 'Your friend needs a rest. Try again or head back to the map.') + '</p><div class="battle-controls">' +
        (win && battle.kind === 'raid' ? '<button type="button" data-action="raid-reward">Bonus catch</button>' : '<button type="button" data-action="retry-battle">Try again</button>') +
        '<button type="button" class="secondary" data-action="end-battle">Back to practice</button></div></div>';
      return;
    }
    var playerCp = team ? team.cp + Math.max(0, (state.caught[team.id] || 1) - 1) * 8 : 0;
    var playerMax = battle.playerMaxHp;
    host.innerHTML = '<p class="eyebrow">' + (battle.kind === 'raid' ? 'LOCAL RAID · 3 HELPER TRAINERS' : 'GYM PRACTICE') + '</p><h2>' + (battle.kind === 'raid' ? 'Auralynx raid' : 'Friendly gym spar') + '</h2><p>Choose a move. Your partner and the local defender take turns until one side wins.</p><div class="battle-arena"><div class="arena-row"><div class="arena-side"><span class="creature-mark">' + (team ? team.mark : '♡') + '</span><b>' + (team ? team.name : 'Your friend') + '</b><small>CP ' + playerCp + '</small><div class="hp-track"><i style="width:' + clamp(battle.playerHp / playerMax * 100, 0, 100) + '%"></i></div></div><div class="arena-side"><span class="creature-mark">' + enemy.mark + '</span><b>' + enemy.name + '</b><small>CP ' + enemy.cp + '</small><div class="hp-track"><i style="width:' + clamp(battle.enemyHp / battle.enemyMaxHp * 100, 0, 100) + '%"></i></div></div></div></div><div class="battle-controls"><button type="button" data-action="attack" data-move="quick">Quick move</button><button type="button" data-action="attack" data-move="charged">Charged move</button><button type="button" class="secondary" data-action="heal" ' + (state.potions <= 0 ? 'disabled' : '') + '>Potion (' + state.potions + ')</button><button type="button" class="secondary" data-action="end-battle">Retreat</button></div>';
  }
  function render() {
    renderHeader();
    renderNavigation();
    renderMap();
    renderDex();
    renderBuddy();
    renderTeamPreview();
    renderBattle();
  }
  function setView(view) {
    if (['map', 'dex', 'buddy', 'battle'].indexOf(view) < 0) return;
    state.view = view; saveState(); render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function recenter() {
    state.position = { x: 0, y: 0 }; saveState(); renderMap();
    notify('Back at the Cedarvale Loop starting point.');
  }
  function walk(direction) {
    var offsets = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
    var offset = offsets[direction]; if (!offset) return;
    var nextX = clamp(state.position.x + offset[0], -STEP_LIMIT, STEP_LIMIT);
    var nextY = clamp(state.position.y + offset[1], -STEP_LIMIT, STEP_LIMIT);
    if (nextX === state.position.x && nextY === state.position.y) { notify('That is the edge of this little demo map.'); return; }
    state.position = { x: nextX, y: nextY };
    state.steps += 1; state.research.steps += 1;
    if (state.buddyId) {
      var id = state.buddyId;
      var before = Math.floor((state.buddyDistance[id] || 0) / 1);
      state.buddyDistance[id] = (state.buddyDistance[id] || 0) + .25;
      var after = Math.floor(state.buddyDistance[id] / 1);
      if (after > before) {
        state.buddyCandy[id] = (state.buddyCandy[id] || 0) + 1;
        notify(getSpecies(id).name + ' found a candy while you walked.');
      }
    }
    saveState(); render();
  }
  function visitPoint(kind, id) {
    if (kind === 'wild') {
      var wild = byWildId(id); if (!wild || state.caughtWilds.indexOf(id) >= 0) return;
      if (!inRange(wild)) { notify('Walk closer to meet that wild friend.'); return; }
      openEncounter(id, wild.speciesId, false); return;
    }
    var place = byPointId(id); if (!place) return;
    if (!inRange(place)) { notify('Walk closer to ' + place.name + ' to visit.'); return; }
    if (kind === 'stop') { spinStop(place); return; }
    setView('battle');
    if (kind === 'gym') startBattle('gym');
    else if (kind === 'raid') startBattle('raid');
  }
  function spinStop(place) {
    if (state.spunStops.indexOf(place.id) >= 0) { notify('You already visited this stop on this stroll.'); return; }
    state.spunStops.push(place.id); state.balls += 3; state.berries += 1; state.potions += 1; state.dust += 25;
    state.research.stops += 1; addXp(20); saveState(); render();
    notify('Stop spun: +3 balls, +1 berry, +1 potion, and 25 Stardust.');
  }
  function openEncounter(wildId, speciesId, isRaid) {
    var item = getSpecies(speciesId);
    if (state.seen.indexOf(item.id) < 0) state.seen.push(item.id);
    activeEncounter = { wildId: wildId, speciesId: speciesId, raid: !!isRaid, berryUsed: false, attempts: 0 };
    el('encounter-kicker').textContent = isRaid ? 'RAID BONUS ENCOUNTER' : 'WILD DISCOVERY';
    el('encounter-title').textContent = isRaid ? 'A rare friend appeared!' : 'A wild ' + item.name + ' appeared!';
    el('encounter-cp').textContent = item.cp + ((state.steps * 7 + item.cp) % 31);
    el('encounter-creature').textContent = item.mark;
    el('encounter-message').textContent = isRaid ? 'Your team helped clear the raid. Try a bonus capture.' : 'Take a breath, aim, and toss a ball.';
    el('encounter-modal').hidden = false;
    renderEncounterCounters();
    saveState(); renderHeader(); renderDex(); renderNearby();
  }
  function renderEncounterCounters() {
    el('encounter-balls').textContent = state.balls;
    el('encounter-berries').textContent = state.berries;
    el('berry-button').disabled = !activeEncounter || activeEncounter.berryUsed || state.berries <= 0;
    el('berry-button').innerHTML = activeEncounter && activeEncounter.berryUsed ? 'Berry used ✓' : 'Use berry <span id="encounter-berries">' + state.berries + '</span>';
    el('throw-button').disabled = state.balls <= 0;
  }
  function closeEncounter() {
    el('encounter-modal').hidden = true;
    activeEncounter = null;
    render();
  }
  function useBerry() {
    if (!activeEncounter || activeEncounter.berryUsed || state.berries <= 0) return;
    state.berries -= 1; activeEncounter.berryUsed = true; saveState();
    el('encounter-message').textContent = 'A berry may help your next throw stick.';
    renderHeader(); renderEncounterCounters();
  }
  function throwBall() {
    if (!activeEncounter) return;
    if (state.balls <= 0) { el('encounter-message').textContent = 'You are out of balls. Visit a nearby stop for more.'; return; }
    state.balls -= 1; activeEncounter.attempts += 1;
    var item = getSpecies(activeEncounter.speciesId);
    var chance = Math.min(.98, item.catchRate + (activeEncounter.berryUsed ? .2 : 0) + (activeEncounter.raid ? .18 : 0));
    if (Math.random() <= chance) {
      var wildId = activeEncounter.wildId;
      var speciesId = activeEncounter.speciesId;
      if (wildId && state.caughtWilds.indexOf(wildId) < 0) state.caughtWilds.push(wildId);
      state.caught[speciesId] = (state.caught[speciesId] || 0) + 1;
      if (state.seen.indexOf(speciesId) < 0) state.seen.push(speciesId);
      state.dust += 80; addXp(activeEncounter.raid ? 150 : 100);
      state.research.catches += 1;
      closeEncounter(); saveState(); render();
      notify('Caught ' + item.name + '! +80 Stardust and 3 candy.');
      return;
    }
    saveState(); renderHeader(); renderEncounterCounters();
    el('encounter-message').textContent = activeEncounter.attempts >= 3 ? 'It slipped away. Keep exploring and look for another friend.' : 'It wriggled free! A berry can help the next throw.';
    if (activeEncounter.attempts >= 3) {
      if (activeEncounter.wildId && state.caughtWilds.indexOf(activeEncounter.wildId) < 0) state.caughtWilds.push(activeEncounter.wildId);
      activeEncounter = null;
      window.setTimeout(function () { el('encounter-modal').hidden = true; render(); }, 700);
    }
  }
  function claimResearch() {
    if (state.research.claimed || researchCompleteCount() < 3) return;
    state.research.claimed = true; state.balls += 3; addXp(80); saveState(); render();
    notify('Field research complete: +80 XP and 3 balls.');
  }
  function setBuddy(id) {
    if (!state.caught[id]) { notify('Meet this friend on the map before choosing it as your buddy.'); return; }
    state.buddyId = id; state.buddyDistance[id] = state.buddyDistance[id] || 0; saveState(); render();
    notify(getSpecies(id).name + ' is walking with you now.');
  }
  function startBattle(kind) {
    var place = byPointId(kind === 'raid' ? 'riverside-raid' : 'willow-gym');
    if (!place || !inRange(place)) { notify('Walk near the ' + (kind === 'raid' ? 'Raid' : 'Gym') + ' marker before starting.'); setView('map'); return; }
    if (!getCaughtSpecies().length) { notify('Catch a friend first to build your battle team.'); setView('map'); return; }
    var enemyId = kind === 'raid' ? 'auralynx' : 'voltik';
    state.battle = {
      kind: kind, enemyId: enemyId, enemyMaxHp: kind === 'raid' ? 124 : 72,
      enemyHp: kind === 'raid' ? 124 : 72, playerMaxHp: 100, playerHp: 100, result: null
    };
    state.view = 'battle'; saveState(); render();
  }
  function battleAttack(move) {
    var battle = state.battle; if (!battle || battle.result) return;
    var team = getCaughtSpecies()[0]; if (!team) return;
    var strength = team.cp;
    var damage = move === 'charged' ? 38 + Math.floor(strength / 45) : 22 + Math.floor(strength / 80);
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    if (battle.enemyHp <= 0) {
      battle.result = 'win';
      if (battle.kind === 'raid') {
        state.raidWins += 1; state.dust += 70; addXp(100);
      } else {
        state.gymWins += 1; state.coins += 25; state.dust += 40; addXp(60);
      }
      saveState(); render();
      return;
    }
    var retaliation = battle.kind === 'raid' ? 22 : 16;
    battle.playerHp = Math.max(0, battle.playerHp - retaliation);
    if (battle.playerHp <= 0) battle.result = 'loss';
    saveState(); renderBattle(); renderHeader();
  }
  function healBattle() {
    var battle = state.battle; if (!battle || battle.result || state.potions <= 0) return;
    state.potions -= 1; battle.playerHp = Math.min(battle.playerMaxHp, battle.playerHp + 36);
    battle.playerHp = Math.max(0, battle.playerHp - (battle.kind === 'raid' ? 22 : 16));
    if (battle.playerHp <= 0) battle.result = 'loss';
    saveState(); renderBattle();
  }
  function endBattle() { state.battle = null; state.view = 'battle'; saveState(); render(); }
  function retryBattle() {
    if (!state.battle) return;
    var kind = state.battle.kind; state.battle = null; startBattle(kind);
  }
  function claimRaidEncounter() {
    if (!state.battle || state.battle.kind !== 'raid' || state.battle.result !== 'win') return;
    state.battle = null; state.view = 'map'; saveState(); render();
    openEncounter(null, 'auralynx', true);
  }
  function resetProgress() {
    if (!window.confirm('Reset this local field journal and start a fresh walk?')) return;
    localStorage.removeItem(SAVE_KEY); state = defaultState(); activeEncounter = null;
    el('encounter-modal').hidden = true; render(); saveState(); notify('Fresh trail, fresh page.');
  }
  function handleClick(event) {
    var target = event.target;
    var viewButton = target.closest('[data-view]');
    if (viewButton) { event.preventDefault(); setView(viewButton.dataset.view); return; }
    var filterButton = target.closest('[data-filter]');
    if (filterButton) { dexFilter = filterButton.dataset.filter; renderDex(); return; }
    var actionButton = target.closest('[data-action]');
    if (!actionButton) return;
    var action = actionButton.dataset.action;
    if (action === 'step') walk(actionButton.dataset.dir);
    else if (action === 'visit') visitPoint(actionButton.dataset.kind, actionButton.dataset.id);
    else if (action === 'berry') useBerry();
    else if (action === 'throw') throwBall();
    else if (action === 'set-buddy') setBuddy(actionButton.dataset.id);
    else if (action === 'start-battle') startBattle(actionButton.dataset.kind);
    else if (action === 'attack') battleAttack(actionButton.dataset.move);
    else if (action === 'heal') healBattle();
    else if (action === 'end-battle') endBattle();
    else if (action === 'retry-battle') retryBattle();
    else if (action === 'raid-reward') claimRaidEncounter();
    else if (action === 'claim-research') claimResearch();
  }
  document.addEventListener('click', handleClick);
  el('locate-button').addEventListener('click', recenter);
  el('recenter-button').addEventListener('click', recenter);
  el('research-button').addEventListener('click', claimResearch);
  el('encounter-close').addEventListener('click', closeEncounter);
  el('encounter-modal').addEventListener('click', function (event) { if (event.target === el('encounter-modal')) closeEncounter(); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !el('encounter-modal').hidden) closeEncounter(); });

  render();
  saveState();
})();
