import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCurrent,settling } from '../src/current.mjs';

test('Displaced cream stays in the jar and each crest has an equal trough',()=>{
  const n=72,field=makeCurrent(n);
  for(const kind of [0,1,2]){
    field.clear();
    for(let i=1;i<=80;i++){
      field.advance(i/20,.62,.75,kind,.27);
      let mass=0,count=0;
      for(let j=0;j<n;j++)for(let l=0;l<n;l++){
        const x=2*l/(n-1)-1,z=2*j/(n-1)-1;
        if(x*x+z*z>=1)continue;
        const height=field.sample(x,z);
        const offset=(j*n+l)*2;
        const decoded=(field.bytes[offset]*256+field.bytes[offset+1]-32768)/49152;
        assert.ok(Math.abs(height-decoded)<.000012);
        assert.ok(Math.abs(height)<.6);
        mass+=height;count++
      }
      assert.ok(Math.abs(mass/count)<.000001);
    }
  }
});

test('A fluid base carries faster waves, a viscous base retains the fold',()=>{
  const clear=makeCurrent(64),cream=makeCurrent(64);
  for(let i=1;i<=100;i++){
    clear.advance(i/30,.1,.15,0,.4);
    cream.advance(i/30,.85,.85,0,.4);
    if(i===21){
      assert.ok(clear.state.lift>cream.state.lift*1.5);
      assert.ok(Math.abs(clear.state.spin)>Math.abs(cream.state.spin)*1.5);
      assert.ok(Math.abs(cream.sample(.7,.19))>.01);
    }
  }
  assert.equal(clear.state.fold,0);
  assert.ok(cream.state.fold>.05);
  for(const current of [clear,cream]){
    assert.ok(current.advance(settling,.6,.75,0,.4));
    assert.equal(current.sample(.51,.21),0);
    assert.equal(current.sample(.83,.55),0);
    assert.equal(current.advance(settling+1,.6,.75,0,.4),false);
  }
});

test('A queued dose picks up the displaced free surface without a jump',()=>{
  const field=makeCurrent(64);
  for(let i=1;i<=64;i++)field.advance(i/24,.7,.9,1,.63);
  const old=field.sample(.87,-.25);
  field.advance(0,.7,.9,2,.34);
  assert.ok(Math.abs(field.sample(.87,-.25)-old)<.00001);
});
