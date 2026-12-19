(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const storeKey = 'last-war-shelter-command-v1';
  const duration = 30;
  const names = { command: 'Command Post', farm: 'Ration Garden', generator: 'Generator', barracks: 'Training Yard' };
  const costs = { command: { alloy: 40, food: 30 }, farm: { alloy: 25, fuel: 15 }, generator: { alloy: 30, food: 10 }, barracks: { alloy: 35, fuel: 20 } };
  const glyphs = { food: '▤', fuel: '⌁', alloy: '⬡', intel: '⌖' };
  const heroes = [
    { id: 'mara', name: 'Mara Ward', short: 'Mara', initials: 'MW', branch: 'Vanguard', skill: 'Field barrier', cost: 0, detail: 'Start patrols with 20 extra HP, plus 5 per training level above one.' },
    { id: 'ivan', name: 'Ivan Cole', short: 'Ivan', initials: 'IC', branch: 'Strike', skill: 'Quick burst', cost: 5, detail: 'Fire faster: reduce the shot interval by 0.04 seconds per training level.' },
    { id: 'sol', name: 'Sol Reed', short: 'Sol', initials: 'SR', branch: 'Support', skill: 'Supply finder', cost: 8, detail: 'Recover 12 extra rations on a full patrol, plus 4 per training level above one.' },
  ];
  const state = { day: 1, food: 90, fuel: 36, alloy: 60, intel: 5, buildings: { command: 1, farm: 1, generator: 1, barracks: 1 }, levels: { mara: 1, ivan: 0, sol: 0 }, selected: 'mara', dailyClaimed: false, joined: false, supportClaimed: false, contribution: 4200, relayBonus: false, orders: { sortie: false, upgrade: false, claimed: false }, patrols: 0, victories: 0 };
  let storageAvailable = true;
  const integer = (value, fallback, min = 0, max = 10000000) => Number.isInteger(value) && value >= min && value <= max ? value : fallback;
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    if (saved && saved.version === 1) {
      for (const key of ['food', 'fuel', 'alloy', 'intel', 'patrols', 'victories']) state[key] = integer(saved[key], state[key]);
      state.day = integer(saved.day, 1, 1);
      for (const key of Object.keys(state.buildings)) state.buildings[key] = integer(saved.buildings?.[key], 1, 1, 5);
      for (const key of Object.keys(state.levels)) state.levels[key] = integer(saved.levels?.[key], key === 'mara' ? 1 : 0, key === 'mara' ? 1 : 0, 5);
      if (heroes.some((hero) => hero.id === saved.selected && state.levels[hero.id] > 0)) state.selected = saved.selected;
      for (const key of ['dailyClaimed', 'joined', 'supportClaimed', 'relayBonus']) state[key] = saved[key] === true;
      state.contribution = integer(saved.contribution, 4200, 0, 6000);
      for (const key of Object.keys(state.orders)) state.orders[key] = saved.orders?.[key] === true;
    }
  } catch { storageAvailable = false; }

  let screen = 'base';
  let run = null;
  let toastTimer;
  let pointerFire = false;
  let spaceFire = false;
  const canvas = $('run-canvas');
  const ctx = canvas.getContext('2d');
  const activeHero = () => heroes.find((hero) => hero.id === state.selected);
  const locked = () => run?.active === true;
  const affordable = (cost) => Object.entries(cost).every(([key, amount]) => state[key] >= amount);
  const costText = (cost) => Object.entries(cost).map(([key, amount]) => glyphs[key] + ' ' + amount).join(' · ');
  const spend = (cost) => { for (const [key, amount] of Object.entries(cost)) state[key] -= amount; };
  const add = (rewards) => { for (const [key, amount] of Object.entries(rewards)) state[key] = Math.min(10000000, state[key] + amount); };
  const upgradeCost = (key) => Object.fromEntries(Object.entries(costs[key]).map(([resource, amount]) => [resource, amount * state.buildings[key]]));
  const trainCost = () => ({ alloy: state.levels[state.selected] * 18, food: state.levels[state.selected] * 12 });
  function save() {
    try { localStorage.setItem(storeKey, JSON.stringify({ ...state, version: 1 })); } catch { storageAvailable = false; }
  }
  function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 4000);
  }
  function fireState() {
    $('fire-control').setAttribute('aria-pressed', String(Boolean(run?.active && !run.paused && (pointerFire || spaceFire))));
  }
  function clearFire() { pointerFire = false; spaceFire = false; fireState(); }
  function showScreen(next) {
    if (!['base', 'sortie', 'heroes', 'alliance'].includes(next)) return;
    if (locked() && next !== 'sortie') pause();
    screen = next;
    document.querySelectorAll('.screen').forEach((element) => element.classList.toggle('active', element.id === 'screen-' + next));
    document.querySelectorAll('.nav-tab').forEach((element) => {
      element.classList.toggle('active', element.dataset.screen === next);
      element.setAttribute('aria-pressed', String(element.dataset.screen === next));
    });
    if (next === 'sortie') draw();
  }
  function render() {
    const hero = activeHero();
    const heroLevel = state.levels[hero.id];
    const power = 342 + Object.values(state.buildings).reduce((sum, level) => sum + (level - 1) * 45, 0) + (heroLevel - 1) * 26;
    for (const key of ['food', 'fuel', 'alloy', 'intel']) $(key + '-count').textContent = state[key].toLocaleString('en-US');
    $('day-label').textContent = String(state.day).padStart(2, '0');
    $('power-count').textContent = $('squad-strength').textContent = power.toLocaleString('en-US');
    $('squad-title').textContent = hero.short + "'s " + hero.branch;
    $('hero-level').textContent = heroLevel;
    document.querySelector('.division-note b').textContent = hero.branch + ' division';
    for (const element of document.querySelectorAll('.mini-squad .mini-hero:first-child, .deploy-hero .mini-hero')) element.textContent = hero.initials;
    $('deploy-hero-name').textContent = hero.name;
    for (const key of Object.keys(state.buildings)) {
      const level = state.buildings[key];
      $('level-' + key).textContent = 'LV ' + level;
      $('cost-' + key).textContent = level >= 5 ? 'MAXIMUM LEVEL' : costText(upgradeCost(key));
      const button = document.querySelector('button[data-building="' + key + '"]');
      button.textContent = level >= 5 ? 'MAX LEVEL' : 'UPGRADE';
      button.disabled = locked() || level >= 5 || !affordable(upgradeCost(key));
      button.title = locked() ? 'Finish or recall the active patrol first.' : 'Upgrade ' + names[key];
    }
    $('daily-button').textContent = state.dailyClaimed ? 'CRATE CLAIMED ✓' : '✦ CLAIM DAILY CRATE';
    $('daily-button').title = 'One crate per local day. Completing, failing, or recalling a started patrol begins the next day.';
    $('daily-button').disabled = state.dailyClaimed || locked();
    for (const key of ['sortie', 'upgrade']) {
      $('task-' + key + '-check').textContent = state.orders[key] ? '✓' : key === 'sortie' ? '1' : '2';
      $('task-' + key + '-check').classList.toggle('done', state.orders[key]);
    }
    const orderCount = Number(state.orders.sortie) + Number(state.orders.upgrade);
    $('task-progress-text').textContent = orderCount + ' / 2 ORDERS';
    $('task-progress-bar').style.width = orderCount * 50 + '%';
    $('orders-button').textContent = state.orders.claimed ? 'ORDERS COMPLETE ✓' : orderCount === 2 ? 'CLAIM · +2 ⌖ +12 ⬡ →' : 'VIEW ORDERS →';
    $('orders-button').disabled = state.orders.claimed || locked();
    $('roster-intel').textContent = state.intel;
    $('selected-hero-title').textContent = hero.name;
    $('selected-hero-description').textContent = hero.detail;
    $('selected-branch').textContent = hero.branch.toUpperCase();
    $('selected-level').textContent = heroLevel;
    $('selected-skill').textContent = hero.skill.toUpperCase();
    document.querySelector('.portrait-sigil').textContent = hero.initials;
    $('train-hero').textContent = heroLevel >= 5 ? 'LEAD FULLY TRAINED' : 'TRAIN LEAD · ' + costText(trainCost());
    $('train-hero').disabled = locked() || heroLevel >= 5 || !affordable(trainCost());
    $('roster-grid').innerHTML = heroes.map((item) => {
      const level = state.levels[item.id];
      const selected = item.id === state.selected;
      const disabled = locked() || selected || (!level && state.intel < item.cost);
      return '<article class="hero-card' + (selected ? ' selected' : '') + '"><div class="hero-card-top"><div class="hero-art"><span>' + item.initials + '</span></div><span class="hero-rank">' + (level ? 'LEVEL ' + level : 'UNRECRUITED') + '</span></div><div class="hero-card-body"><h3>' + item.name + '</h3><span class="hero-class">' + item.branch.toUpperCase() + ' · ' + item.skill.toUpperCase() + '</span><p>' + item.detail + '</p><div class="hero-card-footer"><span>' + (level ? 'FIELD READY' : item.cost + ' INTEL') + '</span><button data-hero="' + item.id + '" ' + (disabled ? 'disabled' : '') + '>' + (selected ? 'LEADING' : level ? 'SELECT' : 'RECRUIT') + '</button></div></div></article>';
    }).join('');
    $('alliance-status').textContent = state.joined ? 'DAWN WATCH · MEMBER' : 'NO ALLIANCE';
    $('alliance-button').textContent = !state.joined ? 'JOIN RELAY ↗' : state.supportClaimed ? 'SUPPORT RECEIVED ✓' : 'CLAIM SUPPORT ↗';
    $('alliance-button').disabled = locked() || (state.joined && state.supportClaimed);
    $('donate-button').textContent = state.relayBonus ? 'NEXT PATROL · +15 HP ✓' : 'CONTRIBUTE · 10 ⬡ →';
    $('donate-button').disabled = locked() || !state.joined || state.alloy < 10 || state.relayBonus;
    $('alliance-progress-bar').style.width = state.contribution / 60 + '%';
    $('alliance-progress-text').textContent = state.contribution.toLocaleString('en-US') + ' / 6,000';
    document.querySelector('.alliance-stats div:first-child b').textContent = state.joined ? '9 / 20 · SIMULATED' : '8 / 20 · SIMULATED';
    document.querySelector('.alliance-stats div:last-child b').textContent = state.supportClaimed ? 'CLAIMED' : 'AVAILABLE';
    $('sortie-alert').style.display = state.relayBonus ? 'block' : 'none';
  }
  function upgrade(key) {
    if (locked() || !costs[key] || state.buildings[key] >= 5) return;
    const cost = upgradeCost(key);
    if (!affordable(cost)) return toast('More supplies are needed. Complete a patrol or claim the daily crate.');
    spend(cost); state.buildings[key]++; state.orders.upgrade = true;
    save(); render(); toast(names[key] + ' upgraded to level ' + state.buildings[key] + '.');
  }
  function selectHero(id) {
    if (locked()) return;
    const hero = heroes.find((item) => item.id === id);
    if (!hero) return;
    if (!state.levels[id]) {
      if (state.intel < hero.cost) return toast('Complete more patrols to find intel.');
      state.intel -= hero.cost; state.levels[id] = 1;
    }
    state.selected = id; save(); render(); toast(hero.name + ' now leads the patrol.');
  }
  function claimDaily() {
    if (state.dailyClaimed || locked()) return;
    const rewards = { food: 20 + state.buildings.farm * 10, fuel: 8 + state.buildings.generator * 4, alloy: 12 };
    add(rewards); state.dailyClaimed = true; save(); render(); toast('Crate received: ' + costText(rewards) + '. A finished patrol starts the next local day.');
  }
  function allianceAction() {
    if (locked()) return;
    if (!state.joined) { state.joined = true; toast('Joined the local Dawn Watch relay. Contacts and progress are simulated.'); }
    else if (!state.supportClaimed) { add({ food: 20, fuel: 10 }); state.supportClaimed = true; toast('Local relay support received: 20 rations and 10 fuel.'); }
    save(); render();
  }
  function donate() {
    if (locked() || !state.joined || state.alloy < 10 || state.relayBonus) return;
    state.alloy -= 10; state.contribution = Math.min(6000, state.contribution + 600);
    if (state.contribution === 6000) { state.relayBonus = true; toast('Relay stocked. The next patrol starts with 15 extra HP.'); }
    else toast('10 alloy contributed to the simulated relay (+600 defense stores).');
    save(); render();
  }

  function laneX(lane, y = 390) { return 480 + (lane - 1) * (60 + 140 * Math.max(0, y) / 480); }
  function spawn() {
    const i = run.spawnCount++;
    const kinds = ['zombie', 'barricade', 'zombie', 'crate', 'barricade', 'zombie', 'zombie', 'crate', 'barricade', 'zombie', 'supply', 'zombie'];
    run.entities.push({ kind: kinds[i % kinds.length], lane: (i * 2 + Math.floor(i / 4)) % 3, y: -34, hp: 2, speed: 140 + Math.min(30, run.elapsed), passed: false });
  }
  function update(dt) {
    run.elapsed = Math.min(duration, run.elapsed + dt);
    run.visualLane += (run.lane - run.visualLane) * Math.min(1, dt * 12);
    run.hitFlash = Math.max(0, run.hitFlash - dt * 2.8);
    while (run.elapsed >= run.nextSpawn && run.nextSpawn < duration - 2.8) { spawn(); run.nextSpawn += 1.12; }
    if (pointerFire || spaceFire) {
      run.cooldown -= dt;
      if (run.cooldown <= 0) {
        run.bullets.push({ lane: run.lane, y: 375 }); run.cooldown = run.shotInterval;
      }
    } else run.cooldown = Math.min(run.cooldown, 0.04);
    for (const bullet of run.bullets) bullet.y -= 560 * dt;
    for (const entity of run.entities) entity.y += entity.speed * dt;
    for (let i = run.bullets.length - 1; i >= 0; i--) {
      const bullet = run.bullets[i];
      const index = run.entities.findIndex((entity) => entity.kind === 'zombie' && entity.lane === bullet.lane && Math.abs(entity.y - bullet.y) < 24);
      if (index >= 0) {
        const target = run.entities[index]; target.hp -= run.damage; run.bullets.splice(i, 1);
        if (target.hp <= 0) {
          run.entities.splice(index, 1); run.kills++;
          run.particles.push({ lane: target.lane, y: target.y, life: 0.42, color: '#c7e874' });
        }
      } else if (bullet.y < -20) run.bullets.splice(i, 1);
    }
    for (let i = run.entities.length - 1; i >= 0; i--) {
      const entity = run.entities[i];
      if (entity.y < 390) continue;
      if (entity.lane === run.lane) {
        if (entity.kind === 'crate' || entity.kind === 'supply') {
          run.crates += entity.kind === 'supply' ? 2 : 1;
          run.particles.push({ lane: entity.lane, y: entity.y, life: 0.55, color: '#f0ca72' });
        } else {
          run.health = Math.max(0, run.health - (entity.kind === 'zombie' ? 20 : 24)); run.hitFlash = 1;
          run.particles.push({ lane: entity.lane, y: 388, life: 0.5, color: '#f07862' });
        }
      }
      run.entities.splice(i, 1);
    }
    for (const particle of run.particles) particle.life -= dt;
    run.particles = run.particles.filter((particle) => particle.life > 0);
    updateHud();
    if (run.health <= 0) finish('defeat');
    else if (run.elapsed >= duration) finish('win');
  }
  function updateHud() {
    $('run-time').textContent = '00:' + String(Math.min(duration, Math.floor(run?.elapsed || 0))).padStart(2, '0');
    $('run-kills').textContent = run?.kills || 0;
    $('run-health').textContent = Math.max(0, Math.ceil((run?.health ?? 100) / (run?.maxHealth ?? 100) * 100)) + '%';
    $('run-health').title = run ? Math.ceil(run.health) + ' / ' + run.maxHealth + ' HP' : '100 / 100 HP';
    if (run?.active) $('run-objective').textContent = 'EVAC IN ' + Math.ceil(duration - run.elapsed) + ' SEC';
  }
  function start() {
    if (run?.active) { resume(); return; }
    const hero = activeHero(); const level = state.levels[hero.id];
    const health = 100 + (state.buildings.command - 1) * 8 + (hero.id === 'mara' ? 20 + (level - 1) * 5 : 0) + (state.relayBonus ? 15 : 0);
    run = { active: true, paused: false, elapsed: 0, health, maxHealth: health, lane: 1, visualLane: 1, kills: 0, crates: 0, entities: [], bullets: [], particles: [], nextSpawn: 0.8, spawnCount: 0, cooldown: 0, hitFlash: 0, hero: hero.id, heroLevel: level, damage: 1 + (state.buildings.barracks - 1) * 0.25, shotInterval: Math.max(0.1, 0.28 - (hero.id === 'ivan' ? level * 0.04 : 0)) };
    if (state.relayBonus) { state.relayBonus = false; state.contribution = 0; }
    save(); clearFire(); $('result-banner').hidden = true; $('run-overlay').classList.add('hidden');
    $('run-status').textContent = 'PATROL IN PROGRESS'; $('fire-control').disabled = false; $('run-pause').disabled = false; $('run-pause').textContent = 'PAUSE'; $('run-recall').disabled = false;
    showScreen('sortie'); render(); updateHud(); canvas.focus();
    toast(hero.name + ' deployed. Reach evac in 30 seconds. Patrols are free.');
  }
  function pause() {
    if (!run?.active || run.paused) return;
    run.paused = true; clearFire();
    $('overlay-title').textContent = 'Patrol paused.'; $('overlay-copy').textContent = 'Your squad is holding position. Resume when you are ready.';
    $('run-start').textContent = 'RESUME PATROL ↗'; $('run-overlay').classList.remove('hidden');
    $('run-status').textContent = 'PATROL PAUSED'; $('run-pause').textContent = 'RESUME'; $('fire-control').disabled = true;
  }
  function resume() {
    if (!run?.active || screen !== 'sortie') return;
    run.paused = false; clearFire(); $('run-overlay').classList.add('hidden');
    $('run-status').textContent = 'PATROL IN PROGRESS'; $('run-pause').textContent = 'PAUSE'; $('fire-control').disabled = false; canvas.focus();
  }
  function finish(outcome) {
    if (!run?.active) return;
    const success = outcome === 'win'; run.active = false; run.paused = false; clearFire();
    const emptyRecall = outcome === 'recall' && run.elapsed < 1;
    const fraction = success ? 1 : outcome === 'recall' ? run.elapsed / duration * 0.5 : 0.5;
    const support = run.hero === 'sol' ? 12 + (run.heroLevel - 1) * 4 : 0;
    const rewards = { food: Math.floor((25 + run.kills * 3 + run.crates * 8 + support) * fraction), alloy: Math.floor((12 + run.kills + run.crates * 3) * fraction), fuel: Math.floor((4 + state.buildings.generator * 2) * fraction), intel: success ? 3 : outcome === 'defeat' ? 1 : 0 };
    if (emptyRecall) for (const key of Object.keys(rewards)) rewards[key] = 0;
    else {
      add(rewards); state.patrols++; state.day++; state.dailyClaimed = false; state.supportClaimed = false;
      if (success) { state.victories++; state.orders.sortie = true; }
    }
    const title = success ? 'Patrol complete' : outcome === 'defeat' ? 'Squad evacuated' : 'Patrol recalled';
    $('run-status').textContent = title.toUpperCase(); $('run-objective').textContent = success ? 'EVAC POINT REACHED' : 'RETURNED TO SHELTER';
    $('overlay-title').textContent = title;
    $('overlay-copy').textContent = (success ? 'The access road is clear. ' : 'Your survivors are safe at the shelter. ') + (emptyRecall ? 'No supplies recovered.' : costText(rewards));
    $('run-start').textContent = 'PATROL AGAIN ↗'; $('run-overlay').classList.remove('hidden');
    $('fire-control').disabled = true; $('run-pause').disabled = true; $('run-pause').textContent = 'PAUSE'; $('run-recall').disabled = true;
    $('result-title').textContent = title; $('result-copy').textContent = costText(rewards) + ' · ' + run.kills + ' infected cleared'; $('result-banner').hidden = false;
    save(); render(); draw(); toast(title + '. ' + (emptyRecall ? 'Deploy again when ready.' : 'Supplies credited; a new local day has started.'));
    $('run-start').focus();
  }
  function changeLane(delta) { if (run?.active && !run.paused && screen === 'sortie') run.lane = Math.max(0, Math.min(2, run.lane + delta)); }

  function polygon(points, color) {
    ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
  }
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, 960, 480);
    ctx.fillStyle = '#38483e'; ctx.fillRect(0, 0, 960, 480);
    polygon([[0,0],[310,0],[275,480],[0,480]], '#465342');
    polygon([[690,0],[960,0],[960,480],[825,480]], '#435442');
    polygon([[390,0],[570,0],[780,480],[180,480]], '#626253');
    for (let i = 0; i < 26; i++) {
      const y = (i * 31 + (run?.elapsed || 0) * 48) % 480;
      const x = i % 2 ? 95 + i * 2 : 839 + i;
      ctx.fillStyle = i % 3 ? '#52634a' : '#657052';
      ctx.beginPath(); ctx.ellipse(x, y, 17 + y / 30, 5 + y / 60, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#b4ae80'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(390,0); ctx.lineTo(180,480); ctx.moveTo(570,0); ctx.lineTo(780,480); ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#bfc3a875'; ctx.lineWidth = 3;
      for (let i = 0; i < 10; i++) {
        const y = (i * 60 + (run?.elapsed || 0) * 100) % 580 - 60;
        ctx.beginPath(); ctx.moveTo(480 + side * (30 + 70 * y / 480), y);
        ctx.lineTo(480 + side * (30 + 70 * (y + 24) / 480), y + 24); ctx.stroke();
      }
    }
    const fog = ctx.createLinearGradient(0, 0, 0, 180); fog.addColorStop(0, '#8e9a7977'); fog.addColorStop(1, '#8e9a7900'); ctx.fillStyle = fog; ctx.fillRect(0, 0, 960, 180);
    ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.fillStyle = '#c5d0b4';
    ctx.fillText('ACCESS ROAD 03', 480, 26);
    ctx.font = '10px Arial'; ctx.fillStyle = '#a9b797'; ctx.fillText('DODGE RED · COLLECT GOLD · HOLD FIRE', 480, 45);
    if (!run) return;
    for (const entity of run.entities) {
      const x = laneX(entity.lane, entity.y), y = entity.y, scale = 0.5 + Math.max(0, y) / 480 * 0.7;
      ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
      ctx.fillStyle = '#17231e66'; ctx.beginPath(); ctx.ellipse(0, 18, 23, 8, 0, 0, Math.PI * 2); ctx.fill();
      if (entity.kind === 'zombie') {
        ctx.fillStyle = '#394932'; ctx.fillRect(-14, -2, 28, 25);
        ctx.fillStyle = '#98aa76'; ctx.beginPath(); ctx.arc(0, -10, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f1a079'; ctx.fillRect(-7,-13,4,4); ctx.fillRect(3,-13,4,4);
        ctx.strokeStyle = '#91a16e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-10,3); ctx.lineTo(-21,17); ctx.moveTo(10,3); ctx.lineTo(22,17); ctx.stroke();
        ctx.fillStyle = '#e99e74'; ctx.fillRect(-14,-31,28,3); ctx.fillStyle = '#bdd77a'; ctx.fillRect(-14,-31,28 * Math.max(0,entity.hp)/2,3);
      } else if (entity.kind === 'barricade') {
        ctx.fillStyle = '#343e37'; ctx.fillRect(-25, 0, 8, 24); ctx.fillRect(17, 0, 8, 24);
        ctx.fillStyle = '#dc895b'; ctx.fillRect(-32, -10, 64, 22);
        ctx.fillStyle = '#654c39'; for (let k=-24;k<30;k+=19) polygon([[k,-10],[k+8,-10],[k+18,12],[k+10,12]], '#654c39');
      } else {
        ctx.fillStyle = '#d0ae5a'; ctx.fillRect(-20,-17,40,34); ctx.strokeStyle='#5b613c'; ctx.lineWidth=3;ctx.strokeRect(-15,-12,30,24);
        ctx.fillStyle = '#f7edb7'; ctx.fillRect(-2,-11,4,22); ctx.fillRect(-11,-2,22,4);
        if (entity.kind === 'supply') { ctx.strokeStyle='#f4e7a5';ctx.strokeRect(-24,-21,48,42); }
      }
      ctx.restore();
    }
    ctx.fillStyle = '#fff1a5';
    for (const bullet of run.bullets) ctx.fillRect(laneX(bullet.lane, bullet.y)-2,bullet.y-7,4,16);
    for (const particle of run.particles) {
      ctx.globalAlpha=Math.min(1, particle.life*2);ctx.strokeStyle=particle.color;ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(laneX(particle.lane,particle.y),particle.y,(.65-particle.life)*50+8,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    }
    const playerX = laneX(run.visualLane,390);
    ctx.save();ctx.translate(playerX,397);
    ctx.fillStyle='#1c292477';ctx.beginPath();ctx.ellipse(0,28,34,11,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#789064';ctx.fillRect(-18,-1,36,31);ctx.fillStyle='#293d35';ctx.fillRect(-18,25,13,12);ctx.fillRect(5,25,13,12);
    ctx.fillStyle='#d3ac7d';ctx.beginPath();ctx.arc(0,-12,14,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#404d39';ctx.fillRect(-15,-25,30,13);ctx.fillStyle='#c8dd90';ctx.fillRect(-11,6,22,4);
    ctx.fillStyle='#222f2e';ctx.fillRect(10,-32,7,33);
    if ((pointerFire || spaceFire) && !run.paused && run.active) polygon([[8,-37],[14,-49],[21,-37],[17,-28]],'#ffe49b');
    ctx.restore();
    const barWidth=130;ctx.fillStyle='#27342c';ctx.fillRect(playerX-barWidth/2,449,barWidth,5);ctx.fillStyle=run.health/run.maxHealth>.3?'#c2dd79':'#ee8c65';ctx.fillRect(playerX-barWidth/2,449,barWidth*run.health/run.maxHealth,5);
    ctx.fillStyle='#dfe7c1';ctx.font='bold 11px Arial';ctx.fillText('SQUAD · '+Math.ceil(run.health)+' HP',playerX,472);
    if (run.hitFlash>0) {ctx.fillStyle='rgba(238,115,91,'+run.hitFlash*.25+')';ctx.fillRect(0,0,960,480);}
  }
  let previousFrame=0;
  function frame(now) {
    const dt=previousFrame?Math.min(.05,Math.max(0,(now-previousFrame)/1000)):0; previousFrame=now;
    if (run?.active && !run.paused && screen==='sortie') { update(dt); draw(); }
    requestAnimationFrame(frame);
  }

  document.querySelectorAll('.nav-tab').forEach((button) => button.addEventListener('click', () => showScreen(button.dataset.screen)));
  document.querySelector('.brand').addEventListener('click', (event) => { event.preventDefault(); showScreen('base'); });
  document.querySelectorAll('[data-action="go-sortie"]').forEach((button) => button.addEventListener('click', () => showScreen('sortie')));
  document.querySelectorAll('[data-action="go-heroes"]').forEach((button) => button.addEventListener('click', () => showScreen('heroes')));
  document.querySelectorAll('[data-action="upgrade"]').forEach((button) => button.addEventListener('click', () => upgrade(button.dataset.building)));
  $('daily-button').addEventListener('click', claimDaily);
  $('run-start').addEventListener('click', start);
  $('lane-left').addEventListener('click', () => changeLane(-1));
  $('lane-right').addEventListener('click', () => changeLane(1));
  $('run-pause').addEventListener('click', () => run?.paused ? resume() : pause());
  $('run-recall').addEventListener('click', () => { if (locked()) finish('recall'); });
  $('return-base').addEventListener('click', () => showScreen('base'));
  $('train-hero').addEventListener('click', () => {
    const cost = trainCost(); if (locked() || state.levels[state.selected] >= 5 || !affordable(cost)) return;
    spend(cost); state.levels[state.selected]++; save(); render(); toast(activeHero().name + ' trained to level ' + state.levels[state.selected] + '.');
  });
  $('roster-grid').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-hero]'); if (button && !button.disabled) selectHero(button.dataset.hero);
  });
  $('alliance-button').addEventListener('click', allianceAction);
  $('donate-button').addEventListener('click', donate);
  $('orders-button').addEventListener('click', () => {
    if (state.orders.sortie && state.orders.upgrade && !state.orders.claimed && !locked()) {
      state.orders.claimed = true; add({ intel: 2, alloy: 12 }); save(); render(); toast('Field orders claimed: 2 intel and 12 alloy.');
    } else toast('Complete a patrol and upgrade a building to finish both starter orders.');
  });
  $('profile-button').addEventListener('click', () => toast('Local commander · ' + state.patrols + ' patrols · ' + state.victories + ' victories. ' + (storageAvailable ? 'Progress saves in this browser.' : 'Browser storage is unavailable.')));
  $('fire-control').addEventListener('pointerdown', (event) => {
    if (!run?.active || run.paused) return;
    event.preventDefault(); pointerFire = true; $('fire-control').setPointerCapture(event.pointerId); fireState();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) $('fire-control').addEventListener(name, () => { pointerFire = false; fireState(); });
  $('fire-control').addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointerdown', (event) => {
    if (!run?.active || run.paused) return;
    event.preventDefault(); const box = canvas.getBoundingClientRect();
    run.lane = Math.max(0,Math.min(2,Math.floor((event.clientX-box.left)/box.width*3))); canvas.focus();
  });
  document.addEventListener('keydown', (event) => {
    if (screen !== 'sortie' || !run?.active) return;
    if (event.code === 'Escape' && !event.repeat) { event.preventDefault(); run.paused ? resume() : pause(); return; }
    const controlFocused = event.target === canvas || event.target.closest?.('#fire-control, #lane-left, #lane-right');
    if (event.code === 'Space' && !run.paused && controlFocused) { event.preventDefault(); spaceFire = true; fireState(); return; }
    if (run.paused || event.repeat || !controlFocused) return;
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') { event.preventDefault(); changeLane(-1); }
    if (event.code === 'ArrowRight' || event.code === 'KeyD') { event.preventDefault(); changeLane(1); }
  });
  document.addEventListener('keyup', (event) => { if (event.code === 'Space') { spaceFire = false; fireState(); } });
  window.addEventListener('blur', () => { clearFire(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearFire(); pause(); } });
  render(); showScreen('base'); updateHud(); draw(); requestAnimationFrame(frame);
  if (!storageAvailable) toast('Browser storage is unavailable. Progress lasts until this tab closes.');
})();
