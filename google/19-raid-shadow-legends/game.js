(() => {
  'use strict';

  const SAVE_KEY = 'ashen-oath-local-rpg-v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min, max, fallback = min) => Number.isFinite(Number(value)) ? Math.max(min, Math.min(max, Math.floor(Number(value)))) : fallback;

  const CHAMPIONS = {
    ember: { id:'ember', name:'Veyra Ashwake', title:'Cinderblade', faction:'Ashbound', role:'STRIKER', symbol:'V', color:'#e4ad79', glow:'#774a3d', hp:116, atk:27, speed:32, skill:'Cinder Arc', description:'A heavy strike that scorches one foe.', skillType:'burn', skillCost:2 },
    stone: { id:'stone', name:'Orric Vale', title:'Gatekeeper', faction:'Stone March', role:'GUARDIAN', symbol:'O', color:'#b8c2b6', glow:'#46595c', hp:156, atk:20, speed:20, skill:'Bastion Pulse', description:'Raise a shield around the whole squad.', skillType:'shield', skillCost:2 },
    dawn: { id:'dawn', name:'Ilyra Dawnmere', title:'Vowkeeper', faction:'First Light', role:'MENDER', symbol:'I', color:'#edd295', glow:'#756143', hp:108, atk:18, speed:28, skill:'Renewing Tide', description:'Restore health to every living ally.', skillType:'heal', skillCost:2 },
    wren: { id:'wren', name:'Tamsin Wren', title:'Farshot', faction:'Gloamwood', role:'RANGER', symbol:'T', color:'#b5c887', glow:'#4e6748', hp:102, atk:24, speed:39, skill:'Threefold Volley', description:'Strike a foe and loose a lighter follow-up.', skillType:'volley', skillCost:2 },
    shade: { id:'shade', name:'Marek Sable', title:'Veilwalker', faction:'Dusk Choir', role:'HEXER', symbol:'M', color:'#c3a1d9', glow:'#58446f', hp:112, atk:23, speed:34, skill:'Umbral Drain', description:'Damage a foe and recover some health.', skillType:'drain', skillCost:2 },
    frost: { id:'frost', name:'Edda Frostvale', title:'Winter Oath', faction:'White Reach', role:'SENTINEL', symbol:'E', color:'#9fc7d5', glow:'#3f6273', hp:130, atk:21, speed:25, skill:'Rime Bind', description:'Strike a foe and weaken its next attack.', skillType:'weaken', skillCost:2 }
  };

  const MISSIONS = {
    campaign: { id:'campaign', name:'Ruinwatch Trail', kicker:'THE NORTHERN MARCHES · STORY', energy:2, silver:145, xp:38, type:'campaign', reward:'Silver · champion XP', foes:[
      { name:'Dusk Scout', role:'RAIDER', symbol:'†', hp:74, atk:16, speed:30, color:'#bd806e' },
      { name:'Hollow Hound', role:'BEAST', symbol:'⌁', hp:83, atk:18, speed:27, color:'#9a7d9a' },
      { name:'Ashbound Sentry', role:'SENTRY', symbol:'⌘', hp:92, atk:17, speed:21, color:'#9d9b77' }
    ] },
    dragon: { id:'dragon', name:'Ember Vault', kicker:'DUNGEON · BOSS ENCOUNTER', energy:4, silver:210, xp:52, type:'dragon', reward:'Silver · relic · summon shard', foes:[
      { name:'The Cinder Maw', role:'VAULT WARDEN', symbol:'♨', hp:268, atk:27, speed:18, color:'#e18a56', armor:4, boss:true }
    ] },
    arena: { id:'arena', name:'Hall of Echoes', kicker:'ARENA · LOCAL PRACTICE', energy:3, silver:170, xp:42, type:'arena', reward:'Silver · arena marks', foes:[
      { name:'Echo Vanguard', role:'GUARDIAN', symbol:'◇', hp:108, atk:20, speed:24, color:'#91a4b9', armor:2 },
      { name:'Echo Arcanist', role:'HEXER', symbol:'✧', hp:88, atk:23, speed:35, color:'#b192c9' },
      { name:'Echo Warden', role:'MENDER', symbol:'✚', hp:96, atk:16, speed:28, color:'#9db78b' }
    ] }
  };

  const starterRoster = ['ember','stone','dawn','wren'];
  const freshState = () => ({ silver:680, shards:2, energy:12, arenaMarks:0, wins:0, relics:[], equipped:{}, owned:[...starterRoster], team:['ember','stone','dawn'], levels:{}, xp:{}, mission:'campaign' });

  function loadState() {
    const base = freshState();
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!saved || typeof saved !== 'object') return base;
      base.silver = clamp(saved.silver,0,999999,base.silver);
      base.shards = clamp(saved.shards,0,999,base.shards);
      base.energy = clamp(saved.energy,0,99,base.energy);
      base.arenaMarks = clamp(saved.arenaMarks,0,999999,0);
      base.wins = clamp(saved.wins,0,999999,0);
      base.owned = Array.isArray(saved.owned) ? [...new Set(saved.owned.filter(id => CHAMPIONS[id]))] : base.owned;
      if (base.owned.length < 3) base.owned = [...starterRoster];
      base.team = Array.isArray(saved.team) ? [...new Set(saved.team.filter(id => base.owned.includes(id)))].slice(0,3) : base.team;
      while (base.team.length < 3) { const next = base.owned.find(id => !base.team.includes(id)); if (!next) break; base.team.push(next); }
      base.levels = {}; base.xp = {};
      for (const id of base.owned) { base.levels[id] = clamp(saved.levels && saved.levels[id],1,20,1); base.xp[id] = clamp(saved.xp && saved.xp[id],0,99,0); }
      base.relics = Array.isArray(saved.relics) ? saved.relics.filter(item => item && typeof item.id === 'string').map(item => ({id:item.id,name:String(item.name || 'Wayfarer Sigil'),atk:clamp(item.atk,0,99,4),hp:clamp(item.hp,0,99,0)})).slice(0,50) : [];
      base.equipped = saved.equipped && typeof saved.equipped === 'object' ? {...saved.equipped} : {};
      for (const id of Object.keys(base.equipped)) if (!base.owned.includes(id) || !base.relics.some(item => item.id === base.equipped[id])) delete base.equipped[id];
      base.mission = MISSIONS[saved.mission] ? saved.mission : 'campaign';
      return base;
    } catch { return base; }
  }

  const state = loadState();
  let selectedChampion = state.owned[0];
  let battle = null;
  let toastTimer = 0;

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* Storage may be disabled in private browsing. */ }
  }

  function toast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.add('show');
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => el.classList.remove('show'), 2300);
  }

  function setScreen(name) {
    const target = name === 'battle' && !battle ? 'home' : name;
    $$('.screen').forEach(screen => { const active = screen.id === target; screen.hidden = !active; screen.classList.toggle('active-screen',active); });
    $$('.nav-button').forEach(button => { const active = button.dataset.screen === target; button.classList.toggle('active',active); button.setAttribute('aria-current',active ? 'page' : 'false'); });
    $('#battle-nav').disabled = !battle;
    if (target === 'home') renderHome();
    if (target === 'roster') renderRoster();
    if (target === 'battle') renderBattle();
    window.scrollTo({top:0,behavior:'smooth'});
  }

  function heroStats(id) {
    const hero = CHAMPIONS[id]; const level = state.levels[id] || 1;
    const relic = state.relics.find(item => item.id === state.equipped[id]);
    return { maxHp:hero.hp + (level - 1) * 12 + (relic ? relic.hp : 0), atk:hero.atk + (level - 1) * 4 + (relic ? relic.atk : 0), speed:hero.speed, level, relic };
  }

  function portrait(id, className = 'champion-portrait') {
    const hero = CHAMPIONS[id]; const el = document.createElement('span');
    el.className = className; el.textContent = hero.symbol; el.setAttribute('aria-hidden','true');
    el.style.setProperty('--hero-color',hero.color); el.style.setProperty('--hero-glow',hero.glow); el.style.setProperty('--hero-line',hero.color + '88');
    return el;
  }

  function renderResources() {
    $('#silver-count').textContent = state.silver.toLocaleString();
    $('#shard-count').textContent = String(state.shards);
    $('#energy-count').textContent = String(state.energy);
    $('#silver-store').textContent = state.silver.toLocaleString();
    $('#shard-store').textContent = String(state.shards);
    $('#wins-count').textContent = String(state.wins);
    $('#relic-count').textContent = String(state.relics.length);
    $('#roster-count').textContent = String(state.owned.length);
  }

  function renderSquadPicker() {
    const holder = $('#squad-picker'); holder.replaceChildren();
    state.owned.forEach(id => {
      const hero = CHAMPIONS[id]; const stats = heroStats(id);
      const card = document.createElement('button'); card.type = 'button'; card.className = 'champion-card' + (state.team.includes(id) ? ' selected' : '');
      card.setAttribute('aria-pressed',String(state.team.includes(id))); card.setAttribute('aria-label',(state.team.includes(id) ? 'Remove ' : 'Add ') + hero.name + (state.team.includes(id) ? ' from squad' : ' to squad'));
      card.append(portrait(id),document.createTextNode(''));
      const name = document.createElement('b'); name.textContent = hero.name;
      const role = document.createElement('small'); role.textContent = hero.role + ' · LV ' + stats.level;
      card.append(name,role);
      card.addEventListener('click',() => {
        if (state.team.includes(id)) state.team = state.team.filter(value => value !== id);
        else if (state.team.length < 3) state.team.push(id);
        else { toast('Choose up to three champions. Remove one first.'); return; }
        save(); renderHome();
      });
      holder.append(card);
    });
    $('#squad-count').textContent = state.team.length + ' / 3';
    $('#deploy-button').disabled = state.team.length !== 3;
    $('#deploy-note').textContent = state.team.length === 3 ? 'A balanced squad can answer different threats.' : 'Select exactly three champions to deploy.';
  }

  function renderHome() {
    renderResources(); renderSquadPicker();
    $$('.mission-card').forEach(card => { const selected = card.dataset.mission === state.mission; card.classList.toggle('selected',selected); card.setAttribute('aria-pressed',String(selected)); });
  }

  function renderRoster() {
    renderResources();
    const grid = $('#roster-grid'); grid.replaceChildren();
    state.owned.forEach(id => {
      const hero = CHAMPIONS[id]; const stats = heroStats(id);
      const card = document.createElement('button'); card.type = 'button'; card.className = 'roster-unit' + (selectedChampion === id ? ' selected' : ''); card.dataset.champion = id;
      card.setAttribute('aria-pressed',String(selectedChampion === id));
      const copy = document.createElement('span'); copy.className = 'roster-unit-copy';
      const name = document.createElement('b'); name.textContent = hero.name;
      const role = document.createElement('small'); role.textContent = hero.role + ' · ' + hero.faction;
      const skill = document.createElement('em'); skill.textContent = hero.skill;
      copy.append(name,role,skill);
      const level = document.createElement('span'); level.className = 'roster-level'; level.textContent = 'LV ' + stats.level;
      card.append(portrait(id),copy,level);
      card.addEventListener('click',() => { selectedChampion = id; renderRoster(); });
      grid.append(card);
    });
    renderTraining(); renderRelics();
  }

  function renderTraining() {
    const hero = CHAMPIONS[selectedChampion];
    if (!hero || !state.owned.includes(selectedChampion)) { $('#training-name').textContent = 'Choose a champion'; $('#training-copy').textContent = 'Select a portrait to review their kit and spend silver to train them.'; $('#training-level').textContent = '—'; $('#training-xp').textContent = '—'; $('#training-bar').style.width = '0%'; $('#train-button').disabled = true; return; }
    const level = state.levels[selectedChampion] || 1; const xp = state.xp[selectedChampion] || 0; const cost = 120 + (level - 1) * 55;
    $('#training-name').textContent = hero.name; $('#training-copy').textContent = hero.description + ' ' + hero.atk + ' base attack · ' + hero.hp + ' base health.';
    $('#training-level').textContent = String(level); $('#training-xp').textContent = xp + ' / 100'; $('#training-bar').style.width = xp + '%';
    $('#train-button').textContent = level >= 20 ? 'MAXIMUM LEVEL' : 'TRAIN · ' + cost + ' SILVER';
    $('#train-button').disabled = level >= 20 || state.silver < cost;
  }

  function renderRelics() {
    const holder = $('#relic-list'); holder.replaceChildren();
    if (!state.relics.length) { const note = document.createElement('p'); note.className = 'empty-note'; note.textContent = 'No artifacts found yet. The Ember Vault can leave a relic behind.'; holder.append(note); return; }
    state.relics.forEach(relic => {
      const row = document.createElement('div'); row.className = 'relic-item';
      const gem = document.createElement('span'); gem.className = 'relic-gem'; gem.textContent = '✧';
      const detail = document.createElement('span'); const name = document.createElement('b'); name.textContent = relic.name; const stat = document.createElement('small'); stat.textContent = '+' + relic.atk + ' ATK' + (relic.hp ? ' · +' + relic.hp + ' HP' : ''); detail.append(name,stat);
      const select = document.createElement('select'); select.setAttribute('aria-label','Choose champion for ' + relic.name);
      state.owned.forEach(id => { const option = document.createElement('option'); option.value = id; option.textContent = CHAMPIONS[id].name; select.append(option); });
      const equippedId = Object.keys(state.equipped).find(id => state.equipped[id] === relic.id);
      if (equippedId) select.value = equippedId;
      const button = document.createElement('button'); button.type = 'button'; button.textContent = equippedId ? 'MOVE' : 'EQUIP';
      button.addEventListener('click',() => { const target = select.value; for (const id of Object.keys(state.equipped)) if (state.equipped[id] === relic.id) delete state.equipped[id]; state.equipped[target] = relic.id; save(); renderRoster(); toast(relic.name + ' equipped to ' + CHAMPIONS[target].name + '.'); });
      row.append(gem,detail,select,button); holder.append(row);
    });
  }

  function summonChampion() {
    if (state.shards < 1) { toast('You need one summoning shard. Clear a field mission to earn one.'); return; }
    state.shards -= 1;
    const available = Object.keys(CHAMPIONS).filter(id => !state.owned.includes(id));
    if (!available.length) { state.silver += 125; save(); renderRoster(); toast('The archive returned a duplicate mark: +125 silver.'); return; }
    const id = available[Math.floor(Math.random() * available.length)]; state.owned.push(id); state.levels[id] = 1; state.xp[id] = 0; save(); renderRoster(); renderHome();
    toast('A new champion answered: ' + CHAMPIONS[id].name + '.');
  }

  function trainChampion() {
    const level = state.levels[selectedChampion] || 1; const cost = 120 + (level - 1) * 55;
    if (level >= 20 || state.silver < cost) return;
    state.silver -= cost; state.levels[selectedChampion] = level + 1; state.xp[selectedChampion] = 0; save(); renderRoster(); renderHome();
    toast(CHAMPIONS[selectedChampion].name + ' reached level ' + (level + 1) + '.');
  }

  function makeAlly(id) {
    const hero = CHAMPIONS[id]; const stats = heroStats(id);
    return { id, sourceId:id, name:hero.name, role:hero.role, symbol:hero.symbol, color:hero.color, glow:hero.glow, team:'ally', hp:stats.maxHp, maxHp:stats.maxHp, atk:stats.atk, speed:stats.speed, shield:0, armor:0, skillType:hero.skillType, skillName:hero.skill, skillDescription:hero.description, skillCost:hero.skillCost, skillCooldown:0, weakened:0, burn:0, boss:false };
  }

  function makeEnemy(spec, index) {
    const scale = state.wins > 2 && state.mission === 'campaign' ? Math.min(1.35,1 + state.wins * .035) : 1;
    const maxHp = Math.round(spec.hp * scale);
    return { id:'foe-' + index, name:spec.name, role:spec.role, symbol:spec.symbol, color:spec.color, glow:'#4d3738', team:'enemy', hp:maxHp, maxHp, atk:Math.round(spec.atk * scale), speed:spec.speed, armor:spec.armor || 0, shield:0, skillCooldown:0, weakened:0, burn:0, boss:!!spec.boss };
  }

  function addLog(message, enemy = false) {
    battle.log.unshift({message,enemy}); battle.log = battle.log.slice(0,9);
  }

  function startRound() {
    battle.round += 1; battle.turnOrder = [...battle.units].filter(unit => unit.hp > 0).sort((a,b) => b.speed - a.speed || a.id.localeCompare(b.id)).map(unit => unit.id); battle.turnIndex = 0;
    if (battle.round > 1) for (const unit of battle.units) if (unit.team === 'ally' && unit.skillCooldown > 0) unit.skillCooldown -= 1;
    addLog('Round ' + battle.round + ' begins. Speed sets the acting order.');
  }

  function getUnit(id) { return battle && battle.units.find(unit => unit.id === id); }
  function alive(team) { return battle.units.filter(unit => unit.team === team && unit.hp > 0); }
  function battleDone() {
    if (alive('enemy').length === 0) { finishBattle('win'); return true; }
    if (alive('ally').length === 0) { finishBattle('loss'); return true; }
    return false;
  }

  function beginBattle() {
    const mission = MISSIONS[state.mission];
    if (state.team.length !== 3) { toast('Choose three champions before deploying.'); return; }
    if (state.energy < mission.energy) { toast('Not enough energy for this deployment.'); return; }
    state.energy -= mission.energy; save();
    battle = { mission:mission.id, units:[...state.team.map(makeAlly),...mission.foes.map(makeEnemy)], round:0, turnOrder:[], turnIndex:0, activeId:null, targetId:null, log:[], result:null, rewardApplied:false };
    addLog('The squad entered ' + mission.name + '.');
    $('#battle-nav').disabled = false; setScreen('battle'); startRound(); advanceToPlayer(); renderBattle();
  }

  function chooseTarget() {
    const targets = alive('enemy');
    if (!targets.length) return null;
    const selected = getUnit(battle.targetId);
    if (selected && selected.team === 'enemy' && selected.hp > 0) return selected;
    targets.sort((a,b) => (a.hp / a.maxHp) - (b.hp / b.maxHp) || a.hp - b.hp);
    return targets[0];
  }

  function applyDamage(target, raw) {
    const damage = Math.max(1,Math.round(raw) - (target.armor || 0));
    const absorbed = Math.min(target.shield || 0,damage); target.shield = Math.max(0,(target.shield || 0) - absorbed);
    const dealt = damage - absorbed; target.hp = Math.max(0,target.hp - dealt);
    return {damage,absorbed,dealt};
  }

  function resolveEnemyTurn(unit) {
    if (unit.burn > 0) {
      unit.burn -= 1; const burn = applyDamage(unit,8); addLog(unit.name + ' suffers ' + burn.dealt + ' burn damage.',true);
      if (unit.hp <= 0) { addLog(unit.name + ' falls to the burn.',true); return; }
    }
    const targets = alive('ally').sort((a,b) => (a.hp / a.maxHp) - (b.hp / b.maxHp) || a.hp - b.hp);
    if (!targets.length) return;
    if (unit.boss && battle.round % 3 === 0) {
      for (const target of targets) {
        const result = applyDamage(target,unit.atk * .72);
        addLog(unit.name + ' sweeps the line for ' + result.dealt + ' damage to ' + target.name + (result.absorbed ? ' (' + result.absorbed + ' shielded).' : '.'),true);
      }
      return;
    }
    const target = targets[0]; const power = unit.weakened > 0 ? .68 : 1; if (unit.weakened > 0) unit.weakened -= 1;
    const result = applyDamage(target,unit.atk * power);
    addLog(unit.name + ' hits ' + target.name + ' for ' + result.dealt + ' damage' + (result.absorbed ? ' (' + result.absorbed + ' shielded).' : '.'),true);
  }

  function advanceToPlayer() {
    if (!battle || battle.result) return;
    let guard = 0;
    while (guard++ < 80) {
      if (battleDone()) return;
      if (battle.turnIndex >= battle.turnOrder.length) startRound();
      const id = battle.turnOrder[battle.turnIndex]; const unit = getUnit(id);
      if (!unit || unit.hp <= 0) { battle.turnIndex += 1; continue; }
      battle.activeId = id;
      if (unit.team === 'ally') { if (!getUnit(battle.targetId) || getUnit(battle.targetId).hp <= 0) battle.targetId = chooseTarget()?.id || null; return; }
      resolveEnemyTurn(unit); battle.turnIndex += 1;
    }
    addLog('The formation resets its order.'); startRound();
  }

  function runAction(action) {
    const actor = battle && getUnit(battle.activeId);
    if (!actor || actor.team !== 'ally' || actor.hp <= 0 || battle.result) return;
    const target = chooseTarget();
    if (action === 'attack') {
      if (!target) return;
      const result = applyDamage(target,actor.atk);
      addLog(actor.name + ' strikes ' + target.name + ' for ' + result.dealt + ' damage' + (result.absorbed ? ' (' + result.absorbed + ' shielded).' : '.'));
      if (target.hp <= 0) addLog(target.name + ' is defeated.');
    } else if (action === 'guard') {
      const amount = 22 + Math.floor((state.levels[actor.sourceId] || 1) * 2); actor.shield += amount;
      addLog(actor.name + ' takes guard and gains ' + amount + ' shield.');
    } else if (action === 'skill') {
      if (actor.skillCooldown > 0) return;
      actor.skillCooldown = actor.skillCost;
      if (actor.skillType === 'burn' && target) {
        const result = applyDamage(target,actor.atk * 1.65); target.burn = 2;
        addLog(actor.name + ' uses Cinder Arc on ' + target.name + ' for ' + result.dealt + ' damage; scorch lingers.');
        if (target.hp <= 0) addLog(target.name + ' is defeated.');
      } else if (actor.skillType === 'shield') {
        const amount = 25 + (state.levels[actor.sourceId] || 1) * 2;
        for (const ally of alive('ally')) ally.shield += amount;
        addLog(actor.name + ' uses Bastion Pulse. The squad gains ' + amount + ' shield.');
      } else if (actor.skillType === 'heal') {
        const amount = 25 + (state.levels[actor.sourceId] || 1) * 2;
        for (const ally of alive('ally')) { const healed = Math.min(amount,ally.maxHp - ally.hp); ally.hp += healed; }
        addLog(actor.name + ' uses Renewing Tide to mend the squad.');
      } else if (actor.skillType === 'volley' && target) {
        const others = alive('enemy').filter(unit => unit.id !== target.id);
        const main = applyDamage(target,actor.atk * 1.15); addLog(actor.name + ' uses Threefold Volley on ' + target.name + ' for ' + main.dealt + ' damage.');
        if (others.length) { const follow = others[0]; const hit = applyDamage(follow,actor.atk * .7); addLog('A follow-up arrow hits ' + follow.name + ' for ' + hit.dealt + '.'); }
      } else if (actor.skillType === 'drain' && target) {
        const result = applyDamage(target,actor.atk * 1.35); const healed = Math.min(actor.maxHp - actor.hp,Math.max(8,Math.round(result.dealt * .35))); actor.hp += healed;
        addLog(actor.name + ' uses Umbral Drain on ' + target.name + ' and recovers ' + healed + ' health.');
        if (target.hp <= 0) addLog(target.name + ' is defeated.');
      } else if (actor.skillType === 'weaken' && target) {
        const result = applyDamage(target,actor.atk * 1.2); target.weakened = 1;
        addLog(actor.name + ' uses Rime Bind on ' + target.name + ' for ' + result.dealt + ' damage and weakens its next strike.');
        if (target.hp <= 0) addLog(target.name + ' is defeated.');
      }
    }
    battle.activeId = null; battle.turnIndex += 1;
    if (!battleDone()) advanceToPlayer();
    renderBattle();
  }

  function finishBattle(result) {
    if (!battle || battle.result) return;
    battle.result = result; battle.activeId = null;
    const mission = MISSIONS[battle.mission];
    let rewardText = '';
    if (result === 'win' && !battle.rewardApplied) {
      battle.rewardApplied = true; state.wins += 1; state.silver += mission.silver;
      for (const id of state.team) {
        const level = state.levels[id] || 1; let xp = (state.xp[id] || 0) + mission.xp;
        if (xp >= 100 && level < 20) { state.levels[id] = level + 1; xp -= 100; addLog(CHAMPIONS[id].name + ' reached level ' + (level + 1) + '!'); }
        state.xp[id] = Math.min(99,xp);
      }
      if (mission.type === 'dragon') {
        state.shards += 1; const relic = {id:'relic-' + Date.now().toString(36),name:'Cinderwake Sigil',atk:4,hp:8}; state.relics.push(relic); rewardText = '+' + mission.silver + ' silver · +1 summoning shard · Cinderwake Sigil (+4 ATK, +8 HP)';
      } else if (mission.type === 'arena') { state.arenaMarks += 1; rewardText = '+' + mission.silver + ' silver · +1 arena mark · +' + mission.xp + ' XP'; }
      else rewardText = '+' + mission.silver + ' silver · +' + mission.xp + ' champion XP';
      save();
    } else if (result === 'loss') { rewardText = 'Your squad can recover in the Bastion. You can adjust the team and return.'; }
    else { rewardText = 'The field attempt has ended. Energy spent at deployment is not restored.'; }
    renderResources();
    $('#result-icon').textContent = result === 'win' ? '✦' : result === 'loss' ? '⌁' : '↶';
    $('#result-kicker').textContent = result === 'win' ? 'FIELD REPORT · VICTORY' : result === 'loss' ? 'FIELD REPORT · RETREAT' : 'FIELD REPORT · RETREATED';
    $('#result-title').textContent = result === 'win' ? 'The oath holds.' : result === 'loss' ? 'Fall back to the Bastion.' : 'The march can wait.';
    $('#result-copy').textContent = result === 'win' ? 'Your squad completed ' + mission.name + '. Review the reward, tune your team, or take another contract.' : result === 'loss' ? 'The hostile force held the field. Try another lineup or train a champion before returning.' : 'Your squad withdrew from ' + mission.name + '.';
    $('#result-reward').textContent = rewardText;
    const actions = $('#result-actions'); actions.replaceChildren();
    const returnButton = document.createElement('button'); returnButton.type = 'button'; returnButton.className = 'secondary-button'; returnButton.textContent = 'RETURN TO BASTION'; returnButton.addEventListener('click',() => { $('#result-backdrop').hidden = true; battle = null; $('#battle-nav').disabled = true; setScreen('home'); });
    actions.append(returnButton);
    if (result === 'win') { const again = document.createElement('button'); again.type = 'button'; again.className = 'primary-button'; again.textContent = 'RUN AGAIN'; again.addEventListener('click',() => { $('#result-backdrop').hidden = true; battle = null; $('#battle-nav').disabled = true; setScreen('home'); beginBattle(); }); actions.append(again); }
    $('#result-backdrop').hidden = false;
  }

  function renderUnit(unit) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'unit-card';
    if (unit.id === battle.activeId) button.classList.add('active-turn');
    if (unit.team === 'enemy' && unit.id === battle.targetId) button.classList.add('targeted');
    if (unit.hp <= 0) button.classList.add('fallen');
    button.disabled = unit.hp <= 0 || unit.team !== 'enemy';
    if (unit.team === 'enemy') button.dataset.target = unit.id;
    const portraitEl = document.createElement('span'); portraitEl.className = 'unit-portrait'; portraitEl.textContent = unit.symbol;
    portraitEl.style.setProperty('--unit-color',unit.color || '#d2b984'); portraitEl.style.setProperty('--unit-glow',unit.glow || '#59483e'); portraitEl.style.setProperty('--unit-line',(unit.color || '#c6a771') + '88');
    const name = document.createElement('b'); name.textContent = unit.name;
    const role = document.createElement('small'); role.textContent = unit.hp <= 0 ? 'DEFEATED' : unit.boss ? 'BOSS' : unit.role;
    const track = document.createElement('span'); track.className = 'health-track'; const fill = document.createElement('i'); fill.style.width = Math.max(0,unit.hp / unit.maxHp * 100) + '%'; track.append(fill);
    const numbers = document.createElement('small'); numbers.textContent = unit.hp + ' / ' + unit.maxHp + ' HP';
    if (unit.shield > 0) { const shield = document.createElement('small'); shield.className = 'unit-shield'; shield.textContent = '⬟ ' + unit.shield; button.append(portraitEl,name,role,track,numbers,shield); }
    else button.append(portraitEl,name,role,track,numbers);
    button.setAttribute('aria-label',unit.team === 'enemy' ? 'Target ' + unit.name + ', ' + unit.hp + ' of ' + unit.maxHp + ' health' : unit.name + ', ' + unit.hp + ' of ' + unit.maxHp + ' health');
    return button;
  }

  function renderBattle() {
    if (!battle) return;
    const mission = MISSIONS[battle.mission]; const active = getUnit(battle.activeId);
    $('#battle-kicker').textContent = mission.kicker; $('#battle-title').textContent = mission.name; $('#round-number').textContent = String(battle.round);
    $('#turn-name').textContent = active && active.team === 'ally' ? active.name + ' acts now' : battle.result ? 'Field report ready' : 'Hostile turn';
    $('#battle-allies').replaceChildren(...battle.units.filter(unit => unit.team === 'ally').map(renderUnit));
    $('#battle-enemies').replaceChildren(...battle.units.filter(unit => unit.team === 'enemy').map(renderUnit));
    const isPlayer = active && active.team === 'ally' && !battle.result;
    if (active && active.team === 'ally') {
      $('#active-avatar').textContent = active.symbol; $('#active-avatar').style.color = active.color; $('#active-name').textContent = active.name;
      $('#active-skill-copy').textContent = active.skillDescription;
      $('#skill-name').textContent = active.skillName.toUpperCase();
      $('#skill-state').textContent = active.skillCooldown > 0 ? 'RECOVERING · ' + active.skillCooldown + ' TURN' + (active.skillCooldown === 1 ? '' : 'S') : active.skillDescription;
    } else { $('#active-avatar').textContent = '✦'; $('#active-name').textContent = battle.result ? 'Encounter ended' : 'Hostile turn'; $('#active-skill-copy').textContent = battle.result ? 'Review the report to continue.' : 'The enemy is resolving its action.'; $('#skill-name').textContent = 'CHAMPION SKILL'; $('#skill-state').textContent = 'Awaiting next champion'; }
    $('#attack-button').disabled = !isPlayer || alive('enemy').length === 0;
    $('#skill-button').disabled = !isPlayer || !active || active.skillCooldown > 0;
    $('#guard-button').disabled = !isPlayer;
    const log = $('#battle-log'); log.replaceChildren();
    battle.log.slice(0,7).forEach(entry => { const item = document.createElement('li'); item.textContent = entry.message; if (entry.enemy) item.classList.add('enemy-log'); log.append(item); });
    renderResources();
  }

  function selectMission(id) {
    if (!MISSIONS[id]) return; state.mission = id; save(); renderHome();
  }

  $$('.nav-button').forEach(button => button.addEventListener('click',() => { if (!button.disabled) setScreen(button.dataset.screen); }));
  $$('[data-screen="home"]').forEach(button => button.addEventListener('click',() => setScreen('home')));
  $$('[data-open-roster]').forEach(button => button.addEventListener('click',() => setScreen('roster')));
  $$('.mission-card').forEach(button => button.addEventListener('click',() => selectMission(button.dataset.mission)));
  $('#deploy-button').addEventListener('click',beginBattle);
  $('#summon-button').addEventListener('click',summonChampion);
  $('#train-button').addEventListener('click',trainChampion);
  $('#attack-button').addEventListener('click',() => runAction('attack'));
  $('#skill-button').addEventListener('click',() => runAction('skill'));
  $('#guard-button').addEventListener('click',() => runAction('guard'));
  $('#battle-enemies').addEventListener('click',event => { const button = event.target.closest('[data-target]'); if (!button || !battle) return; battle.targetId = button.dataset.target; renderBattle(); });
  $('#leave-battle').addEventListener('click',() => { if (battle && !battle.result) finishBattle('retreat'); });

  renderHome();
  renderRoster();
})();
