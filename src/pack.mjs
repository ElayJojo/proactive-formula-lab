import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = name => fs.readFileSync(name,'utf8');
const b64 = name => fs.readFileSync(name).toString('base64');
const brand = read('src/brand.svg')
  .replace('width="534" height="156" viewBox="0 0 534 156"','width="450" height="44" viewBox="42 58 450 44"')
  .replaceAll('#6C6867','#ffffff').replaceAll('#111333','#ffffff');
const common = {
  '___BRAND___':Buffer.from(brand).toString('base64'),
  '__REGULAR__':b64('src/noah-regular.woff2'),
  '__BOLD__':b64('src/noah-bold.woff2'),
};
async function pack(dir,entry,styles,extra) {
  const result = await build({
    entryPoints:['src/'+dir+entry], bundle:true, format:'iife', platform:'browser',
    minify:true, legalComments:'inline', write:false, target:'es2021',
    loader:{'.glsl':'text','.webp':'dataurl','.wasm':'binary'},
  });
  const replacements = {
    '/*STYLE*/':['theme',...styles].map(file=>read('src/'+file+'.css')).join('\n'),
    ...common, ...extra, '/*APP*/':result.outputFiles[0].text.replaceAll('</script','<\\/script'),
  };
  let html = read('src/'+dir+'page.html');
  for (const [token,value] of Object.entries(replacements)) {
    if (!html.includes(token)) throw new Error('Missing token '+token+' in '+dir+'page.html');
    html = html.replace(token,()=>value);
  }
  const dest='docs/'+dir+'index.html';
  fs.writeFileSync(dest,html);
  console.log(dest,Buffer.byteLength(html),'bytes');
}

// Only the pinned public fixture may enter the offline dashboard. No API,
// application state, tracking or runtime fetch is needed, including on file://.
const name='snapshot.385008a4b6dcfc822a0a7014ee2417a0dc1bf198745c70ee0e3446f3cc57d3e3.json';
const file=read('docs/stats/'+name);
const {status,queries}=JSON.parse(file);
if (status!=='fixture' || name!=='snapshot.'+createHash('sha256').update(file).digest('hex')+'.json') {
  throw new Error('Unexpected public fixture');
}
fs.writeFileSync('docs/.nojekyll','');
await pack('','app.js',['style','studio','panels'],{'___FALLBACK___':b64('src/fallback.webp')});
await pack('stats/','dashboard.js',['stats/dashboard'],{
  '___SOURCE___':name,
  '/*ROWS*/':JSON.stringify(queries.projects.rows).replaceAll('<','\\u003c'),
});
