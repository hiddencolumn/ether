// Produce a replay-only copy of the V2 interface, without changing the offline application.
// The site receives this file alone. It never needs an installer or WebHID.
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {html, summarize} from './model.mjs';

const sha = js => createHash('sha256').update(js).digest('base64');
const recording = name => readFileSync(new URL('../examples/'+name+'.csv',import.meta.url),'utf8').replace(/\r\n?/g,'\n');

export function buildDemo(){
  const data = [recording('first-session'),recording('step-change')];
  const [real,step]=data.map(summarize);
  if(real.sweeps!==1534 || real.hits!==593 || real.gaps || step.events[0]?.frequency_mhz!==2452)
    throw Error('Review the demo samples before publishing.');
  let page=html;
  function replace(needle,replacement) {
    const before=page;
    page=page.replace(needle,()=>replacement);
    if(page===before) throw Error('Demo boundary changed: '+needle);
  }
  replace('<title>ETHER V2 · Radio monitor</title>',`<title>ETHER · Explore the 2.4 GHz band</title>
<meta name="description" content="Replay a real 2.4 GHz recording from a repurposed USB receiver. Explore 1,534 sweeps and compare them with a simulated alert.">`);
  replace('</style>',`
#connect,#showLearn,#showHistory,#settings,#loadFile,#export,#emptyOpen,#usbReports{display:none!important}
#demoSource{display:inline-flex;align-items:center;gap:7px;min-height:36px;text-decoration:none;border:1px solid #385560;padding:0 13px;color:var(--text);font-size:14px;font-weight:600;border-radius:9px}
#demoSource:hover{border-color:var(--mint);color:var(--mint)}
#demoNote{font-size:16px;color:#c1d5df;margin:0 0 15px;line-height:1.5}
#demoNote strong{color:var(--mint);font-weight:600}
#exitReplay{font-size:14px;padding:6px 11px;background:#193342;border:1px solid #355469;white-space:nowrap}
#exitReplay:hover{background:#22485c}
#transport .recordId{flex:0 0 auto}
#recordName{display:none}
#transport #play{background:#163445;border-color:#426c84;color:#bee0ff}
#demoSource:focus-visible{outline:2px solid var(--sky);outline-offset:3px}
@media(max-width:600px){#demoNote{font-size:14px;margin-bottom:10px}#exitReplay{font-size:13px;padding:6px 8px}#demoSource{min-height:35px;padding:4px 10px}}
@media(max-width:380px){#transport .recordId b{font-size:12px}#exitReplay{font-size:12px}}
</style>`);
  replace('<div class="row buttons"><div id="link"',`<div class="row buttons"><a href="https://github.com/hiddencolumn/ether" id="demoSource" rel="noopener noreferrer" target="_blank">GitHub</a><div id="link"`);
  replace('</header>',`</header>
<p id="demoNote" aria-live="polite"></p>`);
  replace('<b>CSV replay</b>','<b id="sampleName">Recorded session</b>');
  replace("const key='ether.radio.local.v1',hid=navigator.hid;\nconst supported=!!(window.isSecureContext&&hid?.getDevices&&hid?.requestDevice);",`const key='ether.demo',supported=false;
const localStorage={getItem(){return null},setItem(){},removeItem(){}};`);
  replace(/function noMeter\(list\)[\s\S]+?(?=function checkLink\(\))/, 'function connect(){}\n');
  // Use the dashboard's normal playback path and controls, with two embedded examples.
  const embedded=JSON.stringify(data).replaceAll('<','\\u003c');
  replace(/\$\('exitReplay'\)\.onclick=endRecording;[\s\S]+?(?=\n\}\)\(\);\n<\/script>)/,`syncSettings();list();
document.body.classList.add('reader');
status('offline');
const demos=${embedded};
let synthetic=false;
function sample(example) {
  if(replay)endRecording();
  synthetic=example;
  const capture=decodeRecording(demos[Number(example)]);
  beginRecording(capture,example?'Synthetic step':'First session');
  text('sampleName',example?'Synthetic alert':'Real recording');
  text('exitReplay',example?'Show recording':'Try alert example');
  $('exitReplay').title=example?'Return to the original recording':'Show a simulated increase at 2452 MHz';
  $('speed').value=example?'4':'16';
  if(example){
    $('demoNote').textContent='This simulated recording adds activity at 2452 MHz. Drag the timeline back to 1:00, then press Play to see the alert appear.';
    jumpTo(capture.rows.findIndex(row=>row.offset>=77000)+1);
  }else{
    $('demoNote').innerHTML='<strong>2.4 GHz around one desk.</strong> A repurposed Logitech USB receiver recorded 1,534 sweeps in under six minutes. Select a column to inspect it or press Play to replay the session.';
    changeView('sweeps');
    $('peakHit').click();
  }
}
$('exitReplay').onclick=()=>sample(!synthetic);
sample(false);
`);
  const script=page.split('<script>')[1].split('</script>')[0];
  if(/navigator\.hid|requestDevice\b|sendReport\b|sendFeatureReport\b|Install-ETHER|\bfetch\(/.test(page))
    throw Error('Unexpected hardware or network dependency in replay.');
  replace(/script-src 'sha256-[a-zA-Z0-9+/=]+'/, "script-src 'sha256-"+sha(script)+"'");
  return page;
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dir=new URL('../dist/',import.meta.url);
  mkdirSync(dir,{recursive:true});
  writeFileSync(new URL('index.html',dir),buildDemo());
  console.log('Replay built in dist/index.html');
}
