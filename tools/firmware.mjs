// Run native simulations or ask SDCC to cross-compile and link in a temporary folder.
// Private bench descriptor only. 1209:0001 is shared. Never ship hardware with it.
import {mkdtempSync, readFileSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root = fileURLToPath(new URL('../firmware/', import.meta.url));
const target = ['main.c','board/clock.c','meter/ether_meter.c','radio/energy.c','usb/ether_usb.c'];
const files = target.map(name => resolve(root, name));
const run = (exe,args) => execFileSync(exe,args,{cwd:work,stdio:'inherit'});
const windows = process.platform==='win32';

function native() {
  const cc = process.env.CC || 'cc';
  for (const [name, ...files] of [
    ['meter','meter/ether_meter.c','meter/test_meter.c'],
    ['usb','usb/test_usb.c'],
    ['energy','tests/test_energy.c'],
    ['cycle','tests/test_cycle.c','meter/ether_meter.c']
  ]) {
    const exe = join(work,name+(windows?'.exe':''));
    run(cc,['-std=c99','-Wall','-Wextra','-Werror','-pedantic',
            ...files.map(f => resolve(root, f)), '-o',exe]);
    run(exe,[]);
  }
  // This is a syntax check. Only SDCC tests its own 8051 attributes and linker.
  run(cc,['-std=c99','-Wall','-Wextra','-Werror','-ffreestanding','-fsyntax-only',
    '-Wno-int-to-pointer-cast','-D__SDCC_mcs51=1','-D__code=','-D__xdata=',
    '-D__sfr=volatile unsigned char','-D__sbit=volatile unsigned char','-D__at(x)=',
    '-DETHER_VID=0xabac','-DETHER_PID=0xbdcd',...files]);
  console.log('Target branches passed native C syntax checks with peripheral attributes stubbed.');
}

function cross() {
  const installed = windows && [process.env.ProgramFiles,process.env['ProgramFiles(x86)']]
    .filter(Boolean).map(p=>join(p,'SDCC','bin','sdcc.exe')).find(p=>existsSync(p));
  const sdcc = process.env.SDCC || installed || 'sdcc';
  const flags=['-mmcs51','--model-small'];
  run(sdcc,['--version']);
  const objects=[];
  for(const source of files) {
    const obj=basename(source,'.c')+'.rel';
    run(sdcc,[...flags,'--std-sdcc99','-DETHER_VID=0x1209','-DETHER_PID=0x0001',
              '-c',source,'-o',obj]);
    objects.push(obj);
  }
  run(sdcc,[...flags,'--iram-size','256','--xram-loc','0x8000','--xram-size','2048',
            '--code-loc','0','--code-size','26622',...objects,'-o','ether.ihx']);
  const report=readFileSync(join(work,'ether.mem'),'utf8');
  const symbols=readFileSync(join(work,'ether.map'),'utf8');
  for(const name of ['_main','_ether_clock_poll','_energy_sample','_ether_meter_push','_ether_usb_send']) {
    if(!symbols.includes(name)) throw Error('Missing linked symbol '+name);
  }
  if(!readFileSync(join(work,'ether.ihx'),'utf8').trim().endsWith(':00000001FF'))
    throw Error('Missing end of Intel HEX stream');
  console.log(report);
  console.log('SDCC link check passed. Temporary output removed on exit. No hardware accessed.');
}

if (process.argv.length>3 || (process.argv.length===3 && process.argv[2]!=='--sdcc')) {
  console.error('Usage: node tools/firmware.mjs [--sdcc]');
  process.exit(2);
}
const work = mkdtempSync(join(tmpdir(),'ether-build-'));
try {
  if (process.argv[2] === '--sdcc') cross();
  else native();
} catch (error) {
  console.error(error.code==='ENOENT' ? 'Compiler unavailable. See firmware/README.md.' : error.message);
  process.exitCode=1;
} finally {
  rmSync(work,{recursive:true,force:true});
}
