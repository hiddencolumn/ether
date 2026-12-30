import {readFileSync,statSync} from 'node:fs';
import {summarize} from './model.mjs';
try {
  const file=process.argv[2];
  if(!file || process.argv.length!==3) throw Error('Usage: node tools/summarize.mjs path/to/file.csv');
  const info=statSync(file);
  if(!info.isFile() || info.size>1600000) throw Error('Expected a CSV file up to 1,600,000 bytes.');
  console.log(JSON.stringify(summarize(readFileSync(file,'utf8')),null,2));
} catch(error) {
  console.error(error.message);
  process.exitCode=1;
}
