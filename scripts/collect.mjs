import fs from 'node:fs/promises';
import path from 'node:path';
import { load } from 'cheerio';
import google from 'google-play-scraper';

export const CHARTS = {
  ios: 'https://itunes.apple.com/us/rss/topgrossingapplications/limit=50/genre=6014/json',
  android: 'https://www.appbrain.com/stats/google-play-rankings/top_grossing/game/us',
  steam: 'https://api.steampowered.com/ISteamChartsService/GetGamesByConcurrentPlayers/v1/'
};
export async function request(url, type = 'json') {
  let last;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'GameObservatory/1.0 (public market research)' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`);
      return type === 'json' ? await r.json() : await r.text();
    } catch (error) { last = error; if (attempt < 2) await new Promise(r => setTimeout(r, (attempt + 1) * 1000)); }
  }
  throw last;
}
export async function mapLimit(items, limit, fn) {
  const results = new Array(items.length); let next = 0;
  await Promise.all(Array.from({length: Math.min(limit, items.length)}, async () => {
    while (next < items.length) { const i = next++; results[i] = await fn(items[i], i); }
  }));
  return results;
}
const clean = s => typeof s === 'string' ? s.trim() : '';
export function parseAndroidChart(html) {
  const $ = load(html); const games = [];
  $('tr').each((_, row) => {
    const rank = Number($(row).find('.ranking-rank').text());
    const a = $(row).find('.ranking-app-cell > a');
    if (rank > 0 && a.length) games.push({ rank, id: a.attr('href').split('/').at(-1), title: a.text().trim(), developer: $(row).find('.ranking-app-cell-creator a').text().trim(), icon: $(row).find('img').attr('src'), chart_url: `https://www.appbrain.com${a.attr('href')}` });
  });
  if (games.length < 20 || new Set(games.slice(0,20).map(g => g.id)).size !== 20) throw new Error('Android chart has fewer than 20 unique games');
  return { updated: $('meta[property="og:updated_time"]').attr('content') ?? null, games: games.slice(0,20) };
}
const review = (id, score, text, date, url, helpful = 0) => ({id:String(id),score:Number(score),text:clean(text).slice(0,5000),date,url,helpful});

async function ios(asOf) {
  const chart = await request(CHARTS.ios);
  const entries = chart.feed.entry.slice(0,20);
  if (entries.length !== 20) throw new Error('Incomplete iOS chart');
  const ids = entries.map(e => e.id.attributes['im:id']);
  const lookupUrl = `https://itunes.apple.com/lookup?id=${ids.join(',')}&country=us`;
  const details = (await request(lookupUrl)).results;
  const games = await mapLimit(entries, 3, async (entry, index) => {
    const id = ids[index]; const d = details.find(d => String(d.trackId) === id);
    if (!d) throw new Error(`Missing Apple detail: ${id}`);
    const reviewUrl = `https://itunes.apple.com/us/rss/customerreviews/id=${id}/sortBy=mostRecent/json`;
    let reviews = [], reviewError = null;
    try {
      for (let attempt = 0; attempt < 8 && !reviews.length; attempt++) {
        const data = await request(reviewUrl + (attempt ? `?refresh=${attempt}` : ''));
        reviews = (data.feed.entry ?? []).filter(e => e['im:rating']).map(e => review(e.id.label, e['im:rating'].label, `${e.title.label}\n${e.content.label}`, e.updated.label, `https://apps.apple.com/us/app/id${id}?see-all=reviews`, Number(e['im:voteCount']?.label ?? 0)));
      }
      if (!reviews.length) reviewError = 'Apple RSS 返回空样本；不据此推断没有玩家评论。';
    } catch(e) {reviewError=e.message;}
    return {key:`ios-${id}`,platform:'ios',id,rank:index+1,title:d.trackName,developer:d.artistName,genre:d.genres,store_url:d.trackViewUrl,icon:d.artworkUrl512,images:(d.screenshotUrls?.length?d.screenshotUrls:d.ipadScreenshotUrls).slice(0,4),description:d.description,version:d.version,updated:d.currentVersionReleaseDate,release_date:d.releaseDate,rating:d.averageUserRating,rating_count:d.userRatingCount,price:d.price,currency:d.currency,content_rating:d.contentAdvisoryRating,review_method:'美国区 App Store 最近评论 RSS，最多 50 条；不代表总体玩家意见。',reviews,review_error:reviewError,sources:[{label:'Apple 官方游戏畅销榜',url:CHARTS.ios},{label:'Apple 商店详情',url:`https://itunes.apple.com/lookup?id=${id}&country=us`},{label:'Apple 最近评论 RSS',url:reviewUrl},{label:'App Store',url:d.trackViewUrl}],collected_at:asOf};
  });
  return {id:'ios',name:'iOS',market:'美国',metric:'游戏畅销榜',metric_detail:'Apple 美国区 Top Grossing Games；榜位表示商店榜单次序，不代表公开收入金额。',source_url:CHARTS.ios,source_updated_at:chart.feed.updated?.label ?? null,collected_at:asOf,games};
}
async function android(asOf) {
  const chart = parseAndroidChart(await request(CHARTS.android,'text'));
  const games = await mapLimit(chart.games, 2, async game => {
    const d = await google.app({appId:game.id,country:'us',lang:'en'});
    let reviews=[], reviewError=null;
    try { const r=await google.reviews({appId:game.id,country:'us',lang:'en',sort:google.sort.NEWEST,num:50}); reviews=r.data.map(e=>review(e.id,e.score,e.text,e.date,e.url,e.thumbsUp)); } catch(e) {reviewError=e.message;}
    return {key:`android-${game.id}`,platform:'android',id:game.id,rank:game.rank,title:d.title,developer:d.developer,genre:[d.genre],store_url:d.url,icon:d.icon,images:d.screenshots.slice(0,4),description:d.description,version:d.version,updated:new Date(d.updated).toISOString(),release_date:d.released,rating:d.score,rating_count:d.ratings,price:d.price,currency:d.currency,installs:d.installs,offers_iap:d.offersIAP,iap_range:d.IAPRange,contains_ads:d.adSupported,content_rating:d.contentRating,review_method:'Google Play 英文/美国请求参数，按最新排序最多 50 条；语言、地区和服务端筛选影响样本。',reviews,review_error:reviewError,sources:[{label:'AppBrain 美国游戏畅销榜（第三方）',url:CHARTS.android},{label:'Google Play 官方商店与评论',url:d.url}],collected_at:asOf};
  });
  return {id:'android',name:'Google Play',market:'美国',metric:'游戏畅销榜',metric_detail:'AppBrain 收录的 Google Play 美国游戏畅销榜；第三方每日采集，可能与设备端实时榜存在时差。',source_url:CHARTS.android,source_updated_at:chart.updated,collected_at:asOf,games};
}
async function steam(asOf) {
  const chart = (await request(CHARTS.steam)).response;
  const rows = chart.ranks.slice(0,32);
  const details = await mapLimit(rows, 3, async row => {
    const url=`https://store.steampowered.com/api/appdetails?appids=${row.appid}&cc=us&l=en`;
    const data=(await request(url))[row.appid];
    if (!data?.success) throw new Error(`Steam detail failed ${row.appid}`);
    return {...row,detail:data.data};
  });
  const exclusions=details.filter(e=>e.detail.type!=='game'||e.appid===431960).map(e=>({id:e.appid,title:e.detail.name,rank:e.rank,reason:e.appid===431960?'桌面壁纸工具，不纳入可玩游戏榜':`Steam 类型 ${e.detail.type}`}));
  const selected=details.filter(e=>e.detail.type==='game'&&e.appid!==431960).slice(0,20);
  if(selected.length!==20)throw new Error('Incomplete Steam chart');
  const games=await mapLimit(selected,3,async(row,index)=>{
    const d=row.detail; const reviewUrl=`https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/?appid=${row.appid}&language=english&num_per_page=50`;
    let reviews=[],ratingSummary=null,reviewError=null;
    try{const r=(await request(reviewUrl)).response;if(!r)throw new Error('Steam review response invalid');ratingSummary=r.query_summary;reviews=(r.reviews??[]).map(e=>review(e.recommendationid,e.voted_up?5:1,e.review,new Date(e.timestamp_created*1000).toISOString(),`https://steamcommunity.com/profiles/${e.author.steamid}/recommended/${row.appid}/`,e.votes_up));if(!reviews.length)reviewError='Valve 未返回公开评价样本；见商店/社区讨论。';}catch(e){reviewError=e.message;}
    return {key:`steam-${row.appid}`,platform:'steam',id:String(row.appid),rank:index+1,raw_rank:row.rank,title:d.name,developer:d.developers?.join(', '),genre:d.genres?.map(e=>e.description)??[],store_url:`https://store.steampowered.com/app/${row.appid}/`,icon:d.header_image,images:d.screenshots?.slice(0,4).map(e=>e.path_full)??[],description:load(d.detailed_description??d.short_description).text(),short_description:load(d.short_description??'').text(),updated:null,release_date:d.release_date?.date,price:Number.isFinite(d.price_overview?.final)?d.price_overview.final/100:(d.is_free?0:null),currency:d.price_overview?.currency??'USD',is_free:d.is_free,players:row.concurrent_in_game,peak_players:row.peak_in_game,rating_summary:ratingSummary,review_method:'Valve IUserReviewsService 英文默认排序最多 50 条公开评价；以返回时间范围为准，非随机抽样。赞/踩为推荐/不推荐。',reviews,review_error:reviewError,sources:[{label:'Valve 官方并发榜 API',url:CHARTS.steam},{label:'Steam 商店',url:`https://store.steampowered.com/app/${row.appid}/`},{label:'Valve 英文玩家评价 API',url:reviewUrl}],collected_at:asOf};
  });
  return {id:'steam',name:'Steam',market:'全球',metric:'实时同时在线',metric_detail:'Valve concurrent_in_game 快照；按可玩游戏顺序选前 20，保留原始榜位；排除 Wallpaper Engine 桌面工具。既非销量也非收入。',source_url:CHARTS.steam,source_updated_at:new Date(chart.last_update*1000).toISOString(),collected_at:asOf,exclusions,games};
}
export async function collect(date=new Date().toISOString().slice(0,10)) {
  const asOf=new Date().toISOString();
  const platforms=[];
  for(const [name,fn] of [['ios',ios],['android',android],['steam',steam]]){
    console.log(`Collecting ${name}…`);
    const data=await fn(asOf); platforms.push(data);
    await fs.mkdir(`data/evidence/${date}`,{recursive:true});
    await fs.writeFile(`data/evidence/${date}/${name}.json`,JSON.stringify(data,null,2)+'\n');
    console.log(`${name}: ${data.games.length} games, ${data.games.reduce((n,g)=>n+g.reviews.length,0)} reviews`);
  }
  const result={schema_version:1,date,generated_at:asOf,platforms};
  await fs.writeFile(`data/evidence/${date}/snapshot.json`,JSON.stringify(result,null,2)+'\n');
  return result;
}
if(process.argv[1]===path.resolve(import.meta.filename)) await collect(process.env.REPORT_DATE);
