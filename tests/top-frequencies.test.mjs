import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const local = file => fileURLToPath(new URL('../'+file, import.meta.url));
const cli = local('tools/top-frequencies.mjs');
const run = path => spawnSync(process.execPath, [cli, path], { encoding:'utf8' });
const real = local('examples/first-session.csv');
const header = readFileSync(real, 'utf8').split(/\r?\n/)[0];

function parse(file) {
  const child = run(file);
  assert.equal(child.status, 0, child.stderr);
  return JSON.parse(child.stdout);
}
test('Ranking places the three largest counts in descending order', () => {
  assert.deepEqual(parse(real), {
    sweeps:1534, total_hits:593,
    top:[{mhz:2402,hits:121},{mhz:2426,hits:105},{mhz:2480,hits:90}],
    top_hits:316, share_of_hits_percent:53.29
  });
});
test('The synthetic step ranks first, with lower frequencies first on a tie', () => {
  const data = parse(local('examples/step-change.csv'));
  assert.deepEqual(data.top,[{mhz:2452,hits:72},{mhz:2402,hits:17},{mhz:2426,hits:17}]);
  assert.equal(data.total_hits,122);
});
test('An empty band has no ranked centers, and invalid input fails',t=>{
  const dir = mkdtempSync(join(tmpdir(),'ether-rank-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'session.csv');
  writeFileSync(path,header+'\n0,1,37,0,16'+',0'.repeat(42)+'\n');
  assert.deepEqual(parse(path),{sweeps:1,total_hits:0,top:[],top_hits:0,share_of_hits_percent:null});
  writeFileSync(path,'invalid header\n');
  assert.equal(run(path).status,1);
});
