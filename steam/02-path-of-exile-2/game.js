(function () {
  'use strict';
  var canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height, KEY = 'ashen-reach-character-v1';
  var skills = [
    {id:'ember',name:'Ember Lance',key:'1',symbol:'ᛟ',hue:'#df8a55',cost:12,desc:'A fast burning projectile',damage:34,speed:540},
    {id:'arc',name:'Storm Arc',key:'2',symbol:'ϟ',hue:'#83b7cf',cost:18,desc:'A chain lightning strike',damage:29,speed:630},
    {id:'frost',name:'Frost Orb',key:'3',symbol:'❄',hue:'#8fc4d5',cost:16,desc:'A slowing ice burst',damage:25,speed:365}
  ];
  var supports = [
    {id:'pierce',name:'Pierce',detail:'+1 target',symbol:'⟶'},
    {id:'ignite',name:'Ignite',detail:'Burn over time',symbol:'♨'},
    {id:'chill',name:'Hypothermia',detail:'Stronger chill',symbol:'❄'}
  ];
  var passives = [{id:'force',name:'Force',detail:'+12% damage'},{id:'vitality',name:'Vitality',detail:'+20 life'},{id:'focus',name:'Focus',detail:'+15% mana'}];
  function fresh(){return {level:1,xp:0,passivePoints:0,passives:[0,0,0],kills:0,selected:'ember',support:'pierce',gear:{tier:0,name:"Wayfarer's Staff",rarity:'COMMON',damage:0,life:0}};}
  var saved=fresh(); try { var raw=JSON.parse(localStorage.getItem(KEY)); if(raw&&raw.passives&&raw.gear)saved=Object.assign(fresh(),raw); } catch(e){}
  var player={x:W/2,y:H/2,hp:0,mana:100,inv:0,dashCd:0,fx:1,fy:0};
  var enemies=[],shots=[],hostile=[],effects=[],drops=[],keys={};
  var running=false,bossSpawned=false,bossDefeated=false,kills=0,spawnClock=1,elapsed=0,toastTimer=0,last=0,flash=0,mouse={x:W*.7,y:H/2};
  function maxLife(){return 100+saved.passives[1]*20+saved.gear.life;}
  function maxMana(){return 100+saved.passives[2]*15;}
  function bonus(){return 1+saved.passives[0]*.12+saved.gear.damage/100;}
  player.hp=maxLife();
  function save(){try{localStorage.setItem(KEY,JSON.stringify(saved));document.getElementById('save-state').textContent='SAVED LOCALLY';}catch(e){}}
  function log(text,cls){var li=document.createElement('li');li.textContent=text;if(cls)li.className=cls;var list=document.getElementById('combat-log');list.prepend(li);while(list.children.length>4)list.lastChild.remove();}
  function toast(text){var box=document.getElementById('arena-toast');box.textContent=text;box.classList.add('show');toastTimer=2;}
  function xpGoal(){return 100+(saved.level-1)*45;}
  function ui(){
    document.getElementById('life-label').textContent=Math.ceil(player.hp)+' / '+maxLife();document.getElementById('life-fill').style.width=Math.max(0,player.hp/maxLife()*100)+'%';
    document.getElementById('mana-label').textContent=Math.floor(player.mana)+' / '+maxMana();document.getElementById('mana-fill').style.width=Math.max(0,player.mana/maxMana()*100)+'%';
    document.getElementById('xp-label').textContent=saved.xp+' / '+xpGoal();document.getElementById('xp-fill').style.width=(saved.xp/xpGoal()*100)+'%';document.getElementById('level-label').textContent='LEVEL '+saved.level;document.getElementById('passive-points').textContent=saved.passivePoints+' POINT'+(saved.passivePoints===1?'':'S');
    var host=document.getElementById('skill-list');host.replaceChildren();skills.forEach(function(s){var b=document.createElement('button');b.className='skill-card'+(saved.selected===s.id?' selected':'');b.type='button';b.dataset.skill=s.id;b.innerHTML='<span class="skill-gem" style="color:'+s.hue+'">'+s.symbol+'</span><span class="skill-copy"><b>'+s.name+'</b><small>'+s.desc+'</small></span><span class="skill-cost">'+s.cost+' mana</span>';b.onclick=function(){saved.selected=s.id;save();ui();toast(s.name+' selected');};host.appendChild(b);});
    host=document.getElementById('support-list');host.replaceChildren();supports.forEach(function(s){var b=document.createElement('button');b.className='support-card'+(saved.support===s.id?' selected':'');b.type='button';b.dataset.support=s.id;b.innerHTML='<b>'+s.symbol+' '+s.name+'</b><small>'+s.detail+'</small>';b.onclick=function(){saved.support=s.id;save();ui();log(s.name+' support linked.','gold');};host.appendChild(b);});
    host=document.getElementById('passive-row');host.replaceChildren();passives.forEach(function(p,i){var b=document.createElement('button');b.className='passive-node'+(saved.passives[i]?' active':'');b.type='button';b.disabled=saved.passivePoints<1;b.innerHTML='<b>'+p.name+(saved.passives[i]?' ✓':'')+'</b><small>'+p.detail+'</small>';b.onclick=function(){allocate(i);};host.appendChild(b);});
    document.getElementById('gear-name').textContent=saved.gear.name;document.getElementById('gear-rarity').textContent=saved.gear.rarity;document.getElementById('gear-stats').textContent='+'+saved.gear.damage+'% spell damage · +'+saved.gear.life+' life';
    document.getElementById('quest-state').textContent=bossDefeated?'CAUSEWAY SECURED':bossSpawned?'THE WARDEN AWAKENS':'ROAD TO THE WARDEN';document.getElementById('quest-progress').textContent=bossDefeated?'Corruption repelled · return to camp':bossSpawned?'Defeat the Corrupted Warden':'Slay the corrupted · '+Math.min(kills,8)+' / 8';document.getElementById('boss-banner').classList.toggle('hidden',!bossSpawned||bossDefeated);
  }
  function award(amount){saved.xp+=amount;while(saved.xp>=xpGoal()){saved.xp-=xpGoal();saved.level++;saved.passivePoints++;player.hp=Math.min(maxLife(),player.hp+25);player.mana=Math.min(maxMana(),player.mana+30);log('Level '+saved.level+'! A passive point is ready.','gold');toast('LEVEL '+saved.level+' · PASSIVE POINT GAINED');}save();ui();}
  function allocate(i){if(saved.passivePoints<1)return;saved.passivePoints--;saved.passives[i]++;save();ui();log(passives[i].name+' passive allocated.','gold');}
  function start(){running=true;document.getElementById('start-overlay').classList.add('hidden');document.getElementById('arena-hint').textContent='WASD move · Click attack · Space dodge · 1/2/3 select skill';log('You enter the corrupted causeway.','gold');spawn();spawn();last=performance.now();}
  function spawn(){if(bossSpawned||bossDefeated||kills>=8)return;var side=Math.floor(Math.random()*4),x=side===0?-20:side===1?W+20:Math.random()*W,y=side===2?-20:side===3?H+20:100+Math.random()*(H-180),ranged=Math.random()<.3;enemies.push({x:x,y:y,r:ranged?14:17,hp:ranged?48:62,max:ranged?48:62,speed:ranged?53:69,type:ranged?'spitter':'cultist',attack:.8+Math.random(),wind:0,burn:0,chill:0,flash:0,alive:true});}
  function boss(){if(bossSpawned)return;bossSpawned=true;enemies=enemies.filter(function(e){return e.alive;});enemies.push({x:W*.72,y:H*.45,r:42,hp:1120,max:1120,speed:44,type:'boss',attack:1.2,wind:0,burn:0,chill:0,flash:0,alive:true,phase:0});log('The Corrupted Warden emerges from the ash.','danger');toast('THE CORRUPTED WARDEN');ui();}
  function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
  function aim(){var dx=mouse.x-player.x,dy=mouse.y-player.y,d=Math.hypot(dx,dy)||1;player.fx=dx/d;player.fy=dy/d;return Math.atan2(dy,dx);}
  function cast(){if(!running||player.hp<=0)return;var skill=skills.find(function(s){return s.id===saved.selected;});if(player.mana<skill.cost){toast('Not enough mana');return;}player.mana-=skill.cost;var a=aim(),power=skill.damage*bonus();effects.push({kind:'cast',x:player.x,y:player.y,t:.25,max:.25,color:skill.hue});if(skill.id==='arc'){var pool=enemies.filter(function(e){return e.alive;}).sort(function(a,b){return dist(player,a)-dist(player,b);}),hit=0;pool.slice(0,saved.support==='pierce'?3:2).forEach(function(e){if(dist(player,e)<360){damage(e,power*(hit?.72:1));effects.push({kind:'lightning',x:player.x,y:player.y,tx:e.x,ty:e.y,t:.16,max:.16,color:skill.hue});hit++;}});if(!hit)shot(skill,a,power);}else shot(skill,a,power);ui();}
  function shot(skill,a,power){shots.push({x:player.x+Math.cos(a)*20,y:player.y+Math.sin(a)*20,vx:Math.cos(a)*skill.speed,vy:Math.sin(a)*skill.speed,r:skill.id==='frost'?10:6,damage:power,color:skill.hue,support:saved.support,life:skill.id==='frost'?1.7:1.3,kind:skill.id});}
  function damage(e,amount){if(!e.alive)return;e.hp-=amount;e.flash=.12;effects.push({kind:'hit',x:e.x,y:e.y,t:.2,max:.2,color:e.type==='boss'?'#f2ba68':'#eac49a'});if(saved.support==='ignite')e.burn=Math.max(e.burn,2);if(saved.support==='chill')e.chill=Math.max(e.chill,1.8);if(e.hp<=0)kill(e);if(e.type==='boss'){document.getElementById('boss-health-fill').style.width=Math.max(0,e.hp/e.max*100)+'%';document.getElementById('boss-health-label').textContent=Math.ceil(Math.max(0,e.hp)/e.max*100)+'%';}}
  function kill(e){if(!e.alive)return;e.alive=false;if(e.type==='boss'){bossDefeated=true;log('The Warden falls. The causeway is quiet—for now.','gold');toast('WARDEN DEFEATED · CORRUPTION REPELLED');award(100);drop(true);ui();return;}kills++;saved.kills++;award(24);effects.push({kind:'burst',x:e.x,y:e.y,t:.48,max:.48,color:'#bd664b'});if(saved.kills%3===0)drop(false);log(e.type==='spitter'?'Ash spitter banished.':'Corrupted cultist slain.');if(kills>=8)boss();else if(enemies.filter(function(x){return x.alive&&x.type!=='boss';}).length<4)spawn();ui();}
  function drop(rare){var tier=Math.min(4,saved.gear.tier+1),names=['Ashen Focus','Runed Wand','Stormglass Rod','Sovereign Sceptre'],power=6+tier*5+Math.floor(Math.random()*4),item={tier:tier,name:names[Math.min(names.length-1,tier-1)]||'Ancient Sceptre',rarity:rare||tier>2?'RARE':tier>1?'MAGIC':'COMMON',damage:power,life:tier>2?8:0};drops.push({x:rare?W/2:W*.5+Math.random()*80-40,y:rare?H/2:H*.5+Math.random()*60-30,item:item,r:13,t:20});log(item.rarity.toLowerCase()+' equipment dropped. Move close to claim it.','gold');toast('EQUIPMENT DROPPED');}
  function loot(d){if(d.item.tier<=saved.gear.tier){drops=drops.filter(function(x){return x!==d;});toast('This item is no stronger than your gear');return;}saved.gear=d.item;drops=drops.filter(function(x){return x!==d;});save();ui();log('Equipped '+d.item.name+' · +'+d.item.damage+'% spell damage','gold');toast(d.item.rarity+' ITEM EQUIPPED');}
  function dash(){if(!running||player.dashCd>0)return;var dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);if(!dx&&!dy){dx=player.fx;dy=player.fy;}var m=Math.hypot(dx,dy)||1;player.x=Math.max(30,Math.min(W-30,player.x+dx/m*82));player.y=Math.max(55,Math.min(H-34,player.y+dy/m*82));player.inv=.32;player.dashCd=2.4;effects.push({kind:'dash',x:player.x,y:player.y,t:.3,max:.3,color:'#dfbd80'});}
  function hurt(n){if(player.inv>0)return;player.hp=Math.max(0,player.hp-n);player.inv=.42;flash=.25;ui();if(player.hp<=0){player.hp=maxLife()*.72;player.x=W/2;player.y=H/2;player.inv=1.2;log('You are restored at the edge of the causeway.','danger');toast('THE CORRUPTION CLAIMS YOU · TRY AGAIN');}}
  function update(dt){
    elapsed+=dt;
    if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)document.getElementById('arena-toast').classList.remove('show');}
    if(!running)return;
    player.inv=Math.max(0,player.inv-dt);player.dashCd=Math.max(0,player.dashCd-dt);player.mana=Math.min(maxMana(),player.mana+10*dt);flash=Math.max(0,flash-dt);
    var mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0), my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0), m=Math.hypot(mx,my)||1;
    if(mx||my){player.x+=mx/m*190*dt;player.y+=my/m*190*dt;}
    player.x=Math.max(24,Math.min(W-24,player.x));player.y=Math.max(44,Math.min(H-24,player.y));
    if(!bossSpawned&&!bossDefeated&&kills<8){spawnClock-=dt;if(spawnClock<=0&&enemies.filter(function(e){return e.alive&&e.type!=='boss';}).length<5){spawn();spawnClock=2.15;}}
    enemies.forEach(function(e){
      if(!e.alive)return;
      e.flash=Math.max(0,e.flash-dt);e.burn=Math.max(0,e.burn-dt);e.chill=Math.max(0,e.chill-dt);
      var d=dist(player,e),speed=e.speed*(e.chill>0?.58:1);
      if(e.burn>0&&Math.floor((e.burn+dt)*5)>Math.floor(e.burn*5)){e.hp-=5;if(e.hp<=0){kill(e);return;}}
      if(e.type==='spitter'){
        if(d>220){e.x+=(player.x-e.x)/Math.max(d,1)*speed*dt;e.y+=(player.y-e.y)/Math.max(d,1)*speed*dt;}
        else if(d<150){e.x+=(e.x-player.x)/Math.max(d,1)*speed*.6*dt;e.y+=(e.y-player.y)/Math.max(d,1)*speed*.6*dt;}
        e.attack-=dt;if(e.attack<0&&d<330){e.wind=.5;e.attack=2.3;}
        if(e.wind>0){e.wind-=dt;if(e.wind<=0)hostile.push({x:e.x,y:e.y,vx:(player.x-e.x)/Math.max(d,1)*210,vy:(player.y-e.y)/Math.max(d,1)*210,r:6,damage:8,life:2});}
      } else {
        if(d>e.r+27){e.x+=(player.x-e.x)/Math.max(d,1)*speed*dt;e.y+=(player.y-e.y)/Math.max(d,1)*speed*dt;}
        e.attack-=dt;
        if(d<e.r+24&&e.attack<=0){hurt(e.type==='boss'?15:7);e.attack=e.type==='boss'?1.15:.95;}
        if(e.type==='boss'){
          if(e.hp/e.max<.5)e.phase=1;
          if(e.wind>0){e.wind-=dt;if(e.wind<=0){
            if(e.phase){for(var i=0;i<8;i++){var ar=i*Math.PI/4;hostile.push({x:e.x,y:e.y,vx:Math.cos(ar)*185,vy:Math.sin(ar)*185,r:7,damage:11,life:2.2});}}
            else {var at=Math.atan2(player.y-e.y,player.x-e.x);hostile.push({x:e.x,y:e.y,vx:Math.cos(at)*240,vy:Math.sin(at)*240,r:9,damage:12,life:2.4});}
            effects.push({kind:'burst',x:e.x,y:e.y,t:.45,max:.45,color:'#d35743'});
          }}
          if(e.attack<=0){e.wind=e.phase?.55:.72;e.attack=e.phase?1.65:2.3;}
        }
      }
    });
    shots.forEach(function(p){
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
      for(var i=0;i<enemies.length;i++){var e=enemies[i];if(!e.alive||dist(p,e)>=e.r+p.r)continue;damage(e,p.damage);effects.push({kind:'burst',x:p.x,y:p.y,t:.22,max:.22,color:p.color});if(p.kind==='frost'){enemies.forEach(function(o){if(o!==e&&o.alive&&dist(e,o)<74)damage(o,p.damage*.48);});}if(p.support!=='pierce')p.life=0;else p.damage*=.72;break;}
    });
    shots=shots.filter(function(p){return p.life>0&&p.x>-30&&p.x<W+30&&p.y>-30&&p.y<H+30;});
    hostile.forEach(function(p){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(dist(p,player)<p.r+14){hurt(p.damage);p.life=0;}});
    hostile=hostile.filter(function(p){return p.life>0&&p.x>-50&&p.x<W+50&&p.y>-50&&p.y<H+50;});
    drops.forEach(function(d){d.t-=dt;if(dist(d,player)<d.r+23)loot(d);});drops=drops.filter(function(d){return d.t>0;});
    effects.forEach(function(f){f.t-=dt;});effects=effects.filter(function(f){return f.t>0;});
    if(Math.random()<.06)ui();
  }
  function draw(){ctx.clearRect(0,0,W,H);var bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#252620');bg.addColorStop(.5,'#1b1d19');bg.addColorStop(1,'#28211b');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.save();ctx.globalAlpha=.34;for(var y=35;y<H;y+=52)for(var x=30+(Math.floor(y/52)%2)*31;x<W;x+=62){ctx.strokeStyle='#605b4e';ctx.strokeRect(x,y,60,49);}ctx.restore();ctx.strokeStyle='#6b4f38';ctx.globalAlpha=.18;ctx.lineWidth=3;ctx.beginPath();ctx.arc(W*.5,H*.5,100,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(W*.5,H*.5,150,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;[[78,84],[W-76,95],[90,H-82],[W-88,H-89]].forEach(function(p){ctx.fillStyle='#3d3a30';ctx.fillRect(p[0]-10,p[1]-11,20,23);ctx.strokeStyle='#77705d';ctx.strokeRect(p[0]-10,p[1]-11,20,23);});drops.forEach(function(d){var pulse=1+Math.sin(elapsed*5)*.12;ctx.save();ctx.translate(d.x,d.y);ctx.rotate(Math.PI/4);ctx.fillStyle='#c09b55';ctx.shadowColor='#e8bd70';ctx.shadowBlur=20;ctx.fillRect(-8*pulse,-8*pulse,16*pulse,16*pulse);ctx.restore();ctx.fillStyle='#e0ca97';ctx.font='10px Inter';ctx.textAlign='center';ctx.fillText('EQUIPMENT',d.x,d.y-19);});enemies.forEach(function(e){if(e.alive)enemyDraw(e);});shots.forEach(function(p){ctx.save();ctx.shadowBlur=17;ctx.shadowColor=p.color;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.restore();});hostile.forEach(function(p){ctx.save();ctx.shadowBlur=13;ctx.shadowColor='#d65343';ctx.fillStyle='#d36552';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.restore();});effects.forEach(effectDraw);playerDraw();if(flash>0){ctx.fillStyle='rgba(139,32,27,'+(flash*.33)+')';ctx.fillRect(0,0,W,H);}ctx.strokeStyle='#a88e59';ctx.globalAlpha=.7;ctx.lineWidth=2;ctx.strokeRect(7,7,W-14,H-14);ctx.globalAlpha=1;}
  function enemyDraw(e){ctx.save();ctx.translate(e.x,e.y);if(e.wind>0){ctx.beginPath();ctx.arc(0,0,e.r+7+Math.sin(elapsed*15)*3,0,Math.PI*2);ctx.strokeStyle=e.type==='boss'?'#e8a147':'#d27d56';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);}ctx.shadowColor=e.type==='boss'?'#a1362b':'#8c483a';ctx.shadowBlur=e.type==='boss'?24:10;ctx.fillStyle=e.flash>0?'#f3d2a4':e.type==='boss'?'#53342d':e.type==='spitter'?'#60604a':'#554a3a';ctx.beginPath();ctx.arc(0,0,e.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=e.type==='boss'?'#d07753':'#bd8560';ctx.lineWidth=e.type==='boss'?3:1.3;ctx.stroke();ctx.fillStyle='#d6b17b';ctx.beginPath();ctx.arc(-e.r*.32,-e.r*.1,e.type==='boss'?4:2,0,Math.PI*2);ctx.arc(e.r*.32,-e.r*.1,e.type==='boss'?4:2,0,Math.PI*2);ctx.fill();if(e.type==='boss'){ctx.strokeStyle='#b94938';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-25,-27);ctx.lineTo(-33,-47);ctx.lineTo(-11,-34);ctx.moveTo(25,-27);ctx.lineTo(33,-47);ctx.lineTo(11,-34);ctx.stroke();}ctx.restore();if(e.type!=='boss'){ctx.fillStyle='#1b1713';ctx.fillRect(e.x-e.r,e.y-e.r-11,e.r*2,3);ctx.fillStyle='#a95d48';ctx.fillRect(e.x-e.r,e.y-e.r-11,e.r*2*Math.max(0,e.hp/e.max),3);}}
  function playerDraw(){ctx.save();ctx.translate(player.x,player.y);ctx.rotate(Math.atan2(player.fy,player.fx));if(player.inv>0&&Math.floor(elapsed*18)%2===0)ctx.globalAlpha=.5;ctx.fillStyle='#b7945d';ctx.beginPath();ctx.moveTo(0,3);ctx.lineTo(-13,18);ctx.lineTo(-7,0);ctx.lineTo(-10,-14);ctx.closePath();ctx.fill();ctx.fillStyle='#d2c5a5';ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#725b3b';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#342a1c';ctx.beginPath();ctx.arc(4,0,6,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#d3b47c';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(25,0);ctx.stroke();ctx.restore();ctx.fillStyle='#141311';ctx.fillRect(player.x-20,player.y+20,40,4);ctx.fillStyle='#a84c41';ctx.fillRect(player.x-20,player.y+20,40*Math.max(0,player.hp/maxLife()),4);}
  function effectDraw(f){var p=1-f.t/f.max;ctx.save();ctx.globalAlpha=1-p;if(f.kind==='lightning'){ctx.strokeStyle=f.color;ctx.shadowColor=f.color;ctx.shadowBlur=13;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(f.x,f.y);for(var i=1;i<=6;i++){var t=i/6;ctx.lineTo(f.x+(f.tx-f.x)*t+(Math.random()-.5)*22,f.y+(f.ty-f.y)*t+(Math.random()-.5)*22);}ctx.stroke();}else{ctx.strokeStyle=f.color;ctx.lineWidth=f.kind==='burst'?3:2;ctx.beginPath();ctx.arc(f.x,f.y,5+p*(f.kind==='burst'?38:22),0,Math.PI*2);ctx.stroke();}ctx.restore();}
  function frame(now){var dt=Math.min(.034,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(frame);}
  canvas.addEventListener('pointermove',function(e){var r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*W;mouse.y=(e.clientY-r.top)/r.height*H;});canvas.addEventListener('pointerdown',function(e){if(e.button!==0)return;var r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*W;mouse.y=(e.clientY-r.top)/r.height*H;canvas.setPointerCapture(e.pointerId);cast();});
  window.addEventListener('keydown',function(e){var k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].indexOf(k)>=0)e.preventDefault();keys[k]=true;if(k===' '&&!e.repeat)dash();if(k==='1'||k==='2'||k==='3'){saved.selected=skills[Number(k)-1].id;save();ui();}});window.addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});
  document.getElementById('start-button').onclick=start;document.getElementById('help-button').onclick=function(){document.getElementById('modal-content').innerHTML='<ul><li><b>Move:</b> WASD or arrow keys.</li><li><b>Cast:</b> click inside the arena and choose an active gem.</li><li><b>Dodge:</b> press Space for a brief dash.</li><li><b>Build:</b> link a support gem and spend passive points after leveling.</li><li><b>Loot:</b> move over glowing equipment to claim it.</li><li>Defeat eight corrupted foes to draw out the Warden.</li></ul>';document.getElementById('modal-backdrop').classList.remove('hidden');};function close(){document.getElementById('modal-backdrop').classList.add('hidden');}document.getElementById('modal-ok').onclick=close;document.getElementById('modal-close').onclick=close;
  document.getElementById('reset-button').onclick=function(){if(!window.confirm('Start a new Wayfarer and erase this local character?'))return;localStorage.removeItem(KEY);saved=fresh();player.hp=maxLife();player.mana=100;enemies=[];shots=[];hostile=[];drops=[];kills=0;bossSpawned=false;bossDefeated=false;running=false;document.getElementById('start-overlay').classList.remove('hidden');ui();log('A new journey begins.');};
  ui();log('Your staff hums against the corruption.');requestAnimationFrame(frame);
}());
