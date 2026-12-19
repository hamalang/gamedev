(() => {
  'use strict';
  const W = 960, H = 540, CX = 480, CY = 270, ZONE = 82;
  const $ = (id) => document.getElementById(id);
  const canvas = $('arena'), ctx = canvas.getContext('2d'), frame = document.querySelector('.arena-frame');
  const heroData = {
    warden: { name: 'WARDEN', mark: 'W', role: 'TANK', color: '#8dd5c8', hp: 180, shield: 50, speed: 170, damage: 15, ability: 'AEGIS FIELD', icon: '⬟', copy: 'Gain a burst of shield to hold the point.' },
    medic: { name: 'MEDIC', mark: 'M', role: 'SUPPORT', color: '#8fe2a0', hp: 130, shield: 40, speed: 190, damage: 13, ability: 'FIELD PATCH', icon: '✚', copy: 'Restore health to nearby teammates.' },
    ranger: { name: 'RANGER', mark: 'R', role: 'DAMAGE', color: '#f0b57d', hp: 125, shield: 35, speed: 225, damage: 19, ability: 'SLIPSTREAM', icon: '➤', copy: 'Dash toward your aim with brief protection.' }
  };
  const allyNames = ['MEDIC', 'RANGER', 'WARDEN', 'SENTRY', 'PULSE'];
  const rivalNames = ['VOLT', 'BRICK', 'MICA', 'FABLE', 'KODA', 'HEX'];
  const state = {
    phase: 'lobby', hero: 'warden', size: 5, time: 0, remaining: 90, blue: 0, red: 0,
    capture: 0, control: 'UNCLAIMED', scoreTimer: 0, uiTimer: 0, fire: false, ability: 0,
    protect: 0, player: null, allies: [], enemies: [], bullets: [], effects: [],
    keys: Object.create(null), move: Object.create(null), aim: { x: 650, y: 260 },
    kills: 0, respawn: 0, toastTime: 0, lastFrame: 0, seed: 3
  };
  const keys = new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','q','r']);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const rand = (lo,hi) => lo + Math.random()*(hi-lo);
  const live = () => state.phase === 'live';
  function notify(message) {
    $('toast').textContent = message; $('toast').classList.add('visible'); state.toastTime = 1.65;
  }
  function setHero(id) {
    if (!heroData[id] || state.phase !== 'lobby') return;
    state.hero = id;
    document.querySelectorAll('[data-hero]').forEach((button) => {
      const yes = button.dataset.hero === id; button.classList.toggle('selected',yes); button.setAttribute('aria-pressed',String(yes));
    });
    const data = heroData[id];
    $('ability-icon').textContent = data.icon; $('ability-name').textContent = data.ability; $('ability-copy').textContent = data.copy;
    $('hud-hero-mark').textContent = data.mark; $('hud-hero-name').textContent = data.name;
    $('hud-ability-icon').textContent = data.icon; $('hud-ability-name').textContent = data.ability;
    $('button-ability-icon').textContent = data.icon; $('button-ability-name').textContent = data.ability;
    updateHud();
  }
  function setSize(value) {
    if (state.phase !== 'lobby') return;
    state.size = Number(value) === 6 ? 6 : 5;
    document.querySelectorAll('[data-size]').forEach((button) => {
      const yes = Number(button.dataset.size) === state.size; button.classList.toggle('selected',yes); button.setAttribute('aria-pressed',String(yes));
    });
  }
  function newUnit(team, index, isPlayer=false) {
    const hero = isPlayer ? heroData[state.hero] : heroData[team === 'blue' ? ['medic','ranger','warden'][index%3] : ['ranger','warden','medic'][index%3]];
    const side = team === 'blue' ? -1 : 1;
    const point = isPlayer ? {x: 322,y:270} : {x: CX + side*(115+index%3*28), y: CY + (index%2?1:-1)*(50+Math.floor(index/2)*39)};
    return {team,index,name:isPlayer?hero.name:(team==='blue'?allyNames[index%allyNames.length]:rivalNames[index%rivalNames.length]),hero:hero,player:isPlayer,x:point.x,y:point.y,hp:hero.hp,maxHp:hero.hp,shield:hero.shield,maxShield:hero.shield,angle:team==='blue'?0:Math.PI,ammo:30,reserve:120,shot:rand(.2,1),down:false,respawn:0,abilityGlow:0,phase:rand(0,Math.PI*2),strafe:index%2?1:-1};
  }
  function startMatch() {
    if (live()) return;
    state.phase='live';state.time=0;state.remaining=90;state.blue=0;state.red=0;state.capture=0;state.control='UNCLAIMED';state.scoreTimer=0;state.ability=0;state.protect=0;state.kills=0;state.respawn=0;state.bullets=[];state.effects=[];state.fire=false;state.seed++;
    state.player=newUnit('blue',0,true);
    const count=state.size-1;
    state.allies=Array.from({length:count},(_,i)=>newUnit('blue',i,false));
    state.enemies=Array.from({length:state.size},(_,i)=>newUnit('red',i,false));
    $('start-overlay').hidden=true;$('result-overlay').hidden=true;$('header-state').textContent='MATCH IN PROGRESS';
    $('feed').replaceChildren();feed('MATCH','Beaconfall drill started · '+state.size+'v'+state.size+'.');
    feed('OBJECTIVE','Capture the Beacon and hold it to score.');
    updateHud();notify('MATCH LIVE · MOVE TO THE BEACON');
  }
  function returnLobby() {
    state.phase='lobby';state.player=null;state.allies=[];state.enemies=[];state.bullets=[];state.effects=[];state.fire=false;
    $('start-overlay').hidden=false;$('result-overlay').hidden=true;$('header-state').textContent='HERO SELECT';updateHud();
  }
  function finishMatch() {
    if (!live()) return;
    state.phase='result';state.fire=false;
    const won=state.blue>state.red, tied=state.blue===state.red;
    $('result-kicker').textContent=tied?'ROUND DRAW':won?'BEACONFALL · VICTORY':'BEACONFALL · DEFEAT';
    $('result-title').textContent=tied?'MATCH DRAW':won?'POINT SECURED':'POINT LOST';
    $('result-title').style.color=tied?'#f1c46d':won?'#a3e7d1':'#f28a80';
    $('result-copy').textContent=won?'Your crew held the Beacon through the drill.':tied?'Both teams finished on the same local score.':'The Ember Crew controlled more of the Beaconfall drill.';
    $('result-elims').textContent=String(state.kills);$('result-time').textContent=timeText(90-state.remaining);$('result-score').textContent=state.blue+'–'+state.red;
    $('result-overlay').hidden=false;$('header-state').textContent=won?'VICTORY':tied?'DRAW':'DEFEAT';feed('ROUND',tied?'Drill ended in a draw.':won?'Horizon Crew secured the point.':'Ember Crew secured the point.');updateHud();
  }
  function timeText(seconds) { const n=Math.max(0,Math.ceil(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'); }
  function feed(tag,text) {
    const row=document.createElement('p'),i=document.createElement('i'),span=document.createElement('span');
    i.textContent=tag==='YOU'?'✦':String($('feed').children.length+1).padStart(2,'0');span.textContent=text;row.append(i,span);$('feed').prepend(row);while($('feed').children.length>5)$('feed').lastElementChild.remove();
  }
  function useAbility() {
    if (!live()||state.ability>0||!state.player||state.player.down) return;
    const p=state.player, hero=heroData[state.hero];
    if(state.hero==='warden'){p.shield=Math.min(p.maxShield+80,p.shield+80);p.maxShield=Math.max(p.maxShield,130);p.abilityGlow=.8;notify('AEGIS FIELD · SHIELDS REINFORCED');}
    else if(state.hero==='medic'){let healed=0;for(const u of [p,...state.allies])if(!u.down&&dist(u,p)<190){const before=u.hp;u.hp=Math.min(u.maxHp,u.hp+42);healed+=u.hp-before;}state.effects.push({x:p.x,y:p.y,r:10,t:0,d:.7,color:'#8ce0a0'});notify(healed?'FIELD PATCH · SQUAD RESTORED':'FIELD PATCH · NO ALLIES IN RANGE');}
    else {const dx=state.aim.x-p.x,dy=state.aim.y-p.y,len=Math.hypot(dx,dy)||1;p.x=clamp(p.x+dx/len*135,20,W-20);p.y=clamp(p.y+dy/len*135,20,H-20);state.protect=1.1;state.effects.push({x:p.x,y:p.y,r:8,t:0,d:.55,color:'#efb779'});notify('SLIPSTREAM · DASH COMPLETE');}
    state.ability=13;updateHud();
  }
  function reload() { const p=state.player;if(!live()||!p||p.down||p.ammo>=30||p.reserve<=0)return;const n=Math.min(30-p.ammo,p.reserve);p.ammo+=n;p.reserve-=n;notify('RELOADED · '+n+' ROUNDS');updateHud(); }
  function shoot(unit,target) {
    if(unit.down)return;
    const dx=target.x-unit.x,dy=target.y-unit.y,len=Math.hypot(dx,dy)||1;
    const accuracy=unit.player?.035:.13,angle=Math.atan2(dy,dx)+rand(-accuracy,accuracy);
    const speed=unit.player?590:365,damage=unit.player?heroData[state.hero].damage:rand(5.5,8.5);
    state.bullets.push({x:unit.x+Math.cos(angle)*16,y:unit.y+Math.sin(angle)*16,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,team:unit.team,damage,life:1.5,owner:unit});
    unit.angle=angle;state.effects.push({x:unit.x+Math.cos(angle)*17,y:unit.y+Math.sin(angle)*17,r:2,t:0,d:.08,color:unit.team==='blue'?'#b5fff0':'#ffc5a2'});
  }
  function nearest(from,list,range=Infinity) {let result=null,best=range;for(const u of list){if(!u||u.down)continue;const d=dist(from,u);if(d<best){result=u;best=d;}}return result;}
  function hit(target,damage,team) {
    if(target.down||(target.player&&state.protect>0))return;
    const absorbed=Math.min(target.shield,damage);target.shield-=absorbed;target.hp-=damage-absorbed;
    if(target.player){$('arena').classList.add('hurt');window.setTimeout(()=>$('arena').classList.remove('hurt'),90);}
    if(target.hp<=0){target.hp=0;target.down=true;
      if(target.player){target.respawn=4.5;state.respawn=4.5;feed('YOU','Knocked down · returning to the Beacon.');notify('KNOCKED OUT · RESPAWNING');}
      else if(target.team==='red'){if(team==='blue'){state.kills++;if(target.owner?.player){} }feed(team==='blue'?'YOU':'RIVAL',''+target.name+' eliminated.');}
      else feed('SQUAD',target.name+' is down.');
    }
  }
  function updateUnits(dt) {
    const p=state.player;if(!p)return;
    const everybody=[p,...state.allies,...state.enemies];
    for(const u of everybody){if(u.down){if(u.player){u.respawn=Math.max(0,u.respawn-dt);state.respawn=u.respawn;if(u.respawn<=0){u.down=false;u.hp=u.maxHp;u.shield=u.maxShield;u.x=322;u.y=270;u.ammo=Math.max(15,u.ammo);feed('YOU','Back in the fight.');}}continue;}u.shot=Math.max(0,u.shot-dt);u.abilityGlow=Math.max(0,u.abilityGlow-dt);}
    if(!p.down){let dx=(state.keys.d||state.keys.arrowright||state.move.right?1:0)-(state.keys.a||state.keys.arrowleft||state.move.left?1:0);let dy=(state.keys.s||state.keys.arrowdown||state.move.down?1:0)-(state.keys.w||state.keys.arrowup||state.move.up?1:0);const len=Math.hypot(dx,dy)||1;if(dx||dy){dx/=len;dy/=len;}p.x=clamp(p.x+dx*heroData[state.hero].speed*dt,18,W-18);p.y=clamp(p.y+dy*heroData[state.hero].speed*dt,18,H-18);p.angle=Math.atan2(state.aim.y-p.y,state.aim.x-p.x);if((state.fire||state.keys[' '])&&p.shot<=0){if(p.ammo>0){shoot(p,state.aim);p.ammo--;p.shot=.14;}else{p.shot=.5;notify('OUT OF AMMO · PRESS R');}}}
    for(const ally of state.allies){if(ally.down)continue;ally.phase+=dt*(ally.index%2?1:-1);const desired={x:CX+Math.cos(ally.phase)*58,y:CY+Math.sin(ally.phase)*46};const d=dist(ally,desired);if(d>13){ally.x+=(desired.x-ally.x)/d*Math.min(92*dt,d);ally.y+=(desired.y-ally.y)/d*Math.min(92*dt,d);}const target=nearest(ally,state.enemies,320);if(target){ally.angle=Math.atan2(target.y-ally.y,target.x-ally.x);if(ally.shot<=0){shoot(ally,target);ally.shot=rand(.75,1.2);}}}
    for(const enemy of state.enemies){if(enemy.down)continue;const candidates=[p,...state.allies].filter(u=>!u.down);let target=nearest(enemy,candidates,380);const d=target?dist(enemy,target):Infinity;
      if(!target||d>190){const angle=Math.atan2(CY-enemy.y,CX-enemy.x);enemy.x+=Math.cos(angle)*72*dt;enemy.y+=Math.sin(angle)*72*dt;}
      else if(d>95){const angle=Math.atan2(target.y-enemy.y,target.x-enemy.x);enemy.x+=Math.cos(angle)*35*dt;enemy.y+=Math.sin(angle)*35*dt;}
      else{enemy.x+=Math.cos(enemy.angle+Math.PI/2)*enemy.strafe*23*dt;enemy.y+=Math.sin(enemy.angle+Math.PI/2)*enemy.strafe*23*dt;}
      enemy.x=clamp(enemy.x,18,W-18);enemy.y=clamp(enemy.y,18,H-18);
      if(target&&d<310&&enemy.shot<=0){shoot(enemy,target);enemy.shot=rand(.9,1.4);}
    }
  }
  function updateBullets(dt){for(let i=state.bullets.length-1;i>=0;i--){const b=state.bullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;const targets=b.team==='blue'?state.enemies:[state.player,...state.allies];const t=nearest(b,targets,14);if(t){hit(t,b.damage,b.team);state.bullets.splice(i,1);state.effects.push({x:b.x,y:b.y,r:3,t:0,d:.15,color:b.team==='blue'?'#a5f5e4':'#ff9988'});}else if(b.life<=0||b.x<0||b.x>W||b.y<0||b.y>H)state.bullets.splice(i,1);}}
  function updateObjective(dt){const units=[state.player,...state.allies,...state.enemies];let blue=0,red=0;for(const u of units){if(!u||u.down||dist(u,{x:CX,y:CY})>ZONE)continue;if(u.team==='blue')blue++;else red++;}const old=state.control;if(blue>red)state.capture=clamp(state.capture+dt*20,-100,100);else if(red>blue)state.capture=clamp(state.capture-dt*20,-100,100);state.control=state.capture>=100?'HORIZON CONTROL':state.capture<=-100?'EMBER CONTROL':'CONTESTED';if(state.capture>-90&&state.capture<90&&Math.abs(state.capture)<3)state.control=blue||red?'CONTESTED':'UNCLAIMED';if(old!==state.control&&state.control!=='CONTESTED'&&state.control!=='UNCLAIMED')feed('OBJECTIVE',state.control+' established.');if(Math.abs(state.capture)>=100){state.scoreTimer+=dt;if(state.scoreTimer>=.5){const n=Math.floor(state.scoreTimer/.5);state.scoreTimer-=n*.5;if(state.capture>0)state.blue=Math.min(50,state.blue+n);else state.red=Math.min(50,state.red+n);}}else state.scoreTimer=0;if(state.blue>=50||state.red>=50||state.remaining<=0)finishMatch();}
  function update(dt){if(state.phase!=='live')return;state.time+=dt;state.remaining=Math.max(0,90-state.time);state.ability=Math.max(0,state.ability-dt);state.protect=Math.max(0,state.protect-dt);if(state.toastTime>0&&(state.toastTime-=dt)<=0)$('toast').classList.remove('visible');updateUnits(dt);updateBullets(dt);updateObjective(dt);for(const e of state.effects)e.t+=dt;state.effects=state.effects.filter(e=>e.t<e.d);if(state.time-state.uiTimer>.1){state.uiTimer=state.time;updateHud();}}
  function updateHud(){const p=state.player,d=heroData[state.hero];$('blue-score').textContent=String(state.blue).padStart(2,'0');$('red-score').textContent=String(state.red).padStart(2,'0');$('timer').textContent=p&&state.phase!=='lobby'?timeText(state.remaining):'01:30';$('objective-label').textContent=state.phase==='lobby'?'BEACON STATUS':'CONTROL PROGRESS';$('objective-text').textContent=state.phase==='lobby'?'UNCLAIMED':state.control;$('objective-icon').textContent=state.phase==='live'?(state.control==='HORIZON CONTROL'?'◉':state.control==='EMBER CONTROL'?'⊗':'◎'):'◎';$('hp-value').textContent=p?String(Math.ceil(p.hp))+'/'+p.maxHp:String(d.hp);$('hp-bar').style.width=p?clamp(p.hp/p.maxHp*100,0,100)+'%':'100%';$('shield-bar').style.width=p?clamp(p.shield/Math.max(p.maxShield,1)*100,0,100)+'%':'100%';$('elim-count').textContent=state.kills;const abilityText=state.ability>0?Math.ceil(state.ability)+'S':d.ability;$('button-ability-name').textContent=abilityText;$('hud-ability-name').textContent=abilityText;$('ability-button').disabled=state.ability>0||!live()||!!p?.down;$('squad-list').innerHTML=(p?[p,...state.allies]:[newUnitPreview('blue',0),newUnitPreview('blue',1),newUnitPreview('blue',2)]).map(u=>'<div class="squad-row"><span class="squad-mark '+(u.hero.mark==='M'?'green':u.hero.mark==='R'?'gold':'')+'">'+u.hero.mark+'</span><span><b>'+u.name+'</b><small>'+(u.player?'YOU · '+u.hero.role:u.down?'DOWN · BOT':u.hero.role+' · BOT')+'</small></span><i><u style="width:'+clamp(u.hp/u.maxHp*100,0,100)+'%"></u></i></div>').join('');}
  function newUnitPreview(team,index){const h=heroData[['medic','ranger','warden'][index%3]];return{name:allyNames[index],hero:h,hp:h.hp,maxHp:h.hp,down:false};}
  function drawMap(){const grad=ctx.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#456a63');grad.addColorStop(.48,'#6a8069');grad.addColorStop(1,'#395a5d');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
    // A compact, original outpost map with pale paths and garden courtyards.
    ctx.fillStyle='#a3a17c';ctx.beginPath();ctx.moveTo(0,218);ctx.bezierCurveTo(180,168,254,216,365,247);ctx.bezierCurveTo(475,280,585,223,960,260);ctx.lineTo(960,328);ctx.bezierCurveTo(650,304,520,356,365,315);ctx.bezierCurveTo(220,279,115,300,0,335);ctx.closePath();ctx.fill();ctx.fillStyle='#817e68';ctx.beginPath();ctx.moveTo(0,245);ctx.bezierCurveTo(190,199,258,244,365,274);ctx.bezierCurveTo(500,309,580,253,960,287);ctx.lineWidth=25;ctx.strokeStyle='#817e68';ctx.stroke();
    for(let i=0;i<15;i++){const x=(i*173+41)%920+20,y=(i*109+37)%490+20;ctx.fillStyle=i%2?'#5d735d':'#789071';ctx.beginPath();ctx.ellipse(x,y,35+i%4*7,23+i%3*8,(i%5)*.4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#8b9b78';ctx.beginPath();ctx.arc(x-6,y-4,5,0,Math.PI*2);ctx.fill();}
    const buildings=[[88,75,116,54],[239,83,91,72],[661,66,132,62],[812,103,81,58],[108,390,130,61],[322,397,96,59],[642,387,130,65],[802,372,88,68],[386,117,100,56],[491,372,92,54]];for(let i=0;i<buildings.length;i++){const[x,y,w,h]=buildings[i];ctx.fillStyle='#273f41aa';ctx.fillRect(x+5,y+7,w,h);ctx.fillStyle=i%2?'#b2b69c':'#c3b49a';ctx.fillRect(x,y,w,h);ctx.fillStyle='#748d83';ctx.fillRect(x+11,y+9,w-22,h-18);ctx.fillStyle='#d1cfb2';ctx.fillRect(x+w/2-9,y+h-17,18,17);ctx.strokeStyle='#e6e1c455';ctx.lineWidth=2;ctx.strokeRect(x+4,y+4,w-8,h-8);}
    // low walls and lane markings
    ctx.strokeStyle='#d5d1a6';ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.arc(CX,CY,ZONE+14,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#12222a88';ctx.fillRect(0,0,W,34);ctx.fillStyle='#e6eee0';ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText('MERIDIAN OUTPOST  /  BEACON SECTOR',CX,21);ctx.textAlign='start';}
  function drawObjective(){ctx.save();ctx.beginPath();ctx.arc(CX,CY,ZONE,0,Math.PI*2);ctx.fillStyle=state.capture>=100?'#58c4e833':state.capture<=-100?'#ee746633':'#e8d27720';ctx.fill();ctx.strokeStyle=state.capture>=100?'#70d6ef':state.capture<=-100?'#f17e74':'#f0d37e';ctx.lineWidth=4;ctx.beginPath();ctx.arc(CX,CY,ZONE,0,Math.PI*2);ctx.stroke();ctx.setLineDash([5,5]);ctx.lineWidth=1;ctx.beginPath();ctx.arc(CX,CY,ZONE+9,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#15262b';ctx.beginPath();ctx.arc(CX,CY,27,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#edcf7a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(CX,CY,18,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#edcf7a';ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('◎',CX,CY+1);ctx.textBaseline='alphabetic';ctx.font='bold 9px ui-monospace,monospace';ctx.fillStyle='#fff';ctx.fillText(state.control,CX,CY+ZONE+20);if(Math.abs(state.capture)<100){ctx.fillStyle='#23343a';ctx.fillRect(CX-42,CY-ZONE-17,84,5);ctx.fillStyle=state.capture>=0?'#70c9ef':'#ef8074';const width=Math.abs(state.capture)*.42;ctx.fillRect(state.capture>=0?CX-42:CX-width/2,CY-ZONE-17,width,5);}ctx.restore();}
  function drawUnit(u){if(!u||u.down)return;const hero=u.hero,color=u.team==='blue'?hero.color:'#ed8279',r=u.player?13:10;ctx.save();ctx.translate(u.x,u.y);if(u.player&&state.protect>0){ctx.beginPath();ctx.arc(0,0,r+12,0,Math.PI*2);ctx.strokeStyle='#f1bc78';ctx.lineWidth=3;ctx.stroke();}if(u.abilityGlow>0){ctx.beginPath();ctx.arc(0,0,r+10,0,Math.PI*2);ctx.strokeStyle='#8eddfa';ctx.lineWidth=3;ctx.stroke();}ctx.rotate(u.angle||0);ctx.fillStyle='#142126';ctx.beginPath();ctx.ellipse(0,3,r+3,r+2,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#263137';ctx.fillRect(0,-3,r+13,6);ctx.fillStyle='#e8dec9';ctx.beginPath();ctx.arc(2,-4,3,0,Math.PI*2);ctx.fill();ctx.restore();ctx.textAlign='center';ctx.font='bold 8px ui-monospace,monospace';ctx.fillStyle='#f4f4e9';ctx.fillText(u.name,u.x,u.y-r-8);ctx.fillStyle='#1a292a';ctx.fillRect(u.x-14,u.y+r+4,28,3);ctx.fillStyle=u.team==='blue'?'#83d6ba':'#ec837b';ctx.fillRect(u.x-14,u.y+r+4,28*clamp(u.hp/u.maxHp,0,1),3);ctx.textAlign='start';}
  function render(){const rect=frame.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}ctx.setTransform(w/W,0,0,h/H,0,0);ctx.clearRect(0,0,W,H);drawMap();drawObjective();for(const b of state.bullets){ctx.strokeStyle=b.team==='blue'?'#c8fff0':'#ff998c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x-b.vx*.024,b.y-b.vy*.024);ctx.lineTo(b.x,b.y);ctx.stroke();}if(state.phase==='live'||state.phase==='result'){state.allies.forEach(drawUnit);state.enemies.forEach(drawUnit);if(state.player&&!state.player.down)drawUnit(state.player);for(const e of state.effects){const t=e.t/e.d,r=e.r+t*36;ctx.beginPath();ctx.arc(e.x,e.y,r,0,Math.PI*2);ctx.strokeStyle=e.color;ctx.globalAlpha=1-t;ctx.lineWidth=3;ctx.stroke();ctx.globalAlpha=1;}if(state.phase==='live'){ctx.strokeStyle='#fff6d8';ctx.lineWidth=1;ctx.beginPath();ctx.arc(state.aim.x,state.aim.y,7,0,Math.PI*2);ctx.moveTo(state.aim.x-11,state.aim.y);ctx.lineTo(state.aim.x-5,state.aim.y);ctx.moveTo(state.aim.x+5,state.aim.y);ctx.lineTo(state.aim.x+11,state.aim.y);ctx.stroke();if(state.player?.down){ctx.fillStyle='#16232ccc';ctx.fillRect(CX-90,CY-28,180,56);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 12px ui-monospace,monospace';ctx.fillText('RESPAWN IN '+state.respawn.toFixed(1),CX,CY+4);ctx.textAlign='start';}}}ctx.strokeStyle='#13232a';ctx.lineWidth=2;ctx.strokeRect(1,1,W-2,H-2);}
  function aimPoint(e){const r=canvas.getBoundingClientRect();state.aim={x:clamp((e.clientX-r.left)/r.width*W,0,W),y:clamp((e.clientY-r.top)/r.height*H,0,H)};}
  function bind(){document.querySelectorAll('[data-hero]').forEach(b=>b.addEventListener('click',()=>setHero(b.dataset.hero)));document.querySelectorAll('[data-size]').forEach(b=>b.addEventListener('click',()=>setSize(b.dataset.size)));$('deploy-button').addEventListener('click',startMatch);$('overlay-deploy').addEventListener('click',startMatch);$('return-button').addEventListener('click',returnLobby);$('ability-button').addEventListener('click',useAbility);$('fire-button').addEventListener('pointerdown',e=>{e.preventDefault();state.fire=true;});['pointerup','pointercancel','pointerleave'].forEach(k=>$('fire-button').addEventListener(k,()=>state.fire=false));document.querySelectorAll('[data-move]').forEach(b=>{const d=b.dataset.move;const down=e=>{e.preventDefault();state.move[d]=true;b.classList.add('pressed');};const up=()=>{state.move[d]=false;b.classList.remove('pressed');};b.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(k=>b.addEventListener(k,up));});canvas.addEventListener('pointerdown',e=>{if(!live())return;aimPoint(e);if(e.pointerType==='mouse'||e.button===0)state.fire=true;try{canvas.setPointerCapture(e.pointerId);}catch(_){}});canvas.addEventListener('pointermove',e=>{if(live())aimPoint(e);});['pointerup','pointercancel','pointerleave'].forEach(k=>canvas.addEventListener(k,()=>state.fire=false));window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(keys.has(k)&&!(e.target instanceof Element&&e.target.closest('input,textarea,select'))){e.preventDefault();state.keys[k]=true;if(k==='q')useAbility();if(k==='r')reload();}});window.addEventListener('keyup',e=>{state.keys[e.key.toLowerCase()]=false;});window.addEventListener('blur',()=>{state.keys=Object.create(null);state.move=Object.create(null);state.fire=false;});}
  function loop(now){if(!state.lastFrame)state.lastFrame=now;const dt=Math.min(.05,(now-state.lastFrame)/1000);state.lastFrame=now;update(dt);render();requestAnimationFrame(loop);}
  setHero('warden');bind();updateHud();requestAnimationFrame(loop);
})();
