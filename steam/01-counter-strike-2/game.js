(() => {
  'use strict';
  const W = 960, H = 540;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const radar = document.getElementById('radar');
  const rctx = radar.getContext('2d');
  const keys = Object.create(null);
  const sites = [
    { id: 'A', name: 'WEST DEPOT', x: 170, y: 108, r: 73 },
    { id: 'B', name: 'EAST YARD', x: 792, y: 414, r: 76 }
  ];
  const walls = [
    { x: 300, y: 0, w: 34, h: 170 }, { x: 300, y: 252, w: 34, h: 288 },
    { x: 623, y: 0, w: 34, h: 275 }, { x: 623, y: 354, w: 34, h: 186 },
    { x: 400, y: 122, w: 84, h: 24 }, { x: 434, y: 395, w: 115, h: 23 },
    { x: 80, y: 266, w: 96, h: 26 }, { x: 740, y: 218, w: 112, h: 25 }
  ];
  const crates = [
    { x: 222, y: 204, w: 55, h: 48 }, { x: 368, y: 302, w: 70, h: 54 },
    { x: 500, y: 204, w: 52, h: 63 }, { x: 695, y: 300, w: 64, h: 45 },
    { x: 480, y: 70, w: 43, h: 37 }, { x: 120, y: 350, w: 45, h: 48 },
    { x: 837, y: 116, w: 40, h: 52 }
  ];
  const solids = walls.concat(crates);
  const state = {
    phase: 'buy', round: 1, scoreT: 0, scoreCT: 0, cash: 3700,
    weapon: 'pistol', ammo: 12, reserve: 48, armor: 0, smokes: 0,
    player: { x: 130, y: 438, angle: -0.3, hp: 100, moving: false, fireWait: 0, reload: 0, alive: true },
    bots: [], bullets: [], smokeClouds: [], bomb: null, roundTime: 90,
    aim: { x: 470, y: 270 }, shoot: false, siteNear: null,
    note: 'Purchases are available during the buy phase.', matchOver: false,
    lastUi: 0, lastTime: 0, roundMessage: '',
    buyTimer: null
  };

  const el = id => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rand = (min, max) => min + Math.random() * (max - min);
  const botNames = ['SABLE', 'KILO', 'NORTH'];

  function makeBots() {
    const starts = [
      { x: 230, y: 122, guard: sites[0] },
      { x: 804, y: 424, guard: sites[1] },
      { x: 500, y: 126, guard: sites[0] }
    ];
    return starts.map((p, i) => ({
      id: i, name: botNames[i], x: p.x, y: p.y, hp: 100, armor: 25,
      angle: Math.PI, alive: true, fireWait: rand(.5, 1.4), guard: p.guard,
      patrol: { x: p.guard.x + rand(-34, 34), y: p.guard.y + rand(-25, 25) },
      patrolWait: rand(2, 4), defuse: 0, kills: 0
    }));
  }

  function startRound() {
    if (state.matchOver) {
      state.scoreT = 0; state.scoreCT = 0; state.cash = 3700; state.round = 1; state.matchOver = false;
      state.weapon = 'pistol'; state.ammo = 12; state.reserve = 48; state.armor = 0; state.smokes = 0;
    }
    state.phase = 'live'; state.roundTime = 90; state.bomb = null; state.bullets = []; state.smokeClouds = [];
    state.player = { x: 130, y: 438, angle: -0.3, hp: 100, moving: false, fireWait: 0, reload: 0, alive: true };
    state.bots = makeBots();
    state.note = 'Match is live. Push a site and create an opening.';
    state.roundMessage = '';
    updateUi();
  }

  function buy(item) {
    if (state.phase !== 'buy') { state.note = 'Buy phase has ended. Purchases are locked for this round.'; return; }
    const costs = { rifle: 1800, armor: 650, smoke: 300 };
    if (item === 'rifle' && state.weapon === 'rifle') { state.note = 'Assault rifle already equipped.'; updateUi(); return; }
    if (item === 'armor' && state.armor >= 100) { state.note = 'Armor is already full.'; updateUi(); return; }
    if (state.cash < costs[item]) { state.note = 'Insufficient cash for that purchase.'; updateUi(); return; }
    state.cash -= costs[item];
    if (item === 'rifle') { state.weapon = 'rifle'; state.ammo = 30; state.reserve = 90; state.note = 'Assault rifle equipped.'; }
    if (item === 'armor') { state.armor = Math.min(100, state.armor + 50); state.note = 'Armor increased.'; }
    if (item === 'smoke') { state.smokes += 1; state.note = 'Smoke grenade added to loadout.'; }
    updateUi();
  }

  function rectContains(x, y, r) {
    return x + r > 0 && y + r > 0 && x - r < W && y - r < H;
  }
  function blocked(x, y, radius) {
    if (!rectContains(x, y, radius)) return true;
    for (const o of solids) {
      const nx = clamp(x, o.x, o.x + o.w), ny = clamp(y, o.y, o.y + o.h);
      if (Math.hypot(x - nx, y - ny) < radius) return true;
    }
    return false;
  }
  function moveEntity(entity, dx, dy, radius) {
    let moved = false;
    if (!blocked(entity.x + dx, entity.y, radius)) { entity.x += dx; moved = moved || dx !== 0; }
    if (!blocked(entity.x, entity.y + dy, radius)) { entity.y += dy; moved = moved || dy !== 0; }
    return moved;
  }
  function lineClear(a, b) {
    const steps = Math.ceil(dist(a, b) / 9);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (blocked(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2)) return false;
    }
    return true;
  }
  function worldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * W / rect.width, y: (event.clientY - rect.top) * H / rect.height };
  }

  function reload() {
    const p = state.player;
    const max = state.weapon === 'rifle' ? 30 : 12;
    if (state.phase !== 'live' || !p.alive || p.reload > 0 || p.fireWait > 0.4 || p.ammo === max || state.reserve <= 0) return;
    p.reload = state.weapon === 'rifle' ? 1.65 : 1.25;
    state.note = 'Reloading magazine…';
    updateUi();
  }
  function finishReload() {
    const max = state.weapon === 'rifle' ? 30 : 12;
    const need = max - state.ammo;
    const amount = Math.min(need, state.reserve);
    state.ammo += amount; state.reserve -= amount; state.player.reload = 0;
    state.note = 'Magazine ready.'; updateUi();
  }

  function fire(shooter, isPlayer, dt) {
    shooter.fireWait = Math.max(0, shooter.fireWait - dt);
    if (isPlayer) {
      if (!state.shoot || !shooter.alive || shooter.reload > 0 || state.phase !== 'live') return;
      if (shooter.fireWait > 0) return;
      if (state.ammo <= 0) { reload(); return; }
      const moving = shooter.moving;
      const spread = (state.weapon === 'rifle' ? 0.045 : 0.065) + (moving ? 0.095 : 0);
      const angle = shooter.angle + rand(-spread, spread);
      state.bullets.push({ x: shooter.x + Math.cos(angle) * 15, y: shooter.y + Math.sin(angle) * 15, vx: Math.cos(angle) * 650, vy: Math.sin(angle) * 650, from: 'player', damage: state.weapon === 'rifle' ? 31 : 42, life: .95 });
      state.ammo--;
      shooter.fireWait = state.weapon === 'rifle' ? .13 : .32;
      if (state.ammo === 0) state.note = 'Magazine empty — press R to reload.';
    } else if (shooter.alive && shooter.target && shooter.fireWait <= 0) {
      const target = state.player;
      if (!target.alive) return;
      const d = dist(shooter, target);
      if (d > 420 || !lineClear(shooter, target)) return;
      const inSmoke = state.smokeClouds.some(s => dist(s, target) < s.r * .85);
      if (inSmoke) return;
      const angle = Math.atan2(target.y - shooter.y, target.x - shooter.x) + rand(-.14, .14);
      shooter.angle = angle;
      state.bullets.push({ x: shooter.x + Math.cos(angle) * 14, y: shooter.y + Math.sin(angle) * 14, vx: Math.cos(angle) * 400, vy: Math.sin(angle) * 400, from: 'bot', damage: 13, life: .9 });
      shooter.fireWait = rand(.48, .85);
    }
  }

  function updateBot(bot, dt) {
    if (!bot.alive) return;
    bot.target = null;
    const toPlayer = dist(bot, state.player);
    if (state.player.alive && toPlayer < 390 && lineClear(bot, state.player)) bot.target = state.player;
    let goal;
    if (state.bomb) goal = state.bomb;
    else if (bot.target) goal = state.player;
    else {
      bot.patrolWait -= dt;
      if (bot.patrolWait <= 0 || dist(bot, bot.patrol) < 12) {
        bot.patrol = { x: bot.guard.x + rand(-54, 54), y: bot.guard.y + rand(-38, 38) };
        bot.patrolWait = rand(2, 5);
      }
      goal = bot.patrol;
    }
    const d = dist(bot, goal);
    if (d > 27) {
      const speed = bot.target ? 72 : 40;
      const dx = (goal.x - bot.x) / d * speed * dt, dy = (goal.y - bot.y) / d * speed * dt;
      moveEntity(bot, dx, dy, 12);
      if (bot.target) bot.angle = Math.atan2(goal.y - bot.y, goal.x - bot.x);
    }
    bot.target = state.player.alive && dist(bot, state.player) < 410 && lineClear(bot, state.player) ? state.player : null;
    if (state.bomb && dist(bot, state.bomb) < 28) {
      bot.defuse += dt;
      if (bot.defuse >= 5) finishRound('CT', 'DEVICE DEFUSED');
    } else bot.defuse = 0;
    fire(bot, false, dt);
  }

  function hurtPlayer(amount) {
    if (state.player.armor > 0) {
      const armorHit = Math.min(state.player.armor, Math.round(amount * .55));
      state.player.armor -= armorHit;
      amount -= Math.round(armorHit * .55);
    }
    state.player.hp = Math.max(0, state.player.hp - amount);
    if (state.player.hp <= 0) {
      state.player.alive = false; state.shoot = false;
      if (!state.bomb) finishRound('CT', 'ATTACKER ELIMINATED');
      else state.note = 'You are down. Device remains active.';
    }
  }

  function updateBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let remove = b.life <= 0 || blocked(b.x, b.y, 3);
      if (!remove && b.from === 'player') {
        for (const bot of state.bots) if (bot.alive && Math.hypot(bot.x - b.x, bot.y - b.y) < 14) {
          bot.hp -= b.damage;
          if (bot.hp <= 0) { bot.alive = false; state.cash += 300; state.note = 'Hostile eliminated · +$300'; }
          remove = true; break;
        }
      } else if (!remove && b.from === 'bot' && state.player.alive && Math.hypot(state.player.x - b.x, state.player.y - b.y) < 14) {
        hurtPlayer(b.damage); remove = true;
      }
      if (remove) state.bullets.splice(i, 1);
    }
  }

  function finishRound(winner, reason) {
    if (state.phase !== 'live') return;
    state.phase = 'result'; state.shoot = false; state.roundMessage = reason;
    if (winner === 'T') { state.scoreT++; state.cash += 3250; }
    else { state.scoreCT++; state.cash += 1400; }
    const matchWinner = state.scoreT >= 4 ? 'ATTACKING SIDE WINS' : (state.scoreCT >= 4 ? 'DEFENDING SIDE WINS' : '');
    if (matchWinner) state.matchOver = true;
    updateUi();
    if (!state.matchOver) {
      clearTimeout(state.buyTimer);
      state.buyTimer = setTimeout(() => {
        state.round++; state.phase = 'buy'; state.note = 'Buy phase · prepare for the next round.';
        state.player.x = 130; state.player.y = 438; state.player.hp = 100; state.player.alive = true;
        updateUi();
      }, 2400);
    }
  }

  function throwSmoke() {
    if (state.phase !== 'live' || !state.player.alive) return;
    if (state.smokes <= 0) { state.note = 'No smoke grenades in the loadout.'; updateUi(); return; }
    const p = state.player; const dx = Math.cos(p.angle), dy = Math.sin(p.angle);
    const cloud = { x: p.x + dx * 82, y: p.y + dy * 82, r: 62, time: 8, max: 8 };
    if (!blocked(cloud.x, cloud.y, 6)) state.smokeClouds.push(cloud);
    state.smokes--; state.note = 'Smoke deployed · sight lines are obscured.'; updateUi();
  }

  function interact() {
    if (state.phase !== 'live' || !state.player.alive) return;
    if (state.bomb) { state.note = 'Protect the planted device.'; updateUi(); return; }
    const site = sites.find(s => dist(s, state.player) < s.r);
    if (!site) { state.note = 'Move inside the marked A or B site to plant.'; updateUi(); return; }
    state.bomb = { x: site.x, y: site.y, site: site.id, time: 18 };
    state.note = 'Device armed at Site ' + site.id + ' · defend the area.';
    updateUi();
  }

  function update(dt) {
    const p = state.player;
    p.angle = Math.atan2(state.aim.y - p.y, state.aim.x - p.x);
    if (state.phase === 'live' && p.alive) {
      if (p.reload > 0) { p.reload -= dt; if (p.reload <= 0) finishReload(); }
      const speed = keys.shift ? 100 : 150;
      let dx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), dy = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
      const mag = Math.hypot(dx, dy) || 1; dx = dx / mag * speed * dt; dy = dy / mag * speed * dt;
      p.moving = Math.abs(dx) + Math.abs(dy) > 0;
      if (p.moving) moveEntity(p, dx, dy, 12);
      fire(p, true, dt);
      state.roundTime -= dt;
      if (state.roundTime <= 0 && !state.bomb) finishRound('CT', 'ROUND TIME EXPIRED');
      for (const bot of state.bots) updateBot(bot, dt);
      updateBullets(dt);
      for (const smoke of state.smokeClouds) smoke.time -= dt;
      state.smokeClouds = state.smokeClouds.filter(s => s.time > 0);
      if (state.bomb) {
        state.bomb.time -= dt;
        if (state.bomb.time <= 0) finishRound('T', 'DEVICE DETONATED');
      } else if (state.bots.every(b => !b.alive)) finishRound('T', 'DEFENDERS ELIMINATED');
    }
    state.siteNear = state.phase === 'live' && p.alive && !state.bomb ? sites.find(s => dist(s, p) < s.r) || null : null;
  }

  function drawMap() {
    ctx.fillStyle = '#26312e'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#35423b'; ctx.fillRect(18, 18, W - 36, H - 36);
    // Dust, paving and faded lane marks.
    for (let y = 32; y < H - 28; y += 42) {
      ctx.strokeStyle = y % 84 === 32 ? '#a4a17d0b' : '#d0c49a08'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(W - 24, y); ctx.stroke();
    }
    ctx.strokeStyle = '#b6ad8d12'; ctx.lineWidth = 1;
    for (let x = 35; x < W; x += 65) { ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, H - 20); ctx.stroke(); }
    // A faded central route makes navigation legible without hiding cover.
    ctx.fillStyle = '#9b90741a'; ctx.fillRect(334, 188, 288, 56);
    ctx.fillStyle = '#b5a78315'; ctx.fillRect(657, 278, 160, 75);
    drawSite(sites[0], '#e7a64f'); drawSite(sites[1], '#a6b7ad');
    for (const o of walls) drawBlock(o, '#536059', '#687268');
    for (const o of crates) drawBlock(o, '#765f43', '#9a7c54');
    // map markers and small ambient details
    ctx.fillStyle = '#bfc5b722';
    for (let i = 0; i < 28; i++) { const x = (i * 137 + 44) % W, y = (i * 83 + 61) % H; if (!blocked(x, y, 2)) ctx.fillRect(x, y, 2, 2); }
    ctx.strokeStyle = '#e3c47c28'; ctx.setLineDash([4, 7]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(60, 432); ctx.lineTo(285, 432); ctx.lineTo(285, 210); ctx.lineTo(390, 210); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#dfe7db18'; ctx.lineWidth = 2; ctx.strokeRect(18, 18, W - 36, H - 36);
  }
  function drawSite(site, color) {
    ctx.save();
    const pulse = state.phase === 'live' ? (Math.sin(performance.now() / 360) + 1) * 2 : 0;
    ctx.fillStyle = color + '10'; ctx.beginPath(); ctx.arc(site.x, site.y, site.r + pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color + '75'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(site.x, site.y, site.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = color + '3e'; ctx.beginPath(); ctx.moveTo(site.x - site.r, site.y); ctx.lineTo(site.x + site.r, site.y); ctx.moveTo(site.x, site.y - site.r); ctx.lineTo(site.x, site.y + site.r); ctx.stroke();
    ctx.fillStyle = color; ctx.font = '700 11px Barlow Condensed, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SITE ' + site.id, site.x, site.y - site.r - 7);
    ctx.restore();
  }
  function drawBlock(o, top, edge) {
    ctx.save();
    ctx.fillStyle = '#10161475'; ctx.fillRect(o.x + 5, o.y + 6, o.w, o.h);
    const grad = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h); grad.addColorStop(0, top); grad.addColorStop(1, edge);
    ctx.fillStyle = grad; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.strokeStyle = '#d0c5a624'; ctx.lineWidth = 1; ctx.strokeRect(o.x + .5, o.y + .5, o.w - 1, o.h - 1);
    ctx.strokeStyle = '#0d14124c'; ctx.beginPath(); ctx.moveTo(o.x + 4, o.y + o.h - 5); ctx.lineTo(o.x + o.w - 4, o.y + 5); ctx.stroke();
    ctx.fillStyle = '#d2c39a20'; ctx.fillRect(o.x + 3, o.y + 3, o.w - 6, 2);
    ctx.restore();
  }
  function drawEntity(e, player) {
    if (!e.alive) {
      ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = player ? '#e4b364' : '#ce725d'; ctx.beginPath(); ctx.arc(e.x, e.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
    }
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.angle);
    ctx.fillStyle = '#080e10a0'; ctx.beginPath(); ctx.ellipse(2, 5, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = player ? '#d09a51' : '#ad5d50'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = player ? '#edd08b' : '#e3937d'; ctx.beginPath(); ctx.arc(0, -1, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7d8c6'; ctx.fillRect(4, -2, 16, 3); ctx.fillStyle = '#333a37'; ctx.fillRect(11, -1, 7, 1);
    ctx.restore();
    ctx.fillStyle = player ? '#edd4a3' : '#e5b0a3'; ctx.font = '700 8px Barlow Condensed, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(player ? 'YOU' : e.name, e.x, e.y - 17);
    if (!player && e.hp < 100) { ctx.fillStyle = '#161b1b'; ctx.fillRect(e.x - 12, e.y - 14, 24, 2); ctx.fillStyle = '#9fbd77'; ctx.fillRect(e.x - 12, e.y - 14, 24 * Math.max(0, e.hp) / 100, 2); }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H); drawMap();
    for (const s of state.smokeClouds) {
      const alpha = .14 + .05 * Math.sin(performance.now() / 260);
      const g = ctx.createRadialGradient(s.x - 12, s.y - 9, 2, s.x, s.y, s.r);
      g.addColorStop(0, 'rgba(207,216,207,' + alpha + ')'); g.addColorStop(1, 'rgba(178,193,187,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    if (state.bomb) {
      const b = state.bomb; const blink = Math.sin(performance.now() / 90) > 0;
      ctx.save(); ctx.shadowBlur = 20; ctx.shadowColor = '#f05442'; ctx.fillStyle = blink ? '#f47954' : '#a72d28'; ctx.fillRect(b.x - 8, b.y - 8, 16, 16); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#f2c17d'; ctx.strokeRect(b.x - 12, b.y - 12, 24, 24); ctx.fillStyle = '#f7df9a'; ctx.font = '700 8px Barlow Condensed'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(b.time) + 's', b.x, b.y - 16); ctx.restore();
    }
    for (const b of state.bullets) { ctx.fillStyle = b.from === 'player' ? '#ffdb91' : '#ec8a73'; ctx.shadowBlur = 7; ctx.shadowColor = ctx.fillStyle; ctx.beginPath(); ctx.arc(b.x, b.y, b.from === 'player' ? 2.6 : 2.3, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
    for (const bot of state.bots) drawEntity(bot, false);
    drawEntity(state.player, true);
    drawCrosshair(); drawRadar();
  }
  function drawCrosshair() {
    if (state.phase !== 'live' || !state.player.alive) return;
    const x = state.aim.x, y = state.aim.y;
    ctx.save(); ctx.strokeStyle = '#f0e8d4'; ctx.globalAlpha = .88; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x - 3, y); ctx.moveTo(x + 3, y); ctx.lineTo(x + 8, y); ctx.moveTo(x, y - 8); ctx.lineTo(x, y - 3); ctx.moveTo(x, y + 3); ctx.lineTo(x, y + 8); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fillStyle = '#eeb56f'; ctx.fill(); ctx.restore();
  }
  function drawRadar() {
    const rw = radar.width, rh = radar.height; rctx.clearRect(0, 0, rw, rh);
    rctx.fillStyle = '#101b1c'; rctx.fillRect(0, 0, rw, rh);
    rctx.strokeStyle = '#b2c2ad1c'; rctx.lineWidth = 1;
    for (let x = 15; x < rw; x += 30) { rctx.beginPath(); rctx.moveTo(x, 0); rctx.lineTo(x, rh); rctx.stroke(); }
    for (let y = 15; y < rh; y += 30) { rctx.beginPath(); rctx.moveTo(0, y); rctx.lineTo(rw, y); rctx.stroke(); }
    const sx = rw / W, sy = rh / H;
    rctx.fillStyle = '#68756b'; for (const o of solids) rctx.fillRect(o.x * sx, o.y * sy, o.w * sx, o.h * sy);
    for (const s of sites) { rctx.strokeStyle = '#d9b16c'; rctx.beginPath(); rctx.arc(s.x * sx, s.y * sy, 5, 0, Math.PI * 2); rctx.stroke(); rctx.fillStyle = '#d9b16c'; rctx.font = '700 8px Barlow Condensed'; rctx.fillText(s.id, s.x * sx + 6, s.y * sy - 5); }
    if (state.bomb) { rctx.fillStyle = '#f46e56'; rctx.fillRect(state.bomb.x * sx - 3, state.bomb.y * sy - 3, 6, 6); }
    for (const b of state.bots) if (b.alive) { rctx.fillStyle = '#d86d5a'; rctx.beginPath(); rctx.arc(b.x * sx, b.y * sy, 3, 0, Math.PI * 2); rctx.fill(); }
    if (state.player.alive) { rctx.fillStyle = '#e6b25d'; rctx.beginPath(); rctx.arc(state.player.x * sx, state.player.y * sy, 4, 0, Math.PI * 2); rctx.fill(); }
  }

  function updateUi() {
    const p = state.player;
    el('roundNo').textContent = String(state.round).padStart(2, '0');
    el('scoreT').textContent = state.scoreT; el('scoreCT').textContent = state.scoreCT;
    el('cashValue').textContent = '$' + state.cash.toLocaleString('en-US');
    el('healthValue').textContent = Math.max(0, p.hp); el('healthBar').style.width = clamp(p.hp, 0, 100) + '%';
    el('armorValue').textContent = state.armor; el('armorBar').style.width = clamp(state.armor, 0, 100) + '%';
    el('ammoValue').innerHTML = state.ammo + '<span>/' + state.reserve + '</span>';
    el('weaponName').textContent = state.weapon === 'rifle' ? 'ASSAULT RIFLE' : 'SERVICE PISTOL';
    el('loadoutWeapon').textContent = state.weapon === 'rifle' ? 'ASSAULT RIFLE' : 'SERVICE PISTOL';
    el('loadoutAmmo').textContent = state.ammo;
    el('smokeCount').textContent = state.smokes;
    el('buyNote').textContent = state.note;
    for (const button of document.querySelectorAll('[data-buy]')) {
      const item = button.dataset.buy; const price = { rifle: 1800, armor: 650, smoke: 300 }[item];
      button.disabled = state.phase !== 'buy' || state.cash < price || (item === 'rifle' && state.weapon === 'rifle') || (item === 'armor' && state.armor >= 100);
    }
    const deploy = el('deployButton');
    if (state.phase === 'buy') { deploy.innerHTML = '<span>▶</span> ' + (state.matchOver ? 'START NEW MATCH' : (state.round === 1 ? 'DEPLOY TO MATCH' : 'START NEXT ROUND')); deploy.disabled = false; }
    else { deploy.innerHTML = '<span>●</span> ' + (state.phase === 'live' ? 'ROUND IN PROGRESS' : (state.matchOver ? 'MATCH COMPLETE' : 'ROUND COMPLETE')); deploy.disabled = state.phase === 'live' || state.matchOver; }
    deploy.style.opacity = deploy.disabled ? '.65' : '1';
    const live = state.phase === 'live';
    el('stateDot').className = 'state-dot' + (live ? ' live' : (state.player.hp <= 30 ? ' alert' : ''));
    el('statusText').textContent = live ? (state.bomb ? 'DEVICE ARMED · ' + Math.ceil(state.bomb.time) + ' SEC TO DETONATION' : 'LIVE ROUND · PUSH TO SITE A OR B') : (state.phase === 'buy' ? 'BUY PHASE · EQUIP BEFORE DEPLOYMENT' : (state.matchOver ? state.roundMessage : 'ROUND COMPLETE · RESETTING'));
    const banner = el('roundBanner');
    if (state.phase === 'buy') {
      banner.classList.remove('hidden'); el('bannerKicker').textContent = 'BUY PHASE · ROUND ' + String(state.round).padStart(2, '0');
      el('bannerTitle').textContent = 'PREPARE LOADOUT'; el('bannerText').textContent = 'Choose equipment, then deploy to the objective.';
    } else if (state.phase === 'live' && state.player.alive && state.roundTime > 88) {
      banner.classList.remove('hidden'); el('bannerKicker').textContent = 'ROUND ' + String(state.round).padStart(2, '0') + ' · ATTACKING'; el('bannerTitle').textContent = 'SECURE THE SITE'; el('bannerText').textContent = 'Find a route, win the duel, and arm the device.';
      setTimeout(() => { if (state.phase === 'live') banner.classList.add('hidden'); }, 2300);
    } else if (state.phase === 'result') {
      banner.classList.remove('hidden'); el('bannerKicker').textContent = state.matchOver ? 'MATCH RESULT' : 'ROUND RESULT';
      el('bannerTitle').textContent = state.matchOver ? (state.scoreT >= 4 ? 'ATTACKING SIDE WINS' : 'DEFENDING SIDE WINS') : state.roundMessage;
      el('bannerText').textContent = state.matchOver ? 'Select start new match to deploy again.' : 'Cash awarded · next round preparing.';
    } else banner.classList.add('hidden');
    if (!live) { el('siteAStatus').textContent = 'UNSECURED'; el('siteBStatus').textContent = 'UNSECURED'; }
    else if (state.bomb) { el(state.bomb.site === 'A' ? 'siteAStatus' : 'siteBStatus').textContent = 'DEVICE ARMED'; }
    else { el('siteAStatus').textContent = state.siteNear && state.siteNear.id === 'A' ? 'IN RANGE' : 'UNSECURED'; el('siteBStatus').textContent = state.siteNear && state.siteNear.id === 'B' ? 'IN RANGE' : 'UNSECURED'; }
    if (state.bomb) { el('objectiveStatus').textContent = 'DEVICE ARMED · ' + Math.ceil(state.bomb.time) + ' SEC'; el('objectiveTitle').textContent = 'HOLD SITE ' + state.bomb.site; el('objectiveCopy').textContent = 'Protect the device while the defense unit attempts a counter-defuse.'; }
    else if (live) { el('objectiveStatus').textContent = 'ACTIVE TASK'; el('objectiveTitle').textContent = 'ARM THE DEVICE'; el('objectiveCopy').textContent = 'Reach either marked site, plant the device, and hold the area until detonation.'; }
    else { el('objectiveStatus').textContent = state.matchOver ? 'MATCH COMPLETE' : 'AWAITING DEPLOYMENT'; el('objectiveTitle').textContent = 'ARM THE DEVICE'; el('objectiveCopy').textContent = 'Reach either marked site, plant the device, and hold the area until detonation.'; }
    const alive = state.bots.filter(b => b.alive).length;
    el('hostileCount').textContent = String(alive).padStart(2, '0') + ' ACTIVE';
    el('rosterSlots').innerHTML = state.bots.map(b => '<div class="roster-slot' + (b.alive ? '' : ' dead') + '"><span class="bot-avatar">' + (b.alive ? 'CT' : '×') + '</span><span><b>' + b.name + '</b><small>' + (b.alive ? Math.max(0, b.hp) + ' HP · ACTIVE' : 'ELIMINATED') + '</small></span></div>').join('');
    const near = !!state.siteNear;
    el('plantPrompt').classList.toggle('visible', near && !state.bomb);
  }

  document.querySelectorAll('[data-buy]').forEach(button => button.addEventListener('click', () => buy(button.dataset.buy)));
  el('deployButton').addEventListener('click', () => { if (state.phase === 'buy') startRound(); });
  canvas.addEventListener('pointermove', e => { state.aim = worldPoint(e); });
  canvas.addEventListener('pointerdown', e => { if (e.button === 0) { state.shoot = true; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointerup', e => { if (e.button === 0) state.shoot = false; });
  canvas.addEventListener('pointerleave', () => { state.shoot = false; });
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(); keys[k] = true;
    if (['w','a','s','d','shift',' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === 'r') reload(); if (k === 'e') interact(); if (k === 'g') throwSmoke();
    if (k === 'b') { state.note = state.phase === 'buy' ? 'Choose equipment from the loadout panel.' : 'Buy phase has ended.'; updateUi(); }
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { state.shoot = false; for (const k of Object.keys(keys)) keys[k] = false; });

  function frame(time) {
    const dt = Math.min(.04, state.lastTime ? (time - state.lastTime) / 1000 : 0); state.lastTime = time;
    update(dt); draw();
    if (time - state.lastUi > 120) { updateUi(); state.lastUi = time; }
    requestAnimationFrame(frame);
  }
  updateUi(); requestAnimationFrame(frame);
})();
