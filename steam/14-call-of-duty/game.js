(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var arena = $('arena');
  var ctx = arena.getContext('2d');
  var mini = $('mini-map');
  var mctx = mini.getContext('2d');
  var WORLD = { width: 1800, height: 1320 };
  var SAVE_KEY = 'signal-break-field-record-v1';
  var COLORS = { lime: '#d7ef69', red: '#f16e5c', ink: '#101610', white: '#f0f2e8' };
  var mode = 'br';
  var run = null;
  var frameHandle = 0;
  var lastFrame = 0;
  var hudClock = 0;
  var toastClock = 0;
  var keys = Object.create(null);
  var input = { moveX: 0, moveY: 0, aimX: 0, aimY: 0, fire: false, pointerSeen: false, stickId: null };
  var hitFlash = 0;
  var reloadProgress = 0;

  var buildings = [
    { x: 190, y: 150, w: 205, h: 130, tone: 0 }, { x: 500, y: 115, w: 145, h: 170, tone: 1 },
    { x: 770, y: 210, w: 175, h: 120, tone: 2 }, { x: 1230, y: 130, w: 210, h: 150, tone: 0 },
    { x: 1550, y: 250, w: 160, h: 205, tone: 1 }, { x: 135, y: 495, w: 175, h: 185, tone: 2 },
    { x: 455, y: 450, w: 235, h: 135, tone: 0 }, { x: 1050, y: 460, w: 170, h: 185, tone: 1 },
    { x: 1435, y: 665, w: 240, h: 145, tone: 2 }, { x: 250, y: 850, w: 210, h: 150, tone: 1 },
    { x: 670, y: 930, w: 195, h: 170, tone: 0 }, { x: 1110, y: 905, w: 225, h: 145, tone: 2 },
    { x: 1515, y: 1040, w: 170, h: 170, tone: 0 }, { x: 960, y: 80, w: 128, h: 118, tone: 1 },
    { x: 940, y: 1120, w: 135, h: 125, tone: 0 }, { x: 60, y: 1090, w: 145, h: 125, tone: 2 }
  ];
  var trees = [
    [85, 330], [430, 345], [730, 390], [1010, 360], [1470, 375], [1720, 580], [760, 705],
    [1180, 725], [1310, 820], [525, 745], [85, 790], [545, 1190], [840, 1170], [1370, 1145],
    [1720, 950], [1090, 710], [380, 680], [900, 510], [900, 800], [1480, 540], [285, 725],
    [775, 610], [1220, 330], [1600, 830], [370, 1060], [1290, 1080], [1020, 830], [1675, 130]
  ];
  var enemyNames = ['Viper-2', 'Hawk-11', 'Ghost-4', 'Rook-9', 'Mako-3', 'Echo-6'];
  var enemyStarts = [[230, 380], [760, 405], [1510, 510], [370, 720], [1320, 800], [930, 1110]];
  var lootStarts = [
    { x: 620, y: 335, type: 'ammo' }, { x: 1170, y: 365, type: 'armor' },
    { x: 680, y: 790, type: 'medical' }, { x: 1480, y: 920, type: 'ammo' }, { x: 480, y: 1100, type: 'armor' }
  ];

  function readRecord() {
    try {
      var data = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return { wins: Math.max(0, Number(data.wins) || 0), bestElims: Math.max(0, Number(data.bestElims) || 0), bestTime: Math.max(0, Number(data.bestTime) || 0) };
    } catch (error) { return { wins: 0, bestElims: 0, bestTime: 0 }; }
  }
  function writeRecord() {
    if (!run) return;
    var record = readRecord();
    record.bestElims = Math.max(record.bestElims, run.kills);
    record.bestTime = Math.max(record.bestTime, Math.floor(run.elapsed));
    if (run.outcome === 'win') record.wins += 1;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(record)); } catch (error) { /* Storage may be disabled by the browser. */ }
    $('operator-best').textContent = String(record.bestElims).padStart(2, '0');
  }
  function showScreen(name) {
    $('briefing-screen').classList.toggle('is-active', name === 'briefing');
    $('match-screen').classList.toggle('is-active', name === 'match');
  }
  function formatTime(seconds) {
    var safe = Math.max(0, Math.floor(seconds));
    return String(Math.floor(safe / 60)).padStart(2, '0') + ':' + String(safe % 60).padStart(2, '0');
  }
  function distance(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function random(min, max) { return min + Math.random() * (max - min); }
  function intersectsCircleRect(x, y, radius, rect) {
    var nearX = clamp(x, rect.x, rect.x + rect.w), nearY = clamp(y, rect.y, rect.y + rect.h);
    var dx = x - nearX, dy = y - nearY;
    return dx * dx + dy * dy < radius * radius;
  }
  function blocked(x, y, radius) {
    if (x < radius + 10 || y < radius + 10 || x > WORLD.width - radius - 10 || y > WORLD.height - radius - 10) return true;
    for (var i = 0; i < buildings.length; i++) if (intersectsCircleRect(x, y, radius, buildings[i])) return true;
    return false;
  }
  function moveEntity(entity, dx, dy, radius) {
    if (!blocked(entity.x + dx, entity.y, radius)) entity.x += dx;
    if (!blocked(entity.x, entity.y + dy, radius)) entity.y += dy;
  }
  function getCamera() {
    var rect = arena.getBoundingClientRect();
    var width = rect.width || window.innerWidth, height = rect.height || window.innerHeight;
    return { x: clamp(run.player.x - width / 2, 0, WORLD.width - width), y: clamp(run.player.y - height / 2, 0, WORLD.height - height), width: width, height: height };
  }
  function screenToWorld(screenX, screenY) {
    var camera = getCamera();
    return { x: camera.x + screenX, y: camera.y + screenY };
  }
  function startRun() {
    if (frameHandle) cancelAnimationFrame(frameHandle);
    var player = { x: 900, y: 660, radius: 15, health: 100, armor: 100, plates: 2, ammo: 30, reserve: 120, angle: -Math.PI / 2, down: false, respawn: 0, fireWait: 0, reload: 0 };
    run = {
      mode: mode, player: player, elapsed: 0, duration: 180, zone: { x: 900, y: 660, startRadius: 720, minRadius: 125, delay: 15, radius: 720 },
      enemies: enemyStarts.map(function (point, i) { return { id: i, name: enemyNames[i], x: point[0], y: point[1], radius: 14, health: 100, alive: true, fireWait: random(.2, 1.2), wander: random(-1, 1), strafe: random(-1, 1), flash: 0 }; }),
      bullets: [], particles: [], loot: lootStarts.map(function (item, i) { return { id: 's' + i, x: item.x, y: item.y, type: item.type, alive: true }; }),
      kills: 0, lootCount: 0, respawns: mode === 'resurgence' ? 2 : 0, outcome: null, lastSafeDamage: 0, hitMarker: 0
    };
    input.moveX = 0; input.moveY = 0; input.fire = false; input.pointerSeen = false;
    keys = Object.create(null); reloadProgress = 0; hitFlash = 0;
    $('match-mode-label').textContent = mode === 'br' ? 'BATTLE ROYALE' : 'RESURGENCE';
    $('objective-title').textContent = mode === 'br' ? 'CLEAR THE PERIMETER' : 'SURGE PROTOCOL';
    $('objective-subtitle').textContent = mode === 'br' ? 'Eliminate hostiles · stay inside the signal ring' : 'Two local redeploys · return to the fight';
    $('result-backdrop').hidden = true;
    $('kill-feed').replaceChildren();
    showScreen('match');
    resizeCanvas();
    lastFrame = performance.now();
    hudClock = 0;
    updateHud();
    frameHandle = requestAnimationFrame(tick);
  }
  function finishMatch(outcome, reason) {
    if (!run || run.outcome) return;
    run.outcome = outcome;
    input.fire = false;
    writeRecord();
    $('result-title').textContent = outcome === 'win' ? 'LAST OPERATOR STANDING' : 'OPERATOR LOST';
    $('result-copy').textContent = reason || (outcome === 'win' ? 'Every hostile is down. The signal holds.' : 'The perimeter went quiet. Regroup and try again.');
    $('result-elims').textContent = String(run.kills).padStart(2, '0');
    $('result-survival').textContent = formatTime(run.elapsed);
    $('result-loot').textContent = String(run.lootCount).padStart(2, '0');
    $('result-backdrop').hidden = false;
  }
  function addFeed(text) {
    var row = document.createElement('div');
    row.className = 'feed-entry';
    var b = document.createElement('b'); b.textContent = 'FIELD LOG';
    var span = document.createElement('span'); span.textContent = '  ' + text;
    row.appendChild(b); row.appendChild(span);
    $('kill-feed').prepend(row);
    while ($('kill-feed').children.length > 4) $('kill-feed').lastElementChild.remove();
  }
  function toast(message) {
    $('combat-toast').textContent = message;
    $('combat-toast').classList.add('is-visible');
    toastClock = 1.6;
  }
  function spawnParticles(x, y, color, count) {
    for (var i = 0; i < count; i++) run.particles.push({ x: x, y: y, vx: random(-90, 90), vy: random(-90, 90), life: random(.15, .5), color: color, radius: random(1.5, 3.5) });
  }
  function firePlayer() {
    var player = run.player;
    if (player.down || player.reload > 0 || player.fireWait > 0) return;
    if (player.ammo <= 0) { if (player.reserve > 0) startReload(); else { toast('NO AMMUNITION'); player.fireWait = .5; } return; }
    var camera = getCamera();
    var target = screenToWorld(input.aimX || camera.width * .75, input.aimY || camera.height * .5);
    var angle = Math.atan2(target.y - player.y, target.x - player.x);
    player.angle = angle;
    var spread = random(-.035, .035);
    angle += spread;
    run.bullets.push({ team: 'player', x: player.x + Math.cos(angle) * 22, y: player.y + Math.sin(angle) * 22, vx: Math.cos(angle) * 870, vy: Math.sin(angle) * 870, life: .75, damage: 38, color: '#eff5bb' });
    player.ammo -= 1;
    player.fireWait = .13;
    run.particles.push({ x: player.x + Math.cos(angle) * 28, y: player.y + Math.sin(angle) * 28, vx: Math.cos(angle) * 35, vy: Math.sin(angle) * 35, life: .08, color: '#eff3bd', radius: 4 });
  }
  function fireEnemy(enemy) {
    var player = run.player;
    var angle = Math.atan2(player.y - enemy.y, player.x - enemy.x) + random(-.12, .12);
    run.bullets.push({ team: 'enemy', x: enemy.x + Math.cos(angle) * 18, y: enemy.y + Math.sin(angle) * 18, vx: Math.cos(angle) * 430, vy: Math.sin(angle) * 430, life: .95, damage: random(6, 10), color: '#ff9a74' });
    enemy.fireWait = random(.58, .95);
  }
  function startReload() {
    if (!run || run.player.down || run.player.reload > 0 || run.player.ammo >= 30 || run.player.reserve <= 0) return;
    run.player.reload = 1.15;
    reloadProgress = 0;
    toast('RELOADING');
  }
  function usePlate() {
    if (!run || run.player.down || run.player.plates <= 0 || run.player.armor >= 100 || run.outcome) return;
    var player = run.player;
    player.plates -= 1;
    player.armor = Math.min(100, player.armor + 50);
    toast('ARMOR PLATE INSERTED');
    updateHud();
  }
  function nearestLoot() {
    if (!run) return null;
    var best = null, bestDistance = 74;
    run.loot.forEach(function (item) {
      if (!item.alive) return;
      var d = distance(run.player, item);
      if (d < bestDistance) { best = item; bestDistance = d; }
    });
    return best;
  }
  function collectLoot() {
    var item = nearestLoot();
    if (!item) { toast('NO SUPPLIES IN RANGE'); return; }
    item.alive = false;
    run.lootCount += 1;
    if (item.type === 'ammo') { run.player.reserve = Math.min(210, run.player.reserve + 45); toast('AMMUNITION +45'); }
    else if (item.type === 'armor') { run.player.plates = Math.min(5, run.player.plates + 1); toast('ARMOR PLATE +1'); }
    else { run.player.health = Math.min(100, run.player.health + 35); toast('MEDICAL KIT +35'); }
    addFeed('Supply secured · ' + item.type.toUpperCase());
    updateHud();
  }
  function onPlayerDown() {
    if (!run || run.outcome || run.player.down) return;
    if (run.mode === 'resurgence' && run.respawns > 0 && run.elapsed < run.duration - 8) {
      run.respawns -= 1;
      run.player.down = true;
      run.player.respawn = 3.5;
      run.player.health = 0;
      run.bullets = run.bullets.filter(function (bullet) { return bullet.team !== 'enemy'; });
      addFeed('Operator down · redeploy authorized');
      toast('REDEPLOY IN 04');
      return;
    }
    finishMatch('loss', 'You were eliminated. The training perimeter remains active.');
  }
  function redeploy() {
    if (!run) return;
    var choices = [[900, 660], [850, 590], [1000, 720]];
    var point = choices[Math.floor(Math.random() * choices.length)];
    if (blocked(point[0], point[1], run.player.radius)) point = [900, 660];
    run.player.x = point[0]; run.player.y = point[1]; run.player.health = 65; run.player.armor = 25; run.player.down = false; run.player.respawn = 0;
    run.player.ammo = Math.max(run.player.ammo, 18);
    spawnParticles(run.player.x, run.player.y, COLORS.lime, 14);
    addFeed('Redeployed · return to the signal ring');
    toast('REDEPLOY COMPLETE');
    updateHud();
  }
  function eliminateEnemy(enemy) {
    if (!enemy.alive) return;
    enemy.alive = false;
    run.kills += 1;
    spawnParticles(enemy.x, enemy.y, '#d78464', 10);
    addFeed('Hostile down · ' + enemy.name);
    run.loot.push({ id: 'd' + enemy.id + '-' + run.kills, x: enemy.x, y: enemy.y, type: run.kills % 3 === 0 ? 'armor' : 'ammo', alive: true });
    if (!run.enemies.some(function (item) { return item.alive; })) finishMatch('win', 'You cleared the perimeter and secured the signal.');
  }
  function hitPlayer(damage) {
    var player = run.player;
    if (player.down) return;
    var absorbed = Math.min(player.armor, damage * .72);
    player.armor = Math.max(0, player.armor - absorbed);
    player.health = Math.max(0, player.health - (damage - absorbed));
    hitFlash = .18;
    spawnParticles(player.x, player.y, '#fb725f', 3);
    if (player.health <= 0) onPlayerDown();
  }
  function updateBullets(dt) {
    for (var i = run.bullets.length - 1; i >= 0; i--) {
      var bullet = run.bullets[i];
      bullet.life -= dt;
      bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt;
      var remove = bullet.life <= 0 || blocked(bullet.x, bullet.y, 2);
      if (!remove && bullet.team === 'player') {
        for (var e = 0; e < run.enemies.length; e++) {
          var enemy = run.enemies[e];
          if (!enemy.alive || distance(bullet, enemy) > enemy.radius + 5) continue;
          enemy.health -= bullet.damage;
          enemy.flash = .1;
          run.hitMarker = .14;
          spawnParticles(bullet.x, bullet.y, '#f7e6bd', 4);
          if (enemy.health <= 0) eliminateEnemy(enemy);
          remove = true;
          break;
        }
      } else if (!remove && bullet.team === 'enemy' && !run.player.down && distance(bullet, run.player) < run.player.radius + 4) {
        hitPlayer(bullet.damage);
        remove = true;
      }
      if (remove) run.bullets.splice(i, 1);
    }
  }
  function updateEnemies(dt) {
    var player = run.player;
    run.enemies.forEach(function (enemy) {
      if (!enemy.alive) return;
      enemy.flash = Math.max(0, enemy.flash - dt);
      enemy.fireWait -= dt;
      if (player.down) return;
      var d = distance(enemy, player);
      var angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      if (d < 510 && d > 175) {
        var pace = 52 * dt;
        var side = Math.sin(run.elapsed * .7 + enemy.id) * .25;
        moveEntity(enemy, Math.cos(angle) * pace - Math.sin(angle) * pace * side, Math.sin(angle) * pace + Math.cos(angle) * pace * side, enemy.radius);
      } else if (d < 155) {
        moveEntity(-Math.cos(angle) * 34 * dt + Math.sin(angle) * enemy.strafe * 20 * dt, -Math.sin(angle) * 34 * dt - Math.cos(angle) * enemy.strafe * 20 * dt, enemy.radius);
      } else if (d > 510 && Math.random() < .01) {
        enemy.wander += random(-.8, .8);
        enemy.x = clamp(enemy.x + Math.cos(enemy.wander) * 8, 20, WORLD.width - 20);
        enemy.y = clamp(enemy.y + Math.sin(enemy.wander) * 8, 20, WORLD.height - 20);
      }
      if (d < 390 && enemy.fireWait <= 0) fireEnemy(enemy);
    });
  }
  function updateZone(dt) {
    var zone = run.zone;
    var progress = clamp((run.elapsed - zone.delay) / (run.duration - zone.delay), 0, 1);
    zone.radius = zone.startRadius + (zone.minRadius - zone.startRadius) * progress;
    var playerOutside = distance(run.player, zone) > zone.radius;
    if (!run.player.down && playerOutside) {
      run.lastSafeDamage += dt;
      if (run.lastSafeDamage > .55) {
        run.lastSafeDamage = 0;
        hitPlayer(4);
        toast('OUTSIDE SIGNAL RING');
      }
    }
    run.enemies.forEach(function (enemy) {
      if (enemy.alive && distance(enemy, zone) > zone.radius + 90) enemy.health -= dt * 4.5;
      if (enemy.alive && enemy.health <= 0) eliminateEnemy(enemy);
    });
  }
  function update(dt) {
    if (!run || run.outcome) return;
    run.elapsed += dt;
    var player = run.player;
    player.fireWait = Math.max(0, player.fireWait - dt);
    if (player.reload > 0) {
      player.reload = Math.max(0, player.reload - dt);
      reloadProgress = 1 - player.reload / 1.15;
      if (player.reload === 0) {
        var needed = 30 - player.ammo;
        var loaded = Math.min(needed, player.reserve);
        player.ammo += loaded; player.reserve -= loaded; reloadProgress = 0;
        toast('WEAPON READY');
      }
    }
    if (player.down) {
      player.respawn = Math.max(0, player.respawn - dt);
      if (player.respawn <= 0) redeploy();
    } else {
      var keyX = (keys.d || keys.ArrowRight ? 1 : 0) - (keys.a || keys.ArrowLeft ? 1 : 0);
      var keyY = (keys.s || keys.ArrowDown ? 1 : 0) - (keys.w || keys.ArrowUp ? 1 : 0);
      var moveX = input.moveX || keyX, moveY = input.moveY || keyY;
      var length = Math.sqrt(moveX * moveX + moveY * moveY);
      if (length > 1) { moveX /= length; moveY /= length; }
      var speed = keys.Shift ? 265 : 205;
      moveEntity(player, moveX * speed * dt, moveY * speed * dt, player.radius);
      var camera = getCamera();
      if (!input.pointerSeen) { input.aimX = camera.width * .72; input.aimY = camera.height * .5; }
      var target = screenToWorld(input.aimX, input.aimY);
      if (distance(target, player) > 5) player.angle = Math.atan2(target.y - player.y, target.x - player.x);
      if (input.fire) firePlayer();
    }
    updateEnemies(dt);
    updateBullets(dt);
    updateZone(dt);
    run.particles.forEach(function (particle) { particle.life -= dt; particle.x += particle.vx * dt; particle.y += particle.vy * dt; });
    run.particles = run.particles.filter(function (particle) { return particle.life > 0; });
    hitFlash = Math.max(0, hitFlash - dt);
    run.hitMarker = Math.max(0, run.hitMarker - dt);
    toastClock = Math.max(0, toastClock - dt);
    if (!toastClock) $('combat-toast').classList.remove('is-visible');
    if (run.elapsed >= run.duration && !run.outcome) finishMatch(run.kills >= 3 ? 'win' : 'loss', run.kills >= 3 ? 'Clock expired with the strongest local field record.' : 'Training time expired before the perimeter was cleared.');
    hudClock += dt;
    if (hudClock >= .08) { hudClock = 0; updateHud(); }
  }
  function tick(now) {
    if (!run) return;
    var dt = Math.min(.04, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    draw();
    drawMiniMap();
    if (!run.outcome) frameHandle = requestAnimationFrame(tick);
  }
  function resizeCanvas() {
    var rect = arena.getBoundingClientRect();
    var ratio = Math.min(2, window.devicePixelRatio || 1);
    var width = Math.max(1, Math.floor(rect.width));
    var height = Math.max(1, Math.floor(rect.height));
    arena.width = Math.floor(width * ratio); arena.height = Math.floor(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function drawGround(camera) {
    ctx.fillStyle = '#56684c'; ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.fillStyle = '#627554';
    for (var y = 12; y < WORLD.height; y += 116) for (var x = (y % 232) ? 30 : 90; x < WORLD.width; x += 145) {
      ctx.globalAlpha = .16 + ((x + y) % 5) * .02; ctx.fillRect(x, y, 36 + ((x + y) % 4) * 9, 20 + ((x * y) % 3) * 7);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#76786a';
    ctx.beginPath(); ctx.moveTo(0, 337); ctx.lineTo(670, 426); ctx.lineTo(1260, 394); ctx.lineTo(1800, 290); ctx.lineTo(1800, 330); ctx.lineTo(1270, 440); ctx.lineTo(668, 470); ctx.lineTo(0, 376); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(620, 0); ctx.lineTo(662, 0); ctx.lineTo(758, 500); ctx.lineTo(700, 950); ctx.lineTo(744, 1320); ctx.lineTo(705, 1320); ctx.lineTo(658, 950); ctx.lineTo(710, 496); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(232,225,189,.36)'; ctx.lineWidth = 2; ctx.setLineDash([18, 15]);
    ctx.beginPath(); ctx.moveTo(0, 357); ctx.lineTo(670, 447); ctx.lineTo(1260, 417); ctx.lineTo(1800, 310); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(641, 0); ctx.lineTo(732, 500); ctx.lineTo(679, 950); ctx.lineTo(724, 1320); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#315b62'; ctx.beginPath(); ctx.moveTo(1700, 0); ctx.lineTo(1800, 0); ctx.lineTo(1800, 1320); ctx.lineTo(1690, 1320); ctx.lineTo(1640, 1060); ctx.lineTo(1705, 820); ctx.lineTo(1648, 590); ctx.lineTo(1720, 330); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(139,195,181,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(1712, 0); ctx.lineTo(1655, 330); ctx.lineTo(1690, 600); ctx.lineTo(1645, 820); ctx.lineTo(1710, 1065); ctx.lineTo(1705, 1320); ctx.stroke();
    ctx.strokeStyle = 'rgba(224,236,210,.1)'; ctx.lineWidth = 2; ctx.strokeRect(12, 12, WORLD.width - 24, WORLD.height - 24);
    ctx.fillStyle = 'rgba(231,239,216,.35)'; ctx.font = '700 12px monospace'; ctx.fillText('ASHEN RIDGE // TRAINING SECTOR', 46, 46);
    ctx.font = '700 9px monospace'; ctx.fillText('NORTH DEPOT', 475, 432); ctx.fillText('SIGNAL YARD', 855, 645); ctx.fillText('RIVER GATE', 1387, 610); ctx.fillText('OLD FARM', 385, 790);
  }
  function drawBuildings() {
    var tones = ['#747565', '#686c5e', '#807e6d'];
    buildings.forEach(function (building, i) {
      ctx.fillStyle = 'rgba(18,24,18,.34)'; ctx.fillRect(building.x + 8, building.y + 10, building.w, building.h);
      ctx.fillStyle = '#4a5145'; ctx.fillRect(building.x - 6, building.y - 6, building.w + 12, building.h + 12);
      ctx.fillStyle = tones[building.tone]; ctx.fillRect(building.x, building.y, building.w, building.h);
      ctx.fillStyle = 'rgba(215,219,194,.19)'; ctx.fillRect(building.x + 8, building.y + 8, building.w - 16, 7);
      ctx.strokeStyle = 'rgba(23,29,22,.75)'; ctx.lineWidth = 2; ctx.strokeRect(building.x, building.y, building.w, building.h);
      ctx.fillStyle = 'rgba(37,47,39,.64)';
      var cols = Math.max(2, Math.floor(building.w / 48)); var rows = Math.max(1, Math.floor(building.h / 46));
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) ctx.fillRect(building.x + 17 + c * 44, building.y + 23 + r * 41, 12, 8);
      ctx.fillStyle = '#343d34'; ctx.fillRect(building.x + building.w * .44, building.y + building.h - 15, 20, 15);
      if (i % 4 === 0) { ctx.fillStyle = 'rgba(27,36,29,.42)'; ctx.fillRect(building.x + building.w * .18, building.y + building.h * .35, building.w * .64, 6); }
    });
  }
  function drawTrees() {
    trees.forEach(function (tree, i) {
      var radius = 13 + (i % 4) * 2;
      ctx.fillStyle = 'rgba(16,24,17,.28)'; ctx.beginPath(); ctx.ellipse(tree[0] + 5, tree[1] + 9, radius + 5, radius * .65, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ['#334d38', '#3b563c', '#425f40'][i % 3]; ctx.beginPath(); ctx.arc(tree[0], tree[1], radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(154,172,105,.22)'; ctx.beginPath(); ctx.arc(tree[0] - 4, tree[1] - 5, radius * .52, 0, Math.PI * 2); ctx.fill();
    });
  }
  function drawZone() {
    var zone = run.zone;
    ctx.save();
    ctx.fillStyle = 'rgba(27,50,53,.27)'; ctx.beginPath(); ctx.rect(0, 0, WORLD.width, WORLD.height); ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(215,239,105,.87)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.radius - 8, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(233,246,166,.19)'; ctx.lineWidth = 1; ctx.setLineDash([10, 9]); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
  function drawLoot() {
    run.loot.forEach(function (item) {
      if (!item.alive) return;
      ctx.save(); ctx.translate(item.x, item.y);
      ctx.fillStyle = 'rgba(10,15,11,.32)'; ctx.fillRect(-13, -7, 27, 21);
      ctx.fillStyle = item.type === 'armor' ? '#78bad0' : item.type === 'medical' ? '#e7836d' : '#dbc17a';
      ctx.fillRect(-13, -11, 26, 18); ctx.strokeStyle = '#242d25'; ctx.lineWidth = 2; ctx.strokeRect(-13, -11, 26, 18);
      ctx.strokeStyle = 'rgba(20,28,21,.7)'; ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, 3); ctx.moveTo(7, -7); ctx.lineTo(-7, 3); ctx.stroke();
      ctx.restore();
    });
  }
  function drawActor(actor, isPlayer) {
    if (!isPlayer && !actor.alive) return;
    ctx.save(); ctx.translate(actor.x, actor.y);
    var angle = isPlayer ? actor.angle : Math.atan2(run.player.y - actor.y, run.player.x - actor.x);
    if (isPlayer && actor.down) { ctx.fillStyle = 'rgba(215,239,105,.35)'; ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill(); }
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(10,14,11,.4)'; ctx.beginPath(); ctx.ellipse(1, 5, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isPlayer ? (hitFlash > 0 ? '#fa917c' : '#d7ef69') : (actor.flash > 0 ? '#fff2db' : '#e16d5c');
    ctx.beginPath(); ctx.arc(0, 0, actor.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isPlayer ? '#273125' : '#472f2b'; ctx.fillRect(3, -4, 19, 8);
    ctx.fillStyle = '#202720'; ctx.beginPath(); ctx.arc(-3, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (!isPlayer) {
      ctx.fillStyle = 'rgba(14,17,14,.8)'; ctx.fillRect(actor.x - 15, actor.y - 25, 30, 4);
      ctx.fillStyle = '#ef806b'; ctx.fillRect(actor.x - 15, actor.y - 25, 30 * Math.max(0, actor.health / 100), 4);
    }
  }
  function drawBullets() {
    run.bullets.forEach(function (bullet) {
      ctx.strokeStyle = bullet.color; ctx.globalAlpha = .65; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bullet.x - bullet.vx * .018, bullet.y - bullet.vy * .018); ctx.lineTo(bullet.x, bullet.y); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = bullet.color; ctx.beginPath(); ctx.arc(bullet.x, bullet.y, 2, 0, Math.PI * 2); ctx.fill();
    });
  }
  function drawParticles() {
    run.particles.forEach(function (particle) {
      ctx.globalAlpha = Math.max(0, particle.life * 2.4); ctx.fillStyle = particle.color; ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2); ctx.fill();
    }); ctx.globalAlpha = 1;
  }
  function draw() {
    if (!run) return;
    var rect = arena.getBoundingClientRect();
    var width = rect.width || window.innerWidth, height = rect.height || window.innerHeight;
    var ratio = Math.min(2, window.devicePixelRatio || 1);
    if (arena.width !== Math.floor(width * ratio) || arena.height !== Math.floor(height * ratio)) resizeCanvas();
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    var camera = getCamera();
    ctx.save(); ctx.translate(-camera.x, -camera.y);
    drawGround(camera); drawZone(); drawTrees(); drawBuildings(); drawLoot();
    run.enemies.forEach(function (enemy) { drawActor(enemy, false); });
    if (!run.player.down) drawActor(run.player, true);
    drawBullets(); drawParticles();
    ctx.restore();
    if (run.hitMarker > 0) {
      ctx.save(); ctx.translate(input.aimX, input.aimY); ctx.strokeStyle = 'rgba(243,247,225,.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(-3, -3); ctx.moveTo(7, -7); ctx.lineTo(3, -3); ctx.moveTo(-7, 7); ctx.lineTo(-3, 3); ctx.moveTo(7, 7); ctx.lineTo(3, 3); ctx.stroke(); ctx.restore();
    }
    if (run.player.down && !run.outcome) {
      ctx.fillStyle = 'rgba(11,15,12,.64)'; ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center'; ctx.fillStyle = COLORS.lime; ctx.font = '900 22px Arial'; ctx.fillText('REDEPLOY IN ' + Math.ceil(run.player.respawn), width / 2, height / 2 - 6);
      ctx.fillStyle = '#e3e8db'; ctx.font = '10px monospace'; ctx.fillText('RETURN TO THE SIGNAL RING', width / 2, height / 2 + 17);
    }
  }
  function drawMiniMap() {
    if (!run) return;
    var width = mini.width, height = mini.height;
    mctx.clearRect(0, 0, width, height);
    mctx.fillStyle = '#4b624b'; mctx.fillRect(0, 0, width, height);
    mctx.fillStyle = '#72786a'; mctx.beginPath(); mctx.moveTo(0, height * .29); mctx.lineTo(width * .4, height * .37); mctx.lineTo(width * .75, height * .34); mctx.lineTo(width, height * .24); mctx.lineTo(width, height * .27); mctx.lineTo(width * .75, height * .38); mctx.lineTo(width * .4, height * .41); mctx.lineTo(0, height * .33); mctx.fill();
    mctx.fillStyle = '#315a61'; mctx.beginPath(); mctx.moveTo(width * .94, 0); mctx.lineTo(width, 0); mctx.lineTo(width, height); mctx.lineTo(width * .92, height); mctx.lineTo(width * .9, height * .74); mctx.lineTo(width * .94, height * .5); mctx.lineTo(width * .9, height * .28); mctx.closePath(); mctx.fill();
    buildings.forEach(function (building) { mctx.fillStyle = 'rgba(27,34,27,.78)'; mctx.fillRect(building.x / WORLD.width * width, building.y / WORLD.height * height, building.w / WORLD.width * width, building.h / WORLD.height * height); });
    var scaleX = width / WORLD.width, scaleY = height / WORLD.height;
    mctx.strokeStyle = 'rgba(215,239,105,.95)'; mctx.lineWidth = 1.5; mctx.beginPath(); mctx.arc(run.zone.x * scaleX, run.zone.y * scaleY, run.zone.radius * scaleX, 0, Math.PI * 2); mctx.stroke();
    run.loot.forEach(function (item) { if (!item.alive) return; mctx.fillStyle = '#e8d087'; mctx.fillRect(item.x * scaleX - 1.5, item.y * scaleY - 1.5, 3, 3); });
    run.enemies.forEach(function (enemy) { if (!enemy.alive) return; mctx.fillStyle = '#ef6e5c'; mctx.beginPath(); mctx.arc(enemy.x * scaleX, enemy.y * scaleY, 2.4, 0, Math.PI * 2); mctx.fill(); });
    mctx.fillStyle = COLORS.lime; mctx.beginPath(); mctx.arc(run.player.x * scaleX, run.player.y * scaleY, 3.2, 0, Math.PI * 2); mctx.fill();
    mctx.strokeStyle = 'rgba(215,239,105,.6)'; mctx.lineWidth = 1; mctx.beginPath(); mctx.moveTo(run.player.x * scaleX, run.player.y * scaleY); mctx.lineTo((run.player.x + Math.cos(run.player.angle) * 42) * scaleX, (run.player.y + Math.sin(run.player.angle) * 42) * scaleY); mctx.stroke();
  }
  function updateHud() {
    if (!run) return;
    var player = run.player;
    var hostiles = run.enemies.filter(function (enemy) { return enemy.alive; }).length;
    $('hostile-count').textContent = String(hostiles).padStart(2, '0');
    $('kill-count').textContent = String(run.kills).padStart(2, '0');
    $('health-value').textContent = String(Math.ceil(player.health));
    $('armor-value').textContent = String(Math.ceil(player.armor));
    $('health-fill').style.width = Math.max(0, player.health) + '%';
    $('armor-fill').style.width = Math.max(0, player.armor) + '%';
    $('plate-pips').textContent = player.plates ? '● '.repeat(player.plates).trim() : '—';
    $('ammo-mag').textContent = String(player.ammo).padStart(2, '0');
    $('ammo-reserve').textContent = String(player.reserve).padStart(3, '0');
    $('reload-meter').firstElementChild.style.width = Math.round(reloadProgress * 100) + '%';
    var untilClose = Math.max(0, run.zone.delay - run.elapsed);
    $('zone-caption').textContent = untilClose > 0 ? 'RING MOVES IN' : 'MATCH TIME';
    $('zone-timer').textContent = formatTime(untilClose > 0 ? untilClose : run.duration - run.elapsed);
    $('zone-progress').firstElementChild.style.width = Math.max(4, Math.round(run.zone.radius / run.zone.startRadius * 100)) + '%';
    var item = nearestLoot();
    $('interact-prompt').classList.toggle('is-visible', !!item && !player.down);
    $('interact-label').textContent = item ? 'COLLECT ' + item.type.toUpperCase() : 'COLLECT SUPPLY';
    if (player.down && run.mode === 'resurgence') $('objective-subtitle').textContent = 'Redeploy available · remaining tickets ' + run.respawns;
    else if (run.mode === 'resurgence') $('objective-subtitle').textContent = 'Redeploy tickets ' + run.respawns + ' · stay inside the signal ring';
  }
  function setAim(event) {
    var rect = arena.getBoundingClientRect();
    input.aimX = event.clientX - rect.left; input.aimY = event.clientY - rect.top; input.pointerSeen = true;
  }
  function bindControls() {
    document.querySelectorAll('.mode-card').forEach(function (button) {
      button.addEventListener('click', function () {
        mode = button.dataset.mode;
        document.querySelectorAll('.mode-card').forEach(function (card) { var selected = card === button; card.classList.toggle('selected', selected); card.setAttribute('aria-pressed', String(selected)); });
      });
    });
    $('deploy-button').addEventListener('click', startRun);
    $('retry-button').addEventListener('click', startRun);
    $('briefing-button').addEventListener('click', function () { showScreen('briefing'); $('result-backdrop').hidden = true; run = null; });
    $('leave-button').addEventListener('click', function () {
      if (run && !run.outcome) finishMatch('loss', 'You left the training perimeter before the exercise ended.');
    });
    arena.addEventListener('pointermove', function (event) { setAim(event); });
    arena.addEventListener('pointerdown', function (event) {
      setAim(event);
      if (event.pointerType === 'mouse' && event.button === 0) { input.fire = true; arena.setPointerCapture(event.pointerId); }
    });
    arena.addEventListener('pointerup', function (event) { if (event.pointerType === 'mouse') input.fire = false; });
    arena.addEventListener('pointercancel', function () { input.fire = false; });
    document.addEventListener('keydown', function (event) {
      var key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(event.key) >= 0) event.preventDefault();
      keys[key] = true;
      if (key === 'r') startReload();
      if (key === 'q') usePlate();
      if (key === 'e') collectLoot();
      if (key === 'Escape' && $('match-screen').classList.contains('is-active') && run && !run.outcome) finishMatch('loss', 'You left the training perimeter before the exercise ended.');
    });
    document.addEventListener('keyup', function (event) { var key = event.key.length === 1 ? event.key.toLowerCase() : event.key; keys[key] = false; });
    window.addEventListener('blur', function () { input.fire = false; keys = Object.create(null); });
    $('stick-shell').addEventListener('pointerdown', function (event) {
      input.stickId = event.pointerId; $('stick-shell').setPointerCapture(event.pointerId); event.preventDefault(); updateStick(event);
    });
    $('stick-shell').addEventListener('pointermove', function (event) { if (input.stickId === event.pointerId) { event.preventDefault(); updateStick(event); } });
    $('stick-shell').addEventListener('pointerup', releaseStick);
    $('stick-shell').addEventListener('pointercancel', releaseStick);
    $('touch-fire').addEventListener('pointerdown', function (event) { event.preventDefault(); input.fire = true; $('touch-fire').setPointerCapture(event.pointerId); });
    $('touch-fire').addEventListener('pointerup', function () { input.fire = false; });
    $('touch-fire').addEventListener('pointercancel', function () { input.fire = false; });
    $('touch-reload').addEventListener('click', startReload);
    $('touch-plate').addEventListener('click', usePlate);
    window.addEventListener('resize', resizeCanvas);
  }
  function updateStick(event) {
    var rect = $('stick-shell').getBoundingClientRect();
    var centerX = rect.left + rect.width / 2, centerY = rect.top + rect.height / 2;
    var dx = event.clientX - centerX, dy = event.clientY - centerY;
    var radius = Math.max(24, rect.width * .34), magnitude = Math.sqrt(dx * dx + dy * dy);
    if (magnitude > radius) { dx = dx / magnitude * radius; dy = dy / magnitude * radius; }
    input.moveX = dx / radius; input.moveY = dy / radius;
    $('stick-knob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  function releaseStick(event) {
    if (input.stickId !== null && (!event || event.pointerId === input.stickId)) {
      input.stickId = null; input.moveX = 0; input.moveY = 0; $('stick-knob').style.transform = 'translate(0,0)';
    }
  }
  function init() {
    $('operator-best').textContent = String(readRecord().bestElims).padStart(2, '0');
    bindControls();
    resizeCanvas();
  }
  init();
})();
