// Optional real-browser regression. Run after the static build with Chrome
// and playwright-core installed. No local server or GPU is required.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
const { chromium }=createRequire(import.meta.url)('playwright-core');
const url=new URL('../docs/index.html',import.meta.url).href;

test('Chrome animates the whole column without WebGL and respects reduced motion',async()=>{
  const browser=await chromium.launch({
    channel:'chrome',headless:true,args:['--disable-webgl','--disable-gpu']
  });
  try {
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(url);
    await page.waitForSelector('#world[data-render="canvas2d"]');
    await page.click('.pick[data-id=pg]');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#world').getAttribute('data-phase'),'idle');
    assert(await page.locator('#resume').isVisible());
    await page.click('#resume');
    await page.waitForSelector('#world[data-phase="mixing"]');
    const capture=()=>page.evaluate(()=>{
      const canvas=document.querySelector('#liteWorld'),ctx=canvas.getContext('2d');
      const stripes=[.33,.53,.73];
      return stripes.map(fraction=>{
        const pixels=ctx.getImageData(canvas.width*.41,canvas.height*fraction,88,35).data;
        let sum=0;
        for(let i=0;i<pixels.length;i+=4)sum+=pixels[i];
        return sum*4/pixels.length;
      });
    });
    const samples=[await capture()];
    for(let i=0;i<5;i++){
      await page.waitForTimeout(480);
      samples.push(await capture());
    }
    for(let i=0;i<3;i++){
      const red=samples.map(s=>s[i]);
      assert.ok(Math.max(...red)-Math.min(...red)>4,'static region '+i);
    }
    await page.click('#compare');
    assert.equal(await page.locator('#compare').getAttribute('aria-pressed'),'true');
    await page.click('#replay');
    await page.waitForSelector('#world[data-phase="mixing"]');
    assert.equal(await page.locator('#compare').getAttribute('aria-pressed'),'false');
    await page.click('#showSet');
    assert.equal(await page.locator('.token').count(),1);
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
});
