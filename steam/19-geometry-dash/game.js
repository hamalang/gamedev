(() => {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const W = 960, H = 540, SIZE = 34, FLOOR = 420, CEILING = 94, END = 5600;
  const SPEED = 260, BEAT = 0.43, SAVE_KEY = 'pulse-circuit-runner-v1';
  const spikes = [
    { x: 450, count: 1, gravity: 1 }, { x: 750, count: 2, gravity: 1 },
    { x: 1080, count: 1, gravity: 1 }, { x: 1390, count: 2, gravity: 1 },
    { x: 2720, count: 1, gravity: -1 }, { x: 3030, count: 2, gravity: -1 },
    { x: 3340, count: 1, gravity: -1 }, { x: 3590, count: 2, gravity: -1 },
    { x: 4010, count: 1, gravity: 1 }, { x: 4270, count: 2, gravity: 1 },
    { x: 4840, count: 1, gravity: 1 }, { x: 5100, count: 3, gravity: 1 },
    { x: 5400, count: 1, gravity: 1 }
  ];
  const blocks = [
    { x: 1035, w: 48, h: 54 }, { x: 4535, w: 52, h: 58 }, { x: 5275, w: 50, h: 64 }
  ];
  const gates = [
    { x: 1630, gap: 178, width: 48 }, { x: 1880, gap: 252, width: 48 },
    { x: 2130, gap: 160, width: 48 }, { x: 2380, gap: 225, width: 48 }
  ];
  const pads = [{ x: 1235, w: 38 }];
  const orbs = [{ x: 875, y: 294, used: false }];
  const CHECKPOINTS = [820, 1500, 2600, 4000, 4800];
  const starField = Array.from({ length: 84 }, (_, i) => ({ x: (i * 137 + 41) % W, y: (i * 73 + 29) % 315, r: (i % 4) * 0.25 + 0.5, p: i * 0.77 }));
  const colors = ['#68e9ff', '#ff6bca', '#a8ff70', '#ffc861'];
  const validForms = ['cube', 'diamond', 'ring'];

  const stored = readSave();
  const state = {
    status: 'menu', mode: 'cube', practice: false, worldX: 105, y: FLOOR - SIZE, vy: 0,
    onGround: true, gravity: 1, inputHeld: false, jumpPressed: false, cameraX: 0,
    progress: 0, runTime: 0, beatTimer: 0, pulse: 0, rotation: 0, checkpoint: 105,
    respawnTimer: 0, attempts: stored.attempts, best: stored.best, clears: stored.clears,
    color: colors.includes(stored.color) ? stored.color : colors[0],
    form: validForms.includes(stored.form) ? stored.form : 'cube',
    sound: false, toastTimer: 0, lastFrame: 0, audio: null
  };

  function readSave() {
    try {
      const value = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!value || typeof value !== 'object') return { attempts: 0, best: 0, clears: 0 };
      return {
        attempts: clamp(value.attempts, 0, 999999, 0),
        best: clamp(value.best, 0, 100, 0),
        clears: clamp(value.clears, 0, 999999, 0),
        color: value.color, form: value.form
      };
    } catch { return { attempts: 0, best: 0, clears: 0 }; }
  }
  function clamp(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }
  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ attempts: state.attempts, best: state.best, clears: state.clears, color: state.color, form: state.form }));
    } catch { /* The run remains playable when storage is unavailable. */ }
    updateRecords();
  }
  function updateRecords() {
    $('attempt-total').textContent = String(state.attempts);
    $('best-total').textContent = String(state.best) + '%';
    $('clear-total').textContent = String(state.clears);
  }
  function currentMode(x) {
    if (x >= 1480 && x < 2600) return 'ship';
    if (x >= 2600 && x < 3740) return 'flip';
    return 'cube';
  }
  function setMode(next) {
    if (state.mode === next) return;
    state.mode = next;
    if (next === 'ship') {
      state.y = 244; state.vy = 0; state.gravity = 1; state.onGround = false;
    } else if (next === 'flip') {
      state.y = CEILING; state.vy = 0; state.gravity = -1; state.onGround = true;
    } else {
      state.y = FLOOR - SIZE; state.vy = 0; state.gravity = 1; state.onGround = true;
    }
    $('mode-chip').textContent = next === 'ship' ? 'SHIP' : next === 'flip' ? 'FLIP' : 'CUBE';
    state.pulse = 1;
  }
  function newRun(practice) {
    state.status = 'run'; state.practice = !!practice; state.worldX = 105; state.y = FLOOR - SIZE;
    state.vy = 0; state.onGround = true; state.gravity = 1; state.mode = 'cube';
    state.progress = 0; state.runTime = 0; state.beatTimer = 0; state.rotation = 0;
    state.checkpoint = 105; state.inputHeld = false; state.jumpPressed = false;
    orbs.forEach((orb) => { orb.used = false; });
    state.attempts += 1; persist();
    $('menu-overlay').hidden = true; $('result-overlay').hidden = true; $('pause-overlay').hidden = true;
    $('game-hud').hidden = false; $('practice-chip').hidden = !state.practice;
    $('mode-chip').textContent = 'CUBE'; $('progress-fill').style.width = '0%'; $('progress-label').textContent = '0%';
    if (state.sound) resumeAudio();
  }
  function endRun(cleared) {
    if (state.status !== 'run' && state.status !== 'respawn') return;
    state.status = cleared ? 'clear' : 'dead';
    const percent = cleared ? 100 : Math.floor(state.progress);
    state.best = Math.max(state.best, percent);
    if (cleared) state.clears += 1;
    persist();
    $('game-hud').hidden = true; $('pause-overlay').hidden = true;
    $('result-overlay').hidden = false;
    $('result-symbol').textContent = cleared ? '✦' : '×';
    $('result-kicker').textContent = cleared ? 'CIRCUIT COMPLETE' : 'RUN TERMINATED';
    $('result-title').textContent = cleared ? 'Circuit cleared!' : 'Keep the pulse.';
    $('result-copy').textContent = cleared ? 'A clean run through Neon Overpass.' : 'Every miss teaches the next input. Take another run.';
    $('result-progress').textContent = String(percent) + '%';
    $('result-attempt').textContent = String(state.attempts);
    $('result-best').textContent = String(state.best) + '%';
  }
  function die() {
    if (state.status !== 'run') return;
    state.inputHeld = false;
    state.best = Math.max(state.best, Math.floor(state.progress));
    if (state.practice && state.checkpoint > 105) {
      state.attempts += 1; persist();
      state.status = 'respawn'; state.respawnTimer = 0.58;
      state.worldX = state.checkpoint; state.progress = Math.min(99, state.worldX / END * 100);
      showToast('Checkpoint saved · run it again');
      return;
    }
    endRun(false);
  }
  function respawn() {
    state.status = 'run'; state.worldX = state.checkpoint; state.vy = 0;
    const mode = currentMode(state.worldX);
    state.mode = mode;
    if (mode === 'ship') { state.y = 244; state.gravity = 1; state.onGround = false; }
    else if (mode === 'flip') { state.y = CEILING; state.gravity = -1; state.onGround = true; }
    else { state.y = FLOOR - SIZE; state.gravity = 1; state.onGround = true; }
    $('mode-chip').textContent = mode === 'ship' ? 'SHIP' : mode === 'flip' ? 'FLIP' : 'CUBE';
  }
  function pause() {
    if (state.status !== 'run') return;
    state.status = 'paused'; state.inputHeld = false; $('pause-overlay').hidden = false;
  }
  function resume() {
    if (state.status !== 'paused') return;
    state.status = 'run'; $('pause-overlay').hidden = true; state.lastFrame = performance.now();
  }
  function openMenu() {
    state.status = 'menu'; state.inputHeld = false;
    $('game-hud').hidden = true; $('result-overlay').hidden = true; $('pause-overlay').hidden = true; $('menu-overlay').hidden = false;
  }
  function showToast(message) {
    $('toast').textContent = message; $('toast').classList.add('show'); state.toastTimer = 1.5;
  }
  function boxHits(x, y, width, height) {
    return state.worldX + SIZE > x && state.worldX < x + width && state.y + SIZE > y && state.y < y + height;
  }
  function hitHazards() {
    for (const spike of spikes) {
      const width = spike.count * 38;
      if (state.worldX + SIZE <= spike.x || state.worldX >= spike.x + width) continue;
      if (spike.gravity === 1 && state.y + SIZE > FLOOR - 41) return true;
      if (spike.gravity === -1 && state.y < CEILING + 41) return true;
    }
    for (const block of blocks) {
      if (boxHits(block.x, FLOOR - block.h, block.w, block.h)) return true;
    }
    if (state.mode === 'ship') {
      for (const gate of gates) {
        if (state.worldX + SIZE <= gate.x || state.worldX >= gate.x + gate.width) continue;
        if (state.y < gate.gap || state.y + SIZE > gate.gap + 124) return true;
      }
      if (state.y < CEILING + 16 || state.y + SIZE > FLOOR - 8) return true;
    }
    return false;
  }
  function hitOrb() {
    if (!state.jumpPressed || state.mode !== 'cube' || state.onGround) return false;
    for (const orb of orbs) {
      if (orb.used) continue;
      const dx = Math.abs(state.worldX + SIZE / 2 - orb.x);
      const dy = Math.abs(state.y + SIZE / 2 - orb.y);
      if (dx < 42 && dy < 72) {
        orb.used = true; state.vy = -760; state.onGround = false; state.pulse = 1;
        playTone(660, 0.1); return true;
      }
    }
    return false;
  }
  function update(dt) {
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) $('toast').classList.remove('show');
    }
    state.pulse = Math.max(0, state.pulse - dt * 2.8);
    if (state.status === 'respawn') {
      state.respawnTimer -= dt;
      if (state.respawnTimer <= 0) respawn();
      return;
    }
    if (state.status !== 'run') return;
    state.runTime += dt;
    state.worldX += SPEED * dt;
    const mode = currentMode(state.worldX);
    setMode(mode);
    if (mode === 'ship') {
      state.vy += (state.inputHeld ? -1180 : 920) * dt;
      state.vy = clamp(state.vy, -440, 440, 0);
      state.y += state.vy * dt;
    } else {
      hitOrb();
      if (state.jumpPressed && state.onGround && mode === 'cube') {
        state.vy = -682; state.onGround = false; state.pulse = 0.7; playTone(480, 0.075);
      } else if (state.jumpPressed && state.onGround && mode === 'flip') {
        state.vy = 682; state.onGround = false; state.pulse = 0.7; playTone(480, 0.075);
      }
      state.vy += 1950 * state.gravity * dt;
      state.y += state.vy * dt;
      if (state.gravity === 1 && state.y + SIZE >= FLOOR) {
        state.y = FLOOR - SIZE; state.vy = 0; state.onGround = true;
      } else if (state.gravity === -1 && state.y <= CEILING) {
        state.y = CEILING; state.vy = 0; state.onGround = true;
      } else state.onGround = false;
    }
    for (const pad of pads) {
      if (mode === 'cube' && state.onGround && state.worldX + SIZE >= pad.x && state.worldX < pad.x + pad.w) {
        state.vy = -770; state.onGround = false; state.pulse = 1; playTone(580, 0.1);
      }
    }
    if (hitHazards()) { die(); return; }
    if (state.practice) {
      for (const point of CHECKPOINTS) if (state.worldX >= point && state.checkpoint < point) {
        state.checkpoint = point; showToast('Checkpoint reached');
      }
    }
    state.progress = Math.min(100, state.worldX / END * 100);
    $('progress-fill').style.width = state.progress + '%';
    $('progress-label').textContent = String(Math.floor(state.progress)) + '%';
    if (mode !== 'ship' && state.onGround) state.rotation = 0;
    else state.rotation += dt * (mode === 'ship' ? 1.6 : 5.4) * state.gravity;
    if (state.sound) {
      state.beatTimer += dt;
      while (state.beatTimer >= BEAT) {
        state.beatTimer -= BEAT; state.pulse = 0.18;
        playTone(state.runTime % (BEAT * 4) < BEAT ? 110 : 165, 0.045);
      }
    }
    if (state.worldX >= END) endRun(true);
    state.jumpPressed = false;
  }
  function drawBackground(camera) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#101d3d'); bg.addColorStop(0.52, '#11142e'); bg.addColorStop(1, '#261739');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const parallax = (camera * 0.12) % W;
    for (const star of starField) {
      const x = (star.x - parallax + W) % W;
      ctx.globalAlpha = 0.23 + (Math.sin(state.runTime * 1.2 + star.p) + 1) * 0.13;
      ctx.fillStyle = '#bbd9ff'; ctx.beginPath(); ctx.arc(x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.strokeStyle = '#9dbbff0d'; ctx.lineWidth = 1;
    for (let x = -(camera * 0.32 % 48); x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 24; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();
    const glow = ctx.createRadialGradient(W * 0.68, H * 0.47, 20, W * 0.68, H * 0.47, 360);
    glow.addColorStop(0, '#6948aa1c'); glow.addColorStop(1, '#10152a00'); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }
  function drawTrack(camera) {
    const floorGlow = ctx.createLinearGradient(0, FLOOR, 0, H);
    floorGlow.addColorStop(0, '#65eaff1b'); floorGlow.addColorStop(1, '#10172c00');
    ctx.fillStyle = floorGlow; ctx.fillRect(0, FLOOR, W, H - FLOOR);
    ctx.fillStyle = '#121b35'; ctx.fillRect(0, FLOOR, W, H - FLOOR);
    ctx.strokeStyle = '#68e9ff'; ctx.lineWidth = 2.2; ctx.shadowColor = '#68e9ff'; ctx.shadowBlur = 13;
    ctx.beginPath(); ctx.moveTo(0, FLOOR); ctx.lineTo(W, FLOOR); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#b4dbff17'; ctx.lineWidth = 1;
    const offset = -(camera % 46);
    for (let x = offset; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, FLOOR + 1); ctx.lineTo(x - 22, H); ctx.stroke(); }
    for (let y = FLOOR + 25; y < H; y += 25) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const ceiling = ctx.createLinearGradient(0, 0, 0, CEILING);
    ceiling.addColorStop(0, '#ff6bca05'); ceiling.addColorStop(1, '#ff6bca13'); ctx.fillStyle = ceiling; ctx.fillRect(0, 0, W, CEILING);
    ctx.strokeStyle = '#ff6bca55'; ctx.beginPath(); ctx.moveTo(0, CEILING); ctx.lineTo(W, CEILING); ctx.stroke();
  }
  function drawBeatLanes(camera) {
    const first = Math.floor(camera / 142) * 142;
    for (let x = first; x < camera + W + 142; x += 142) {
      const sx = x - camera;
      ctx.strokeStyle = '#a2b7ef15'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx, 62); ctx.lineTo(sx, FLOOR); ctx.stroke();
      ctx.fillStyle = '#91a5d32e'; ctx.beginPath(); ctx.arc(sx, FLOOR - 7, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawSpikes(camera) {
    for (const spike of spikes) {
      const sx = spike.x - camera; if (sx < -100 || sx > W + 70) continue;
      for (let i = 0; i < spike.count; i++) {
        const x = sx + i * 38;
        const grad = ctx.createLinearGradient(x, CEILING, x + 38, FLOOR);
        grad.addColorStop(0, spike.gravity === 1 ? '#ff6bca' : '#ffc861'); grad.addColorStop(1, '#8d5bd1');
        ctx.fillStyle = grad; ctx.shadowColor = spike.gravity === 1 ? '#ff6bca' : '#ffc861'; ctx.shadowBlur = 12;
        ctx.beginPath();
        if (spike.gravity === 1) { ctx.moveTo(x, FLOOR); ctx.lineTo(x + 19, FLOOR - 43); ctx.lineTo(x + 38, FLOOR); }
        else { ctx.moveTo(x, CEILING); ctx.lineTo(x + 19, CEILING + 43); ctx.lineTo(x + 38, CEILING); }
        ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffe1f1aa'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    for (const block of blocks) {
      const x = block.x - camera; if (x < -100 || x > W + 100) continue;
      ctx.save(); ctx.shadowColor = '#aa7cff'; ctx.shadowBlur = 15;
      ctx.fillStyle = '#593f91'; ctx.fillRect(x, FLOOR - block.h, block.w, block.h);
      ctx.strokeStyle = '#c69bff'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, FLOOR - block.h + 1, block.w - 2, block.h - 2);
      ctx.fillStyle = '#daafff'; ctx.fillRect(x + 8, FLOOR - block.h + 8, 5, 5); ctx.restore();
    }
  }
  function drawGates(camera) {
    for (const gate of gates) {
      const x = gate.x - camera; if (x < -100 || x > W + 100) continue;
      const gapTop = gate.gap, gapBottom = gate.gap + 124;
      ctx.save(); ctx.shadowColor = '#68e9ff'; ctx.shadowBlur = 13;
      ctx.fillStyle = '#245375'; ctx.fillRect(x, CEILING + 1, gate.width, gapTop - CEILING - 1);
      ctx.fillRect(x, gapBottom, gate.width, FLOOR - gapBottom);
      ctx.strokeStyle = '#75eaff'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, CEILING + 1, gate.width - 2, gapTop - CEILING - 1); ctx.strokeRect(x + 1, gapBottom, gate.width - 2, FLOOR - gapBottom);
      ctx.fillStyle = '#a0f4ff'; ctx.fillRect(x - 3, gapTop - 3, gate.width + 6, 4); ctx.fillRect(x - 3, gapBottom - 1, gate.width + 6, 4);
      ctx.restore();
    }
  }
  function drawPortals(camera) {
    const portals = [{ x: 1480, color: '#68e9ff', label: 'FLIGHT' }, { x: 2600, color: '#ffc861', label: 'FLIP' }, { x: 3740, color: '#ff6bca', label: 'CUBE' }];
    for (const portal of portals) {
      const x = portal.x - camera; if (x < -70 || x > W + 70) continue;
      ctx.save(); ctx.strokeStyle = portal.color; ctx.lineWidth = 3; ctx.shadowColor = portal.color; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.ellipse(x, 270, 18 + Math.sin(state.runTime * 5) * 2, 91, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.ellipse(x, 270, 8, 71, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#e6edff91'; ctx.font = '800 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText(portal.label, x, 168);
    }
  }
  function drawPads(camera) {
    for (const pad of pads) {
      const x = pad.x - camera; if (x < -60 || x > W + 60) continue;
      ctx.save(); ctx.shadowColor = '#ffc861'; ctx.shadowBlur = 12; ctx.fillStyle = '#ffc861';
      ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.lineTo(x + 9, FLOOR - 13); ctx.lineTo(x + pad.w - 9, FLOOR - 13); ctx.lineTo(x + pad.w, FLOOR); ctx.fill(); ctx.restore();
    }
  }
  function drawOrbs(camera) {
    for (const orb of orbs) {
      if (orb.used) continue;
      const x = orb.x - camera; if (x < -50 || x > W + 50) continue;
      const radius = 13 + Math.sin(state.runTime * 6) * 2;
      ctx.save(); ctx.shadowColor = '#ffc861'; ctx.shadowBlur = 18; ctx.strokeStyle = '#ffc861'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, orb.y, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffc86155'; ctx.beginPath(); ctx.arc(x, orb.y, radius * .52, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }
  function drawPlayer(camera) {
    const x = state.worldX - camera; const y = state.y;
    ctx.save(); ctx.translate(x + SIZE / 2, y + SIZE / 2);
    for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.12 - i * 0.025; ctx.fillStyle = state.color; ctx.fillRect(-SIZE / 2 - 25 - i * 14, -9, 29, 18); }
    ctx.globalAlpha = 1; ctx.rotate(state.rotation);
    ctx.shadowColor = state.color; ctx.shadowBlur = 19 + state.pulse * 17;
    if (state.mode === 'ship') {
      ctx.fillStyle = state.color; ctx.beginPath(); ctx.moveTo(-17, -15); ctx.lineTo(18, 0); ctx.lineTo(-17, 15); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-2, 0, 3, 0, Math.PI * 2); ctx.fill();
    } else if (state.form === 'ring') {
      ctx.strokeStyle = state.color; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      if (state.form === 'diamond') { ctx.rotate(Math.PI / 4); }
      ctx.fillStyle = state.color; ctx.fillRect(-16, -16, 32, 32);
      ctx.strokeStyle = '#eaffff'; ctx.lineWidth = 2; ctx.strokeRect(-13, -13, 26, 26);
      ctx.fillStyle = '#081326'; ctx.fillRect(-8, -6, 5, 6); ctx.fillRect(4, -6, 5, 6);
      ctx.fillRect(-5, 5, 10, 3);
    }
    ctx.restore();
  }
  function drawFinish(camera) {
    const x = END - camera; if (x < -40 || x > W + 100) return;
    ctx.save(); ctx.shadowColor = '#a8ff70'; ctx.shadowBlur = 18; ctx.strokeStyle = '#a8ff70'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, FLOOR); ctx.stroke();
    for (let row = 0; row < 7; row++) for (let col = 0; col < 3; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#ecf9ff' : '#75d88a'; ctx.fillRect(x + col * 12, 76 + row * 12, 12, 12);
    }
    ctx.restore();
  }
  function draw() {
    const camera = state.status === 'menu' ? 0 : Math.max(0, state.worldX - 226);
    drawBackground(camera); drawBeatLanes(camera); drawTrack(camera);
    drawPortals(camera); drawSpikes(camera); drawPads(camera); drawOrbs(camera); drawGates(camera); drawFinish(camera);
    drawPlayer(camera);
    if (state.status === 'respawn') {
      ctx.fillStyle = '#06101c88'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c8faff'; ctx.textAlign = 'center'; ctx.font = '900 16px system-ui'; ctx.fillText('CHECKPOINT', W / 2, H / 2);
    }
  }
  function frame(now) {
    const dt = Math.min(0.04, (now - (state.lastFrame || now)) / 1000);
    state.lastFrame = now; update(dt); draw(); requestAnimationFrame(frame);
  }
  function ensureAudio() {
    if (state.audio) return state.audio;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    try { state.audio = new Audio(); return state.audio; } catch { return null; }
  }
  function resumeAudio() {
    const audio = ensureAudio(); if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
  }
  function playTone(frequency, duration) {
    if (!state.sound) return;
    const audio = ensureAudio(); if (!audio) return;
    const oscillator = audio.createOscillator(); const gain = audio.createGain();
    oscillator.type = 'triangle'; oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
    gain.gain.setValueAtTime(0.0001, audio.currentTime); gain.gain.exponentialRampToValueAtTime(0.055, audio.currentTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
    oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + duration + 0.01);
  }

  $('play-button').addEventListener('click', () => newRun(false));
  $('practice-button').addEventListener('click', () => newRun(true));
  $('retry-button').addEventListener('click', () => newRun(state.practice));
  $('menu-button').addEventListener('click', openMenu);
  $('pause-button').addEventListener('click', pause);
  $('resume-button').addEventListener('click', resume);
  $('restart-button').addEventListener('click', () => newRun(state.practice));
  $('sound-toggle').addEventListener('click', () => {
    state.sound = !state.sound;
    $('sound-toggle').setAttribute('aria-pressed', String(state.sound));
    $('sound-toggle').setAttribute('aria-label', state.sound ? 'Turn generated rhythm off' : 'Turn generated rhythm on');
    $('sound-toggle').querySelector('span').textContent = state.sound ? 'Sound on' : 'Sound off';
    if (state.sound) resumeAudio();
    if (state.status === 'menu') playTone(440, 0.09);
  });
  document.querySelectorAll('[data-color]').forEach((button) => button.addEventListener('click', () => {
    state.color = button.dataset.color; document.querySelectorAll('[data-color]').forEach((item) => item.classList.toggle('active', item === button)); persist();
  }));
  document.querySelectorAll('[data-form]').forEach((button) => button.addEventListener('click', () => {
    state.form = button.dataset.form; document.querySelectorAll('[data-form]').forEach((item) => item.classList.toggle('active', item === button)); persist();
  }));
  canvas.addEventListener('pointerdown', (event) => {
    if (state.status !== 'run') return;
    event.preventDefault(); state.inputHeld = true; state.jumpPressed = true;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
  });
  const releasePointer = () => { state.inputHeld = false; };
  canvas.addEventListener('pointerup', releasePointer); canvas.addEventListener('pointercancel', releasePointer);
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'w'].includes(key)) {
      event.preventDefault();
      if (state.status === 'dead') { newRun(state.practice); return; }
      if (state.status === 'run' && !state.inputHeld) state.jumpPressed = true;
      if (state.status === 'run') state.inputHeld = true;
    } else if (key === 'escape') {
      event.preventDefault(); if (state.status === 'run') pause(); else if (state.status === 'paused') resume();
    }
  });
  window.addEventListener('keyup', (event) => {
    if ([' ', 'arrowup', 'w'].includes(event.key.toLowerCase())) state.inputHeld = false;
  });
  window.addEventListener('blur', () => { state.inputHeld = false; });

  document.querySelectorAll('[data-color]').forEach((button) => button.classList.toggle('active', button.dataset.color === state.color));
  document.querySelectorAll('[data-form]').forEach((button) => button.classList.toggle('active', button.dataset.form === state.form));
  updateRecords(); requestAnimationFrame(frame);
})();
