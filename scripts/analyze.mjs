import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, readSnapshot, validateProfile, validateCorpus } from './validate.mjs';

const API_URL = process.env.LLM_CHAT_COMPLETIONS_URL || 'https://api.openai.com/v1/chat/completions';
const MODEL = process.env.LLM_MODEL;
const API_KEY = process.env.LLM_API_KEY;
const PROVIDER = (process.env.LLM_PROVIDER || (API_KEY ? 'openai' : 'copilot')).toLowerCase();
const COPILOT_CLI = process.env.COPILOT_CLI_PATH || 'copilot';
const DATE = process.env.REPORT_DATE || new Date().toISOString().slice(0, 10);
const CONCURRENCY = Math.max(1, Math.min(6, Number(process.env.ANALYSIS_CONCURRENCY || 2)));

function textContent(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(item => item?.text || '').join('');
  return '';
}
function parseJson(content) {
  const cleaned = content.trim().replace(/^[\u0060]{3}(?:json)?\s*/i, '').replace(/\s*[\u0060]{3}$/, '');
  try { return JSON.parse(cleaned); }
  catch (error) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(cleaned.slice(start, end + 1)); }
      catch (nestedError) {
        nestedError.copilotOutput = cleaned;
        throw nestedError;
      }
    }
    error.copilotOutput = cleaned;
    throw error;
  }
}
function invokeCopilot(messages) {
  const system = messages.filter(message => message.role === 'system').map(message => String(message.content || '').trim()).filter(Boolean).join('\n\n');
  const prompt = messages.filter(message => message.role !== 'system').map(message => String(message.content || '').trim()).filter(Boolean).join('\n\n');
  const fullPrompt = system ? `${system}\n\n${prompt}` : prompt;
  if (!fullPrompt) throw new Error('Copilot prompt is empty');
  const modelArgs = MODEL ? ['--model', MODEL] : [];
  return new Promise((resolve, reject) => {
    const child = spawn(COPILOT_CLI, ['-p', fullPrompt, '-s', '--no-ask-user', ...modelArgs], { env: process.env });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      if (!settled) { settled = true; reject(new Error('Copilot CLI timed out after 180000 ms')); }
    }, 180000);
    child.stdout.on('data', chunk => { stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', error => {
      clearTimeout(timer);
      if (!settled) { settled = true; reject(new Error(`Could not start Copilot CLI (${COPILOT_CLI}): ${error.message}`)); }
    });
    child.on('close', code => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      if (code !== 0) {
        const detail = stderr.trim().replace(/\s+/g, ' ').slice(0, 500);
        reject(new Error(`Copilot CLI exited with code ${code}${detail ? ': ' + detail : ''}`));
        return;
      }
      if (!stdout.trim()) { reject(new Error('Copilot CLI returned an empty response')); return; }
      resolve(stdout);
    });
  });
}

async function invoke(messages, maxTokens) {
  if (PROVIDER === 'copilot') {
    let last;
    let requestMessages = messages;
    let jsonRepairAttempts = 0;
    for (let attempt = 0; attempt < 4; attempt++) {
      try { return parseJson(await invokeCopilot(requestMessages)); }
      catch (error) {
        last = error;
        const message = String(error.message);
        if (error instanceof SyntaxError && jsonRepairAttempts < 2) {
          jsonRepairAttempts++;
          requestMessages = [
            ...messages,
            { role: 'assistant', content: error.copilotOutput || '' },
            { role: 'user', content: '你上一条回复无法解析为 JSON（' + message + '）。请保留原有分析和字段，修复 JSON 语法并重新输出完整对象。不要代码围栏、注释或额外说明。' }
          ];
          continue;
        }
        if (attempt === 3 || (!/rate|limit|timeout|temporar|5\d\d/i.test(message) && !message.includes('429'))) throw error;
        await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 5000));
      }
    }
    throw last;
  }
  if (PROVIDER !== 'openai') throw new Error(`Unsupported LLM_PROVIDER: ${PROVIDER}. Use copilot or openai.`);
  if (!API_KEY) throw new Error('LLM_API_KEY is required when LLM_PROVIDER=openai');
  if (!MODEL) throw new Error('LLM_MODEL is required when LLM_PROVIDER=openai');
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: MODEL, messages, temperature: 0.35, max_tokens: maxTokens, response_format: { type: 'json_object' } }),
        signal: AbortSignal.timeout(180000)
      });
      if (!response.ok) {
        const body = (await response.text()).slice(0, 400);
        const error = new Error('LLM HTTP ' + response.status + (body ? ': ' + body : ''));
        if (response.status === 429 || response.status >= 500) last = error;
        else throw error;
      } else {
        const data = await response.json();
        const content = textContent(data.choices?.[0]?.message?.content);
        if (!content) throw new Error('LLM response did not contain JSON content');
        return parseJson(content);
      }
    } catch (error) {
      if (error.name !== 'TimeoutError' && !String(error.message).includes('LLM HTTP 429') && !String(error.message).includes('LLM HTTP 5')) throw error;
      last = error;
    }
    if (attempt < 3) await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 3000));
  }
  throw last;
}

function gameEvidence(platform, game) {
  const allReviews = game.reviews || [];
  const positiveReviews = allReviews.filter(review => Number(review.score) >= 4).slice(0, 8);
  const negativeReviews = allReviews.filter(review => Number(review.score) <= 2).slice(0, 8);
  const selectedIds = new Set([...positiveReviews, ...negativeReviews].map(review => String(review.id)));
  const selectedReviews = [...positiveReviews, ...negativeReviews];
  for (const review of allReviews) {
    if (selectedReviews.length >= 20) break;
    if (!selectedIds.has(String(review.id))) { selectedReviews.push(review); selectedIds.add(String(review.id)); }
  }
  return {
    platform: platform.name, market: platform.market, metric: platform.metric, metric_detail: platform.metric_detail,
    source_url: platform.source_url, game: {
      key: game.key, id: game.id, rank: game.rank, raw_rank: game.raw_rank, title: game.title,
      developer: game.developer, genre: game.genre, store_url: game.store_url, images: game.images,
      description: (game.description || '').slice(0, 8000), short_description: game.short_description,
      version: game.version, updated: game.updated, release_date: game.release_date,
      rating: game.rating, rating_count: game.rating_count, price: game.price, currency: game.currency,
      is_free: game.is_free, installs: game.installs, offers_iap: game.offers_iap,
      iap_range: game.iap_range, contains_ads: game.contains_ads, players: game.players,
      peak_players: game.peak_players, rating_summary: game.rating_summary, review_method: game.review_method,
      review_error: game.review_error, sources: game.sources, images: game.images,
      review_sample_method: 'AI input uses up to 8 positive, up to 8 negative, then newest available reviews until 20; purposeful stratified subset of the full snapshot, not random.',
      reviews: selectedReviews.map(review => ({ id: String(review.id), score: review.score, date: review.date, text: String(review.text || '').slice(0, 450), url: review.url, helpful: review.helpful }))
    }
  };
}

function uniqueHttpUrls(values) {
  return [...new Set(values.filter(value => typeof value === 'string' && /^https?:\/\//.test(value)))];
}

function allowedSourceUrls(platform, game) {
  return uniqueHttpUrls([
    platform.source_url,
    game.store_url,
    ...(game.sources || []).map(source => source?.url),
    ...(game.reviews || []).map(review => review?.url)
  ]);
}

// Models occasionally copy an invented review id or a source URL from a
// different game. Remove those unsupported claims before the strict validator
// runs, then let the repair prompt fill any missing evidence back in.
function normalizeProfile(profile, platform, game) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return profile;
  const reviewIds = new Set((game.reviews || []).map(review => String(review.id)));
  const feedback = profile.feedback;
  if (feedback && typeof feedback === 'object') {
    for (const polarity of ['positive', 'negative']) {
      const themes = Array.isArray(feedback[polarity]) ? feedback[polarity] : [];
      feedback[polarity] = themes.flatMap(theme => {
        if (!theme || typeof theme !== 'object') return [];
        const rawIds = [...new Set((Array.isArray(theme.review_ids) ? theme.review_ids : [])
          .map(id => String(id)))];
        const ids = rawIds.filter(id => reviewIds.has(id));
        return rawIds.length === ids.length && typeof theme.theme === 'string' && theme.theme.trim() && ids.length
          ? [{ ...theme, review_ids: ids }] : [];
      });
    }
  }
  const sources = Array.isArray(profile.sources) ? profile.sources : [];
  const allowed = new Set(allowedSourceUrls(platform, game));
  const seen = new Set();
  const cleanSources = sources.flatMap(source => {
    if (!source || typeof source !== 'object') return [];
    const url = String(source.url || '');
    const label = String(source.label || '').trim();
    if (!label || !allowed.has(url) || seen.has(url)) return [];
    seen.add(url);
    return [{ ...source, label, url }];
  });
  // Always retain the two primary facts needed by the report, using URLs that
  // came directly from the collected snapshot. This is deterministic evidence
  // completion, not a generated citation.
  const canonicalSources = [
    { label: '当前游戏商店页', url: game.store_url },
    { label: '榜单源', url: platform.source_url }
  ];
  for (const source of canonicalSources) {
    if (source.url && allowed.has(source.url) && !seen.has(source.url)) {
      seen.add(source.url);
      cleanSources.push(source);
    }
  }
  profile.sources = cleanSources;
  return profile;
}

function profilePrompt(platform, game, date) {
  return [
    '你是游戏产品研究员，只研究下面这一款游戏。请从商店元数据、当前截图 URL 和指定评论样本中做独立分析。',
    '返回纯 JSON 对象，不要代码围栏，严格符合下列字段：key,title,researched_at,analyst,positioning,gameplay,systems,monetization,success_factors,risks,takeaways,feedback,sources。',
    '中文深度分析至少 900 个汉字；为避免边界误差，positioning、gameplay、systems、monetization 分别写到至少 180 个汉字。至少 3 个 success_factors（每项 title/analysis），2 个 risks，2 个 takeaways。',
    '玩法应写明操作、目标、失败代价、短局/日常/长期循环；系统讲资源、成长、活动、社交如何相连；商业化须把商店事实与推测分开，不推算营收或因果。成功机制写成由机制到行为再到可能结果的假设，并说明怎样验证。',
    'feedback 格式为 {positive:[{theme,review_ids}],negative:[{theme,review_ids}],caveat}。只能使用该游戏给出的真实评论 id；把评论归纳成中文主题，不伪造玩家意见。没有对应极性的证据则该数组可空并解释限制。Steam score 的 5/1 表示推荐/不推荐，不是星级。样本不足要清楚说明。',
    '截图 URL 是证据链接，无须下载；sources 至少包含当前游戏商店页和榜单源，且每个 URL 必须逐字复制给定材料中的 URL，不能自行拼接或引用其他游戏。review_ids 也必须逐字复制该游戏给出的评论 id。分析当前证据，未知的规则和数值明确标未知。',
    '游戏数据：\n' + JSON.stringify(gameEvidence(platform, game)),
    '输出必须设置 key 为 ' + game.key + '，title 为 ' + JSON.stringify(game.title) + '，researched_at 为 ' + date + '，analyst 为 daily_independent_analysis。'
  ].join('\n\n');
}

function repairPrompt(platform, game, date, profile, issues) {
  return [
    '上一版 JSON 未通过严格校验。请只输出修正后的完整 JSON，不要解释、不要代码围栏。',
    '逐条修复这些问题：\n- ' + issues.join('\n- '),
    '再次检查：positioning、gameplay、systems、monetization 各至少 180 个汉字；总中文至少 1200 个汉字；sources 至少 2 项且只能使用允许的 URL；feedback 中每个 review_id 只能来自允许的评论 id。不要缩写字段，不要省略字段。',
    '允许的 source URL：' + JSON.stringify(allowedSourceUrls(platform, game)),
    '允许的 review id：' + JSON.stringify((game.reviews || []).map(review => String(review.id))),
    '原始证据和字段要求：\n' + profilePrompt(platform, game, date),
    '上一版输出：\n' + JSON.stringify(profile)
  ].join('\n\n');
}

async function generateValidatedProfile(platform, game, date) {
  const baseMessages = [
    { role: 'system', content: '你输出严谨、具体的中文游戏研究报告。不得伪造事实、评论、评论编号或来源。只输出可解析 JSON。' },
    { role: 'user', content: profilePrompt(platform, game, date) }
  ];
  let profile = normalizeProfile(await invoke(baseMessages, 3500), platform, game);
  let issues = validateProfile(game, profile, date);
  for (let attempt = 1; issues.length && attempt <= 2; attempt++) {
    profile = normalizeProfile(await invoke([
      { role: 'system', content: '你是严格的 JSON 修复器。只返回完整、可解析的中文游戏研究画像 JSON。不得伪造评论编号或来源。' },
      { role: 'user', content: repairPrompt(platform, game, date, profile, issues) }
    ], 3500), platform, game);
    issues = validateProfile(game, profile, date);
    if (!issues.length) console.log('Repaired ' + game.key + ' on attempt ' + attempt);
  }
  if (issues.length) throw new Error(issues.join('; '));
  return profile;
}

async function mapLimit(items, limit, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const item = items[next++]; await fn(item); }
  }));
}

function validateSynthesis(synthesis, keys) {
  const errors = [];
  if (!Array.isArray(synthesis?.insights) || synthesis.insights.length < 4) errors.push('synthesis needs at least 4 insights');
  if (!Array.isArray(synthesis?.experiments) || synthesis.experiments.length < 3) errors.push('synthesis needs at least 3 experiments');
  if (typeof synthesis?.caveat !== 'string' || synthesis.caveat.length < 40) errors.push('synthesis caveat is missing');
  for (const insight of synthesis?.insights ?? []) {
    if (!insight.title || !insight.analysis || insight.analysis.length < 80) errors.push('each insight needs a substantive analysis');
    if (!Array.isArray(insight.game_keys) || insight.game_keys.length < 2) errors.push('each insight must cite at least 2 games');
    for (const key of insight.game_keys ?? []) if (!keys.has(key)) errors.push('unknown game key in synthesis: ' + key);
  }
  if (!synthesis?.experiments?.every(x => typeof x === 'string' && x.length >= 40)) errors.push('synthesis experiments need actionable detail');
  return errors;
}

export async function analyze(date = DATE) {
  if (PROVIDER === 'openai' && (!API_KEY || !MODEL)) throw new Error('LLM_PROVIDER=openai requires both LLM_API_KEY and LLM_MODEL.');
  if (PROVIDER === 'copilot') console.log('Using GitHub Copilot CLI for model inference' + (MODEL ? ` (${MODEL})` : ' (default model)') + '.');
  const snapshot = await readSnapshot(date);
  const targets = snapshot.platforms.flatMap(platform => platform.games.map(game => ({ platform, game })));
  if (targets.length !== 60) throw new Error('Expected 60 chart entries before independent analysis; got ' + targets.length);
  const outputDir = path.join(ROOT, 'data', 'profiles', date);
  await fs.mkdir(outputDir, { recursive: true });
  const failed = [];
  await mapLimit(targets, CONCURRENCY, async ({ platform, game }) => {
    try {
      const profile = await generateValidatedProfile(platform, game, date);
      await fs.writeFile(path.join(outputDir, game.key + '.json'), JSON.stringify(profile, null, 2) + '\n');
      console.log('Analyzed ' + game.key + ' (' + platform.name + ' #' + game.rank + ')');
    } catch (error) { failed.push({ key: game.key, error: error.message }); console.error('Failed ' + game.key + ': ' + error.message); }
  });
  if (failed.length) throw new Error(failed.length + ' game analyses failed validation; first: ' + failed[0].key + ' — ' + failed[0].error);

  const errors = await validateCorpus(snapshot, date);
  if (errors.length) throw new Error('Corpus validation failed:\n- ' + errors.slice(0, 12).join('\n- '));
  const brief = [];
  for (const { platform, game } of targets) {
    const profile = JSON.parse(await fs.readFile(path.join(outputDir, game.key + '.json'), 'utf8'));
    brief.push({ key: game.key, title: game.title, platform: platform.name, rank: game.rank, metric: platform.metric,
      success_factors: profile.success_factors.map(x => x.title), positive: profile.feedback.positive.map(x => x.theme), negative: profile.feedback.negative.map(x => x.theme), takeaways: profile.takeaways });
  }
  const synthesis = await invoke([
    { role: 'system', content: '你是跨平台游戏产品研究编辑。只基于提供的 60 份画像做综合，不新增未提供的事实。用中文输出 JSON。' },
    { role: 'user', content: '综合以下三种不同口径的市场榜单与60份单款画像。输出 JSON：{caveat,insights:[{title,analysis,game_keys}],experiments:[string]}。至少4条观察，每条至少80字并引用2个以上正确 game_keys；至少3项具体实验，写明指标。覆盖休闲/策略或竞技等不同循环，区分榜单口径，避免把相关关系说成因果。\n\n' + JSON.stringify(brief) }
  ], 2500);
  const synthesisErrors = validateSynthesis(synthesis, new Set(targets.map(x => x.game.key)));
  if (synthesisErrors.length) throw new Error('Synthesis validation failed: ' + synthesisErrors.join('; '));
  await fs.writeFile(path.join(outputDir, 'synthesis.json'), JSON.stringify(synthesis, null, 2) + '\n');
  console.log('Completed 60 independent profiles and cross-game synthesis for ' + date + '.');
  return { date, count: targets.length };
}

if (process.argv[1] === import.meta.filename) await analyze(process.env.REPORT_DATE);
