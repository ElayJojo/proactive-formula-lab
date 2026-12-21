import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {analyze,choices,findPairs,selectProjects,sorted,toCSV} from '../src/stats/analysis.mjs';

const dir = new URL('../docs/stats/',import.meta.url);
const fixture = readdirSync(dir).find(name=>name.startsWith('snapshot.'));
const rows = JSON.parse(readFileSync(new URL(fixture,dir))).queries.projects.rows;

test('The offline report contains exactly the pinned, simulated rows and no editor or network client',()=>{
  const html = readFileSync(new URL('index.html',dir),'utf8');
  assert.deepEqual(JSON.parse(html.match(/<script id="fixture"[^>]+>(.*?)<\/script>/s)[1]),rows);
  assert.doesNotMatch(html,/Ask ChatGPT|Publish|\/api\/|fetch\(|localhost|127\.0\.0\.1|___SOURCE___/);
  const ids = [...html.split('<script>')[0].matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
});

test('The funnel uses a separate denominator for each step',()=>{
  const report=analyze(rows);
  assert.equal(report.requestRate,288/384);
  assert.equal(report.deliveryRate,236/288);
  assert.equal(report.conversion,72/236);
  assert.deepEqual(report.products.map(({name,n,paid})=>[name,n,paid]),[
    ['Крем для лица',162,28],['Сыворотка',103,32],['Кремовая маска',81,8],['Гель для волос',38,4],
  ]);
  assert.equal(report.components[0].name,'Дипептид-2');
  assert.equal(report.components[0].n,148);
  assert.equal(report.pairs.length,64);
  assert.equal(report.pairs[0].n,59);
  assert.equal(report.pairs[0].expected,148*127/384);
  assert.equal(report.pairs[0].index,59/(148*127/384));
  assert.equal(report.pairs[0].conversion,10/38);
  assert.equal(findPairs(report.pairs,'пропилен + дипептид')[0].n,59);
});

test('All 520 product × goal × ingredient combinations reconcile to their source projects',()=>{
  const opts=choices(rows);
  let checked=0;
  for (const format of ['',...opts.format]) for (const goal of ['',...opts.goal]) for (const component of ['',...opts.component]) {
    const selection=selectProjects(rows,{format,goal,component});
    const result=analyze(selection);
    const reference=rows.filter(r=>(!format||r.format===format)&&(!goal||r.goal===goal)&&(!component||r.actives.split(' + ').includes(component)));
    assert.deepEqual(selection,reference);
    assert.equal(result.n,reference.length);
    for(const key of ['n','asked','sent','eligible','paid']) {
      if(key!=='n') assert.equal(result[key],reference.filter(row=>row[key]===1).length);
      for(const field of ['products','goals']) assert.equal(result[field].reduce((s,x)=>s+x[key],0),result[key]);
    }
    for (const x of result.pairs) {
      assert.equal(x.index==null,x.n<5);
      assert.equal(x.conversion==null,x.eligible<5);
    }
    if(!result.n)assert.equal(result.conversion,null);
    checked++;
  }
  assert.equal(checked,520);
});

test('Pair order and repeated ingredients do not skew results. Incomplete follow-up is excluded.',()=>{
  const demo = Array.from({length:6},(_,i)=>({...rows[i],actives:i%2?'Б + А':'А + Б + Б',asked:1,sent:1,eligible:Number(i<4),paid:Number(i===1)}));
  const result=analyze(demo);
  assert.equal(result.conversion,1/4);
  assert.equal(result.pairs.length,1);
  assert.equal(result.components[0].n,6);
  assert.equal(result.pairs[0].index,1);
  assert.equal(result.pairs[0].conversion,null);
  assert.equal(analyze(demo.slice(0,4)).pairs[0].index,null);
  assert.equal(analyze([]).requestRate,null);
  assert.deepEqual(sorted([{n:1,index:0},{n:3,index:null},{n:2,index:1}],'index',false).map(x=>x.index),[0,1,null]);
});

test('CSV follows all filters and includes raw stage flags, no contact fields',()=>{
  const subset=selectProjects(rows,{format:'Сыворотка',goal:'Сияние и тон',component:'Дипептид-2'});
  const csv=toCSV(subset);
  assert.ok(subset.length>0);
  assert.equal(csv[0],'\uFEFF');
  assert.equal(csv.trim().split('\r\n').length,1+subset.length);
  assert.match(csv,/Сыворотка/);
  assert.doesNotMatch(csv,/Крем для лица|@|company|email|person|note/);
});
