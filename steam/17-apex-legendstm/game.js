(() => {
  'use strict';

  const W = 1000;
  const H = 562.5;
  const $ = (id) => document.getElementById(id);
  const canvas = $('arena');
  const ctx = canvas.getContext('2d');
  const arenaFrame = document.querySelector('.arena-frame');
  const legendData = {
    phase: { name: 'PHASE', role: 'SKIRMISHER', ability: 'PHASE BURST', symbol: '◈', description: 'Dash toward your aim and ignore damage briefly.', color: '#ed8a66' },
    medic: { name: 'MEDIC', role: 'SUPPORT', ability: 'SQUAD PATCH', symbol: '✚', description: 'Restore health to nearby squadmates.', color: '#8bd1a4' },
    scout: { name: 'SCOUT', role: 'RECON', ability: 'THREAT PULSE', symbol: '⌖', description: 'Reveal rival positions and slow nearby targets.', color: '#77c9e4' }
  };
  const sites = {
    north: { name: 'NORTH DOCKS', x: 150, y: 130, note: 'LOW RISK · LIGHT LOOT' },
    relay: { name: 'RELAY YARD', x: 500, y: 310, note: 'CONTESTED · SUPPLIES' },
    ridge: { name: 'GLASS RIDGE', x: 840, y: 130, note: 'HIGH GROUND · RISKY' }
  };

  const state = {
    phase: 'lobby', selectedLegend: 'phase', selectedSite: 'north',
    time: 0, remaining: 240, ringRadius: 455, ringPhase: 1,
    lastFrame: 0, lastUi: 0, fireHeld: false, toastTimer: 0,
    abilityCooldown: 0, invulnerable: 0, kills: 0, score: 0,
    player: null, allies: [], enemies: [], bullets: [], loot: [], effects: [],
    keys: Object.create(null), moveButtons: Object.create(null), aim: { x: 700, y: 270 },
    matchSeed: 1, record: { drops: 0, wins: 0, knocks: 0 }
  };
  const enemyNames = ['KITE', 'VEX', 'NOVA', 'ASH', 'MOSS', 'FLINT'];
  const enemyGroups = ['DUST', 'DUST', 'NOVA', 'NOVA', 'ECHO', 'ECHO'];
  const spawnPoints = [
    [800, 450], [854, 420], [400, 80], [452, 112], [720, 210], [760, 250]
  ];
  const lootSeed = [
    { x: 245, y: 225, type: 'shield cell', amount: 25 },
    { x: 330, y: 465, type: 'syringe', amount: 30 },
    { x: 715, y: 430, type: 'light ammo', amount: 36 },
    { x: 660, y: 140, type: 'shield cell', amount: 25 },
    { x: 470, y: 240, type: 'syringe', amount: 30 },
    { x: 170, y: 205, type: 'light ammo', amount: 36 },
    { x: 810, y: 325, type: 'syringe', amount: 30 }
  ];
  const gameKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'q', 'e', 'r']);

  function safeGetRecord() {
    try {
      const saved = JSON.parse(localStorage.getItem('frontier-drop-record') || '{}');
      state.record = { drops: Number(saved.drops) || 0, wins: Number(saved.wins) || 0, knocks: Number(saved.knocks) || 0 };
    } catch (_) { /* Private browsing or blocked storage: the match still works. */ }
  }
  function saveRecord() {
    try { localStorage.setItem('frontier-drop-record', JSON.stringify(state.record)); } catch (_) { /* Local score is optional. */ }
  }
  function updateRecord() {
    $('record-line').textContent = state.record.drops ? state.record.wins + ' CHAMPION · ' + state.record.knocks + ' KNOCKDOWNS · ' + state.record.drops + ' DROPS' : 'No drops logged';
  }
  function setLegend(key) {
    if (!legendData[key] || state.phase !== 'lobby') return;
    state.selectedLegend = key;
    document.querySelectorAll('.legend-card').forEach((button) => {
      const selected = button.dataset.legend === key;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const legend = legendData[key];
    $('ability-name').textContent = legend.ability;
    $('ability-copy').textContent = legend.description;
    $('ability-symbol').textContent = legend.symbol;
    $('tactical-symbol').textContent = legend.symbol;
    $('tactical-label').textContent = legend.ability;
    $('selected-legend-name').textContent = legend.name;
    $('player-squad-health').style.width = '100%';
  }
  function setSite(key) {
    if (!sites[key] || state.phase !== 'lobby') return;
    state.selectedSite = key;
    document.querySelectorAll('.site-button').forEach((button) => {
      const selected = button.dataset.site === key;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    addFeed('DROP SITE', sites[key].name + ' selected. Squad standing by.');
  }
  function addFeed(tag, message) {
    const row = document.createElement('p');
    const index = String(document.querySelectorAll('#feed-list p').length + 1).padStart(2, '0');
    const mark = document.createElement('i');
    mark.textContent = tag === 'YOU' ? '✦' : index;
    const text = document.createElement('span');
    text.textContent = message;
    row.append(mark, text);
    $('feed-list').prepend(row);
    while ($('feed-list').children.length > 5) $('feed-list').lastElementChild.remove();
  }
  function toast(message, duration) {
    const box = $('toast');
    box.textContent = message;
    box.classList.add('visible');
    state.toastTimer = duration || 1.65;
  }
  function formatTime(seconds) {
    const value = Math.max(0, Math.ceil(seconds));
    return String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
  }
  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function selectedDrop() { return sites[state.selectedSite]; }

  function startMatch() {
    if (state.phase !== 'lobby') return;
    state.phase = 'live';
    state.time = 0;
    state.remaining = 240;
    state.ringPhase = 1;
    state.ringRadius = 455;
    state.abilityCooldown = 0;
    state.invulnerable = 0;
    state.kills = 0;
    state.score = 0;
    state.bullets = [];
    state.effects = [];
    state.fireHeld = false;
    state.matchSeed += 1;
    const start = selectedDrop();
    state.player = {
      x: start.x, y: start.y, vx: 0, vy: 0, angle: 0,
      health: 100, maxHealth: 100, shield: 50, maxShield: 50,
      ammo: 24, reserve: 96, fireTimer: 0, down: false
    };
    state.allies = [
      { name: 'JUNO', x: start.x - 30, y: start.y + 32, health: 74, maxHealth: 74, fireTimer: 0, angle: 0, down: false, color: '#8bd1a4', phase: 1.2 },
      { name: 'ROOK', x: start.x + 34, y: start.y + 28, health: 74, maxHealth: 74, fireTimer: 0.4, angle: 0, down: false, color: '#77c9e4', phase: 2.4 }
    ];
    state.enemies = enemyNames.map((name, i) => ({
      name, group: enemyGroups[i], x: spawnPoints[i][0], y: spawnPoints[i][1],
      health: 66, maxHealth: 66, shield: 18, maxShield: 18, angle: Math.PI,
      fireTimer: 0.7 + i * 0.33, strafe: i % 2 ? 1 : -1, down: false,
      revealed: 0, slowed: 0, color: i % 2 ? '#e97968' : '#d86160'
    }));
    state.loot = lootSeed.map((item) => ({ ...item, collected: false, radius: 8 }));
    $('drop-overlay').hidden = true;
    $('result-overlay').hidden = true;
    $('header-state').textContent = 'SQUAD DEPLOYED';
    $('feed-list').replaceChildren();
    addFeed('DROP SITE', 'Squad deployed at ' + start.name + '. Find cover and move in.');
    addFeed('RING', 'Safe zone is closing. Watch the map edge.');
    $('fire-button').disabled = false;
    $('tactical-button').disabled = false;
    updateUi(true);
    toast('LANDING COMPLETE · YOUR SQUAD IS LIVE', 2.2);
    canvas.tabIndex = 0;
    canvas.focus({ preventScroll: true });
  }

  function returnToLobby() {
    state.phase = 'lobby';
    state.player = null;
    state.allies = [];
    state.enemies = [];
    state.bullets = [];
    state.loot = [];
    state.effects = [];
    state.fireHeld = false;
    $('drop-overlay').hidden = false;
    $('result-overlay').hidden = true;
    $('header-state').textContent = 'SQUAD SELECT';
    $('overlay-title').innerHTML = 'Choose your<br><em>drop point.</em>';
    $('overlay-copy').textContent = 'Click a marked site on the map, then launch your squad. The ring is already moving.';
    $('overlay-deploy').textContent = 'BEGIN DROP  ↗';
    $('fire-button').disabled = true;
    $('tactical-button').disabled = true;
    updateUi(true);
  }

  function finishMatch(victory, reason, outcome) {
    if (state.phase !== 'live') return;
    state.phase = 'result';
    state.fireHeld = false;
    const survived = state.time;
    const outlasted = outcome === 'survived';
    const champion = victory && !outlasted;
    state.record.drops += 1;
    state.record.knocks += state.kills;
    if (champion) state.record.wins += 1;
    saveRecord();
    updateRecord();
    $('result-kicker').textContent = outlasted ? 'ROUND SURVIVED' : victory ? 'CHAMPION · FINAL SQUAD' : 'MATCH COMPLETE';
    $('result-title').textContent = outlasted ? 'SQUAD SURVIVED' : victory ? 'SQUAD CHAMPIONS' : 'SQUAD ELIMINATED';
    $('result-title').style.color = outlasted ? '#e8c16d' : victory ? '#f5b37f' : '#dc8375';
    $('result-copy').textContent = reason || (victory ? 'Your squad held the final ring.' : 'Your run ended on the Rift Coast. Queue up and try a new drop.');
    $('result-kills').textContent = String(state.kills);
    $('result-time').textContent = formatTime(survived);
    $('result-score').textContent = String(Math.round(state.score));
    $('result-overlay').hidden = false;
    $('header-state').textContent = outlasted ? 'ROUND SURVIVED' : victory ? 'CHAMPION SQUAD' : 'SQUAD ELIMINATED';
    $('fire-button').disabled = true;
    $('tactical-button').disabled = true;
    addFeed(outlasted ? 'TIME' : victory ? 'WIN' : 'OUT', outlasted ? 'Squad survived the complete local round.' : victory ? 'Final rival squad eliminated. Champion.' : 'Squad eliminated after ' + formatTime(survived) + '.');
    updateUi(true);
  }

  function enemyCountForGroup(group) {
    return state.enemies.some((enemy) => enemy.group === group && !enemy.down);
  }
  function updateUi(force) {
    if (!state.player || state.phase === 'lobby') {
      $('ring-timer').textContent = '04:00';
      $('ring-label').textContent = 'ZONE 01 · 04:00';
      $('squads-left').textContent = '04';
      $('health-text').textContent = '100';
      $('shield-text').textContent = '50';
      $('health-bar').style.width = '100%';
      $('shield-bar').style.width = '100%';
      $('ammo-now').textContent = '24';
      $('ammo-reserve').textContent = '96';
      $('player-squad-health').style.width = '100%';
      $('ally-one-health').style.width = '100%';
      $('ally-two-health').style.width = '100%';
      return;
    }
    const player = state.player;
    const groups = new Set(state.enemies.filter((enemy) => !enemy.down).map((enemy) => enemy.group));
    const zoneNum = state.time < 70 ? '01' : state.time < 145 ? '02' : '03';
    $('ring-timer').textContent = formatTime(state.remaining);
    $('ring-label').textContent = state.remaining <= 20 ? 'FINAL RING · CLOSING' : 'ZONE ' + zoneNum + ' · ' + formatTime(state.remaining);
    $('squads-left').textContent = String(groups.size + 1).padStart(2, '0');
    $('health-text').textContent = String(Math.ceil(player.health));
    $('shield-text').textContent = String(Math.ceil(player.shield));
    $('health-bar').style.width = clamp(player.health / player.maxHealth * 100, 0, 100) + '%';
    $('shield-bar').style.width = clamp(player.shield / player.maxShield * 100, 0, 100) + '%';
    $('ammo-now').textContent = String(player.ammo);
    $('ammo-reserve').textContent = String(player.reserve);
    $('player-squad-health').style.width = clamp(player.health / player.maxHealth * 100, 0, 100) + '%';
    $('ally-one-health').style.width = clamp(state.allies[0].health / state.allies[0].maxHealth * 100, 0, 100) + '%';
    $('ally-two-health').style.width = clamp(state.allies[1].health / state.allies[1].maxHealth * 100, 0, 100) + '%';
    const legend = legendData[state.selectedLegend];
    $('tactical-label').textContent = state.abilityCooldown > 0 ? Math.ceil(state.abilityCooldown) + 'S' : legend.ability;
    $('tactical-button').disabled = state.abilityCooldown > 0 || state.phase !== 'live';
    state.lastUi = state.time;
  }

  function nearestLoot() {
    if (!state.player) return null;
    let best = null;
    let bestD = Infinity;
    for (const item of state.loot) {
      if (item.collected) continue;
      const d = distance(item, state.player);
      if (d < bestD) { bestD = d; best = item; }
    }
    return best && bestD <= 42 ? best : null;
  }
  function collectLoot() {
    if (state.phase !== 'live') return;
    const item = nearestLoot();
    if (!item) { toast('NO SUPPLIES IN REACH', 1); return; }
    const player = state.player;
    if (item.type === 'shield cell') {
      if (player.shield >= player.maxShield) { toast('SHIELD IS ALREADY FULL', 1); return; }
      player.shield = Math.min(player.maxShield, player.shield + item.amount);
    } else if (item.type === 'syringe') {
      if (player.health >= player.maxHealth) { toast('HEALTH IS ALREADY FULL', 1); return; }
      player.health = Math.min(player.maxHealth, player.health + item.amount);
    } else {
      player.reserve += item.amount;
    }
    item.collected = true;
    state.score += 25;
    addFeed('LOOT', 'Collected ' + item.type + '.');
    toast('SUPPLIES COLLECTED · ' + item.type.toUpperCase(), 1.35);
    updateUi(true);
  }

  function reload() {
    if (state.phase !== 'live' || !state.player || state.player.ammo >= 24 || state.player.reserve <= 0) return;
    const amount = Math.min(24 - state.player.ammo, state.player.reserve);
    state.player.ammo += amount;
    state.player.reserve -= amount;
    toast('RELOADED · R-99', 0.9);
    updateUi(true);
  }

  function useAbility() {
    if (state.phase !== 'live' || state.abilityCooldown > 0) return;
    const player = state.player;
    if (state.selectedLegend === 'phase') {
      const dx = state.aim.x - player.x;
      const dy = state.aim.y - player.y;
      const length = Math.hypot(dx, dy) || 1;
      player.x = clamp(player.x + dx / length * 108, 24, 976);
      player.y = clamp(player.y + dy / length * 108, 24, 538);
      state.invulnerable = 1.05;
      state.effects.push({ x: player.x, y: player.y, life: .5, color: '#b28cff', type: 'pulse' });
      toast('PHASE BURST · REPOSITIONED', 1.1);
    } else if (state.selectedLegend === 'medic') {
      for (const member of [player, ...state.allies]) {
        if (!member.down && distance(member, player) < 125) member.health = Math.min(member.maxHealth, member.health + 36);
      }
      state.effects.push({ x: player.x, y: player.y, life: .75, color: '#85d7a1', type: 'heal' });
      toast('SQUAD PATCH · NEARBY TEAM HEALED', 1.2);
    } else {
      for (const enemy of state.enemies) {
        if (!enemy.down) { enemy.revealed = 4.5; enemy.slowed = Math.max(enemy.slowed, 1.2); }
      }
      state.effects.push({ x: player.x, y: player.y, life: .75, color: '#73d3ed', type: 'pulse' });
      toast('THREAT PULSE · RIVALS REVEALED', 1.2);
    }
    state.abilityCooldown = 16;
    updateUi(true);
  }

  function startFiring() {
    if (state.phase === 'live') state.fireHeld = true;
  }
  function stopFiring() { state.fireHeld = false; }
  function shoot(shooter, target, team) {
    const dx = target.x - shooter.x;
    const dy = target.y - shooter.y;
    const len = Math.hypot(dx, dy) || 1;
    const spread = team === 'player' ? (Math.random() - .5) * .055 : (Math.random() - .5) * .18;
    const angle = Math.atan2(dy, dx) + spread;
    const speed = team === 'enemy' ? 320 : 610;
    state.bullets.push({ x: shooter.x + Math.cos(angle) * 13, y: shooter.y + Math.sin(angle) * 13, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1.2, team, damage: team === 'enemy' ? 8 : team === 'player' ? 17 : 8, owner: shooter });
    shooter.angle = angle;
    state.effects.push({ x: shooter.x + Math.cos(angle) * 16, y: shooter.y + Math.sin(angle) * 16, life: .09, color: team === 'enemy' ? '#ff876e' : '#ffd492', type: 'flash' });
  }

  function targetClosest(origin, candidates, maxRange) {
    let best = null;
    let bestDist = maxRange;
    for (const candidate of candidates) {
      if (!candidate || candidate.down) continue;
      const d = distance(origin, candidate);
      if (d < bestDist) { best = candidate; bestDist = d; }
    }
    return best;
  }

  function applyHit(target, damage, sourceTeam) {
    if (target.down) return;
    if (target === state.player && state.invulnerable > 0) return;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, damage);
      target.shield -= absorbed;
      damage -= absorbed;
    }
    if (damage > 0) target.health -= damage;
    if (target === state.player) {
      const flash = $('damage-flash');
      flash.classList.add('on');
      setTimeout(() => flash.classList.remove('on'), 95);
      state.score = Math.max(0, state.score - 2);
    }
    if (target.health <= 0) {
      target.health = 0;
      target.down = true;
      if (target === state.player) {
        addFeed('OUT', 'Your Legend was eliminated.');
        finishMatch(false, 'Your Legend was eliminated. Squadmates could not revive you in this local exercise.');
      } else if (state.allies.includes(target)) {
        addFeed('SQUAD', target.name + ' is down.');
        toast(target.name + ' DOWN', 1.1);
      } else {
        if (sourceTeam === 'player') {
          state.kills += 1;
          state.score += 100;
          addFeed('YOU', 'Knockdown · ' + target.name + ' (' + target.group + ').');
        }
        if (!enemyCountForGroup(target.group)) addFeed('SQUAD', target.group + ' squad eliminated.');
        const remainingGroups = new Set(state.enemies.filter((enemy) => !enemy.down).map((enemy) => enemy.group));
        if (!remainingGroups.size) finishMatch(true, 'Every rival squad has been eliminated.');
      }
    }
  }

  function updateBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = state.bullets[i];
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      let hit = null;
      if (bullet.team === 'enemy') {
        const targets = [state.player, ...state.allies].filter((target) => target && !target.down);
        hit = targetClosest({ x: bullet.x, y: bullet.y }, targets.filter((target) => distance(target, bullet) < (target === state.player ? 15 : 13)), 16);
      } else {
        hit = targetClosest({ x: bullet.x, y: bullet.y }, state.enemies.filter((enemy) => !enemy.down && distance(enemy, bullet) < 15), 16);
      }
      if (hit) {
        applyHit(hit, bullet.damage, bullet.team);
        state.effects.push({ x: bullet.x, y: bullet.y, life: .15, color: bullet.team === 'enemy' ? '#ef766b' : '#f6d88d', type: 'hit' });
        state.bullets.splice(i, 1);
      } else if (bullet.life <= 0 || bullet.x < 0 || bullet.x > W || bullet.y < 0 || bullet.y > H) {
        state.bullets.splice(i, 1);
      }
    }
  }

  function updatePlayer(dt) {
    const player = state.player;
    if (!player || player.down) return;
    const left = state.keys.a || state.keys.arrowleft || state.moveButtons.left;
    const right = state.keys.d || state.keys.arrowright || state.moveButtons.right;
    const up = state.keys.w || state.keys.arrowup || state.moveButtons.up;
    const down = state.keys.s || state.keys.arrowdown || state.moveButtons.down;
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const magnitude = Math.hypot(dx, dy) || 1;
    if (dx || dy) { dx /= magnitude; dy /= magnitude; }
    const speed = state.selectedLegend === 'phase' && state.invulnerable > .7 ? 285 : 205;
    player.x = clamp(player.x + dx * speed * dt, 18, W - 18);
    player.y = clamp(player.y + dy * speed * dt, 18, H - 18);
    player.angle = Math.atan2(state.aim.y - player.y, state.aim.x - player.x);
    player.fireTimer = Math.max(0, player.fireTimer - dt);
    if ((state.fireHeld || state.keys[' ']) && player.fireTimer <= 0) {
      if (player.ammo > 0) {
        shoot(player, state.aim, 'player');
        player.ammo -= 1;
        player.fireTimer = .115;
      } else {
        player.fireTimer = .5;
        toast('OUT OF AMMO · PRESS R TO RELOAD', 1.1);
      }
    }
    const ringDistance = Math.hypot(player.x - 520, player.y - 305);
    if (ringDistance > state.ringRadius) {
      player.health -= 4.5 * dt;
      if (Math.random() < .02) toast('OUTSIDE THE RING · MOVE TO SAFE ZONE', 1.2);
      if (player.health <= 0) finishMatch(false, 'The closing ring overwhelmed your squad.');
    }
  }

  function updateAllies(dt) {
    const player = state.player;
    for (let i = 0; i < state.allies.length; i += 1) {
      const ally = state.allies[i];
      if (ally.down) continue;
      ally.phase += dt * (i ? -1.1 : 1.1);
      const desired = { x: player.x + Math.cos(ally.phase) * 42, y: player.y + Math.sin(ally.phase) * 32 };
      const follow = distance(ally, desired);
      if (follow > 18) {
        const step = Math.min(95 * dt, follow);
        ally.x += (desired.x - ally.x) / follow * step;
        ally.y += (desired.y - ally.y) / follow * step;
      }
      ally.fireTimer -= dt;
      const target = targetClosest(ally, state.enemies, 260);
      if (target) {
        ally.angle = Math.atan2(target.y - ally.y, target.x - ally.x);
        if (ally.fireTimer <= 0) {
          shoot(ally, target, 'ally');
          ally.fireTimer = 1.1 + Math.random() * .4;
        }
      }
    }
  }

  function updateEnemies(dt) {
    const enemyTargets = [state.player, ...state.allies].filter((target) => target && !target.down);
    for (const enemy of state.enemies) {
      if (enemy.down) continue;
      enemy.revealed = Math.max(0, enemy.revealed - dt);
      enemy.slowed = Math.max(0, enemy.slowed - dt);
      const target = targetClosest(enemy, enemyTargets, 360);
      if (!target) continue;
      const d = distance(enemy, target);
      enemy.angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
      if (d > 125) {
        const speed = enemy.slowed > 0 ? 32 : 57;
        enemy.x += Math.cos(enemy.angle) * speed * dt;
        enemy.y += Math.sin(enemy.angle) * speed * dt;
      } else {
        enemy.x += Math.cos(enemy.angle + Math.PI / 2) * enemy.strafe * 17 * dt;
        enemy.y += Math.sin(enemy.angle + Math.PI / 2) * enemy.strafe * 17 * dt;
      }
      enemy.x = clamp(enemy.x, 18, W - 18);
      enemy.y = clamp(enemy.y, 18, H - 18);
      enemy.fireTimer -= dt;
      if (d < 300 && enemy.fireTimer <= 0) {
        shoot(enemy, target, 'enemy');
        enemy.fireTimer = 1.05 + Math.random() * .7;
      }
      if (Math.hypot(enemy.x - 520, enemy.y - 305) > state.ringRadius) {
        enemy.health -= 3.8 * dt;
        if (enemy.health <= 0) { enemy.health = 0; enemy.down = true; }
      }
    }
  }

  function updateMatch(dt) {
    if (state.phase !== 'live') return;
    state.time += dt;
    state.score += dt * 2;
    state.remaining = Math.max(0, 240 - state.time);
    state.ringRadius = Math.max(120, 455 - state.time * 1.35);
    state.ringPhase = state.time < 70 ? 1 : state.time < 145 ? 2 : 3;
    state.abilityCooldown = Math.max(0, state.abilityCooldown - dt);
    state.invulnerable = Math.max(0, state.invulnerable - dt);
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) $('toast').classList.remove('visible');
    }
    updatePlayer(dt);
    updateAllies(dt);
    updateEnemies(dt);
    updateBullets(dt);
    for (const effect of state.effects) effect.life -= dt;
    state.effects = state.effects.filter((effect) => effect.life > 0);
    if (state.time - state.lastUi > .14) updateUi(false);
    if (state.phase === 'live' && !state.enemies.some((enemy) => !enemy.down)) {
      finishMatch(true, 'Every rival squad has been eliminated.');
    }
    if (state.remaining <= 0 && state.phase === 'live') {
      const livingGroups = new Set(state.enemies.filter((enemy) => !enemy.down).map((enemy) => enemy.group));
      if (livingGroups.size === 0) finishMatch(true, 'The final rival squad fell as the ring closed.');
      else finishMatch(true, 'Your squad survived the full local round. Rival squads remained, so this is a survival result rather than a champion result.', 'survived');
    }
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#4f6256');
    grad.addColorStop(.48, '#65705a');
    grad.addColorStop(1, '#3d5650');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Rift Coast inlets and terrain shelves.
    ctx.fillStyle = '#39545a';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(250, 0); ctx.lineTo(205, 42); ctx.lineTo(165, 67); ctx.lineTo(120, 76); ctx.lineTo(85, 115); ctx.lineTo(0, 130); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1000, 562); ctx.lineTo(780, 562); ctx.lineTo(800, 525); ctx.lineTo(855, 492); ctx.lineTo(885, 440); ctx.lineTo(946, 417); ctx.lineTo(1000, 430); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7e8064';
    ctx.beginPath(); ctx.moveTo(520, 0); ctx.lineTo(775, 0); ctx.lineTo(706, 57); ctx.lineTo(647, 79); ctx.lineTo(602, 135); ctx.lineTo(530, 143); ctx.lineTo(484, 93); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#777d5b';
    ctx.beginPath(); ctx.moveTo(0, 386); ctx.lineTo(98, 357); ctx.lineTo(156, 378); ctx.lineTo(217, 431); ctx.lineTo(269, 446); ctx.lineTo(300, 501); ctx.lineTo(0, 526); ctx.closePath(); ctx.fill();
    // Roads and marked paths.
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#aa9b77'; ctx.lineWidth = 23; ctx.beginPath(); ctx.moveTo(170, 160); ctx.bezierCurveTo(318, 211, 353, 141, 493, 190); ctx.bezierCurveTo(649, 246, 663, 352, 824, 381); ctx.stroke();
    ctx.strokeStyle = '#887c67'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(170, 160); ctx.bezierCurveTo(318, 211, 353, 141, 493, 190); ctx.bezierCurveTo(649, 246, 663, 352, 824, 381); ctx.stroke();
    ctx.strokeStyle = '#b8a783'; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(467, 80); ctx.bezierCurveTo(510, 145, 497, 200, 520, 267); ctx.bezierCurveTo(544, 335, 616, 380, 616, 478); ctx.stroke();
    ctx.strokeStyle = '#897b63'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(467, 80); ctx.bezierCurveTo(510, 145, 497, 200, 520, 267); ctx.bezierCurveTo(544, 335, 616, 380, 616, 478); ctx.stroke();
    // Terrain ridges and map marks.
    ctx.strokeStyle = '#c1bc8a55'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.ellipse(811, 143, 90 + i * 15, 43 + i * 9, -.38, .1, Math.PI * 1.55); ctx.stroke(); }
    ctx.strokeStyle = '#b9bd8950'; ctx.lineWidth = 1;
    for (let i = 0; i < 17; i += 1) {
      const x = (i * 173 + 23) % 980 + 10;
      const y = (i * 97 + 32) % 530 + 12;
      ctx.beginPath(); ctx.arc(x, y, 10 + (i % 4) * 3, .2, 2.7); ctx.stroke();
    }
    // Buildings.
    const blocks = [[116,244,65,35],[209,304,58,42],[336,92,74,43],[390,371,60,42],[551,93,63,36],[674,298,73,45],[836,245,68,40],[724,455,55,30],[290,485,45,32],[113,420,53,37],[848,72,51,33],[492,458,64,30]];
    for (let i = 0; i < blocks.length; i += 1) {
      const [x,y,w,h] = blocks[i];
      ctx.fillStyle = '#364144aa'; ctx.fillRect(x + 4, y + 5, w, h);
      ctx.fillStyle = i % 3 === 0 ? '#b8a68b' : '#897f70'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#e0ccaa66'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      ctx.fillStyle = '#525a55'; ctx.fillRect(x + 9, y + 8, 13, 6); ctx.fillRect(x + w - 22, y + h - 14, 12, 6);
    }
    // Scattered scrub creates texture without external assets.
    for (let i = 0; i < 78; i += 1) {
      const x = (i * 137 + 17) % 990 + 5;
      const y = (i * 83 + 19) % 550 + 5;
      ctx.fillStyle = i % 2 ? '#293d3455' : '#d0c58b33';
      ctx.beginPath(); ctx.ellipse(x, y, 5 + i % 4, 2 + i % 3, i % 5, 0, Math.PI * 2); ctx.fill();
    }
    // Site plates are visible in the lobby and faint during combat.
    for (const [key, site] of Object.entries(sites)) {
      const selected = state.selectedSite === key;
      ctx.fillStyle = selected ? '#16181ea8' : '#16181e68';
      ctx.fillRect(site.x - 40, site.y - 37, 80, 24);
      ctx.fillStyle = selected ? '#f2a079' : '#e9ded0';
      ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillText(site.name, site.x, site.y - 21);
      ctx.textAlign = 'start';
    }
  }

  function drawRing() {
    const cx = 520, cy = 305, r = state.phase === 'lobby' ? 455 : state.ringRadius;
    ctx.save();
    ctx.fillStyle = '#202e4a50';
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, r, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.setLineDash([9, 7]); ctx.lineWidth = 3; ctx.strokeStyle = '#91d7e0'; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, Math.PI * 2); ctx.lineWidth = 1; ctx.strokeStyle = '#defaff61'; ctx.stroke();
  }

  function drawLoot() {
    for (const item of state.loot) {
      if (item.collected) continue;
      ctx.save();
      ctx.shadowBlur = 13; ctx.shadowColor = '#f1c976';
      ctx.fillStyle = '#f0c873'; ctx.beginPath(); ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#29241a'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(item.type === 'light ammo' ? 'A' : item.type === 'syringe' ? '+' : '⬟', item.x, item.y + .5);
      ctx.restore();
    }
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  }

  function drawUnit(unit, kind) {
    if (!unit || unit.down) return;
    const angle = unit.angle || 0;
    const radius = kind === 'player' ? 13 : kind === 'ally' ? 10 : 11;
    const color = kind === 'player' ? legendData[state.selectedLegend].color : kind === 'ally' ? unit.color : unit.color;
    ctx.save();
    ctx.translate(unit.x, unit.y);
    if (kind === 'enemy' && unit.revealed > 0) { ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fillStyle = '#b050f15c'; ctx.fill(); ctx.strokeStyle = '#d9afff'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.rotate(angle);
    ctx.fillStyle = '#171a20'; ctx.beginPath(); ctx.ellipse(0, 2, radius + 2, radius + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#202128'; ctx.fillRect(1, -3, radius + 12, 6);
    ctx.fillStyle = '#f2d8c5'; ctx.beginPath(); ctx.arc(2, -4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center'; ctx.font = 'bold 8px monospace'; ctx.fillStyle = kind === 'enemy' ? '#ffe2d8' : '#e7f7f4'; ctx.fillText(kind === 'player' ? legendData[state.selectedLegend].name : unit.name, unit.x, unit.y - radius - 9);
    if (kind !== 'player') {
      const width = kind === 'ally' ? 27 : 30;
      ctx.fillStyle = '#18191dcc'; ctx.fillRect(unit.x - width / 2, unit.y + radius + 4, width, 3);
      ctx.fillStyle = kind === 'enemy' ? '#de7163' : '#82d39b'; ctx.fillRect(unit.x - width / 2, unit.y + radius + 4, width * clamp(unit.health / unit.maxHealth, 0, 1), 3);
    }
    if (kind === 'player' && state.invulnerable > 0) {
      ctx.beginPath(); ctx.arc(unit.x, unit.y, radius + 9, 0, Math.PI * 2); ctx.strokeStyle = '#c39aff'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.textAlign = 'start';
  }

  function drawBullets() {
    for (const bullet of state.bullets) {
      ctx.strokeStyle = bullet.team === 'enemy' ? '#f0786cbb' : bullet.team === 'ally' ? '#9adebacc' : '#ffe19acc';
      ctx.lineWidth = bullet.team === 'player' ? 2.2 : 1.6;
      ctx.beginPath(); ctx.moveTo(bullet.x - bullet.vx * .028, bullet.y - bullet.vy * .028); ctx.lineTo(bullet.x, bullet.y); ctx.stroke();
    }
  }

  function drawEffects() {
    for (const effect of state.effects) {
      const progress = 1 - effect.life / (effect.type === 'heal' || effect.type === 'pulse' ? .75 : .5);
      if (effect.type === 'flash') {
        ctx.fillStyle = effect.color; ctx.beginPath(); ctx.arc(effect.x, effect.y, 4 + progress * 4, 0, Math.PI * 2); ctx.fill();
      } else {
        const radius = 13 + progress * (effect.type === 'heal' ? 88 : 118);
        ctx.beginPath(); ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2); ctx.strokeStyle = effect.color + 'a8'; ctx.lineWidth = 3 * (1 - progress) + .7; ctx.stroke();
      }
    }
  }

  function drawMapHints() {
    if (state.phase !== 'lobby' || !state.player) {
      for (const [key, site] of Object.entries(sites)) {
        const chosen = state.selectedSite === key && state.phase === 'lobby';
        ctx.beginPath(); ctx.arc(site.x, site.y, chosen ? 15 : 8, 0, Math.PI * 2);
        ctx.strokeStyle = chosen ? '#ffd395' : '#e9e4d288'; ctx.lineWidth = chosen ? 2.5 : 1.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(site.x, site.y, 3, 0, Math.PI * 2); ctx.fillStyle = chosen ? '#ff955f' : '#e8dfc0'; ctx.fill();
      }
    }
    if (state.phase === 'live' && state.player) {
      const near = nearestLoot();
      if (near) {
        ctx.beginPath(); ctx.arc(state.player.x, state.player.y, 26, 0, Math.PI * 2); ctx.strokeStyle = '#f0c873a5'; ctx.lineWidth = 1; ctx.setLineDash([4,4]); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }

  function render() {
    const rect = arenaFrame.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawRing();
    drawMapHints();
    drawLoot();
    if (state.phase === 'live' || state.phase === 'result') {
      state.allies.forEach((ally) => drawUnit(ally, 'ally'));
      state.enemies.forEach((enemy) => drawUnit(enemy, 'enemy'));
      if (state.player && !state.player.down) drawUnit(state.player, 'player');
      drawBullets();
      drawEffects();
      if (state.phase === 'live') {
        const p = state.player;
        const cross = state.aim;
        ctx.strokeStyle = '#fff3d9'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cross.x, cross.y, 7, 0, Math.PI * 2); ctx.moveTo(cross.x - 11, cross.y); ctx.lineTo(cross.x - 5, cross.y); ctx.moveTo(cross.x + 5, cross.y); ctx.lineTo(cross.x + 11, cross.y); ctx.moveTo(cross.x, cross.y - 11); ctx.lineTo(cross.x, cross.y - 5); ctx.moveTo(cross.x, cross.y + 5); ctx.lineTo(cross.x, cross.y + 11); ctx.stroke();
        const target = nearestLoot();
        if (target) { ctx.font = 'bold 8px monospace'; ctx.fillStyle = '#fff2d5'; ctx.textAlign = 'center'; ctx.fillText('E · ' + target.type.toUpperCase(), p.x, p.y + 32); ctx.textAlign = 'start'; }
      }
    } else {
      const site = selectedDrop();
      ctx.beginPath(); ctx.arc(site.x, site.y, 22, 0, Math.PI * 2); ctx.strokeStyle = '#ffb281'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(site.x, site.y, 5, 0, Math.PI * 2); ctx.fillStyle = '#ff8c63'; ctx.fill();
      const allies = [{x:site.x - 25,y:site.y+18},{x:site.x+28,y:site.y+15}];
      for (const ally of allies) { ctx.beginPath(); ctx.arc(ally.x, ally.y, 7, 0, Math.PI*2); ctx.fillStyle = '#72d0e0'; ctx.fill(); }
    }
    ctx.strokeStyle = '#11151a'; ctx.lineWidth = 2; ctx.strokeRect(1,1,W-2,H-2);
  }

  function frame(now) {
    if (!state.lastFrame) state.lastFrame = now;
    const dt = Math.min(.045, (now - state.lastFrame) / 1000);
    state.lastFrame = now;
    updateMatch(dt);
    render();
    requestAnimationFrame(frame);
  }

  function pointerToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width * W, y: (event.clientY - rect.top) / rect.height * H };
  }
  function bindInput() {
    document.querySelectorAll('.legend-card').forEach((button) => button.addEventListener('click', () => setLegend(button.dataset.legend)));
    document.querySelectorAll('.site-button').forEach((button) => button.addEventListener('click', () => setSite(button.dataset.site)));
    $('deploy-button').addEventListener('click', startMatch);
    $('overlay-deploy').addEventListener('click', startMatch);
    $('return-button').addEventListener('click', returnToLobby);
    $('tactical-button').addEventListener('click', useAbility);
    $('reload-button').addEventListener('click', reload);
    $('loot-button').addEventListener('click', collectLoot);
    $('fire-button').addEventListener('pointerdown', (event) => { event.preventDefault(); startFiring(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((name) => $('fire-button').addEventListener(name, stopFiring));
    document.querySelectorAll('[data-move]').forEach((button) => {
      const direction = button.dataset.move;
      const down = (event) => { event.preventDefault(); state.moveButtons[direction] = true; button.classList.add('pressed'); };
      const up = () => { state.moveButtons[direction] = false; button.classList.remove('pressed'); };
      button.addEventListener('pointerdown', down);
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((name) => button.addEventListener(name, up));
    });
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      const point = pointerToWorld(event);
      if (state.phase === 'lobby') {
        let nearest = null, nearestDistance = 90;
        for (const [key, site] of Object.entries(sites)) { const d = Math.hypot(site.x - point.x, site.y - point.y); if (d < nearestDistance) { nearest = key; nearestDistance = d; } }
        if (nearest) setSite(nearest);
        return;
      }
      if (state.phase === 'live') {
        state.aim = point;
        if (event.pointerType === 'mouse' || event.button === 0) startFiring();
        try { canvas.setPointerCapture(event.pointerId); } catch (_) { /* Capture is optional. */ }
      }
    });
    canvas.addEventListener('pointermove', (event) => {
      if (state.phase === 'live') state.aim = pointerToWorld(event);
    });
    ['pointerup','pointercancel','pointerleave'].forEach((name) => canvas.addEventListener(name, stopFiring));
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      const editing = event.target instanceof Element && event.target.closest('input,textarea,select');
      const nativeSpace = key === ' ' && event.target instanceof Element && event.target.closest('button,a');
      if (gameKeys.has(key) && !event.repeat && !editing && !nativeSpace && state.phase === 'live') {
        event.preventDefault();
        state.keys[key] = true;
        if (key === 'q') useAbility();
        else if (key === 'e') collectLoot();
        else if (key === 'r') reload();
      }
    });
    window.addEventListener('keyup', (event) => { state.keys[event.key.toLowerCase()] = false; });
    window.addEventListener('blur', () => { state.keys = Object.create(null); state.moveButtons = Object.create(null); stopFiring(); });
  }

  safeGetRecord();
  updateRecord();
  setLegend('phase');
  bindInput();
  returnToLobby();
  requestAnimationFrame(frame);
})();
