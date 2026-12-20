(() => {
  'use strict';

  const SAVE_KEY = 'cloudkeep-isles-dice-demo-v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const PATH = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [5, 4], [5, 3], [5, 2], [5, 1], [4, 1], [3, 1], [2, 1]];
  const SPACES = ['coins', 'build', 'coins', 'action', 'collection', 'coins', 'shield', 'action', 'coins', 'build', 'coins', 'action', 'collection', 'coins', 'build', 'bonus'];
  const SPACE_LABELS = { coins: ['◉', 'Coins'], build: ['✦', 'Build'], action: ['➶', 'Action'], collection: ['❀', 'Sticker'], shield: ['⬟', 'Shield'], bonus: ['⚄', 'Bonus'] };
  const STICKERS = [{ icon: '☁', name: 'Cloudling' }, { icon: '🦋', name: 'Sky moth' }, { icon: '🌙', name: 'Moon bell' }, { icon: '🪁', name: 'Kite day' }, { icon: '🍓', name: 'Berry pie' }, { icon: '⭐', name: 'Wish star' }];
  const LANDMARKS = [{ name: 'Cloudwell', icon: '♨' }, { name: 'Windmill Walk', icon: '⚙' }, { name: 'Starfall Keep', icon: '♜' }];
  const ISLANDS = ['Cloudkeep Cove', 'Moonpetal Harbor', 'Sunberry Summit', 'Glimmergrove'];
  const RIVALS = [{ name: 'Pip of Pebble Bay', icon: '🐻', buildings: 2, coins: 180 }, { name: 'Luna of Larkspur', icon: '🦊', buildings: 3, coins: 245 }, { name: 'Tavi of Tumble Isle', icon: '🐸', buildings: 1, coins: 130 }];
  const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const clamp = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Math.floor(Number(value)))) : fallback;
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  let selectedMultiplier = 1;
  let toastTimer = 0;
  let returnFocus = null;

  function freshState() {
    return {
      dice: 18, coins: 340, shields: 2, position: 0, turns: 0, island: 1,
      landmarks: [0, 0, 0], craftStars: 0, stickers: STICKERS.map(() => false), albums: 0,
      petBond: 0, cookies: 2, giftDay: '', eventPoints: 0, eventWins: 0,
      rivals: RIVALS.map((rival) => ({ ...rival })), journal: ['Your cloud adventure begins.'],
      lastDice: [5, 5], pendingMultiplier: 0
    };
  }

  function loadState() {
    const base = freshState();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      base.dice = clamp(saved.dice, 0, 9999, base.dice);
      base.coins = clamp(saved.coins, 0, 9999999, base.coins);
      base.shields = clamp(saved.shields, 0, 99, base.shields);
      base.position = clamp(saved.position, 0, 15, base.position);
      base.turns = clamp(saved.turns, 0, 999999, 0);
      base.island = clamp(saved.island, 1, 999, 1);
      base.landmarks = Array.isArray(saved.landmarks) ? LANDMARKS.map((_, i) => clamp(saved.landmarks[i], 0, 3, 0)) : base.landmarks;
      base.craftStars = clamp(saved.craftStars, 0, 99, 0);
      base.stickers = Array.isArray(saved.stickers) ? STICKERS.map((_, i) => !!saved.stickers[i]) : base.stickers;
      base.albums = clamp(saved.albums, 0, 999999, 0);
      base.petBond = clamp(saved.petBond, 0, 999999, 0);
      base.cookies = clamp(saved.cookies, 0, 99, 2);
      base.giftDay = typeof saved.giftDay === 'string' ? saved.giftDay : '';
      base.eventPoints = clamp(saved.eventPoints, 0, 7, 0);
      base.eventWins = clamp(saved.eventWins, 0, 999999, 0);
      base.rivals = RIVALS.map((rival, i) => ({
        ...rival,
        buildings: clamp(saved.rivals && saved.rivals[i] && saved.rivals[i].buildings, 0, 9, rival.buildings),
        coins: clamp(saved.rivals && saved.rivals[i] && saved.rivals[i].coins, 0, 999999, rival.coins)
      }));
      base.journal = Array.isArray(saved.journal) ? saved.journal.filter((line) => typeof line === 'string').slice(0, 8) : base.journal;
      base.lastDice = Array.isArray(saved.lastDice) ? [clamp(saved.lastDice[0], 1, 6, 5), clamp(saved.lastDice[1], 1, 6, 5)] : base.lastDice;
      base.pendingMultiplier = clamp(saved.pendingMultiplier, 0, 5, 0);
      return base;
    } catch { return base; }
  }

  let state = loadState();
  const ui = {
    board: $('#board'), landmarkList: $('#landmark-list'), centerBuildings: $('#center-buildings'),
    stickerGrid: $('#sticker-grid'), rivalList: $('#rival-list'), journal: $('#journal-list'),
    modal: $('#modal-backdrop'), modalTitle: $('#modal-title'), modalKicker: $('#modal-kicker'),
    modalContent: $('#modal-content'), modalActions: $('#modal-actions'), toast: $('#toast')
  };

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Local storage can be unavailable. */ }
  }

  function dayKey() {
    const date = new Date();
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function toast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => ui.toast.classList.remove('show'), 2200);
  }

  function addJournal(message) {
    state.journal.unshift(message);
    state.journal = state.journal.slice(0, 8);
  }

  function islandName() { return ISLANDS[(state.island - 1) % ISLANDS.length]; }
  function landmarkStages() { return state.landmarks.reduce((sum, value) => sum + value, 0); }
  function buildCost(index) { return 90 + ((state.island - 1) * 22) + (state.landmarks[index] * 36) + (index * 15); }
  function allLandmarksBuilt() { return state.landmarks.every((value) => value >= 3); }

  function button(label, action, secondary = false, disabled = false) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'modal-action' + (secondary ? ' secondary' : '');
    element.textContent = label;
    element.dataset.modalAction = action;
    element.disabled = disabled;
    return element;
  }

  function showModal(config) {
    returnFocus = document.activeElement;
    ui.modalKicker.textContent = config.kicker || 'KINGDOM MOMENT';
    ui.modalTitle.textContent = config.title || 'A little surprise';
    ui.modalContent.replaceChildren();
    if (config.content instanceof Node) ui.modalContent.append(config.content);
    else if (config.html) ui.modalContent.innerHTML = config.html;
    ui.modalActions.replaceChildren(...(config.actions || []).map((item) => button(item.label, item.action, !!item.secondary, !!item.disabled)));
    ui.modal.hidden = false;
    $('#modal-close').focus();
  }

  function closeModal() {
    ui.modal.hidden = true;
    if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
  }

  function showActionModal() {
    const mult = state.pendingMultiplier || 1;
    const content = document.createElement('div');
    const intro = document.createElement('p');
    intro.textContent = 'Pick a nearby practice kingdom. A slingshot chips a landmark; a raid takes a small coin pouch. Your roll bonus is ×' + mult + '.';
    content.append(intro);
    const list = document.createElement('div');
    list.className = 'target-choices';
    state.rivals.forEach((rival, index) => {
      const card = document.createElement('article');
      card.className = 'target-card';
      const detail = document.createElement('div');
      detail.className = 'target-detail';
      const avatar = document.createElement('span');
      avatar.className = 'target-avatar';
      avatar.textContent = rival.icon;
      const info = document.createElement('span');
      const name = document.createElement('b');
      name.textContent = rival.name;
      const stat = document.createElement('small');
      stat.textContent = rival.buildings + ' landmark stages · ' + rival.coins + ' coins';
      info.append(name, stat);
      detail.append(avatar, info);
      const choices = document.createElement('div');
      choices.className = 'target-actions';
      const attack = document.createElement('button');
      attack.type = 'button'; attack.dataset.modalAction = 'attack:' + index; attack.textContent = 'Slingshot';
      attack.disabled = rival.buildings < 1;
      const raid = document.createElement('button');
      raid.type = 'button'; raid.dataset.modalAction = 'raid:' + index; raid.textContent = 'Raid';
      raid.disabled = rival.coins < 1;
      choices.append(attack, raid);
      card.append(detail, choices);
      list.append(card);
    });
    content.append(list);
    showModal({ kicker: 'PRACTICE RIVALS', title: 'Choose your next move', content, actions: [{ label: 'Skip this action', action: 'skip-action', secondary: true }] });
  }

  function renderBoard() {
    const fragment = document.createDocumentFragment();
    SPACES.forEach((kind, index) => {
      const space = document.createElement('div');
      const data = SPACE_LABELS[kind];
      space.className = 'board-space space-' + kind + (index === state.position ? ' is-current' : '');
      space.style.gridRow = String(PATH[index][0]);
      space.style.gridColumn = String(PATH[index][1]);
      space.setAttribute('aria-label', data[1] + ' space' + (index === state.position ? ', your location' : ''));
      if (index === state.position) space.setAttribute('aria-current', 'step');
      const icon = document.createElement('span'); icon.className = 'space-icon'; icon.textContent = data[0];
      const label = document.createElement('small'); label.textContent = data[1];
      space.append(icon, label);
      fragment.append(space);
    });
    ui.board.replaceChildren(fragment);
  }

  function renderMultipliers() {
    const group = $('#multiplier-group');
    group.replaceChildren();
    [1, 2, 5].forEach((mult) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'multiplier-option' + (selectedMultiplier === mult ? ' selected' : '');
      option.dataset.multiplier = String(mult);
      option.setAttribute('aria-pressed', String(selectedMultiplier === mult));
      option.disabled = state.dice < mult;
      option.innerHTML = '<b>×' + mult + '</b><small>' + mult + (mult === 1 ? ' die' : ' dice') + '</small>';
      group.append(option);
    });
    $('#roll-cost').textContent = 'USE ' + selectedMultiplier + (selectedMultiplier === 1 ? ' DICE' : ' DICE');
    $('#roll-button').disabled = state.dice < selectedMultiplier;
  }

  function renderLandmarks() {
    const list = document.createDocumentFragment();
    LANDMARKS.forEach((landmark, index) => {
      const stage = state.landmarks[index];
      const cost = buildCost(index);
      const item = document.createElement('article');
      item.className = 'landmark-item' + (stage >= 3 ? ' landmark-complete' : '');
      const art = document.createElement('span'); art.className = 'landmark-art'; art.textContent = landmark.icon;
      const copy = document.createElement('span'); copy.className = 'landmark-copy';
      const name = document.createElement('b'); name.textContent = landmark.name;
      const detail = document.createElement('small'); detail.textContent = stage >= 3 ? 'Complete · 3 / 3' : 'Stage ' + stage + ' / 3';
      const track = document.createElement('i'); track.className = 'landmark-track';
      const fill = document.createElement('u'); fill.style.width = (stage / 3 * 100) + '%'; track.append(fill);
      copy.append(name, detail, track);
      const buildButton = document.createElement('button');
      buildButton.type = 'button'; buildButton.className = 'build-button'; buildButton.dataset.landmark = String(index);
      buildButton.textContent = stage >= 3 ? 'Built' : 'Build · ' + cost;
      buildButton.disabled = stage >= 3 || state.craftStars < 1 || state.coins < cost;
      if (stage >= 3) buildButton.setAttribute('aria-label', landmark.name + ' complete');
      item.append(art, copy, buildButton); list.append(item);
    });
    ui.landmarkList.replaceChildren(list);
    ui.centerBuildings.replaceChildren(...LANDMARKS.map((landmark, index) => {
      const span = document.createElement('span');
      span.className = 'center-building' + (state.landmarks[index] ? ' raised' : '');
      span.textContent = landmark.icon;
      span.setAttribute('aria-label', landmark.name + ', stage ' + state.landmarks[index] + ' of 3');
      return span;
    }));
  }

  function renderStickers() {
    const fragment = document.createDocumentFragment();
    state.stickers.forEach((owned, index) => {
      const tile = document.createElement('div');
      tile.className = 'sticker-tile' + (owned ? ' sticker-owned' : '');
      const icon = document.createElement('span'); icon.textContent = owned ? STICKERS[index].icon : '？';
      const name = document.createElement('small'); name.textContent = owned ? STICKERS[index].name : 'Mystery';
      tile.append(icon, name); fragment.append(tile);
    });
    ui.stickerGrid.replaceChildren(fragment);
    const count = state.stickers.filter(Boolean).length;
    $('#album-count').textContent = count + ' / 6';
    $('#album-note').textContent = state.albums ? state.albums + ' album' + (state.albums === 1 ? '' : 's') + ' completed · duplicates turn into coins.' : 'A sticker space may surprise you.';
  }

  function renderRivals() {
    const fragment = document.createDocumentFragment();
    state.rivals.forEach((rival, index) => {
      const row = document.createElement('div'); row.className = 'rival-row';
      const avatar = document.createElement('span'); avatar.className = 'rival-avatar'; avatar.textContent = rival.icon;
      const copy = document.createElement('span'); copy.className = 'rival-copy';
      const name = document.createElement('b'); name.textContent = rival.name;
      const status = document.createElement('small'); status.textContent = rival.buildings + ' landmark stages';
      copy.append(name, status);
      const buttonEl = document.createElement('button'); buttonEl.type = 'button'; buttonEl.className = 'scout-button'; buttonEl.dataset.scout = String(index); buttonEl.textContent = 'Scout';
      row.append(avatar, copy, buttonEl); fragment.append(row);
    });
    ui.rivalList.replaceChildren(fragment);
  }

  function renderJournal() {
    const fragment = document.createDocumentFragment();
    state.journal.slice(0, 5).forEach((line, index) => {
      const item = document.createElement('li');
      const icon = document.createElement('span'); icon.className = 'journal-icon'; icon.textContent = index === 0 ? '✦' : '·';
      const copy = document.createElement('span'); copy.textContent = line;
      item.append(icon, copy); fragment.append(item);
    });
    ui.journal.replaceChildren(fragment);
  }

  function render() {
    $('#dice-count').textContent = String(state.dice);
    $('#coin-count').textContent = state.coins.toLocaleString();
    $('#shield-count').textContent = String(state.shields);
    $('#island-number').textContent = String(state.island).padStart(2, '0');
    $('#island-title').textContent = islandName();
    $('#round-count').textContent = 'TURN ' + state.turns;
    $('#die-one').textContent = DICE_FACES[state.lastDice[0] - 1];
    $('#die-two').textContent = DICE_FACES[state.lastDice[1] - 1];
    $('#build-progress').textContent = landmarkStages() + ' / 9';
    $('#build-progress-bar').style.width = (landmarkStages() / 9 * 100) + '%';
    $('#craft-star-count').textContent = String(state.craftStars);
    $('#event-count').textContent = state.eventPoints + ' / 8';
    $('#event-bar').style.width = (state.eventPoints / 8 * 100) + '%';
    $('#pet-bond').textContent = String(state.petBond);
    $('#pet-bond-bar').style.width = ((state.petBond % 3) / 3 * 100) + '%';
    $('#treat-count').textContent = state.cookies + ' cloud cookie' + (state.cookies === 1 ? '' : 's');
    $('#gift-button').disabled = state.giftDay === dayKey();
    $('#gift-button').setAttribute('aria-label', state.giftDay === dayKey() ? 'Today’s free gift collected' : 'Collect today’s free gift');
    $('#feed-button').disabled = state.cookies < 1;
    $('#center-hint').textContent = allLandmarksBuilt() ? 'The next island is ready!' : landmarkStages() ? 'Your little kingdom is taking shape' : 'A tiny kingdom is taking shape';
    renderBoard(); renderMultipliers(); renderLandmarks(); renderStickers(); renderRivals(); renderJournal();
  }

  function checkEventProgress(multiplier) {
    state.eventPoints += multiplier;
    if (state.eventPoints >= 8) {
      state.eventPoints -= 8;
      state.eventWins += 1;
      state.dice += 4;
      state.coins += 75;
      addJournal('Cloud fair milestone: +4 dice and 75 coins.');
      toast('Cloud fair complete! +4 dice · +75 coins');
    }
  }

  function collectSticker() {
    const choice = rand(0, STICKERS.length - 1);
    if (state.stickers[choice]) {
      state.coins += 30;
      addJournal('Sticker duplicate traded for 30 coins.');
      return { duplicate: true };
    }
    state.stickers[choice] = true;
    addJournal('Found the ' + STICKERS[choice].name + ' sticker.');
    if (state.stickers.every(Boolean)) {
      state.albums += 1;
      state.stickers = STICKERS.map(() => false);
      state.dice += 5;
      state.coins += 160;
      return { complete: true };
    }
    return { sticker: STICKERS[choice] };
  }

  function landOn(kind, multiplier) {
    if (kind === 'coins') {
      const reward = 40 * multiplier;
      state.coins += reward;
      addJournal('Coin pouch collected: +' + reward + ' coins.');
      toast('A bright coin pouch · +' + reward + ' coins');
    } else if (kind === 'build') {
      const stars = multiplier;
      state.craftStars = Math.min(99, state.craftStars + stars);
      const bonus = 12 * multiplier;
      state.coins += bonus;
      addJournal('Build space found ' + stars + ' craft star' + (stars === 1 ? '' : 's') + '.');
      toast('Craft stars +' + stars + ' · +' + bonus + ' coins');
    } else if (kind === 'action') {
      state.pendingMultiplier = multiplier;
      addJournal('A rival action is ready to resolve.');
    } else if (kind === 'collection') {
      const result = collectSticker();
      if (result.complete) {
        showModal({ kicker: 'STICKER ALBUM COMPLETE', title: 'A sky full of memories!', html: '<p>You finished album set ' + state.albums + '. The next album is ready to collect.</p><p class="reward-line">+5 dice · +160 coins</p>', actions: [{ label: 'Keep exploring', action: 'close' }] });
      } else if (result.duplicate) toast('A repeat sticker became 30 coins.');
      else toast('New sticker: ' + result.sticker.name + '!');
    } else if (kind === 'shield') {
      state.shields += multiplier;
      addJournal('Cloud shields collected: +' + multiplier + '.');
      toast('Cloud shield +' + multiplier);
    } else if (kind === 'bonus') {
      const reward = 2 * multiplier;
      state.dice += reward;
      addJournal('Bonus dice collected: +' + reward + '.');
      toast('Extra dice +' + reward);
    }
  }

  function roll() {
    if (state.dice < selectedMultiplier || state.pendingMultiplier > 0) return;
    const multiplier = selectedMultiplier;
    const first = rand(1, 6), second = rand(1, 6);
    state.dice -= multiplier;
    state.turns += 1;
    state.lastDice = [first, second];
    state.position = (state.position + first + second) % SPACES.length;
    const kind = SPACES[state.position];
    const positionLabel = SPACE_LABELS[kind][1];
    checkEventProgress(multiplier);
    if (first === second) {
      state.dice += 1;
      addJournal('Doubles! A bonus die returns to your pouch.');
    }
    landOn(kind, multiplier);
    $('#turn-title').textContent = 'You found ' + positionLabel.toLowerCase();
    $('#turn-message').textContent = 'The dice landed on space ' + (state.position + 1) + '. Choose what to do next.';
    save();
    render();
    if (state.pendingMultiplier > 0) showActionModal();
  }

  function resolveRivalAction(mode, index) {
    const rival = state.rivals[index];
    if (!rival) return;
    const mult = Math.max(1, state.pendingMultiplier || 1);
    let message;
    if (mode === 'attack') {
      if (rival.buildings < 1) return;
      rival.buildings -= 1;
      const reward = (32 + (rival.buildings === 0 ? 24 : 0)) * mult;
      state.coins += reward;
      message = 'Slingshot hit! ' + rival.name + ' lost a landmark stage. +' + reward + ' coins.';
      addJournal('Slingshot hit ' + rival.name + ': +' + reward + ' coins.');
    } else {
      if (rival.coins < 1) return;
      const stolen = Math.min(rival.coins, rand(24, 48) * mult);
      rival.coins -= stolen;
      state.coins += stolen;
      message = 'Raid complete! You brought home ' + stolen + ' coins from ' + rival.name + '.';
      addJournal('Raided ' + rival.name + ' for ' + stolen + ' coins.');
    }
    state.pendingMultiplier = 0;
    save(); render(); closeModal(); toast(message);
  }

  function buildLandmark(index) {
    if (state.craftStars < 1 || state.landmarks[index] >= 3) return;
    const cost = buildCost(index);
    if (state.coins < cost) { toast('Collect a few more coins to build this stage.'); return; }
    state.craftStars -= 1;
    state.coins -= cost;
    state.landmarks[index] += 1;
    addJournal(LANDMARKS[index].name + ' grew to stage ' + state.landmarks[index] + '.');
    if (allLandmarksBuilt()) {
      state.island += 1;
      state.landmarks = [0, 0, 0];
      const reward = 220 + (state.island - 2) * 35;
      state.coins += reward;
      state.dice += 5;
      addJournal('Sailed to ' + islandName() + ': +' + reward + ' coins and 5 dice.');
      save(); render();
      showModal({ kicker: 'KINGDOM COMPLETE', title: 'A new shore is in sight!', html: '<p>You finished all three landmarks and sailed to <b>' + islandName() + '</b>.</p><p class="reward-line">+5 dice · +' + reward.toLocaleString() + ' coins</p>', actions: [{ label: 'Set sail', action: 'close' }] });
      return;
    }
    save(); render(); toast(LANDMARKS[index].name + ' built · ' + state.craftStars + ' craft stars left');
  }

  function claimGift() {
    if (state.giftDay === dayKey()) { toast('Your free gift is already collected today.'); return; }
    state.giftDay = dayKey(); state.dice += 3; state.coins += 90; state.cookies += 1;
    addJournal('Daily cloud gift collected: +3 dice, 90 coins, and a cookie.');
    save(); render();
    showModal({ kicker: 'DAILY CLOUD GIFT', title: 'A little something for you', html: '<p>Your gift pouch has three dice, 90 coins, and one cloud cookie.</p>', actions: [{ label: 'Thank you!', action: 'close' }] });
  }

  function feedPet() {
    if (state.cookies < 1) { toast('Find another cloud cookie first.'); return; }
    state.cookies -= 1; state.petBond += 1;
    let reward = '';
    if (state.petBond % 3 === 0) {
      state.dice += 3; state.coins += 80;
      reward = ' Mochi found 3 dice and 80 coins for you!';
      addJournal('Mochi reached a bond milestone: +3 dice and 80 coins.');
    } else addJournal('Mochi enjoyed a cloud cookie.');
    save(); render(); toast('Mochi’s bond grew.' + reward);
  }

  function showHelp() {
    showModal({ kicker: 'HOW TO PLAY', title: 'Roll, grow, and explore', html: '<p>Choose a dice multiplier, then roll. The two dice move your cloud marker around the board and the landing space gives coins, craft stars, shields, bonus dice, a sticker, or a rival action.</p><p>Spend one craft star and coins to build a landmark stage. Finish all three landmarks to sail to a new island. Complete sticker sets and feed Mochi to earn extra resources.</p><p>Progress is saved in this browser. Rivals are local practice characters; this demo has no accounts, online play, ads, or purchases.</p>', actions: [{ label: 'Got it', action: 'close' }] });
  }

  function showRival(index) {
    const rival = state.rivals[index];
    if (!rival) return;
    showModal({ kicker: 'PRACTICE RIVAL', title: rival.name, html: '<p>' + rival.icon + ' Their practice island has <b>' + rival.buildings + ' landmark stages</b> and a small pouch of <b>' + rival.coins.toLocaleString() + ' coins</b>.</p><p>Land on an Action space to try a slingshot or raid.</p>', actions: [{ label: 'Back to the board', action: 'close' }] });
  }

  $('#roll-button').addEventListener('click', roll);
  $('#multiplier-group').addEventListener('click', (event) => {
    const option = event.target.closest('[data-multiplier]');
    if (!option || option.disabled) return;
    selectedMultiplier = Number(option.dataset.multiplier);
    renderMultipliers();
  });
  $('#gift-button').addEventListener('click', claimGift);
  $('#feed-button').addEventListener('click', feedPet);
  $('#landmark-list').addEventListener('click', (event) => {
    const target = event.target.closest('[data-landmark]');
    if (target && !target.disabled) buildLandmark(Number(target.dataset.landmark));
  });
  $('#rival-list').addEventListener('click', (event) => {
    const target = event.target.closest('[data-scout]');
    if (target) showRival(Number(target.dataset.scout));
  });
  ui.modalActions.addEventListener('click', (event) => {
    const target = event.target.closest('[data-modal-action]');
    if (!target) return;
    const action = target.dataset.modalAction;
    if (action === 'close') closeModal();
    else if (action === 'skip-action') { state.pendingMultiplier = 0; addJournal('You passed on the rival action.'); save(); render(); closeModal(); }
    else if (action.startsWith('attack:')) resolveRivalAction('attack', Number(action.split(':')[1]));
    else if (action.startsWith('raid:')) resolveRivalAction('raid', Number(action.split(':')[1]));
  });
  ui.modalContent.addEventListener('click', (event) => {
    const target = event.target.closest('[data-modal-action]');
    if (!target || target.disabled) return;
    const [mode, index] = target.dataset.modalAction.split(':');
    if (mode === 'attack' || mode === 'raid') resolveRivalAction(mode, Number(index));
  });
  $('#modal-close').addEventListener('click', closeModal);
  ui.modal.addEventListener('click', (event) => { if (event.target === ui.modal) closeModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !ui.modal.hidden) closeModal(); });

  render();
  if (state.pendingMultiplier > 0) showActionModal();
})();
