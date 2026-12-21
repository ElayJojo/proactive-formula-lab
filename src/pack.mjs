import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=name=>fs.readFileSync(name,'utf8'), b64=name=>fs.readFileSync(name).toString('base64');
const brand=read('src/brand.svg').replace('width="534" height="156" viewBox="0 0 534 156"','width="450" height="44" viewBox="42 58 450 44"').replaceAll('#6C6867','#ffffff').replaceAll('#111333','#ffffff');
fs.mkdirSync('docs',{recursive:true});
fs.writeFileSync('docs/.nojekyll','');
const result=await build({entryPoints:['src/app.js'],bundle:true,format:'iife',platform:'browser',minify:true,legalComments:'inline',write:false,loader:{'.glsl':'text','.webp':'dataurl','.wasm':'binary'},target:'es2021'});
let s=read('src/page.html');
for(const [token,data] of [
 ['___BRAND___',Buffer.from(brand).toString('base64')],['/*STYLE*/',read('src/style.css')+'\n'+read('src/studio.css')+'\n'+read('src/panels.css')],
 ['___FALLBACK___',b64('src/fallback.webp')], ['__REGULAR__',b64('src/noah-regular.woff2')],['__BOLD__',b64('src/noah-bold.woff2')],
 ['/*APP*/',result.outputFiles[0].text.replaceAll('</script','<\\/script')]
])s=s.replace(token,()=>data);
fs.writeFileSync('docs/index.html',s);
console.log('Lab 3D',Buffer.byteLength(s),'bytes');
