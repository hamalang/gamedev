(() => {
  'use strict';

  const SAVE_KEY = 'site-zero-siege-drill-v1';
  const WIDTH = 9;
  const HEIGHT = 7;
  const $ = (id) => document.getElementById(id);
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const ATTACKERS = [
    { id: 'nix', name: 'Nix', role: 'SCOUT', mark: 'N', kit: 'drone', gadget: 'Sensor drone', copy: 'Sweep the lanes to reveal the defending setup.', damage: 28 },
    { id: 'vale', name: 'Vale', role: 'BREACHER', mark: 'V', kit: 'breach', gadget: 'Cutting charge', copy: 'Open a soft panel to create a new approach.', damage: 42 },
    { id: 'moss', name: 'Moss', role: 'ENTRY', mark: 'M', kit: 'smoke', gadget: 'Smoke screen', copy: 'Break sight across a lane for one cycle.', damage: 35 },
    { id: 'kestrel', name: 'Kestrel', role: 'DISRUPTOR', mark: 'K', kit: 'stun', gadget: 'Flash charge', copy: 'Stun a nearby hostile before your team pushes.', damage: 35 },
    { id: 'finch-a', name: 'Finch', role: 'SUPPORT', mark: 'F', kit: 'heal', gadget: 'Field kit', copy: 'Restore a teammate who has taken damage.', damage: 28 }
  ];
  const DEFENDERS = [
    { id: 'warden', name: 'Warden', role: 'ANCHOR', mark: 'W', kit: 'reinforce', gadget: 'Quick brace', copy: 'Strengthen a soft wall during the fight.', damage: 34 },
    { id: 'coil', name: 'Coil', role: 'TRAPPER', mark: 'C', kit: 'trap', gadget: 'Entry trap', copy: 'Trap an open tile to punish the next hostile crossing.', damage: 32 },
    { id: 'sable', name: 'Sable', role: 'ROAMER', mark: 'S', kit: 'smoke', gadget: 'Smoke screen', copy: 'Break sight across a lane for one cycle.', damage: 35 },
    { id: 'vex', name: 'Vex', role: 'INTEL', mark: 'X', kit: 'drone', gadget: 'Camera sweep', copy: 'Mark attackers visible across the floor.', damage: 30 },
    { id: 'pike', name: 'Pike', role: 'SUPPORT', mark: 'P', kit: 'heal', gadget: 'Field kit', copy: 'Restore a teammate who has taken damage.', damage: 28 }
  ];
  const INITIAL_BOARD = [
    '#########',
    '#..s....#',
    '#....r..#',
    '#..#..o.#',
    '#..#....#',
    '#..s....#',
    '#########'
  ];

  function newOperators(defs, side, positions) {
    return defs.map((item, index) => ({ ...item, side, x: positions[index][0], y: positions[index][1], hp: 100, maxHp: 100, stunned: false }));
  }
  function buildBoard() {
    return INITIAL_BOARD.map((row) => Array.from(row, (char) => char === '#' ? 'hard' : char === 's' ? 'soft' : char === 'r' ? 'reinforced' : char === 'o' ? 'objective' : 'floor'));
  }
  function makeRound(round, playerSide, scores) {
    return {
      round, playerSide, scores: { attack: scores.attack, defense: scores.defense }, phase: 'prep', board: buildBoard(),
      attackers: newOperators(ATTACKERS, 'attack', [[1,1],[1,2],[1,3],[1,4],[1,5]]),
      defenders: newOperators(DEFENDERS, 'defense', [[6,1],[7,2],[7,3],[7,4],[6,5]]),
      selectedId: null, selectedTile: null, activeAction: null, used: [], prepUsed: 0, scanned: false,
      traps: [], smoke: [], bomb: null, log: [{ tone: 'good', text: 'Ops ready. Review the lanes, then set your approach.' }],
      completed: false, winner: null, resultText: ''
    };
  }
  function newMatch() { return makeRound(1, 'attack', { attack: 0, defense: 0 }); }
  function loadMatch() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || saved.version !== 1 || !saved.match || !Array.isArray(saved.match.board)) return newMatch();
      return saved.match;
    } catch { return newMatch(); }
  }
  let match = loadMatch();
  let lastAction = '';

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, match })); } catch { /* Local storage is optional. */ }
  }
  function ownSide() { return match.playerSide; }
  function enemySide() { return ownSide() === 'attack' ? 'defense' : 'attack'; }
  function team(side) { return side === 'attack' ? match.attackers : match.defenders; }
  function ownTeam() { return team(ownSide()); }
  function enemies() { return team(enemySide()); }
  function alive(list) { return list.filter((op) => op.hp > 0); }
  function selected() { return ownTeam().find((op) => op.id === match.selectedId && op.hp > 0) || null; }
  function allScores() { return match.scores.attack + match.scores.defense; }
  function tileType(x, y) { return match.board[y] && match.board[y][x]; }
  function occupantAt(x, y) { return match.attackers.concat(match.defenders).find((op) => op.hp > 0 && op.x === x && op.y === y); }
  function addLog(text, tone) {
    match.log.push({ text, tone: tone || '' });
    match.log = match.log.slice(-24);
  }
  function opName(op) { return op ? op.name : 'Operator'; }
  function opDistance(a, b) { return distance(a, b); }
  function isWall(type) { return type === 'hard' || type === 'reinforced' || type === 'soft'; }
  function canStand(x, y) {
    const type = tileType(x, y);
    return type && !isWall(type) && !occupantAt(x, y);
  }
  function traceCells(a, b) {
    const points = [];
    let x = a.x; let y = a.y;
    const dx = Math.abs(b.x - a.x); const sx = a.x < b.x ? 1 : -1;
    const dy = -Math.abs(b.y - a.y); const sy = a.y < b.y ? 1 : -1;
    let error = dx + dy;
    while (x !== b.x || y !== b.y) {
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x += sx; }
      if (twice <= dx) { error += dx; y += sy; }
      if (x !== b.x || y !== b.y) points.push([x, y]);
    }
    return points;
  }
  function clearShot(a, b) {
    if (distance(a, b) > 5) return false;
    for (const point of traceCells(a, b)) {
      if (isWall(tileType(point[0], point[1]))) return false;
      if (match.smoke.some((smoke) => smoke.x === point[0] && smoke.y === point[1])) return false;
    }
    return true;
  }
  function visible(op) {
    if (match.scanned) return true;
    if (match.phase !== 'combat') return false;
    return ownTeam().some((ally) => ally.hp > 0 && clearShot(ally, op));
  }
  function findOpAt(x, y) { return match.attackers.concat(match.defenders).find((op) => op.hp > 0 && op.x === x && op.y === y); }
  function getObjective() {
    for (let y = 0; y < HEIGHT; y += 1) for (let x = 0; x < WIDTH; x += 1) if (tileType(x, y) === 'objective') return { x, y };
    return { x: 6, y: 3 };
  }
  function contested(side, position) {
    return alive(team(side === 'attack' ? 'defense' : 'attack')).some((op) => distance(op, position) <= 1);
  }
  function getSelectedTarget() {
    return match.selectedTile ? { x: match.selectedTile.x, y: match.selectedTile.y } : null;
  }

  function setHint(text) { $('action-hint').textContent = text; }
  function addSmoke(x, y) {
    match.smoke = match.smoke.filter((item) => item.x !== x || item.y !== y);
    match.smoke.push({ x, y, cycles: 2 });
  }
  function usePrep(action) {
    if (match.phase !== 'prep' || match.prepUsed >= 2) return;
    const target = getSelectedTarget();
    if (action === 'scan') {
      if (ownSide() !== 'attack') return;
      match.scanned = true; match.prepUsed += 1;
      addLog('Drone sweep returned five hostile positions.', 'good'); setHint('Drone intel is marked. Choose a soft panel or begin the round.');
    } else if (action === 'breach') {
      if (ownSide() !== 'attack') return;
      if (!target || tileType(target.x, target.y) !== 'soft') return setHint('Select a soft wall panel on the map before breaching.');
      match.board[target.y][target.x] = 'floor'; match.prepUsed += 1;
      addLog('Soft panel breached. A new lane is open.', 'good'); setHint('Opening made. Begin the round or continue with the new route.');
    } else if (action === 'reinforce') {
      if (ownSide() !== 'defense') return;
      if (!target || tileType(target.x, target.y) !== 'soft') return setHint('Select a soft wall panel on the map to reinforce.');
      match.board[target.y][target.x] = 'reinforced'; match.prepUsed += 1;
      addLog('Wall panel reinforced.', 'good'); setHint('Reinforcement set. Choose one more setup action or begin.');
    } else if (action === 'trap') {
      if (ownSide() !== 'defense') return;
      if (!target || !['floor','objective'].includes(tileType(target.x, target.y)) || occupantAt(target.x, target.y)) return setHint('Select an open, unoccupied tile to place the trap.');
      match.traps.push({ x: target.x, y: target.y, side: 'defense' }); match.prepUsed += 1;
      addLog('Entry trap placed on the selected tile.', 'good'); setHint('Trap placed. Begin the round when ready.');
    }
    save(); render();
  }

  function startCombat() {
    if (match.phase !== 'prep') return;
    match.phase = 'combat'; match.selectedId = ownTeam()[0].id; match.activeAction = null; match.used = [];
    $('briefing-label').textContent = 'LIVE ROUND · ' + (ownSide() === 'attack' ? 'ATTACKERS' : 'DEFENDERS');
    $('briefing-title').textContent = ownSide() === 'attack' ? 'Find the opening. Secure the site.' : 'Hold the site. Watch the entry lanes.';
    $('briefing-copy').textContent = 'Select an operator, choose an action, then click a target on the map. Your team acts once each before hostiles respond.';
    addLog('Round live. Fireteam has the first action cycle.', 'good'); setHint('Select an action for ' + opName(selected()) + '.'); save(); render();
  }

  function chooseAction(action) {
    if (match.phase !== 'combat') return;
    const op = selected();
    if (!op) return setHint('Select an active teammate first.');
    if (match.used.includes(op.id)) return setHint(op.name + ' has already acted this cycle. Choose another operator.');
    match.activeAction = action;
    const instructions = {
      move: 'Click an open tile next to ' + op.name + '.',
      shoot: 'Click a visible hostile within range and a clear line.',
      gadget: op.gadget + ': ' + op.copy,
      objective: ownSide() === 'attack' ? 'Move beside the site and secure the device.' : 'Move beside the planted device and begin defusing.'
    };
    setHint(instructions[action] || 'Choose a target on the map.');
    document.querySelectorAll('[data-action]').forEach((button) => button.classList.toggle('active', button.dataset.action === action));
    save();
  }

  function takeMove(op, x, y) {
    if (distance(op, { x, y }) !== 1 || !canStand(x, y)) return setHint('Move one tile to an open space.');
    op.x = x; op.y = y;
    const trapIndex = match.traps.findIndex((trap) => trap.side !== op.side && trap.x === x && trap.y === y);
    if (trapIndex >= 0) {
      op.hp = Math.max(0, op.hp - 30); match.traps.splice(trapIndex, 1);
      addLog(op.name + ' triggered an entry trap for 30 damage.', 'alert');
      if (op.hp <= 0) addLog(op.name + ' is out of the round.', 'alert');
    } else addLog(op.name + ' moved to grid ' + (x + 1) + ' / ' + (y + 1) + '.');
    completeAction(op);
  }

  function takeShot(op, target) {
    if (!target || target.side === op.side || target.hp <= 0 || !visible(target)) return setHint('No visible hostile at that location. Use a drone or move for a clear angle.');
    if (!clearShot(op, target)) return setHint('Target is out of range or blocked by cover.');
    const damage = op.damage + ((match.round + op.id.length) % 5);
    target.hp = Math.max(0, target.hp - damage);
    addLog(op.name + ' hit ' + target.name + ' for ' + damage + ' damage.', target.hp <= 0 ? 'good' : '');
    if (target.hp <= 0) addLog(target.name + ' is out of the round.', 'alert');
    completeAction(op);
  }

  function takeGadget(op, x, y, targetOp) {
    const type = tileType(x, y);
    if (op.kit === 'drone') {
      if (match.scanned) return setHint('Intel has already been swept this round.');
      match.scanned = true; addLog(op.name + ' marked hostile positions with a sensor sweep.', 'good'); completeAction(op); return;
    }
    if (op.kit === 'breach' || op.kit === 'reinforce') {
      if (type !== 'soft') return setHint('Choose a soft wall panel for this gadget.');
      match.board[y][x] = op.kit === 'breach' ? 'floor' : 'reinforced';
      addLog(op.name + (op.kit === 'breach' ? ' breached a soft panel.' : ' braced a soft panel.'), 'good'); completeAction(op); return;
    }
    if (op.kit === 'trap') {
      if (!['floor','objective'].includes(type) || occupantAt(x, y)) return setHint('Choose an open, unoccupied tile for the trap.');
      match.traps.push({ x, y, side: op.side }); addLog(op.name + ' set a trap on the entry lane.'); completeAction(op); return;
    }
    if (op.kit === 'smoke') {
      if (isWall(type)) return setHint('Smoke needs an open tile.');
      addSmoke(x, y); addLog(op.name + ' deployed smoke to interrupt sight.'); completeAction(op); return;
    }
    if (op.kit === 'stun') {
      if (!targetOp || targetOp.side === op.side || distance(op, targetOp) > 2 || !visible(targetOp)) return setHint('Select a visible hostile within two tiles.');
      targetOp.stunned = true; addLog(op.name + ' disrupted ' + targetOp.name + ' for one response.', 'good'); completeAction(op); return;
    }
    if (op.kit === 'heal') {
      if (!targetOp || targetOp.side !== op.side || targetOp.hp >= targetOp.maxHp || distance(op, targetOp) > 2) return setHint('Select a wounded teammate within two tiles.');
      const before = targetOp.hp; targetOp.hp = Math.min(targetOp.maxHp, targetOp.hp + 32);
      addLog(op.name + ' restored ' + (targetOp.hp - before) + ' vitality to ' + targetOp.name + '.', 'good'); completeAction(op); return;
    }
    setHint('That gadget cannot target this tile.');
  }

  function takeObjective(op) {
    const site = getObjective();
    if (distance(op, site) > 1) return setHint('Move ' + op.name + ' to the site before using the objective.');
    if (ownSide() === 'attack') {
      if (match.bomb) return setHint('The device is already planted. Protect the site.');
      if (contested('attack', site)) return setHint('A defender is contesting the site. Clear the nearby lane first.');
      match.bomb = { plantedBy: 'attack', ticks: 2, fresh: true, defuse: 0 };
      addLog(op.name + ' planted the device. Defenders have two response cycles.', 'good');
      $('objective-copy').textContent = 'Device planted. Hold the site through two response cycles to complete the attack.';
      completeAction(op); return;
    }
    if (!match.bomb || match.bomb.plantedBy !== 'attack') return setHint('There is no hostile device to defuse.');
    if (contested('defense', site)) return setHint('An attacker is contesting the site. Clear the nearby lane first.');
    match.bomb.defuse += 1;
    addLog(op.name + ' advanced the defuse (' + match.bomb.defuse + ' / 2).', 'good');
    if (match.bomb.defuse >= 2) return endRound('defense', 'Defenders defused the device.');
    completeAction(op);
  }

  function onMapClick(x, y) {
    match.selectedTile = { x, y };
    if (match.phase === 'prep') {
      const type = tileType(x, y);
      setHint(type === 'soft' ? 'Soft panel selected. Use your breach or reinforcement order.' : 'Grid ' + (x + 1) + ' / ' + (y + 1) + ' selected.');
      render(); return;
    }
    if (match.phase !== 'combat') return;
    const op = selected(); const targetOp = findOpAt(x, y);
    if (!match.activeAction) {
      if (targetOp && targetOp.side === ownSide()) { match.selectedId = targetOp.id; setHint(targetOp.name + ' selected. Choose an action.'); }
      else setHint('Choose an action for your selected operator first.');
      render(); return;
    }
    if (!op) return setHint('Select a living teammate first.');
    if (match.used.includes(op.id)) return setHint(op.name + ' has already acted this cycle.');
    const action = match.activeAction; match.activeAction = null;
    if (action === 'move') takeMove(op, x, y);
    else if (action === 'shoot') takeShot(op, targetOp);
    else if (action === 'gadget') takeGadget(op, x, y, targetOp);
    else if (action === 'objective') takeObjective(op);
    document.querySelectorAll('[data-action]').forEach((button) => button.classList.remove('active'));
    save(); render();
  }

  function completeAction(op) {
    match.used.push(op.id);
    const remaining = alive(ownTeam()).filter((ally) => !match.used.includes(ally.id));
    if (!remaining.length) enemyPhase();
    else {
      const next = remaining[0]; match.selectedId = next.id;
      setHint('Action complete. ' + next.name + ' is ready; ' + remaining.length + ' teammate' + (remaining.length === 1 ? '' : 's') + ' left this cycle.');
    }
  }

  function neighbors(position) { return [[1,0],[-1,0],[0,1],[0,-1]].map((step) => ({ x: position.x + step[0], y: position.y + step[1] })); }
  function nextStep(start, goal) {
    const queue = [{ x: start.x, y: start.y, first: null }]; const visited = new Set([start.x + ',' + start.y]);
    while (queue.length) {
      const item = queue.shift();
      for (const next of neighbors(item)) {
        const key = next.x + ',' + next.y; if (visited.has(key) || !tileType(next.x, next.y) || isWall(tileType(next.x, next.y))) continue;
        if (occupantAt(next.x, next.y) && !(next.x === goal.x && next.y === goal.y)) continue;
        visited.add(key); const first = item.first || next;
        if (next.x === goal.x && next.y === goal.y) return first;
        queue.push({ x: next.x, y: next.y, first });
      }
    }
    return null;
  }
  function nearestTarget(actor, list) { return alive(list).sort((a, b) => distance(actor, a) - distance(actor, b) || a.hp - b.hp)[0] || null; }
  function aiAttack(actor) {
    const site = getObjective();
    if (actor.side === 'attack' && !match.bomb && distance(actor, site) <= 1 && !contested('attack', site)) {
      match.bomb = { plantedBy: 'attack', ticks: 2, fresh: true, defuse: 0 };
      addLog(actor.name + ' planted the device at the site.', 'alert'); $('objective-copy').textContent = 'The attackers planted. Defenders need to clear the site and complete the defuse.'; return;
    }
    if (actor.side === 'defense' && match.bomb && match.bomb.plantedBy === 'attack' && distance(actor, site) <= 1 && !contested('defense', site)) {
      match.bomb.defuse += 1; addLog(actor.name + ' started a defuse (' + match.bomb.defuse + ' / 2).', 'alert');
      if (match.bomb.defuse >= 2) endRound('defense', 'The defenders completed the defuse.'); return;
    }
    const target = nearestTarget(actor, ownTeam());
    if (target && clearShot(actor, target)) {
      const damage = actor.damage - 5 + ((match.round + actor.id.length) % 4);
      target.hp = Math.max(0, target.hp - damage);
      addLog(actor.name + ' returned fire on ' + target.name + ' for ' + damage + '.', target.hp <= 0 ? 'alert' : '');
      if (target.hp <= 0) addLog(target.name + ' is out of the round.', 'alert');
      return;
    }
    if (actor.side === 'attack') {
      const step = nextStep(actor, site);
      if (step) {
        actor.x = step.x; actor.y = step.y;
        const trapIndex = match.traps.findIndex((trap) => trap.side !== actor.side && trap.x === actor.x && trap.y === actor.y);
        if (trapIndex >= 0) { actor.hp = Math.max(0, actor.hp - 30); match.traps.splice(trapIndex, 1); addLog(actor.name + ' triggered an entry trap.', 'alert'); }
        else addLog(actor.name + ' advanced toward the site.');
      }
    }
  }

  function checkElimination() {
    if (!alive(team('attack')).length) return endRound('defense', 'The attacking squad was eliminated.');
    if (!alive(team('defense')).length) return endRound('attack', 'The defending squad was eliminated.');
  }

  function enemyPhase() {
    if (match.phase !== 'combat') return;
    match.used = []; match.activeAction = null;
    addLog('Hostile response. Your team is holding cover.');
    const opponents = alive(enemies()).slice();
    for (const actor of opponents) {
      if (match.phase !== 'combat') break;
      if (actor.stunned) { actor.stunned = false; addLog(actor.name + ' lost the action to a flash charge.', 'good'); continue; }
      aiAttack(actor); checkElimination();
      if (match.phase !== 'combat') break;
    }
    if (match.phase !== 'combat') { save(); render(); return; }
    if (match.bomb && match.bomb.plantedBy === 'attack') {
      if (match.bomb.fresh) match.bomb.fresh = false;
      else {
        match.bomb.ticks -= 1;
        if (match.bomb.ticks <= 0) { endRound('attack', 'The planted device detonated. Attackers secured the round.'); save(); render(); return; }
      }
    }
    match.smoke = match.smoke.map((smoke) => ({ ...smoke, cycles: smoke.cycles - 1 })).filter((smoke) => smoke.cycles > 0);
    const firstReady = alive(ownTeam())[0];
    match.selectedId = firstReady ? firstReady.id : null;
    setHint(firstReady ? 'Hostile response complete. Choose an action for ' + firstReady.name + '.' : 'No operators remain.');
    save(); render();
  }

  function endRound(winner, reason) {
    if (match.phase === 'result' || match.phase === 'complete') return;
    match.phase = 'result'; match.winner = winner; match.scores[winner] += 1; match.activeAction = null; match.used = [];
    match.resultText = reason;
    const won = winner === ownSide();
    addLog((winner === 'attack' ? 'Attackers' : 'Defenders') + ' won the round. ' + reason, won ? 'good' : 'alert');
    const final = match.scores.attack >= 2 || match.scores.defense >= 2 || match.round >= 3;
    if (final) match.phase = 'complete';
    $('overlay-title').textContent = final ? (match.scores[ownSide()] >= 2 ? 'DRILL COMPLETE' : 'DRILL ENDED') : (won ? 'ROUND WON' : 'ROUND LOST');
    $('overlay-copy').textContent = reason + ' · Score ' + match.scores.attack + ' attack / ' + match.scores.defense + ' defense.';
    $('next-round').textContent = final ? 'NEW MATCH' : 'NEXT ROUND';
    $('next-round').dataset.final = final ? 'true' : 'false';
    $('map-overlay').hidden = false;
    save(); render();
  }

  function nextRound() {
    const final = match.phase === 'complete' || $('next-round').dataset.final === 'true';
    if (final) { match = newMatch(); addLog('New match. Ops ready for a fresh drill.', 'good'); }
    else {
      const round = match.round + 1; const side = round % 2 === 1 ? 'attack' : 'defense';
      const scores = { ...match.scores }; match = makeRound(round, side, scores);
      addLog('Round ' + String(round).padStart(2, '0') + '. Your side is ' + side + '.', 'good');
    }
    $('map-overlay').hidden = true; save(); render();
  }

  function renderOperators() {
    $('operator-list').innerHTML = ownTeam().map((op) => {
      const pct = clamp(op.hp, 0, 100); const used = match.used.includes(op.id);
      return '<button class="operator-card ' + (ownSide() === 'defense' ? 'defender ' : '') + (op.id === match.selectedId ? 'selected ' : '') + '" data-operator="' + op.id + '" ' + (op.hp <= 0 ? 'disabled' : '') + '><span class="operator-avatar">' + op.mark + '</span><span><strong>' + op.name + '</strong><small>' + op.role + ' · ' + (op.hp <= 0 ? 'OUT' : used ? 'ACTED' : 'READY') + '</small></span><span class="op-health"><i class="' + (pct < 35 ? 'low' : '') + '" style="width:' + pct + '%"></i></span></button>';
    }).join('');
    const aliveCount = alive(ownTeam()).length;
    $('operator-count').textContent = aliveCount + ' ACTIVE';
    $('team-title').textContent = ownSide() === 'attack' ? 'Attack operators' : 'Defense operators';
    const op = selected();
    $('selected-name').textContent = op ? op.name : 'Choose a teammate';
    $('selected-role').textContent = op ? op.role : 'READY';
    $('selected-copy').textContent = op ? op.copy : 'Select an operator to see their kit and condition.';
    $('selected-health').style.width = op ? clamp(op.hp, 0, 100) + '%' : '0%';
    $('selected-health-value').textContent = op ? op.hp + '%' : '—';
    $('gadget-hint').textContent = op ? op.gadget : 'Operator ability';
    $('objective-label').textContent = ownSide() === 'attack' ? (match.bomb ? 'DEVICE PLANTED' : 'PLANT DEVICE') : (match.bomb ? 'DEFUSE DEVICE' : 'HOLD SITE');
    const combat = match.phase === 'combat';
    document.querySelectorAll('[data-action]').forEach((button) => {
      const locked = !combat || !op || match.used.includes(op.id) || (button.dataset.action === 'objective' && ownSide() === 'defense' && !match.bomb);
      button.disabled = locked;
      button.classList.toggle('active', match.activeAction === button.dataset.action);
    });
    $('end-turn').disabled = !combat || alive(ownTeam()).length === 0;
  }

  function renderMap() {
    const map = $('tactical-map'); let html = '';
    for (let y = 0; y < HEIGHT; y += 1) for (let x = 0; x < WIDTH; x += 1) {
      const type = tileType(x, y); const op = findOpAt(x, y); const trap = match.traps.some((item) => item.x === x && item.y === y); const smoke = match.smoke.some((item) => item.x === x && item.y === y);
      const showOp = op && (op.side === ownSide() || visible(op));
      const classes = ['tile'];
      if (['soft','reinforced','hard'].includes(type)) classes.push(type === 'soft' ? 'wall' : type === 'reinforced' ? 'reinforced' : 'hard-wall'); else classes.push('open');
      if (type === 'objective') classes.push('objective');
      if (trap) classes.push('trap'); if (smoke) classes.push('smoke');
      if (match.selectedTile && match.selectedTile.x === x && match.selectedTile.y === y) classes.push('selected-target');
      html += '<button class="' + classes.join(' ') + '" data-x="' + x + '" data-y="' + y + '" role="gridcell" aria-label="Grid ' + (x + 1) + ' / ' + (y + 1) + ', ' + type + '">';
      if (showOp) html += '<span class="operator-token ' + (op.side !== ownSide() ? 'hostile ' : '') + (op.id === match.selectedId ? 'selected ' : '') + (op.hp < 35 ? 'wounded' : '') + '">' + op.mark + '</span>';
      if (op && op.side !== ownSide() && showOp) html += '<small class="drone-mark">' + op.hp + '</small>';
      html += '</button>';
    }
    map.innerHTML = html;
    $('map-status').textContent = match.phase === 'prep' ? (match.selectedTile ? 'Selected grid ' + (match.selectedTile.x + 1) + ' / ' + (match.selectedTile.y + 1) + ' · prep orders ' + match.prepUsed + ' / 2' : 'Select a wall or location during prep.') : match.phase === 'combat' ? (match.activeAction ? 'Action selected · choose a target tile.' : 'Your team cycle · ' + match.used.length + ' / ' + alive(ownTeam()).length + ' operators acted.') : match.resultText;
    const bomb = match.bomb;
    $('device-status').textContent = bomb ? 'DEVICE · ' + (bomb.plantedBy === 'attack' ? 'ARMED' : 'SECURE') : 'DEVICE · SECURE';
    $('site-live').textContent = bomb ? (bomb.plantedBy === 'attack' ? 'ARMED' : 'SECURE') : 'SECURE';
    $('bomb-label').textContent = bomb ? (bomb.plantedBy === 'attack' ? 'DETONATION' : 'DEVICE STATUS') : 'DEVICE STATUS';
    $('bomb-timer').textContent = bomb ? (bomb.plantedBy === 'attack' ? bomb.ticks + ' CYCLES' : 'SAFE') : 'SAFE';
    $('bomb-progress').style.width = bomb && bomb.plantedBy === 'attack' ? ((2 - bomb.ticks) / 2 * 100) + '%' : bomb && bomb.defuse ? (bomb.defuse / 2 * 100) + '%' : '0%';
    $('cycle-label').textContent = match.phase === 'prep' ? 'PREPARATION ORDERS · ' + (2 - match.prepUsed) : match.phase === 'combat' ? 'TEAM CYCLE · ' + match.used.length + ' ACTIONS' : 'ROUND ' + String(match.round).padStart(2, '0') + ' COMPLETE';
    $('map-overlay').hidden = !['result','complete'].includes(match.phase);
  }

  function renderPrep() {
    const attackMode = ownSide() === 'attack';
    const prep = match.phase === 'prep';
    $('briefing-actions').classList.toggle('hidden', !prep || !attackMode);
    $('defense-actions').classList.toggle('hidden', !prep || attackMode);
    ['scan-button','prep-button','reinforce-button','trap-button'].forEach((id) => { $(id).disabled = !prep || match.prepUsed >= 2; });
    $('prep-button').querySelector('small').textContent = match.selectedTile && tileType(match.selectedTile.x, match.selectedTile.y) === 'soft' ? 'Soft wall selected' : 'Choose a soft panel';
    $('reinforce-button').querySelector('small').textContent = match.selectedTile && tileType(match.selectedTile.x, match.selectedTile.y) === 'soft' ? 'Soft wall selected' : 'Choose a soft panel';
    $('trap-button').querySelector('small').textContent = match.selectedTile && ['floor','objective'].includes(tileType(match.selectedTile.x, match.selectedTile.y)) ? 'Open tile selected' : 'Choose an open tile';
    $('scan-button').disabled = !prep || match.prepUsed >= 2 || match.scanned;
    $('scan-button').querySelector('small').textContent = match.scanned ? 'Sweep complete' : 'Reveal defender positions';
    $('start-round').disabled = !prep; $('defense-start').disabled = !prep;
    if (match.phase === 'combat') $('phase-name').textContent = 'LIVE ROUND';
    else if (match.phase === 'prep') $('phase-name').textContent = 'PREP PHASE';
    else $('phase-name').textContent = match.phase === 'complete' ? 'MATCH OVER' : 'ROUND END';
  }

  function renderLog() {
    $('intel-log').innerHTML = match.log.slice(-12).map((item, index) => '<div class="log-line ' + (item.tone || '') + '"><time>' + String(match.log.length - Math.min(12, match.log.length) + index + 1).padStart(2, '0') + '</time><span></span></div>').join('');
    const rows = $('intel-log').querySelectorAll('.log-line span');
    match.log.slice(-12).forEach((item, index) => { if (rows[index]) rows[index].textContent = item.text; });
  }

  function render() {
    $('round-number').textContent = String(match.round).padStart(2, '0') + ' / 03';
    $('player-side').textContent = ownSide() === 'attack' ? 'ATTACK' : 'DEFENSE';
    $('attack-score').textContent = String(match.scores.attack); $('defend-score').textContent = String(match.scores.defense);
    $('match-state').textContent = match.phase === 'complete' ? 'MATCH COMPLETE · LOCAL RECORD' : 'TRAINING SECTOR · LOCAL MATCH';
    if (match.phase === 'prep') {
      const label = ownSide() === 'attack' ? 'MISSION BRIEF · ATTACKERS' : 'MISSION BRIEF · DEFENDERS';
      $('briefing-label').textContent = label;
      $('briefing-title').textContent = ownSide() === 'attack' ? 'Read the site. Make the opening.' : 'Harden the site. Cover the entries.';
      $('briefing-copy').textContent = ownSide() === 'attack' ? 'Use a drone for one sweep, select a soft wall to breach, then begin the round. Clear the defenders or plant and protect the device.' : 'Reinforce a soft panel or trap an entry tile, then begin the round. Keep attackers away from the site and defuse if they plant.';
    }
    renderPrep(); renderOperators(); renderMap(); renderLog();
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button'); if (!button) return;
    if (button.dataset.x !== undefined && button.dataset.y !== undefined) return onMapClick(Number(button.dataset.x), Number(button.dataset.y));
    if (button.dataset.operator) { match.selectedId = button.dataset.operator; match.activeAction = null; setHint('Choose an action for ' + opName(selected()) + '.'); save(); return render(); }
    if (button.dataset.action) return chooseAction(button.dataset.action);
    if (button.id === 'scan-button') return usePrep('scan');
    if (button.id === 'prep-button') return usePrep('breach');
    if (button.id === 'reinforce-button') return usePrep('reinforce');
    if (button.id === 'trap-button') return usePrep('trap');
    if (button.id === 'start-round' || button.id === 'defense-start') return startCombat();
    if (button.id === 'end-turn') { if (match.phase === 'combat') enemyPhase(); return; }
    if (button.id === 'next-round') return nextRound();
    if (button.id === 'reset-match') { match = newMatch(); save(); render(); setHint('New match ready. Prepare the attacking team.'); }
  });

  document.addEventListener('keydown', (event) => {
    if (match.phase !== 'combat' || event.repeat) return;
    const actions = { '1': 'move', '2': 'shoot', '3': 'gadget', '4': 'objective' };
    if (actions[event.key]) chooseAction(actions[event.key]);
  });

  render();
})();
