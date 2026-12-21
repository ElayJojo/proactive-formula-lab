import test from 'node:test';
import assert from 'node:assert/strict';
import { graphicsOptions,frameBudget,renderLimits } from '../src/quality.mjs';
import { texture } from '../src/profile.js';
import { readFileSync } from 'node:fs';

test('Motion follows the system unless explicitly requested for this view', () => {
  assert.deepEqual(graphicsOptions('',true), {mode:'auto',quiet:true,followSystem:true});
  assert.deepEqual(graphicsOptions('?quality=lite&motion=on',true), {mode:'lite',quiet:false,followSystem:false});
  assert.equal(graphicsOptions('?quality=fast&motion=off',false).quiet,true);
  assert.equal(graphicsOptions('?quality=invalid',false).mode,'auto');
});

test('A single slow frame does not downgrade rendering, persistent stalls do', () => {
  const b=frameBudget(false);
  for(let i=0;i<20;i++)b.observe(16.7);
  b.observe(140);
  for(let i=0;i<40;i++)b.observe(16.7);
  assert.equal(b.level,0);
  for(let i=0;i<10;i++)b.observe(50);
  assert.equal(b.level,1);
  for(let i=0;i<200;i++)b.observe(16.7);
  assert.equal(b.level,0);
  for(let i=0;i<60&&b.level<3;i++)b.observe(124);
  assert.equal(b.level,3);
  assert.equal(frameBudget(true).level,1);
});

test('The automatic profile spends more pixels on a settled scene', () => {
  const resting=renderLimits('auto',0,false,true);
  const mixing=renderLimits('auto',0,false,false);
  const economy=renderLimits('fast',0,false,false);
  assert.ok(resting.pixels>mixing.pixels&&mixing.pixels>economy.pixels);
  assert.ok(renderLimits('detail',2,false,false).rays>mixing.rays);
  assert.ok(economy.rays<mixing.rays);
});

test('Every component changes the displayed texture for each base', () => {
  const catalog=JSON.parse(readFileSync(new URL('../src/catalog.json',import.meta.url)));
  const kinds=new Set();
  for(const item of catalog.items){
    kinds.add(item.kind);
    catalog.formats.forEach((_,i)=>{
      const result=texture(i,[item]).levels;
      assert.ok(result.every(v=>Number.isFinite(v)&&v>0&&v<1));
      assert.notDeepEqual(result,texture(i,[]).levels);
    });
  }
  assert.deepEqual([...kinds].sort(),['drop','dust','flow']);
});
