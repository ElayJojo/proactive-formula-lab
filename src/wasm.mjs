import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const zig = process.env.ZIG || 'zig';
function compile(args) {
  const x = spawnSync(zig,args,{windowsHide:true,stdio:['ignore','pipe','inherit']});
  if(x.error) throw x.error;
  if(x.status!==0) throw new Error('Zig failed: '+args[0]);
  return x.stdout;
}
fs.mkdirSync('temp',{recursive:true});
fs.writeFileSync('temp/cream.o',compile(['clang','--target=wasm32-unknown-unknown','-c','-O3','-nostdlib','-ffreestanding','-fno-builtin','-fno-exceptions','-fno-rtti','cream.cpp','-o','-']));
const bytes=compile(['wasm-ld','--no-entry','--export=surface_map','--export=resolution','--export=advance','--export=disturb','--export=reset','--export-memory','--strip-all','temp/cream.o','-o','-']);
const test=new WebAssembly.Instance(new WebAssembly.Module(bytes),{}).exports;
console.log('Wasm',test.resolution(),bytes.length);
fs.writeFileSync('src/cream.wasm',bytes);
