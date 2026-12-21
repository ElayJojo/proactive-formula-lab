// Optional browser contract for the offline build. Run with playwright-core and installed Chrome.
import {test} from 'node:test';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=new URL('../docs/',import.meta.url);
const file=path=>new URL(path,root).href;

async function session(width,height,check) {
  const mobile = width<=960;
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--disable-webgl']});
  const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{
    if (req.method()!=='GET'||/^https?:/.test(req.url())) errors.push('Unexpected request: '+req.method());
  });
  const click=async selector=>{
    const loc=page.locator(selector).first();
    if (mobile) await loc.tap(); else await loc.click();
  };
  const clean=async()=>{
    assert.deepEqual(errors,[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Document overflows horizontally');
  };
  try {await check(page,click,clean);await clean()} finally {await browser.close()}
}

test('Keyboard paging, search, undo and skipping a queue keep the selection in sync',()=>session(1280,720,async(p,click)=>{
  await p.goto(file('index.html?quality=lite&motion=on'));
  await p.waitForSelector('#more');
  await p.focus('#more');
  await p.keyboard.press('Enter');
  assert.ok(await p.locator('.pick:focus').count());
  assert.ok(await p.locator('#list').evaluate(list=>list.scrollTop>0));
  await p.fill('#query','dipEPtide-2');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('.pick:focus').getAttribute('data-id'),'dp2');
  await p.keyboard.press('Enter');
  await p.focus('#query');
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#query'),'');
  await p.evaluate(()=>{
    for (const id of ['pg','bet']) document.querySelector('.pick[data-id='+id+']').click();
  });
  await p.waitForSelector('#finishMix');
  await p.focus('#finishMix');
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('#world').getAttribute('data-phase'),'idle');
  assert.ok(await p.locator('#replay:focus').count());
  assert.ok(await p.locator('#cue').isHidden());
  assert.equal(await p.locator('#count').textContent(),'3');
  await click('#showSet');
  assert.equal(await p.locator('.component').count(),3);
  await click('#clear');
  await click('#undoDismiss');
  assert.ok(await p.locator('#undo').isHidden());
  assert.equal(await p.locator('#count').textContent(),'0');
  await click('#assist');
  assert.ok(await p.isDisabled('#samples'));
  assert.ok(await p.isChecked('#advice'));
}));

test('Landscape phones preserve the model, visible actions and selection across rotation',()=>session(568,320,async(p,click,clean)=>{
  await p.goto(file('index.html?quality=lite&motion=off'));
  await p.waitForSelector('.pick');
  await p.evaluate(()=>document.fonts.ready);
  for (const [width,height] of [[568,320],[844,390],[390,844],[667,375]]) {
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await clean();
    const next=await p.locator('#next').boundingBox();
    const stage=await p.locator('.stage').boundingBox();
    assert.ok(stage.height>200 && stage.width>230 && next.y+next.height<=height);
    assert.ok(await p.locator('#list').evaluate(list=>list.clientHeight>55));
  }
  await click('.pick[data-id=dp2]');
  await click('#next');
  assert.match(await p.locator('#brief').innerText(),/Дипептид-2/);
  assert.equal((await p.locator('.stage').boundingBox()).height,375);
  await click('#example');
  await click('#save');
  await p.waitForSelector('#thanks');
  await click('#restart');
  assert.equal(await p.locator('#count').textContent(),'0');
}));

for (const [width,height] of [[1440,900],[390,844],[320,568]]) {
  test('From search to test EML and back, '+width,()=>session(width,height,async(p,click,clean)=>{
    await p.goto(file('index.html?quality=lite&motion=off'));
    const count=async n=>assert.equal(await p.locator('#count').textContent(),String(n));
    await p.waitForSelector('.pick');
    await p.evaluate(()=>document.fonts.ready);
    await clean();
    const fonts=await p.evaluate(()=>{
      const sample=document.createElement('span');
      sample.style.cssText='font-size:52px;position:fixed;left:0;top:0';
      document.body.append(sample);
      const widths=['0','2','%'].map(c=>{sample.textContent=c;return sample.offsetWidth});
      sample.remove();
      return widths;
    });
    assert.ok(fonts.every(value=>value>=21),'Missing glyphs in the bundled font');
    assert.equal(await p.locator('.pick').count(),15);
    if(width<=960){
      await click('#fold');assert.ok(await p.locator('#library').isHidden());
      await click('#fold');assert.ok(await p.locator('#library').isVisible());
    }
    await click('#enlarge');assert.ok(await p.locator('main').isHidden());
    await p.keyboard.press('Escape');assert.ok(await p.locator('main').isVisible());
    await p.selectOption('#format','1');
    await p.selectOption('#group','1');
    await p.fill('#query','Nicotinoyl');
    await click('#showAll');
    await p.fill('#query','Nicotinoyl');
    await click('.pick[data-id=nt7]');await count(1);
    await p.fill('#query','');
    await click('.pick[data-id=pg]');await count(2);
    await click('#showSet');
    await click('.token[data-id=nt7]');await count(1);
    await click('#undo');await count(2);
    await click('#clear');await count(0);
    await click('#undo');await count(2);
    await click('#next');
    assert.match(await p.locator('#brief').textContent(),/Сыворотка/);
    await click('#edit');await count(2);
    await click('#next');
    await click('#save');
    assert.ok(await p.locator('#request').isVisible());
    assert.ok(await p.locator('[name=company]:invalid').count());
    await click('#example');
    await click('#save');
    await p.waitForSelector('#thanks');
    assert.match(await p.locator('#preview').innerText(),/Nicotinoyl Tetrapeptide-7, Propylene Glycol/);
    const handle=p.waitForEvent('download');
    await click('#download');const download=await handle;
    assert.equal(download.suggestedFilename(),'ProActive-demo.eml');
    const message=readFileSync(await download.path(),'utf8');
    assert.ok(Buffer.from(message.split('\r\n\r\n')[1],'base64').toString('utf8').includes('Сыворотка'));
    await click('#restart');await count(0);
    assert.equal(await p.inputValue('#format'),'0');
    assert.equal(await p.inputValue('[name=email]'),'');
    assert.equal(await p.locator('.pick').count(),15);
    await clean();
    await p.goto(file('index.html?example=copper&quality=lite'));
    await click('.pick[data-id=edta]');
    await click('#keep');await count(1);
    await click('.pick[data-id=edta]');
    await click('#explainBody .primary');
    assert.equal(await p.locator('.pick[data-id=edta]').getAttribute('aria-pressed'),'true');
    await click('#undo');
    assert.equal(await p.locator('.pick[data-id=cu]').getAttribute('aria-pressed'),'true');
    await click('.pick[data-id=carb]');await count(2);
    await click('#next');
    assert.equal(await p.locator('#advice').isDisabled(),true);
    assert.equal(await p.locator('#advice').isChecked(),true);
    assert.match(await p.locator('#formRules').innerText(),/Консультация обязательна/);
  }));

  test('Dashboard filters, drill-down, zero results, export and sorting, '+width,()=>session(width,height,async(p,click,clean)=>{
    await p.goto(file('stats/index.html'));
    const metrics=()=>p.locator('.metric-value').allTextContents();
    assert.deepEqual(await metrics(),['384','288','236','72']);
    await clean();
    await click('#method');assert.ok(await p.locator('#about').isVisible());
    await p.keyboard.press('Escape');
    await p.selectOption('#format','Сыворотка');
    assert.deepEqual(await metrics(),['103','84','73','32']);
    await p.selectOption('#goal','Уход за волосами');
    assert.ok(await p.locator('#nothing').isVisible());
    assert.ok(await p.isDisabled('#export'));
    await click('#clearAll');assert.deepEqual(await metrics(),['384','288','236','72']);
    await click('#components button');
    assert.equal(await p.inputValue('#component'),'Дипептид-2');
    assert.deepEqual(await metrics(),['148','118','99','29']);
    const handle=p.waitForEvent('download');
    await click('#export');
    const dl=await handle;
    assert.equal(dl.suggestedFilename(),'ProActive-demo-148.csv');
    const lines=readFileSync(await dl.path(),'utf8').trim().split('\r\n');
    assert.equal(lines.length,149);
    assert.ok(lines.slice(1).every(line=>line.includes('Дипептид-2')));
    await click('#clearFilters');
    await click('#allComponents');assert.equal(await p.locator('#components button').count(),12);
    await click('#next');assert.match(await p.locator('#range').innerText(),/^9–16/);
    await p.fill('#pairQuery','пропилен дипептид');
    assert.equal(await p.locator('#pairs tbody tr').count(),1);
    assert.equal(await p.locator('#pairs tbody td[data-col=n]').innerText(),'59');
    await p.fill('#pairQuery','');
    if(width>990)await click('#products th:last-child button');
    else await p.selectOption('#products .mobile-sort select','conversion');
    assert.equal(await p.locator('#products tbody tr').first().locator('button').first().innerText(),'Сыворотка');
    if(width<=990){
      const details=p.locator('#products tr:has(.row-details)').first();
      assert.equal(await details.locator('.extra').first().isHidden(),true);
      await click('#products .row-details');
      assert.equal(await details.locator('.extra').first().innerText(),'84');
      assert.equal(await details.locator('.extra').first().isVisible(),true);
    }
    await click('#products tbody tr:first-child button');
    assert.deepEqual(await metrics(),['103','84','73','32']);
  }));
}
