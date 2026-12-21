import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('Public dashboard is pinned to the synthetic sample only', () => {
  const dir=new URL('../docs/stats/',import.meta.url);
  const html=readFileSync(new URL('index.html',dir),'utf8');
  const name=html.match(/snapshot\.[\da-f]{64}\.json/)[0];
  assert.deepEqual(readdirSync(dir).sort(),['index.html',name]);
  const data=readFileSync(new URL(name,dir));
  assert.equal(name,'snapshot.'+createHash('sha256').update(data).digest('hex')+'.json');
  const {queries,status}=JSON.parse(data);
  assert.equal(status,'fixture');
  assert.deepEqual(Object.keys(queries),['projects']);
  const rows=queries.projects.rows;
  assert.equal(rows.length,384);
  for(const r of rows){
    assert.deepEqual(Object.keys(r).sort(),['actives','asked','eligible','format','goal','paid','sent','sourceName']);
    assert.equal(r.sourceName,'Пример');
    assert.ok(r.paid<=r.eligible && r.eligible<=r.sent && r.sent<=r.asked);
  }
  assert.deepEqual(['asked','sent','eligible','paid'].map(k=>rows.filter(r=>r[k]).length),[288,236,236,72]);
});
