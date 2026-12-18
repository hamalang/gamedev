(function () {
  'use strict';

  var STORAGE_KEY = 'coin-master-village-prototype-v1';
  var MAX_SHIELDS = 3;
  var BETS = [1, 2, 5];
  var SYMBOLS = [
    { id: 'coin', icon: '◆', name: 'Coin stack', weight: 33, color: '#c8891d' },
    { id: 'pig', icon: 'P', name: 'Lucky pig', weight: 9, color: '#d88092' },
    { id: 'shield', icon: '⬡', name: 'Shield', weight: 14, color: '#659cc1' },
    { id: 'attack', icon: '⚒', name: 'Attack', weight: 12, color: '#d36d52' },
    { id: 'raid', icon: '✧', name: 'Raid', weight: 10, color: '#aa7c39' },
    { id: 'card', icon: '▤', name: 'Card', weight: 11, color: '#8b7bbc' },
    { id: 'spin', icon: '↻', name: 'Extra spins', weight: 11, color: '#5c9b61' }
  ];
  var buildings = [
    { id: 'cottage', name: 'Seashell Cottage', symbol: '⌂', baseCost: 250, wall: '#ffe19a', roof: '#e68162', bg: '#e8f1d4' },
    { id: 'windmill', name: 'Sunny Windmill', symbol: '✣', baseCost: 380, wall: '#f4d796', roof: '#7eaf70', bg: '#d9ecda' },
    { id: 'fountain', name: 'Shell Fountain', symbol: '◉', baseCost: 540, wall: '#acd9d4', roof: '#7db4b2', bg: '#dceef0' }
  ];
  var villages = [
    { name: 'Sunny Shore', subtitle: 'A bright new start', next: 'Coconut Cove' },
    { name: 'Coconut Cove', subtitle: 'Palm trees and sea glass', next: 'Meadow Market' },
    { name: 'Meadow Market', subtitle: 'A little village in bloom', next: 'Cloudberry Hill' },
    { name: 'Cloudberry Hill', subtitle: 'The trail keeps winding on', next: 'New horizons' }
  ];
  var cards = [
    { id: 'acorn', name: 'Golden Acorn', symbol: '✦', set: 'Shore Set', color: '#ffe5a0', ink: '#997021' },
    { id: 'pilot', name: 'Piggy Pilot', symbol: 'P', set: 'Shore Set', color: '#f1c8c4', ink: '#9b5e69' },
    { id: 'shell', name: 'Shell Crown', symbol: '♛', set: 'Shore Set', color: '#cde5d1', ink: '#3e7952' },
    { id: 'wagon', name: 'Sunflower Wagon', symbol: '☼', set: 'Meadow Set', color: '#ffdf93', ink: '#9f7623' },
    { id: 'parrot', name: 'Parrot Post', symbol: '♧', set: 'Meadow Set', color: '#c7e0d2', ink: '#337b59' },
    { id: 'lantern', name: 'Lucky Lantern', symbol: '✧', set: 'Meadow Set', color: '#f0d0af', ink: '#956342' }
  ];
  var villageIndex = 0;
  var state = loadState();
  var busy = false;
  var toastTimer = 0;

  function freshState() {
    return {
      coins: 1450,
      spins: 12,
      shields: 1,
      bet: 1,
      levels: [0, 0, 0],
      village: 1,
      attackTokens: 0,
      raidTokens: 0,
      targetShield: 1,
      cards: [],
      completedSets: [],
      festivalProgress: 0,
      festivalClaims: 0,
      expeditionProgress: 0,
      expeditions: 0,
      bonusDay: '',
      spinsMade: 0,
      lastRaid: ''
    };
  }

  function loadState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !Array.isArray(saved.levels) || saved.levels.length !== 3) return freshState();
      var loaded = Object.assign(freshState(), saved);
      loaded.levels = loaded.levels.map(function (level) { return clampInt(level, 0, 5); });
      loaded.coins = clampInt(loaded.coins, 0, 999999999);
      loaded.spins = clampInt(loaded.spins, 0, 9999);
      loaded.shields = clampInt(loaded.shields, 0, MAX_SHIELDS);
      loaded.bet = BETS.indexOf(Number(loaded.bet)) >= 0 ? Number(loaded.bet) : 1;
      loaded.village = clampInt(loaded.village, 1, 9999);
      loaded.attackTokens = clampInt(loaded.attackTokens, 0, 9999);
      loaded.raidTokens = clampInt(loaded.raidTokens, 0, 9999);
      loaded.targetShield = clampInt(loaded.targetShield, 0, 1);
      loaded.cards = Array.isArray(loaded.cards) ? cards.filter(function (card) { return loaded.cards.indexOf(card.id) !== -1; }).map(function (card) { return card.id; }) : [];
      loaded.completedSets = Array.isArray(loaded.completedSets) ? loaded.completedSets.filter(function (set) { return set === 'Shore Set' || set === 'Meadow Set'; }) : [];
      loaded.festivalProgress = clampInt(loaded.festivalProgress, 0, 8);
      loaded.festivalClaims = clampInt(loaded.festivalClaims, 0, 9999);
      loaded.expeditionProgress = clampInt(loaded.expeditionProgress, 0, 4);
      loaded.expeditions = clampInt(loaded.expeditions, 0, 9999);
      loaded.spinsMade = clampInt(loaded.spinsMade, 0, 999999);
      loaded.bonusDay = typeof loaded.bonusDay === 'string' ? loaded.bonusDay : '';
      loaded.lastRaid = typeof loaded.lastRaid === 'string' ? loaded.lastRaid.slice(0, 180) : '';
      if (!loaded.raid || typeof loaded.raid !== 'object' || !Array.isArray(loaded.raid.values) || loaded.raid.values.length !== 6 || !Array.isArray(loaded.raid.picked)) {
        loaded.raid = null;
      } else {
        loaded.raid.values = loaded.raid.values.map(function (value) { return value === 0 ? 0 : clampInt(value, 0, 1000); });
        loaded.raid.picked = loaded.raid.picked.filter(function (index) { return Number.isInteger(index) && index >= 0 && index < 6; }).slice(0, 3);
        loaded.raid.total = clampInt(loaded.raid.total, 0, 9999);
        loaded.raid.active = Boolean(loaded.raid.active) && loaded.raid.picked.length < 3;
      }
      return loaded;
    } catch (error) {
      return freshState();
    }
  }

  function clampInt(value, min, max) {
    var number = Number(value);
    if (!Number.isFinite(number)) return min;
    return Math.max(min, Math.min(max, Math.floor(number)));
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { /* Progress remains playable if storage is unavailable. */ }
  }

  function coinText(value) {
    var amount = Math.floor(value);
    if (amount >= 1000000) return (amount / 1000000).toFixed(1).replace(/.0$/, '') + 'M';
    if (amount >= 10000) return (amount / 1000).toFixed(1).replace(/.0$/, '') + 'K';
    return amount.toLocaleString('en-US');
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function getVillage() {
    return villages[(state.village - 1) % villages.length];
  }

  function buildingCost(index) {
    return Math.round(buildings[index].baseCost * Math.pow(1.48, state.levels[index]));
  }

  function totalLevels() {
    return state.levels.reduce(function (sum, level) { return sum + level; }, 0);
  }

  function setMessage(message, tone) {
    var el = document.getElementById('result-message');
    el.textContent = message;
    el.className = 'result-message' + (tone ? ' ' + tone : '');
  }

  function showToast(message) {
    var el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('show'); }, 2300);
  }

  function renderBuildings() {
    var host = document.getElementById('building-list');
    host.replaceChildren();
    buildings.forEach(function (building, index) {
      var level = state.levels[index];
      var cost = buildingCost(index);
      var maxed = level >= 5;
      var article = document.createElement('article');
      article.className = 'building-card' + (!maxed && state.coins >= cost ? ' ready' : '');
      var dots = '';
      for (var i = 0; i < 5; i++) dots += '<i class="' + (i < level ? 'on' : '') + '"></i>';
      article.innerHTML = '<div class="building-illustration" style="--building-bg:' + building.bg + ';--building-wall:' + building.wall + ';--building-roof:' + building.roof + '"><span>' + building.symbol + '</span></div>' +
        '<div class="building-copy"><div class="building-title-row"><strong>' + escapeHtml(building.name) + '</strong><small>Lv. ' + level + ' / 5</small></div>' +
        '<div class="building-levels" aria-label="Level ' + level + ' of 5">' + dots + '</div>' +
        '<button class="upgrade-button" type="button" data-upgrade="' + index + '" ' + ((!maxed && state.coins >= cost) ? '' : 'disabled') + '><span>' + (maxed ? 'Complete' : 'Upgrade') + '</span><b>' + (maxed ? '★' : coinText(cost) + ' ◆') + '</b></button></div>';
      host.appendChild(article);
    });
    host.querySelectorAll('[data-upgrade]').forEach(function (button) {
      button.addEventListener('click', function () { upgradeBuilding(Number(button.dataset.upgrade)); });
    });
  }

  function renderScene() {
    var host = document.getElementById('scene-buildings');
    host.replaceChildren();
    buildings.forEach(function (building, index) {
      var house = document.createElement('div');
      house.className = 'scene-house level-' + state.levels[index] + (state.levels[index] === 0 ? ' unbuilt' : '');
      house.style.setProperty('--house-color', building.wall);
      house.style.setProperty('--roof-color', building.roof);
      house.innerHTML = '<i class="house-roof"></i><i class="house-body"></i><i class="house-window"></i><i class="house-door"></i><i class="house-flag"></i>';
      host.appendChild(house);
    });
  }

  function renderBetOptions() {
    var host = document.getElementById('bet-options');
    host.replaceChildren();
    BETS.forEach(function (bet) {
      var button = document.createElement('button');
      button.className = 'bet-option' + (state.bet === bet ? ' selected' : '');
      button.type = 'button';
      button.textContent = '×' + bet;
      button.setAttribute('aria-pressed', String(state.bet === bet));
      button.disabled = busy || state.spins < bet;
      button.addEventListener('click', function () {
        if (busy || state.spins < bet) return;
        state.bet = bet;
        save();
        render();
      });
      host.appendChild(button);
    });
  }

  function renderRaid() {
    var button = document.getElementById('raid-button');
    var description = document.getElementById('raid-description');
    var spots = document.getElementById('raid-spots');
    var activeRaid = state.raid && state.raid.active;
    if (activeRaid) {
      button.textContent = 'Digging…';
      button.disabled = true;
      description.textContent = 'Choose 3 of 6 spots. A few are hiding coin piles.';
      spots.classList.add('active');
      spots.replaceChildren();
      for (var index = 0; index < 6; index++) {
        var spot = document.createElement('button');
        spot.type = 'button';
        spot.className = 'raid-spot';
        spot.textContent = state.raid.picked.indexOf(index) === -1 ? '✦' : (state.raid.values[index] ? '◆' : '·');
        spot.disabled = state.raid.picked.indexOf(index) !== -1 || state.raid.picked.length >= 3;
        if (state.raid.picked.indexOf(index) !== -1) spot.classList.add(state.raid.values[index] ? 'found' : 'empty');
        spot.setAttribute('aria-label', 'Treasure spot ' + (index + 1) + (state.raid.picked.indexOf(index) !== -1 ? ', opened' : ', unopened'));
        spot.addEventListener('click', function (event) { pickRaidSpot(Number(event.currentTarget.dataset.spot)); });
        spot.dataset.spot = String(index);
        spots.appendChild(spot);
      }
      return;
    }
    spots.replaceChildren();
    spots.classList.remove('active');
    button.disabled = state.raidTokens < 1;
    button.textContent = state.raidTokens > 0 ? 'Start a raid · ' + state.raidTokens + ' ready' : 'Start a raid';
    description.textContent = state.lastRaid || (state.raidTokens > 0 ? 'A raid token is ready. Pick three spots to uncover hidden coins.' : 'Earn a raid result from the wheel to dig for treasure.');
  }

  function render() {
    var village = getVillage();
    document.getElementById('coin-count').textContent = coinText(state.coins);
    document.getElementById('spin-count').textContent = coinText(state.spins);
    document.getElementById('shield-count').textContent = state.shields + ' / ' + MAX_SHIELDS;
    document.getElementById('village-title').textContent = village.name;
    document.getElementById('village-subtitle').textContent = village.subtitle;
    document.getElementById('village-number').textContent = String(state.village).padStart(2, '0');
    document.getElementById('village-levels').textContent = totalLevels() + ' / 15';
    document.getElementById('village-progress-label').textContent = Math.round(totalLevels() / 15 * 100) + '%';
    document.getElementById('village-progress').style.width = totalLevels() / 15 * 100 + '%';
    document.getElementById('next-village-label').textContent = 'Next: ' + village.next;
    document.getElementById('built-count').textContent = state.levels.filter(function (level) { return level > 0; }).length;
    document.getElementById('card-count').textContent = state.cards.length + ' / ' + cards.length;
    document.getElementById('bet-label').textContent = '×' + state.bet;
    document.getElementById('spin-cost').textContent = state.bet + (state.bet === 1 ? ' spin' : ' spins');
    document.getElementById('spin-button').disabled = busy || state.spins < state.bet;
    document.getElementById('spin-plus').disabled = false;
    document.getElementById('festival-count').textContent = state.festivalProgress;
    document.getElementById('festival-progress').style.width = state.festivalProgress / 8 * 100 + '%';
    document.getElementById('festival-claim').disabled = state.festivalProgress < 8;
    document.getElementById('expedition-progress-label').textContent = state.expeditionProgress;
    document.getElementById('expedition-progress').style.width = state.expeditionProgress / 5 * 100 + '%';
    document.getElementById('expedition-button').disabled = state.coins < 100;
    document.getElementById('expedition-button').textContent = state.expeditionProgress >= 4 ? 'Contribute 100 coins · finish trail' : 'Contribute 100 coins';
    document.getElementById('chest-button').disabled = state.coins < 500;
    document.getElementById('target-shield-label').textContent = state.targetShield ? '1 shield ready' : 'No shield ready';
    document.getElementById('target-shield-dot').classList.toggle('empty', !state.targetShield);
    document.getElementById('attack-button').disabled = state.attackTokens < 1;
    document.getElementById('attack-button').innerHTML = state.attackTokens ? '<span>⚒</span> Attack Maple · ' + state.attackTokens + ' ready' : '<span>⚒</span> Attack with a spin result';
    renderBetOptions();
    renderBuildings();
    renderScene();
    renderRaid();
  }

  function weightedSymbol() {
    var total = SYMBOLS.reduce(function (sum, symbol) { return sum + symbol.weight; }, 0);
    var roll = Math.random() * total;
    for (var i = 0; i < SYMBOLS.length; i++) {
      roll -= SYMBOLS[i].weight;
      if (roll <= 0) return SYMBOLS[i];
    }
    return SYMBOLS[0];
  }

  function symbolById(id) {
    return SYMBOLS.find(function (symbol) { return symbol.id === id; }) || SYMBOLS[0];
  }

  function findMatch(result) {
    var counts = {};
    result.forEach(function (symbol) { counts[symbol.id] = (counts[symbol.id] || 0) + 1; });
    var best = null;
    Object.keys(counts).forEach(function (id) {
      if (counts[id] >= 2 && (!best || counts[id] > best.count)) best = { id: id, count: counts[id] };
    });
    return best;
  }

  function setReels(result) {
    ['reel-one', 'reel-two', 'reel-three'].forEach(function (id, index) {
      var reel = document.getElementById(id);
      reel.classList.remove('spinning', 'winner');
      reel.querySelector('span').textContent = result[index].icon;
      reel.querySelector('span').style.color = result[index].color;
    });
  }

  function wait(ms) { return new Promise(function (resolve) { window.setTimeout(resolve, ms); }); }

  async function spin() {
    if (busy || state.spins < state.bet) {
      if (state.spins < state.bet) setMessage('Not enough spins for that bet. Claim the local bonus or lower your bet.', '');
      return;
    }
    busy = true;
    var bet = state.bet;
    state.spins -= bet;
    state.spinsMade += bet;
    state.festivalProgress = Math.min(8, state.festivalProgress + bet);
    save();
    ['reel-one', 'reel-two', 'reel-three'].forEach(function (id) {
      var reel = document.getElementById(id);
      reel.classList.remove('winner');
      reel.classList.add('spinning');
    });
    setMessage('The reels are turning…', '');
    render();
    await wait(940);
    var result = [weightedSymbol(), weightedSymbol(), weightedSymbol()];
    setReels(result);
    var match = findMatch(result);
    if (match) result.forEach(function (_, index) { document.getElementById(['reel-one', 'reel-two', 'reel-three'][index]).classList.add('winner'); });
    var message = applySpinReward(match, bet);
    busy = false;
    save();
    render();
    setMessage(message, match && match.count === 3 ? 'special' : (match ? 'good' : ''));
  }

  function applySpinReward(match, bet) {
    if (!match) {
      var small = 10 * bet;
      state.coins += small;
      return 'No match this time — the wheel returned ' + coinText(small) + ' coins.';
    }
    var triple = match.count === 3;
    var symbol = symbolById(match.id);
    if (match.id === 'coin') {
      var amount = (triple ? 120 : 42) * bet;
      state.coins += amount;
      return (triple ? 'Triple coins!' : 'Coin pair!') + ' +' + coinText(amount) + ' coins.';
    }
    if (match.id === 'pig') {
      var pigBonus = (triple ? 180 : 65) * bet;
      state.coins += pigBonus;
      state.spins += triple ? 3 : 1;
      return (triple ? 'Lucky pig jackpot!' : 'Lucky pig pair!') + ' +' + coinText(pigBonus) + ' coins and ' + (triple ? '3 spins.' : '1 spin.');
    }
    if (match.id === 'shield') {
      var shieldCount = triple ? 3 : 1;
      var gained = Math.min(shieldCount, MAX_SHIELDS - state.shields);
      state.shields += gained;
      if (gained < shieldCount) state.coins += (shieldCount - gained) * 30 * bet;
      return gained ? (triple ? 'Shield trio!' : 'Shield pair!') + ' Added ' + gained + ' shield' + (gained === 1 ? '' : 's') + (gained < shieldCount ? ' and converted the extra to coins.' : '.') : 'Your shields are full; the wheel converted the reward to coins.';
    }
    if (match.id === 'attack') {
      state.attackTokens += triple ? 3 : 1;
      return (triple ? 'Triple attack!' : 'Attack pair!') + ' You can challenge Maple ' + (triple ? '3 times.' : 'once.');
    }
    if (match.id === 'raid') {
      state.raidTokens += triple ? 2 : 1;
      return (triple ? 'Double raid token!' : 'Raid pair!') + ' ' + state.raidTokens + ' raid' + (state.raidTokens === 1 ? ' is' : 's are') + ' ready.';
    }
    if (match.id === 'card') {
      return awardCard(triple ? 'Triple cards!' : 'Card pair!', triple ? 3 : 1);
    }
    if (match.id === 'spin') {
      var extra = triple ? 6 : 2;
      state.spins += extra;
      return (triple ? 'Extra spin bundle!' : 'Spin pair!') + ' +' + extra + ' spins.';
    }
    return symbol.name + ' matched.';
  }

  function awardCard(prefix, amount) {
    var messages = [];
    for (var i = 0; i < amount; i++) {
      var missing = cards.filter(function (card) { return state.cards.indexOf(card.id) === -1; });
      if (!missing.length) {
        state.coins += 50;
        messages.push('duplicate → 50 coins');
        continue;
      }
      var picked = missing[Math.floor(Math.random() * missing.length)];
      state.cards.push(picked.id);
      messages.push('new ' + picked.name);
      var setCards = cards.filter(function (card) { return card.set === picked.set; });
      if (setCards.every(function (card) { return state.cards.indexOf(card.id) !== -1; }) && state.completedSets.indexOf(picked.set) === -1) {
        state.completedSets.push(picked.set);
        state.coins += 250;
        state.spins += 3;
        messages.push(picked.set + ' complete: +250 coins and 3 spins');
      }
    }
    return prefix + ' ' + messages.join('; ') + '.';
  }

  function upgradeBuilding(index) {
    var building = buildings[index];
    if (!building || state.levels[index] >= 5) return;
    var cost = buildingCost(index);
    if (state.coins < cost) { showToast('You need ' + coinText(cost - state.coins) + ' more coins for that upgrade.'); return; }
    state.coins -= cost;
    state.levels[index] += 1;
    var completed = state.levels.every(function (level) { return level >= 5; });
    if (completed) {
      state.village += 1;
      state.levels = [0, 0, 0];
      state.coins += 350;
      state.spins += 3;
      var nextVillage = getVillage();
      setMessage('Village complete! You opened ' + nextVillage.name + ' and earned 350 coins plus 3 spins.', 'special');
      showToast('Village complete! Welcome to ' + nextVillage.name + '.');
    } else {
      showToast(building.name + ' upgraded to level ' + state.levels[index] + '.');
      setMessage(building.name + ' is now level ' + state.levels[index] + '.', 'good');
    }
    save();
    render();
  }

  function startRaid() {
    if (state.raidTokens < 1 || (state.raid && state.raid.active)) return;
    state.raidTokens -= 1;
    var values = [80, 110, 160, 0, 0, 0];
    for (var i = values.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = values[i]; values[i] = values[j]; values[j] = temp;
    }
    state.raid = { active: true, values: values, picked: [], total: 0 };
    state.lastRaid = '';
    save();
    render();
    showToast('A raid has begun. Choose three treasure spots.');
  }

  function pickRaidSpot(index) {
    if (!state.raid || !state.raid.active || state.raid.picked.indexOf(index) !== -1 || state.raid.picked.length >= 3) return;
    state.raid.picked.push(index);
    var found = state.raid.values[index];
    state.raid.total += found;
    state.coins += found;
    if (state.raid.picked.length >= 3) {
      state.raid.active = false;
      state.lastRaid = 'Raid complete: ' + coinText(state.raid.total) + ' coins uncovered.';
      setMessage(state.lastRaid, 'special');
      showToast(state.lastRaid);
    }
    save();
    render();
  }

  function attackRival() {
    if (state.attackTokens < 1) return;
    state.attackTokens -= 1;
    var message;
    if (state.targetShield > 0) {
      state.targetShield = 0;
      message = "Maple's shield absorbed the hit. The shield is down for your next local attack.";
    } else {
      var reward = 75 + Math.floor(Math.random() * 76);
      state.coins += reward;
      state.targetShield = 1;
      message = 'Your attack reached the hideout. Maple dropped ' + coinText(reward) + ' coins.';
    }
    save();
    render();
    setMessage(message, 'good');
    showToast(message);
  }

  function contributeExpedition() {
    if (state.coins < 100) return;
    state.coins -= 100;
    state.expeditionProgress += 1;
    if (state.expeditionProgress >= 5) {
      state.expeditionProgress = 0;
      state.expeditions += 1;
      state.coins += 220;
      state.spins += 2;
      setMessage('Your crew found a shared cache: +220 coins and 2 spins.', 'special');
      showToast('Expedition complete! Your crew found a treasure cache.');
    } else {
      setMessage('You added 1 contribution to Mossy Trail.', 'good');
      showToast('Expedition progress ' + state.expeditionProgress + ' / 5.');
    }
    save();
    render();
  }

  function claimFestival() {
    if (state.festivalProgress < 8) return;
    state.festivalProgress = 0;
    state.festivalClaims += 1;
    state.coins += 160;
    state.spins += 3;
    save();
    render();
    setMessage('Festival prize claimed: +160 coins and 3 spins.', 'special');
    showToast('Village Festival prize claimed!');
  }

  function claimSpinBonus() {
    var today = new Date().toISOString().slice(0, 10);
    if (state.bonusDay === today) {
      showToast('Your local spin bonus has already been claimed today.');
      return;
    }
    state.bonusDay = today;
    state.spins += 5;
    save();
    render();
    setMessage('Local welcome bonus: +5 spins. This recovery rule is invented for the prototype.', 'good');
    showToast('You received 5 local demo spins.');
  }

  function openChest() {
    if (state.coins < 500) { showToast('You need 500 coins to open the card chest.'); return; }
    state.coins -= 500;
    var result = awardCard('Village chest:', 1);
    save();
    render();
    setMessage(result, 'special');
    showToast(result);
  }

  function albumContent() {
    var grid = '<div class="modal-card-grid">';
    cards.forEach(function (card) {
      var owned = state.cards.indexOf(card.id) !== -1;
      grid += '<div class="collectible' + (owned ? '' : ' missing') + '"><span class="collectible-symbol" style="--card-color:' + card.color + ';--card-ink:' + card.ink + '">' + card.symbol + '</span><strong>' + escapeHtml(card.name) + '</strong><small>' + (owned ? 'Collected' : 'Not found') + '</small></div>';
    });
    grid += '</div>';
    var shore = cards.filter(function (card) { return card.set === 'Shore Set' && state.cards.indexOf(card.id) !== -1; }).length;
    var meadow = cards.filter(function (card) { return card.set === 'Meadow Set' && state.cards.indexOf(card.id) !== -1; }).length;
    grid += '<div class="album-set"><strong>Shore Set</strong><span>' + shore + ' / 3 cards</span></div><div class="album-set"><strong>Meadow Set</strong><span>' + meadow + ' / 3 cards</span></div>';
    grid += '<p>Cards are a small local collection. Completing a set gives an illustrative coin and spin bonus.</p>';
    return grid;
  }

  function oddsContent() {
    var lines = '<p>Each reel independently selects one symbol using the local weights below. These are prototype settings and say nothing about Coin Master.</p><div class="odds-list">';
    SYMBOLS.forEach(function (symbol) {
      lines += '<div><span style="color:' + symbol.color + '">' + symbol.icon + '</span><strong>' + escapeHtml(symbol.name) + '</strong><b>' + symbol.weight + '%</b></div>';
    });
    lines += '</div><p>Three identical symbols give the full reward, a pair gives a smaller version, and no pair returns a small coin amount. Bet multipliers and each reward are illustrative too.</p>';
    return lines;
  }

  function showModal(config) {
    document.getElementById('modal-kicker').textContent = config.kicker || 'VILLAGE NOTICE';
    document.getElementById('modal-title').textContent = config.title || '';
    document.getElementById('modal-art').textContent = config.art || '✦';
    var content = document.getElementById('modal-content');
    if (config.html !== undefined) content.innerHTML = config.html;
    else content.textContent = config.copy || '';
    var actions = document.getElementById('modal-actions');
    actions.replaceChildren();
    (config.actions || [{ label: 'Got it', style: 'primary' }]).forEach(function (action) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'modal-action ' + (action.style || '');
      button.textContent = action.label;
      button.disabled = Boolean(action.disabled);
      button.addEventListener('click', function () {
        if (action.close !== false) closeModal();
        if (action.run) action.run();
      });
      actions.appendChild(button);
    });
    document.getElementById('modal-backdrop').hidden = false;
    var first = actions.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }

  function closeModal() { document.getElementById('modal-backdrop').hidden = true; }

  function resetProgress() {
    state = freshState();
    busy = false;
    try { localStorage.removeItem(STORAGE_KEY); } catch (error) { /* Reset still applies for this page. */ }
    setMessage('Your next spin could help build a village.', '');
    closeModal();
    render();
    showToast('Local progress has been reset.');
  }

  function bindEvents() {
    document.getElementById('spin-button').addEventListener('click', spin);
    document.getElementById('spin-plus').addEventListener('click', claimSpinBonus);
    document.getElementById('festival-claim').addEventListener('click', claimFestival);
    document.getElementById('expedition-button').addEventListener('click', contributeExpedition);
    document.getElementById('chest-button').addEventListener('click', openChest);
    document.getElementById('open-album').addEventListener('click', function () {
      showModal({ title: 'Village card album', kicker: 'COLLECT THE SETS', art: '▤', html: albumContent() });
    });
    document.getElementById('odds-button').addEventListener('click', function () {
      showModal({ title: 'Illustrative reel odds', kicker: 'LOCAL PROTOTYPE RULES', art: '％', html: oddsContent() });
    });
    document.getElementById('attack-button').addEventListener('click', attackRival);
    document.getElementById('raid-button').addEventListener('click', startRaid);
    document.getElementById('settings-button').addEventListener('click', function () {
      showModal({ title: 'Local game settings', kicker: 'YOUR PROGRESS', art: '⚙', copy: 'This prototype saves village progress in this browser. All rewards and spin results are local demonstration rules. You can clear the saved village from the page footer.', actions: [{ label: 'Close', style: 'primary' }] });
    });
    document.getElementById('reset-button').addEventListener('click', function () {
      showModal({ title: 'Reset this village?', kicker: 'LOCAL PROGRESS', art: '↺', copy: 'This will clear coins, spins, cards, and village upgrades saved in this browser.', actions: [{ label: 'Keep playing', style: 'secondary' }, { label: 'Reset progress', style: 'primary', run: resetProgress }] });
    });
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', function (event) { if (event.target === event.currentTarget) closeModal(); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeModal(); });
  }

  setReels([SYMBOLS[0], SYMBOLS[0], SYMBOLS[0]]);
  bindEvents();
  render();
})();
