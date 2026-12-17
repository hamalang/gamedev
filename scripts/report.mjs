import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, locateProfile, readSnapshot, validateCorpus } from './validate.mjs';

const esc = value => String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
const formatRating = game => game.platform === 'steam'
  ? (game.rating_summary?.review_score_desc ?? '评价数据缺失')
  : (Number.isFinite(Number(game.rating)) ? `${Number(game.rating).toFixed(2)} / 5` : '未提供');
const formatPrice = game => game.is_free || Number(game.price) === 0 ? '免费' : `${game.currency ?? ''} ${game.price}`.trim();

export async function createBundle(date, root = ROOT) {
  const snapshot = await readSnapshot(date, root);
  const errors = await validateCorpus(snapshot, date, root);
  if (errors.length) throw new Error(`Cannot publish an incomplete report:\n- ${errors.join('\n- ')}`);
  const profiles = {};
  for (const game of snapshot.platforms.flatMap(p => p.games)) profiles[game.key] = await locateProfile(game.key, date, root);
  const synthesisFile = path.join(root, 'data', 'profiles', date, 'synthesis.json');
  let synthesis = null;
  try { synthesis = JSON.parse(await fs.readFile(synthesisFile, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  return { schema_version: 1, date, generated_at: snapshot.generated_at, snapshot, profiles, synthesis };
}

export function renderMarkdown(bundle) {
  const { date, snapshot, profiles, synthesis } = bundle;
  const out = [`# 游戏市场观察报告｜${date}`, '', `本报告分析 ${snapshot.platforms.reduce((n, p) => n + p.games.length, 0)} 款游戏；每款均有独立画像、可核验的玩家评论样本和商店截图。`, ''];
  out.push('## 榜单与方法');
  for (const platform of snapshot.platforms) {
    out.push(`\n### ${platform.name}｜${platform.market}｜${platform.metric}`, '', platform.metric_detail, '', `榜单来源：[${platform.source_url}](${platform.source_url})；采集时间：${platform.collected_at}；源数据更新时间：${platform.source_updated_at ?? '未提供'}。`, '', '| 排名 | 游戏 | 开发者 | 商店评分 | 价格 | 玩家样本 |', '| ---: | --- | --- | ---: | ---: | ---: |');
    for (const game of platform.games) out.push(`| ${game.rank} | [${esc(game.title)}](${game.store_url}) | ${esc(game.developer)} | ${esc(formatRating(game))} | ${esc(formatPrice(game))} | ${(game.reviews ?? []).length} |`);
  }
  if (synthesis?.insights?.length) {
    out.push('\n## 跨游戏观察', '', synthesis.caveat ?? '以下是对榜单和画像的综合解读，属于待产品数据验证的机制假设，不是榜位带来成功的因果证明。');
    for (const insight of synthesis.insights) out.push(`\n### ${insight.title}`, '', insight.analysis, '', `案例：${(insight.game_keys ?? []).map(key => profiles[key] ? `${profiles[key].title} (${key})` : key).join('、') || '未列出'}。`);
    if (synthesis.experiments?.length) out.push('\n### 可验证的跨产品实验', '', ...synthesis.experiments.map(item => `- ${item}`));
  } else {
    out.push('\n## 跨游戏观察', '', '本报告将单款机制解释为可验证假设；榜单本身不证明成功因果。跨产品结论将在每日分析服务生成并通过引用校验后写入，当前版本不把自动归类冒充人工验证。');
  }
  out.push('\n## 单款深度画像');
  for (const platform of snapshot.platforms) {
    out.push(`\n### ${platform.name}`);
    for (const game of platform.games) {
      const p = profiles[game.key];
      out.push(`\n#### ${game.rank}. ${game.title}`, '', `**${game.developer ?? '开发者未知'}** · ${game.genre?.join(' / ') ?? ''} · ${game.platform === 'steam' ? `全球同时在线采集值 ${game.players ?? '未提供'}` : `${game.market ?? platform.market}榜位 ${game.rank}`} · ${formatPrice(game)} · [商店页](${game.store_url})`, '');
      if (game.images?.length) out.push(`![${esc(game.title)} 商店截图 1](${game.images[0]})`, '');
      out.push('**产品定位**', '', p.positioning, '', '**玩法与循环**', '', p.gameplay, '', '**系统联动**', '', p.systems, '', '**商业化**', '', p.monetization, '', '**成功机制假设**', '');
      for (const factor of p.success_factors) out.push(`- **${factor.title}：** ${factor.analysis}`);
      out.push('', '**风险**', '', ...p.risks.map(risk => `- ${risk}`), '', '**可借鉴的实验**', '', ...p.takeaways.map(item => `- ${item}`), '', '**玩家反馈样本**', '', `样本说明：${p.feedback.caveat}`);
      for (const polarity of ['positive', 'negative']) {
        if (p.feedback[polarity].length) out.push(`\n${polarity === 'positive' ? '正向主题' : '负向主题'}：`, ...p.feedback[polarity].map(theme => `- ${theme.theme}（评论：${theme.review_ids.map(id => `[${id}](${(game.reviews ?? []).find(r => String(r.id) === String(id))?.url ?? game.store_url})`).join('、')}）`));
      }
      if (game.review_error) out.push('', `评论采集备注：${game.review_error}`);
      out.push('', `截图和采集证据：${(game.images ?? []).map((url, i) => `[截图 ${i + 1}](${url})`).join(' · ') || '无'}。`, '', `来源：${p.sources.map(source => `[${source.label}](${source.url})`).join(' · ')}。`);
    }
  }
  out.push('\n## 解释边界', '', 'iOS 使用 Apple 美国区 Top Grossing Games 榜；Google Play 使用 AppBrain 美国区游戏畅销榜，属于第三方每日采集；Steam 使用 Valve 全球同时在线人数榜，并按游戏类型剔除 Wallpaper Engine 等桌面工具。三类指标口径和市场不同，不能横向比较收入。商店榜位、下载量、评分和在线人数都不是成功机制的因果证据。评论取自当前证据文件中注明的地区、语言、排序和数量；它们不是随机抽样，不代表总体玩家比例。商业化分析只区分商店事实与机制假设，不估计未公开的营收、留存或付费率。');
  return out.join('\n') + '\n';
}

export async function writeReport(date, root = ROOT) {
  const bundle = await createBundle(date, root);
  const reportDir = path.join(root, 'reports');
  await fs.mkdir(reportDir, { recursive: true });
  const markdown = renderMarkdown(bundle);
  await fs.writeFile(path.join(reportDir, `${date}.md`), markdown);
  await fs.writeFile(path.join(reportDir, `${date}.json`), JSON.stringify(bundle, null, 2) + '\n');
  await fs.writeFile(path.join(root, 'SUMMARY.md'), markdown);
  let index = [];
  try { index = JSON.parse(await fs.readFile(path.join(reportDir, 'index.json'), 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const entry = { date, markdown: `${date}.md`, data: `${date}.json`, games: 60, generated_at: bundle.generated_at };
  index = [entry, ...index.filter(item => item.date !== date)].sort((a, b) => b.date.localeCompare(a.date));
  await fs.writeFile(path.join(reportDir, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log(`Wrote reports/${date}.md and reports/${date}.json`);
  return bundle;
}

if (process.argv[1] === import.meta.filename) await writeReport(process.env.REPORT_DATE ?? new Date().toISOString().slice(0, 10));
