(() => {
  'use strict';
  const SAVE_KEY = 'elsewhere-social-worlds-v1';
  const WORLD_SEEDS = [
    { id: 'observatory', name: 'Starlight Observatory', category: 'Planetarium · Hangout', kind: 'hangout', theme: 'observatory', emoji: '✦', note: 'A quiet place to look up together.', subtitle: 'A little astronomy, a little company.', people: ['Mira', 'Unit-8', 'Pip'], count: 3, coords: '37.8° N / 12.4° E', colors: ['#49406f', '#9bb6cc'] },
    { id: 'forest', name: 'Mosslight Grove', category: 'Fantasy forest · Explore', kind: 'hangout', theme: 'forest', emoji: '✿', note: 'Follow the lanterns through a soft green night.', subtitle: 'A slow walk beneath glowing leaves.', people: ['Fern', 'Moss', 'Little Star'], count: 6, coords: '18.2° N / 44.1° E', colors: ['#24575b', '#9ad09a'] },
    { id: 'kitchen', name: 'Zero-G Kitchen', category: 'Social game · Kitchen', kind: 'game', theme: 'kitchen', emoji: '◉', note: 'A floating diner where the soup has other plans.', subtitle: 'Cook together, laugh at the spills.', people: ['Chef Orbit', 'Noodle', 'Saffron'], count: 8, coords: '02.1° S / 71.9° W', colors: ['#73506d', '#f3bb83'] },
    { id: 'arcade', name: 'Lantern Arcade', category: 'Party games · Hangout', kind: 'game', theme: 'arcade', emoji: '▦', note: 'A handful of tiny games under a neon sky.', subtitle: 'A good place for one more round.', people: ['Pixel', 'Jun', 'Bix'], count: 5, coords: '51.3° N / 06.8° E', colors: ['#373b74', '#ef9ee0'] }
  ];
  const AVATARS = [
    { emoji: 'N', name: 'Nova Fox', note: 'Curious traveler' },
    { emoji: 'W', name: 'Moon Wolf', note: 'Night wanderer' },
    { emoji: '8', name: 'Unit-8', note: 'Friendly machine' },
    { emoji: 'M', name: 'Mira Jelly', note: 'Soft glow, loud music' },
    { emoji: 'D', name: 'Cloud Dragon', note: 'Skyline explorer' },
    { emoji: '✦', name: 'Glow Sneaker', note: 'Sentient footwear' }
  ];
  const PEOPLE = [
    { name: 'Mira', emoji: 'M', role: 'music maker', bio: 'Collects little melodies from every world.' },
    { name: 'Unit-8', emoji: '8', role: 'card shark', bio: 'Always up for a friendly hand of cards.' },
    { name: 'Pip', emoji: 'P', role: 'curious wolf', bio: 'Knows where the quiet paths begin.' }
  ];
  const GROUPS = [
    { id: 'stargazers', name: 'Slow Stargazers', note: 'Planetariums, sky maps, and late-night chats.', emoji: '✦', members: '1.8k members' },
    { id: 'tiny-games', name: 'Tiny Games Club', note: 'Short rounds, kind competition, lots of rematches.', emoji: 'A♠', members: '920 members' },
    { id: 'makers', name: 'World Makers Table', note: 'Share sketches and learn how worlds are built.', emoji: '⌘', members: '3.2k members' }
  ];
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const clamp = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Number(value))) : fallback;
  const freshState = () => ({ avatar: 'N', name: 'Nova Fox', world: 'observatory', joined: [], created: [], x: 50, y: 69 });
  function loadState() {
    const base = freshState();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      if (typeof saved.avatar === 'string' && AVATARS.some(item => item.emoji === saved.avatar)) base.avatar = saved.avatar;
      if (typeof saved.name === 'string' && saved.name.trim()) base.name = saved.name.trim().slice(0, 24);
      if (typeof saved.world === 'string') base.world = saved.world;
      if (Array.isArray(saved.joined)) base.joined = [...new Set(saved.joined.filter(id => GROUPS.some(group => group.id === id)))];
      if (Array.isArray(saved.created)) base.created = saved.created.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string').slice(0, 12).map(item => ({ id: item.id.slice(0, 30), name: item.name.slice(0, 34), theme: ['forest', 'kitchen', 'arcade', 'observatory'].includes(item.theme) ? item.theme : 'observatory', kind: item.kind === 'game' ? 'game' : 'hangout' }));
      base.x = clamp(saved.x, 13, 87, 50); base.y = clamp(saved.y, 50, 81, 69);
    } catch { /* Invalid local data is ignored. */ }
    return base;
  }
  const state = loadState();
  let currentFilter = 'all';
  let rotation = 0;
  let cardDraws = 0;
  let toastTimer = 0;
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Local storage is optional. */ } };
  function toast(message) {
    const node = $('#toast'); node.textContent = message; node.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('visible'), 2300);
  }
  function allWorlds() {
    const created = state.created.map(item => ({ id: item.id, name: item.name, category: item.kind === 'game' ? 'Community game · New' : 'Community hangout · New', kind: item.kind, theme: item.theme, emoji: item.kind === 'game' ? '◇' : '✧', note: 'A small place made in this local demo.', subtitle: 'Your first draft of somewhere new.', people: ['You'], count: 1, coords: 'LOCAL / CREATED', colors: ['#40506d', '#a9d4c5'] }));
    return [...WORLD_SEEDS, ...created];
  }
  function currentWorld() { return allWorlds().find(world => world.id === state.world) || WORLD_SEEDS[0]; }
  function renderWorldList() {
    const holder = $('#world-list'); holder.replaceChildren();
    const worlds = allWorlds();
    const ordered = worlds.slice(rotation % worlds.length).concat(worlds.slice(0, rotation % worlds.length));
    const query = $('#world-search').value.trim().toLowerCase();
    ordered.forEach(world => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'world-card' + (world.id === state.world ? ' selected' : '');
      button.dataset.world = world.id; button.dataset.kind = world.kind; button.hidden = (currentFilter !== 'all' && world.kind !== currentFilter) || (query && !(world.name + ' ' + world.category + ' ' + world.note).toLowerCase().includes(query));
      const art = document.createElement('span'); art.className = 'world-thumb'; art.textContent = world.emoji; art.style.setProperty('--thumb-a', world.colors[0]); art.style.setProperty('--thumb-b', world.colors[1]); art.setAttribute('aria-hidden', 'true');
      const copy = document.createElement('span'); copy.className = 'world-card-copy'; const title = document.createElement('b'); title.textContent = world.name; const meta = document.createElement('small'); meta.textContent = world.category; copy.append(title, meta);
      const count = document.createElement('em'); count.textContent = world.count + ' here'; button.append(art, copy, count); button.addEventListener('click', () => visitWorld(world.id)); holder.append(button);
    });
    $('#world-status').textContent = worlds.length.toString().padStart(2, '0') + ' WORLDS OPEN';
  }
  function renderWorld() {
    const world = currentWorld(); const stage = $('#world-stage');
    stage.classList.remove('theme-observatory', 'theme-forest', 'theme-kitchen', 'theme-arcade'); stage.classList.add('theme-' + world.theme);
    $('#stage-category').textContent = world.category.toUpperCase(); $('#stage-title').textContent = world.name; $('#stage-copy').textContent = world.note;
    $('#meta-title').textContent = world.name === 'Starlight Observatory' ? 'A place to pause' : 'A place to explore'; $('#meta-subtitle').textContent = world.subtitle;
    $('#world-friends').textContent = world.count + (world.count === 1 ? ' explorer here' : ' explorers here'); $('.world-coordinates').textContent = '⟡ ' + world.coords;
    const avatar = $('#player'); avatar.style.left = state.x + '%'; avatar.style.top = state.y + '%'; avatar.setAttribute('aria-label', 'Your avatar, ' + state.name);
    $('#player-emoji').textContent = state.avatar; $('#profile-avatar').textContent = state.avatar; $('#profile-name').textContent = state.name;
    const displayPeople = world.people;
    $$('.stage-person').forEach((person, index) => {
      const name = displayPeople[index % displayPeople.length] || 'Explorer';
      const profile = PEOPLE.find(item => item.name === name) || { emoji: ['F', 'M', '✦'][index], role: ['music maker', 'card shark', 'curious friend'][index] };
      const button = person.querySelector('.person-avatar'); const label = person.querySelector('span');
      button.textContent = profile.emoji; button.dataset.person = name; button.setAttribute('aria-label', 'Talk to ' + name + ', ' + profile.role);
      label.innerHTML = ''; const strong = document.createElement('b'); strong.textContent = name; const small = document.createElement('small'); small.textContent = profile.role; label.append(strong, small);
    });
    renderWorldList();
  }
  function visitWorld(id) {
    if (!allWorlds().some(world => world.id === id)) return;
    state.world = id; state.x = 50; state.y = 69; save(); renderWorld(); toast('You arrived at ' + currentWorld().name + '.');
  }
  function openModal() { $('#modal').hidden = false; document.body.classList.add('modal-open'); $('.modal-close').focus(); }
  function closeModal() { $('#modal').hidden = true; document.body.classList.remove('modal-open'); }
  function modalHeader(kicker, title, copy) {
    const content = $('#modal-content'); content.replaceChildren();
    const label = document.createElement('p'); label.className = 'modal-eyebrow'; label.textContent = kicker;
    const heading = document.createElement('h2'); heading.id = 'modal-title'; heading.textContent = title;
    const body = document.createElement('p'); body.textContent = copy; content.append(label, heading, body); return content;
  }
  function optionButton(emoji, title, note, action, id) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'modal-option'; button.dataset.action = action; if (id) button.dataset.id = id;
    const art = document.createElement('span'); art.className = 'option-art'; art.textContent = emoji; art.setAttribute('aria-hidden', 'true');
    const copy = document.createElement('span'); const strong = document.createElement('b'); strong.textContent = title; const small = document.createElement('small'); small.textContent = note; copy.append(strong, small); button.append(art, copy); return button;
  }
  function showPeople() {
    const content = modalHeader('AROUND THIS WORLD', 'People you might meet', 'These friendly explorers are local demo characters. Say hello or invite someone to a tiny game.');
    const list = document.createElement('div'); list.className = 'modal-options';
    PEOPLE.forEach(person => { const button = optionButton(person.emoji, person.name + ' · ' + person.role, person.bio, 'hello', person.name); list.append(button); });
    content.append(list); openModal();
  }
  function showGroups() {
    const content = modalHeader('FIND YOUR CIRCLE', 'Groups to revisit', 'Groups represent the community feature described in the store listing. Joining here only changes this browser demo.');
    const list = document.createElement('div'); list.className = 'modal-options';
    GROUPS.forEach(group => { const joined = state.joined.includes(group.id); const button = optionButton(group.emoji, group.name, joined ? 'Joined · ' + group.members : group.note + ' · ' + group.members, 'join-group', group.id); if (joined) button.classList.add('selected'); list.append(button); });
    content.append(list); openModal();
  }
  function showAvatars() {
    const content = modalHeader('MAKE IT YOURS', 'Choose an avatar', 'The reference describes expressive custom avatars. This demo offers a small set of original emoji stand-ins.');
    const nameLabel = document.createElement('label'); nameLabel.className = 'modal-field'; nameLabel.textContent = 'Display name';
    const input = document.createElement('input'); input.id = 'avatar-name-input'; input.maxLength = 24; input.value = state.name; input.autocomplete = 'nickname'; nameLabel.append(input); content.append(nameLabel);
    const grid = document.createElement('div'); grid.className = 'modal-grid';
    AVATARS.forEach(item => { const button = optionButton(item.emoji, item.name, item.note, 'choose-avatar', item.emoji); if (item.emoji === state.avatar) button.classList.add('selected'); grid.append(button); });
    content.append(grid); const saveButton = document.createElement('button'); saveButton.type = 'button'; saveButton.className = 'modal-action'; saveButton.dataset.action = 'save-avatar'; saveButton.textContent = 'Save avatar'; content.append(saveButton); openModal();
  }
  function showCreate() {
    const content = modalHeader('COMMUNITY BUILDER · LOCAL SKETCH', 'Make a little place', 'Name a simple world card and choose its atmosphere. The demo creates no uploaded world or multiplayer instance.');
    const nameLabel = document.createElement('label'); nameLabel.className = 'modal-field'; nameLabel.textContent = 'World name'; const input = document.createElement('input'); input.id = 'new-world-name'; input.maxLength = 34; input.placeholder = 'e.g. Moonlit Reading Room'; input.required = true; nameLabel.append(input); content.append(nameLabel);
    const themeLabel = document.createElement('label'); themeLabel.className = 'modal-field'; themeLabel.textContent = 'World mood'; const select = document.createElement('select'); select.id = 'new-world-theme';
    [['observatory', 'Starry sky'], ['forest', 'Glowing forest'], ['kitchen', 'Floating kitchen'], ['arcade', 'Neon arcade']].forEach(([value, label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option); }); themeLabel.append(select); content.append(themeLabel);
    const action = document.createElement('button'); action.type = 'button'; action.className = 'modal-action'; action.dataset.action = 'create-world'; action.textContent = 'Create local world card'; content.append(action); openModal(); input.focus();
  }
  function showDetails() {
    const world = currentWorld(); const content = modalHeader(world.category, world.name, world.note);
    const details = document.createElement('div'); details.className = 'empty-note'; details.textContent = 'A small social-world sketch with ' + world.count + (world.count === 1 ? ' local explorer.' : ' local explorers.') + ' Browse another card to travel, greet a character, or try a party interaction.'; content.append(details);
    const action = document.createElement('button'); action.type = 'button'; action.className = 'modal-action'; action.dataset.action = 'next-world'; action.textContent = 'Visit another world'; content.append(action); openModal();
  }
  function showCards() {
    const content = modalHeader('TABLE GAME · LOCAL PRACTICE', 'A hand of cards', 'Take a quick practice turn with the robot and friends. This is a small local interaction, not an online match.');
    const result = document.createElement('div'); result.className = 'card-draw'; result.id = 'card-draw'; result.innerHTML = '<div><strong>🂠</strong><small>Ready when you are</small></div>'; content.append(result);
    const draw = document.createElement('button'); draw.type = 'button'; draw.className = 'modal-action'; draw.dataset.action = 'draw-card'; draw.textContent = 'Draw a card'; content.append(draw); openModal();
  }
  function useAction(action, trigger) {
    if (action === 'close-modal') { closeModal(); return; }
    if (action === 'open-avatar') { showAvatars(); return; }
    if (action === 'random-world' || action === 'next-world') {
      const worlds = allWorlds(); const current = worlds.findIndex(world => world.id === state.world); const next = action === 'random-world' ? worlds[(current + 1 + Math.floor(Math.random() * Math.max(1, worlds.length - 1))) % worlds.length] : worlds[(current + 1) % worlds.length];
      closeModal(); visitWorld(next.id); return;
    }
    if (action === 'refresh') { rotation = (rotation + 1) % allWorlds().length; renderWorldList(); toast('The world shelf has been shuffled.'); return; }
    if (action === 'wave') { wave(); return; }
    if (action === 'emote') { toast(state.name + ' sends a little sparkle. ✦'); wave(); return; }
    if (action === 'cards') { showCards(); return; }
    if (action === 'world-details') { showDetails(); return; }
    if (action === 'create-world') {
      const input = $('#new-world-name'); const name = input.value.trim(); if (!name) { input.focus(); toast('Give your world a name first.'); return; }
      const theme = $('#new-world-theme').value; const kind = theme === 'kitchen' || theme === 'arcade' ? 'game' : 'hangout';
      const id = 'local-' + Date.now().toString(36); state.created.push({ id, name, theme, kind }); state.world = id; state.x = 50; state.y = 69; save(); closeModal(); renderWorld(); toast('Your local world card is ready.'); return;
    }
    if (action === 'choose-avatar') {
      state.avatar = trigger.dataset.id; $$('.modal-option[data-action="choose-avatar"]').forEach(button => button.classList.toggle('selected', button.dataset.id === state.avatar)); return;
    }
    if (action === 'save-avatar') {
      const input = $('#avatar-name-input'); const name = input.value.trim(); if (!name) { input.focus(); toast('Add a display name first.'); return; }
      state.name = name.slice(0, 24); save(); closeModal(); renderWorld(); toast('Avatar updated for this local session.'); return;
    }
    if (action === 'join-group') {
      const id = trigger.dataset.id; state.joined = state.joined.includes(id) ? state.joined.filter(value => value !== id) : [...state.joined, id]; save(); showGroups(); toast(state.joined.includes(id) ? 'Group joined in this browser.' : 'Group left.'); return;
    }
    if (action === 'hello') { const person = PEOPLE.find(item => item.name === trigger.dataset.id); if (person) toast(person.name + ' says: “' + person.bio + '”'); return; }
    if (action === 'draw-card') {
      cardDraws += 1; const cards = [{ face: 'A♠', line: 'Ace of Lanterns · a lucky start' }, { face: 'Q♣', line: 'Queen of Stars · a bright hand' }, { face: '✦', line: 'Wild Wanderer · play anywhere' }, { face: 'J♦', line: 'Jack of Moons · your turn to lead' }];
      const card = cards[(cardDraws - 1) % cards.length]; $('#card-draw').innerHTML = '<div><strong>' + card.face + '</strong><small>' + card.line + '</small></div>'; return;
    }
  }
  function wave() { const player = $('#player'); player.classList.remove('waving'); void player.offsetWidth; player.classList.add('waving'); setTimeout(() => player.classList.remove('waving'), 1200); }
  function move(dx, dy) {
    state.x = clamp(state.x + dx, 13, 87, 50); state.y = clamp(state.y + dy, 50, 81, 69); $('#player').style.left = state.x + '%'; $('#player').style.top = state.y + '%'; save();
  }
  function greetNearest() { const world = currentWorld(); toast(world.people[0] + ' waves back. Try a world card to meet someone new.'); wave(); }
  document.addEventListener('click', event => {
    const actionTarget = event.target.closest('[data-action]'); if (actionTarget) { useAction(actionTarget.dataset.action, actionTarget); return; }
    const viewTarget = event.target.closest('[data-view], [data-view-jump]'); if (!viewTarget) return;
    const view = viewTarget.dataset.view || viewTarget.dataset.viewJump;
    $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === view));
    if (view === 'worlds') { closeModal(); return; }
    if (view === 'people') showPeople(); else if (view === 'avatars') showAvatars(); else if (view === 'groups') showGroups(); else if (view === 'create') showCreate();
  });
  $$('.stage-person').forEach(person => person.querySelector('.person-avatar').addEventListener('click', () => {
    const name = person.querySelector('.person-avatar').dataset.person; const profile = PEOPLE.find(item => item.name === name);
    const content = modalHeader('A FRIENDLY HELLO', 'Meet ' + name, profile ? profile.bio : 'A local explorer is happy to share this world with you.');
    const action = document.createElement('button'); action.type = 'button'; action.className = 'modal-action'; action.dataset.action = 'hello'; action.dataset.id = name; action.textContent = 'Say hello'; content.append(action); openModal();
  }));
  $('#world-search').addEventListener('input', renderWorldList);
  $$('.filter-chip').forEach(button => button.addEventListener('click', () => {
    currentFilter = button.dataset.filter; $$('.filter-chip').forEach(item => item.classList.toggle('selected', item === button)); renderWorldList();
  }));
  $('#modal').addEventListener('click', event => { if (event.target === $('#modal')) closeModal(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeModal(); return; }
    if ($('#modal').hidden && !event.target.matches('input,textarea,select')) {
      const key = event.key.toLowerCase();
      if (key === 'w' || event.key === 'ArrowUp') { event.preventDefault(); move(0, -4); }
      else if (key === 's' || event.key === 'ArrowDown') { event.preventDefault(); move(0, 4); }
      else if (key === 'a' || event.key === 'ArrowLeft') { event.preventDefault(); move(-4, 0); }
      else if (key === 'd' || event.key === 'ArrowRight') { event.preventDefault(); move(4, 0); }
      else if (event.code === 'Space') { event.preventDefault(); wave(); }
      else if (key === 'e') greetNearest();
      else if (key === '/') { event.preventDefault(); $('#world-search').focus(); }
    }
  });
  renderWorld();
})();
