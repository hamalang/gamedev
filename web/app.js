const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const state = { site: null, bundle: null, platform: 'all', query: '' };
const labels = { ios: 'iOS · 美国区畅销榜', android: 'Google Play · 美国区畅销榜', steam: 'Steam · 全球同时在线' };
function node(tag, className, text) { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined && text !== null) e.textContent = String(text); return e; }
function number(value) { return Number(value || 0).toLocaleString('zh-CN'); }
function price(g) { return g.is_free || Number(g.price) === 0 ? '免费' : ((g.currency || '') + ' ' + Number(g.price).toFixed(2)).trim(); }
function signal(g) { return g.platform === 'steam' ? number(g.players) + ' 在线' : '榜单第 ' + g.rank; }
function rating(g) { return g.platform === 'steam' ? (g.rating_summary?.review_score_desc || '社区评价') : (Number.isFinite(Number(g.rating)) ? Number(g.rating).toFixed(1) + ' ★' : '暂无评分'); }
function extLink(label, href) { const a = node('a', '', label); a.href = href || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
function addSection(parent, title, text) { const section = node('section', 'detail-section'); section.append(node('h3', '', title), node('p', '', text)); parent.append(section); return section; }
function humanDate(date) { const p = date.split('-').map(Number); return new Intl.DateTimeFormat('zh-CN', {year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(p[0],p[1]-1,p[2]))); }

function renderOverview() {
  const root = $('#overview'); root.replaceChildren();
  for (const p of state.bundle.snapshot.platforms) {
    const games = p.games; const card = node('article', 'metric-card');
    card.style.setProperty('--metric-accent', p.id === 'ios' ? '#e88b5d' : p.id === 'android' ? '#428765' : '#7681a2');
    const value = p.id === 'steam' ? number(games[0]?.players) + '+' : String(games.length).padStart(2, '0');
    const note = p.id === 'steam' ? 'Top 20 采集在线人数合计 ' + number(games.reduce((n,g)=>n+(g.players||0),0)) : p.market + ' · ' + p.metric;
    card.append(node('div','metric-label',labels[p.id]),node('div','metric-value',value),node('div','metric-note',note)); root.append(card);
  }
  $('#report-date').textContent = humanDate(state.bundle.date);
  $('#snapshot-time').textContent = new Date(state.bundle.generated_at).toLocaleString('zh-CN',{timeZone:'UTC',hour12:false}) + ' UTC';
}
function renderInsights() {
  const root = $('#insights-grid'); root.replaceChildren(); const s = state.bundle.synthesis;
  if (!s?.insights?.length) { const card=node('article','insight-card'); card.append(node('span','insight-number','METHOD NOTE'),node('h3','','跨产品结论仍需证据'),node('p','','本期保留 60 份逐款画像与各自依据。跨产品模式会在每日分析服务提供并通过引用检查后展示。榜单热度本身不能证明某种机制造成成功。')); root.append(card); return; }
  s.insights.forEach((item,i)=>{ const card=node('article','insight-card'); card.append(node('span','insight-number','OBSERVATION 0'+(i+1)),node('h3','',item.title),node('p','',item.analysis)); const examples=(item.game_keys||[]).map(k=>state.bundle.profiles[k]?.title).filter(Boolean).join(' · '); if(examples)card.append(node('small','', '案例：'+examples)); root.append(card); });
}
function matches(g) { if(state.platform!=='all'&&g.platform!==state.platform)return false; if(!state.query)return true; return [g.title,g.developer,...(g.genre||[])].join(' ').toLocaleLowerCase().includes(state.query.toLocaleLowerCase()); }
function openDetail(g) {
  const p=state.bundle.profiles[g.key]; if(!p)return; const article=$('#detail-content'); article.replaceChildren();
  const hero=node('div','detail-hero'); hero.append(node('div','detail-overline',labels[g.platform]+' · #'+g.rank));
  const heading=node('div','detail-heading'); const icon=node('img'); icon.src=g.icon||''; icon.alt=g.title+' 图标'; icon.loading='lazy'; const title=node('div'); title.append(node('h2','',g.title),node('p','',g.developer||'开发者未知')); heading.append(icon,title); hero.append(heading);
  const meta=node('div','detail-meta'); [signal(g),rating(g),price(g),...(g.genre||[]).slice(0,2)].forEach(x=>meta.append(node('span','',x))); hero.append(meta); article.append(hero);
  const body=node('div','detail-body'); addSection(body,'产品定位',p.positioning); addSection(body,'玩法与循环',p.gameplay); addSection(body,'系统如何联动',p.systems); addSection(body,'商业化与付费动机',p.monetization);
  const factors=node('section','detail-section'); factors.append(node('h3','','成功机制假设')); const factorList=node('ul'); (p.success_factors||[]).forEach(f=>{const li=node('li');li.append(node('strong','',f.title+'：'),document.createTextNode(f.analysis));factorList.append(li);}); factors.append(factorList); body.append(factors);
  const risks=node('section','detail-section'); risks.append(node('h3','','风险与张力')); const riskList=node('ul'); (p.risks||[]).forEach(x=>riskList.append(node('li','',x))); risks.append(riskList); body.append(risks);
  const exp=node('section','detail-section'); exp.append(node('h3','','可验证的设计实验')); const expList=node('ul'); (p.takeaways||[]).forEach(x=>expList.append(node('li','',x))); exp.append(expList); body.append(exp);
  const feedback=node('section','detail-section'); feedback.append(node('h3','','玩家反馈样本'),node('p','detail-note',p.feedback?.caveat||'当前反馈样本有限。')); const grid=node('div','feedback-grid');
  for(const polarity of ['positive','negative']) { const box=node('div','feedback-box '+polarity); box.append(node('h4','',polarity==='positive'?'正向反馈主题':'负向反馈主题')); const themes=p.feedback?.[polarity]||[]; if(!themes.length)box.append(node('p','','此样本未形成可引用主题。')); for(const theme of themes){const line=node('p');line.append(document.createTextNode(theme.theme+' '));for(const id of theme.review_ids||[]){const review=(g.reviews||[]).find(r=>String(r.id)===String(id));if(review)line.append(extLink('[#'+id+']',review.url));}box.append(line);} grid.append(box); }
  feedback.append(grid); body.append(feedback);
  const images=node('section','detail-section'); images.append(node('h3','','商店截图 · '+((g.images||[]).length))); if(g.images?.length){const gallery=node('div','screenshots');g.images.forEach((url,i)=>{const img=node('img');img.src=url;img.alt=g.title+' 商店截图 '+(i+1);img.loading='lazy';gallery.append(img);});images.append(gallery);}else images.append(node('p','detail-note','当前快照没有截图。'));body.append(images);
  const sources=node('section','detail-section'); sources.append(node('h3','','来源与采集记录'),node('p','detail-note','独立分析：'+p.analyst+' · 研究日期：'+p.researched_at+' · 评论样本：'+((g.reviews||[]).length)+' 条。'));const links=node('div','source-links');for(const s of [...(p.sources||[]),...(g.sources||[])])links.append(extLink(s.label,s.url));sources.append(links);body.append(sources); if(g.review_method)body.append(node('p','detail-note',g.review_method));article.append(body);$('#detail-dialog').showModal();
}
function renderGames() {
  const root=$('#platform-sections');root.replaceChildren();let shown=0;
  for(const p of state.bundle.snapshot.platforms){const games=p.games.filter(matches);if(!games.length)continue;shown+=games.length;const section=node('section','platform-block');const head=node('div','platform-title');head.append(node('h3','',p.name),node('p','',p.market+' · '+p.metric+' · '+games.length+' 款'));const grid=node('div','game-grid');
    for(const g of games){const card=node('button','game-card');card.type='button';const top=node('div','game-card-top');const icon=node('img','game-icon');icon.src=g.icon||'';icon.alt='';icon.loading='lazy';icon.addEventListener('error',()=>{icon.hidden=true;},{once:true});const copy=node('div');copy.append(node('div','game-rank','#'+String(g.rank).padStart(2,'0')+' · '+signal(g)),node('h4','',g.title),node('div','game-developer',g.developer||'开发者未知'));top.append(icon,copy);card.append(top);const bottom=node('div','game-card-bottom');bottom.append(node('span','',rating(g)),node('strong','',price(g)));card.append(bottom);card.addEventListener('click',()=>openDetail(g));grid.append(card);}
    section.append(head,grid);root.append(section);
  }
  if(!shown)root.append(node('p','empty-state','没有匹配的游戏，试试另一个搜索词。'));
  $$('.tab').forEach(t=>t.classList.toggle('active',t.dataset.platform===state.platform));
}
function renderMethod() { const root=$('#method-copy');root.replaceChildren();for(const p of state.bundle.snapshot.platforms){const row=node('p');row.append(node('strong','',p.name+' · '+p.market+'：'),document.createTextNode(p.metric_detail+' '),extLink('查看榜单来源 ↗',p.source_url));root.append(row);}root.append(node('p','','iOS 使用 Apple 美国区游戏畅销榜；Google Play 榜单来自 AppBrain 第三方采集；Steam 使用 Valve 全球同时在线人数并剔除非游戏工具。三类市场与指标不同，不能当作收入排名比较。近期评论是有地区、语言与排序偏差的便利样本，主题仅代表样本观察，不代表所有玩家。')); }
async function selectReport(date){const response=await fetch(date===state.site.latest_date?'./latest.json':'./reports/'+date+'.json');if(!response.ok)throw new Error('报告 '+date+' 无法加载 ('+response.status+')');state.bundle=await response.json();renderOverview();renderInsights();renderGames();renderMethod();$('#summary-link').href='./reports/'+date+'.md';$('#download-data').href='./reports/'+date+'.json';$('#download-data').download='game-report-'+date+'.json';}
let toastTimer;
function toast(message){const e=$('#toast');e.textContent=message;e.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('visible'),2500);}
async function init(){try{const r=await fetch('./site.json');if(!r.ok)throw new Error('站点索引加载失败 ('+r.status+')');state.site=await r.json();const select=$('#report-select');for(const report of state.site.reports){const option=node('option','',humanDate(report.date));option.value=report.date;select.append(option);}await selectReport(state.site.latest_date);select.addEventListener('change',()=>selectReport(select.value).catch(e=>toast(e.message)));$('#search').addEventListener('input',e=>{state.query=e.target.value.trim();renderGames();});$$('.tab').forEach(t=>t.addEventListener('click',()=>{state.platform=t.dataset.platform;renderGames();}));$('#detail-dialog .dialog-close').addEventListener('click',()=>$('#detail-dialog').close());$('#detail-dialog').addEventListener('click',e=>{if(e.target===$('#detail-dialog'))$('#detail-dialog').close();});document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#search').focus();}});}catch(e){$('#report-date').textContent='加载失败';$('#platform-sections').append(node('p','empty-state',e.message+'。请稍后重试，或下载仓库中的完整报告。'));}}
init();
