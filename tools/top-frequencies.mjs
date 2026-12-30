// Rank the three most active centers using the dashboard's CSV validator.
import { readFileSync, statSync } from 'node:fs';
import { decodeRecording, mhz } from './model.mjs';

try {
  const [,,path,...extra] = process.argv;
  if (!path || extra.length) throw Error('Usage: node tools/top-frequencies.mjs recording.csv');
  const info = statSync(path);
  if (!info.isFile() || info.size > 1_600_000) throw Error('Choose an ETHER CSV up to 1,600,000 bytes.');
  const { rows } = decodeRecording(readFileSync(path, 'utf8'));
  const counts = Array(42).fill(0);
  for (const { v } of rows) v.forEach((n, i) => { counts[i] += n; });
  const total = counts.reduce((a, b) => a + b, 0);
  const top = counts.map((hits, i) => ({mhz:mhz(i), hits}))
    .filter(x => x.hits > 0)
    .sort((a, b) => b.hits - a.hits || a.mhz - b.mhz)
    .slice(0, 3);
  const topHits = top.reduce((n, x) => n + x.hits, 0);
  console.log(JSON.stringify({sweeps:rows.length, total_hits:total, top, top_hits:topHits,
    share_of_hits_percent:total ? +(100*topHits/total).toFixed(2) : null}, null, 2));
} catch(error) {
  console.error(error.message);
  process.exitCode = 1;
}
