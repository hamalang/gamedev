import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from './validate.mjs';

const dist = path.join(ROOT, 'dist');
const reports = path.join(ROOT, 'reports');
const index = JSON.parse(await fs.readFile(path.join(reports, 'index.json'), 'utf8'));
if (!index.length) throw new Error('No dated reports exist. Run npm run report first.');
const latest = index[0];
const bundle = JSON.parse(await fs.readFile(path.join(reports, latest.data), 'utf8'));
await fs.rm(dist, { recursive: true, force: true });
await fs.mkdir(dist, { recursive: true });
await fs.cp(path.join(ROOT, 'web'), dist, { recursive: true });
await fs.cp(reports, path.join(dist, 'reports'), { recursive: true });
await fs.copyFile(path.join(ROOT, 'SUMMARY.md'), path.join(dist, 'SUMMARY.md'));
await fs.writeFile(path.join(dist, 'site.json'), JSON.stringify({ schema_version: 1, latest_date: latest.date, reports: index }, null, 2) + '\n');
await fs.writeFile(path.join(dist, 'latest.json'), JSON.stringify(bundle, null, 2) + '\n');
console.log('Built static site for ' + latest.date + ' (' + bundle.snapshot.platforms.reduce((n, p) => n + p.games.length, 0) + ' games).');
