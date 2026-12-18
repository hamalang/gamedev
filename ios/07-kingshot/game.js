(() => {
  const SAVE_KEY = 'ashenvale-save-v1';
  const seed = {
    resources: { food: 420, wood: 310, stone: 170, coins: 80 }, population: 16,
    roles: { workers: 4, hunters: 4, chefs: 2, medics: 0 }, health: 91, morale: 82,
    sick: 1, hallLevel: 1, law: 'plenty', guards: 2,
    heroes: [
      { name: 'Rowan', title: 'Pathfinder', icon: '➶', kind: 'archer', power: 34, level: 1, selected: true, trait: 'Finds safer trails for gathering parties.' },
      { name: 'Mira', title: 'Field healer', icon: '✚', kind: 'healer', power: 32, level: 1, selected: true, trait: 'Keeps a weary squad on its feet.' },
      { name: 'Bram', title: 'Shieldbearer', icon: '♜', kind: 'guard', power: 30, level: 1, selected: true, trait: 'Stands firm when the settlement is threatened.' }
    ], cacheClaimed: false, upgradeUntil: 0, upgradeStarted: 0,
    expeditionUntil: 0, defenseUntil: 0, lastTick: Date.now(), lastSave: 0
  };
  const laws = {
    plenty: { name: 'Law of Plenty', description: 'Hunters gather extra rations for the town.', effect: 'Hunter output +20%' },
    rest: { name: 'Law of Rest', description: 'A gentler pace gives the settlement room to recover.', effect: 'Morale recovers faster' },
    muster: { name: 'Law of Muster', description: 'The watch is ready when danger approaches.', effect: 'Squad power +10%' }
  };
  let toastTimer;
  const $ = (id) => document.getElementById(id);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  let state = loadState();
  const assigned = () => Object.values(state.roles).reduce((a, b) => a + b, 0);
  const cap = () => 20 + (state.hallLevel - 1) * 5;
  const squad = () => state.heroes.filter((h) => h.selected);
  const power = () => Math.round((squad().reduce((n, h) => n + h.power + (h.level - 1) * 6, 0) + state.guards * 12) * (state.law === 'muster' ? 1.1 : 1));
  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return structuredClone(seed);
      const s = { ...structuredClone(seed), ...saved };
      s.resources = { ...seed.resources, ...(saved.resources || {}) };
      s.roles = { ...seed.roles, ...(saved.roles || {}) };
      s.heroes = Array.isArray(saved.heroes) ? saved.heroes.slice(0, 6) : structuredClone(seed.heroes);
      s.law = laws[saved.law] ? saved.law : 'plenty';
      Object.keys(seed.resources).forEach((k) => { s.resources[k] = Math.max(0, Number(s.resources[k]) || 0); });
      Object.keys(seed.roles).forEach((k) => { s.roles[k] = Math.max(0, Math.floor(Number(s.roles[k]) || 0)); });
      s.population = clamp(Math.floor(Number(s.population) || 16), 1, 100);
      s.health = clamp(Number(s.health) || 91, 0, 100);
      s.morale = clamp(Number(s.morale) || 82, 0, 100);
      s.sick = clamp(Math.floor(Number(s.sick) || 0), 0, s.population);
      s.hallLevel = clamp(Math.floor(Number(s.hallLevel) || 1), 1, 20);
      s.guards = Math.max(0, Math.floor(Number(s.guards) || 0));
      s.lastTick = Number(s.lastTick) || Date.now();
      ['upgradeUntil', 'upgradeStarted', 'expeditionUntil', 'defenseUntil'].forEach((k) => { s[k] = Number(s[k]) || 0; });
      return s;
    } catch (_) { return structuredClone(seed); }
  }
  function save() {
    state.lastTick = Date.now(); state.lastSave = state.lastTick;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) { /* Storage is optional. */ }
  }
  function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function toast(message) {
    $('toast').textContent = message; $('toast').classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2400);
  }
  function meter(id, value) { $(id).style.width = clamp(value, 0, 100) + '%'; }
  function left(until) { return Math.max(0, Math.ceil((until - Date.now()) / 1000)); }
  function renderHeroes() {
    $('hero-roster').innerHTML = state.heroes.map((h, i) =>
      '<article class="hero-card"><div class="hero-portrait ' + esc(h.kind) + '">' + esc(h.icon) + '</div>' +
      '<div class="hero-copy"><small>' + esc(h.title) + '</small><b>' + esc(h.name) + '</b><p>' + esc(h.trait) + '</p>' +
      '<div class="hero-stats"><span>⚔ ' + (h.power + (h.level - 1) * 6) + ' power</span><span>✦ Lv. ' + h.level + '</span></div></div>' +
      '<button class="hero-toggle ' + (h.selected ? 'selected' : '') + '" data-hero="' + i + '" ' + (!h.selected && squad().length >= 3 ? 'disabled' : '') + '>' + (h.selected ? 'In squad' : 'Add') + '</button></article>'
    ).join('');
  }
  function render() {
    ['food', 'wood', 'stone', 'coins'].forEach((k) => { $(k).textContent = fmt(state.resources[k]); });
    $('population').textContent = state.population;
    $('population').parentElement.lastChild.textContent = '/' + cap();
    $('day-number').textContent = String(state.hallLevel).padStart(2, '0');
    Object.keys(state.roles).forEach((k) => { $(k + '-count').textContent = state.roles[k]; });
    $('assigned-count').textContent = assigned(); $('idle-count').textContent = Math.max(0, state.population - assigned());
    $('health-value').textContent = Math.round(state.health) + '%'; $('morale-value').textContent = Math.round(state.morale) + '%';
    $('health-label').textContent = state.health > 79 ? 'Strong' : state.health > 54 ? 'Recovering' : 'Poor';
    $('morale-label').textContent = state.morale > 75 ? 'Hopeful' : state.morale > 50 ? 'Steady' : 'Uneasy';
    $('clinic-capacity').textContent = 4 + Math.floor(state.roles.medics / 2);
    $('sick-status').textContent = state.sick ? '✚ ' + state.sick + ' recovering' : '✚ No one ill';
    meter('health-meter', state.health); meter('morale-meter', state.morale);
    document.querySelectorAll('[data-role]').forEach((b) => { b.disabled = Number(b.dataset.delta) < 0 ? state.roles[b.dataset.role] <= 0 : assigned() >= state.population; });
    $('hall-level').textContent = state.hallLevel;
    const woodCost = 90 + (state.hallLevel - 1) * 60, stoneCost = 45 + (state.hallLevel - 1) * 30;
    $('upgrade-cost').textContent = fmt(woodCost) + ' wood · ' + fmt(stoneCost) + ' stone';
    const upgrading = state.upgradeUntil > Date.now();
    $('upgrade-hall').disabled = upgrading || state.resources.wood < woodCost || state.resources.stone < stoneCost;
    if (upgrading) {
      $('hall-progress').textContent = 'Building · ' + left(state.upgradeUntil) + ' sec';
      meter('hall-progress-bar', 100 * (1 - (state.upgradeUntil - Date.now()) / Math.max(1, state.upgradeUntil - state.upgradeStarted)));
      $('upgrade-hall').querySelector('b').textContent = 'Building';
    } else { $('hall-progress').textContent = 'Ready to improve'; meter('hall-progress-bar', 0); $('upgrade-hall').querySelector('b').textContent = 'Improve'; }
    $('law-name').textContent = laws[state.law].name; $('law-description').textContent = laws[state.law].description;
    $('power-value').textContent = fmt(power()); $('exp-force').textContent = fmt(power()); renderHeroes();
    const away = state.expeditionUntil > Date.now();
    $('expedition-timer').textContent = away ? left(state.expeditionUntil) + ' SEC' : 'READY';
    $('send-expedition').disabled = away;
    $('send-expedition').innerHTML = away ? 'Party is away <span>⌛</span>' : 'Send expedition <span>➜</span>';
    $('expedition-copy').textContent = away ? 'Your party is searching Whisperwood for supplies.' : 'Send a small team to bring back food and timber for the settlement.';
    const watch = state.defenseUntil > Date.now(); $('defend-town').disabled = watch;
    $('defend-town').innerHTML = watch ? 'Watch ready in ' + left(state.defenseUntil) + ' sec <span>⌛</span>' : 'Prepare the watch <span>➜</span>';
    $('claim-cache').disabled = state.cacheClaimed;
    $('claim-cache').innerHTML = state.cacheClaimed ? 'Claimed<br><b>Welcome, Governor</b>' : 'Collect<br><b>+ supplies</b>';
    $('quest-title').textContent = state.hallLevel > 1 ? 'The town hall is rising again' : 'Gather supplies for the town hall';
    $('quest-progress').textContent = state.hallLevel > 1 ? 'Your settlement has room to grow.' : 'Improve the town hall to raise the settlement cap.';
    $('train-troops').disabled = state.resources.food < 40;
    $('train-troops').innerHTML = 'Train guards <small>40 rations · ' + state.guards + ' trained</small>';
    $('recruit-hero').disabled = state.resources.coins < 35 || state.heroes.length >= 6;
  }
  function accrue(now) {
    const elapsed = clamp((now - (state.lastTick || now)) / 1000, 0, 21600);
    state.lastTick = now;
    if (elapsed > 0) {
      const m = elapsed / 60;
      state.resources.wood += state.roles.workers * 8 * m;
      state.resources.food += state.roles.hunters * 6 * (state.law === 'plenty' ? 1.2 : 1) * m - state.population * .35 * m;
      state.health = clamp(state.health + state.roles.medics * .12 * m - (state.resources.food < 5 ? .18 * m : 0), 0, 100);
      state.morale = clamp(state.morale + (state.roles.chefs * .11 + (state.law === 'rest' ? .18 : 0)) * m - (state.resources.food < 5 ? .2 * m : 0), 0, 100);
      Object.keys(state.resources).forEach((k) => { state.resources[k] = clamp(state.resources[k], 0, 999999); });
    }
    if (state.upgradeUntil && now >= state.upgradeUntil) {
      state.upgradeUntil = 0; state.upgradeStarted = 0; state.hallLevel = Math.min(20, state.hallLevel + 1);
      toast('Town Hall improved to level ' + state.hallLevel + '. Settlement capacity increased.'); save();
    }
    if (state.expeditionUntil && now >= state.expeditionUntil) {
      state.expeditionUntil = 0; const bonus = power() >= 140 ? 1.25 : 1;
      state.resources.food += Math.round(60 * bonus); state.resources.wood += Math.round(42 * bonus); state.resources.stone += Math.round(24 * bonus);
      state.morale = clamp(state.morale + 3, 0, 100); toast('Whisperwood party returned with rations, timber, and stone.'); save();
    }
    if (!state.lastSave || now - state.lastSave > 5000) save();
  }
  function modal(html) { $('dialog-content').innerHTML = html; $('modal-shade').hidden = false; $('dialog-close').focus(); }
  function closeModal() { $('modal-shade').hidden = true; }
  function healthModal() {
    modal('<p class="eyebrow">SETTLEMENT CARE</p><h2>Health report</h2><p>Medics restore health over time. Treatment costs 25 rations and steadies the settlement.</p>' +
      '<div class="dialog-stat"><span>Settlement health</span><b>' + Math.round(state.health) + '%</b></div><div class="dialog-stat"><span>People recovering</span><b>' + state.sick + '</b></div><div class="dialog-stat"><span>Care team assigned</span><b>' + state.roles.medics + '</b></div>' +
      '<button class="dialog-action" data-action="treat" ' + (state.resources.food < 25 ? 'disabled' : '') + '>' + (state.sick ? 'Treat one survivor' : 'Restore health') + ' · 25 rations</button><button class="dialog-action secondary" data-action="assign-medic">Assign one person to care</button>');
  }
  function lawsModal() {
    let html = '<p class="eyebrow">GOVERNANCE</p><h2>Choose a decree</h2><p>One active law guides how Ashenvale spends its effort. Choose again whenever the settlement needs a different focus.</p>';
    Object.keys(laws).forEach((key) => { const law = laws[key]; html += '<button class="law-option ' + (state.law === key ? 'chosen' : '') + '" data-law-choice="' + key + '"><span><b>' + law.name + '</b><small>' + law.description + '</small></span><span>' + (state.law === key ? 'ACTIVE' : law.effect) + '</span></button>'; });
    modal(html);
  }
  function roleChange(role, delta) {
    if (!(role in state.roles)) return;
    if (delta > 0 && assigned() >= state.population) return toast('Everyone already has an assignment.');
    if (delta < 0 && state.roles[role] <= 0) return;
    state.roles[role] = Math.max(0, state.roles[role] + delta); render(); save();
    const names = { workers: 'worker', hunters: 'hunter', chefs: 'chef', medics: 'care team member' };
    toast((delta > 0 ? 'Assigned one ' : 'Unassigned one ') + names[role] + '.');
  }
  function upgrade() {
    const wc = 90 + (state.hallLevel - 1) * 60, sc = 45 + (state.hallLevel - 1) * 30;
    if (state.resources.wood < wc || state.resources.stone < sc) return toast('Gather more timber and stone before improving the hall.');
    state.resources.wood -= wc; state.resources.stone -= sc; state.upgradeStarted = Date.now(); state.upgradeUntil = state.upgradeStarted + 8000;
    save(); render(); toast('Town Hall work has begun.');
  }
  function expedition() { if (state.expeditionUntil > Date.now()) return; state.expeditionUntil = Date.now() + 10000; save(); render(); toast('The party has left for Whisperwood.'); }
  function defend() {
    if (state.defenseUntil > Date.now()) return;
    state.defenseUntil = Date.now() + 12000;
    if (power() >= 115) { state.resources.wood += 35; state.resources.stone += 18; state.morale = clamp(state.morale + 4, 0, 100); toast('The watch held. Settlers recovered timber and stone near Old Watch.'); }
    else { state.health = clamp(state.health - 5, 0, 100); state.morale = clamp(state.morale - 4, 0, 100); toast('The watch needs a stronger squad. Some settlers are shaken.'); }
    render(); save();
  }
  function recruit() {
    if (state.heroes.length >= 6) return toast('Your roster is full.');
    if (state.resources.coins < 35) return toast('You need 35 crowns to welcome a hero.');
    const options = [
      { name: 'Tamsin', title: 'Woodland scout', icon: '♣', kind: 'archer', power: 27, trait: 'Knows the quiet paths through the woods.' },
      { name: 'Oren', title: 'Stonewright', icon: '⚒', kind: 'guard', power: 29, trait: 'Keeps the watchtower and walls in repair.' },
      { name: 'Lysa', title: 'Field medic', icon: '✚', kind: 'healer', power: 25, trait: 'Carries bandages and bright stories alike.' }
    ];
    const h = options[(state.heroes.length - 3) % options.length];
    state.resources.coins -= 35; state.heroes.push({ ...h, level: 1, selected: false });
    render(); save(); toast(h.name + ', ' + h.title.toLowerCase() + ', joined Ashenvale.');
  }
  function train() { if (state.resources.food < 40) return toast('Gather more rations before training guards.'); state.resources.food -= 40; state.guards += 1; render(); save(); toast('A new guard has joined the town watch.'); }
  function treat() {
    if (state.resources.food < 25) return toast('Gather 25 rations to provide treatment.');
    state.resources.food -= 25; if (state.sick > 0) state.sick -= 1; state.health = clamp(state.health + 8, 0, 100);
    render(); save(); healthModal(); toast('Care delivered. The settlement is feeling stronger.');
  }
  function alliance() {
    modal('<p class="eyebrow">ALLIANCE BOARD · LOCAL DEMO</p><h2>Neighbors stand together</h2><p>In Kingshot, alliances let governors coordinate help, defense, and common goals. This prototype keeps the board informational: it has no network, matchmaking, or other players.</p>' +
      '<div class="dialog-stat"><span>Nearby settlement</span><b>Willowmere · Friendly</b></div><div class="dialog-stat"><span>Shared objective</span><b>Restore the old watch</b></div><div class="dialog-stat"><span>Alliance help</span><b>Not connected in this demo</b></div><button class="dialog-action" data-action="alliance-toast">Post a greeting</button>');
  }
  function click(event) {
    const b = event.target.closest('button'); if (!b) return;
    if (b.matches('.nav-tab')) {
      document.querySelectorAll('.nav-tab').forEach((tab) => tab.classList.toggle('active', tab === b));
      document.querySelectorAll('.screen').forEach((screen) => { screen.hidden = screen.id !== b.dataset.view; });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (b.dataset.role) roleChange(b.dataset.role, Number(b.dataset.delta));
    else if (b.dataset.collect) {
      const k = b.dataset.collect;
      if (k === 'wood') { state.resources.wood += 18; toast('Lumber camp delivered 18 timber.'); }
      else if (k === 'food') { state.resources.food += 15; toast('Hunters brought 15 rations.'); }
      else { state.health = clamp(state.health + 4, 0, 100); if (state.sick) state.sick--; toast('The field clinic restored 4 health.'); }
      render(); save();
    } else if (b.id === 'upgrade-hall') upgrade();
    else if (b.id === 'claim-cache') { if (state.cacheClaimed) return; state.cacheClaimed = true; state.resources.food += 55; state.resources.wood += 35; state.resources.stone += 20; render(); save(); toast('Governor’s cache collected: +55 rations, +35 timber, +20 stone.'); }
    else if (b.id === 'change-law' || b.id === 'laws-info') lawsModal();
    else if (b.id === 'health-button') healthModal();
    else if (b.id === 'profile') modal('<p class="eyebrow">GOVERNOR PROFILE</p><h2>Governor of Ashenvale</h2><p>Your settlement is saved on this device. Reopen this page here to continue the same campaign.</p><div class="dialog-stat"><span>Town Hall</span><b>Level ' + state.hallLevel + '</b></div><div class="dialog-stat"><span>People</span><b>' + state.population + ' / ' + cap() + '</b></div><div class="dialog-stat"><span>Squad power</span><b>' + fmt(power()) + '</b></div><button class="dialog-action secondary" data-action="close">Continue governing</button>');
    else if (b.id === 'people-button') modal('<p class="eyebrow">ASHENVALE</p><h2>Your people</h2><p>' + assigned() + ' survivors have work assignments. ' + (state.population - assigned()) + ' are available to help where they are needed.</p><div class="dialog-stat"><span>Population</span><b>' + state.population + ' / ' + cap() + '</b></div><div class="dialog-stat"><span>Health · morale</span><b>' + Math.round(state.health) + '% · ' + Math.round(state.morale) + '%</b></div><button class="dialog-action" data-action="health">Open health report</button>');
    else if (b.id === 'train-troops') train();
    else if (b.id === 'recruit-hero') recruit();
    else if (b.id === 'send-expedition') expedition();
    else if (b.id === 'defend-town') defend();
    else if (b.id === 'alliance-button') alliance();
    else if (b.id === 'dialog-close' || b.dataset.action === 'close') closeModal();
    else if (b.dataset.lawChoice) { state.law = b.dataset.lawChoice; render(); save(); lawsModal(); toast(laws[state.law].name + ' is now in effect.'); }
    else if (b.dataset.hero !== undefined) {
      const h = state.heroes[Number(b.dataset.hero)]; if (!h) return;
      if (!h.selected && squad().length >= 3) return toast('A squad can take up to three heroes.');
      h.selected = !h.selected; render(); save(); toast(h.selected ? h.name + ' joined the squad.' : h.name + ' left the squad.');
    } else if (b.dataset.action === 'treat') treat();
    else if (b.dataset.action === 'assign-medic') { if (assigned() >= state.population) return toast('Unassign someone from another role first.'); state.roles.medics++; render(); save(); healthModal(); toast('One survivor joined the care team.'); }
    else if (b.dataset.action === 'health') healthModal();
    else if (b.dataset.action === 'alliance-toast') toast('Your greeting is ready for the local demo board.');
  }
  document.addEventListener('click', click);
  $('modal-shade').addEventListener('click', (e) => { if (e.target === $('modal-shade')) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('modal-shade').hidden) closeModal(); });
  window.addEventListener('beforeunload', save);
  accrue(Date.now()); render(); setInterval(() => { accrue(Date.now()); render(); }, 1000);
})();
