(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const W = 1120, H = 660, SAVE_KEY = 'rift-arena-local-v1';
  const canvas = $('arena'), ctx = canvas.getContext('2d');
  const heroTypes = [
    { id:'aster', name:'ASTER', role:'VANGUARD', color:'#83d7d6', mark:'A', hp:125, speed:205, ability:'AEGIS WAVE', copy:'A close-range guard pulse restores nearby allies and pushes back rivals.' },
    { id:'volt', name:'VOLT', role:'DUELIST', color:'#f596c7', mark:'V', hp:100, speed:240, ability:'ARC LUNGE', copy:'A quick directional strike closes distance and damages rivals in its path.' },
    { id:'morrow', name:'MORROW', role:'STRATEGIST', color:'#c1a0ff', mark:'M', hp:105, speed:215, ability:'MEND FIELD', copy:'A supportive pulse restores squad vitals and disrupts nearby rivals.' }
  ];
  const squadRoster = [
    {name:'Kestrel', role:'Skirmisher', mark:'K', color:'#ffb56e'},
    {name:'Lumen', role:'Support', mark:'L', color:'#9ef0d0'},
    {name:'Rook', role:'Vanguard', mark:'R', color:'#87b1ff'},
    {name:'Sable', role:'Duelist', mark:'S', color:'#ff8791'},
    {name:'Echo', role:'Tactician', mark:'E', color:'#d6a7ff'}
  ];
  let chosen = 'aster', active = false, ended = false, timeLeft = 120, allyScore = 0, enemyScore = 0, capture = 0, charge = 0, energy = 100, player, allies = [], enemies = [], bullets = [], sparks = [], cover = [], keys = new Set(), touch = new Set(), pointer = {x:700,y:330,down:false}, feed = [], fireClock = 0, abilityClock = 0, toastClock = 0, last = performance.now(), lastUi = 0;
  let meta = { matches:0, wins:0 };
  try { meta = Object.assign(meta, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (_) { /* local-only progress is optional */ }
  const currentHero = () => heroTypes.find(h => h.id === chosen) || heroTypes[0];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
  const random = (a,b) => a + Math.random() * (b-a);

  function makeCover() {
    const items = [
      [355,158,104,37],[661,158,104,37],[430,461,93,39],[603,461,93,39],
      [334,313,70,48],[858,313,70,48],[494,83,132,26],[494,551,132,26]
    ];
    return items.map(([x,y,w,h],i)=>({x,y,w,h,hp:i<6?125:180,max:i<6?125:180,destroyed:false,accent:i%2?'#9a79df':'#65cfd0'}));
  }
  function resetState() {
    chosen = chosen || 'aster'; active = false; ended = false; timeLeft = 120; allyScore = 0; enemyScore = 0; capture = 0; charge = 0; energy = 100; bullets = []; sparks = []; feed = []; fireClock = 0; abilityClock = 0; cover = makeCover(); touch.clear(); pointer.down = false;
    const hero = currentHero();
    player = {x:246,y:330,team:'blue',name:'You',mark:hero.mark,color:hero.color,hp:hero.hp,maxHp:hero.hp,speed:hero.speed,radius:15,alive:true,respawn:0,shot:0,ai:false,role:'YOU',invuln:0};
    allies = squadRoster.map((a,i)=>({x:220+(i%2)*42,y:250+Math.floor(i/2)*65,team:'blue',name:a.name,mark:a.mark,color:a.color,hp:92,maxHp:92,speed:120,radius:13,alive:true,respawn:0,shot:random(.2,1.2),ai:true,role:a.role,invuln:0,offset:(i-2)*37}));
    enemies = Array.from({length:6},(_,i)=>({x:850+(i%2)*45,y:220+Math.floor(i/2)*77,team:'red',name:['Cinder','Mica','Drift','Onyx','Pike','Fable'][i],mark:['C','M','D','O','P','F'][i],color:['#ff7aa5','#ffb278','#e77eff','#e66d7a','#d78aff','#ff9b76'][i],hp:88,maxHp:88,speed:116,radius:13,alive:true,respawn:0,shot:random(.3,1.7),ai:true,role:['Duelist','Vanguard','Support'][i%3],invuln:0}));
    $('round-banner').hidden = false; $('banner-title').textContent = 'Your squad is ready.'; $('banner-copy').textContent = 'Control the core, coordinate a team-up and break enemy cover to open the map.'; $('start-match').textContent = 'DEPLOY SQUAD ↗'; $('match-state').textContent = 'READY TO DEPLOY'; $('status-tag').textContent = 'STANDBY'; $('arena-note').textContent = 'Hold the Rift Core to build control. Breakable barriers can open a new lane.';
    renderSquad(); renderHeroPicker(); renderUi(true); draw();
  }
  function renderHeroPicker() {
    $('hero-list').innerHTML = heroTypes.map(h=>'<button type="button" class="hero-choice '+(h.id===chosen?'selected':'')+'" data-hero="'+h.id+'" style="--hero:'+h.color+'" aria-pressed="'+(h.id===chosen)+'"><span class="hero-emblem">'+h.mark+'</span><span class="hero-copy"><b>'+h.name+'</b><small>'+h.role+'</small><span>'+h.ability+'</span></span><span class="pick-mark">'+(h.id===chosen?'✦':'○')+'</span></button>').join('');
    const h=currentHero(); $('kit-title').textContent=h.ability; $('kit-copy').textContent=h.copy; $('kit-role').textContent=h.role; $('ability-label').textContent=h.ability; $('kit-range').textContent=h.id==='volt'?'CLOSE':'MID';
  }
  function renderSquad() {
    const entries=[player,...allies];
    $('squad-list').innerHTML=entries.map((p,i)=>'<div class="squad-row '+(i===0?'player-row':'')+'"><span class="squad-avatar" style="--hero:'+p.color+'">'+p.mark+'</span><span><b>'+p.name+(i===0?' · YOU':'')+'</b><small>'+p.role.toUpperCase()+'</small></span><span class="squad-hp '+(!p.alive?'down':'')+'">'+(p.alive?Math.ceil(p.hp)+' HP':'RETURNING')+'</span></div>').join('');
  }
  function log(message, kind='') {
    const stamp = String(Math.floor(120-timeLeft)).padStart(2,'0'); feed.unshift({stamp,message,kind}); feed = feed.slice(0,6);
    $('feed-list').innerHTML=feed.map(row=>'<div class="feed-line '+row.kind+'"><time>'+row.stamp+'s</time><span>'+row.message+'</span></div>').join('');
  }
  function toast(message) {
    const el=$('toast'); el.textContent=message; el.classList.add('visible'); toastClock=1.8;
  }
  function screenPoint(event) {
    const rect=canvas.getBoundingClientRect();
    return {x:clamp((event.clientX-rect.left)/rect.width*W,0,W),y:clamp((event.clientY-rect.top)/rect.height*H,0,H)};
  }
  function begin() {
    if(active) return;
    resetState(); active=true; ended=false; $('round-banner').hidden=true; $('match-state').textContent='RIFT CORE CONTESTED'; $('status-tag').textContent='IN MATCH'; $('arena-note').textContent='Move into the center ring. Your squad is fighting beside you.';
    log('Six-player squads deployed. The Rift Core is active.','good'); last=performance.now(); renderUi(true);
  }
  function finish(winner) {
    if(ended) return;
    ended=true; active=false; const drawResult=winner==='draw'; if(winner==='blue'){allyScore++; meta.wins++;}else if(winner==='red'){enemyScore++;} meta.matches++; try{localStorage.setItem(SAVE_KEY,JSON.stringify(meta));}catch(_){}
    $('match-state').textContent=drawResult?'MATCH DRAWN':(winner==='blue'?'AZURE SQUAD VICTORY':'RIVALS TAKE THE CORE'); $('status-tag').textContent=drawResult?'DRAW':(winner==='blue'?'VICTORY':'DEFEAT');
    $('banner-title').textContent=drawResult?'The rift is still contested.':(winner==='blue'?'Your squad held the core.':'The rivals claimed the core.');
    $('banner-copy').textContent='This local 6v6 simulation ends when one squad secures the objective or the match clock runs out. Matches played: '+meta.matches+' · Victories: '+meta.wins+'.'; $('start-match').textContent='PLAY AGAIN ↗'; $('round-banner').hidden=false; $('arena-note').textContent='Match complete · use Play Again for a fresh arena.';
  }
  function nearestTarget(origin, team, max=1000) {
    const pool=team==='blue'?[...enemies]:[player,...allies];
    return pool.filter(t=>t.alive).sort((a,b)=>dist(origin,a)-dist(origin,b)).find(t=>dist(origin,t)<max)||null;
  }
  function addShot(from, to, damage, team, speed=490, color=null, radius=4) {
    const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy)||1;
    bullets.push({x:from.x,y:from.y,vx:dx/len*speed,vy:dy/len*speed,damage,team,color:color||(team==='blue'?'#8bf7ed':'#ff88b5'),radius,life:1.5});
  }
  function lineHitsCover(a,b) {
    for(const c of cover){if(c.destroyed)continue;const steps=12;for(let i=1;i<steps;i++){const t=i/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;if(x>c.x&&x<c.x+c.w&&y>c.y&&y<c.y+c.h)return c;}}
    return null;
  }
  function shootPlayer() {
    if(!active||ended||!player.alive||fireClock>0)return;
    fireClock=.19; const angle=Math.atan2(pointer.y-player.y,pointer.x-player.x); const target={x:player.x+Math.cos(angle)*620,y:player.y+Math.sin(angle)*620};
    addShot(player,target,16,'blue',640,currentHero().color,3.6); sparks.push({x:player.x+Math.cos(angle)*20,y:player.y+Math.sin(angle)*20,r:14,life:.1,color:'#e9f6ff'});
  }
  function damage(entity, amount, attacker, note='') {
    if(!entity.alive||entity.invuln>0)return;
    entity.hp-=amount; entity.invuln=.08; sparks.push({x:entity.x,y:entity.y,r:20,life:.24,color:entity.team==='blue'?'#ff9bb4':'#9bfcf0'});
    if(entity.hp<=0){entity.alive=false;entity.respawn=3.6; if(entity.team==='red')allyScore++;else enemyScore++; charge=clamp(charge+12,0,100); log((attacker?.name||'Squad')+' knocked out '+entity.name+(note?' · '+note:''),entity.team==='red'?'good':'bad'); toast(entity.team==='red'?'Rival eliminated · team-up charge +12':'Ally down · regroup around the core'); renderSquad(); renderUi(true);}
  }
  function collideCircleRect(p,c,pad=0) {
    const x=clamp(p.x,c.x-pad,c.x+c.w+pad),y=clamp(p.y,c.y-pad,c.y+c.h+pad);return Math.hypot(p.x-x,p.y-y)<p.radius;
  }
  function moveActor(p,dx,dy) {
    const nx=clamp(p.x+dx,42,W-42), ny=clamp(p.y+dy,42,H-42);
    const beforeX=p.x; p.x=nx;
    if(cover.some(c=>!c.destroyed&&collideCircleRect(p,c)))p.x=beforeX;
    const beforeY=p.y; p.y=ny;
    if(cover.some(c=>!c.destroyed&&collideCircleRect(p,c)))p.y=beforeY;
  }
  function respawnActor(p) {
    p.alive=true;p.hp=p.maxHp;p.invuln=1.1;
    if(p.team==='blue'){p.x=170+random(-25,30);p.y=330+random(-115,115);}else{p.x=950+random(-25,30);p.y=330+random(-115,115);}
    p.shot=random(.2,1);log(p.name+' rejoined the fight.','');renderSquad();
  }
  function aiStep(p,dt) {
    if(!p.alive){p.respawn-=dt;if(p.respawn<=0)respawnActor(p);return;}
    p.shot-=dt;p.invuln=Math.max(0,p.invuln-dt);
    const target=nearestTarget(p,p.team,430); let dx=0,dy=0;
    if(target){const d=dist(p,target);if(d>190){dx=(target.x-p.x)/Math.max(1,d);dy=(target.y-p.y)/Math.max(1,d);}if(d<360&&p.shot<=0){addShot(p,target,p.team==='blue'?8:9,p.team,330,p.team==='blue'?'#86e6e2':'#f27ca7',3);p.shot=random(.7,1.35);}}
    else {const goalX=560+(p.team==='blue'?-85:85),goalY=330+(p.team==='blue'?p.offset:-p.offset);const d=Math.hypot(goalX-p.x,goalY-p.y);if(d>70){dx=(goalX-p.x)/Math.max(d,1);dy=(goalY-p.y)/Math.max(d,1);}}
    if(Math.random()<dt*.55){dx+=random(-.4,.4);dy+=random(-.4,.4);}const d=Math.hypot(dx,dy);if(d>0)moveActor(p,dx/d*p.speed*dt,dy/d*p.speed*dt);
  }
  function useAbility() {
    if(!active||!player.alive)return;
    if(abilityClock>0){toast('Ability is recharging.');return;}
    if(energy<35){toast('Ability energy is recharging.');return;}
    const h=currentHero(); energy-=35; abilityClock=.65;
    if(h.id==='volt'){
      const angle=Math.atan2(pointer.y-player.y,pointer.x-player.x),start={x:player.x,y:player.y};
      for(let n=0;n<4;n++){const target={x:player.x+Math.cos(angle)*160,y:player.y+Math.sin(angle)*160};addShot(start,target,24,'blue',720,'#ffa7d1',5);}
      moveActor(player,Math.cos(angle)*85,Math.sin(angle)*85);sparks.push({x:player.x,y:player.y,r:70,life:.34,color:'#ff8ed2'});toast('Arc Lunge · dash and strike');
    }else{
      const radius=h.id==='aster'?140:112; sparks.push({x:player.x,y:player.y,r:radius,life:.45,color:h.id==='aster'?'#78eee4':'#bf9cff'});
      for(const e of enemies)if(e.alive&&dist(player,e)<radius)damage(e,h.id==='aster'?27:16,player,h.ability);
      const friends=[player,...allies].filter(a=>a.alive&&dist(player,a)<radius);
      for(const f of friends){if(h.id==='aster'){f.hp=Math.min(f.maxHp,f.hp+22);f.invuln=Math.max(f.invuln,.25);}else f.hp=Math.min(f.maxHp,f.hp+34);}
      toast(h.id==='aster'?'Aegis Wave · nearby squad restored':'Mend Field · squad healed');renderSquad();
    }
    renderUi(true);
  }
  function useTeamup() {
    if(!active||!player.alive)return;
    if(charge<100){toast('Team-up needs '+Math.ceil(100-charge)+' more charge.');return;}
    charge=0;sparks.push({x:560,y:330,r:295,life:.8,color:'#92f6ef'});
    for(const e of enemies)if(e.alive&&dist({x:560,y:330},e)<295)damage(e,56,player,'COMET LINK');
    for(const f of [player,...allies])if(f.alive&&dist({x:560,y:330},f)<295)f.hp=Math.min(f.maxHp,f.hp+30);
    log('Your squad unleashed COMET LINK at the Rift Core.','good');toast('Team-up skill · Comet Link!');renderUi(true);renderSquad();
  }
  function act(dt) {
    if(!active||ended)return;
    timeLeft=Math.max(0,timeLeft-dt); fireClock=Math.max(0,fireClock-dt);abilityClock=Math.max(0,abilityClock-dt);energy=clamp(energy+dt*12,0,100);toastClock-=dt;if(toastClock<=0)$('toast').classList.remove('visible');
    player.invuln=Math.max(0,player.invuln-dt);
    if(player.alive){
      let x=(keys.has('d')||keys.has('arrowright')||touch.has('right')?1:0)-(keys.has('a')||keys.has('arrowleft')||touch.has('left')?1:0);
      let y=(keys.has('s')||keys.has('arrowdown')||touch.has('down')?1:0)-(keys.has('w')||keys.has('arrowup')||touch.has('up')?1:0);
      const len=Math.hypot(x,y);if(len>0)moveActor(player,x/len*player.speed*dt,y/len*player.speed*dt);
      if(pointer.down||touch.has('fire'))shootPlayer();
      const nearAlly=allies.some(a=>a.alive&&dist(player,a)<128);if(nearAlly&&dist(player,{x:560,y:330})<250)charge=clamp(charge+dt*4.5,0,100);
      player.hp=Math.min(player.maxHp,player.hp+dt*.6);
    }else{player.respawn-=dt;if(player.respawn<=0)respawnActor(player);}
    for(const a of allies)aiStep(a,dt);for(const e of enemies)aiStep(e,dt);
    for(const b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.life<=0)continue;const c=cover.find(c=>!c.destroyed&&b.x>c.x&&b.x<c.x+c.w&&b.y>c.y&&b.y<c.y+c.h);if(c){c.hp-=b.damage*1.1;if(c.hp<=0){c.destroyed=true;log('A barrier shattered and opened a new lane.','good');sparks.push({x:c.x+c.w/2,y:c.y+c.h/2,r:55,life:.5,color:'#d9bbff'});}b.life=0;continue;}const pool=b.team==='blue'?[...enemies]:[player,...allies];const victim=pool.find(p=>p.alive&&dist(p,b)<p.radius+b.radius);if(victim){damage(victim,b.damage,b.team==='blue'?player:enemies[0]);b.life=0;}}
    bullets=bullets.filter(b=>b.life>0);
    for(const s of sparks)s.life-=dt;sparks=sparks.filter(s=>s.life>0);
    const blueCount=[player,...allies].filter(p=>p.alive&&dist(p,{x:560,y:330})<142).length, redCount=enemies.filter(p=>p.alive&&dist(p,{x:560,y:330})<142).length;
    if(blueCount>redCount&&blueCount>0)capture=clamp(capture+dt*(2.0+blueCount*.13),0,100);else if(redCount>blueCount&&redCount>0)capture=clamp(capture-dt*(1.8+redCount*.1),0,100);
    if(capture>=100){finish('blue');log('Azure squad captured the Rift Core.','good');}
    if(capture<=0&&redCount>=4&&timeLeft<15){finish('red');}
    if(timeLeft<=0){finish(capture>50?'blue':capture<50?'red':'draw');}
    if(performance.now()-lastUi>140){renderUi(false);lastUi=performance.now();}
  }
  function drawFloor() {
    const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#192c35');g.addColorStop(.43,'#272436');g.addColorStop(1,'#302032');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#10121b';ctx.fillRect(24,22,W-48,H-44);
    ctx.strokeStyle='#ffffff09';ctx.lineWidth=1;for(let x=48;x<W-30;x+=38){ctx.beginPath();ctx.moveTo(x,28);ctx.lineTo(x,H-28);ctx.stroke();}for(let y=32;y<H-26;y+=38){ctx.beginPath();ctx.moveTo(28,y);ctx.lineTo(W-28,y);ctx.stroke();}
    ctx.strokeStyle='#78909a3b';ctx.lineWidth=2;ctx.strokeRect(44,44,W-88,H-88);
    for(let i=0;i<10;i++){const x=80+i*103;ctx.fillStyle=i%2?'#d486ec15':'#72eae515';ctx.beginPath();ctx.arc(x,72+(i%3)*6,2+(i%2),0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#88839c82';ctx.font='800 9px sans-serif';ctx.fillText('HARBOR OF SHARDS  /  SECTOR 04',62,64);ctx.fillText('RIFT CORE · CONTROL ZONE',785,63);
    const pulse=1+Math.sin(performance.now()/450)*.05;ctx.save();ctx.translate(560,330);ctx.scale(pulse,pulse);
    ctx.fillStyle='#141425aa';ctx.beginPath();ctx.arc(0,0,161,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#a28cff48';ctx.lineWidth=2;ctx.setLineDash([7,9]);ctx.beginPath();ctx.arc(0,0,151,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle=capture>=50?'#8ff6ec':'#b290ec';ctx.globalAlpha=.45+Math.sin(performance.now()/300)*.15;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,59,-Math.PI/2,-Math.PI/2+Math.PI*2*capture/100);ctx.stroke();ctx.globalAlpha=1;
    ctx.fillStyle='#a68aff18';ctx.beginPath();ctx.arc(0,0,49,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c8b9ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-16,-8);ctx.lineTo(0,-29);ctx.lineTo(16,-8);ctx.lineTo(12,16);ctx.lineTo(0,27);ctx.lineTo(-12,16);ctx.closePath();ctx.stroke();ctx.fillStyle='#8cf9f1';ctx.beginPath();ctx.arc(0,0,5+Math.sin(performance.now()/180)*1.5,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawCover() {
    for(const c of cover){if(c.destroyed){ctx.fillStyle='#565064';ctx.globalAlpha=.45;ctx.fillRect(c.x,c.y,c.w,c.h);ctx.globalAlpha=1;ctx.strokeStyle='#b6a0cf50';ctx.strokeRect(c.x,c.y,c.w,c.h);continue;}
      ctx.fillStyle='#242531';ctx.fillRect(c.x,c.y,c.w,c.h);ctx.fillStyle='#343444';ctx.fillRect(c.x+4,c.y+4,c.w-8,c.h-8);ctx.strokeStyle=c.accent+'99';ctx.lineWidth=1.5;ctx.strokeRect(c.x+2,c.y+2,c.w-4,c.h-4);ctx.strokeStyle='#ffffff20';ctx.beginPath();ctx.moveTo(c.x+10,c.y+c.h-7);ctx.lineTo(c.x+28,c.y+7);ctx.moveTo(c.x+c.w-10,c.y+9);ctx.lineTo(c.x+c.w-35,c.y+c.h-8);ctx.stroke();
      ctx.fillStyle='#0a0b11';ctx.fillRect(c.x+7,c.y+c.h-5,c.w-14,3);ctx.fillStyle=c.hp<c.max*.35?'#fb6bad':'#83e3dd';ctx.fillRect(c.x+7,c.y+c.h-5,(c.w-14)*c.hp/c.max,3);
    }
  }
  function drawActor(p) {
    if(!p.alive)return;const glow=p.team==='blue'?'#72e9e7':'#fa6c9c';ctx.save();ctx.globalAlpha=p.invuln>0?.55+Math.sin(performance.now()/35)*.3:1;
    ctx.fillStyle='#050610aa';ctx.beginPath();ctx.ellipse(p.x,p.y+10,p.radius+5,p.radius*.6,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=glow+'9c';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,p.radius+3,0,Math.PI*2);ctx.stroke();ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.radius,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#14131f';ctx.font='900 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.mark,p.x,p.y+1);ctx.fillStyle='#f7f2ff';ctx.font='700 9px sans-serif';ctx.fillText(p===player?'YOU':p.name,p.x,p.y-p.radius-11);ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.fillStyle='#0b0b12';ctx.fillRect(p.x-16,p.y-p.radius-7,32,3);ctx.fillStyle=p.team==='blue'?'#83eee1':'#fa75a8';ctx.fillRect(p.x-16,p.y-p.radius-7,32*clamp(p.hp/p.maxHp,0,1),3);ctx.restore();
  }
  function draw() {
    ctx.clearRect(0,0,W,H);drawFloor();drawCover();
    for(const b of bullets){ctx.fillStyle=b.color;ctx.shadowColor=b.color;ctx.shadowBlur=9;ctx.beginPath();ctx.arc(b.x,b.y,b.radius,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
    for(const s of sparks){const alpha=clamp(s.life*2.5,0,1);ctx.globalAlpha=alpha;ctx.strokeStyle=s.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.x,s.y,s.r*(1-s.life*.45),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
    allies.forEach(drawActor);enemies.forEach(drawActor);drawActor(player);
    if(player?.alive){ctx.strokeStyle='#eefcffb0';ctx.lineWidth=1;ctx.beginPath();ctx.arc(pointer.x,pointer.y,8,0,Math.PI*2);ctx.moveTo(pointer.x-13,pointer.y);ctx.lineTo(pointer.x-5,pointer.y);ctx.moveTo(pointer.x+5,pointer.y);ctx.lineTo(pointer.x+13,pointer.y);ctx.moveTo(pointer.x,pointer.y-13);ctx.lineTo(pointer.x,pointer.y-5);ctx.moveTo(pointer.x,pointer.y+5);ctx.lineTo(pointer.x,pointer.y+13);ctx.stroke();}
    ctx.fillStyle='#0b0b12bb';ctx.fillRect(34,H-38,115,22);ctx.fillRect(W-149,H-38,115,22);ctx.strokeStyle='#77f4e766';ctx.strokeRect(34,H-38,115,22);ctx.strokeStyle='#f16a9b66';ctx.strokeRect(W-149,H-38,115,22);ctx.fillStyle='#d7e9e8';ctx.font='800 9px sans-serif';ctx.fillText('SQUAD '+[player,...allies].filter(a=>a.alive).length+' / 6',45,H-23);ctx.fillStyle='#f2d5e0';ctx.fillText('RIVALS '+enemies.filter(a=>a.alive).length+' / 6',W-137,H-23);
  }
  function renderUi(force) {
    const sec=Math.max(0,Math.ceil(timeLeft));$('match-clock').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');$('ally-score').textContent=String(allyScore).padStart(2,'0');$('enemy-score').textContent=String(enemyScore).padStart(2,'0');$('capture-label').textContent=Math.round(capture)+'%';$('capture-fill').style.width=capture+'%';$('ally-progress').textContent=Math.round(capture)+'%';$('enemy-progress').textContent=Math.round(100-capture)+'%';
    $('synergy-meter').textContent=Math.round(charge)+' / 100';$('synergy-fill').style.width=charge+'%';$('synergy-status').textContent=charge>=100?'CHARGED':(active?'BUILDING':'READY');$('teamup-button').disabled=!active||charge<100;$('ability-button').disabled=!active||!player?.alive||abilityClock>0||energy<35;
    $('health-value').textContent=player?Math.max(0,Math.ceil(player.hp))+' / '+player.maxHp:'100 / 100';$('health-fill').style.width=player?clamp(player.hp/player.maxHp*100,0,100)+'%':'100%';$('energy-value').textContent=Math.round(energy);$('energy-fill').style.width=energy+'%';$('ability-label').textContent=currentHero().ability;$('action-tip').textContent=active?(player.alive?'Ability regenerates over time · stay close to allies to charge a Team-Up skill.':'Returning to the arena in '+Math.ceil(player.respawn)+'s'):'Move through the arena and hold the point with your squad.';
    if(force)renderSquad();
  }
  function tick(now) {
    const dt=Math.min(.045,(now-last)/1000);last=now;act(dt);draw();requestAnimationFrame(tick);
  }

  $('hero-list').addEventListener('click',e=>{const btn=e.target.closest('[data-hero]');if(!btn)return;if(active){toast('Choose a kit before deployment.');return;}chosen=btn.dataset.hero;const h=currentHero();player.maxHp=h.hp;player.hp=h.hp;player.speed=h.speed;player.color=h.color;player.mark=h.mark;renderHeroPicker();renderSquad();renderUi(true);draw();});
  $('start-match').addEventListener('click',begin);$('reset-button').addEventListener('click',resetState);$('ability-button').addEventListener('click',useAbility);$('teamup-button').addEventListener('click',useTeamup);
  canvas.addEventListener('pointermove',e=>{pointer=Object.assign(pointer,screenPoint(e));});canvas.addEventListener('pointerdown',e=>{pointer=Object.assign(pointer,screenPoint(e),{down:true});canvas.setPointerCapture(e.pointerId);shootPlayer();});canvas.addEventListener('pointerup',()=>pointer.down=false);canvas.addEventListener('pointercancel',()=>pointer.down=false);canvas.addEventListener('pointerleave',()=>pointer.down=false);
  window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','q','e'].includes(key))e.preventDefault();keys.add(key);if(e.repeat)return;if(key==='q')useAbility();if(key==='e')useTeamup();});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();touch.clear();pointer.down=false;});
  $('touch-pad').querySelectorAll('[data-move]').forEach(btn=>{const dir=btn.dataset.move;const down=e=>{e.preventDefault();touch.add(dir);btn.classList.add('pressed');},up=e=>{e.preventDefault();touch.delete(dir);btn.classList.remove('pressed');};btn.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(evt=>btn.addEventListener(evt,up));});
  $('touch-fire').addEventListener('pointerdown',e=>{e.preventDefault();touch.add('fire');pointer.down=true;});['pointerup','pointercancel','pointerleave'].forEach(evt=>$('touch-fire').addEventListener(evt,()=>{touch.delete('fire');pointer.down=false;}));
  resetState();requestAnimationFrame(tick);
})();
