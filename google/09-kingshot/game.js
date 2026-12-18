(function () {
  'use strict';
  var KEY = 'kingshot-google-prototype-v1';
  var laws = {
    plenty: { name: 'Law of Plenty', copy: 'Hunters bring extra rations to the county.', food: 1.25, morale: 0 },
    muster: { name: 'Emergency Muster', copy: 'The watch grows stronger, but the people tire.', food: 0.9, morale: -0.12 },
    rest: { name: 'Rest for the Weary', copy: 'A quiet town restores health and morale.', food: 0.95, morale: 0.15 }
  };
  function fresh() { return { day: 1, food: 420, wood: 310, stone: 170, coins: 80, population: 16, capacity: 20, workers: 4, hunters: 4, chefs: 2, medics: 0, health: 91, morale: 82, hall: 1, law: 'plenty', hallTimer: 0, expedition: 0, expeditionDone: 0, troops: 2, patrols: 0, tech: 0, heroes: [{id:'arden',name:'Arden',role:'Ranger',icon:'➶',power:54,selected:true},{id:'mara',name:'Mara',role:'Warden',icon:'♜',power:42,selected:true},{id:'orla',name:'Orla',role:'Medic',icon:'✚',power:24,selected:true}], lastSave: Date.now() }; }
  var state = load(); var toastTimer;
  function load() { try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.heroes) { var base = fresh(); Object.keys(saved).forEach(function (key) { base[key] = saved[key]; }); base.lastSave = Date.now(); return base; } } catch (e) {} return fresh(); }
  function save() { state.lastSave = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function fmt(v) { return Math.max(0, Math.floor(v)).toLocaleString('en-US'); }
  function node(id) { return document.getElementById(id); }
  function text(id, value) { var el = node(id); if (el) el.textContent = value; }
  function assigned() { return state.workers + state.hunters + state.chefs + state.medics; }
  function squad() { return state.heroes.filter(function (hero) { return hero.selected; }); }
  function power() { return squad().reduce(function (sum, hero) { return sum + hero.power; }, 0) + state.troops * 8 + state.tech * 10; }
  function toast(message) { var el = node('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600); }
  function render() {
    text('day', String(state.day).padStart(2, '0')); text('food', fmt(state.food)); text('wood', fmt(state.wood)); text('stone', fmt(state.stone)); text('coins', fmt(state.coins)); text('population', state.population); text('capacity', state.capacity);
    ['workers','hunters','chefs','medics'].forEach(function (role) { text(role, state[role]); });
    text('health-value', Math.round(state.health) + '%'); text('morale-value', Math.round(state.morale) + '%');
    node('health-meter').style.width = clamp(state.health,0,100) + '%'; node('morale-meter').style.width = clamp(state.morale,0,100) + '%';
    text('hall-level-label', 'LEVEL ' + state.hall); text('power', power()); text('exp-power', power());
    text('status', state.morale < 45 ? 'LOW MORALE' : state.health < 55 ? 'CLINIC NEEDED' : 'CLEAR SKIES'); text('clock', state.day % 2 ? 'DAYLIGHT' : 'DUSK WATCH');
    var law = laws[state.law]; text('law-name', law.name); text('law-copy', law.copy);
    text('hall-status', state.hallTimer > 0 ? 'Improving… ' + Math.ceil(state.hallTimer / 1000) + ' sec' : 'Ready to improve · ' + (90 + state.hall * 35) + ' timber · ' + (45 + state.hall * 20) + ' stone');
    text('quest-copy', state.hallTimer > 0 ? 'The town hall is taking shape. Keep the crew supplied.' : 'Collect supplies and prepare the next patrol.');
    node('hall-progress').style.width = state.hallTimer > 0 ? ((1 - state.hallTimer / 8000) * 100) + '%' : '0%';
    node('upgrade').disabled = state.hallTimer > 0 || state.wood < 90 + state.hall * 35 || state.stone < 45 + state.hall * 20;
    document.querySelectorAll('[data-role]').forEach(function (button) { button.disabled = Number(button.dataset.delta) < 0 ? state[button.dataset.role] <= 0 : assigned() >= state.population; });
    renderHeroes(); renderFrontier();
  }
  function renderHeroes() { var list = node('hero-list'); list.innerHTML = state.heroes.map(function (hero) { return '<article class="hero-card ' + (hero.selected ? 'selected' : '') + '"><div class="portrait">' + hero.icon + '</div><b>' + hero.name + '</b><small>' + hero.role + ' · ' + hero.power + ' base power</small><button data-hero="' + hero.id + '">' + (hero.selected ? 'IN SQUAD' : 'ADD TO SQUAD') + '</button></article>'; }).join(''); list.querySelectorAll('[data-hero]').forEach(function (button) { button.addEventListener('click', function () { toggleHero(button.dataset.hero); }); }); }
  function renderFrontier() { var button = node('expedition'); button.disabled = state.expedition > 0; button.innerHTML = state.expedition > 0 ? 'Expedition out<br><small>' + Math.ceil(state.expedition / 1000) + ' sec</small>' : 'Send expedition<br><small>READY</small>'; text('defense-copy', state.patrols ? 'The watch is ready. ' + state.patrols + ' patrols have been resolved.' : 'A small band is testing the road. Prepare the watch before nightfall.'); text('threat-pill', state.patrols ? 'WATCH READY' : 'PATROL NEARBY'); }
  function changeRole(role, delta) { if (delta > 0 && assigned() >= state.population) return toast('No unassigned survivor is available.'); if (delta < 0 && state[role] <= 0) return; state[role] += delta; if (role === 'chefs') state.morale = clamp(state.morale + delta * 1.5, 0, 100); save(); render(); }
  function collect() { state.food += 25 + state.hunters * 3; state.wood += 20 + state.workers * 4; state.stone += 8; state.coins += 3; save(); render(); toast('The crew returned with supplies.'); }
  function upgrade() { var wc = 90 + state.hall * 35; var sc = 45 + state.hall * 20; if (state.hallTimer > 0) return toast('The builders are already working.'); if (state.wood < wc || state.stone < sc) return toast('The storehouse needs more timber and stone.'); state.wood -= wc; state.stone -= sc; state.hallTimer = 8000; save(); render(); toast('Town hall improvement started.'); }
  function recruit() { if (state.coins < 35) return toast('The recruiter needs 35 crowns.'); var picks = [['Bryn','Scout','✦',31],['Cora','Engineer','⚒',38],['Darin','Shieldbearer','⬟',46]]; var pick = picks[(state.heroes.length - 3) % picks.length]; state.coins -= 35; state.heroes.push({id:'hero-' + Date.now(),name:pick[0],role:pick[1],icon:pick[2],power:pick[3],selected:false}); save(); render(); toast(pick[0] + ' answered the county call.'); }
  function toggleHero(id) { var hero = state.heroes.find(function (item) { return item.id === id; }); if (!hero) return; if (hero.selected && squad().length <= 1) return toast('Keep one hero in the squad.'); hero.selected = !hero.selected; save(); render(); toast(hero.name + (hero.selected ? ' joined the squad.' : ' is resting.')); }
  function train() { if (state.food < 40) return toast('The guards need 40 rations for drills.'); state.food -= 40; state.troops += 1; state.heroes.forEach(function (hero) { hero.power += hero.selected ? 2 : 1; }); save(); render(); toast('Guard training increased squad power.'); }
  function expedition() { if (state.expedition > 0) return; state.expedition = 8000; save(); render(); toast('The gathering party left by the old road.'); }
  function defend() { var p = power(); state.patrols += 1; state.health = clamp(state.health + (p >= 100 ? 2 : -7), 0, 100); state.morale = clamp(state.morale + (p >= 100 ? 3 : -4), 0, 100); if (p >= 100) state.coins += 5; save(); render(); toast(p >= 160 ? 'The watch scattered the rebels.' : p >= 100 ? 'The watch held the road.' : 'The patrol slipped past the wall.'); }
  function openModal(title, html, choices) { text('modal-title', title); var body = node('modal-body'); body.innerHTML = html; (choices || []).forEach(function (choice) { var button = document.createElement('button'); button.className = 'choice'; button.innerHTML = '<b>' + choice.name + '</b><small>' + choice.copy + '</small>'; button.addEventListener('click', function () { choice.run(); closeModal(); }); body.appendChild(button); }); node('modal-backdrop').hidden = false; }
  function closeModal() { node('modal-backdrop').hidden = true; }
  node('collect').addEventListener('click', collect); node('upgrade').addEventListener('click', upgrade); node('recruit').addEventListener('click', recruit); node('train').addEventListener('click', train); node('expedition').addEventListener('click', expedition); node('defend').addEventListener('click', defend);
  node('alliance').addEventListener('click', function () { state.food += 18; state.wood += 14; state.morale = clamp(state.morale + 4, 0, 100); save(); render(); toast('A neighboring alliance sent a supply crate.'); });
  document.querySelectorAll('[data-role]').forEach(function (button) { button.addEventListener('click', function () { changeRole(button.dataset.role, Number(button.dataset.delta)); }); });
  document.querySelectorAll('.nav').forEach(function (button) { button.addEventListener('click', function () { document.querySelectorAll('.view').forEach(function (view) { view.classList.toggle('hidden', view.id !== button.dataset.view); }); document.querySelectorAll('.nav').forEach(function (nav) { nav.classList.toggle('active', nav === button); }); }); });
  node('health').addEventListener('click', function () { openModal('County health report', '<p>' + state.medics + ' medics are assigned to the clinic. Health is ' + Math.round(state.health) + '% and morale is ' + Math.round(state.morale) + '%.</p>'); });
  node('profile').addEventListener('click', function () { openModal('Governor profile', '<p>Day ' + state.day + ' · Town Hall ' + state.hall + ' · ' + state.heroes.length + ' heroes recruited · ' + state.expeditionDone + ' expeditions returned.</p>'); });
  node('help').addEventListener('click', function () { openModal('How to play', '<p>Assign survivors, collect supplies, improve the Town Hall, choose a law, train heroes, and send expeditions. Timers are short so every system can be explored locally.</p>'); });
  function lawChooser() { openModal('Choose a law', '<p>These are demonstration rules. The store evidence confirms governance systems but does not publish live production values.</p>', Object.keys(laws).map(function (id) { return { name: laws[id].name, copy: laws[id].copy, run: function () { state.law = id; save(); render(); toast(laws[id].name + ' is now in force.'); } }; })); }
  node('laws').addEventListener('click', lawChooser); node('change-law').addEventListener('click', lawChooser); node('modal-close').addEventListener('click', closeModal); node('modal-backdrop').addEventListener('click', function (event) { if (event.target === event.currentTarget) closeModal(); });
  function tick() { if (state.hallTimer > 0) { state.hallTimer = Math.max(0, state.hallTimer - 1000); if (state.hallTimer === 0) { state.hall += 1; state.capacity += 4; state.morale = clamp(state.morale + 5, 0, 100); toast('Town hall is now level ' + state.hall + '.'); } } if (state.expedition > 0) { state.expedition = Math.max(0, state.expedition - 1000); if (state.expedition === 0) { state.expeditionDone += 1; state.wood += 40 + state.workers * 3; state.food += 28 + state.hunters * 2; state.stone += 16; state.coins += 8; toast('The expedition returned with a useful haul.'); } } state.food = Math.max(0, state.food - state.population * 0.035); state.wood += state.workers * 0.12; state.food += state.hunters * 0.14 * laws[state.law].food; state.morale = clamp(state.morale + state.chefs * 0.025 + laws[state.law].morale, 0, 100); state.health = clamp(state.health + state.medics * 0.03, 0, 100); save(); render(); }
  render(); setInterval(tick, 1000);
}());
