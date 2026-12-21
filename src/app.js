import {check,concerns,rules,sources,validateSelection} from './rules.mjs';
import {texture,nameOfTexture,dimensions} from './profile.js';
import catalog from './catalog.json';
import {attachLab} from './scene.js';
import {attachListPaging,animateDock} from './interactions.js';
const $=s=>document.querySelector(s), el=id=>document.getElementById(id);
const svg=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const all=catalog.items, find=id=>all.find(x=>x.id===id), selected=new Set();
const format=el('format'),goal=el('goal'),form=el('request'),info=el('explain');
let active=null,fixed=false,step=1,mail='',undoItems=null;
const fmt=()=>Number(format.value), purpose=()=>Number(goal.value);
const params=new URLSearchParams(location.search);
const example=params.get('example');
const initialFormat=example==='mix'?(params.get('base')==='serum'?1:params.get('base')==='mask'?2:0):0;
const group=el('group'),query=el('query'),scene=attachLab(showLevels,initialFormat);
const paging=attachListPaging(el('list'),el('more'),el('resetFilters'));
document.addEventListener('keydown',()=>document.documentElement.classList.add('keys'));
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('keys'));
const visibleArea=window.visualViewport;
function fitSearch(){
  const keyboard=matchMedia('(max-width:960px)').matches&&visibleArea.scale===1&&
    innerHeight-visibleArea.height>120&&(document.activeElement===query||document.body.classList.contains('search-keyboard'));
  document.body.classList.toggle('search-keyboard',keyboard);
  if(keyboard){
    document.body.style.setProperty('--visible-height',visibleArea.height+'px');
    window.scrollTo(0,0);
  }else document.body.style.removeProperty('--visible-height');
}
visibleArea?.addEventListener('resize',fitSearch);
const addOpt=(ctrl,text,value)=>ctrl.add(new Option(text,String(value)));
catalog.formats.forEach((s,i)=>addOpt(format,s,i));

let basket=false,baseOnly=false;
const ids=()=>Array.from(selected),chosen=()=>ids().map(find);
const label=x=>x.kind==='dust'?'Порошок':x.kind==='flow'?'Струя':'Капля';
const bead=x=>'<span aria-hidden="true" class="bead '+x.kind+'">'+svg('liquid-'+x.kind)+'</span>';
const plural=(n,one,two,many)=>n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many;
function tell(s){el('live').textContent=s}
function actionName(x){return (selected.has(x.id)?'Убрать ':'Добавить ')+x.title}
function showPointer(x){
 active=x;
 el('pointer').hidden=!x;
 if(x)scene.hover(x)
}
const pairName=r=>r.pair.map(id=>find(id).title).join(' + ');
const peer=(r,id)=>find(r.pair.find(v=>v!==id));
function sourceLink(r){
 const s=sources[r.source];return '<a class="source" target="_blank" rel="noopener noreferrer" href="'+s.url+'">'+s.title+svg('corner')+'</a>'
}
function describeRule(r){
 const error=r.severity==='block';
 return '<article class="note '+r.severity+'"><strong>'+svg(error?'lock':'warn')+r.title+'</strong><h3>'+pairName(r)+'</h3><p>'+r.reason+'</p>'+sourceLink(r)+'</article>'
}
function summary(){
 const report=check(selected),t=texture(fmt(),chosen());
 if(report.review.length)return 'Требуется проверка технолога';
 if(report.unknown)return 'Нет данных о совместимости · '+report.unknown+' '+plural(report.unknown,'пара','пары','пар');
 if(selected.size===1)return 'Ограничения';
 return nameOfTexture(t)
}
function showLevels(current){
 const root=el('readout');
 if(!root.children.length){
   root.innerHTML=dimensions.map(k=>'<div class="indicator" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="'+k+'"><span>'+k+'</span><small></small><div class="scale"><i></i><b></b></div></div>').join('');
 }
 Array.from(root.children).forEach((item,i)=>{
   const level=current.levels[i].toFixed(3);
   if(item.style.getPropertyValue('--value')===level)return;
   item.style.setProperty('--value',level);
   item.setAttribute('aria-valuenow',Math.round(level*100));
   const value=current.levels[i]<.33?'низкая':current.levels[i]>.66?'высокая':'средняя';
   const label=item.querySelector('small');
   if(label.textContent===value)return;
   label.textContent=value;
   item.setAttribute('aria-valuetext',value);
   item.title=dimensions[i]+' — '+value+'. Отметка показывает исходную основу. Параметры условны.'
 });
 const name=nameOfTexture(current);
 if(el('textureName').textContent!==name)el('textureName').textContent=name;
}
function updateTexture(){
 const clean=texture(fmt(),[]),root=el('readout');
 showLevels(scene.reading());
 Array.from(root.children).forEach((item,i)=>{
   item.style.setProperty('--baseline',(clean.levels[i]*100).toFixed(2)+'%');
 });
 root.classList.toggle('changed',!!selected.size&&!baseOnly);
 $('.modelNote span').textContent=selected.size&&!baseOnly?'Метка — исходная основа':'Свойства показаны условно';
 if(el('compare').hidden===Boolean(selected.size)){
   animateDock(el('viewOptions'),()=>{
     el('compare').hidden=el('replay').hidden=!selected.size;
   });
 }
 el('compare').setAttribute('aria-pressed',String(baseOnly));
 el('compare').title=baseOnly?'Вернуться к собранной смеси':'Посмотреть основу без добавок';
 el('compare').setAttribute('aria-label',(baseOnly?'После. ':'До. ')+el('compare').title);
 el('compare').querySelector('span').textContent=baseOnly?'После':'До';
 el('compareFlag').hidden=!baseOnly;
 el('effectSummary').textContent='Итоговая текстура в модели — '+nameOfTexture(texture(fmt(),chosen())).toLowerCase();
}
function compare(flag){
 baseOnly=flag&&selected.size>0;
 scene.showBase(baseOnly);updateTexture();
 tell(baseOnly?'Исходная основа':'Состав с добавками')
}
el('compare').onclick=()=>compare(!baseOnly);
el('replay').addEventListener('click',()=>{if(baseOnly)compare(false)},true);
function updateButtons(){
  for(const btn of document.querySelectorAll('.pick')){
    const x=find(btn.dataset.id),included=selected.has(x.id);
    const issues=concerns(selected,x.id);
    const block=issues.find(r=>r.severity==='block');
    const risk=block||issues[0];
    const why=risk?(block?'Нельзя вместе · ':'Нужна проверка · ')+peer(risk,x.id).title:'';
    btn.dataset.state=block?'blocked':risk?'review':'open';
    btn.setAttribute('aria-pressed',String(included));
    btn.querySelector('.verb').textContent=block?'Почему недоступно ':included?'Убрать ':'Добавить ';
    btn.querySelector('.notice').textContent=why;
    btn.querySelector('.notice').hidden=!why;
  }
  el('selected').innerHTML=chosen().map(x=>{
    const checked=concerns(selected,x.id).length>0;
    return '<div class="component">'+bead(x)+'<button class="part" data-about="'+x.id+'"><strong>'+x.title+'</strong><small>'+x.inci+' · '+catalog.groups[x.group]+(x.demo?' · пример':'')+'</small>'+(checked?'<em>Проверит технолог</em>':'')+'</button><button type="button" class="token" data-id="'+x.id+'" aria-label="Убрать '+x.title+'">'+svg('close')+'</button></div>'
  }).join('');
  el('count').textContent=selected.size;
  el('showSet').classList.toggle('has-items',selected.size>0);
  el('showSet').setAttribute('aria-label','Состав '+selected.size+(check(selected).review.length?' · требуется проверка':''));
  el('summary-actions').hidden=el('effectSummary').hidden=!selected.size;
  el('basketEmpty').hidden=!!selected.size;
  const report=check(selected);
  const state=el('ruleStatus');
  el('showSet').dataset.warning=String(!!report.review.length);
  el('warningSignal').toggleAttribute('hidden',!report.review.length);
  state.hidden=selected.size<2;
  el('undoBar').hidden=!undoItems;
  el('limits').hidden=!state.hidden||!!undoItems;
  state.dataset.level=report.review.length?'review':'unknown';
  state.innerHTML=svg(report.review.length?'warn':'info')+'<span>'+summary()+'</span>'+svg('corner');
  for(const btn of document.querySelectorAll('.token')){
    btn.onclick=()=>{
      const i=ids().indexOf(btn.dataset.id);flip(find(btn.dataset.id));
      (document.querySelectorAll('.token')[Math.min(i,selected.size-1)]||el('addMore')).focus({preventScroll:true})
    }
  }
  for(const btn of document.querySelectorAll('[data-about]'))btn.onclick=()=>about(find(btn.dataset.about));
  updateTexture();
  paging();
}
function apply(addition=null){
 baseOnly=false;
 scene.change(fmt(),chosen(),addition);
 updateButtons();
}
function flip(x,replaced=null){
 if(step!==1||!x)return;
 const add=!selected.has(x.id);
 const blocked=add&&concerns(selected,x.id).find(r=>r.severity==='block');
 if(blocked){about(x);return}
 undoItems=replaced||(!add?ids():null);
 el('undoText').textContent=replaced?'Компонент заменён':'Компонент удалён';
 if(add)selected.add(x.id);else selected.delete(x.id);
 tell(x.title+(add?' в составе. ':' удалён. ')+'Выбрано '+selected.size+'. '+(selected.size>1?summary():''));
 showPointer(x);apply(add?x:null);
}
function displaySet(show){
 const changed=basket!==show;
 basket=show;
 el('browse').setAttribute('aria-pressed',String(!show));
 el('showSet').setAttribute('aria-pressed',String(show));
 el('catalogue').hidden=show;
 el('basket').hidden=!show;
 if(changed){
   showPointer(show?chosen().at(-1):visible()[0]);
   if(!show)paging();
 }
}
el('showSet').onclick=()=>displaySet(true);
el('browse').onclick=()=>displaySet(false);
el('addMore').onclick=()=>{displaySet(false);el('browse').focus({preventScroll:true})};
let copyTimer;
el('copyInci').onclick=async()=>{
 const names=chosen().map(x=>x.inci).join(', ');
 try{
   await navigator.clipboard.writeText(names);
   el('copyInci').innerHTML=svg('check')+'Скопировано';
   tell('Список INCI скопирован');
   clearTimeout(copyTimer);
   copyTimer=setTimeout(()=>el('copyInci').innerHTML=svg('copy')+'Скопировать INCI',1900)
 }catch{
   showInfo('<h2>Компоненты INCI</h2><p>Выделите и скопируйте список.</p><textarea id="copyText" readonly rows="4">'+names+'</textarea>');
   el('copyText').select()
 }
};
const clean=x=>x.toLowerCase().replace(/[^a-z0-9а-яё]/gi,'');
function visible(){
 const q=clean(query.value);
 const items=all.filter(x=>(group.value==='-2'?rules.some(r=>r.pair.includes(x.id)):Number(group.value)<0||x.group===Number(group.value))&&(!q||clean(x.inci+' '+x.title+' '+(x.aliases||'')).includes(q)));
 const first=['dp2','pg','bet','carb','cu','edta','gly'];
 const rank=x=>first.includes(x.id)?first.indexOf(x.id):20;
 return items.sort((a,b)=>rank(a)-rank(b))
}
function list(){
 const shown=visible();
 const filtered=group.value!=='-1'||!!query.value;
 el('group').classList.toggle('active',group.value!=='-1');
 el('results').textContent=filtered?'Найдено '+shown.length+' из '+all.length:all.length+' компонентов';
 el('resetFilters').hidden=!filtered||!shown.length;
 el('list').scrollTop=0;
 el('list').innerHTML=shown.map(x=>
 '<div class="row"><button type="button" class="pick" data-id="'+x.id+'"><span class="sr verb"></span>'+bead(x)+'<span class="desc"><span class="name">'+x.title+'</span><small>'+x.inci+(x.demo?' · пример':'')+'</small><span class="notice" hidden></span></span><span class="toggle">'+svg('plus')+svg('check')+svg('lock')+'</span></button><button type="button" class="detail" aria-haspopup="dialog" aria-label="Подробнее о '+x.title+'" data-id="'+x.id+'">'+svg('info')+'</button></div>').join('');
 for(const b of document.querySelectorAll('.pick')){
   const x=find(b.dataset.id);
   b.onclick=()=>flip(x);
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&x!==active&&b.dataset.state!=='blocked')showPointer(x)};
   b.onfocus=()=>{if(b.matches(':focus-visible')&&x!==active&&b.dataset.state!=='blocked')showPointer(x)};
 }
 document.querySelectorAll('.detail').forEach(b=>{b.onclick=()=>about(find(b.dataset.id))});
 if(!shown.length){
   el('list').innerHTML='<div class="empty">'+svg('search')+'<strong>Совпадений нет</strong><p>Проверьте название или выберите другую группу.</p><button class="text-btn" id="showAll">Показать все компоненты</button></div>';
   el('showAll').onclick=resetFilters;
 }
 updateButtons();showPointer(shown.find(x=>selected.has(x.id))||shown[0]);
}
function resetFilters(){
 group.value='-1';query.value='';list();
 el('browse').focus({preventScroll:true})
}
function fillGoals(){
 goal.innerHTML='';addOpt(goal,'Обсудить с технологом',-1);
 catalog.goals.forEach((g,i)=>addOpt(goal,g,i));
}
addOpt(group,'Все группы',-1);
catalog.groups.forEach((s,i)=>addOpt(group,s,i));
addOpt(group,'Ограничения',-2);
group.onchange=list;
el('resetFilters').onclick=resetFilters;
query.oninput=()=>list();
query.onkeydown=e=>{
 if(e.key==='Escape'&&query.value){e.preventDefault();query.value='';list()}
 if(e.key==='Enter'){e.preventDefault();query.blur();$('.pick, #showAll')?.focus({preventScroll:true})}
};
function showInfo(html){
 el('explainBody').innerHTML=html;
 info.setAttribute('aria-label',info.querySelector('h2').textContent);
 if(!info.open)info.showModal();
 info.scrollTop=0;info.querySelector('.dismiss').focus({preventScroll:true})
}
const sampleScope='В примере используются трипептид меди, динатриевая ЭДТА и карбомер из внешних спецификаций. Их поставка ProActive не подтверждена.';
function explainLimits(){
 const report=check(selected);
 const known=report.matched;
 const count=report.unknown;
 const unknown=count?'<p>Для '+count+' '+plural(count,'пары','пар','пар')+' в вашем составе нет данных. Совместимость этих компонентов уточнит технолог.</p>':'';
 let line=known.length?'<h3>В вашем составе</h3>'+known.map(describeRule).join(''):'';
 const extra=rules.filter(r=>!known.includes(r));
 showInfo('<h2>Проверка сочетаний</h2>'+unknown+line+(extra.length?'<h3>Правила подбора</h3>'+extra.map(describeRule).join(''):'')+'<p class="fineprint">'+sampleScope+' Для остальных сочетаний нужна проверка.</p><button id="ruleFilter" class="primary">Показать эти компоненты</button>');
 el('ruleFilter').onclick=()=>{
   info.close();group.value=-2;query.value='';displaySet(false);list();
   el('browse').focus({preventScroll:true})
 }
}
el('limits').onclick=el('ruleStatus').onclick=explainLimits;
function about(x){
 const allRules=rules.filter(r=>r.pair.includes(x.id));
 const block=concerns(selected,x.id).find(r=>r.severity==='block');
 const other=block?peer(block,x.id):null;
 const action=block?'Заменить «'+other.title+'»':actionName(x);
 const source=x.url?'<a class="source" href="https://proactive.ru/'+x.url+'" rel="noopener noreferrer" target="_blank">В составе ProActive '+svg('corner')+'</a>':'';
 const details=x.demo?'Демонстрационное сырьё. Доступность для заказа нужно уточнить у ProActive.':'Доступность образца и совместимость с основой проверит технолог.';
 showInfo(bead(x)+'<h2>'+x.title+'</h2><p><strong>'+x.inci+'</strong> · '+catalog.groups[x.group]+' · '+label(x)+'</p>'+
   (block?describeRule(block)+'<p>Замените «'+other.title+'» на «'+x.title+'» или оставьте состав без изменений.</p>':allRules.map(describeRule).join(''))+
   '<p class="fineprint">'+details+'</p>'+source+'<button type="button" class="primary">'+action+'</button>'+(block?'<button id="keep" class="text-btn">Оставить как есть</button>':''));
 el('explainBody').querySelector('.primary').onclick=()=>{
   info.close();
   const before=block?ids():null;
   if(block){
     const next=ids().filter(id=>id!==other.id);
     if(check([...next,x.id]).blocked.length)return explainLimits();
     selected.delete(other.id);baseOnly=false;scene.change(fmt(),chosen());
   }
   flip(x,before)
 };
 if(block)el('keep').onclick=()=>info.close()
}
el('mobileHelp').onclick=el('how').onclick=()=>{
 const config=scene.settings();
 showInfo(`<h2>Графика и анимация</h2>
   <div class="renderSettings">
     <label for="quality">Качество графики</label>
     <select id="quality">
       <option value="auto">Авто</option>
       <option value="detail">3D · высокая детализация</option>
       <option value="fast">3D · экономный режим</option>
       <option value="lite">Лёгкий режим без WebGL</option>
     </select>
     <output id="currentRenderer" aria-live="polite"></output>
     <label class="motionRow"><input type="checkbox" id="motion">Показывать анимацию смешивания</label>
   </div>
   <p class="fineprint">Авто подстраивает детализацию под скорость устройства. В лёгком режиме доступны смешивание, поворот банки и проба текстуры. Обзор комнаты ограничен.</p>
   <button id="viewMix" class="primary">Вернуться к подбору</button>
   <h3>Как это работает</h3>`+'<p><strong>Выберите основу и компоненты.</strong> Ищите по русскому названию или INCI. Во вкладке «Состав» можно удалить компонент и скопировать список.</p><p><strong>Сравните текстуру.</strong> В режиме «1 кг» видно, как компонент расходится по всему объёму. Кнопка с глазом скрывает печать. Нажмите «Обзор» и потяните за сцену, чтобы оглядеться в лаборатории. Кнопка «К банке» возвращает крупный план. Выберите «Чаша», чтобы увидеть тот же состав в низкой банке. Поверните ёмкость, нажмите «Проба текстуры» и посмотрите, как выравнивается след. Кнопки «До» и «После» показывают основу и смесь. Шкалы меняются вместе со смесью. Отметка на каждой шкале соответствует исходной основе.</p><p>Вязкость, прозрачность, кремовость и вид компонента в сцене условны. Реальные свойства зависят от сырья и технологии.</p><p><strong>Проверьте сочетания.</strong> Замок означает запрет, предупреждение — обязательную консультацию. Отсутствие правила не подтверждает совместимость.</p><p class="fineprint">Это демо. Используйте вымышленные контакты. Письма не отправляются.</p>');
 const selector=el('quality'),motion=el('motion');
 selector.value=config.quality;motion.checked=config.motion;
 function status(){el('currentRenderer').textContent=scene.settings().status}
 status();
 selector.onchange=()=>{scene.graphics(selector.value);status()};
 motion.onchange=()=>scene.setMotion(motion.checked);
 el('viewMix').onclick=()=>info.close()
};
info.querySelector('.dismiss').onclick=()=>info.close();
info.onclick=e=>{if(e.target===info){const r=info.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)info.close()}};
const fold=el('fold');
function hidePanel(hide){
 document.body.classList.toggle('folded',hide);
 fold.setAttribute('aria-expanded',String(!hide));
 fold.setAttribute('aria-label',hide?'Открыть панель':'Свернуть панель');
 window.scrollTo(0,0);
}
fold.onclick=()=>hidePanel(!document.body.classList.contains('folded'));
matchMedia('(max-width:960px)').addEventListener('change',()=>hidePanel(false));
function zoom(){
 fixed=!fixed;$('.stage').classList.toggle('expanded',fixed);$('main').inert=fixed;
 scene.resize(!document.documentElement.classList.contains('keys'));
 el('enlarge').setAttribute('aria-label',fixed?'Свернуть модель':'Увеличить модель');
 el('enlarge').title=el('enlarge').getAttribute('aria-label');el('enlarge').innerHTML=svg(fixed?'close':'zoom');
}
el('enlarge').onclick=zoom;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fixed&&!info.open){e.preventDefault();zoom()}});
el('clear').onclick=()=>{
 undoItems=ids();
 el('undoText').textContent='Состав очищен';
 selected.clear();apply();showPointer(null);tell('Состав очищен. Можно отменить сброс.');
 el('undo').focus({preventScroll:true})
};
el('undo').onclick=()=>{
 if(!undoItems)return;
 selected.clear();
 undoItems.forEach(id=>selected.add(id));undoItems=null;
 showPointer(chosen().at(-1));apply();
 (basket?el('showSet'):el('browse')).focus({preventScroll:true});
 tell('Состав восстановлен. Выбрано '+selected.size)
};
el('undoDismiss').onclick=()=>{
 undoItems=null;
 updateButtons();
 el('limits').focus({preventScroll:true})
};
format.onchange=()=>{
 apply()
};
function openStep(n,assist=false){

 if(baseOnly)compare(false);
 step=n; showPointer(step!==1||basket?chosen().at(-1):visible()[0]);
 for(const [i,s]of ['selection','request','thanks'].entries())el(s).hidden=i+1!==n;
 el('previous').toggleAttribute('aria-current',n===1);el('step2').toggleAttribute('aria-current',n!==1);
 if(n===1){el('previous').setAttribute('aria-current','step')}
 if(n===2){
   el('step2').setAttribute('aria-current','step');
   el('brief').textContent=catalog.formats[fmt()]+' · '+([...selected].map(id=>find(id).title).join(', ')||'Подбор с технологом');
   el('samples').checked=Boolean(selected.size)&&!assist;el('samples').disabled=selected.size===0;
   const review=check(selected);
   const consult=review.review.length>0;
   el('advice').disabled=consult;
   const box=el('formRules');
   box.innerHTML=(consult?'<strong>Консультация обязательна</strong><br>'+review.review.map(r=>pairName(r)+' · '+r.reason).join('<br>'):'')+
    (review.unknown?'<p>'+review.unknown+' '+plural(review.unknown,'пара','пары','пар')+' без данных. Сочетания проверит технолог.</p>':'')+
    (chosen().some(x=>x.demo)?'<p>Наличие демонстрационного сырья нужно уточнить у ProActive.</p>':'');
   box.hidden=!box.innerHTML;
   el('advice').checked=true;el('advice').setCustomValidity('');el('error').textContent='';
 }
 if(n===3){el('previous').disabled=true;el('step2').setAttribute('aria-current','step')}
 updateButtons();$('main').scrollTop=0;window.scrollTo(0,0);$('.pane:not([hidden]) h1').focus({preventScroll:true});
 scene.resize();
}
el('previous').onclick=()=>{if(step===2)openStep(1)};el('edit').onclick=()=>openStep(1);
el('next').onclick=()=>openStep(2);el('assist').onclick=()=>openStep(2,true);
el('example').onclick=()=>{
 for(const [k,v]of Object.entries({company:'Лаборатория «Пример»',person:'Анна',email:'anna@example.org',note:'Планируем испытания в собственной лаборатории. Нужна документация по выбранным компонентам.'})){
   form.elements[k].value=v;form.elements[k].setCustomValidity('')
 }

};
form.oninput=e=>{e.target.setCustomValidity('');el('advice').setCustomValidity('');el('error').textContent=''};
const enc=s=>btoa(Array.from(new TextEncoder().encode(s),i=>String.fromCharCode(i)).join(''));
form.onsubmit=e=>{
 e.preventDefault();
 const samples=el('samples').checked,advice=el('advice').checked;
 if(validateSelection(selected,advice)){el('error').textContent='Проверьте сочетания в составе и условия консультации.';return}
 if(!samples&&!advice){el('advice').setCustomValidity('Выберите, что вам нужно.');el('advice').reportValidity();return}
 const input=Object.fromEntries(new FormData(form));
 for(const k of ['company','person','email'])if(!input[k].trim()){form.elements[k].setCustomValidity('Заполните поле.');form.elements[k].reportValidity();return}
 const data={format:fmt(),goal:purpose(),ids:[...selected],samples,advice};
 const memo=['Демо · '+input.company.trim(),input.person.trim()+' <'+input.email.trim()+'>','',
 'Средство — '+catalog.formats[fmt()],'Задача — '+(catalog.goals[purpose()]||'Уточнить с технологом'),
 'Компоненты INCI — '+(data.ids.map(id=>find(id).inci).join(', ')||'Нужен подбор'),
 ...(check(selected).review.map(r=>'Требуется проверка — '+pairName(r))),
 ...(check(selected).unknown?['Пар без данных о совместимости — '+check(selected).unknown]:[]),
 ...(chosen().some(x=>x.demo)?['Уточнить доступность — '+chosen().filter(x=>x.demo).map(x=>x.inci).join(', ')]:[]),
 'Запрос — '+[samples?'образцы':'',advice?'консультация':''].filter(Boolean).join(' и '),input.note.trim()?'\n'+input.note.trim():''].join('\n').trim();
 const subject='ProActive · DEMO';
 mail=['MIME-Version: 1.0','Subject: =?UTF-8?B?'+enc(subject)+'?=','From: lab@example.org','To: sales@example.org','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',enc(memo).match(/.{1,76}/g).join('\r\n')].join('\r\n');
 el('state').textContent='Черновик готов. Скачайте письмо, чтобы сохранить подборку. Данные не отправлены.';
 el('preview').textContent=memo;openStep(3);
};
el('download').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([mail],{type:'message/rfc822'}));a.download='ProActive-demo.eml';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)};
el('restart').onclick=()=>{
 selected.clear();undoItems=null;form.reset();format.value=0;group.value=-1;query.value='';baseOnly=false;
 scene.change(0,[]);fillGoals();displaySet(false);list();
 el('previous').disabled=false;el('preview').textContent=mail='';el('basket').scrollTop=0;openStep(1)
};
format.value=String(initialFormat);
fillGoals();scene.change(initialFormat,[]);
if(example==='copper')group.value='-2';
list();
if(example==='copper')flip(find('cu'));
if(example==='mix')flip(find('dp2'));
if(window.top!==window){
 document.body.classList.add('framed');
 window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!info.open&&!fixed&&!e.defaultPrevented){
      window.parent.postMessage('pa-lab.close','*');
   }
 })
}
