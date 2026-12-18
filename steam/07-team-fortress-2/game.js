(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const canvas = $('arena');
  const ctx = canvas.getContext('2d');
  const classes = [
    { id:'scout', name:'Scout', icon:'S', role:'FLANK', hp:125, speed:245, weapon:'SCATTERGUN', dmg:18, range:240, cooldown:.55, ammo:6, desc:'Fast runner with a close-range scattergun.', ability:'Dash', abilityDesc:'Burst forward and recover a little health.' },
    { id:'soldier', name:'Soldier', icon:'S', role:'FRONTLINE', hp:200, speed:172, weapon:'ROCKET LAUNCHER', dmg:36, range:310, cooldown:.95, ammo:4, desc:'Durable rocket fighter with explosive shots.', ability:'Rally', abilityDesc:'Rally nearby BLU teammates for a damage boost.' },
    { id:'pyro', name:'Pyro', icon:'P', role:'DEFENSE', hp:175, speed:188, weapon:'FLAME PROJECTOR', dmg:9, range:125, cooldown:.16, ammo:30, desc:'Short-range fire specialist who clears space.', ability:'Fire Burst', abilityDesc:'Release a short ring of flame around you.' },
    { id:'demoman', name:'Demoman', icon:'D', role:'BLAST', hp:175, speed:182, weapon:'GRENADE LAUNCHER', dmg:30, range:280, cooldown:.8, ammo:4, desc:'Area denial specialist with explosive firepower.', ability:'Charge', abilityDesc:'Charge forward and knock back nearby enemies.' },
    { id:'heavy', name:'Heavy', icon:'H', role:'ANCHOR', hp:300, speed:132, weapon:'MINIGUN', dmg:8, range:215, cooldown:.1, ammo:100, desc:'A slow, heavily armored team anchor.', ability:'Sandvich', abilityDesc:'Restore health and share a small team heal.' },
    { id:'engineer', name:'Engineer', icon:'E', role:'BUILDER', hp:125, speed:177, weapon:'SHOTGUN', dmg:17, range:190, cooldown:.48, ammo:6, desc:'Builds a compact sentry to watch nearby lanes.', ability:'Sentry', abilityDesc:'Deploy a short-lived automated sentry.' },
    { id:'medic', name:'Medic', icon:'M', role:'SUPPORT', hp:150, speed:194, weapon:'SYRINGE GUN', dmg:12, range:190, cooldown:.3, ammo:24, desc:'Keeps the squad moving with healing support.', ability:'ÜberCharge', abilityDesc:'Heal yourself and nearby BLU teammates.' },
    { id:'sniper', name:'Sniper', icon:'N', role:'PICK', hp:125, speed:174, weapon:'SNIPER RIFLE', dmg:55, range:425, cooldown:1.15, ammo:4, desc:'Long-range specialist who rewards careful aim.', ability:'Focus', abilityDesc:'Focus your aim for a powerful next shot.' },
    { id:'spy', name:'Spy', icon:'Y', role:'INFILTRATOR', hp:125, speed:192, weapon:'REVOLVER', dmg:25, range:230, cooldown:.52, ammo:6, desc:'Infiltrates the enemy line and strikes quickly.', ability:'Cloak', abilityDesc:'Briefly cloak and move through the enemy line.' }
  ];
  const modeInfo = {
    control: { title:'Control Point', summary:'Hold the center zone with your team until it is secured.', label:'CAPTURE POINT A', chip:'POINT A · CONTESTED', order:'Secure the Control Point', copy:'Stand inside the marked zone. Your teammates help capture it; enemies contest the point.' },
    payload: { title:'Payload', summary:'Escort the cart down the track. Enemies can stop its progress.', label:'ESCORT THE PAYLOAD', chip:'PAYLOAD · STOPPED', order:'Push the Cart', copy:'Move near the cart with BLU teammates to roll it toward the RED gate. RED defenders can contest it.' },
    ctf: { title:'Capture the Flag', summary:'Grab RED intelligence, then carry it back to your base.', label:'RETURN WITH INTEL', chip:'RED INTEL · AT BASE', order:'Capture the Intelligence', copy:'Touch RED intel at the far end, then return to the BLU base to score.' }
  };
  const saved = readSave();
  const state = {
    mode: saved.mode, selected: saved.selected, deployed:false, player:null, bots:[], bullets:[], sentries:[], keys:new Set(), mouse:{x:480,y:270}, last:0, accumulator:0, elapsed:0, redScore:0, blueScore:0, objective:0, cart:0, flagCarrier:false, flagX:846, flagY:270, roundOver:false, cooldown:0, reload:0, ammo:6, abilityUntil:0, abilityCooldown:0, focusedUntil:0, rallyUntil:0, log:[], wins:saved.wins
  };
  function readSave(){
    try {
      const data=JSON.parse(localStorage.getItem('tf2-field-drill') || '{}');
      return { mode:modeInfo[data.mode]?data.mode:'control', selected:classes.some(c=>c.id===data.selected)?data.selected:'scout', wins:Number.isFinite(data.wins)?Math.max(0,Math.floor(data.wins)):0 };
    } catch (_e) { return {mode:'control',selected:'scout',wins:0}; }
  }
  function save(){ try { localStorage.setItem('tf2-field-drill', JSON.stringify({ mode:state.mode, selected:state.selected, wins:state.wins })); } catch (_e) { /* Storage can be disabled in private or embedded browsers. */ } }
  function selectedClass(){ return classes.find(c => c.id === state.selected) || classes[0]; }
  function addLog(message, team){
    state.log.unshift({message, team:team || 'blu'}); state.log = state.log.slice(0,7);
    const list = $('event-log'); list.innerHTML = '';
    state.log.forEach(item => { const li = document.createElement('li'); const dot = document.createElement('i'); dot.className = 'log-dot ' + (item.team === 'red' ? 'red-dot' : item.team === 'gold' ? 'yellow-dot' : 'blu-dot'); const span = document.createElement('span'); span.textContent = item.message; li.append(dot,span); list.appendChild(li); });
  }
  function renderClasses(){
    const grid = $('class-grid'); grid.innerHTML = '';
    classes.forEach((c,index) => { const button=document.createElement('button'); button.type='button'; button.className='class-card'+(state.selected===c.id?' active':''); button.dataset.classId=c.id; button.setAttribute('aria-label','Choose '+c.name); button.innerHTML='<span class="class-symbol">'+c.icon+'</span><span>'+c.name.toUpperCase()+'</span>'; grid.appendChild(button); });
    const c=selectedClass(); $('detail-icon').textContent=c.icon; $('class-name').textContent=c.name; $('class-role').textContent=c.role; $('class-description').textContent=c.desc; $('class-health').textContent=c.hp; $('class-speed').textContent=c.speed>215?'VERY HIGH':c.speed>185?'HIGH':c.speed>160?'MEDIUM':'LOW'; $('class-weapon').textContent=c.weapon;
  }
  function updateModeUI(){
    const m=modeInfo[state.mode]; $('mode-title').textContent=m.title; $('mode-summary').textContent=m.summary; $('mode-select').value=state.mode; $('objective-label').textContent=m.label; $('objective-chip').textContent=m.chip; $('order-title').textContent=m.order; $('order-copy').textContent=m.copy;
  }
  function resetMatch(announce){
    state.deployed=false; state.player=null; state.bots=[]; state.bullets=[]; state.sentries=[]; state.objective=0; state.cart=0; state.flagCarrier=false; state.flagX=846; state.flagY=270; state.redScore=0; state.blueScore=0; state.roundOver=false; state.ammo=selectedClass().ammo; state.cooldown=0; state.reload=0; state.abilityCooldown=0; state.log=[];
    $('red-score').textContent='0'; $('blue-score').textContent='0'; $('health').textContent=selectedClass().hp; $('ammo').textContent=state.ammo; $('ability-hud').textContent='ABILITY READY · Q'; $('objective-percent').textContent='0%'; $('objective-progress').style.width='0%'; $('round-banner').hidden=true; $('deploy-button').disabled=false; $('deploy-button').querySelector('span').textContent='DEPLOY TO ARENA';
    updateModeUI(); if(announce) addLog('Drill reset. Choose a class and deploy when ready.','gold');
  }
  function startMatch(){
    state.deployed=true; state.roundOver=false; state.player={x:150,y:270,hp:selectedClass().hp,maxHp:selectedClass().hp,respawn:0,face:0,cloak:0,focus:0,buff:0}; state.bots=[]; state.bullets=[]; state.sentries=[]; state.objective=0; state.cart=0; state.flagCarrier=false; state.flagX=846; state.flagY=270; state.ammo=selectedClass().ammo; state.abilityCooldown=0; state.elapsed=0;
    for(let i=0;i<3;i++){state.bots.push(makeBot('blu',i));state.bots.push(makeBot('red',i));}
    $('deploy-button').querySelector('span').textContent='REDEPLOY'; $('health').textContent=state.player.hp; $('ammo').textContent=state.ammo; $('round-banner').hidden=true; addLog(selectedClass().name+' deployed. Move to the objective.','blu');
  }
  function makeBot(team,index){
    const cls=classes[(index*2+(team==='red'?1:3))%classes.length]; return {team,x:team==='blu'?120+Math.random()*55:785+Math.random()*55,y:135+index*135+(Math.random()*24-12),hp:cls.hp,maxHp:cls.hp,cls,fire:Math.random()*.8,respawn:0,face:0,ability:0};
  }
  function deploy(){ if(!state.deployed||state.roundOver){startMatch();return;} if(state.player&&state.player.hp<=0){state.player.hp=selectedClass().hp;state.player.maxHp=selectedClass().hp;state.player.x=140;state.player.y=270;state.player.respawn=0;addLog(selectedClass().name+' returned to the field.','blu');} }
  function pointerPos(event){const r=canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*canvas.width/r.width,y:(event.clientY-r.top)*canvas.height/r.height};}
  function setMode(value){if(!modeInfo[value])return;state.mode=value;save();resetMatch(false);addLog(modeInfo[value].title+' drill selected.','gold');}
  function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
  function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
  function nearestEnemy(actor){let best=null,bestD=1e9;const enemies=state.bots.filter(b=>b.team!==(actor.team||'blu')&&b.hp>0);if(actor.team==='red'&&state.player&&state.player.hp>0)enemies.push(state.player);for(const e of enemies){const d=dist(actor,e);if(d<bestD){best=e;bestD=d;}}return{target:best,distance:bestD};}
  function fire(actor,angle,isPlayer){
    const cls=actor.cls||selectedClass(); const focus=isPlayer&&state.focusedUntil>state.elapsed; const damage=cls.dmg*(focus?2.2:1)*(isPlayer&&state.player.buff>state.elapsed?1.4:1); const spread=cls.id==='heavy'?.18:cls.id==='scout'?.12:.035;
    if(cls.id==='pyro'&&isPlayer){for(const b of state.bots){if(b.team==='red'&&b.hp>0&&dist(actor,b)<125){b.hp-=damage*.7;if(b.hp<=0)botDown(b);}}return;}
    const count=cls.id==='scout'&&isPlayer?3:1; for(let n=0;n<count;n++){const a=angle+(Math.random()-.5)*spread;const speed=cls.id==='soldier'?340:cls.id==='demoman'?290:cls.id==='sniper'?650:530;state.bullets.push({x:actor.x+Math.cos(a)*17,y:actor.y+Math.sin(a)*17,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,team:actor.team||'blu',damage:damage*(count>1?.58:1),life:cls.id==='sniper'?1.0:.76,r:cls.id==='soldier'||cls.id==='demoman'?5:3});}
    if(focus&&isPlayer)state.focusedUntil=0;
  }
  function playerShoot(){if(!state.deployed||state.roundOver||!state.player||state.player.hp<=0||state.cooldown>0||state.reload>0)return;const cls=selectedClass();if(state.ammo<=0){state.reload=1.2;return;}const p=state.player;const a=Math.atan2(state.mouse.y-p.y,state.mouse.x-p.x);p.face=a;fire({...p,team:'blu',cls},a,true);state.cooldown=cls.cooldown;state.ammo--;if(state.ammo<=0)state.reload=1.2;$('ammo').textContent=state.reload>0?'RELOAD':state.ammo;}
  function triggerAbility(){if(!state.deployed||state.roundOver||!state.player||state.player.hp<=0||state.abilityCooldown>0)return;const cls=selectedClass(),p=state.player;const now=state.elapsed;
    if(cls.id==='scout'){p.x=clamp(p.x+Math.cos(p.face)*115,35,925);p.y=clamp(p.y+Math.sin(p.face)*115,40,500);p.hp=Math.min(p.maxHp,p.hp+15);}
    else if(cls.id==='soldier'){p.buff=now+5;state.rallyUntil=now+5;}
    else if(cls.id==='pyro'){for(const b of state.bots){if(b.team==='red'&&b.hp>0&&dist(p,b)<140){b.hp-=65;if(b.hp<=0)botDown(b);}}}
    else if(cls.id==='demoman'){p.x=clamp(p.x+Math.cos(p.face)*95,35,925);p.y=clamp(p.y+Math.sin(p.face)*95,40,500);for(const b of state.bots){if(b.team==='red'&&dist(p,b)<95){b.hp-=25;if(b.hp<=0)botDown(b);}}}
    else if(cls.id==='heavy'){p.hp=Math.min(p.maxHp,p.hp+85);for(const b of state.bots){if(b.team==='blu'&&b.hp>0&&dist(p,b)<150)b.hp=Math.min(b.maxHp,b.hp+35);}}
    else if(cls.id==='engineer'){state.sentries.push({x:p.x,y:p.y,life:12,fire:0,team:'blu'});}
    else if(cls.id==='medic'){p.hp=Math.min(p.maxHp,p.hp+70);for(const b of state.bots){if(b.team==='blu'&&b.hp>0&&dist(p,b)<190)b.hp=Math.min(b.maxHp,b.hp+55);}}
    else if(cls.id==='sniper'){state.focusedUntil=now+4;}
    else if(cls.id==='spy'){p.cloak=now+3.5;p.x=clamp(p.x+Math.cos(p.face)*55,35,925);p.y=clamp(p.y+Math.sin(p.face)*55,40,500);}
    state.abilityCooldown=cls.id==='medic'||cls.id==='heavy'?14:cls.id==='engineer'?12:10;updateHud();addLog(cls.ability+' used. '+cls.abilityDesc,'blu');
  }
  function botDown(bot){bot.respawn=3.2;bot.hp=0;addLog((bot.team==='blu'?'BLU':'RED')+' '+bot.cls.name+' is respawning.',bot.team==='red'?'red':'blu');}
  function playerDown(){if(!state.player||state.player.hp<=0)return;if(state.flagCarrier){state.flagCarrier=false;state.flagX=state.player.x;state.flagY=state.player.y;addLog('RED intelligence dropped. Retrieve it after respawning.','gold');}state.player.hp=0;state.player.respawn=3.2;addLog('You were eliminated. Redeploying in a moment.','red');updateHud();}
  function moveActor(actor,dx,dy,speed,dt){const mag=Math.hypot(dx,dy)||1;actor.x=clamp(actor.x+(dx/mag)*speed*dt,32,928);actor.y=clamp(actor.y+(dy/mag)*speed*dt,42,496);}
  function objectivePosition(){if(state.mode==='payload')return{x:160+state.cart*6.35,y:270};if(state.mode==='ctf')return{x:846,y:270};return{x:480,y:270};}
  function objectiveTick(dt){const obj=objectivePosition();const blue=[state.player,...state.bots.filter(b=>b.team==='blu')].filter(a=>a&&a.hp>0&&dist(a,obj)<82).length;const red=state.bots.filter(b=>b.team==='red'&&b.hp>0&&dist(b,obj)<82).length;
    if(state.mode==='control'){
      if(blue>red)state.objective=clamp(state.objective+dt*(red?7:13),0,100);else if(red>blue)state.objective=clamp(state.objective-dt*(blue?8:11),-100,0);
      if(state.objective>=100){state.blueScore++;state.objective=0;addLog('BLU secured Control Point A!','blu');scoreUpdate();}
      if(state.objective<=-100){state.redScore++;state.objective=0;addLog('RED secured Control Point A.','red');scoreUpdate();}
    }else if(state.mode==='payload'){
      if(blue>red)state.cart=clamp(state.cart+dt*(red?3:6),0,100);else if(red>blue)state.cart=clamp(state.cart-dt*1.8,0,100);
      if(state.cart>=100){state.blueScore++;state.cart=0;addLog('BLU delivered the payload!','blu');scoreUpdate();}
    }else{
      if(!state.flagCarrier&&state.player&&state.player.hp>0&&dist(state.player,{x:state.flagX,y:state.flagY})<29){state.flagCarrier=true;addLog('RED intelligence picked up. Return to BLU base!','blu');}
      if(state.flagCarrier&&state.player&&dist(state.player,{x:75,y:270})<32){state.blueScore++;state.flagCarrier=false;state.flagX=846;state.flagY=270;addLog('BLU captured the intelligence!','blu');scoreUpdate();}
    }
    if(state.mode==='control'){const pct=Math.round(Math.abs(state.objective));$('objective-percent').textContent=pct+'%';$('objective-progress').style.width=pct+'%';$('objective-progress').style.background=state.objective<0?'linear-gradient(90deg,#a74b3c,#e08a67)':'linear-gradient(90deg,#5796bd,#9bd2eb)';$('objective-chip').textContent=state.objective===0?'POINT A · CONTESTED':state.objective<0?'POINT A · RED '+pct+'%':'POINT A · BLU '+pct+'%';}
    else if(state.mode==='payload'){$('objective-percent').textContent=Math.round(state.cart)+'%';$('objective-progress').style.width=state.cart+'%';$('objective-chip').textContent=blue>red?'PAYLOAD · MOVING':'PAYLOAD · '+(red?'CONTESTED':'STOPPED');}
    else{$('objective-percent').textContent=state.flagCarrier?'CARRY':'0%';$('objective-progress').style.width=state.flagCarrier?'65%':'0%';$('objective-chip').textContent=state.flagCarrier?'RED INTEL · CARRIED':'RED INTEL · AT BASE';}
  }
  function scoreUpdate(){ $('red-score').textContent=state.redScore; $('blue-score').textContent=state.blueScore; if(state.blueScore>=3||state.redScore>=3){state.roundOver=true;const win=state.blueScore>state.redScore;if(win){state.wins++;save();}const banner=$('round-banner');banner.textContent=win?'DRILL WON · BLU TEAM':'DRILL OVER · RED TEAM';banner.hidden=false;addLog(win?'Drill complete. Your team secured the win.':'Round complete. Choose another class and try again.',win?'blu':'red');$('deploy-button').querySelector('span').textContent='START NEW DRILL';} }
  function updateHud(){const p=state.player; $('health').textContent=p?Math.max(0,Math.ceil(p.hp)):selectedClass().hp;$('ammo').textContent=state.reload>0?'RELOAD':state.ammo;$('ability-hud').textContent=state.abilityCooldown>0?'ABILITY '+Math.ceil(state.abilityCooldown)+'s':'ABILITY READY · Q';}
  function update(dt){state.elapsed+=dt;state.cooldown=Math.max(0,state.cooldown-dt);state.abilityCooldown=Math.max(0,state.abilityCooldown-dt);if(state.reload>0){state.reload-=dt;if(state.reload<=0){state.ammo=selectedClass().ammo;state.reload=0;}}
    if(!state.deployed||state.roundOver)return;
    let p=state.player;if(!p)return;if(p.hp<=0){p.respawn-=dt;if(p.respawn<=0)deploy();return;}
    const cls=selectedClass();let dx=(state.keys.has('d')||state.keys.has('arrowright')?1:0)-(state.keys.has('a')||state.keys.has('arrowleft')?1:0);let dy=(state.keys.has('s')||state.keys.has('arrowdown')?1:0)-(state.keys.has('w')||state.keys.has('arrowup')?1:0);if(dx||dy)moveActor(p,dx,dy,cls.speed*(p.cloak>state.elapsed?1.18:1),dt);p.face=Math.atan2(state.mouse.y-p.y,state.mouse.x-p.x);
    for(const b of state.bots){if(b.hp<=0){b.respawn-=dt;if(b.respawn<=0){b.x=b.team==='blu'?120+Math.random()*50:790+Math.random()*50;b.y=140+Math.random()*260;b.hp=b.maxHp;}continue;}
      const objective=objectivePosition();const found=nearestEnemy(b);let tx=objective.x,ty=objective.y;if(found.target&&found.distance<290){tx=found.target.x;ty=found.target.y;}const vx=tx-b.x,vy=ty-b.y,d=Math.hypot(vx,vy);if(d>(found.target&&found.distance<250?125:50))moveActor(b,vx,vy,b.cls.speed*.48,dt);if(found.target&&found.distance<b.cls.range*.72){b.face=Math.atan2(found.target.y-b.y,found.target.x-b.x);b.fire-=dt;if(b.fire<=0){fire(b,b.face,false);b.fire=b.cls.cooldown*1.6+Math.random()*.3;}}
    }
    for(const s of state.sentries){s.life-=dt;s.fire-=dt;if(s.life>0&&s.fire<=0){let target=null,distBest=190;for(const b of state.bots){if(b.team==='red'&&b.hp>0){const d=dist(s,b);if(d<distBest){target=b;distBest=d;}}}if(target){const a=Math.atan2(target.y-s.y,target.x-s.x);state.bullets.push({x:s.x,y:s.y,vx:Math.cos(a)*480,vy:Math.sin(a)*480,team:'blu',damage:9,life:.5,r:2});s.fire=.22;}}}state.sentries=state.sentries.filter(s=>s.life>0);
    for(const bullet of state.bullets){bullet.x+=bullet.vx*dt;bullet.y+=bullet.vy*dt;bullet.life-=dt;if(bullet.life<=0)continue;if(bullet.team==='blu'){for(const b of state.bots){if(b.team==='red'&&b.hp>0&&Math.hypot(bullet.x-b.x,bullet.y-b.y)<14){b.hp-=bullet.damage;bullet.life=0;if(b.hp<=0)botDown(b);break;}}}else if(p.hp>0&&Math.hypot(bullet.x-p.x,bullet.y-p.y)<15){if(p.cloak<=state.elapsed){p.hp-=bullet.damage;if(p.hp<=0)playerDown();}bullet.life=0;}}
    state.bullets=state.bullets.filter(b=>b.life>0&&b.x>0&&b.x<canvas.width&&b.y>0&&b.y<canvas.height);objectiveTick(dt);updateHud();
  }
  function drawMap(){
    const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,'#74806d');g.addColorStop(.48,'#858878');g.addColorStop(1,'#515c55');ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
    for(let i=0;i<60;i++){const x=(i*173+27)%960,y=(i*97+18)%540;ctx.fillStyle=i%2?'#68755f66':'#a4a28a55';ctx.beginPath();ctx.ellipse(x,y,10+(i%5)*3,3+(i%3),-.25,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#b7ad93';ctx.fillRect(0,225,960,90);ctx.fillStyle='#8d8777';ctx.fillRect(0,230,960,8);ctx.fillRect(0,302,960,8);ctx.fillStyle='#d9d0af50';for(let x=20;x<960;x+=60)ctx.fillRect(x,268,32,4);
    ctx.fillStyle='#58605c';ctx.fillRect(0,0,960,15);ctx.fillRect(0,525,960,15);
    const covers=[[300,95,86,38],[565,95,90,38],[305,405,90,38],[565,405,90,38],[435,125,90,32],[435,383,90,32],[230,240,50,60],[680,240,50,60]];
    covers.forEach((r,i)=>{ctx.fillStyle=i%2?'#927c60':'#716b5b';ctx.fillRect(...r);ctx.fillStyle='#b5a17d';ctx.fillRect(r[0],r[1],r[2],5);ctx.strokeStyle='#444b48';ctx.lineWidth=2;ctx.strokeRect(...r);});
    // Spawn houses.
    drawBuilding(32,208,104,124,'#5e82a0','BLU BASE');drawBuilding(824,208,104,124,'#a75b4b','RED BASE');
    if(state.mode==='control'){ctx.beginPath();ctx.arc(480,270,67,0,Math.PI*2);ctx.fillStyle='#d7b45c22';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#e1c477';ctx.setLineDash([8,6]);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#d5b464';ctx.fillRect(464,253,32,34);ctx.fillStyle='#38352c';ctx.font='bold 18px Arial';ctx.textAlign='center';ctx.fillText('A',480,276);}
    if(state.mode==='payload'){ctx.fillStyle='#4c4840';ctx.fillRect(70,255,820,30);for(let x=72;x<900;x+=45){ctx.fillStyle='#b2a17d';ctx.fillRect(x,252,4,36);}ctx.fillStyle='#ddc28a';ctx.fillRect(886,225,7,90);ctx.fillRect(870,225,38,7);drawCart(160+state.cart*6.35,270);}
    if(state.mode==='ctf'){if(!state.flagCarrier)drawFlag(state.flagX,state.flagY-1,'RED',true);drawFlag(75,269,'BLU',true);if(state.flagCarrier)drawFlag(state.player?state.player.x:150,state.player?state.player.y-26:244,'RED',true);}
  }
  function drawBuilding(x,y,w,h,color,label){ctx.fillStyle='#333c3b';ctx.fillRect(x+6,y+7,w,h);ctx.fillStyle=color;ctx.fillRect(x,y,w,h);ctx.fillStyle='#d1c6a6';ctx.beginPath();ctx.moveTo(x-5,y+21);ctx.lineTo(x+w*.5,y-4);ctx.lineTo(x+w+5,y+21);ctx.closePath();ctx.fill();ctx.fillStyle='#26333b';ctx.fillRect(x+w*.37,y+h*.57,w*.26,h*.43);ctx.fillStyle='#d6c496';ctx.font='bold 9px Arial';ctx.textAlign='center';ctx.fillText(label,x+w/2,y+h-8);}
  function drawCart(x,y){ctx.fillStyle='#3d3126';ctx.fillRect(x-19,y-7,38,20);ctx.fillStyle='#c0924d';ctx.fillRect(x-16,y-12,32,10);ctx.fillStyle='#181b1c';for(const wx of [x-12,x+12]){ctx.beginPath();ctx.arc(wx,y+15,5,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#d5b75d';ctx.fillRect(x-2,y-31,4,20);ctx.fillStyle='#5b91b2';ctx.beginPath();ctx.moveTo(x+2,y-29);ctx.lineTo(x+24,y-23);ctx.lineTo(x+2,y-17);ctx.fill();}
  function drawFlag(x,y,team,active){ctx.fillStyle='#494338';ctx.fillRect(x-2,y-23,4,44);ctx.fillStyle=team==='RED'?'#b94f3e':'#4e90bd';ctx.beginPath();ctx.moveTo(x+1,y-22);ctx.lineTo(x+22,y-16);ctx.lineTo(x+1,y-9);ctx.closePath();ctx.fill();if(active){ctx.beginPath();ctx.arc(x,y,25,0,Math.PI*2);ctx.strokeStyle='#e3d8b0';ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);}}
  function drawActor(actor,team,isPlayer){
    if(actor.hp<=0)return;const color=team==='blu'?'#6b9fbe':'#c3614f';const cloak=isPlayer&&actor.cloak>state.elapsed;ctx.save();ctx.translate(actor.x,actor.y);ctx.rotate(actor.face||0);ctx.globalAlpha=cloak?.33:1;
    // shadow and tiny original mercenary silhouette
    ctx.fillStyle='#1b2323aa';ctx.beginPath();ctx.ellipse(0,7,15,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#27323a';ctx.fillRect(-8,-14,18,26);ctx.fillStyle=color;ctx.fillRect(-9,-13,18,16);ctx.fillStyle='#d4c29d';ctx.fillRect(-6,-22,13,10);ctx.fillStyle='#56463a';ctx.fillRect(-8,-25,16,4);ctx.fillStyle='#f0dfbd';ctx.fillRect(4,-20,2,2);ctx.fillStyle='#33302a';ctx.fillRect(3,-2,16,5);ctx.fillStyle='#c3b99f';ctx.fillRect(11,-3,6,7);ctx.restore();
    if(actor.hp<actor.maxHp){ctx.fillStyle='#171d21';ctx.fillRect(actor.x-15,actor.y-31,30,4);ctx.fillStyle=team==='blu'?'#83c0df':'#e2785f';ctx.fillRect(actor.x-15,actor.y-31,30*clamp(actor.hp/actor.maxHp,0,1),4);}
    if(isPlayer){ctx.beginPath();ctx.arc(actor.x,actor.y,19,0,Math.PI*2);ctx.strokeStyle='#d7c274';ctx.lineWidth=2;ctx.stroke();}
  }
  function render(){ctx.clearRect(0,0,canvas.width,canvas.height);drawMap();if(state.deployed){state.bots.forEach(b=>drawActor(b,b.team,false));state.sentries.forEach(s=>{ctx.fillStyle='#8fb6c4';ctx.fillRect(s.x-11,s.y-8,22,17);ctx.fillStyle='#27343b';ctx.fillRect(s.x+2,s.y-18,7,14);});if(state.player)drawActor(state.player,'blu',true);for(const b of state.bullets){ctx.fillStyle=b.team==='blu'?'#a8d7ee':'#ff9b7e';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();}}
    if(!state.deployed){ctx.fillStyle='#10171c99';ctx.fillRect(0,0,960,540);ctx.fillStyle='#e8dec4';ctx.textAlign='center';ctx.font='800 23px Arial';ctx.fillText('CHOOSE YOUR CLASS',480,250);ctx.font='600 12px Arial';ctx.fillStyle='#c2c9c8';ctx.fillText('Then deploy to begin the training drill',480,276);}
  }
  function loop(now){const dt=Math.min(.05,(now-state.last)/1000||0);state.last=now;update(dt);render();requestAnimationFrame(loop);}
  function bind(){
    renderClasses();updateModeUI();resetMatch(false);
    $('class-grid').addEventListener('click',e=>{const button=e.target.closest('[data-class-id]');if(!button)return;state.selected=button.dataset.classId;save();renderClasses();if(!state.deployed)resetMatch(false);else if(state.player){state.player.maxHp=selectedClass().hp;state.player.hp=Math.min(state.player.hp,state.player.maxHp);state.ammo=selectedClass().ammo;state.reload=0;updateHud();addLog('Class changed to '+selectedClass().name+'.','gold');}});
    $('mode-select').addEventListener('change',e=>setMode(e.target.value));$('deploy-button').addEventListener('click',deploy);$('reset-button').addEventListener('click',()=>{resetMatch(true);});$('help-button').addEventListener('click',()=>$('help-dialog').showModal());
    canvas.addEventListener('pointermove',e=>{state.mouse=pointerPos(e);});canvas.addEventListener('pointerdown',e=>{e.preventDefault();state.mouse=pointerPos(e);state.controlsMouse=true;playerShoot();});canvas.addEventListener('contextmenu',e=>e.preventDefault());
    window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','q',' '].includes(key))e.preventDefault();state.keys.add(key);if(key==='q')triggerAbility();if(key===' '&&state.deployed)playerShoot();});window.addEventListener('keyup',e=>state.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur',()=>state.keys.clear());window.addEventListener('resize',()=>{if(window.innerWidth<700)canvas.setAttribute('aria-label','Touch arena: tap to fire, use WASD if a keyboard is connected');});
    resetMatch(false); if(state.wins)addLog('Career drills won: '+state.wins+'.','gold'); requestAnimationFrame(loop);
  }
  bind();
})();
