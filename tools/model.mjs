// Use the exact JavaScript shipped in our single-file dashboard. Only local
// source is compiled. Imported measurement strings are always ordinary data.
import {readFileSync} from 'node:fs';
export const html = readFileSync(new URL('../ETHER-v2.html',import.meta.url),'utf8').replace(/\r\n?/g,'\n');
const script=html.split('<script>')[1].split('</script>')[0];
function between(start,end) {
  const a=script.indexOf(start);
  const b=script.indexOf(end,a);
  if(a<0 || b<=a) throw Error('Dashboard boundary changed. Update tools/model.mjs.');
  return script.slice(a,b);
}

const parts=[
  "'use strict';",
  between('class EtherModel {','const $=id=>'),
  between('const num=n=>','const text='),
  between('const filter={vendorId:','function breakData(){'),
  between('function decodeRecording(source){','let openingFile='),
  'return {EtherModel,PatternModel,decodeRecording,mhz,matches};'
];
export const {EtherModel,PatternModel,decodeRecording,mhz,matches}=new Function(parts.join('\n'))();

export function summarize(csv) {
  const {rows,length}=decodeRecording(csv);
  const model=new EtherModel();
  const counts=Array(42).fill(0), events=[];
  let gaps=0;
  for(const row of rows) {
    if(row.gap) { model.gap(); gaps++; }
    row.v.forEach((value,i)=>{counts[i]+=value});
    const change=model.push(row.v,row.t);
    if(change) events.push({at_ms:row.offset,event:change.type,kind:change.kind,
      frequency_mhz:change.index<0?null:mhz(change.index)});
  }
  const hits=counts.reduce((a,b)=>a+b,0);
  const checks=rows.length*16*42;
  return {sweeps:rows.length,elapsed_ms:length,gaps,checks,hits,
          hit_percent:+(100*hits/checks).toFixed(6),
          busiest_mhz:hits?mhz(counts.indexOf(Math.max(...counts))):null,
          events};
}
