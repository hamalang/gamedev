(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const pad = (value) => String(value).padStart(2, '0');
  const maxLevel = 5;
  const state = {
    fuel: 90, food: 105, parts: 72, day: 1, attempts: 0, wins: 0,
    buildings: { hq: 1, barracks: 1, depot: 1, workshop: 1 },
    levels: { nova: 1, knox: 1, june: 1 }, hero: 'nova', relay: 3,
  };
  const buildings = [
    { id: 'hq', name: 'Command post', icon: '⚑', cost: { fuel: 6, food: 16, parts: 18 }, detail: (n) => '+' + (6 + n * 2) + ' fuel on return' },
    { id: 'barracks', name: 'Barracks', icon: '⌂', cost: { fuel: 4, food: 18, parts: 14 }, detail: (n) => (4 + n) + ' starting crew' },
    { id: 'depot', name: 'Supply depot', icon: '▤', cost: { fuel: 5, food: 12, parts: 18 }, detail: (n) => '+' + (n - 1) + ' stores per pickup' },
    { id: 'workshop', name: 'Workshop', icon: '⚙', cost: { fuel: 6, food: 14, parts: 16 }, detail: (n) => '+' + (n * 4) + ' return parts' },
  ];
  const heroes = [
    { id: 'nova', name: 'Nova', title: 'Pathfinder', initial: 'N', branch: 'DEMO BRANCH 01', skill: 'Fieldcraft', detail: (n) => 'Find ' + (n * 2) + ' extra stores on supply and clear lanes.' },
    { id: 'knox', name: 'Knox', title: 'Guardian', initial: 'K', branch: 'DEMO BRANCH 02', skill: 'Shield wall', detail: (n) => 'Prevent ' + n + ' crew loss against zombies (minimum loss: 1).' },
    { id: 'june', name: 'June', title: 'Mechanic', initial: 'J', branch: 'DEMO BRANCH 03', skill: 'Clear passage', detail: (n) => 'Prevent up to ' + n + ' crew loss on debris lanes.' },
  ];
  const eventInfo = {
    supply: { name: 'Supply cache', icon: '▤', color: '#b69454' },
    zombie: { name: 'Zombie horde', icon: '⚠', color: '#a86c59' },
    hazard: { name: 'Road debris', icon: '◆', color: '#98816a' },
    rally: { name: 'Survivor signal', icon: '+', color: '#718d69' },
    clear: { name: 'Open road', icon: '↗', color: '#718d69' },
  };
  const route = [
    [{ kind: 'supply', stores: 12 }, { kind: 'zombie', loss: 3, stores: 20 }, { kind: 'hazard', loss: 2, stores: 8 }],
    [{ kind: 'zombie', loss: 4, stores: 22 }, { kind: 'rally', crew: 2 }, { kind: 'supply', stores: 10 }],
    [{ kind: 'hazard', loss: 3, stores: 16 }, { kind: 'supply', stores: 14 }, { kind: 'zombie', loss: 4, stores: 25 }],
    [{ kind: 'clear', stores: 5 }, { kind: 'zombie', loss: 5, stores: 26 }, { kind: 'rally', crew: 2 }],
    [{ kind: 'zombie', loss: 6, stores: 32 }, { kind: 'hazard', loss: 3, stores: 18 }, { kind: 'supply', stores: 16 }],
    [{ kind: 'supply', stores: 12 }, { kind: 'zombie', loss: 5, stores: 30 }, { kind: 'hazard', loss: 2, stores: 16 }],
    [{ kind: 'hazard', loss: 4, stores: 22 }, { kind: 'rally', crew: 3 }, { kind: 'zombie', loss: 6, stores: 35 }],
    [{ kind: 'zombie', loss: 7, stores: 44 }, { kind: 'supply', stores: 20 }, { kind: 'hazard', loss: 4, stores: 24 }],
  ];
  let activeRun = null;
  let view = 'shelter-view';
  let toastTimer;
  let nextView = 'shelter-view';
  let frameId = 0;
  const canvas = $('road-canvas');
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function notify(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').classList.add('show');
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3300);
  }

  function canAfford(cost) {
    return Object.entries(cost).every(([key, value]) => state[key] >= value);
  }

  function spend(cost) {
    if (!canAfford(cost)) return false;
    Object.entries(cost).forEach(([key, value]) => { state[key] -= value; });
    return true;
  }

  function buildingCost(building) {
    const level = state.buildings[building.id];
    return Object.fromEntries(Object.entries(building.cost).map(([key, value]) => [key, value * level]));
  }

  function trainCost(id) {
    const level = state.levels[id];
    return { parts: 12 * level, food: 8 * level, fuel: 4 * level };
  }

  function costLabel(cost) {
    return cost.parts + ' parts · ' + cost.food + ' rations · ' + cost.fuel + ' fuel';
  }

  function renderShelter() {
    ['fuel', 'food', 'parts'].forEach((key) => { $(key + '-value').textContent = state[key]; });
    $('day-value').textContent = pad(state.day);
    $('hq-level').textContent = pad(state.buildings.hq);
    $('survivor-count').textContent = 20 + state.buildings.hq * 6 + state.wins * 3;
    $('building-grid').innerHTML = buildings.map((building) => {
      const level = state.buildings[building.id];
      const cost = buildingCost(building);
      const maxed = level >= maxLevel;
      return '<article class="building-card"><span class="building-icon" aria-hidden="true">' + building.icon +
        '</span><div class="building-info"><b>' + building.name + '</b><small>' + building.detail(level) +
        '</small></div><span class="building-level">LV.' + pad(level) + '</span><button class="upgrade-button" data-upgrade="' + building.id +
        '" title="' + (maxed ? 'Maximum demo level' : costLabel(cost)) + '" aria-label="Upgrade ' + building.name +
        (maxed ? ', maximum level reached' : ', ' + costLabel(cost)) + '"' + (maxed || !canAfford(cost) ? ' disabled' : '') + '>' +
        (maxed ? 'MAX LEVEL' : cost.parts + 'P · ' + cost.food + 'R · ' + cost.fuel + 'F <i>↗</i>') + '</button></article>';
    }).join('');
    const hero = heroes.find((item) => item.id === state.hero);
    $('dispatch-portrait').textContent = hero.initial;
    $('dispatch-squad-count').textContent = pad(4 + state.buildings.barracks + (state.relay === 6 ? 2 : 0));
    $('dispatch-hero-name').textContent = hero.name + ' · ' + hero.title;
    $('dispatch-bonus').textContent = state.relay === 6 ? '+2 RELAY' : 'LV.' + state.levels[state.hero];
    renderHeroes();
    renderCoalition();
  }

  function renderHeroes() {
    $('hero-roster').innerHTML = heroes.map((hero) => {
      const level = state.levels[hero.id];
      const selected = state.hero === hero.id;
      const cost = trainCost(hero.id);
      const maxed = level >= maxLevel;
      return '<article class="hero-card' + (selected ? ' selected' : '') + '"><div class="hero-card-top"><div class="hero-portrait" aria-hidden="true">' +
        hero.initial + '</div><span class="hero-branch">' + hero.branch + '</span></div><h2>' + hero.name +
        '</h2><p class="hero-title">' + hero.title.toUpperCase() + '</p><div class="hero-skill"><b>' + hero.skill + '</b><br>' + hero.detail(level) +
        '</div><div class="hero-level-line"><span>LEVEL ' + pad(level) + ' / 05</span><span class="level-pips" aria-hidden="true">' +
        Array.from({ length: 5 }, (_, i) => '<i class="' + (i < level ? 'filled' : '') + '"></i>').join('') +
        '</span></div><div class="hero-actions"><button data-select="' + hero.id + '" aria-label="Select ' + hero.name +
        ' as road leader" aria-pressed="' + selected + '"' + (selected ? ' disabled' : '') + '>' + (selected ? 'ACTIVE LEAD' : 'SELECT LEAD') +
        '</button><button data-train="' + hero.id + '" title="' + (maxed ? 'Maximum demo level' : costLabel(cost)) +
        '" aria-label="Train ' + hero.name + (maxed ? ', maximum level reached' : ', ' + costLabel(cost)) + '"' +
        (maxed || !canAfford(cost) ? ' disabled' : '') + '>' + (maxed ? 'MAX LEVEL' : 'TRAIN ↗<small>' + cost.parts + 'P · ' + cost.food + 'R · ' + cost.fuel + 'F</small>') +
        '</button></div></article>';
    }).join('');
  }

  function renderCoalition() {
    $('relay-progress-text').textContent = state.relay + ' / 6 contributions';
    $('relay-progress').style.width = (state.relay / 6 * 100) + '%';
    const count = state.relay;
    document.querySelectorAll('.contributor').forEach((slot, index) => {
      slot.classList.toggle('empty', index >= count);
      slot.textContent = index < count ? ['N', 'K', 'J', 'N', 'N', 'N'][index] : '+';
    });
    document.querySelector('.contributor-row small').textContent = count === 6 ? 'Cache ready: +2 crew on next deployment' : count + ' local demo contributions';
    $('contribute-button').disabled = count === 6 || state.food < 10;
    $('contribute-button').textContent = count === 6 ? 'RELAY READY · +2 CREW' : 'CONTRIBUTE 10 RATIONS ↗';
    $('relay-button').disabled = count === 6 || state.food < 10;
    $('relay-button').title = count === 6 ? 'Relay bonus ready for your next run' : 'Contribute 10 rations to the local relay';
  }

  function showView(target, focusHeading = true) {
    if (activeRun && target !== 'run-view') {
      finishRun('retreat', target);
      return;
    }
    view = target;
    document.querySelectorAll('.view').forEach((section) => { section.hidden = section.id !== target; });
    document.querySelectorAll('.nav-tab').forEach((button) => {
      const selected = button.dataset.view === target;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (focusHeading) {
      const heading = $(target).querySelector('h1');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function contribute() {
    if (state.relay >= 6 || !spend({ food: 10 })) return;
    state.relay += 1;
    renderShelter();
    notify(state.relay === 6 ? 'Relay cache ready. Your next road crew gains two recruits.' : '10 rations contributed to the local cache (' + state.relay + '/6).');
  }

  function optionsFor(step) {
    const row = route[step];
    const offset = state.attempts % 3;
    return row.map((_, index) => row[(index + offset) % 3]);
  }

  function outcomeFor(event, run) {
    let loss = event.loss || 0;
    if (event.kind === 'zombie') loss = Math.max(1, loss - Math.floor(run.units / 4) - (run.hero === 'knox' ? run.level : 0));
    if (event.kind === 'hazard') loss = Math.max(0, loss - (run.hero === 'june' ? run.level : 0));
    let stores = event.stores || 0;
    if (stores > 0) stores += state.buildings.depot - 1;
    if (run.hero === 'nova' && ['supply', 'clear'].includes(event.kind)) stores += run.level * 2;
    const crew = Math.min(event.crew || 0, 30 - run.units);
    return { loss: Math.min(run.units, loss), stores, crew };
  }

  function outcomeLabel(event, run) {
    const outcome = outcomeFor(event, run);
    const values = [];
    if (outcome.loss) values.push('−' + outcome.loss + ' crew');
    if (outcome.crew) values.push('+' + outcome.crew + ' crew');
    if (outcome.stores) values.push('+' + outcome.stores + ' stores');
    return values.join(' · ') || 'Safe passage';
  }

  function renderRun() {
    const run = activeRun;
    $('run-sector').textContent = pad(Math.min(8, run.step + 1));
    $('run-units').textContent = pad(run.units);
    $('run-haul').textContent = pad(run.haul);
    $('road-distance').textContent = run.step + ' / 8';
    $('road-brief').textContent = run.units <= 3 ? 'Crew is low. Read the loss preview before advancing.' : 'More crew can absorb a horde. Debris needs a careful route.';
    $('lane-grid').innerHTML = run.options.map((event, lane) => {
      const info = eventInfo[event.kind];
      const label = outcomeLabel(event, run);
      return '<button class="lane-choice" data-lane="' + lane + '" data-kind="' + event.kind + '" aria-label="' +
        ['Left', 'Center', 'Right'][lane] + ' lane: ' + info.name + ', ' + label + '"><span class="lane-glyph" aria-hidden="true">' +
        info.icon + '</span><span class="lane-copy"><b>' + (lane + 1) + ' · ' + info.name + '</b><small>' + label +
        '</small></span><span class="lane-arrow" aria-hidden="true">↗</span></button>';
    }).join('');
    drawRoad(performance.now());
  }

  function startRun() {
    if (activeRun || !$('result-modal').hidden) return;
    const bonus = state.relay === 6 ? 2 : 0;
    if (bonus) state.relay = 0;
    activeRun = {
      hero: state.hero, level: state.levels[state.hero], units: 4 + state.buildings.barracks + bonus,
      haul: 0, step: 0, lane: 1, fromLane: 1, movedAt: 0, locked: false, options: optionsFor(0),
    };
    $('road-message').textContent = bonus ? 'Relay cache opened: +2 starting crew. Choose your first lane.' : 'Read each lane preview, then choose a route. Deployment is free.';
    renderShelter();
    showView('run-view', false);
    fitCanvas();
    renderRun();
    $('lane-grid').querySelectorAll('button')[1].focus({ preventScroll: true });
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(animateRoad);
  }

  function chooseLane(lane) {
    const run = activeRun;
    if (!run || run.locked || view !== 'run-view' || !$('result-modal').hidden) return;
    const event = run.options[lane];
    if (!event) return;
    const outcome = outcomeFor(event, run);
    const description = outcomeLabel(event, run);
    run.locked = true;
    run.fromLane = run.lane;
    run.lane = lane;
    run.movedAt = performance.now();
    run.units = Math.max(0, run.units - outcome.loss + outcome.crew);
    run.haul += outcome.stores;
    run.step += 1;
    $('run-units').textContent = pad(run.units);
    $('run-haul').textContent = pad(run.haul);
    $('road-distance').textContent = run.step + ' / 8';
    $('road-message').textContent = 'Sector ' + run.step + ': ' + eventInfo[event.kind].name + ' · ' + description + '.';
    document.querySelectorAll('.lane-choice').forEach((button, index) => {
      button.disabled = true;
      button.classList.toggle('selected', index === lane);
    });
    drawRoad(performance.now());
    setTimeout(() => {
      if (activeRun !== run) return;
      if (run.units === 0) finishRun('defeat');
      else if (run.step === 8) finishRun('complete');
      else {
        run.options = optionsFor(run.step);
        run.locked = false;
        renderRun();
        $('lane-grid').querySelectorAll('button')[lane].focus({ preventScroll: true });
      }
    }, reducedMotion.matches ? 50 : 360);
  }

  function finishRun(reason, destination = 'shelter-view') {
    const run = activeRun;
    if (!run) return;
    activeRun = null;
    cancelAnimationFrame(frameId);
    if (run.step === 0) {
      showView(destination);
      notify('Crew recalled. Deploy again whenever you are ready.');
      return;
    }
    const complete = reason === 'complete';
    const savedStores = reason === 'defeat' ? Math.floor(run.haul / 2) : run.haul;
    const reward = {
      food: savedStores + (complete ? 12 : 0),
      parts: Math.floor(savedStores / 3) + state.buildings.workshop * 4,
      fuel: 6 + state.buildings.hq * 2 + (complete ? 6 : 0),
    };
    Object.entries(reward).forEach(([key, value]) => { state[key] += value; });
    state.day += 1;
    state.attempts += 1;
    if (complete) state.wins += 1;
    $('signal-text').textContent = complete ? 'Crew home. Stores replenished.' : 'Route logged. Regroup and try again.';
    renderShelter();
    $('result-medal').textContent = complete ? '✦' : '⌂';
    $('result-kicker').textContent = complete ? 'EIGHT SECTORS CLEARED' : reason === 'defeat' ? 'CREW RECOVERED · ROUTE ENDED' : 'CREW RECALLED';
    $('result-title').textContent = complete ? 'The shelter has supplies.' : reason === 'defeat' ? 'The road pushed back.' : 'Home is a good choice.';
    $('result-copy').textContent = complete ? run.units + ' crew returned with ' + run.haul + ' stores. Spend your rewards on the shelter and your next leader.' :
      reason === 'defeat' ? 'The rescue team recovered half the stores. Shelter residents are safe; train a leader or choose a safer route next time.' :
        'Your crew returned after ' + run.step + ' of 8 sectors with all collected stores. You can deploy again for free.';
    $('result-reward').innerHTML = [['fuel', 'FUEL'], ['food', 'RATIONS'], ['parts', 'PARTS']].map(([key, label]) =>
      '<span class="reward-chip"><b>+' + reward[key] + '</b><small>' + label + '</small></span>').join('');
    nextView = destination;
    const returnLabel = { "shelter-view": "BACK TO SHELTER", "heroes-view": "VIEW HEROES", "alliance-view": "VIEW COALITION" };
    $("result-continue").innerHTML = returnLabel[destination] + " <span>↗</span>";
    $('result-modal').hidden = false;
    document.querySelector('.app-shell').inert = true;
    $('result-continue').focus();
  }

  function closeResult() {
    if ($('result-modal').hidden) return;
    $('result-modal').hidden = true;
    document.querySelector('.app-shell').inert = false;
    showView(nextView);
  }

  function fitCanvas() {
    if (view !== 'run-view') return;
    const bounds = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(bounds.width * ratio));
    canvas.height = Math.max(1, Math.round(bounds.height * ratio));
    if (activeRun) drawRoad(performance.now());
  }

  function polygon(points, fill) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function person(x, y, color, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#273a3040';
    ctx.beginPath(); ctx.ellipse(0, 16, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#314138'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3, 7); ctx.lineTo(-6, 17); ctx.moveTo(3, 7); ctx.lineTo(6, 17); ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(-8, -8, 16, 18);
    ctx.fillStyle = '#d5c2a0'; ctx.beginPath(); ctx.arc(0, -14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color; ctx.fillRect(-8, -21, 16, 6);
    ctx.restore();
  }

  function drawEvent(event, x, y, time) {
    const color = eventInfo[event.kind].color;
    ctx.fillStyle = '#f1eddb';
    ctx.fillRect(x - 66, y - 55, 132, 22);
    ctx.fillStyle = '#55654f'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(eventInfo[event.kind].name.toUpperCase(), x, y - 40);
    if (event.kind === 'zombie') {
      for (let i = 0; i < Math.min(7, (event.loss || 2) + 1); i += 1) {
        const wobble = reducedMotion.matches ? 0 : Math.sin(time / 200 + i) * 2;
        person(x + (i % 3 - 1) * 26, y + Math.floor(i / 3) * 23 + wobble, '#899071', .8);
      }
    } else if (event.kind === 'hazard') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.08);
      ctx.fillStyle = '#4c5949'; ctx.fillRect(-57, 1, 114, 22);
      ctx.fillStyle = '#b5945c'; ctx.fillRect(-61, -8, 122, 17);
      for (let i = -50; i < 55; i += 27) polygon([[i, -8], [i + 11, -8], [i - 1, 9], [i - 12, 9]], '#6a624c');
      ctx.restore();
    } else if (event.kind === 'supply') {
      ctx.fillStyle = '#6a795c'; ctx.fillRect(x - 36, y - 16, 72, 45);
      ctx.fillStyle = '#c1ab73'; ctx.fillRect(x - 39, y - 20, 78, 10);
      ctx.strokeStyle = '#a0b08b'; ctx.lineWidth = 3; ctx.strokeRect(x - 28, y - 7, 56, 29);
      ctx.fillStyle = '#d7ca9c'; ctx.font = 'bold 23px sans-serif'; ctx.fillText('+', x, y + 17);
    } else if (event.kind === 'rally') {
      person(x - 13, y + 8, '#b19b6e'); person(x + 14, y + 8, '#8b9981');
      ctx.fillStyle = '#cbd7b7'; ctx.beginPath(); ctx.arc(x, y - 17, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4d6c49'; ctx.font = 'bold 19px sans-serif'; ctx.fillText('+', x, y - 10);
    } else {
      ctx.strokeStyle = '#d8d9bd'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x, y + 19); ctx.lineTo(x, y - 8); ctx.moveTo(x - 10, y + 2); ctx.lineTo(x, y - 8); ctx.lineTo(x + 10, y + 2); ctx.stroke();
    }
  }

  function drawRoad(time) {
    const run = activeRun;
    if (!ctx || !run) return;
    ctx.setTransform(canvas.width / 1000, 0, 0, canvas.height / 400, 0, 0);
    ctx.clearRect(0, 0, 1000, 400);
    ctx.fillStyle = '#bcc6a6'; ctx.fillRect(0, 0, 1000, 400);
    polygon([[0, 0], [180, 0], [146, 400], [0, 400]], '#8b9d7e');
    polygon([[820, 0], [1000, 0], [1000, 400], [854, 400]], '#8b9d7e');
    polygon([[190, 0], [810, 0], [884, 400], [116, 400]], '#a39779');
    polygon([[205, 0], [795, 0], [861, 400], [139, 400]], '#737c6c');
    for (const x of [32, 85, 909, 970]) {
      for (let i = 0; i < 4; i += 1) {
        const y = i * 111 + (reducedMotion.matches ? 10 : time / 28 % 111);
        polygon([[x - 16, y + 12], [x, y - 28], [x + 16, y + 12]], '#58765a');
      }
    }
    const laneCenters = [270, 500, 730];
    const progress = run.locked && !reducedMotion.matches ? Math.min(1, (time - run.movedAt) / 300) : 1;
    const crewX = laneCenters[run.fromLane] + (laneCenters[run.lane] - laneCenters[run.fromLane]) * (1 - Math.pow(1 - progress, 3));
    ctx.fillStyle = '#c5d5b512'; ctx.fillRect(laneCenters[run.lane] - 96, 0, 192, 400);
    ctx.strokeStyle = '#e1dfbe8a'; ctx.lineWidth = 3;
    const phase = reducedMotion.matches ? 0 : time / 24 % 70;
    for (const x of [383, 617]) {
      for (let y = -70 + phase; y < 400; y += 70) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke();
      }
    }
    run.options.forEach((event, lane) => drawEvent(event, laneCenters[lane], 127, time));
    ctx.fillStyle = '#d9c08a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    laneCenters.forEach((x, lane) => { ctx.fillText(['01 / LEFT', '02 / CENTER', '03 / RIGHT'][lane], x, 247); });
    const crew = Math.min(run.units, 18);
    for (let i = 0; i < crew; i += 1) person(crewX + (i % 3 - 1) * 25, 296 + Math.floor(i / 3) * 15, ['#445f4a', '#5c7658', '#7f8c65'][i % 3], .95);
    ctx.fillStyle = '#f5efd8'; ctx.fillRect(crewX - 44, 372, 88, 19);
    ctx.fillStyle = '#4c6549'; ctx.font = 'bold 11px sans-serif'; ctx.fillText(run.units + ' CREW', crewX, 385);
    ctx.textAlign = 'left';
  }

  function animateRoad(time) {
    if (!activeRun) return;
    if (!document.hidden) drawRoad(time);
    if (!reducedMotion.matches) frameId = requestAnimationFrame(animateRoad);
  }

  document.querySelectorAll('.nav-tab').forEach((button) => button.addEventListener('click', () => showView(button.dataset.view)));
  document.querySelector('.brand').addEventListener('click', (event) => { event.preventDefault(); showView('shelter-view'); });
  $('building-grid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-upgrade]');
    if (!button || button.disabled || activeRun) return;
    const building = buildings.find((item) => item.id === button.dataset.upgrade);
    if (state.buildings[building.id] >= maxLevel || !spend(buildingCost(building))) return;
    state.buildings[building.id] += 1;
    renderShelter();
    $('building-grid').querySelector('[data-upgrade="' + building.id + '"]').focus({ preventScroll: true });
    notify(building.name + ' upgraded. ' + building.detail(state.buildings[building.id]) + '.');
  });
  $('hero-roster').addEventListener('click', (event) => {
    const select = event.target.closest('[data-select]');
    const train = event.target.closest('[data-train]');
    if (activeRun) return;
    if (select && !select.disabled) {
      state.hero = select.dataset.select;
      renderShelter();
      $('hero-roster').querySelector('[data-train="' + state.hero + '"]').focus({ preventScroll: true });
      notify(heroes.find((hero) => hero.id === state.hero).name + ' will lead your next road crew.');
    } else if (train && !train.disabled) {
      const id = train.dataset.train;
      if (state.levels[id] >= maxLevel || !spend(trainCost(id))) return;
      state.levels[id] += 1;
      renderShelter();
      $('hero-roster').querySelector('[data-train="' + id + '"]').focus({ preventScroll: true });
      notify(heroes.find((hero) => hero.id === id).name + ' trained to level ' + state.levels[id] + '.');
    }
  });
  $('deploy-button').addEventListener('click', startRun);
  $('contribute-button').addEventListener('click', contribute);
  $('relay-button').addEventListener('click', contribute);
  $('commander-button').addEventListener('click', () => notify('Commander Nova · local practice profile. Refresh the page to restart all progress.'));
  $('return-shelter').addEventListener('click', () => showView('shelter-view'));
  $('lane-grid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-lane]');
    if (button && !button.disabled) chooseLane(Number(button.dataset.lane));
  });
  $('modal-close').addEventListener('click', closeResult);
  $('result-continue').addEventListener('click', closeResult);
  document.addEventListener('keydown', (event) => {
    if (!$('result-modal').hidden) {
      if (event.key === 'Escape') { event.preventDefault(); closeResult(); }
      if (event.key === 'Tab') {
        const first = $('modal-close');
        const last = $('result-continue');
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (!activeRun || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const lanes = { '1': 0, a: 0, ArrowLeft: 0, '2': 1, s: 1, ArrowDown: 1, '3': 2, d: 2, ArrowRight: 2 };
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (Object.hasOwn(lanes, key)) { event.preventDefault(); chooseLane(lanes[key]); }
    else if (event.key === 'Escape') { event.preventDefault(); showView('shelter-view'); }
  });
  window.addEventListener('resize', fitCanvas);
  renderShelter();
  showView('shelter-view', false);
})();
