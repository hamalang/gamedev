import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { formatPrice } from '../web/formatters.js';
import { renderMarkdown } from '../scripts/report.mjs';
import { ROOT } from '../scripts/validate.mjs';

test('price labels distinguish free games, paid games, and unavailable prices', () => {
  const cases = [
    [{ is_free: true, price: null }, '免费'],
    [{ price: 0, currency: 'USD' }, '免费'],
    [{ price: '0', currency: 'USD' }, '免费'],
    [{ is_free: false, price: 14.99, currency: 'USD' }, 'USD 14.99'],
    [{ price: '9.9', currency: 'USD' }, 'USD 9.90'],
    [{ is_free: false, price: 0, currency: 'USD' }, '价格未提供'],
    [{ is_free: false, price: '0', currency: 'USD' }, '价格未提供'],
    [{ price: null }, '价格未提供'],
    [{}, '价格未提供'],
    [{ price: '' }, '价格未提供'],
    [{ price: '  ' }, '价格未提供'],
    [{ price: false }, '价格未提供'],
    [{ price: 'unavailable' }, '价格未提供'],
    [{ price: -1 }, '价格未提供']
  ];
  for (const [game, expected] of cases) assert.equal(formatPrice(game), expected, JSON.stringify(game));
});

test('the GTA V Legacy archive exports unavailable pricing in both the chart and detail', async () => {
  const bundle = JSON.parse(await fs.readFile(path.join(ROOT, 'reports/2026-12-17.json'), 'utf8'));
  const game = bundle.snapshot.platforms.flatMap(platform => platform.games).find(game => game.key === 'steam-271590');
  assert.ok(game);
  assert.equal(game.is_free, false);
  const lines = renderMarkdown(bundle).split('\n').filter(line =>
    (line.startsWith('| ') || line.startsWith('**')) && line.includes(`](${game.store_url})`)
  );
  assert.equal(lines.length, 2);
  for (const line of lines) {
    assert.match(line, /价格未提供/);
    assert.doesNotMatch(line, /免费/);
  }
});
