import fs from 'node:fs/promises';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const HAN = /\p{Script=Han}/gu;
export const hanCount = value => (String(value ?? '').match(HAN) ?? []).length;
export const asText = value => typeof value === 'string' ? value : '';

export async function readJson(file) {
  return JSON.parse(await fs.readFile(file, 'utf8'));
}

export async function readSnapshot(date, root = ROOT) {
  return readJson(path.join(root, 'data', 'evidence', date, 'snapshot.json'));
}

export function profileChineseText(profile) {
  return [profile.positioning, profile.gameplay, profile.systems, profile.monetization,
    ...(profile.success_factors ?? []).flatMap(x => [x.title, x.analysis]),
    ...(profile.risks ?? []), ...(profile.takeaways ?? []),
    ...(profile.feedback?.positive ?? []).map(x => x.theme),
    ...(profile.feedback?.negative ?? []).map(x => x.theme), profile.feedback?.caveat]
    .map(asText).join(' ');
}

export function validateProfile(game, profile, date) {
  const errors = [];
  const need = (ok, message) => { if (!ok) errors.push(message); };
  need(profile && typeof profile === 'object' && !Array.isArray(profile), 'profile must be an object');
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return errors;
  need(profile.key === game.key, `key must equal ${game.key}`);
  need(profile.title === game.title, `title must equal ${game.title}`);
  need(profile.researched_at === date, `researched_at must equal ${date}`);
  need(asText(profile.analyst).trim().length > 0, 'analyst is required');
  need(asText(profile.positioning).length >= 100, 'positioning must have at least 100 characters');
  need(asText(profile.gameplay).length >= 120, 'gameplay must have at least 120 characters');
  need(asText(profile.systems).length >= 100, 'systems must have at least 100 characters');
  need(asText(profile.monetization).length >= 100, 'monetization must have at least 100 characters');
  need(hanCount(profileChineseText(profile)) >= 900, `Chinese analysis needs >=900 Han characters (has ${hanCount(profileChineseText(profile))})`);
  need(Array.isArray(profile.success_factors) && profile.success_factors.length >= 3, 'needs at least 3 success factors');
  need(Array.isArray(profile.risks) && profile.risks.length >= 2, 'needs at least 2 risks');
  need(Array.isArray(profile.takeaways) && profile.takeaways.length >= 2, 'needs at least 2 takeaways');
  for (const [i, factor] of (profile.success_factors ?? []).entries()) {
    need(asText(factor.title).trim().length > 0 && asText(factor.analysis).length >= 50, `success factor ${i + 1} needs a title and analysis`);
  }
  need(Array.isArray(game.images) && game.images.some(url => /^https?:\/\//.test(url)), 'snapshot must include at least one screenshot URL');
  need(Array.isArray(profile.sources) && profile.sources.length >= 2, 'needs at least 2 sources');
  for (const [i, source] of (profile.sources ?? []).entries()) {
    need(asText(source.label).trim().length > 0 && /^https?:\/\//.test(asText(source.url)), `source ${i + 1} needs label and http(s) URL`);
  }
  const reviewIds = new Set((game.reviews ?? []).map(review => String(review.id)));
  const feedback = profile.feedback ?? {};
  need(asText(feedback.caveat).length >= 20, 'feedback caveat must describe sample limits');
  for (const polarity of ['positive', 'negative']) {
    need(Array.isArray(feedback[polarity]), `feedback.${polarity} must be an array`);
    for (const [i, theme] of (feedback[polarity] ?? []).entries()) {
      need(asText(theme.theme).trim().length > 0, `feedback.${polarity}[${i}] needs a theme`);
      need(Array.isArray(theme.review_ids) && theme.review_ids.length > 0, `feedback.${polarity}[${i}] needs at least one review ID`);
      for (const id of (theme.review_ids ?? [])) need(reviewIds.has(String(id)), `unknown ${polarity} review ID: ${id}`);
    }
  }
  if (!(game.reviews ?? []).length) {
    need((feedback.positive ?? []).length === 0 && (feedback.negative ?? []).length === 0, 'cannot claim sampled feedback when no reviews exist');
  }
  return errors;
}

export async function locateProfile(key, date, root = ROOT) {
  const dated = path.join(root, 'data', 'profiles', date, `${key}.json`);
  try { return await readJson(dated); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const flat = path.join(root, 'data', 'profiles', `${key}.json`);
  try {
    const profile = await readJson(flat);
    return profile.researched_at === date ? profile : null;
  } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

export async function validateCorpus(snapshot, date, root = ROOT) {
  const errors = [];
  const platforms = snapshot?.platforms ?? [];
  if (platforms.length !== 3) errors.push(`expected 3 platforms, got ${platforms.length}`);
  const allGames = platforms.flatMap(p => p.games ?? []);
  if (allGames.length !== 60) errors.push(`expected 60 games, got ${allGames.length}`);
  const allKeys = new Set(allGames.map(g => g.key));
  if (allKeys.size !== allGames.length) errors.push('game keys are not unique');
  for (const platform of platforms) {
    if ((platform.games ?? []).length !== 20) errors.push(`${platform.name} must contain 20 games`);
    for (const [i, game] of (platform.games ?? []).entries()) {
      if (game.rank !== i + 1) errors.push(`${game.key} rank/order mismatch: ${game.rank}`);
      const profile = await locateProfile(game.key, date, root);
      if (!profile) errors.push(`${game.key}: profile missing for ${date}`);
      else for (const issue of validateProfile(game, profile, date)) errors.push(`${game.key}: ${issue}`);
    }
  }
  return errors;
}

if (process.argv[1] === import.meta.filename) {
  const date = process.argv[2] ?? new Date().toISOString().slice(0, 10);
  const snapshot = await readSnapshot(date);
  const problems = await validateCorpus(snapshot, date);
  if (problems.length) { console.error(`Validation failed (${problems.length} issues):\n- ${problems.join('\n- ')}`); process.exitCode = 1; }
  else console.log(`Validated ${snapshot.platforms.length} platforms and 60 profiles for ${date}.`);
}
