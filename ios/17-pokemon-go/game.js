(function () {
  'use strict';

  var SAVE_KEY = 'pokemon-go-ios-field-journal-v1';
  var MAP_LIMIT = 4;
  var INTERACTION_RANGE = 1.45;
  var STEPS_PER_KM = 4;
  var species = [
    { id: 'bulbasaur', name: 'Bulbasaur', type: 'Grass · Poison', mark: '🌱', tint: '#e2f1da', cp: 62, rate: .83 },
    { id: 'charmander', name: 'Charmander', type: 'Fire', mark: '🦎', tint: '#f9e4d2', cp: 71, rate: .8 },
    { id: 'squirtle', name: 'Squirtle', type: 'Water', mark: '🐢', tint: '#dfeef4', cp: 66, rate: .84 },
    { id: 'pikachu', name: 'Pikachu', type: 'Electric', mark: '⚡', tint: '#faf0ce', cp: 89, rate: .72 },
    { id: 'eevee', name: 'Eevee', type: 'Normal', mark: '🦊', tint: '#f4e8dc', cp: 78, rate: .79 },
    { id: 'snorlax', name: 'Snorlax', type: 'Normal', mark: '💤', tint: '#e3e8f0', cp: 118, rate: .56 },
    { id: 'dragonite', name: 'Dragonite', type: 'Dragon · Flying', mark: '🐉', tint: '#f8e5bf', cp: 212, rate: .46 }
  ];
  var wilds = [
    { id: 'wild-bulbasaur', speciesId: 'bulbasaur', x: 1, y: 0 },
    { id: 'wild-charmander', speciesId: 'charmander', x: -2, y: 1 },
    { id: 'wild-squirtle', speciesId: 'squirtle', x: 1, y: -2 },
    { id: 'wild-pikachu', speciesId: 'pikachu', x: 2, y: 2 },
    { id: 'wild-eevee', speciesId: 'eevee', x: -1, y: -2 },
    { id: 'wild-snorlax', speciesId: 'snorlax', x: 3, y: -1 }
  ];
  var places = [
    { id: 'cedar-stop', kind: 'stop', name: 'Cedar Park Fountain', mark: '✿', x: 0, y: 1, detail: 'A quiet place to restock your bag.' },
    { id: 'library-stop', kind: 'stop', name: 'Willow Street Library', mark: '▤', x: -2, y: 0, detail: 'A neighborhood PokéStop.' },
    { id: 'garden-stop', kind: 'stop', name: 'Garden Gate', mark: '♧', x: 2, y: -2, detail: 'A leafy corner along the trail.' },
    { id: 'willow-gym', kind: 'gym', name: 'Willow Trail Gym', mark: '⌂', x: 0, y: -2, detail: 'A local gym practice match.' },
    { id: 'riverside-raid', kind: 'raid', name: 'Riverside Raid', mark: '✦', x: 2, y: 1, detail: 'A solo demo of a group challenge.' }
  ];
  var state;
  var activeEncounter = null;
  var returnFocus = null;
  var toastTimer = 0;
  var dexFilter = 'all';
  var el = function (id) { return document.getElementById(id); };
  var clamp = function (value, low, high) { return Math.max(low, Math.min(high, value)); };
  var getSpecies = function (id) { return species.find(function (item) { return item.id === id; }) || species[0]; };
  var cleanCount = function (value, max) {
    var n = Math.floor(Number(value));
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, max === undefined ? n : Math.min(max, n));
  };
  state = loadState();

  function defaultState() {
    return {
      view: 'explore', xp: 0, balls: 12, berries: 3, dust: 220, potions: 2,
      position: { x: 0, y: 0 }, steps: 0, seen: [], caught: {}, caughtWilds: [], spunAt: {},
      buddyId: null, buddyDistance: {}, buddyCandy: {}, buddyHearts: 0, buddyTreatUsed: false, buddyPlayUsed: false,
      gymWins: 0, raidWins: 0,
      research: { steps: 0, catches: 0, stops: 0, claimed: false }
    };
  }
  function loadState() {
    var base = defaultState();
    try {
      var saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      base.view = ['explore', 'dex', 'buddy', 'battle'].indexOf(saved.view) >= 0 ? saved.view : 'explore';
      base.xp = cleanCount(saved.xp);
      base.balls = cleanCount(saved.balls, 999);
      base.berries = cleanCount(saved.berries, 999);
      base.dust = cleanCount(saved.dust, 999999);
      base.potions = cleanCount(saved.potions, 99);
      base.position = saved.position && typeof saved.position === 'object' ? {
        x: clamp(Math.floor(Number(saved.position.x) || 0), -MAP_LIMIT, MAP_LIMIT),
        y: clamp(Math.floor(Number(saved.position.y) || 0), -MAP_LIMIT, MAP_LIMIT)
      } : base.position;
      base.steps = cleanCount(saved.steps);
      base.seen = Array.isArray(saved.seen) ? saved.seen.filter(function (id) { return species.some(function (p) { return p.id === id; }); }) : [];
      base.caughtWilds = Array.isArray(saved.caughtWilds) ? saved.caughtWilds.filter(function (id) { return wilds.some(function (p) { return p.id === id; }); }) : [];
      base.caught = {};
      species.forEach(function (p) { base.caught[p.id] = cleanCount(saved.caught && saved.caught[p.id], 999); });
      base.spunAt = {};
      places.filter(function (p) { return p.kind === 'stop'; }).forEach(function (p) {
        var stamp = Number(saved.spunAt && saved.spunAt[p.id]);
        if (Number.isFinite(stamp) && stamp >= 0) base.spunAt[p.id] = Math.floor(stamp);
      });
      base.buddyDistance = {};
      base.buddyCandy = {};
      species.forEach(function (p) {
        base.buddyDistance[p.id] = Math.max(0, Math.min(9999, Number(saved.buddyDistance && saved.buddyDistance[p.id]) || 0));
        base.buddyCandy[p.id] = cleanCount(saved.buddyCandy && saved.buddyCandy[p.id], 999);
      });
      base.buddyId = saved.buddyId && species.some(function (p) { return p.id === saved.buddyId; }) && base.caught[saved.buddyId] > 0 ? saved.buddyId : null;
      base.buddyHearts = cleanCount(saved.buddyHearts, 99);
      base.buddyTreatUsed = !!saved.buddyTreatUsed;
      base.buddyPlayUsed = !!saved.buddyPlayUsed;
      base.gymWins = cleanCount(saved.gymWins);
      base.raidWins = cleanCount(saved.raidWins);
      var r = saved.research && typeof saved.research === 'object' ? saved.research : {};
      base.research = { steps: cleanCount(r.steps), catches: cleanCount(r.catches), stops: cleanCount(r.stops), claimed: !!r.claimed };
    } catch (error) { return defaultState(); }
    return base;
  }
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (error) { /* Storage is optional. */ }
  }
  function notify(message) {
    var toast = el('toast');
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('show'); }, 2300);
  }
  function level() { return 1 + Math.floor(state.xp / 500); }
  function levelProgress() { return (state.xp % 500) / 5; }
  function addXP(amount) {
    var before = level();
    state.xp += amount;
    if (level() > before) notify('Level up! You reached Trainer level ' + level() + '.');
  }
  function caughtSpecies() {
    return species.filter(function (p) { return (state.caught[p.id] || 0) > 0; }).sort(function (a, b) { return b.cp - a.cp; });
  }
  function totalCaught() { return species.reduce(function (total, p) { return total + (state.caught[p.id] || 0); }, 0); }
  function distanceTo(point) { return Math.hypot(point.x - state.position.x, point.y - state.position.y); }
  function distanceLabel(distance) { return distance < .01 ? 'Here' : distance.toFixed(1) + ' blocks'; }
  function inRange(point) { return distanceTo(point) <= INTERACTION_RANGE; }
  function mapPosition(point) {
    return { left: clamp(50 + (point.x - state.position.x) * 16, 7, 93), top: clamp(50 + (point.y - state.position.y) * 15, 8, 90) };
  }
  function byId(list, id) { return list.find(function (item) { return item.id === id; }); }
  function canSpin(stop) {
    return state.spunAt[stop.id] === undefined || state.steps - state.spunAt[stop.id] >= 4;
  }
  function setView(view) {
    if (['explore', 'dex', 'buddy', 'battle'].indexOf(view) < 0) return;
    state.view = view; saveState(); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function recenter() {
    state.position = { x: 0, y: 0 }; saveState(); renderExplore();
    notify('Back at the Cedarvale starting point.');
  }
  function walk(direction) {
    var offsets = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
    var offset = offsets[direction];
    if (!offset) return;
    var x = clamp(state.position.x + offset[0], -MAP_LIMIT, MAP_LIMIT);
    var y = clamp(state.position.y + offset[1], -MAP_LIMIT, MAP_LIMIT);
    if (x === state.position.x && y === state.position.y) { notify('That is the edge of this small demo map.'); return; }
    state.position = { x: x, y: y };
    state.steps += 1;
    state.research.steps += 1;
    if (state.buddyId) {
      var before = Math.floor((state.buddyDistance[state.buddyId] || 0) / 1);
      state.buddyDistance[state.buddyId] = (state.buddyDistance[state.buddyId] || 0) + 1 / STEPS_PER_KM;
      var after = Math.floor(state.buddyDistance[state.buddyId]);
      if (after > before) {
        state.buddyCandy[state.buddyId] = (state.buddyCandy[state.buddyId] || 0) + 1;
        notify(getSpecies(state.buddyId).name + ' found a Buddy candy.');
      }
    }
    saveState(); render();
    el('walk-note').textContent = 'You walked to block ' + (x >= 0 ? '+' : '') + x + ', ' + (y >= 0 ? '+' : '') + y + '.';
  }
  function startEncounter(speciesId, wildId, source) {
    var item = getSpecies(speciesId);
    if (wildId && state.caughtWilds.indexOf(wildId) >= 0) return;
    state.seen.push(speciesId);
    state.seen = Array.from(new Set(state.seen));
    activeEncounter = { speciesId: speciesId, wildId: wildId || null, source: source || 'wild', berry: false, throws: 0 };
    returnFocus = document.activeElement;
    el('encounter-kicker').textContent = source === 'raid' ? 'RAID BONUS ENCOUNTER' : 'WILD ENCOUNTER';
    el('encounter-title').textContent = 'A wild ' + item.name + ' appeared!';
    el('encounter-cp').textContent = item.cp;
    el('encounter-creature').textContent = item.mark;
    el('encounter-message').textContent = 'Tap Throw when the ring is small for a better chance.';
    el('catch-scene').classList.remove('is-great', 'is-nice');
    el('encounter-modal').hidden = false;
    renderEncounterInventory();
    saveState();
    renderHeader(); renderDex();
    el('encounter-close').focus();
  }
  function closeEncounter() {
    if (el('encounter-modal').hidden) return;
    el('encounter-modal').hidden = true;
    activeEncounter = null;
    if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
  }
  function renderEncounterInventory() {
    el('encounter-balls').textContent = state.balls;
    el('encounter-berries').textContent = state.berries;
    el('throw-button').disabled = state.balls <= 0;
    el('berry-button').disabled = state.berries <= 0 || !activeEncounter || activeEncounter.berry;
  }
  function ringScale() {
    var transform = window.getComputedStyle(el('catch-ring')).transform;
    if (!transform || transform === 'none') return .75;
    var match = transform.match(/^matrix\(([^,]+),\s*([^,]+)/);
    return match ? Math.hypot(Number(match[1]), Number(match[2])) : .75;
  }
  function useBerry() {
    if (!activeEncounter || state.berries <= 0 || activeEncounter.berry) return;
    state.berries -= 1;
    activeEncounter.berry = true;
    saveState(); renderHeader(); renderEncounterInventory();
    el('encounter-message').textContent = 'Razz Berry used. The next throw has a better chance.';
  }
  function throwBall() {
    if (!activeEncounter || state.balls <= 0) { notify('You are out of Poké Balls. Visit a nearby stop.'); return; }
    var item = getSpecies(activeEncounter.speciesId);
    var scale = ringScale();
    var great = scale <= .53;
    var nice = !great && scale <= .77;
    var chance = item.rate + (great ? .15 : nice ? .08 : 0) + (activeEncounter.berry ? .12 : 0);
    activeEncounter.berry = false;
    state.balls -= 1;
    activeEncounter.throws += 1;
    renderEncounterInventory(); renderHeader(); saveState();
    el('catch-scene').classList.toggle('is-great', great);
    el('catch-scene').classList.toggle('is-nice', nice);
    if (Math.random() <= Math.min(.97, chance)) {
      state.caught[item.id] = (state.caught[item.id] || 0) + 1;
      state.research.catches += 1;
      state.seen = Array.from(new Set(state.seen.concat(item.id)));
      if (activeEncounter.wildId && state.caughtWilds.indexOf(activeEncounter.wildId) < 0) state.caughtWilds.push(activeEncounter.wildId);
      addXP(activeEncounter.source === 'raid' ? 180 : 100);
      state.dust += activeEncounter.source === 'raid' ? 160 : 80;
      var grade = great ? 'Excellent throw!' : nice ? 'Nice throw!' : 'Gotcha!';
      var itemName = item.name;
      var source = activeEncounter.source;
      saveState(); closeEncounter(); render();
      notify(grade + ' ' + itemName + ' joined your Pokédex.');
      if (source === 'raid') {
        var resultButton = el('battle-card').querySelector('button');
        if (resultButton) resultButton.focus();
      } else el('recenter-button').focus();
    } else {
      el('encounter-message').textContent = (great ? 'Excellent throw, but it broke free. ' : nice ? 'Nice throw, but it broke free. ' : 'It broke free. ') + 'Try another ball.';
      renderEncounterInventory();
    }
  }
  function spinStop(id) {
    var stop = byId(places, id);
    if (!stop || stop.kind !== 'stop' || !inRange(stop)) return;
    if (!canSpin(stop)) { notify('This stop needs a few more local steps to refresh.'); return; }
    state.spunAt[stop.id] = state.steps;
    state.balls += 3; state.berries += 1; state.dust += 35; state.research.stops += 1; addXP(25);
    saveState(); render(); notify('You spun ' + stop.name + ': 3 balls, 1 berry, and 35 Stardust.');
  }
  function setBuddy(id) {
    if (!id || !state.caught[id]) return;
    state.buddyId = id;
    saveState(); render(); notify(getSpecies(id).name + ' is your Buddy now.');
  }
  function buddyFeed() {
    if (!state.buddyId || state.buddyTreatUsed) { notify('You have already shared this journal’s demo treat.'); return; }
    if (state.berries < 1) { notify('Visit a PokéStop to find a berry.'); return; }
    state.berries -= 1; state.buddyTreatUsed = true; state.buddyHearts += 1;
    saveState(); render(); notify(getSpecies(state.buddyId).name + ' enjoyed a berry.');
  }
  function buddyPlay() {
    if (!state.buddyId || state.buddyPlayUsed) { notify('You have already played with your Buddy in this demo.'); return; }
    state.buddyPlayUsed = true; state.buddyHearts += 1;
    saveState(); render(); notify('A happy moment with ' + getSpecies(state.buddyId).name + '.');
  }
  function researchCount() {
    return [state.research.steps >= 4, state.research.catches >= 1, state.research.stops >= 1].filter(Boolean).length;
  }
  function claimResearch() {
    if (state.research.claimed || researchCount() < 3) return;
    state.research.claimed = true; state.balls += 3; state.dust += 40; addXP(80);
    saveState(); render(); notify('Field research complete: 80 XP, 3 balls, and 40 Stardust.');
  }
  function beginBattle(kind) {
    var place = places.find(function (p) { return p.kind === kind; });
    if (!place || !inRange(place)) { notify('Walk closer to the ' + (kind === 'gym' ? 'Gym' : 'Raid') + ' marker first.'); return; }
    if (!caughtSpecies().length) { notify('Catch a Pokémon to join a practice battle.'); return; }
    var player = caughtSpecies()[0];
    var enemyId = kind === 'raid' ? 'dragonite' : 'snorlax';
    state.battle = {
      kind: kind, playerId: player.id, enemyId: enemyId, playerHp: 100, playerMaxHp: 100,
      enemyHp: kind === 'raid' ? 160 : 112, enemyMaxHp: kind === 'raid' ? 160 : 112,
      energy: 0, result: null, rewardReady: false
    };
    saveState(); setView('battle'); render();
  }
  function resolveBattleWin() {
    var battle = state.battle;
    if (!battle || battle.result) return;
    battle.result = 'win';
    addXP(battle.kind === 'raid' ? 180 : 100);
    state.dust += battle.kind === 'raid' ? 120 : 55;
    state.potions += 1;
    if (battle.kind === 'raid') { state.raidWins += 1; battle.rewardReady = true; }
    else state.gymWins += 1;
    saveState(); render();
  }
  function attack(move) {
    var battle = state.battle;
    if (!battle || battle.result) return;
    var damage;
    if (move === 'charged') {
      if (battle.energy < 3) return;
      damage = 36 + Math.floor(Math.random() * 17);
      battle.energy -= 3;
    } else {
      damage = 14 + Math.floor(Math.random() * 11);
      battle.energy = Math.min(3, battle.energy + 1);
    }
    battle.enemyHp = Math.max(0, battle.enemyHp - damage);
    if (battle.enemyHp <= 0) { resolveBattleWin(); return; }
    battle.playerHp = Math.max(0, battle.playerHp - (10 + Math.floor(Math.random() * 9)));
    if (battle.playerHp <= 0) {
      battle.result = 'loss'; saveState(); render();
    } else { saveState(); renderBattle(); }
  }
  function usePotion() {
    var battle = state.battle;
    if (!battle || battle.result || state.potions < 1 || battle.playerHp >= battle.playerMaxHp) return;
    state.potions -= 1; battle.playerHp = Math.min(battle.playerMaxHp, battle.playerHp + 38);
    saveState(); renderBattle(); notify('Your partner recovered 38 HP.');
  }
  function endBattle() {
    state.battle = null; saveState(); renderBattle();
  }
  function retryBattle() {
    var old = state.battle;
    if (!old) return;
    state.battle = null; beginBattle(old.kind);
  }
  function raidReward() {
    if (!state.battle || !state.battle.rewardReady) return;
    var speciesId = state.battle.enemyId;
    state.battle.rewardReady = false;
    saveState(); startEncounter(speciesId, null, 'raid');
  }

  function renderHeader() {
    el('trainer-level').textContent = level();
    el('xp-fill').style.width = levelProgress() + '%';
    el('ball-count').textContent = state.balls;
    el('berry-count').textContent = state.berries;
    el('dust-count').textContent = state.dust;
    el('nav-dex-count').textContent = state.seen.length;
  }
  function renderNav() {
    document.querySelectorAll('[data-view]').forEach(function (button) { button.classList.toggle('active', button.dataset.view === state.view); });
    document.querySelectorAll('.screen').forEach(function (screen) { screen.classList.toggle('active', screen.id === state.view + '-screen'); });
  }
  function renderMap() {
    var host = el('map-markers');
    var markers = [];
    places.forEach(function (place) {
      var pos = mapPosition(place);
      var dist = distanceTo(place);
      var action = place.kind === 'stop' ? 'spin' : place.kind === 'gym' ? 'gym' : 'raid';
      var ready = place.kind === 'stop' ? canSpin(place) : dist <= INTERACTION_RANGE;
      var label = place.kind === 'stop' && !ready ? 'Refreshing' : place.kind === 'gym' ? 'Gym' : place.kind === 'raid' ? 'Raid' : 'PokéStop';
      markers.push('<button class="map-marker marker-' + place.kind + '" type="button" data-action="' + action + '" data-id="' + place.id + '" style="left:' + pos.left + '%;top:' + pos.top + '%" aria-label="' + place.name + ', ' + distanceLabel(dist) + (ready ? '' : ', out of reach') + '" ' + (place.kind === 'stop' && dist <= INTERACTION_RANGE && ready ? '' : place.kind === 'stop' ? 'disabled' : dist <= INTERACTION_RANGE ? '' : 'disabled') + '><span class="marker-icon"><span>' + place.mark + '</span></span><span class="marker-label">' + label + '</span></button>');
    });
    wilds.forEach(function (wild) {
      if (state.caughtWilds.indexOf(wild.id) >= 0) return;
      var item = getSpecies(wild.speciesId); var pos = mapPosition(wild); var dist = distanceTo(wild);
      markers.push('<button class="map-marker marker-wild" type="button" data-action="encounter" data-id="' + wild.id + '" style="left:' + pos.left + '%;top:' + pos.top + '%" aria-label="Wild ' + item.name + ', ' + distanceLabel(dist) + '" ' + (dist <= INTERACTION_RANGE ? '' : 'disabled') + '><span class="marker-icon"><span>' + item.mark + '</span></span><span class="marker-label">Wild ' + item.name + '</span></button>');
    });
    host.innerHTML = markers.join('');
    var player = mapPosition({ x: state.position.x, y: state.position.y });
    el('player-pin').style.left = player.left + '%'; el('player-pin').style.top = player.top + '%';
    el('map-step-label').textContent = state.steps + ' local steps';
    el('step-count').textContent = state.steps;
    renderNearby(); renderResearch();
  }
  function nearbyEntries() {
    var entries = places.map(function (place) { return { id: place.id, kind: place.kind, name: place.name, detail: place.detail, point: place, mark: place.mark }; });
    wilds.forEach(function (wild) {
      if (state.caughtWilds.indexOf(wild.id) >= 0) return;
      var item = getSpecies(wild.speciesId);
      entries.push({ id: wild.id, kind: 'wild', name: item.name, detail: item.type + ' · wild', point: wild, mark: item.mark });
    });
    return entries.map(function (entry) { entry.distance = distanceTo(entry.point); return entry; }).sort(function (a,b) { return a.distance-b.distance; });
  }
  function renderNearby() {
    var entries = nearbyEntries().slice(0, 5); var count = entries.filter(function (entry) { return entry.distance <= INTERACTION_RANGE; }).length;
    el('nearby-count').textContent = count;
    if (!entries.length) { el('nearby-list').innerHTML = '<div class="empty-nearby">The trail is quiet. Walk a few more blocks to find another discovery.</div>'; return; }
    el('nearby-list').innerHTML = entries.map(function (entry) {
      var action = entry.kind === 'wild' ? 'encounter' : entry.kind === 'stop' ? 'spin' : entry.kind;
      var label = entry.kind === 'wild' ? 'Catch' : entry.kind === 'stop' ? (canSpin(entry.point) ? 'Spin' : 'Wait') : entry.kind === 'gym' ? 'Practice' : 'Join';
      var disabled = entry.distance > INTERACTION_RANGE || (entry.kind === 'stop' && !canSpin(entry.point));
      return '<div class="nearby-row kind-' + entry.kind + '"><span class="nearby-icon">' + entry.mark + '</span><span class="nearby-copy"><b>' + (entry.kind === 'wild' ? 'Wild ' : '') + entry.name + '</b><small>' + (entry.kind === 'wild' ? entry.detail + ' · ' : '') + distanceLabel(entry.distance) + '</small></span><button class="nearby-action" type="button" data-action="' + action + '" data-id="' + entry.id + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button></div>';
    }).join('');
  }
  function renderResearch() {
    var count = researchCount(); var r = state.research;
    el('research-fill').style.width = (count / 3 * 100) + '%';
    el('research-summary').textContent = r.claimed ? 'Field note complete · take another local walk' : count === 3 ? 'Your field notes are ready to claim.' : 'Walk ' + Math.min(4,r.steps) + '/4 · catch ' + Math.min(1,r.catches) + '/1 · spin ' + Math.min(1,r.stops) + '/1';
    var button = el('research-button'); button.disabled = r.claimed || count < 3;
    button.textContent = r.claimed ? 'Reward claimed' : count === 3 ? 'Claim 80 XP + 3 balls' : 'Reward · 80 XP + 3 balls';
  }
  function renderDex() {
    var seenCount = species.filter(function (p) { return state.seen.indexOf(p.id) >= 0 || state.caught[p.id] > 0; }).length;
    el('dex-progress-count').textContent = seenCount + ' / ' + species.length;
    el('dex-caption').textContent = dexFilter === 'caught' ? 'You have caught ' + totalCaught() + ' Pokémon in this local walk.' : 'Six trail encounters and one Raid visitor appear in this field journal.';
    document.querySelectorAll('.filter-button').forEach(function (button) { button.classList.toggle('active', button.dataset.filter === dexFilter); });
    var visible = species.filter(function (p) { return dexFilter !== 'caught' || state.caught[p.id] > 0; });
    el('dex-grid').innerHTML = visible.map(function (p) {
      var caught = state.caught[p.id] || 0; var seen = state.seen.indexOf(p.id) >= 0 || caught > 0;
      var mark = seen ? p.mark : '✦'; var name = seen ? p.name : 'Undiscovered';
      var button = caught ? state.buddyId === p.id ? 'Current Buddy' : 'Set as Buddy' : 'Find on the map';
      var disabled = !caught || state.buddyId === p.id;
      return '<article class="dex-card ' + (seen ? '' : 'unknown') + '"><div class="dex-art" style="--card-tint:' + p.tint + '"><span class="creature-mark">' + mark + '</span></div><h2>' + name + '</h2><span class="dex-type">' + (seen ? p.type : '???') + '</span><div class="dex-meta"><span>' + (caught ? caught + ' caught' : seen ? 'Seen' : 'Not seen') + '</span><span>' + (seen ? 'CP ' + p.cp : '—') + '</span></div><button type="button" data-action="set-buddy" data-id="' + p.id + '" ' + (disabled ? 'disabled' : '') + '>' + button + '</button></article>';
    }).join('') || '<div class="empty-nearby">No caught Pokémon yet. Find a wild marker on Explore.</div>';
  }
  function renderBuddy() {
    var hero = el('buddy-hero'); var roster = caughtSpecies();
    if (!state.buddyId || !state.caught[state.buddyId]) {
      hero.innerHTML = '<div class="buddy-hero-copy"><p class="eyebrow">A FRIEND FOR THE ROUTE</p><h2>Choose your first Buddy</h2><p>Catch a Pokémon on the Explore map, then select it here. Four local walk blocks count as a kilometer in this demo.</p><div class="buddy-art"><span class="creature-mark">♡</span></div><div class="buddy-distance"><div class="distance-label"><span>Buddy route</span><b>0.0 / 1.0 km</b></div><div class="distance-track"><i style="width:0"></i></div></div></div>';
      el('buddy-next-reward').textContent = 'Catch a friend to begin walking.';
    } else {
      var buddy = getSpecies(state.buddyId); var distance = Number(state.buddyDistance[buddy.id]) || 0; var progress = distance % 1;
      hero.innerHTML = '<div class="buddy-hero-copy"><p class="eyebrow">YOUR TRAIL COMPANION</p><h2>' + buddy.name + '</h2><p>' + buddy.name + ' is walking the Cedarvale Loop with you. Keep exploring to collect a little species candy together.</p><div class="buddy-art" style="--card-tint:' + buddy.tint + '"><span class="creature-mark">' + buddy.mark + '</span></div><div class="buddy-distance"><div class="distance-label"><span>Route to next candy</span><b>' + progress.toFixed(1) + ' / 1.0 km</b></div><div class="distance-track"><i style="width:' + (progress * 100) + '%"></i></div></div><p class="buddy-candy-note">✦ ' + (state.buddyCandy[buddy.id] || 0) + ' Buddy candy · ' + distance.toFixed(1) + ' km together · ' + state.buddyHearts + ' demo hearts</p><div class="buddy-actions"><button type="button" data-action="buddy-feed" ' + (state.buddyTreatUsed || state.berries < 1 ? 'disabled' : '') + '>Feed a berry' + (state.buddyTreatUsed ? ' · shared' : '') + '</button><button class="secondary" type="button" data-action="buddy-play" ' + (state.buddyPlayUsed ? 'disabled' : '') + '>Play together' + (state.buddyPlayUsed ? ' · played' : '') + '</button></div></div>';
      el('buddy-next-reward').textContent = (1 - progress).toFixed(1) + ' km to go';
    }
    var host = el('buddy-roster');
    if (!roster.length) host.innerHTML = '<div class="empty-nearby">Catch a wild Pokémon to add it to your Buddy list.</div>';
    else host.innerHTML = roster.map(function (p) {
      var isBuddy = state.buddyId === p.id;
      return '<div class="buddy-row"><span class="mini-creature">' + p.mark + '</span><div><b>' + p.name + '</b><small>' + state.caught[p.id] + ' caught · ' + p.type + '</small></div><button type="button" data-action="set-buddy" data-id="' + p.id + '" ' + (isBuddy ? 'disabled' : '') + '>' + (isBuddy ? 'Walking' : 'Choose') + '</button></div>';
    }).join('');
  }
  function renderTeamPreview() {
    var best = caughtSpecies()[0];
    if (!best) { el('team-preview').innerHTML = '<div class="empty-nearby">Catch a Pokémon first to join a practice battle.</div>'; return; }
    el('team-preview').innerHTML = '<div class="team-preview"><span class="mini-creature">' + best.mark + '</span><span><b>' + best.name + '</b><small>CP ' + best.cp + ' · ' + best.type + '</small></span></div>';
  }
  function battleChoice(kind, title, symbol, copy) {
    var place = places.find(function (p) { return p.kind === kind; }); var close = inRange(place); var hasTeam = caughtSpecies().length > 0;
    var disabled = !close || !hasTeam;
    var status = !hasTeam ? 'Catch a Pokémon first' : close ? (kind === 'gym' ? 'Start local practice' : 'Join local Raid') : 'Walk closer to enter';
    return '<article class="battle-choice ' + (kind === 'raid' ? 'raid' : '') + '"><span>' + symbol + '</span><h3>' + title + '</h3><p>' + copy + '</p><button type="button" data-action="begin-battle" data-kind="' + kind + '" ' + (disabled ? 'disabled' : '') + '>' + status + '</button><small class="battle-distance">' + distanceLabel(distanceTo(place)) + '</small></article>';
  }
  function renderBattle() {
    renderTeamPreview();
    el('raid-pass-count').textContent = 'Local practice · free to retry';
    var host = el('battle-card'); var battle = state.battle;
    if (!battle) {
      host.innerHTML = '<p class="eyebrow">A LOCAL TEAM CHALLENGE</p><h2>Choose a practice ground</h2><p>Move close to a Gym or Raid marker from Explore, then join with one of your caught Pokémon.</p><div class="battle-choices">' + battleChoice('gym','Willow Trail Gym','⌂','A friendly local practice match against a defender.') + battleChoice('raid','Riverside Raid','✦','A solo demo against a Dragonite raid boss. A win unlocks a bonus encounter.') + '</div>';
      return;
    }
    var player = getSpecies(battle.playerId); var enemy = getSpecies(battle.enemyId);
    if (battle.result) {
      var win = battle.result === 'win';
      host.innerHTML = '<div class="battle-result"><span>' + (win ? '🏅' : '💫') + '</span><p class="eyebrow">' + (battle.kind === 'raid' ? 'RAID REPORT' : 'GYM REPORT') + '</p><h2>' + (win ? 'A good team effort!' : 'The trail can wait.') + '</h2><p>' + (win ? (battle.kind === 'raid' ? 'Your solo demo team earned a bonus Dragonite encounter.' : 'You earned local Gym practice rewards.') : 'Your partner needs a rest. Another local practice starts with full HP.') + '</p><div class="result-actions">' + (win && battle.rewardReady ? '<button type="button" data-action="raid-reward">Bonus encounter</button>' : '<button type="button" data-action="retry-battle">Try again</button>') + '<button class="secondary" type="button" data-action="end-battle">Back to practice</button></div></div>';
      return;
    }
    var maxEnergy = 3;
    host.innerHTML = '<p class="eyebrow">' + (battle.kind === 'raid' ? 'LOCAL RAID · SOLO DEMO' : 'GYM PRACTICE') + '</p><h2>' + (battle.kind === 'raid' ? 'Dragonite raid' : 'Friendly Gym spar') + '</h2><p>Choose a move. Build energy with quick attacks, then use a charged move.</p><div class="arena"><div class="arena-side"><span class="creature-mark">' + player.mark + '</span><b>' + player.name + '</b><small>CP ' + player.cp + '</small><div class="hp-track"><i style="width:' + (battle.playerHp / battle.playerMaxHp * 100) + '%"></i></div><small>' + battle.playerHp + ' / ' + battle.playerMaxHp + ' HP</small></div><span class="versus">VS</span><div class="arena-side"><span class="creature-mark">' + enemy.mark + '</span><b>' + enemy.name + '</b><small>' + (battle.kind === 'raid' ? 'Raid boss' : 'Gym defender') + '</small><div class="hp-track enemy"><i style="width:' + (battle.enemyHp / battle.enemyMaxHp * 100) + '%"></i></div><small>' + battle.enemyHp + ' / ' + battle.enemyMaxHp + ' HP</small></div></div><div class="charge-row"><span>Charged energy</span><div class="energy-track"><i style="width:' + (battle.energy / maxEnergy * 100) + '%"></i></div><b>' + battle.energy + ' / 3</b></div><div class="battle-controls"><button type="button" data-action="attack-quick">Quick attack</button><button type="button" data-action="attack-charged" ' + (battle.energy < 3 ? 'disabled' : '') + '>Charged move</button><button class="secondary" type="button" data-action="use-potion" ' + (state.potions < 1 || battle.playerHp >= battle.playerMaxHp ? 'disabled' : '') + '>Potion (' + state.potions + ')</button><button class="secondary" type="button" data-action="end-battle">Retreat</button></div>';
  }
  function renderExplore() { renderMap(); }
  function render() {
    renderHeader(); renderNav(); renderMap(); renderDex(); renderBuddy(); renderBattle();
  }
  document.addEventListener('click', function (event) {
    var viewButton = event.target.closest('[data-view]');
    if (viewButton) { event.preventDefault(); setView(viewButton.dataset.view); return; }
    var filterButton = event.target.closest('[data-filter]');
    if (filterButton) { dexFilter = filterButton.dataset.filter; renderDex(); return; }
    var action = event.target.closest('[data-action]');
    if (action && !action.disabled) {
      var name = action.dataset.action; var id = action.dataset.id;
      if (name === 'walk') walk(action.dataset.dir);
      else if (name === 'encounter') { var wild = byId(wilds,id); if (wild && inRange(wild)) startEncounter(wild.speciesId,wild.id,'wild'); }
      else if (name === 'spin') spinStop(id);
      else if (name === 'gym' || name === 'raid') { setView('battle'); }
      else if (name === 'set-buddy') setBuddy(id);
      else if (name === 'buddy-feed') buddyFeed();
      else if (name === 'buddy-play') buddyPlay();
      else if (name === 'begin-battle') beginBattle(action.dataset.kind);
      else if (name === 'attack-quick') attack('quick');
      else if (name === 'attack-charged') attack('charged');
      else if (name === 'use-potion') usePotion();
      else if (name === 'end-battle') endBattle();
      else if (name === 'retry-battle') retryBattle();
      else if (name === 'raid-reward') raidReward();
      if (document.activeElement === document.body) {
        var replacement = document.querySelector('#' + state.view + '-screen [data-action="' + name + '"]:not(:disabled)');
        var fallback = document.querySelector('#' + state.view + '-screen button:not(:disabled)');
        if (replacement) replacement.focus();
        else if (fallback) fallback.focus();
      }
    }
  });
  el('recenter-button').addEventListener('click', recenter);
  el('recenter-pad').addEventListener('click', recenter);
  el('research-button').addEventListener('click', claimResearch);
  el('berry-button').addEventListener('click', useBerry);
  el('throw-button').addEventListener('click', throwBall);
  el('encounter-close').addEventListener('click', closeEncounter);
  el('encounter-modal').addEventListener('click', function (event) { if (event.target === el('encounter-modal')) closeEncounter(); });
  document.addEventListener('keydown', function (event) {
    if (!el('encounter-modal').hidden) {
      if (event.key === 'Escape') { event.preventDefault(); closeEncounter(); }
      if (event.key === 'Tab') {
        var controls = Array.from(el('encounter-modal').querySelectorAll('button:not(:disabled)'));
        var first = controls[0]; var last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    var target = event.target;
    if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
    var keys = { ArrowUp: 'north', ArrowRight: 'east', ArrowDown: 'south', ArrowLeft: 'west' };
    if (keys[event.key]) { event.preventDefault(); walk(keys[event.key]); }
  });
  render();
})();

