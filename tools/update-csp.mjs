// A script edit changes the hash accepted by the browser. Only update that hash.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
if(process.argv.length>3||(process.argv[2]&&process.argv[2]!=='--installer')) throw Error('Use --installer or no arguments.');
const file = process.argv[2] ? 'Install-ETHER.html' : 'ETHER-v2.html';
const path = new URL('../'+file, import.meta.url);
const source = readFileSync(path, 'utf8');
const code = [...source.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const policy = /script-src 'sha256-[a-zA-Z0-9+/=]+'/g;
if(code.length!==1 || source.match(policy)?.length!==1)
  throw Error('Expected exactly one inline script and one script hash.');
const sha = createHash('sha256').update(code[0][1].replace(/\r\n?/g,'\n')).digest('base64');
const next = source.replace(policy,"script-src 'sha256-"+sha+"'");
if(next!==source) writeFileSync(path,next);
console.log(file+'  sha256-'+sha);
