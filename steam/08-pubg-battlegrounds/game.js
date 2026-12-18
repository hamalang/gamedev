(() => {
  'use strict';

  const canvas = document.getElementById('arena');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const STORAGE = 'last-drop-pubg-local-v1';
  const keys = new Set();
  const pointer = { x: W / 2, y: H / 2, down: false };
  const weapons = [
    { id: 'p1911', name: 'P1911 SIDEARM', short: 'P1911', mag: 12, reserve: 36, damage: 26, rate: 320, color: '#f0c477' },
    { id: 'scar', name: 'SCAR-L RIFLE', short: 'SCAR-L', mag: 30, reserve: 90, damage: 34, rate: 155, color: '#80c9ad' },
    { id: 's12k', name: 'S12K SHOTGUN', short: 'S12K', mag: 5, reserve: 20, damage: 74, rate: 610, color: '#ec9169' }
  ];
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const fmtTime = seconds => { const s = Math.max(0, Math.floor(seconds)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

  const saved = (() => { try { return JSON.parse(localStorage.getItem(STORAGE) || '{}'); } catch { return {}; } })();
  const state = {
    phase: 'waiting', drop: 'outskirts', startTime: 0, lastFrame: 0, lastShot: 0,
    player: { x: 190, y: 405, hp: 100, armor: 0, angle: 0 },
    bots: [], loot: [], bullets: [], particles: [],
    weapons: [null, null, null], currentSlot: 0, ammo: 12, reserve: 36, medkits: 0, ammoBoxes: 0, kills: 0,
    safe: { x: 480, y: 300, radius: 520, phase: 1, nextShrink: 20 }, time: 0, lastLootHint: '',
    bestPlace: Number(saved.bestPlace) || null, careerKills: Number(saved.careerKills) || 0, placement: 100
  };

  const el = id => document.getElementById(id);
  const setText = (id, value) => { const node = el(id); if (node) node.textContent = value; };
  const save = () => { try { localStorage.setItem(STORAGE, JSON.stringify({ bestPlace: state.bestPlace, careerKills: state.careerKills })); } catch {} };
  const toast = message => { setText('field-note', message); };

  function freshWeapon(slot, weapon) { return { ...weapon, slot, ammo: weapon.mag, reserve: weapon.reserve }; }
  function spawnLoot() {
    const items = [
      ['SCAR-L', 'weapon', 1], ['S12K', 'weapon', 2], ['Level 2 Vest', 'armor', 0],
      ['First Aid Kit', 'medkit', 0], ['5.56 Ammo', 'ammo', 0], ['7.62 Ammo', 'ammo', 0], ['Care Package', 'care', 0]
    ];
    state.loot = [];
    const center = state.drop === 'harbor' ? { x: 704, y: 290 } : { x: 200, y: 390 };
    for (let i = 0; i < 9; i += 1) {
      const item = items[Math.floor(Math.random() * items.length)];
      state.loot.push({ x: clamp(center.x + rand(-210, 210), 50, W - 50), y: clamp(center.y + rand(-160, 160), 70, H - 50), name: item[0], type: item[1], slot: item[2], picked: false });
    }
  }
  function spawnBots() {
    const count = state.drop === 'harbor' ? 15 : 10;
    state.bots = Array.from({ length: count }, (_, i) => {
      const angle = rand(0, Math.PI * 2);
      const r = rand(180, 470);
      return { id: i, x: clamp(state.player.x + Math.cos(angle) * r, 40, W - 40), y: clamp(state.player.y + Math.sin(angle) * r, 70, H - 40), hp: 100, speed: rand(7, 15), wander: rand(0, Math.PI * 2), shot: rand(0, 2), alive: true, flash: 0 };
    });
  }
  function resetMatch() {
    state.phase = 'waiting'; state.time = 0; state.kills = 0; state.placement = 100; state.bullets = []; state.particles = []; state.currentSlot = 0; state.medkits = 0; state.ammoBoxes = 0;
    state.player = state.drop === 'harbor' ? { x: 700, y: 310, hp: 100, armor: 0, angle: 0 } : { x: 185, y: 410, hp: 100, armor: 0, angle: 0 };
    state.weapons = [freshWeapon(0, weapons[0]), null, null];
    state.ammo = state.weapons[0].ammo; state.reserve = state.weapons[0].reserve;
    state.safe = { x: 480, y: 300, radius: 520, phase: 1, nextShrink: 20 };
    spawnLoot(); spawnBots();
    el('drop-panel').hidden = false; el('end-panel').hidden = true;
    setText('match-status', 'WAITING TO DEPLOY'); setText('phase-label', 'DROP PHASE'); setText('match-title', 'Every drop writes a new story.'); setText('match-subtitle', 'Land, loot, and outlast the field. The safe zone will keep moving.');
    updateHud();
  }
  function startMatch() {
    resetMatch(); state.phase = 'running'; state.startTime = performance.now();
    el('drop-panel').hidden = true; el('end-panel').hidden = true;
    setText('match-status', 'LIVE · SURVIVE'); setText('phase-label', 'LIVE MATCH'); setText('match-title', state.drop === 'harbor' ? 'Hot drop. Make every round count.' : 'Quiet start. Build your advantage.'); setText('match-subtitle', 'Loot supplies, watch the circle, and choose your fights.');
    toast('Move toward a crate and press E to loot. Stay inside the bright circle.');
  }
  function endMatch(won) {
    if (state.phase !== 'running') return;
    state.phase = 'ended'; state.placement = won ? 1 : Math.max(2, state.bots.filter(b => b.alive).length + 1);
    if (!state.bestPlace || state.placement < state.bestPlace) state.bestPlace = state.placement;
    state.careerKills += state.kills; save();
    el('end-panel').hidden = false; setText('end-kicker', won ? 'WINNER WINNER' : 'MATCH COMPLETE'); setText('end-title', won ? 'Field cleared.' : 'You are out.'); setText('end-copy', won ? 'You read the circle, took the fight, and stayed standing.' : 'The next drop is already waiting. Review your route and try again.'); setText('end-place', '#' + state.placement); setText('end-kills', state.kills); setText('match-status', won ? 'VICTORY' : 'ELIMINATED'); setText('phase-label', 'MATCH COMPLETE');
  }

  function equip(slot) {
    if (!state.weapons[slot]) { toast('That slot is empty. Loot a weapon crate first.'); return; }
    state.currentSlot = slot; state.ammo = state.weapons[slot].ammo; state.reserve = state.weapons[slot].reserve; updateHud();
  }
  function reload() {
    const gun = state.weapons[state.currentSlot]; if (!gun || state.ammo >= gun.mag || state.reserve <= 0) return;
    const need = gun.mag - state.ammo; const amount = Math.min(need, state.reserve); state.ammo += amount; state.reserve -= amount; gun.ammo = state.ammo; gun.reserve = state.reserve; toast('Reloaded ' + gun.name + '.'); updateHud();
  }
  function useMedkit() {
    if (state.medkits <= 0 || state.player.hp >= 100 || state.phase !== 'running') return;
    state.medkits -= 1; state.player.hp = Math.min(100, state.player.hp + 42); toast('First aid applied. Keep moving.'); updateHud();
  }
  function nearestLoot() { return state.loot.filter(item => !item.picked).sort((a, b) => distance(a, state.player) - distance(b, state.player))[0]; }
  function loot() {
    if (state.phase !== 'running') return; const item = nearestLoot();
    if (!item || distance(item, state.player) > 58) { toast('Move closer to a supply marker, then press E.'); return; }
    item.picked = true;
    if (item.type === 'weapon') { const slot = item.slot; state.weapons[slot] = freshWeapon(slot, weapons[slot]); toast('Picked up ' + weapons[slot].name + '. Press ' + (slot + 1) + ' to equip.'); }
    if (item.type === 'armor') { state.player.armor = Math.max(state.player.armor, 50); toast('Level 2 vest equipped.'); }
    if (item.type === 'medkit') { state.medkits += 1; toast('First Aid Kit added. Press Q when hurt.'); }
    if (item.type === 'ammo') { state.ammoBoxes += 1; state.reserve += 30; toast('Ammunition collected.'); }
    if (item.type === 'care') { state.ammoBoxes += 1; state.medkits += 1; state.player.armor = 75; toast('Care package opened: armor, ammo and a med kit.'); }
    updateHud();
  }

  function shoot() {
    if (state.phase !== 'running') return; const gun = state.weapons[state.currentSlot]; if (!gun) return; const now = performance.now();
    if (now - state.lastShot < gun.rate) return; state.lastShot = now;
    if (state.ammo <= 0) { toast('Empty magazine. Press R to reload.'); return; }
    state.ammo -= 1; gun.ammo = state.ammo;
    const spread = gun.id === 's12k' ? 0.09 : 0.025; const angle = state.player.angle + rand(-spread, spread);
    state.bullets.push({ x: state.player.x, y: state.player.y, vx: Math.cos(angle) * 520, vy: Math.sin(angle) * 520, life: 0.7, damage: gun.damage, color: gun.color });
    state.particles.push({ x: state.player.x + Math.cos(angle) * 20, y: state.player.y + Math.sin(angle) * 20, life: 0.12, color: '#ffd27a', size: 8 }); updateHud();
  }
  function hitBot(bot, damage) { bot.hp -= damage; bot.flash = 0.1; state.particles.push({ x: bot.x, y: bot.y, life: 0.2, color: '#f2a28e', size: 5 }); if (bot.hp <= 0) { bot.alive = false; state.kills += 1; state.placement = Math.max(1, state.placement - 1); state.player.hp = Math.min(100, state.player.hp + 2); toast('Elimination confirmed. Stay alert.'); if (!state.bots.some(b => b.alive)) endMatch(true); } }
  function updateBullets(dt) {
    state.bullets = state.bullets.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.life <= 0 || b.x < 0 || b.y < 55 || b.x > W || b.y > H) return false; const bot = state.bots.find(target => target.alive && Math.hypot(target.x - b.x, target.y - b.y) < 18); if (bot) { hitBot(bot, b.damage); return false; } return true; });
  }
  function updateBots(dt) {
    state.bots.forEach(bot => { if (!bot.alive) return; bot.flash = Math.max(0, bot.flash - dt); const d = distance(bot, state.player); if (d < 270) { bot.wander = Math.atan2(state.player.y - bot.y, state.player.x - bot.x) + Math.sin(state.time * 1.7 + bot.id) * 0.45; if (d < 225 && state.time - bot.shot > 1.3 + bot.id * 0.08) { bot.shot = state.time; const damage = 3 + Math.random() * 5; const absorbed = Math.min(state.player.armor, damage * 0.45); state.player.armor -= absorbed; state.player.hp -= damage - absorbed; el('damage-flash').classList.add('show'); setTimeout(() => el('damage-flash').classList.remove('show'), 90); if (state.player.hp <= 0) endMatch(false); } } else if (Math.random() < dt * 0.6) bot.wander += rand(-1.2, 1.2); bot.x = clamp(bot.x + Math.cos(bot.wander) * bot.speed * dt * 7, 30, W - 30); bot.y = clamp(bot.y + Math.sin(bot.wander) * bot.speed * dt * 7, 70, H - 30); });
  }
  function updatePlayer(dt) {
    let dx = 0; let dy = 0; if (keys.has('w') || keys.has('arrowup')) dy -= 1; if (keys.has('s') || keys.has('arrowdown')) dy += 1; if (keys.has('a') || keys.has('arrowleft')) dx -= 1; if (keys.has('d') || keys.has('arrowright')) dx += 1; const length = Math.hypot(dx, dy) || 1; const speed = 190; state.player.x = clamp(state.player.x + dx / length * speed * dt, 25, W - 25); state.player.y = clamp(state.player.y + dy / length * speed * dt, 70, H - 25);
    state.player.angle = Math.atan2(pointer.y - state.player.y, pointer.x - state.player.x);
  }
  function updateZone() {
    if (state.time > state.safe.nextShrink) { state.safe.phase += 1; state.safe.nextShrink += 20; state.safe.radius = Math.max(105, state.safe.radius - 78); state.safe.x = clamp(state.safe.x + rand(-75, 75), state.safe.radius, W - state.safe.radius); state.safe.y = clamp(state.safe.y + rand(-45, 45), 95 + state.safe.radius * 0.25, H - state.safe.radius * 0.25); toast('Safe zone moved. Rotate early and avoid the blue.'); }
    const d = Math.hypot(state.player.x - state.safe.x, state.player.y - state.safe.y); if (d > state.safe.radius) state.player.hp -= 4 / 60;
    const aliveBots = state.bots.filter(bot => bot.alive); if (aliveBots.length && state.time > 8) { const chance = state.drop === 'harbor' ? 0.055 : 0.035; aliveBots.forEach(bot => { if (Math.random() < chance / 60) { bot.alive = false; state.placement = Math.max(1, state.placement - 1); } }); if (!aliveBots.some(bot => bot.alive)) endMatch(true); }
  }

  function updateHud() {
    const gun = state.weapons[state.currentSlot] || weapons[0]; setText('best-place', state.bestPlace ? '#' + state.bestPlace : '—'); setText('career-kills', state.careerKills); setText('players-left', state.phase === 'waiting' ? 100 : state.placement); setText('alive-count', state.phase === 'waiting' ? 100 : state.placement); setText('kill-count', state.kills); setText('health-readout', Math.max(0, Math.round(state.player.hp))); setText('armor-readout', Math.max(0, Math.round(state.player.armor))); setText('ammo-mag', state.ammo); setText('ammo-reserve', state.reserve); setText('medkit-count', state.medkits); setText('ammo-supply-count', state.ammoBoxes); setText('weapon-name', gun.name); setText('slot-one', state.weapons[0] ? state.weapons[0].short : '— EMPTY —'); setText('slot-two', state.weapons[1] ? state.weapons[1].short : '— EMPTY —'); setText('slot-three', state.weapons[2] ? state.weapons[2].short : '— EMPTY —');
    const bar = el('health-bar'); if (bar) bar.style.width = clamp(state.player.hp, 0, 100) + '%'; const armor = el('armor-bar'); if (armor) armor.style.width = clamp(state.player.armor, 0, 100) + '%'; const ammoBar = el('ammo-bar'); if (ammoBar) ammoBar.style.width = clamp(state.ammo / gun.mag * 100, 0, 100) + '%'; const zone = el('zone-bar'); if (zone) zone.style.width = clamp(state.safe.radius / 520 * 100, 0, 100) + '%';
    setText('zone-name', 'PHASE ' + state.safe.phase + ' · ' + Math.round(state.safe.radius / 5.2) + '%'); setText('zone-clock', 'SAFE ZONE · ' + fmtTime(Math.max(0, state.safe.nextShrink - state.time))); setText('time-alive', fmtTime(state.time));
    el('loot-button').disabled = state.phase !== 'running' || !nearestLoot() || distance(nearestLoot(), state.player) > 58;
  }
  function drawMap() {
    ctx.fillStyle = '#617b65'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#769073'; ctx.fillRect(0, 58, W, H - 58);
    ctx.fillStyle = '#8b9e79'; ctx.fillRect(45, 105, 245, 180); ctx.fillStyle = '#718b6d'; ctx.fillRect(330, 78, 210, 160); ctx.fillStyle = '#869a76'; ctx.fillRect(620, 100, 275, 195);
    ctx.fillStyle = '#a5ad85'; ctx.fillRect(90, 390, 270, 120); ctx.fillStyle = '#9baf8a'; ctx.fillRect(510, 360, 320, 150);
    ctx.fillStyle = '#7c9a83'; ctx.fillRect(0, 290, W, 20); ctx.fillStyle = '#6b8f80'; ctx.fillRect(480, 58, 20, H - 58);
    ctx.strokeStyle = '#d0c19b'; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.beginPath(); ctx.moveTo(15, 340); ctx.lineTo(945, 340); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 38; i += 1) { const x = (i * 157) % W; const y = 82 + ((i * 97) % 485); ctx.fillStyle = i % 2 ? '#476d50' : '#52795a'; ctx.beginPath(); ctx.arc(x, y, 8 + (i % 3) * 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#384c44'; ctx.font = '700 12px Arial'; ctx.fillText('NORTH FARM', 100, 130); ctx.fillText('RIVERLINE', 516, 96); ctx.fillText('HARBOR YARD', 704, 145); ctx.fillText('OUTSKIRTS', 120, 470);
  }
  function drawZone() {
    ctx.save(); ctx.fillStyle = 'rgba(58,92,110,.24)'; ctx.fillRect(0, 58, W, H - 58); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(state.safe.x, state.safe.y, state.safe.radius, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.strokeStyle = '#d9f1bd'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(state.safe.x, state.safe.y, state.safe.radius, 0, Math.PI * 2); ctx.stroke();
  }
  function drawObjects() {
    state.loot.forEach(item => { if (item.picked) return; ctx.fillStyle = item.type === 'weapon' ? '#f4b23c' : '#c8d7bd'; ctx.fillRect(item.x - 8, item.y - 8, 16, 16); ctx.fillStyle = '#1b2a21'; ctx.font = '700 9px Arial'; ctx.textAlign = 'center'; ctx.fillText(item.type === 'weapon' ? 'W' : item.type === 'armor' ? 'A' : '+', item.x, item.y + 3); ctx.textAlign = 'left'; });
    state.bots.forEach(bot => { if (!bot.alive) return; ctx.fillStyle = bot.flash > 0 ? '#fff3d0' : '#d56c59'; ctx.beginPath(); ctx.arc(bot.x, bot.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#632f2c'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#ecb6a2'; ctx.fillRect(bot.x - 13, bot.y - 18, 26 * clamp(bot.hp / 100, 0, 1), 3); });
    state.bullets.forEach(b => { ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025); ctx.stroke(); });
    state.particles.forEach(p => { ctx.globalAlpha = clamp(p.life * 7, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life * 7, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; });
    ctx.save(); ctx.translate(state.player.x, state.player.y); ctx.rotate(state.player.angle); ctx.fillStyle = '#f4b23c'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#20342b'; ctx.fillRect(3, -4, 23, 8); ctx.restore();
  }
  function draw() { ctx.clearRect(0, 0, W, H); drawMap(); if (state.phase !== 'waiting') drawZone(); drawObjects(); }
  function loop(now) { const dt = Math.min(0.05, (now - (state.lastFrame || now)) / 1000); state.lastFrame = now; if (state.phase === 'running') { state.time += dt; updatePlayer(dt); if (pointer.down) shoot(); updateBullets(dt); updateBots(dt); updateZone(); state.particles = state.particles.filter(p => (p.life -= dt) > 0); updateHud(); } draw(); requestAnimationFrame(loop); }

  document.querySelectorAll('.drop-option').forEach(button => button.addEventListener('click', () => { document.querySelectorAll('.drop-option').forEach(other => other.classList.remove('selected')); button.classList.add('selected'); state.drop = button.dataset.drop; resetMatch(); }));
  el('deploy-button').addEventListener('click', startMatch); el('again-button').addEventListener('click', startMatch); el('reload-button').addEventListener('click', reload); el('use-medkit').addEventListener('click', useMedkit); el('loot-button').addEventListener('click', loot); el('touch-loot').addEventListener('click', loot); el('touch-fire').addEventListener('pointerdown', () => { pointer.down = true; }); el('touch-fire').addEventListener('pointerup', () => { pointer.down = false; });
  document.querySelectorAll('.slot').forEach(button => button.addEventListener('click', () => equip(Number(button.dataset.slot))));
  document.querySelectorAll('[data-move]').forEach(button => { const direction = button.dataset.move; button.addEventListener('pointerdown', () => keys.add(direction === 'up' ? 'arrowup' : direction === 'down' ? 'arrowdown' : direction === 'left' ? 'arrowleft' : 'arrowright')); button.addEventListener('pointerup', () => keys.delete(direction === 'up' ? 'arrowup' : direction === 'down' ? 'arrowdown' : direction === 'left' ? 'arrowleft' : 'arrowright')); });
  window.addEventListener('keydown', event => { const key = event.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) { keys.add(key); event.preventDefault(); } if (key === 'e') loot(); if (key === 'r') reload(); if (key === 'q') useMedkit(); if (['1', '2', '3'].includes(key)) equip(Number(key) - 1); });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointermove', event => { const rect = canvas.getBoundingClientRect(); pointer.x = (event.clientX - rect.left) * W / rect.width; pointer.y = (event.clientY - rect.top) * H / rect.height; }); canvas.addEventListener('pointerdown', event => { if (event.button === 0) pointer.down = true; }); window.addEventListener('pointerup', () => { pointer.down = false; });
  resetMatch(); requestAnimationFrame(loop);
})();
