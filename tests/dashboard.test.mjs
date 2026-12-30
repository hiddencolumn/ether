import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {html,decodeRecording,EtherModel,PatternModel,summarize,mhz,matches} from '../tools/model.mjs';

const fixture=name=>readFileSync(new URL('../examples/'+name+'.csv',import.meta.url),'utf8');
const real=fixture('first-session'), step=fixture('step-change');
const [header,first,second]=real.trimEnd().split(/\r?\n/);
const lines=(...rows)=>[header,...rows].join('\n');
function field(row,i,value){
  const a=row.split(',');
  a[i]=String(value);
  return a.join(',');
}

test('one inline script, correct content security policy hash, no USB writes',()=>{
  const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length,1);
  assert.equal(scripts[0][1],'');
  const js=scripts[0][2];
  const sha=createHash('sha256').update(js).digest('base64');
  assert.ok(html.includes("script-src 'sha256-"+sha+"';"));
  assert.ok(html.includes("connect-src 'none'"));
  assert.doesNotMatch(js,/\b(sendReport|sendFeatureReport|fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
  assert.doesNotThrow(()=>new Function(js)); // Parse without starting WebHID.
});

test('replay of a real capture, including six wraps and no gaps',()=>{
  assert.deepEqual(summarize(real),{sweeps:1534,elapsed_ms:342834,gaps:0,checks:1030848,
    hits:593,hit_percent:0.057525,busiest_mhz:2402,events:[]});
  const {rows,relative}=decodeRecording(real);
  assert.equal(relative,true);
  assert.equal(rows.filter(r=>r.seq===0).length,6);
  assert.equal(rows.filter(r=>r.hits>0).length,462);
  assert.equal(mhz(0),2400);
  assert.equal(mhz(41),2482);
});

test('the synthetic step opens and clears exactly one frequency alert',()=>{
  assert.deepEqual(summarize(step).events,[
    {at_ms:72352,event:'start',kind:'frequency',frequency_mhz:2452},
    {at_ms:88480,event:'end',kind:'frequency',frequency_mhz:2452}
  ]);
});

test('a gap interrupts confirmation of a sustained change',()=>{
  const model=new EtherModel();
  const push=n=>model.push([n,...Array(41).fill(0)],(tick++)*224);
  let tick=0;
  for(let i=0;i<269;i++) assert.equal(push(0),null);
  assert.equal(model.ready,false);
  push(0);
  assert.equal(model.ready,true);
  for(let i=0;i<18;i++) assert.equal(push(1),null);
  model.gap();
  for(let i=0;i<35;i++) assert.equal(push(1),null);
  assert.equal(push(1).type,'start');
});

test('a single burst does not trigger an alert',()=>{
  const model=new EtherModel();
  for(let i=0;i<324;i++){
    const v=Array(42).fill(i===289?16:0);
    assert.equal(model.push(v,224*i),null);
  }
});

test('CSV gaps include missing indices, sequence jumps, delays and explicit flags',()=>{
  for(const [key,n] of [[0,2501],[0,30000],[1,4],[2,200],[3,1]]){
    assert.equal(decodeRecording(lines(first,field(second,key,n))).rows[1].gap,true);
  }
  assert.equal(decodeRecording(lines(field(first,2,255),field(second,2,0))).rows[1].gap,false);
  assert.equal(decodeRecording(lines(first,field(second,0,2500))).rows[1].gap,false);
});

test('reject out-of-range fields, repeated numbers, bad headers and 4,097 rows',()=>{
  for(const [key,n] of [[0,'-1'],[1,0],[2,256],[3,2],[4,17],[5,-1],[46,17],[6,'=1+2']]){
    assert.throws(()=>decodeRecording(lines(field(first,key,n))));
  }
  assert.throws(()=>decodeRecording(lines(first,first)));
  assert.throws(()=>decodeRecording(lines(first).replace('2400_MHz_hits','other')));
  assert.throws(()=>decodeRecording(lines(...Array(4097).fill(first))),/4,096/);
  assert.throws(()=>decodeRecording(header));
});

test('UTC CSV format, optional BOM, strict calendar and source validation',()=>{
  const utc='\uFEFFsource,received_utc,sweep,sequence,gap_before,samples_per_point,'+
    header.split(',').slice(5).join(',')+'\r\nmeter,2026-01-01T00:00:00.123Z,'+first.split(',').slice(1).join(',');
  assert.equal(decodeRecording(utc).relative,false);
  assert.throws(()=>decodeRecording(utc.replace('2026-01-01','2026-02-30')));
  assert.throws(()=>decodeRecording(utc.replace('meter,','bad,')));
});

test('HID descriptor rejects wrong identities, writes, multiple collections and wrong lengths',()=>{
  const input={reportId:0,items:[{reportSize:8,reportCount:48}]};
  const c={usagePage:0xff45,usage:1,inputReports:[input],outputReports:[],featureReports:[]};
  // Shared private bench ID, never an identity proof or a production allocation.
  const d={vendorId:0x1209,productId:1,collections:[c]};
  assert.equal(matches(d),true);
  for(const altered of [{vendorId:0x046d,productId:0xc52b},{productId:2},{collections:[c,c]}])
    assert.equal(matches({...d,...altered}),false);
  for(const change of [{usage:2},{usagePage:0xff46},{children:[c]},{outputReports:[input]},
    {featureReports:[input]},{inputReports:[{...input,reportId:1}]},
    {inputReports:[{...input,items:[{reportSize:8,reportCount:47}]}]}])
    assert.equal(matches({...d,collections:[{...c,...change}]}),false);
});

test('patterns require repeated rest and activity windows',()=>{
  const window=value=>Array.from({length:54},()=>[value,...Array(41).fill(0)]);
  const pair=()=>({rest:window(0),active:window(1)});
  const fit=PatternModel.fit([pair(),pair(),pair()]);
  assert.equal(PatternModel.valid(fit),true);
  assert.ok(PatternModel.score(fit,window(1))>=70);
  assert.equal(PatternModel.score(fit,window(0)),0);
  assert.equal(PatternModel.fit([pair()]).ok,false);
  assert.equal(PatternModel.fit(Array.from({length:3},()=>({rest:window(0),active:window(0)}))).ok,false);
  assert.equal(PatternModel.score(fit,window(17)),0);
});
