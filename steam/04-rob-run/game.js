(function () {
  'use strict';
  var KEY = 'rob-run-steam-v1';
  var canvas = document.getElementById('city-map');
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  var state = load();
  var active = false, keys = {}, last = 0, toastTimer = 0, selected = null;
  var player = { x: 170, y: 445, r: 13, speed: 185 };
  var police = [{x:470,y:150,r:12,phase:0},{x:820,y:345,r:12,phase:1.7}];
  var locations = [
    {id:'bank',name:'MERCURY BANK',x:735,y:140,color:'#c7a36a',desc:'银行 · 中等风险'},
    {id:'hideout',name:'ROOK HIDEOUT',x:165,y:445,color:'#6fc29c',desc:'藏身处 · 安全屋'},
    {id:'rival',name:'NORTHSIDE TURF',x:750,y:430,color:'#d57368',desc:'敌对地盘 · 高风险'},
    {id:'garage',name:'GARAGE 09',x:420,y:445,color:'#78b7c4',desc:'车辆与工作台'}
  ];
  function fresh() { return {cash:420,heat:18,influence:12,season:1,clan:false,clanName:'无组织',members:1,territory:0,stash:0,base:1,safe:1,bench:1,garage:1,rep:12,contractStage:0,contractReward:0,raids:0}; }
  function load() { try { var v=JSON.parse(localStorage.getItem(KEY)); if(v&&typeof v.cash==='number') return Object.assign(fresh(),v); } catch(e) {} return fresh(); }
  function save() { try { localStorage.setItem(KEY,JSON.stringify(state)); document.getElementById('save-state').textContent='SAVED LOCALLY'; } catch(e) {} }
  function money(n) { return '$'+Math.floor(n).toLocaleString('en-US'); }
  function log(text, cls) { var li=document.createElement('li'); li.textContent=text; if(cls) li.className=cls; var host=document.getElementById('event-log'); host.prepend(li); while(host.children.length>7) host.lastChild.remove(); }
  function toast(text) { var el=document.getElementById('map-toast'); el.textContent=text; el.classList.add('show'); toastTimer=2.5; }
  function clamp(n,a,b) { return Math.max(a,Math.min(b,n)); }
  function rank() { return state.rep>=75?'服务器首领':state.rep>=45?'街区头目':state.rep>=25?'可靠打手':'街头打手'; }
  function render() {
    document.getElementById('cash').textContent=money(state.cash); document.getElementById('heat').textContent=state.heat+'%'; document.getElementById('influence').textContent=state.influence; document.getElementById('season').textContent='第 '+state.season+' 周';
    document.getElementById('clan-badge').textContent=state.clan?'帮派':'独行'; document.getElementById('clan-name').textContent=state.clan?state.clanName:'无组织';
    document.getElementById('rank-label').textContent=rank(); document.getElementById('player-status').textContent=rank(); document.getElementById('player-subtitle').textContent=state.heat>70?'警笛正在靠近':state.clan?'盟友让你更强':'风险正在累积';
    document.getElementById('rep-label').textContent=state.rep+' / 100 声望'; document.getElementById('rep-fill').style.width=Math.min(100,state.rep)+'%';
    document.getElementById('clan-level').textContent='LV '+(state.clan?Math.max(1,Math.floor(state.influence/25)):0); document.getElementById('clan-members').textContent=state.members; document.getElementById('territory').textContent=state.territory; document.getElementById('stash').textContent=state.stash;
    document.getElementById('base-level').textContent='LV '+state.base; document.getElementById('safe-level').textContent=state.safe; document.getElementById('bench-level').textContent=state.bench; document.getElementById('garage-level').textContent=state.garage;
    document.getElementById('upgrade-button').textContent='升级藏身处 · '+money(180*state.base); document.getElementById('upgrade-button').disabled=state.cash<180*state.base;
    var stage=state.contractStage; var title=['银行踩点','侦察警察路线','撬开金库','撤离到藏身处'][stage]||'银行踩点'; var copy=['观察警察路线，然后决定是否动手。','找到安全窗口。下一步会增加热度。','现金就在手边，保持冷静。','带着战利品回家，别让警察截住。'][stage]||'观察警察路线，然后决定是否动手。'; document.getElementById('contract-title').textContent=title; document.getElementById('contract-copy').textContent=copy; document.getElementById('contract-badge').textContent=stage===0?'READY':'IN PROGRESS'; document.getElementById('contract-fill').style.width=(stage/3*100)+'%'; document.getElementById('contract-button').textContent=stage===0?'开始抢劫 · 风险中等':stage===1?'侦察完成 · 撬开金库':stage===2?'拿到现金 · 立即撤离':'完成撤离';
    document.getElementById('contract-button').disabled=!active;
  }
  function draw() {
    ctx.clearRect(0,0,W,H); var bg=ctx.createLinearGradient(0,0,W,H); bg.addColorStop(0,'#182126'); bg.addColorStop(1,'#101517'); ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#172126'; ctx.fillRect(0,80,W,110); ctx.fillRect(0,350,W,105); ctx.fillRect(350,0,115,H); ctx.fillRect(600,0,115,H);
    ctx.strokeStyle='#33444a'; ctx.globalAlpha=.7; ctx.lineWidth=2; for(var x=0;x<W;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()} for(var y=0;y<H;y+=64){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()} ctx.globalAlpha=1;
    ctx.fillStyle='#25343a'; ctx.fillRect(22,18,250,42); ctx.fillStyle='#94a1a1'; ctx.font='11px sans-serif'; ctx.fillText('SUNDER CITY / EAST WARD',36,44);
    locations.forEach(function(loc){ctx.save();ctx.translate(loc.x,loc.y);ctx.fillStyle=loc.color+'33';ctx.strokeStyle=loc.color;ctx.lineWidth=2;ctx.shadowColor=loc.color;ctx.shadowBlur=12;ctx.fillRect(-42,-28,84,56);ctx.shadowBlur=0;ctx.strokeRect(-42,-28,84,56);ctx.fillStyle='#dfe3d7';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(loc.name,0,5);ctx.restore()});
    police.forEach(function(c,i){ctx.save();ctx.translate(c.x,c.y);ctx.fillStyle='#d25e59';ctx.shadowColor='#d25e59';ctx.shadowBlur=15;ctx.beginPath();ctx.arc(0,0,c.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#f0d7ae';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.fillText('P',0,3);ctx.restore()});
    ctx.save();ctx.translate(player.x,player.y);ctx.fillStyle='#e6aa57';ctx.shadowColor='#e6aa57';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,player.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fff2bb';ctx.stroke();ctx.fillStyle='#171a1c';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText('R',0,4);ctx.restore();
    if(state.heat>70){ctx.strokeStyle='rgba(215,78,66,.55)';ctx.lineWidth=5;ctx.strokeRect(8,8,W-16,H-16)}
  }
  function interact(id) { if(!active) return; if(id==='bank'){startContract();return;} if(id==='hideout'){state.heat=Math.max(0,state.heat-18);state.stash+=1;save();render();toast('藏身处已锁门 · 热度下降');log('你把战利品放入保险箱。','gold');return;} if(id==='rival'){if(!state.clan){toast('独行者无法安全袭击地盘');log('你观察了敌对地盘，但人数不足。');return;} state.raids++;state.territory+=1;state.influence+=7;state.heat=clamp(state.heat+12,0,100);save();render();toast('突袭成功 · 领地扩大');log('帮派突袭夺下了一块街区。','gold');return;} if(id==='garage'){state.garage++;state.cash+=40;save();render();toast('工作台产出一件可卖物品');log('车库工作台完成了一件小物件。','gold');}}
  function startContract(){if(state.contractStage===0){state.contractStage=1;state.contractReward=260;state.heat=clamp(state.heat+5,0,100);save();render();toast('踩点完成 · 警察路线已记录');log('你记下了银行门口的换班时间。','gold');return;} if(state.contractStage===1){state.contractStage=2;state.heat=clamp(state.heat+12,0,100);save();render();toast('金库打开了');log('保险柜发出一声闷响，现金落入袋中。','danger');return;} if(state.contractStage===2){state.contractStage=3;state.heat=clamp(state.heat+18,0,100);save();render();toast('快撤！警车已经出现');log('警笛响起，你必须回到藏身处。','danger');return;} state.cash+=state.contractReward;state.influence+=5;state.rep=Math.min(100,state.rep+8);state.stash+=1;state.contractStage=0;state.heat=Math.max(0,state.heat-5);save();render();toast('抢劫完成 · '+money(state.contractReward));log('你带着现金回到藏身处。','gold');}
  function upgrade(){var cost=180*state.base;if(state.cash<cost)return;state.cash-=cost;state.base++;state.safe++;state.bench++;state.rep=Math.min(100,state.rep+4);save();render();toast('藏身处升级完成');log('新的保险箱和工作台已经装好。','gold');}
  function joinClan(){if(state.clan){state.members+=1;state.influence+=3;save();render();toast('一名街头盟友加入了');log('你为组织招募了新成员。','gold');return;}if(state.cash<100){toast('加入组织需要 $100');return;}state.cash-=100;state.clan=true;state.clanName='灰港家族';state.members=5;state.territory=1;state.influence+=8;save();render();toast('你加入了灰港家族');log('组织给了你一个安全联系人。','gold');}
  function truce(){if(!state.clan){toast('先加入一个犯罪家族');return;}state.heat=Math.max(0,state.heat-25);state.influence=Math.max(0,state.influence-2);save();render();toast('停战谈判成功 · 热度下降');log('你与北区势力交换了停战条件。');}
  function reset(){localStorage.removeItem(KEY);state=fresh();active=false;document.getElementById('map-overlay').classList.remove('hidden');render();log('新的赛季从一间空屋开始。');}
  function move(dt){if(!active)return;var dx=(keys.a||keys.arrowleft?-1:0)+(keys.d||keys.arrowright?1:0),dy=(keys.w||keys.arrowup?-1:0)+(keys.s||keys.arrowdown?1:0);if(dx||dy){var n=Math.hypot(dx,dy);player.x=clamp(player.x+dx/n*player.speed*dt,35,W-35);player.y=clamp(player.y+dy/n*player.speed*dt,75,H-35);}}
  function update(dt){move(dt);police.forEach(function(c,i){c.phase+=dt; if(active){c.x+=Math.sin(c.phase*.8+i)*5*dt;c.y+=Math.cos(c.phase*.7+i)*4*dt;}});if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)document.getElementById('map-toast').classList.remove('show')}draw();requestAnimationFrame(frame)}
  function frame(now){var dt=Math.min(.05,(now-last)/1000||0);last=now;update(dt)}
  canvas.addEventListener('click',function(e){var r=canvas.getBoundingClientRect();var x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;var nearest=locations.reduce(function(best,loc){return Math.hypot(loc.x-x,loc.y-y)<Math.hypot(best.x-x,best.y-y)?loc:best});if(Math.hypot(nearest.x-x,nearest.y-y)<75)interact(nearest.id);});
  window.addEventListener('keydown',function(e){var k=e.key.toLowerCase();keys[k]=true;if(k===' '){e.preventDefault();state.heat=Math.max(0,state.heat-8);save();render();toast('你甩开了追兵');log('你借着小巷甩掉了一辆警车。');}});window.addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false});
  document.getElementById('enter-button').onclick=function(){active=true;document.getElementById('map-overlay').classList.add('hidden');log('你进入东区，先观察再行动。','gold');toast('街区在线');render();};
  document.getElementById('contract-button').onclick=startContract;document.getElementById('upgrade-button').onclick=upgrade;document.getElementById('clan-button').onclick=joinClan;document.getElementById('truce-button').onclick=truce;document.getElementById('cash-plus').onclick=function(){state.cash+=50;save();render();toast('街头补给 · +$50');log('联系人给你留了一只补给袋。','gold')};document.getElementById('reset-button').onclick=reset;
  document.getElementById('help-button').onclick=function(){document.getElementById('modal-content').innerHTML='<ul><li><b>移动：</b>使用 WASD 或方向键穿过街区。</li><li><b>抢劫：</b>点击银行或右侧合约，依次完成踩点、开锁和撤离。</li><li><b>组织：</b>加入家族后可以袭击敌对地盘并谈判停战。</li><li><b>基地：</b>升级藏身处会提高声望，也会让资产更显眼。</li><li><b>风险：</b>热度越高越容易被警察追上，空格可以短暂脱离。</li><li>本地原型用一个短周期表达服务器 wipe 前的资源、社交和领土循环。</li></ul>';document.getElementById('modal').classList.remove('hidden')};function closeModal(){document.getElementById('modal').classList.add('hidden')}document.getElementById('modal-ok').onclick=closeModal;document.getElementById('modal-close').onclick=closeModal;
  render();log('东区频道已接入。');requestAnimationFrame(function(now){last=now;frame(now)});
})();
