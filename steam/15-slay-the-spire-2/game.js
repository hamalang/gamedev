(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const helpDialog = $('help-dialog');

  const heroes = [
    { id:'sentinel', name:'Alden', title:'Oathkeeper', role:'FRONTLINE · STEADY', mark:'A', color:'#9b7950', glow:'#ad773c66', hp:76, passive:'<b>Old Banner</b> — the first Guard you play each fight gains 2 extra Block.', deck:['strike','strike','strike','strike','guard','guard','guard','guard','iron-edict','crushing-blow'], blurb:'A road-worn shield bearer who turns patient defense into a clean opening.' },
    { id:'seer', name:'Mira', title:'Star Seer', role:'ARCANA · MOMENTUM', mark:'M', color:'#87779e', glow:'#8975b266', hp:66, passive:'<b>Glass Lens</b> — the first Skill you play each turn draws a card.', deck:['strike','strike','strike','guard','guard','guard','guard','starshot','starshot','quickstep'], blurb:'A quiet reader of falling stars, weaving small spells into longer turns.' },
    { id:'warden', name:'Tamsin', title:'Moss Warden', role:'GUARDIAN · RECOVERY', mark:'T', color:'#738765', glow:'#7a9c5966', hp:84, passive:'<b>Rootbound Ring</b> — gain 2 Block at the start of every turn.', deck:['strike','strike','strike','strike','guard','guard','guard','beacon','beacon','mend'], blurb:'A keeper of old groves who can outlast the Spire’s sharpest seasons.' },
    { id:'duelist', name:'Vey', title:'Dawn Duelist', role:'ATTACK · PRECISION', mark:'V', color:'#a15f4d', glow:'#c9654966', hp:70, passive:'<b>Bright Needle</b> — your attacks deal 1 extra damage per hit.', deck:['strike','strike','strike','strike','strike','guard','guard','guard','lunge','lunge'], blurb:'A precise blade dancer who favors tempo and a well-timed second strike.' },
    { id:'scribe', name:'Nera', title:'Grave Scribe', role:'HEX · SETUP', mark:'N', color:'#826f78', glow:'#a25c6b66', hp:72, passive:'<b>Ink Seal</b> — your first attack each turn marks its target for bonus damage.', deck:['strike','strike','strike','guard','guard','guard','guard','soul-mark','soul-mark','rupture'], blurb:'A keeper of names and debts, setting careful marks before a decisive blow.' }
  ];

  const cards = {
    strike:{ name:'Measured Strike', cost:1, type:'attack', icon:'✦', text:'Deal 6 damage.', upgraded:'Deal 9 damage.', damage:6, upgradeDamage:9 },
    guard:{ name:'Set the Guard', cost:1, type:'skill', icon:'◈', text:'Gain 6 Block.', upgraded:'Gain 9 Block.', block:6, upgradeBlock:9 },
    'iron-edict':{ name:'Iron Edict', cost:1, type:'attack', icon:'⬟', text:'Deal 5 damage. Gain 4 Block.', upgraded:'Deal 8 damage. Gain 5 Block.', damage:5, upgradeDamage:8, block:4, upgradeBlock:5 },
    'crushing-blow':{ name:'Crushing Blow', cost:2, type:'attack', icon:'⚒', text:'Deal 13 damage.', upgraded:'Deal 18 damage.', damage:13, upgradeDamage:18 },
    starshot:{ name:'Starshot', cost:1, type:'attack', icon:'✧', text:'Deal 4 damage. Draw 1 card.', upgraded:'Deal 6 damage. Draw 1 card.', damage:4, upgradeDamage:6, draw:1 },
    quickstep:{ name:'Quickstep', cost:0, type:'skill', icon:'➶', text:'Gain 3 Block.', upgraded:'Gain 5 Block.', block:3, upgradeBlock:5 },
    beacon:{ name:'Mosslight Beacon', cost:1, type:'skill', icon:'♧', text:'Gain 7 Block. Draw 1 card.', upgraded:'Gain 9 Block. Draw 1 card.', block:7, upgradeBlock:9, draw:1 },
    mend:{ name:'Tend the Wound', cost:1, type:'skill', icon:'✚', text:'Heal 4 HP. Draw 1 card.', upgraded:'Heal 7 HP. Draw 1 card.', heal:4, upgradeHeal:7, draw:1 },
    lunge:{ name:'Twin Lunge', cost:1, type:'attack', icon:'⚔', text:'Deal 4 damage twice.', upgraded:'Deal 6 damage twice.', damage:4, upgradeDamage:6, hits:2 },
    'soul-mark':{ name:'Soul Mark', cost:1, type:'attack', icon:'◉', text:'Deal 3 damage. Mark the foe.', upgraded:'Deal 5 damage. Mark the foe.', damage:3, upgradeDamage:5, mark:1 },
    rupture:{ name:'Red Rupture', cost:1, type:'attack', icon:'⌁', text:'Deal 5 damage. Weaken the foe.', upgraded:'Deal 7 damage. Weaken the foe.', damage:5, upgradeDamage:7, weaken:1 },
    'ember-wave':{ name:'Ember Wave', cost:1, type:'attack', icon:'♨', text:'Deal 8 damage.', upgraded:'Deal 11 damage.', damage:8, upgradeDamage:11 },
    'rallying-cry':{ name:'Rallying Cry', cost:1, type:'skill', icon:'⚑', text:'Gain 4 Block. Draw 1 card.', upgraded:'Gain 7 Block. Draw 1 card.', block:4, upgradeBlock:7, draw:1 },
    'last-light':{ name:'Last Light', cost:2, type:'power', icon:'☼', text:'Heal 6 HP. Gain 6 Block.', upgraded:'Heal 9 HP. Gain 9 Block.', heal:6, upgradeHeal:9, block:6, upgradeBlock:9 }
  };

  const starterRelics = {
    sentinel:{id:'old-banner',name:'Old Banner',icon:'⚑',desc:'Your first Guard each fight gains 2 Block.',effect:'guardfirst'},
    seer:{id:'glass-lens',name:'Glass Lens',icon:'✧',desc:'The first Skill each turn draws 1 card.',effect:'skilldraw'},
    warden:{id:'root-ring',name:'Rootbound Ring',icon:'♧',desc:'Gain 2 Block at the start of each turn.',effect:'startblock'},
    duelist:{id:'bright-needle',name:'Bright Needle',icon:'⚔',desc:'Attacks deal 1 extra damage per hit.',effect:'attackbonus'},
    scribe:{id:'ink-seal',name:'Ink Seal',icon:'◉',desc:'The first attack each turn marks the foe.',effect:'markfirst'}
  };
  const relicPool = [
    {id:'ember-seed',name:'Ember Seed',icon:'♨',desc:'Your first attack each fight deals 3 extra damage.',effect:'firststrike'},
    {id:'moss-moth',name:'Moss Moth',icon:'✦',desc:'Heal 2 HP when a battle begins.',effect:'startheal'},
    {id:'copper-bell',name:'Copper Bell',icon:'♧',desc:'Bank 8 gold when found.',effect:'gold'},
    {id:'stone-heart',name:'Stone Heart',icon:'⬟',desc:'Gain 5 maximum HP when found.',effect:'maxhp'},
    {id:'hourglass',name:'Quiet Hourglass',icon:'⌛',desc:'Begin each battle with 1 extra energy.',effect:'energy'}
  ];

  const routeOptions = [
    [
      {kind:'battle',name:'Ashen Patrol',type:'BATTLE',icon:'⚔',desc:'Fight for a card reward and 12 gold.'},
      {kind:'shrine',name:'Wayfarer Shrine',type:'SHRINE',icon:'✧',desc:'Trade a little health or gold for aid.'}
    ],
    [
      {kind:'battle',name:'The Brass Hall',type:'BATTLE',icon:'⚔',desc:'A second skirmish and another card choice.'},
      {kind:'rest',name:'Root Cellar',type:'REST SITE',icon:'♧',desc:'Heal or upgrade a card in your deck.'},
      {kind:'cache',name:'Forgotten Cache',type:'CACHE',icon:'⬡',desc:'Choose a relic, a potion, or a pouch of gold.'}
    ],
    [
      {kind:'elite',name:'The Iron Wraith',type:'ELITE',icon:'☠',desc:'A dangerous foe guards a relic and rich reward.'},
      {kind:'event',name:'Whispering Archive',type:'EVENT',icon:'⌘',desc:'A strange bargain waits among the stacks.'},
      {kind:'battle',name:'Cinder Steps',type:'BATTLE',icon:'⚔',desc:'One last skirmish before the summit.'}
    ],
    [{kind:'boss',name:'Ashen Regent',type:'SUMMIT · BOSS',icon:'♜',desc:'Read the intent. Spend energy well. End the climb.'}]
  ];

  const enemies = {
    patrol:{name:'Cinder Prowler',kind:'A CINDER HUNTER',icon:'⌁',hp:35,pattern:[{type:'attack',value:8},{type:'attack',value:11},{type:'brace',value:7}]},
    brass:{name:'Brass Sentinel',kind:'AN OLD SPIRAL GUARD',icon:'⬟',hp:43,pattern:[{type:'attack',value:10},{type:'weaken',value:1},{type:'attack',value:13}]},
    steps:{name:'Gloam Hound',kind:'A HUNGERING SHADE',icon:'⌁',hp:46,pattern:[{type:'attack',value:9},{type:'attack',value:13},{type:'brace',value:9}]},
    elite:{name:'Iron Wraith',kind:'ELITE · RELIC KEEPER',icon:'☠',hp:67,pattern:[{type:'attack',value:12},{type:'attack',value:15},{type:'heal',value:7}]},
    boss:{name:'The Ashen Regent',kind:'SUMMIT · THE SLEEPING CROWN',icon:'♜',hp:116,pattern:[{type:'attack',value:14},{type:'attack',value:17},{type:'brace',value:12},{type:'weaken',value:1}]}
  };

  const profile = loadProfile();
  const state = {
    view:'select', heroId:profile.heroId, partySize:1, step:0, path:[], deck:[], hand:[], drawPile:[], discardPile:[], enemy:null,
    hp:0,maxHp:0,block:0,energy:0,gold:0,relics:[],potion:1,turn:1,enemyWeak:0,playerWeak:0,enemyMark:0,
    firstGuard:false,firstSkill:false,firstAttack:true,combatResolved:false,pendingRelic:false,rewardCards:[],rewardUpgrade:false,log:'Choose a traveler and begin a fresh climb.',
    clears:profile.clears, uid:1, sessionClears:0
  };

  function loadProfile(){
    try { const p=JSON.parse(localStorage.getItem('ashen-ascent-profile')||'{}'); return {clears:Number.isFinite(p.clears)?Math.max(0,p.clears):0,heroId:heroes.some(h=>h.id===p.heroId)?p.heroId:'sentinel'}; }
    catch(_e){ return {clears:0,heroId:'sentinel'}; }
  }
  function saveProfile(){ try { localStorage.setItem('ashen-ascent-profile',JSON.stringify({clears:state.clears,heroId:state.heroId})); } catch(_e) { /* Local saving is optional. */ } }
  function hero(){ return heroes.find(h=>h.id===state.heroId)||heroes[0]; }
  function heroById(id){ return heroes.find(h=>h.id===id)||heroes[0]; }
  function styleFor(h){ return ' style="--hero-color:'+h.color+';--hero-glow:'+h.glow+'"'; }
  function esc(s){ return String(s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function plural(n,s){ return n+' '+s+(n===1?'':'s'); }

  function renderSelection(){
    const h=hero();
    const pickHtml=heroes.map((item)=>'<button class="hero-pick '+(item.id===h.id?'selected':'')+'" data-action="select-hero" data-id="'+item.id+'" aria-pressed="'+(item.id===h.id)+'"'+styleFor(item)+'><span class="hero-pick-art"><i class="hero-crest">'+item.mark+'</i></span><span class="hero-pick-copy"><strong>'+item.name+'</strong><span>'+item.title+'</span></span>'+(item.id===h.id?'<b class="pick-check">✓</b>':'')+'</button>').join('');
    const parties=[1,2,3,4].map((n)=>'<button class="party-button '+(state.partySize===n?'active':'')+'" data-action="party-size" data-size="'+n+'" aria-pressed="'+(state.partySize===n)+'">'+n+'</button>').join('');
    return '<section class="landing"><div class="landing-intro"><div><p class="eyebrow">A NEW CLIMB · A NEW DECK</p><h1>Every ascent<br>leaves <span>a mark.</span></h1><p class="intro-copy">Build a deck from the scraps the Spire gives you. Read each foe’s intent. Choose a path through the ash, and see what waits above.</p></div><div class="climb-record"><span>SUMMIT CLEARS <b class="record-value">'+state.clears+'</b></span><span class="topbar-divider"></span><span>FIVE TRAVELERS</span></div></div><div class="landing-grid"><section class="selection-panel"><div class="panel-heading"><div><p class="eyebrow">01 · CHOOSE A TRAVELER</p><h2>Who climbs?</h2></div><span class="tag">ORIGINAL DEMO</span></div><div class="character-grid">'+pickHtml+'</div><div class="selection-bottom"><div><div class="hero-identity"'+styleFor(h)+'><span class="identity-seal">'+h.mark+'</span><div><h3>'+h.name+' · '+h.title+'</h3><p>'+h.role+'</p></div></div><p class="hero-passive">'+h.passive+'</p></div><div class="run-options"><div><span class="setting-label">PARTY SIZE · '+(state.partySize===1?'SOLO':'LOCAL CO-OP ECHO')+'</span><div class="party-options">'+parties+'</div></div></div></div><button class="run-start" data-action="start-run"><span>BEGIN THE ASCENT</span><b>↗</b></button></section><aside class="hero-panel"'+styleFor(h)+'><div class="panel-heading"><div><p class="eyebrow">TRAVELER DOSSIER</p></div><span class="tag">'+h.role.split(' · ')[0]+'</span></div><div class="hero-portrait"><span class="portrait-mark">SPIRE RECORD · 0'+(heroes.indexOf(h)+1)+'</span><span class="portrait-symbol">'+h.mark+'</span></div><div><h2>'+h.name+'</h2><p class="hero-subtitle">'+h.title.toUpperCase()+' · '+h.role.split(' · ')[1]+'</p><p class="hero-blurb">'+h.blurb+'</p></div><div class="hero-stat-row"><div><span>VITALITY</span><b>'+h.hp+' HP</b></div><div><span>STARTING DECK</span><b>10 cards</b></div><div><span>STARTING RELIC</span><b>'+esc(starterRelics[h.id].name)+'</b></div></div><div class="support-note"><b>Party echo:</b> each additional traveler lends a little Block and strikes once at the end of your turn. This local demo uses automated companions.</div></aside></div><div class="landing-footnote"><span>✦</span> The route shifts with your choices. No two demo climbs need to look alike.</div></section>';
  }

  function routeLabel(i){ return ['First Ember','The Middle Stair','Crown Approach','The Summit'][i]||'The Summit'; }
  function renderRouteList(){
    return '<div class="route-list">'+routeOptions.map((opts,i)=>{const done=i<state.step;const current=i===state.step;const chosen=state.path[i];const label=done&&chosen?chosen.name:routeLabel(i);return '<div class="route-item '+(done?'done ':'')+(current?'current':'')+'"><span class="route-node-dot">'+(done?'✓':String(i+1).padStart(2,'0'))+'</span><span>'+esc(label)+(current?' · NEXT':'')+'</span></div>';}).join('')+'</div>';
  }
  function renderRelics(){
    if(!state.relics.length)return '<span class="relic-empty">Your first find is still ahead.</span>';
    return state.relics.map((r)=>'<span class="relic-chip" data-tip="'+esc(r.name+': '+r.desc)+'" aria-label="'+esc(r.name+': '+r.desc)+'">'+r.icon+'</span>').join('');
  }
  function renderRail(){
    const h=hero();
    const hpPct=Math.max(0,Math.min(100,Math.round(state.hp/state.maxHp*100)));
    const cardCounts={};state.deck.forEach((c)=>{cardCounts[c.id]=(cardCounts[c.id]||0)+1;});
    return '<aside class="run-rail"><section class="rail-card"><div class="rail-top"><div><p class="eyebrow">CLIMB IN PROGRESS</p><h2 class="rail-title"'+styleFor(h)+'>'+h.name+' · '+h.title+'</h2></div><span class="run-stamp">ACT I</span></div><div class="health-row"><span>VITALITY</span><b>'+Math.max(0,state.hp)+' / '+state.maxHp+' HP</b></div><div class="health-track"><div class="health-fill" style="width:'+hpPct+'%"></div></div><div class="rail-stats"><div class="rail-stat"><span>GOLD</span><b>◈ '+state.gold+'</b></div><div class="rail-stat"><span>PARTY</span><b>'+state.partySize+' / 4</b></div></div><div class="rail-divider"></div><p class="rail-heading">ASCENT PATH · '+Math.min(state.step+1,4)+' OF 4</p>'+renderRouteList()+'</section><section class="rail-card"><p class="rail-heading">THE DECK · '+state.deck.length+' CARDS</p><div class="deck-tally"><span>ATTACKS</span><b>'+state.deck.filter(c=>cards[c.id].type==='attack').length+'</b><span>SKILLS</span><b>'+state.deck.filter(c=>cards[c.id].type==='skill').length+'</b><span>UPGRADED</span><b>'+state.deck.filter(c=>c.upgraded).length+'</b><span>POTION</span><b>'+(state.potion?'HEALTH TONIC':'EMPTY')+'</b></div><div class="rail-divider"></div><p class="rail-heading">RELICS · '+state.relics.length+'</p><div class="relic-list">'+renderRelics()+'</div></section><section class="rail-card"><p class="side-quote">“The Spire remembers every hand that reaches for its crown.”</p><button class="small-button" style="width:100%" data-action="abandon-run">LEAVE THIS CLIMB</button></section></aside>';
  }
  function runFrame(board){ return '<div class="run-layout">'+renderRail()+'<section class="play-board">'+board+'</section></div>'; }

  function renderMap(){
    const stages=routeOptions.map((nodes,i)=>{
      const completed=i<state.step, active=i===state.step, selected=state.path[i];
      let optionHtml;
      if(completed&&selected){ optionHtml='<button class="node-option current-choice" disabled><span class="node-icon">'+selected.icon+'</span><span class="node-kind">'+selected.type+' · COMPLETE</span><span class="node-name">'+esc(selected.name)+'</span><span class="node-desc">Your footsteps are set.</span></button>'; }
      else { optionHtml=nodes.map((node)=>'<button class="node-option" data-action="choose-node" data-kind="'+node.kind+'" data-step="'+i+'" '+(!active?'disabled':'')+'><span class="node-icon">'+node.icon+'</span><span class="node-kind">'+node.type+'</span><span class="node-name">'+node.name+'</span><span class="node-desc">'+node.desc+'</span></button>').join(''); }
      return '<div class="route-stage '+(completed?'completed ':'')+(active?'current':'')+'"><div class="stage-marker"><span class="stage-number">'+(completed?'✓':String(i+1).padStart(2,'0'))+'</span></div><div><p class="stage-title">'+routeLabel(i).toUpperCase()+(active?' · CHOOSE YOUR PATH':completed?' · PASSED':' · AHEAD')+'</p><div class="node-options">'+optionHtml+'</div></div></div>';
    }).join('');
    const crew=state.partySize>1?'<span class="crew-chip">'+plural(state.partySize-1,'ALLY ECHO')+'</span><span class="crew-chip">'+(state.partySize-1)+' BLOCK EACH TURN</span>':'<span class="crew-chip">SOLO CLIMB</span>';
    const board='<div class="board-topline"><div><p class="eyebrow">THE ASCENT · ACT I</p><h1 class="view-title">Choose your route.</h1><p class="view-subtitle">The path ahead is visible. Every branch offers a different price, a different kind of strength.</p></div><span class="act-name">CHAMBER '+Math.min(state.step+1,4)+' / 4</span></div><section class="map-panel"><div class="map-board-head"><div><p class="eyebrow">THE ASHEN STAIR</p><h2 class="serif" style="font-size:22px;font-weight:500;margin:0">A climb is made one room at a time.</h2></div><span class="progress-pill">'+state.step+' / 3 ROOMS CLEARED</span></div><div class="route-stages">'+stages+'</div><div class="map-lower"><div class="map-note"><h3>Traveling party</h3><div class="crew-strip">'+crew+'</div><p style="margin-top:9px">Choose a room on the highlighted step. You can return to the route after each encounter.</p></div><div class="map-note"><h3>Traveler’s note</h3><p>'+esc(hero().name)+' carries '+esc(hero().title)+'’s keepsake. The first room sets the pace for the deck ahead.</p></div></div></section>';
    return runFrame(board);
  }

  function enemyIntent(){
    if(!state.enemy)return {type:'attack',value:0};
    return state.enemy.pattern[state.enemy.intentIndex%state.enemy.pattern.length];
  }
  function intentText(intent){
    if(intent.type==='attack')return '⚔ '+intent.value+' DAMAGE';
    if(intent.type==='brace')return '◈ GAIN '+intent.value+' BLOCK';
    if(intent.type==='weaken')return '⌁ WEAKEN YOU';
    return '✚ RESTORE '+intent.value+' HP';
  }
  function cardMarkup(card,index,action,enabled){
    const def=cards[card.id];
    const text=card.upgraded?def.upgraded:def.text;
    return '<button class="card card-'+def.type+'" data-action="'+action+'" data-index="'+index+'" '+(enabled?'':'disabled')+' aria-label="'+esc(def.name+', cost '+def.cost+'. '+text)+'"><span class="card-cost">'+def.cost+'</span><span class="card-name">'+esc(def.name)+(card.upgraded?' +':'')+'</span><span class="card-art">'+def.icon+'</span><span class="card-text">'+text+'</span><span class="card-type">'+def.type.toUpperCase()+' · '+(card.upgraded?'UPGRADED':'ASHEN DECK')+'</span></button>';
  }
  function renderCombat(){
    const h=hero(),e=state.enemy,intent=enemyIntent();
    const enemyPct=Math.max(0,Math.round(e.hp/e.maxHp*100));
    const party=Array.from({length:Math.max(0,state.partySize-1)},(_,i)=>'<span class="companion-token" title="Ally echo '+(i+1)+'">'+(i+1)+'</span>').join('');
    const hand=state.hand.length?state.hand.map((c,i)=>cardMarkup(c,i,'play-card',cards[c.id].cost<=state.energy)).join(''):'<div class="empty-hand">No cards in hand. End your turn to draw again.</div>';
    const weakened=state.enemyWeak?' · WEAKENED':'',marked=state.enemyMark?' · MARKED':'',potionButton='<button class="ghost-action" data-action="use-potion" '+(!state.potion||state.hp>=state.maxHp?'disabled':'')+' title="Heal 12 HP">'+(state.potion?'✚ TONIC':'TONIC · EMPTY')+'</button>';
    const board='<div class="board-topline"><div><p class="eyebrow">ENCOUNTER · '+(e.elite?'ELITE':e.boss?'SUMMIT':'FLOOR '+(state.step+1))+'</p><h1 class="view-title">Hold the line.</h1></div><span class="act-name">'+(e.boss?'THE SUMMIT':'ACT I · CHAMBER '+(state.step+1))+'</span></div><section class="combat-shell"><div class="combat-top"><div class="combat-title"><span class="enemy-emblem">'+e.icon+'</span><div><h2>'+e.name+'</h2><p>'+e.kind+(weakened?' · WEAKENED':'')+(marked?' · MARKED':'')+'</p></div></div><div class="turn-counter"><b>TURN '+state.turn+'</b>ENEMY INTENT IS SHOWN</div></div><div class="battlefield"><div class="battlefield-top"><div class="enemy-meta"><h3>'+e.name+'</h3><div class="enemy-hp-row"><span>VITALITY</span><span>'+Math.max(0,e.hp)+' / '+e.maxHp+'</span></div><div class="enemy-hp-track"><div class="enemy-hp-fill" style="width:'+enemyPct+'%"></div></div></div><div class="enemy-intent"><span class="intent-label">NEXT MOVE</span><span class="intent-value">'+intentText(intent)+'</span></div></div><div class="enemy-body"><span class="enemy-glyph">'+e.icon+'</span></div><div class="player-figure"'+styleFor(h)+'><span class="player-halo"></span><div class="companion-row">'+party+'</div></div><span class="ground-label">'+(state.partySize>1?'LOCAL PARTY · '+state.partySize+' TRAVELERS':'SOLO CLIMB')+'</span></div><div class="battle-footer"><div class="player-vitals"><div class="vital-chip hp"><span>VITALITY</span><b>'+state.hp+' / '+state.maxHp+'</b></div><div class="vital-chip"><span>BLOCK</span><b>'+state.block+'</b></div><div class="vital-chip energy"><span>ENERGY</span><b>'+state.energy+' / 3</b></div></div><div class="battle-help">PLAY CARDS · READ INTENT · END TURN</div><div class="battle-actions">'+potionButton+'<button class="end-turn-button" data-action="end-turn">END TURN ↗</button></div></div><div class="hand-section"><div class="hand-heading"><h3>Your hand <span class="muted">· '+state.hand.length+' cards</span></h3><span>DRAW '+state.drawPile.length+' · DISCARD '+state.discardPile.length+'</span></div><div class="hand-row">'+hand+'</div><p class="card-footer">CARDS RETURN TO THE DISCARD PILE AFTER THEY ARE PLAYED · BLOCK FADES AT TURN’S END</p></div><p class="combat-log"><b>FIELD NOTE ·</b> '+esc(state.log)+'</p></section>';
    return runFrame(board);
  }

  function randomRewardCards(){
    const pool=['iron-edict','crushing-blow','starshot','quickstep','beacon','mend','lunge','soul-mark','rupture','ember-wave','rallying-cry','last-light'];
    const result=[];while(result.length<3&&pool.length){const idx=Math.floor(Math.random()*pool.length);result.push({id:pool.splice(idx,1)[0],upgraded:false,uid:state.uid++});}
    if(state.rewardUpgrade&&result.length){result[Math.floor(Math.random()*result.length)].upgraded=true;state.rewardUpgrade=false;}
    return result;
  }
  function renderReward(){
    const cardsHtml=state.rewardCards.map((c,i)=>'<div class="reward-card">'+cardMarkup(c,i,'take-reward',true)+'<div class="take-card"><span class="section-label">ADD TO DECK</span></div></div>').join('');
    const relicNote=state.pendingRelic?'<span class="tag">ELITE RELIC INCLUDED</span>':'';
    const board='<div class="board-topline"><div><p class="eyebrow">ENCOUNTER CLEARED · +'+(state.enemy&&state.enemy.elite?'20':'12')+' GOLD</p><h1 class="view-title">Choose a card.</h1><p class="view-subtitle">A reward is a direction. Add one card that might change the shape of your next hand.</p></div>'+relicNote+'</div><section class="choice-room"><div class="room-banner"><div class="room-hero"><span class="room-icon">✧</span><div><h2>After the clash</h2><p>THREE CARDS · ONE CHOICE</p></div></div><span class="progress-pill">DECK · '+state.deck.length+' CARDS</span></div><p class="room-copy">The quiet after a fight lasts only a moment. The Spire leaves three possibilities at your feet; take one, or leave them all.</p><div class="reward-cards">'+cardsHtml+'</div><div class="skip-row"><span>Current deck: '+state.deck.length+' cards · Gold: ◈ '+state.gold+'</span><button class="secondary-button" data-action="skip-reward">LEAVE THE CARDS</button></div></section>';
    return runFrame(board);
  }

  function renderEvent(){
    const eventTitle=state.path[state.step]&&state.path[state.step].kind==='shrine'?'Wayfarer Shrine':'Whispering Archive';
    const isShrine=state.path[state.step]&&state.path[state.step].kind==='shrine';
    const choices=isShrine?[
      {id:'study',symbol:'✧',title:'Study the old rune',desc:'Lose 5 HP and upgrade a random card.',right:'−5 HP · UPGRADE'},
      {id:'trade',symbol:'◈',title:'Trade for a warm draught',desc:'Spend 10 gold to restore 12 HP.',right:'−10 GOLD · +12 HP',disabled:state.gold<10},
      {id:'pass',symbol:'↗',title:'Leave a coin and keep walking',desc:'Take 7 gold from the offering dish.',right:'+7 GOLD'}
    ]:[
      {id:'study',symbol:'⌘',title:'Copy a forbidden line',desc:'Lose 5 HP. Your next card reward is upgraded.',right:'−5 HP · EMPOWER',disabled:false},
      {id:'trade',symbol:'◈',title:'Exchange a keepsake',desc:'Pay 12 gold to gain 15 HP.',right:'−12 GOLD · +15 HP',disabled:state.gold<12},
      {id:'pass',symbol:'↗',title:'Close the book',desc:'Leave with 9 gold and no debt.',right:'+9 GOLD'}
    ];
    const choicesHtml=choices.map((c)=>'<button class="choice-button" data-action="event-choice" data-id="'+c.id+'" '+(c.disabled?'disabled':'')+'><span class="choice-symbol">'+c.symbol+'</span><span class="choice-text"><b>'+c.title+'</b><span>'+c.desc+'</span></span><span class="choice-cost">'+c.right+'</span></button>').join('');
    const board='<div class="board-topline"><div><p class="eyebrow">A QUIET ROOM · CHAMBER '+(state.step+1)+'</p><h1 class="view-title">The Spire offers a bargain.</h1></div><span class="act-name">EVENT</span></div><section class="choice-room"><div class="room-banner"><div class="room-hero"><span class="room-icon">'+(isShrine?'✧':'⌘')+'</span><div><h2>'+eventTitle+'</h2><p>AN UNSCRIPTED ENCOUNTER</p></div></div><span class="progress-pill">◈ '+state.gold+' GOLD</span></div><p class="room-copy">'+(isShrine?'A shallow basin holds a single flame. Its keeper has no face, only a hand extended toward the traveler.':'Dust falls upward from the shelves. A book opens by itself, its ink rearranging into a question: what will you leave behind?')+'</p><div class="choice-list">'+choicesHtml+'</div><div class="skip-row"><span>Choose what this room costs you.</span><span>'+state.hp+' / '+state.maxHp+' HP</span></div></section>';
    return runFrame(board);
  }

  function upgradeTargets(){ return state.deck.map((c,i)=>({c,i})).filter((x)=>!x.c.upgraded); }
  function renderRest(){
    const choices=upgradeTargets().slice(0,8).map((x)=>'<button class="upgrade-choice" data-action="upgrade-card" data-index="'+x.i+'"><b>'+esc(cards[x.c.id].name)+'</b><span>'+cards[x.c.id].type.toUpperCase()+' · '+(x.c.upgraded?'ALREADY UPGRADED':'UPGRADE')+'</span></button>').join('');
    const board='<div class="board-topline"><div><p class="eyebrow">A MOMENT OF STILLNESS · CHAMBER '+(state.step+1)+'</p><h1 class="view-title">Rest, or refine.</h1><p class="view-subtitle">Use the cellar’s warmth to recover, or sharpen one card before the next fight.</p></div><span class="act-name">REST SITE</span></div><section class="choice-room"><div class="room-banner"><div class="room-hero"><span class="room-icon">♧</span><div><h2>Root Cellar</h2><p>SAFE HAVEN · ONE CHOICE</p></div></div><span class="progress-pill">'+state.hp+' / '+state.maxHp+' HP</span></div><p class="room-copy">Old roots have split the stone floor. Water beads on a shelf of moss, and the air smells faintly of rain. Take your time here.</p><div class="choice-list"><button class="choice-button" data-action="rest-heal"><span class="choice-symbol">✚</span><span class="choice-text"><b>Rest by the spring</b><span>Recover 18 HP, up to your maximum.</span></span><span class="choice-cost">REST</span></button></div><p class="section-label" style="margin:19px 0 8px">OR · UPGRADE ONE CARD</p><div class="rest-deck">'+(choices||'<span class="relic-empty">Every card is already upgraded.</span>')+'</div></section>';
    return runFrame(board);
  }

  function renderCache(){
    const board='<div class="board-topline"><div><p class="eyebrow">A SEALED CACHE · CHAMBER '+(state.step+1)+'</p><h1 class="view-title">Choose what to carry.</h1><p class="view-subtitle">The cache is intact. Its contents are yours, but you can take only one bundle.</p></div><span class="act-name">CACHE</span></div><section class="choice-room"><div class="room-banner"><div class="room-hero"><span class="room-icon">⬡</span><div><h2>Forgotten Cache</h2><p>SUPPLIES · RELIC · OR CURRENCY</p></div></div></div><p class="room-copy">A brass latch yields with a soft click. Inside, beneath a folded map, the Spire has left a few useful things.</p><div class="choice-list"><button class="choice-button" data-action="cache-choice" data-id="relic"><span class="choice-symbol">✧</span><span class="choice-text"><b>Take a sealed relic</b><span>Gain a small passive power for the rest of this climb.</span></span><span class="choice-cost">RELIC</span></button><button class="choice-button" data-action="cache-choice" data-id="potion"><span class="choice-symbol">✚</span><span class="choice-text"><b>Take a health tonic</b><span>Restore 8 HP and refill your potion if it is empty.</span></span><span class="choice-cost">+8 HP · TONIC</span></button><button class="choice-button" data-action="cache-choice" data-id="gold"><span class="choice-symbol">◈</span><span class="choice-text"><b>Take the coin pouch</b><span>Gain 22 gold for the road ahead.</span></span><span class="choice-cost">+22 GOLD</span></button></div></section>';
    return runFrame(board);
  }

  function renderEnding(won){
    const title=won?'The crown is quiet.':'The Spire keeps its guest.';
    const copy=won?'The Ashen Regent falls, and the stair is still. Your deck carried you all the way to the summit. The next climb will begin with a different hand.':'Your climb ends here, but the route has left its lessons behind. Choose a different traveler, shape a new deck, and try the ascent again.';
    const board='<section class="ending-panel"><div class="ending-mark">'+(won?'♜':'✧')+'</div><p class="eyebrow">'+(won?'SUMMIT CLEARED':'CLIMB ENDED')+'</p><h1>'+title+'</h1><p>'+copy+'</p><div class="ending-stats"><span>TRAVELER <b>'+hero().name+'</b></span><span>DECK <b>'+state.deck.length+' cards</b></span><span>GOLD <b>◈ '+state.gold+'</b></span><span>ROOMS <b>'+Math.min(state.step+1,4)+'/4</b></span></div><button class="primary-button" data-action="return-select">CHOOSE A NEW CLIMB <span>↗</span></button></section>';
    return runFrame(board);
  }

  function updateHeader(){
    const labels={select:'A fresh climb awaits',map:'Act I · Chamber '+(Math.min(state.step+1,4))+' of 4',combat:'Combat · Turn '+state.turn,reward:'Choose a card reward',event:'A bargain in the ash',rest:'A quiet rest site',cache:'A forgotten cache',victory:'Summit cleared',defeat:'Climb ended'};
    $('header-run-label').textContent=labels[state.view]||'A fresh climb awaits';
  }
  function render(){
    updateHeader();
    if(state.view==='select')app.innerHTML=renderSelection();
    else if(state.view==='map')app.innerHTML=renderMap();
    else if(state.view==='combat')app.innerHTML=renderCombat();
    else if(state.view==='reward')app.innerHTML=renderReward();
    else if(state.view==='event')app.innerHTML=renderEvent();
    else if(state.view==='rest')app.innerHTML=renderRest();
    else if(state.view==='cache')app.innerHTML=renderCache();
    else if(state.view==='victory')app.innerHTML=renderEnding(true);
    else if(state.view==='defeat')app.innerHTML=renderEnding(false);
  }

  function instantiate(id,upgraded){return {id:id,upgraded:!!upgraded,uid:state.uid++};}
  function shuffle(list){for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
  function startRun(){
    const h=hero();state.step=0;state.path=[];state.maxHp=h.hp;state.hp=h.hp;state.block=0;state.energy=0;state.gold=22;state.deck=h.deck.map((id)=>instantiate(id,false));state.hand=[];state.drawPile=[];state.discardPile=[];state.relics=[Object.assign({},starterRelics[h.id])];state.potion=1;state.turn=1;state.enemy=null;state.enemyWeak=0;state.playerWeak=0;state.enemyMark=0;state.pendingRelic=false;state.combatResolved=false;state.rewardCards=[];state.log='The first room waits beyond the ember arch.';state.view='map';saveProfile();render();
  }
  function setNode(kind){
    const node=(routeOptions[state.step]||[]).find((n)=>n.kind===kind);if(!node)return;
    state.path[state.step]={kind:node.kind,name:node.name,type:node.type,icon:node.icon};
    if(kind==='battle'||kind==='elite'||kind==='boss'){startCombat(kind);return;}
    if(kind==='shrine'||kind==='event')state.view='event';
    else if(kind==='rest')state.view='rest';
    else if(kind==='cache')state.view='cache';
    render();
  }
  function advanceRoom(message){state.step++;state.view='map';state.enemy=null;state.log=message||'The route continues upward.';render();}
  function pickEnemy(kind){
    const id=kind==='elite'?'elite':kind==='boss'?'boss':state.step===1?'brass':state.step===2?'steps':'patrol';
    const source=enemies[id],scale=1+Math.max(0,state.partySize-1)*.18;
    return {id:id,name:source.name,kind:source.kind,icon:source.icon,hp:Math.round(source.hp*scale),maxHp:Math.round(source.hp*scale),pattern:source.pattern,intentIndex:0,block:0,elite:kind==='elite',boss:kind==='boss'};
  }
  function relicEffect(id){return state.relics.some((r)=>r.effect===id);}
  function startCombat(kind){
    state.enemy=pickEnemy(kind);state.combatResolved=false;state.turn=1;state.block=0;state.energy=3+(relicEffect('energy')?1:0);state.enemyWeak=0;state.playerWeak=0;state.enemyMark=0;state.firstGuard=false;state.firstSkill=false;state.firstAttack=true;state.hand=[];state.discardPile=[];state.drawPile=shuffle(state.deck.slice());
    if(relicEffect('startheal'))state.hp=Math.min(state.maxHp,state.hp+2);
    if(relicEffect('startblock'))state.block+=2;
    drawCards(5);state.log='The foe watches your hands. Its next move is shown above.';state.view='combat';render();
  }
  function drawCards(count){
    for(let i=0;i<count;i++){
      if(!state.drawPile.length&&state.discardPile.length){state.drawPile=shuffle(state.discardPile.splice(0));}
      if(!state.drawPile.length)break;
      state.hand.push(state.drawPile.pop());
    }
  }
  function cardDamage(card){const d=cards[card.id];return card.upgraded?d.upgradeDamage||d.damage||0:d.damage||0;}
  function cardBlock(card){const d=cards[card.id];return card.upgraded?d.upgradeBlock||d.block||0:d.block||0;}
  function cardHeal(card){const d=cards[card.id];return card.upgraded?d.upgradeHeal||d.heal||0:d.heal||0;}
  function damageEnemy(amount){
    let value=amount;
    if(state.enemyMark>0){value+=3;state.enemyMark--;}
    if(state.enemy.block>0){const absorbed=Math.min(value,state.enemy.block);state.enemy.block-=absorbed;value-=absorbed;}
    state.enemy.hp=Math.max(0,state.enemy.hp-value);
    return value;
  }
  function applyCard(index){
    if(state.view!=='combat')return;const card=state.hand[index];if(!card)return;const def=cards[card.id];if(state.energy<def.cost)return;
    state.energy-=def.cost;state.hand.splice(index,1);const type=def.type;
    if(type==='attack'){
      if(hero().id==='scribe'&&state.firstAttack){state.enemyMark=Math.max(1,state.enemyMark);}
      let damage=cardDamage(card);if(state.firstAttack&&relicEffect('firststrike'))damage+=3;
      const hits=def.hits||1;let dealt=0;for(let i=0;i<hits;i++)dealt+=damageEnemy(damage+(hero().id==='duelist'?1:0));
      state.firstAttack=false;
      if(def.mark)state.enemyMark=Math.max(state.enemyMark,def.mark);
      if(def.weaken)state.enemyWeak=Math.max(state.enemyWeak,def.weaken);
      state.log=esc(def.name)+' hits for '+dealt+' damage'+(def.mark?' and marks the foe':'')+'.';
    }
    if(def.block){let amount=cardBlock(card);if(hero().id==='sentinel'&&!state.firstGuard){amount+=2;state.firstGuard=true;}state.block+=amount;state.log=esc(def.name)+' raises '+amount+' Block.';}
    if(def.heal){const amount=cardHeal(card);const gained=Math.min(amount,state.maxHp-state.hp);state.hp+=gained;state.log=esc(def.name)+' restores '+gained+' HP.';}
    if(def.draw){drawCards(def.draw);state.log=esc(def.name)+' draws '+def.draw+' card'+(def.draw===1?'':'s')+'.';}
    if(type==='skill'&&hero().id==='seer'&&!state.firstSkill){drawCards(1);state.firstSkill=true;state.log=esc(def.name)+' triggers Glass Lens: draw 1 card.';}
    state.discardPile.push(card);
    if(state.enemy.hp<=0){resolveCombat();return;}
    render();
  }
  function endTurn(){
    if(state.view!=='combat')return;
    if(state.partySize>1){let total=0;for(let i=1;i<state.partySize;i++){total+=damageEnemy(state.partySize>2?3:2);state.block+=1;}state.log='Ally echoes strike for '+total+' and lend '+(state.partySize-1)+' Block.';if(state.enemy.hp<=0){resolveCombat();return;}}
    const intent=enemyIntent();
    if(intent.type==='attack'){
      let amount=intent.value;if(state.enemyWeak>0){amount=Math.floor(amount*.75);state.enemyWeak--;}
      const blocked=Math.min(state.block,amount);state.block-=blocked;const hit=amount-blocked;state.hp=Math.max(0,state.hp-hit);state.log=state.enemy.name+' attacks for '+amount+'. '+(blocked?'Block absorbs '+blocked+'. ':'')+(hit?'You lose '+hit+' HP.':'Your Block holds.');
    }else if(intent.type==='brace'){state.enemy.block+=intent.value;state.log=state.enemy.name+' braces for '+intent.value+' Block.';}
    else if(intent.type==='weaken'){state.playerWeak=Math.max(1,state.playerWeak);state.log=state.enemy.name+' sends a weakening pulse through the room.';}
    else {const amount=Math.min(intent.value,state.enemy.maxHp-state.enemy.hp);state.enemy.hp+=amount;state.log=state.enemy.name+' restores '+amount+' HP.';}
    if(state.hp<=0){state.view='defeat';state.enemy=null;render();return;}
    state.enemy.intentIndex++;state.turn++;state.block=0;state.energy=3+(relicEffect('energy')?1:0);state.firstSkill=false;state.firstAttack=true;
    if(relicEffect('startblock'))state.block+=2;
    if(state.playerWeak>0)state.playerWeak--;
    drawCards(5);render();
  }
  function resolveCombat(){
    if(state.combatResolved)return;state.combatResolved=true;
    if(state.enemy&&state.enemy.boss){state.clears++;saveProfile();state.view='victory';state.log='The crown is quiet. The ascent is complete.';render();return;}
    const reward=state.enemy&&state.enemy.elite?20:12;state.gold+=reward;state.pendingRelic=!!(state.enemy&&state.enemy.elite);state.rewardCards=randomRewardCards();state.view='reward';state.log=state.enemy.name+' falls. Three cards remain.';render();
  }
  function chooseReward(index){
    const card=state.rewardCards[index];if(card)state.deck.push(instantiate(card.id,card.upgraded));
    if(state.pendingRelic){gainRandomRelic();state.pendingRelic=false;}
    advanceRoom(card?'Added '+cards[card.id].name+' to your deck.':'You left the card reward behind.');
  }
  function gainRandomRelic(){
    const available=relicPool.filter((r)=>!state.relics.some((x)=>x.id===r.id));
    if(!available.length){state.gold+=10;return null;}
    const relic=Object.assign({},available[Math.floor(Math.random()*available.length)]);state.relics.push(relic);
    if(relic.effect==='gold')state.gold+=8;
    if(relic.effect==='maxhp'){state.maxHp+=5;state.hp+=5;}
    return relic;
  }
  function chooseEvent(id){
    const shrine=state.path[state.step]&&state.path[state.step].kind==='shrine';let message='The bargain is settled.';
    if(id==='study'){
      state.hp=Math.max(1,state.hp-5);
      if(shrine){const targets=state.deck.filter((c)=>!c.upgraded&&['strike','guard'].includes(c.id));if(targets.length)targets[Math.floor(Math.random()*targets.length)].upgraded=true;else{const target=state.deck.find((c)=>!c.upgraded);if(target)target.upgraded=true;}message='You pay 5 HP to copy the rune. A card is upgraded.';}
      else {state.rewardUpgrade=true;message='You lose 5 HP, but a card reward after the next battle will be upgraded.';}
    }else if(id==='trade'){
      const cost=shrine?10:12;if(state.gold<cost)return;state.gold-=cost;const gain=shrine?12:15;state.hp=Math.min(state.maxHp,state.hp+gain);message='You trade '+cost+' gold for '+gain+' HP.';
    }else{const gain=shrine?7:9;state.gold+=gain;message='You leave the room with '+gain+' gold.';}
    advanceRoom(message);
  }
  function healAtRest(){const gain=Math.min(18,state.maxHp-state.hp);state.hp+=gain;advanceRoom('A quiet rest restores '+gain+' HP.');}
  function upgradeCard(index){const c=state.deck[index];if(!c||c.upgraded)return;c.upgraded=true;advanceRoom(cards[c.id].name+' has been upgraded.');}
  function chooseCache(id){
    if(id==='relic'){const r=gainRandomRelic();advanceRoom(r?'The cache held '+r.name+'.':'The cache held 10 extra gold.');}
    else if(id==='potion'){const gain=Math.min(8,state.maxHp-state.hp);state.hp+=gain;state.potion=1;advanceRoom('You recover '+gain+' HP and refill your tonic.');}
    else{state.gold+=22;advanceRoom('The pouch adds 22 gold to your pack.');}
  }
  function usePotion(){if(!state.potion||state.hp>=state.maxHp||state.view!=='combat')return;const gained=Math.min(12,state.maxHp-state.hp);state.hp+=gained;state.potion=0;state.log='Health tonic restores '+gained+' HP.';render();}
  function abandon(){state.view='select';state.enemy=null;state.log='Choose a traveler and begin a fresh climb.';render();}

  document.addEventListener('click',(event)=>{
    const button=event.target.closest('[data-action]');if(!button||button.disabled)return;
    const action=button.dataset.action;
    if(action==='help'){if(!helpDialog.open)helpDialog.showModal();return;}
    if(action==='select-hero'){if(state.view!=='select')return;state.heroId=button.dataset.id;saveProfile();render();return;}
    if(action==='party-size'){if(state.view!=='select')return;state.partySize=Math.max(1,Math.min(4,Number(button.dataset.size)||1));render();return;}
    if(action==='start-run'&&state.view==='select'){startRun();return;}
    if(action==='choose-node'&&state.view==='map'&&Number(button.dataset.step)===state.step){setNode(button.dataset.kind);return;}
    if(action==='play-card'){applyCard(Number(button.dataset.index));return;}
    if(action==='end-turn'){endTurn();return;}
    if(action==='use-potion'){usePotion();return;}
    if(action==='take-reward'){chooseReward(Number(button.dataset.index));return;}
    if(action==='skip-reward'){chooseReward(-1);return;}
    if(action==='event-choice'){chooseEvent(button.dataset.id);return;}
    if(action==='rest-heal'){healAtRest();return;}
    if(action==='upgrade-card'){upgradeCard(Number(button.dataset.index));return;}
    if(action==='cache-choice'){chooseCache(button.dataset.id);return;}
    if(action==='return-select'||action==='abandon-run'){abandon();return;}
  });
  $('home-link').addEventListener('click',(event)=>{event.preventDefault();if(state.view==='select')return;abandon();});
  document.addEventListener('keydown',(event)=>{
    if(state.view!=='combat'||helpDialog.open)return;
    if(event.key==='e'||event.key==='E'){endTurn();return;}
    if(event.key==='q'||event.key==='Q'){usePotion();return;}
    const index=Number(event.key)-1;if(index>=0&&index<state.hand.length)applyCard(index);
  });
  render();
})();
