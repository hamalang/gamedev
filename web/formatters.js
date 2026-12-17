export function formatPrice(game) {
  if (game.is_free === true) return '免费';
  const raw = game.price;
  if (raw === null || raw === undefined || typeof raw === 'boolean' || String(raw).trim() === '') return '价格未提供';
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount < 0) return '价格未提供';
  if (amount === 0) return game.is_free === false ? '价格未提供' : '免费';
  return `${game.currency || ''} ${amount.toFixed(2)}`.trim();
}
