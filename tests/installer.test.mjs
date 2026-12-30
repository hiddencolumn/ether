// Air-gapped browser double. Uses the unmodified inline installer script.
// This process never imports USB libraries or accesses real hardware.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import vm from 'node:vm';

const page=readFileSync(new URL('../Install-ETHER.html',import.meta.url),'utf8');
const js=page.split('<script>')[1].split('</script>')[0];
const appEnd=0x6800, boot=0xaaaa, stock=0xc52b;
const hash=(data,format='hex')=>createHash('sha256').update(data).digest(format);
const expected=[
  '8365c9c776509506096de392019c8e81759a7183ddc2d14a9144dad77e3b6f90',
  '887fd3eaa5c331f24fc3f4021b46ea97ab69ab253e6a49a046dffd149d0873b9'
];
const event=(name,data)=>Object.assign(new Event(name),data);
const tick=()=>new Promise(done=>setImmediate(done));
async function until(fn){
  for(let i=0;i<800;i++){
    if(fn())return;
    await new Promise(done=>setTimeout(done,1));
  }
  throw Error('Mock USB step did not finish.');
}

test('Single offline installer with exact script hash and two pinned ETHER applications',()=>{
  const guide=readFileSync(new URL('../docs/windows.md',import.meta.url),'utf8');
  for(const source of [page,readFileSync(new URL('../ETHER-v2.html',import.meta.url),'utf8')]){
    assert.ok(guide.includes(hash(source)),'Refresh docs/windows.md file integrity table');
  }
  assert.equal((page.match(/<script/g)||[]).length,1);
  assert.ok(page.includes("script-src 'sha256-"+hash(js,'base64')+"';"));
  assert.ok(page.includes("connect-src 'none'"));
  assert.doesNotMatch(js,/\b(fetch|eval|WebSocket|XMLHttpRequest|sendBeacon|sendFeatureReport|FileReader)\b/);
  assert.doesNotMatch(page,/<input[^>]*type="file"/i);
  const apps=[...js.matchAll(/data:'([A-Za-z0-9+/=]{4000,})'/g)].map(m=>Buffer.from(m[1],'base64'));
  assert.deepEqual(apps.map(a=>a.length),[3602,3630]);
  assert.deepEqual(apps.map(a=>hash(a)),[
    '7e1869f483c93ff09b99372aaa1d4c38810b2f3aaf26e677d625d5f13079a6fe',
    '7300f1134f2bfc618bfdc7d513a5b7aadca7a5e1f4c5f8b3a6267a9035c955f1'
  ]);
});

async function rig(o={}){
  const e=Object.fromEntries([...page.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],{
    value:'',checked:false,disabled:false,textContent:'',hidden:false,style:{},dataset:{},replaceChildren(){}
  }]));
  const doc={getElementById:id=>e[id],createElement:()=>({style:{}}),hidden:false};
  const w=Object.assign(new EventTarget(),{isSecureContext:true,crypto:webcrypto});
  w.top=w;
  const hid=new EventTarget(), memory=Buffer.alloc(0x8000,0x55);
  const trace={picks:[],changes:0,restarts:0,ops:0,hashes:[],erases:0,fields:0,boards:0};
  let clock=0, active, failures=[],locked=false;
  const locks={request:async(key,opts,fn)=>{
    assert.equal(key,'ether-cu0007-a2-write');
    if(locked||o.locked)return fn(null);
    locked=true;
    try{await fn({})}finally{locked=false}
  }};
  function unplug(d,next=null){
    d.opened=false;active=next;
    hid.dispatchEvent(event('disconnect',{device:d}));
  }
  function report(d,arr,id=0){
    // Include a nonzero byte offset so buffer and view bounds must agree.
    const raw=Uint8Array.of(0xab,...arr,0xcd);
    d.dispatchEvent(event('inputreport',{device:d,reportId:id,data:new DataView(raw.buffer,1,arr.length)}));
  }
  function device(pid){
    const meter=pid===1;
    const r={reportId:pid===stock?16:0,items:[{reportSize:8,reportCount:pid===boot?32:pid===stock?6:48}]};
    const d=Object.assign(new EventTarget(),{
      vendorId:meter?0x1209:0x046d,productId:pid,opened:false,
      collections:[{usagePage:meter?0xff45:0xff00,usage:1,inputReports:[r],outputReports:meter?[]:[r],featureReports:[],children:[]}],
      async open(){d.opened=true},async close(){d.opened=false},
      async sendReport(id,p){
        try{
          assert.ok(locked&&d.opened&&active===d);
          assert.equal(meter,false);
          assert.equal(id,r.reportId);
          if(pid===stock){
            if(p[1]===128){
              assert.deepEqual([...p],[255,128,240,73,67,80]);
              trace.changes++;unplug(d,updater);return;
            }
            assert.deepEqual([...p],[255,129,241,p[3],0,0]);
            trace.fields++;
            const field=p[3],v={1:[18,3],2:[0,37],4:[2,21]}[field];
            if(field===o.changedField)v[1]++;
            report(d,[255,129,241,field,...v],16);
            return;
          }
          assert.equal(p.length,32);
          const b=new Uint8Array(32),a=p[1]*256+p[2],n=p[3];
          const str=s=>{b[3]=s.length;b.set(Buffer.from(s),4)};
          b[0]=p[0];
          switch(p[0]){
            case 128: b.set([6,0,0,103,255,o.map?1:2,0],3);trace.boards++;break;
            case 144: str(o.loader||'BOT01.02_B0015');break;
            case 64: str(o.chip||'nRF24LU1+ rev. A');break;
            case 112:
              trace.restarts++;
              if(trace.ops)trace.hashes.push(hash(memory.subarray(0,appEnd)));
              unplug(d,trace.ops?meterDevice:factory);
              return;
            default: {
              assert.ok(!e.progressBox.hidden&&[32,48].includes(p[0]));
              const previous=trace.ops++;
              const i=previous>=188?previous-188:previous;
              const last=previous>=188?188:187;
              if(o.lose===trace.ops){unplug(d);throw Error('USB lost')}
              if(o.timeout===trace.ops)return;
              if(o.reject===trace.ops){b[0]+=2;report(d,b);return}
              if(o.short===trace.ops){report(d,b.slice(0,8));return}
              if(p[0]===48){
                assert.ok(i<52&&a===i*512&&n===1&&a+512<=appEnd);
                memory.fill(255,a,a+512);trace.erases++;
              }else{
                assert.ok(i>=52&&n>0&&n<=28&&a+n<=appEnd&&a%512+n<=512);
                assert.equal(memory[0],255);
                assert.equal(a===0,i===last);
                if(!a){assert.equal(n,1);assert.equal(p[4],2)}
                assert.ok(memory.subarray(a,a+n).every(x=>x===255));
                memory.set(p.slice(4,4+n),a);
              }
            }
          }
          report(d,b);
        }catch(error){if(error.code==='ERR_ASSERTION')failures.push(error);throw error}
      }
    });
    return d;
  }
  const factory=device(stock),updater=device(boot),meterDevice=device(1);
  active=factory;
  hid.requestDevice=async({filters})=>{
    trace.picks.push(filters[0].productId);
    if(o.empty||filters[0].productId!==active?.productId)return [];
    return [active];
  };
  hid.getDevices=async()=>o.duplicate?[active,device(active.productId)]:active?[active]:[];
  const env={
    window:w,document:doc,DOMException,location:{protocol:o.protocol||'file:'},
    navigator:{platform:o.platform||'Win32',hid,locks},crypto:webcrypto,performance:{now:()=>clock},
    atob,Uint8Array,DataView,clearTimeout,setTimeout:(fn,t)=>{
      const id=setTimeout(fn,t===1600||t===2600?1:t===2700?50:t);
      if(t>=8000)id.unref();
      return id;
    }
  };
  vm.runInNewContext(o.badImage?js.replace("data:'AgBO","data:'AgBZ"):js,env);
  await until(()=>e.title.textContent);
  function ready(){return e.primary.textContent!=='Working…'}
  async function idle(){
    await until(ready);await tick();
    if(failures.length)throw failures[0];
  }
  async function press(key='primary'){
    const b=e[key];
    if(!b.disabled&&!b.hidden)b.onclick();
    await idle();
  }
  function consent(code=''){
    e.ok.checked=true;e.ok.onchange();e.phrase.value=code;e.phrase.oninput();
  }
  async function pre(){
    await press();
    assert.equal(e.primary.textContent,'Enter update mode');
    assert.ok(e.primary.disabled);
    consent();await press();await press();
  }
  async function write(code='INSTALL TRIAL'){
    consent(code);await press();
  }
  async function monitor(){
    e.primary.onclick();
    await until(()=>e.title.textContent==='Checking meter reports'||ready());
    await tick();
  }
  const emit=b=>report(meterDevice,b);
  const feed=(seq,hit=0)=>emit([69,84,1,seq,16,42,hit,...Array(41).fill(0)]);
  function advance(ms){clock+=ms}
  function depart(ms=90000){advance(ms);unplug(meterDevice,updater)}
  async function completeTrial(){
    await monitor();feed(254);feed(255,1);feed(0);depart();await idle();
  }
  return {e,trace,doc,memory,updater,meterDevice,unplug,press,consent,pre,write,monitor,emit,feed,depart,
    completeTrial,idle,advance,locked:()=>locked};
}
test('Factory version, build and short bootloader field are required twice',async()=>{
  for(const k of [1,2,4]){
    for(const second of [false,true]){
      const o={},d=await rig(o);
      if(second){await d.press();d.consent()}
      o.changedField=k;
      await d.press();
      assert.equal(d.trace.changes,0);assert.equal(d.trace.ops,0);
      assert.equal(d.locked(),false);
      assert.match(d.e.note.textContent,/requires exactly|version changed/);
    }
  }
});
test('Offline validation blocks altered images, web hosting and non-Windows setups before USB access',async()=>{
  for(const o of [{badImage:true},{protocol:'https:'},{platform:'MacIntel'}]){
    const d=await rig(o);await d.press();
    assert.equal(d.e.title.textContent,'Setup unavailable');assert.equal(d.trace.picks.length,0);
  }
});
test('Picker cancellation, a conflicting tab or duplicate device causes zero changes',async()=>{
  for(const o of [{empty:true},{locked:true},{duplicate:true}]){
    const d=await rig(o);await d.press();
    assert.equal(d.trace.changes,0);assert.equal(d.trace.ops,0);assert.ok(!d.locked());
  }
});
test('Wrong updater, chip, range or extra device stops before erasure, including final rechecks',async()=>{
  for(const mismatch of [{loader:'BOT01.02_B9999'},{chip:'other board'},{map:true},{duplicate:true}]){
    for(const late of [false,true]){
      const o={},d=await rig(o);
      await d.press();d.consent();await d.press();
      if(!late)Object.assign(o,mismatch);
      await d.press();
      if(late){Object.assign(o,mismatch);await d.write()}
      assert.equal(d.trace.ops,0);assert.equal(d.trace.restarts,0);
    }
  }
});
test('Wrong confirmation, detached updater, foreground change and timeout are safe',async()=>{
  for(const stop of ['type','lost','hidden','time']){
    const d=await rig();await d.pre();
    if(stop==='lost')d.unplug(d.updater);
    if(stop==='hidden')d.doc.hidden=true;
    if(stop==='time')d.advance(180001);
    await d.write(stop==='type'?'DEDICATE METER':'INSTALL TRIAL');
    assert.equal(d.trace.ops,0);assert.equal(d.trace.restarts,0);
  }
});
test('Cancel before the trial requests stock restart without erasing anything',async()=>{
  const d=await rig();await d.pre();await d.press('cancel');
  assert.equal(d.trace.ops,0);assert.equal(d.trace.restarts,1);assert.ok(!d.locked());
});
test('Reject, timeout, malformed acknowledgement or unplug stops immediately without reset or retry',async()=>{
  for(const o of [{reject:1},{short:52},{timeout:53},{lose:120},{reject:188},{reject:189},{reject:377}]){
    const d=await rig(o);await d.pre();await d.write();
    const idx=Object.values(o)[0];
    if(idx>188){await d.completeTrial();await d.press();await d.write('DEDICATE METER')}
    await d.press();
    assert.equal(d.trace.ops,idx);assert.equal(d.trace.restarts,idx>188?1:0);
    assert.match(d.e.title.textContent,/Stop and keep/);
    assert.ok(d.memory.subarray(appEnd).every(v=>v===0x55));
  }
});
test('A status code, duplicate frames, malformed data or early disconnect cannot authorize continuous mode',async()=>{
  for(const fault of ['status','duplicates','bad','short','disconnect','restart']){
    const d=await rig();await d.pre();await d.write();await d.monitor();
    d.feed(7);d.feed(8);d.feed(fault==='duplicates'?8:9);
    if(fault==='status')d.emit([69,83,1,3,0,113,56,...Array(41).fill(0)]);
    if(fault==='bad')d.feed(10,17);
    if(fault==='short')d.emit([69,84,1]);
    if(fault==='restart')d.emit([69,83,1,...Array(45).fill(0)]);
    d.depart(fault==='disconnect'?3000:90000);await d.idle();
    assert.equal(d.trace.ops,188);assert.ok(d.e.primary.hidden);
    assert.match(d.e.title.textContent,/could not verify/);
  }
});
test('Empty trial picker permits a retry, and one restart of an acknowledged trial never writes again',async()=>{
  const o={},d=await rig(o);await d.pre();await d.write();
  o.empty=true;await d.press();assert.equal(d.e.primary.textContent,'Connect ETHER Meter');
  o.empty=false;d.depart();await d.press('cancel');await d.press();
  assert.equal(d.trace.ops,188);assert.equal(d.trace.restarts,2);assert.ok(d.e.cancel.hidden);
  await d.completeTrial();await d.press();await d.press('cancel');
  assert.equal(d.trace.ops,188);assert.equal(d.trace.restarts,2);
});
test('Returned updater must still match, even after a good trial',async()=>{
  const o={},d=await rig(o);await d.pre();await d.write();await d.completeTrial();
  o.chip='unexpected';await d.press();
  assert.equal(d.trace.ops,188);assert.ok(d.e.confirmBox.hidden);
});
test('Both complete transfers preserve all bytes outside the app, and success requires valid new reports',async()=>{
  const d=await rig();assert.equal(d.trace.picks.length,0);await d.pre();
  assert.equal(d.trace.fields,6);assert.equal(d.trace.boards,2);
  assert.equal(d.trace.ops,0);
  await d.write();
  assert.deepEqual(d.trace.hashes,[expected[0]]);
  assert.equal(d.trace.boards,3);assert.equal(d.trace.ops,188);
  assert.ok(d.e.dashboard.hidden);
  await d.completeTrial();await d.press();
  await d.write('INSTALL TRIAL');assert.equal(d.trace.ops,188);
  await d.write('DEDICATE METER');
  assert.deepEqual(d.trace.hashes,expected);
  assert.deepEqual(d.trace.picks,[stock,boot,1,boot]);
  assert.equal(d.trace.boards,6);assert.equal(d.trace.erases,104);
  assert.equal(d.trace.restarts,2);assert.equal(d.trace.ops,377);
  assert.ok(d.memory.subarray(appEnd).every(v=>v===0x55));
  assert.ok(d.e.dashboard.hidden);
  await d.monitor();d.emit([69,83,1,...Array(45).fill(0)]);
  d.feed(1);d.feed(1);d.feed(2);
  assert.ok(d.e.dashboard.hidden);d.feed(3);await d.idle();
  assert.ok(!d.e.dashboard.hidden);assert.ok(!d.meterDevice.opened);assert.ok(!d.locked());
});
