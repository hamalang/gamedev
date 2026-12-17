import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, readSnapshot, validateProfile } from '../scripts/validate.mjs';
import { renderMarkdown } from '../scripts/report.mjs';

const DATE = '2026-12-17';
const snapshot = await readSnapshot(DATE);

test('evidence snapshot contains the complete, ordered 20 × 3 chart set', () => {
  assert.equal(snapshot.platforms.length, 3);
  assert.equal(snapshot.platforms.flatMap(p => p.games).length, 60);
  for (const platform of snapshot.platforms) {
    assert.equal(platform.games.length, 20, platform.name);
    assert.deepEqual(platform.games.map(g => g.rank), Array.from({ length: 20 }, (_, i) => i + 1));
  }
});

test('saved independent profiles meet depth and game-local citation checks', async () => {
  const directory = path.join(ROOT, 'data', 'profiles');
  const files = (await fs.readdir(directory)).filter(name => name.endsWith('.json'));
  assert.ok(files.length >= 3);
  const games = new Map(snapshot.platforms.flatMap(p => p.games).map(game => [game.key, game]));
  for (const file of files) {
    const profile = JSON.parse(await fs.readFile(path.join(directory, file), 'utf8'));
    const game = games.get(profile.key);
    assert.ok(game, file + ' must refer to a listed game');
    assert.deepEqual(validateProfile(game, profile, DATE), [], file);
  }
});

test('unknown review IDs fail validation instead of being presented as evidence', async () => {
  const profile = JSON.parse(await fs.readFile(path.join(ROOT, 'data/profiles/ios-1623318294.json'), 'utf8'));
  const game = snapshot.platforms.find(p => p.id === 'ios').games.find(g => g.key === profile.key);
  const altered = structuredClone(profile);
  altered.feedback.positive[0].review_ids[0] = 'fabricated-review-id';
  assert.ok(validateProfile(game, altered, DATE).some(issue => issue.includes('unknown positive review ID')));
});

test('Markdown report keeps the screenshot, citations, and methodology in the export', () => {
  const game = { key:'ios-example', platform:'ios', rank:1, title:'示例游戏', developer:'工作室', genre:['益智'], store_url:'https://example.com/store', icon:'https://example.com/icon.png', images:['https://example.com/screenshot.png'], price:0, currency:'USD', rating:4.5, reviews:[{id:'review-1',url:'https://example.com/review/1'}], sources:[{label:'榜单',url:'https://example.com/chart'}] };
  const profile = { key:game.key,title:game.title,analyst:'test',researched_at:DATE,positioning:'定位',gameplay:'循环',systems:'系统',monetization:'商业化',success_factors:[],risks:[],takeaways:[],feedback:{positive:[{theme:'正向',review_ids:['review-1']}],negative:[],caveat:'评论样本有偏差，只能用于观察。'},sources:[{label:'商店',url:game.store_url}] };
  const markdown = renderMarkdown({ date:DATE, snapshot:{generated_at:'2026-12-17T00:00:00.000Z',platforms:[{id:'ios',name:'iOS',market:'美国',metric:'畅销榜',metric_detail:'采集指标说明',source_url:'https://example.com/chart',source_updated_at:null,collected_at:'2026-12-17T00:00:00.000Z',games:[game]}]},profiles:{[game.key]:profile},synthesis:null });
  assert.match(markdown, /示例游戏/);
  assert.match(markdown, /screenshot\.png/);
  assert.match(markdown, /review-1/);
  assert.match(markdown, /不能横向比较收入/);
});
