(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('battlefield');
  const ctx = canvas.getContext('2d');
  const WORLD = { w: 1100, h: 660 };
  const PROFILE_KEY = 'northern-front-field-profile-v1';
  const branches = {
    ground: {
      label: 'GROUND FORCES', country: 'NORTHERN ALLIANCE · TEST RANGE', name: 'R-4 Ridgeback', art: 'GROUND · RECON UNIT', shape: 'tank-shape', description: 'A steady medium vehicle with a balanced gun and dependable protection.', speed: 58, fire: 72, armor: 76, mobility: 'SPEED', unit: 'KM/H', weapon: '75 MM · AP', ammo: 8, reserve: 24, interval: 0.82, range: 415, damage: 28, ability: 'HULL DOWN', abilityIcon: '⬟', abilityText: 'BRACE · 6 SEC', hp: 100, altitude: false, start: { x: 170, y: 335 }
    },
    air: {
      label: 'AVIATION', country: 'NORTHERN ALLIANCE · FLIGHT SCHOOL', name: 'F-8 Coyote', art: 'AVIATION · FIGHTER', shape: 'air-shape', description: 'A quick fighter that trades protection for speed, altitude, and sharp turns.', speed: 88, fire: 79, armor: 38, mobility: 'SPEED', unit: 'KM/H', weapon: '20 MM · BELT', ammo: 45, reserve: 135, interval: 0.19, range: 465, damage: 9, ability: 'AFTERBURNER', abilityIcon: '✦', abilityText: 'BOOST · 4 SEC', hp: 78, altitude: true, start: { x: 170, y: 290 }
    },
    naval: {
      label: 'NAVAL FORCES', country: 'NORTHERN ALLIANCE · COASTAL FLEET', name: 'S-07 Shoalrunner', art: 'NAVAL · PATROL CRAFT', shape: 'naval-shape', description: 'A light patrol craft with a broad firing arc and an emergency repair crew.', speed: 66, fire: 65, armor: 62, mobility: 'SPEED', unit: 'KNOTS', weapon: 'DECK GUN · HE', ammo: 12, reserve: 36, interval: 0.62, range: 485, damage: 18, ability: 'REPAIR CREW', abilityIcon: '✚', abilityText: 'RESTORE · 22 HULL', hp: 110, altitude: false, start: { x: 170, y: 515 }
    }
  };
  const pointDefs = [
    { id: 'a', name: 'North Ridge', x: 330, y: 160, radius: 71 },
    { id: 'b', name: 'Relay Station', x: 590, y: 335, radius: 79 },
    { id: 'c', name: 'Lower Crossing', x: 825, y: 505, radius: 72 }
  ];
  const state = {
    branch: 'ground', active: false, elapsed: 0, timeLeft: 180, lastFrame: 0, lastHud: 0,
    blue: 0, red: 0, kills: 0, captures: 0, profile: loadProfile(), player: null,
    allies: [], enemies: [], points: [], traces: [], pressed: new Set(), fireHeld: false,
    fireClock: 0, reloadUntil: 0, abilityReadyAt: 0, abilityUntil: 0, spotUntil: 0,
    toastTimer: 0, damageTimer: 0, canvasRect: null, moveSpeed: 0, altitude: 1200,
    finished: false
  };

  function loadProfile() {
    try {
      const value = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
      return { rp: Object.assign({ ground: 0, air: 0, naval: 0 }, value.rp || {}), clears: Number.isFinite(value.clears) ? value.clears : 0 };
    } catch (_error) { return { rp: { ground: 0, air: 0, naval: 0 }, clears: 0 }; }
  }
  function saveProfile() { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile)); } catch (_error) { /* Local progress is optional. */ } }
  function vehicle() { return branches[state.branch]; }
  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function angleDifference(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }

  function selectBranch(branch) {
    if (state.active || !branches[branch]) return;
    state.branch = branch;
    const v = vehicle();
    document.querySelectorAll('[data-branch]').forEach((button) => {
      const chosen = button.dataset.branch === branch;
      button.classList.toggle('selected', chosen);
      button.setAttribute('aria-pressed', String(chosen));
    });
    $('vehicle-country').textContent = v.country;
    $('vehicle-name').textContent = v.name;
    $('vehicle-description').textContent = v.description;
    $('vehicle-art-label').textContent = v.art;
    $('vehicle-shape').className = 'art-vehicle ' + v.shape;
    $('stat-speed').textContent = String(v.speed);
    $('stat-fire').textContent = String(v.fire);
    $('stat-armor').textContent = String(v.armor);
    document.querySelector('#stat-speed + i u')?.style.setProperty('width', v.speed + '%');
    document.querySelector('#stat-fire + i u')?.style.setProperty('width', v.fire + '%');
    document.querySelector('#stat-armor + i u')?.style.setProperty('width', v.armor + '%');
    $('battle-mode-label').textContent = '· ' + v.label;
    $('squad-vehicle-name').textContent = v.name.toUpperCase() + ' · READY';
    $('weapon-label').textContent = v.weapon;
    $('mobility-label').textContent = v.mobility;
    $('speed-unit').textContent = v.unit;
    $('altitude-readout').hidden = !v.altitude;
    $('ability-icon').textContent = v.abilityIcon;
    $('ability-name').textContent = v.ability;
    $('ability-caption').textContent = v.abilityText;
    $('header-status').textContent = 'READY FOR DEPLOYMENT';
    renderResearch();
    draw();
  }

  function renderResearch() {
    const v = vehicle();
    const earned = Math.max(0, state.profile.rp[state.branch] || 0);
    const goal = 180;
    const pct = Math.min(100, Math.round(earned / goal * 100));
    const names = { ground: 'Vanguard vehicle', air: 'Strike aircraft', naval: 'Escort vessel' };
    $('research-name').textContent = names[state.branch];
    $('research-current').textContent = v.name.toUpperCase();
    $('research-percent').textContent = pct + '%';
    $('research-bar').style.width = pct + '%';
    $('rp-total').textContent = String(earned);
    $('research-note').textContent = earned >= goal ? 'Field research target reached in this local profile.' : 'Local field notes toward the next ' + v.label.toLowerCase() + ' research target.';
  }

  function makeActors() {
    const allyPositions = [
      { x: 230, y: 220 }, { x: 230, y: 445 }, { x: 105, y: 405 }
    ];
    state.allies = allyPositions.map((p, i) => ({ x: p.x, y: p.y, angle: 0.1 * i, alive: true, id: i, side: 'blue', cooldown: 1.4 + i * 0.5 }));
    const enemyPositions = [
      { x: 880, y: 135 }, { x: 900, y: 270 }, { x: 940, y: 470 }, { x: 715, y: 120 }, { x: 760, y: 570 }, { x: 1030, y: 350 }
    ];
    state.enemies = enemyPositions.map((p, i) => ({ x: p.x, y: p.y, angle: Math.PI, hp: 100, alive: true, id: i, cooldown: 1.4 + i * 0.23, respawn: 0, speed: 20 + i % 3 * 4, markedUntil: 0 }));
    state.points = pointDefs.map((p) => Object.assign({}, p, { meter: 0, owner: 'neutral' }));
    state.traces = [];
  }

  function startBattle() {
    const v = vehicle();
    state.active = true; state.finished = false; state.elapsed = 0; state.timeLeft = 180;
    state.blue = 0; state.red = 0; state.kills = 0; state.captures = 0; state.fireClock = 0;
    state.reloadUntil = 0; state.abilityUntil = 0; state.abilityReadyAt = 0; state.spotUntil = 0; state.pressed.clear(); state.fireHeld = false;
    state.player = { x: v.start.x, y: v.start.y, angle: 0, hp: v.hp, maxHp: v.hp, crew: 4, ammo: v.ammo, reserve: v.reserve, speed: 0, lives: 2, alive: true, damagedAt: 0 };
    state.altitude = 1200;
    makeActors();
    $('start-overlay').hidden = true; $('result-overlay').hidden = true;
    $('battle-phase').textContent = 'OPERATION ACTIVE'; $('header-status').textContent = 'DEPLOYED · RIME VALLEY';
    $('ability-button').disabled = false; $('fire-button').disabled = false;
    $('battle-mode-label').textContent = '· ' + v.label;
    $('match-state')?.classList.remove('hidden');
    toast('Deploy and move toward a marked sector.');
    updateHud(true); draw();
    state.lastFrame = performance.now();
    requestAnimationFrame(frame);
  }

  function endBattle(won) {
    if (!state.active || state.finished) return;
    state.active = false; state.finished = true; state.fireHeld = false; state.pressed.clear();
    const earned = Math.max(18, Math.round(state.blue * 0.8 + state.kills * 6 + state.captures * 12));
    state.profile.rp[state.branch] = Math.max(0, state.profile.rp[state.branch] || 0) + earned;
    if (won) state.profile.clears += 1;
    saveProfile(); renderResearch();
    $('result-kicker').textContent = won ? 'FRONT SECURED' : 'FIELD EXERCISE COMPLETE';
    $('result-title').textContent = won ? 'OBJECTIVE SECURED' : (state.blue === state.red ? 'DRAW ON THE FRONT' : 'EXERCISE ENDED');
    $('result-copy').textContent = won ? 'Your section and allied units held the line.' : 'Your field notes are saved. Select a branch and deploy again.';
    $('result-kills').textContent = String(state.kills); $('result-captures').textContent = String(state.captures); $('result-rp').textContent = String(earned);
    $('result-overlay').hidden = false; $('battle-phase').textContent = won ? 'VICTORY' : 'RETURNING TO HANGAR'; $('header-status').textContent = 'EXERCISE COMPLETE';
    $('ability-button').disabled = true; $('fire-button').disabled = true;
    updateHud(true); draw();
  }

  function movePlayer(dt) {
    const p = state.player, v = vehicle();
    if (!p || !p.alive) return;
    let dx = 0, dy = 0;
    if (state.pressed.has('up')) dy -= 1;
    if (state.pressed.has('down')) dy += 1;
    if (state.pressed.has('left')) dx -= 1;
    if (state.pressed.has('right')) dx += 1;
    const magnitude = Math.hypot(dx, dy);
    if (magnitude > 0) {
      dx /= magnitude; dy /= magnitude;
      p.angle = Math.atan2(dy, dx);
      const boost = state.branch === 'air' && performance.now() < state.abilityUntil ? 1.65 : 1;
      const actualSpeed = (v.speed * 2.1) * boost;
      p.x = clamp(p.x + dx * actualSpeed * dt, 30, WORLD.w - 30);
      p.y = clamp(p.y + dy * actualSpeed * dt, 30, WORLD.h - 30);
      p.speed = actualSpeed * 0.72;
    } else {
      p.speed = Math.max(0, p.speed - 50 * dt);
    }
    if (state.branch === 'air') {
      if (state.pressed.has('climb')) state.altitude = clamp(state.altitude + 300 * dt, 300, 5000);
      if (state.pressed.has('dive')) state.altitude = clamp(state.altitude - 300 * dt, 300, 5000);
    }
  }

  function nearestEnemyInSight() {
    const p = state.player;
    let best = null, bestD = Infinity;
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;
      const distance = dist(p, enemy);
      const angle = Math.atan2(enemy.y - p.y, enemy.x - p.x);
      if (distance <= vehicle().range && Math.abs(angleDifference(angle, p.angle)) < 0.22 && distance < bestD) { best = enemy; bestD = distance; }
    }
    return best;
  }

  function shoot(now) {
    const p = state.player, v = vehicle();
    if (!state.active || !p || !p.alive || now < state.fireClock || state.reloadUntil > now) return;
    if (p.ammo <= 0) { reload(now); return; }
    p.ammo -= 1; state.fireClock = now + v.interval * 1000;
    const target = nearestEnemyInSight();
    let end = { x: p.x + Math.cos(p.angle) * v.range, y: p.y + Math.sin(p.angle) * v.range };
    if (target) {
      end = { x: target.x, y: target.y };
      target.hp -= v.damage;
      target.markedUntil = now + 1200;
      if (target.hp <= 0) {
        target.alive = false; target.respawn = now + 7500; state.kills += 1; state.blue += 5;
        toast('Hostile vehicle disabled · +5 battle points');
      } else toast('Hit confirmed · target damaged');
    }
    state.traces.push({ x1: p.x, y1: p.y, x2: end.x, y2: end.y, until: now + 120 });
    if (p.ammo === 0 && p.reserve > 0) reload(now + 280);
  }

  function reload(now) {
    const p = state.player;
    if (!p || state.reloadUntil > now || p.reserve <= 0 || p.ammo >= vehicle().ammo) return;
    state.reloadUntil = now + (state.branch === 'air' ? 1250 : 1800);
    toast('Reloading main armament…');
  }

  function finishReload(now) {
    const p = state.player;
    if (!p || !state.reloadUntil || now < state.reloadUntil) return;
    const count = Math.min(vehicle().ammo - p.ammo, p.reserve);
    p.ammo += count; p.reserve -= count; state.reloadUntil = 0;
    toast('Armament ready');
  }

  function activateAbility(now) {
    const p = state.player;
    if (!state.active || !p || now < state.abilityReadyAt) return;
    if (state.branch === 'ground') {
      state.abilityUntil = now + 6000; state.abilityReadyAt = now + 16000; toast('Hull down · reduced incoming damage');
    } else if (state.branch === 'air') {
      state.abilityUntil = now + 4000; state.abilityReadyAt = now + 12000; toast('Afterburner engaged');
    } else {
      const restore = Math.min(22, p.maxHp - p.hp); p.hp += restore; state.abilityReadyAt = now + 22000; toast('Repair crew restored ' + restore + ' hull');
    }
  }

  function spotTarget(now) {
    if (!state.active) return;
    let best = null, bestD = Infinity;
    for (const e of state.enemies) { if (!e.alive) continue; const d = dist(state.player, e); if (d < bestD) { bestD = d; best = e; } }
    if (best && bestD < 470) { best.markedUntil = now + 3500; state.blue += 1; toast('Target spotted · allied section notified'); }
    else toast('No hostile unit in spotting range');
  }

  function updateEnemies(dt, now) {
    for (const enemy of state.enemies) {
      if (!enemy.alive) {
        if (enemy.respawn && now >= enemy.respawn) { enemy.alive = true; enemy.hp = 100; enemy.x = 820 + Math.random() * 220; enemy.y = 70 + Math.random() * 520; enemy.respawn = 0; }
        continue;
      }
      let targetPoint = state.points[0];
      for (const point of state.points) if (point.owner !== 'red' && dist(enemy, point) < dist(enemy, targetPoint)) targetPoint = point;
      const toPoint = Math.atan2(targetPoint.y - enemy.y, targetPoint.x - enemy.x);
      enemy.angle = toPoint;
      const pd = dist(enemy, state.player);
      if (pd > 145) { enemy.x += Math.cos(toPoint) * enemy.speed * dt; enemy.y += Math.sin(toPoint) * enemy.speed * dt; }
      if (pd < (state.branch === 'air' ? 380 : 310)) {
        enemy.cooldown -= dt;
        if (enemy.cooldown <= 0) {
          enemy.cooldown = 1.5 + Math.random() * 0.7;
          const accuracy = 0.56 + Math.random() * 0.22;
          if (Math.random() < accuracy) damagePlayer(state.branch === 'naval' ? 10 : state.branch === 'ground' ? 12 : 8, now);
        }
      }
      if (dist(enemy, targetPoint) < targetPoint.radius * 0.65) targetPoint.meter = clamp(targetPoint.meter - 0.045 * dt, -1, 1);
    }
  }

  function damagePlayer(amount, now) {
    const p = state.player;
    if (!p || !p.alive) return;
    if (state.branch === 'ground' && now < state.abilityUntil) amount *= 0.35;
    p.hp = Math.max(0, p.hp - amount); p.damagedAt = now; state.damageTimer = now + 150;
    $('damage-flash').classList.add('on');
    if (p.hp <= 0) {
      p.lives -= 1;
      if (p.lives >= 0) {
        p.hp = p.maxHp * 0.72; p.ammo = Math.min(vehicle().ammo, p.ammo + Math.floor(vehicle().ammo / 2)); p.x = vehicle().start.x; p.y = vehicle().start.y; state.abilityUntil = 0; toast('Crew redeployed · remaining sorties: ' + (p.lives + 1));
      } else { endBattle(false); }
    }
  }

  function updatePoints(dt) {
    for (const point of state.points) {
      let blueCount = dist(state.player, point) < point.radius ? 1 : 0;
      let redCount = 0;
      for (const ally of state.allies) if (ally.alive && dist(ally, point) < point.radius) blueCount += 1;
      for (const enemy of state.enemies) if (enemy.alive && dist(enemy, point) < point.radius) redCount += 1;
      const pressure = blueCount - redCount;
      if (pressure !== 0) point.meter = clamp(point.meter + Math.sign(pressure) * Math.min(0.16, Math.abs(pressure) * 0.055) * dt, -1, 1);
      if (point.meter >= 1 && point.owner !== 'blue') { point.owner = 'blue'; state.captures += 1; toast(point.name + ' secured by allies'); }
      else if (point.meter <= -1 && point.owner !== 'red') { point.owner = 'red'; toast(point.name + ' lost to opposition'); }
      else if (point.meter > -0.94 && point.meter < 0.94) point.owner = 'neutral';
      if (point.owner === 'blue') state.blue += 0.85 * dt;
      else if (point.owner === 'red') state.red += 0.85 * dt;
    }
  }

  function frame(now) {
    if (!state.active) return;
    const dt = Math.min(0.05, Math.max(0, (now - state.lastFrame) / 1000));
    state.lastFrame = now; state.elapsed += dt; state.timeLeft = Math.max(0, 180 - state.elapsed);
    movePlayer(dt); updateEnemies(dt, now); updatePoints(dt); finishReload(now);
    if (state.fireHeld) shoot(now);
    state.traces = state.traces.filter((trace) => trace.until > now);
    if (now > state.damageTimer) $('damage-flash').classList.remove('on');
    if (state.blue >= 100 || state.red >= 100) { endBattle(state.blue >= state.red); return; }
    if (state.timeLeft <= 0) { endBattle(state.blue >= state.red); return; }
    if (now - state.lastHud > 120) { updateHud(false); state.lastHud = now; }
    draw(); requestAnimationFrame(frame);
  }

  function updateHud(force) {
    const p = state.player, running = !!(state.active && p);
    $('blue-score').textContent = String(Math.floor(state.blue)); $('red-score').textContent = String(Math.floor(state.red));
    $('blue-score-bar').style.width = Math.min(100, state.blue) + '%'; $('red-score-bar').style.width = Math.min(100, state.red) + '%';
    $('timer').textContent = Math.floor(state.timeLeft / 60).toString().padStart(2, '0') + ':' + Math.floor(state.timeLeft % 60).toString().padStart(2, '0');
    $('objective-status').textContent = state.points.filter((point) => point.owner === 'blue').length + ' ALLIED · ' + state.points.filter((point) => point.owner === 'red').length + ' HOSTILE';
    for (const point of state.points) {
      const row = $('point-row-' + point.id); row.classList.toggle('owned-blue', point.owner === 'blue'); row.classList.toggle('owned-red', point.owner === 'red');
      $('point-owner-' + point.id).textContent = point.owner.toUpperCase();
    }
    if (p) {
      $('health-value').textContent = String(Math.ceil(p.hp)); $('health-bar').style.width = (p.hp / p.maxHp * 100) + '%';
      $('crew-value').textContent = String(Math.max(0, p.lives + 2)); $('crew-bar').style.width = (Math.max(0, p.lives + 2) / 4 * 100) + '%';
      $('speed-value').textContent = String(Math.round(p.speed)); $('ammo-value').textContent = String(p.ammo); $('reserve-value').textContent = String(p.reserve);
      $('altitude-value').textContent = String(Math.round(state.altitude));
    } else {
      $('health-value').textContent = String(vehicle().hp); $('health-bar').style.width = '100%'; $('crew-value').textContent = '4'; $('crew-bar').style.width = '100%'; $('speed-value').textContent = '0'; $('ammo-value').textContent = String(vehicle().ammo); $('reserve-value').textContent = String(vehicle().reserve);
    }
    $('fire-button').disabled = !running; $('ability-button').disabled = !running || (state.abilityReadyAt > performance.now());
    $('ability-caption').textContent = state.abilityReadyAt > performance.now() ? 'RECHARGING' : vehicle().abilityText;
    $('battle-phase').textContent = running ? 'OPERATION ACTIVE' : (state.finished ? 'EXERCISE COMPLETE' : 'HANGAR');
    if (force) renderResearch();
  }

  function toast(message) {
    const node = $('toast'); node.textContent = message; node.classList.add('visible');
    window.clearTimeout(state.toastTimer); state.toastTimer = window.setTimeout(() => node.classList.remove('visible'), 1750);
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    state.canvasRect = rect;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(canvas.width / WORLD.w, 0, 0, canvas.height / WORLD.h, 0, 0);
    draw();
  }

  function draw() {
    const sx = canvas.width / WORLD.w, sy = canvas.height / WORLD.h;
    if (!canvas.width || !canvas.height) return;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    drawMap(); drawObjectives(); drawActors(); drawTraces(); drawReticle();
  }

  function drawMap() {
    const branch = state.branch;
    ctx.clearRect(0, 0, WORLD.w, WORLD.h);
    if (branch === 'naval') {
      const sea = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h); sea.addColorStop(0, '#345760'); sea.addColorStop(.48, '#436a70'); sea.addColorStop(1, '#2b4b56'); ctx.fillStyle = sea; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
      for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.ellipse((i * 137 + 55) % WORLD.w, (i * 89 + 48) % WORLD.h, 54 + i % 4 * 12, 9, -0.15, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(194,213,194,.10)'; ctx.lineWidth = 2; ctx.stroke(); }
      island(190, 85, 260, 115, '#737861'); island(680, 440, 350, 175, '#68725e'); island(920, 190, 140, 85, '#81816b');
    } else {
      const ground = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h); ground.addColorStop(0, branch === 'air' ? '#747e70' : '#707760'); ground.addColorStop(.55, '#676e58'); ground.addColorStop(1, '#505e50'); ctx.fillStyle = ground; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
      ctx.fillStyle = 'rgba(194,197,160,.12)';
      for (let i = 0; i < 25; i++) { const x = (i * 191 + 44) % WORLD.w, y = (i * 107 + 27) % WORLD.h; ctx.beginPath(); ctx.ellipse(x, y, 65 + i % 3 * 12, 18 + i % 5 * 3, (i % 6) * .3, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(0, 510); ctx.bezierCurveTo(240, 440, 280, 260, 530, 310); ctx.bezierCurveTo(740, 355, 835, 130, 1100, 148); ctx.strokeStyle = '#827d62'; ctx.lineWidth = 36; ctx.stroke(); ctx.strokeStyle = '#b1a77a'; ctx.lineWidth = 2; ctx.setLineDash([11, 11]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(54,65,57,.28)'; ctx.beginPath(); ctx.moveTo(285, 0); ctx.lineTo(430, 0); ctx.lineTo(565, 660); ctx.lineTo(420, 660); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 9; i++) { const x = 85 + i * 117, y = 58 + (i % 3) * 188; drawBuilding(x, y, 48 + (i % 3) * 8, 26 + (i % 2) * 10); }
    }
    ctx.strokeStyle = 'rgba(233,235,218,.07)'; ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD.w; x += 55) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD.h); ctx.stroke(); }
    for (let y = 0; y <= WORLD.h; y += 55) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.w, y); ctx.stroke(); }
    const g = ctx.createRadialGradient(WORLD.w / 2, WORLD.h / 2, 160, WORLD.w / 2, WORLD.h / 2, 790); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,14,16,.33)'); ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  }

  function island(x, y, rx, ry, color) {
    ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.bezierCurveTo(x - rx * .75, y - ry * .95, x - rx * .25, y - ry * .75, x + rx * .12, y - ry); ctx.bezierCurveTo(x + rx * .75, y - ry * .8, x + rx, y - ry * .2, x + rx * .83, y + ry * .3); ctx.bezierCurveTo(x + rx * .5, y + ry, x - rx * .3, y + ry * .85, x - rx * .9, y + ry * .4); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#b0a67a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(36,52,43,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 6, rx * .58, ry * .34, -.1, 0, Math.PI * 2); ctx.fill();
  }

  function drawBuilding(x, y, w, h) {
    ctx.fillStyle = '#596052'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#999278'; ctx.fillRect(x - 2, y - 3, w + 4, 5); ctx.strokeStyle = 'rgba(27,35,30,.55)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#3d4941'; for (let i = 0; i < Math.floor(w / 15); i++) ctx.fillRect(x + 8 + i * 14, y + 8, 5, 4);
  }

  function drawObjectives() {
    if (!state.points.length) state.points = pointDefs.map((p) => Object.assign({}, p, { meter: 0, owner: 'neutral' }));
    const now = performance.now();
    for (const point of state.points) {
      const progress = (Math.abs(point.meter));
      const color = point.owner === 'blue' ? '#76c4db' : point.owner === 'red' ? '#e08474' : '#ddc475';
      ctx.beginPath(); ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2); ctx.fillStyle = 'rgba(13,24,26,.16)'; ctx.fill(); ctx.setLineDash([7, 5]); ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(point.x, point.y, point.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress); ctx.lineWidth = 3; ctx.strokeStyle = point.meter >= 0 ? '#81c4d3' : '#dd8370'; ctx.stroke();
      const pulse = 1 + Math.sin(now / 350 + point.x) * .09;
      ctx.save(); ctx.translate(point.x, point.y); ctx.scale(pulse, pulse); ctx.fillStyle = '#e6d18c'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(13, 0); ctx.lineTo(0, 13); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#263036'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(point.id.toUpperCase(), 0, 1); ctx.restore();
      ctx.fillStyle = '#f0eddb'; ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText(point.name.toUpperCase(), point.x, point.y - point.radius - 10);
    }
  }

  function drawActors() {
    for (const ally of state.allies) if (ally.alive) drawUnit(ally, 'blue', false);
    for (const enemy of state.enemies) if (enemy.alive) drawUnit(enemy, 'red', false);
    if (state.player) drawUnit(state.player, 'blue', true);
  }

  function drawUnit(unit, side, isPlayer) {
    const branch = state.branch, color = side === 'blue' ? '#77c2d5' : '#dc806f';
    ctx.save(); ctx.translate(unit.x, unit.y); ctx.rotate(unit.angle || 0);
    ctx.globalAlpha = isPlayer ? 1 : .9;
    if (branch === 'ground') {
      ctx.fillStyle = '#26332d'; ctx.fillRect(-18, -12, 36, 24); ctx.fillStyle = color; ctx.fillRect(-13, -9, 26, 18); ctx.fillStyle = side === 'blue' ? '#a6a77c' : '#b78268'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#282e2b'; ctx.fillRect(4, -2, 20, 4);
    } else if (branch === 'air') {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(21, 0); ctx.lineTo(4, -4); ctx.lineTo(-3, -16); ctx.lineTo(-8, -15); ctx.lineTo(-6, -4); ctx.lineTo(-19, -2); ctx.lineTo(-20, 2); ctx.lineTo(-6, 4); ctx.lineTo(-8, 15); ctx.lineTo(-3, 16); ctx.lineTo(4, 4); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#293632'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(14, 10); ctx.lineTo(-19, 8); ctx.lineTo(-23, 0); ctx.lineTo(-19, -8); ctx.lineTo(14, -10); ctx.closePath(); ctx.fill(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(11, 7); ctx.lineTo(-15, 6); ctx.lineTo(-19, 0); ctx.lineTo(-15, -6); ctx.lineTo(11, -7); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e0d1a1'; ctx.fillRect(-2, -3, 12, 6);
    }
    if (isPlayer) { ctx.strokeStyle = '#f8e8a7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#f5e8bd'; ctx.font = '9px monospace'; ctx.textAlign = 'center'; ctx.fillText('YOU', 0, 34); }
    if (unit.hp != null && !isPlayer) { ctx.rotate(-(unit.angle || 0)); ctx.fillStyle = '#1b292d'; ctx.fillRect(-15, -25, 30, 3); ctx.fillStyle = side === 'red' ? '#d58170' : '#83bfce'; ctx.fillRect(-15, -25, 30 * (unit.hp / 100), 3); }
    if (!isPlayer && unit.markedUntil > performance.now()) { ctx.rotate(-(unit.angle || 0)); ctx.strokeStyle = '#ffda76'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }

  function drawTraces() {
    const now = performance.now();
    for (const trace of state.traces) { const alpha = Math.max(0, (trace.until - now) / 120); ctx.globalAlpha = alpha; ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(trace.x1, trace.y1); ctx.lineTo(trace.x2, trace.y2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }

  function drawReticle() {
    if (!state.player || !state.active) return;
    const p = state.player, x = p.x + Math.cos(p.angle) * 80, y = p.y + Math.sin(p.angle) * 80;
    ctx.strokeStyle = '#fff2bf'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.moveTo(x - 13, y); ctx.lineTo(x - 5, y); ctx.moveTo(x + 5, y); ctx.lineTo(x + 13, y); ctx.moveTo(x, y - 13); ctx.lineTo(x, y - 5); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 13); ctx.stroke();
  }

  function aimAt(event) {
    if (!state.player || !state.canvasRect) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * WORLD.w, y = (event.clientY - rect.top) / rect.height * WORLD.h;
    state.player.angle = Math.atan2(y - state.player.y, x - state.player.x); draw();
  }

  function setMove(key, active) {
    if (active) state.pressed.add(key); else state.pressed.delete(key);
  }

  function handleKey(event, down) {
    const key = event.key.toLowerCase();
    const map = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', r: 'reload', f: 'dive', c: 'climb' };
    if (map[key]) { event.preventDefault(); if (map[key] === 'reload' && down) reload(performance.now()); else if (map[key] === 'climb' || map[key] === 'dive') setMove(map[key], down); else setMove(map[key], down); }
    if (key === ' ' || key === 'spacebar') { event.preventDefault(); state.fireHeld = down; }
    if (down && key === 'q') activateAbility(performance.now());
    if (down && key === 'e') spotTarget(performance.now());
    if (down && key === 'enter' && !state.active && !state.finished) startBattle();
    if (down && key === 'tab' && !state.active) { event.preventDefault(); const order = ['ground', 'air', 'naval']; selectBranch(order[(order.indexOf(state.branch) + 1) % order.length]); }
  }

  document.querySelectorAll('[data-branch]').forEach((button) => button.addEventListener('click', () => selectBranch(button.dataset.branch)));
  $('launch-button').addEventListener('click', startBattle);
  $('overlay-deploy').addEventListener('click', startBattle);
  $('again-button').addEventListener('click', () => { state.finished = false; $('result-overlay').hidden = true; $('start-overlay').hidden = false; $('battle-phase').textContent = 'HANGAR'; $('header-status').textContent = 'READY FOR DEPLOYMENT'; state.player = null; makeActors(); updateHud(true); draw(); });
  $('fire-button').addEventListener('pointerdown', (event) => { if (!state.active) return; event.preventDefault(); $('fire-button').setPointerCapture?.(event.pointerId); state.fireHeld = true; });
  $('fire-button').addEventListener('pointerup', () => { state.fireHeld = false; });
  $('fire-button').addEventListener('pointercancel', () => { state.fireHeld = false; });
  $('ability-button').addEventListener('click', () => activateAbility(performance.now()));
  canvas.addEventListener('pointermove', aimAt);
  canvas.addEventListener('pointerdown', (event) => { if (!state.active) return; aimAt(event); state.fireHeld = true; });
  canvas.addEventListener('pointerup', () => { state.fireHeld = false; });
  canvas.addEventListener('pointercancel', () => { state.fireHeld = false; });
  document.querySelectorAll('[data-move]').forEach((button) => {
    const direction = button.dataset.move;
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); button.setPointerCapture?.(event.pointerId); setMove(direction, true); button.classList.add('pressed'); });
    const release = () => { setMove(direction, false); button.classList.remove('pressed'); };
    button.addEventListener('pointerup', release); button.addEventListener('pointercancel', release); button.addEventListener('lostpointercapture', release);
  });
  document.addEventListener('keydown', (event) => handleKey(event, true));
  document.addEventListener('keyup', (event) => handleKey(event, false));
  window.addEventListener('blur', () => { state.pressed.clear(); state.fireHeld = false; });
  window.addEventListener('resize', resizeCanvas);
  selectBranch('ground'); resizeCanvas(); makeActors(); updateHud(true); draw();
})();
