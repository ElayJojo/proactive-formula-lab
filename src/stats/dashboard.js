import {analyze,choices,findPairs,selectProjects,sorted,toCSV} from './analysis.mjs';

const byId = id => document.getElementById(id);
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const source = JSON.parse(byId('fixture').textContent);
const filters = byId('filters');
const options = choices(source);
const number = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1});
const indexFormat = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const percent = value => value == null ? '—' : number.format(value*100)+'\u00a0%';
const projects = n => n+' '+(n%100>=11 && n%100<=14 ? 'проектов' :
  n%10===1 ? 'проект' : n%10>=2 && n%10<=4 ? 'проекта' : 'проектов');
const sort = {products:{key:'n',desc:true},pairs:{key:'n',desc:true}};
const pagination = {size:8,page:0};
let rows, data, expanded = false;

byId('sourceSize').textContent = source.length+' вымышленных проекта';
const initial = new URLSearchParams(location.search);
for (const [field, values] of Object.entries(options)) {
  const select = byId(field);
  for (const value of values) select.add(new Option(value,value));
  if (values.includes(initial.get(field))) select.value = initial.get(field);
}

function values() {
  return Object.fromEntries(new FormData(filters));
}
function syncURL() {
  // File links work offline. Avoid pushing a new history entry on each change.
  const url = new URL(location.href);
  for (const [field,value] of Object.entries(values())) {
    if (value) url.searchParams.set(field,value);
    else url.searchParams.delete(field);
  }
  if (location.protocol !== 'file:' && location.href !== url.href) history.replaceState(null,'',url);
}

// Four plateaus on the same zero-to-total scale. Only the connecting part
// interpolates. A zero at the next stage really does end the band.
function funnel(counts) {
  const heights = counts.map(c => 40*c/data.n);
  const blocks = heights.map((h,i) => {
    const x = i*250, a = i ? x+47 : 0, b = i<3 ? x+203 : 1000;
    const rect = '<rect class="step'+i+'" x="'+a+'" y="'+(40-h)+'" width="'+(b-a)+'" height="'+2*h+'"/>';
    if (i===3) return rect;
    const next = heights[i+1], mid = x+250, end = mid+47;
    const path = 'M'+b+' '+(40-h)+' C'+mid+' '+(40-h)+' '+mid+' '+(40-next)+' '+end+' '+(40-next)+
      ' V'+(40+next)+' C'+mid+' '+(40+next)+' '+mid+' '+(40+h)+' '+b+' '+(40+h)+' Z';
    return rect+'<path class="step'+i+'" opacity=".42" d="'+path+'"/>';
  });
  byId('funnel').innerHTML = blocks.join('');
}

function summary() {
  const counts = [data.n,data.asked,data.sent,data.paid];
  const notes = [
    data.n === source.length ? 'Все проекты' : 'Из '+source.length+' проектов',
    percent(data.requestRate)+' заявок',
    data.asked ? percent(data.deliveryRate)+' запросов' : 'Нет запросов',
    data.eligible ? percent(data.conversion)+' за 60 дней' : 'Нет полных 60 дней',
  ];
  [...byId('stages').children].forEach((el,i) => {
    el.querySelector('.metric-value').textContent = counts[i];
    el.querySelector('p').textContent = notes[i];
    el.querySelector('i').style.setProperty('--share',counts[i]/data.n);
  });
  funnel(counts);
  const note = byId('reading');
  if (data.eligible) {
    note.innerHTML = 'Запросов без выдачи образцов — <b>'+(data.asked-data.sent)+'</b>. '+
      'Первая закупка за 60 дней — в <b>'+data.paid+' из '+data.eligible+'</b> проектов (<strong>'+percent(data.conversion)+'</strong>).';
  } else {
    note.textContent = 'Для расчёта конверсии нужны проекты с полными 60 днями после выдачи образца.';
  }
}

function drill(field,name) {
  const target = byId(field);
  target.value = target.value === name ? '' : name;
  update();
  target.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:document.documentElement.classList.contains('keys') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}
function ranking(id,field,items) {
  const holder = byId(id);
  const all = byId('allComponents');
  if (id === 'components') {
    all.hidden = items.length <= 7;
    all.innerHTML = (expanded ? 'Свернуть' : 'Все компоненты ('+items.length+')')+icon('down');
    all.setAttribute('aria-expanded',String(expanded));
    if (!expanded) items = items.slice(0,7);
  }
  holder.replaceChildren(...items.map(item => {
    const button = document.createElement('button');
    const active = byId(field).value===item.name;
    const action = active ? 'Снять фильтр' : 'Отобрать проекты';
    button.setAttribute('aria-pressed',String(active));
    button.title = action+' · '+item.name;
    button.setAttribute('aria-description',action);
    button.innerHTML = '<span class="rank-name"></span><span class="bar"><i></i></span>'+
      '<b>'+item.n+'</b><span class="share">'+percent(item.n/data.n)+'</span>';
    button.firstChild.textContent = item.name;
    button.querySelector('i').style.setProperty('--share',item.n/data.n);
    button.onclick = () => drill(field,item.name);
    return button;
  }));
}
byId('allComponents').onclick = () => {
  expanded=!expanded;
  ranking('components','component',data.components);
};

const columns = {
  products: [
    ['name','Продукт'],['n','Заявки'],['asked','Запросили'],['sent','Получили'],
    ['eligible','Прошло 60 дней'],['paid','Оплатили'],['conversion','Конверсия'],
  ],
  pairs: [
    ['name','Пара'],['n','Вместе'],['expected','Ожидалось'],['index','Индекс'],['asked','Запросили'],
    ['eligible','Прошло 60 дней'],['paid','Оплатили'],['conversion','Конверсия'],
  ],
};
function changeSort(type,key) {
  const state = sort[type];
  state.desc = state.key===key ? !state.desc : key!=='name';
  state.key=key;
  if (type==='pairs') showPairs(0); else renderProducts();
  byId(type).querySelector('th[aria-sort] button').focus({preventScroll:true});
}
function cellValue(field, value) {
  if (value == null) return '—';
  if (field==='conversion') return percent(value);
  if (field==='expected') return number.format(value);
  if (field==='index') return indexFormat.format(value)+'×';
  return value;
}
function makeTable(type,items) {
  const state = sort[type];
  const table = document.createElement('table');
  table.setAttribute('aria-label', type==='pairs'?'Совместный выбор':'Результаты по типу продукта');
  const head = table.createTHead().insertRow();
  for (const [key,label] of columns[type]) {
    const th = document.createElement('th');
    th.scope = 'col';
    if (key===state.key) th.setAttribute('aria-sort',state.desc?'descending':'ascending');
    const button = document.createElement('button');
    button.innerHTML = label+icon('sort');
    button.setAttribute('aria-label','Сортировать · '+label);
    button.onclick = () => changeSort(type,key);
    th.append(button);
    head.append(th);
  }
  const body = table.createTBody();
  for (const item of items) {
    const tr = body.insertRow();
    const visible = type==='pairs' ? ['name','n','index','conversion'] : ['name','n','paid','conversion'];
    const extra = [];
    for (const [field,label] of columns[type]) {
      const td = tr.insertCell();
      td.dataset.label = label;
      td.dataset.col = field;
      if (!visible.includes(field)) {
        td.className='extra';
        td.id=type+'-'+tr.rowIndex+'-'+field;
        extra.push(td.id);
      }
      const text = cellValue(field,item[field]);
      if (field==='name' && type==='products') {
        const button = document.createElement('button');
        button.textContent = text;
        button.setAttribute('aria-pressed',String(byId('format').value===text));
        button.title = byId('format').value===text ? 'Снять фильтр' : 'Выбрать продукт';
        button.onclick = () => drill('format',text);
        td.append(button);
      } else {
        const value = document.createElement('span');
        value.textContent = text;
        if (item[field]==null) {
          value.title='Недостаточно наблюдений';
          value.setAttribute('aria-label',value.title);
        }
        td.append(value);
      }
    }
    const expand = document.createElement('button');
    expand.className='row-details';
    expand.innerHTML=icon('down');
    expand.setAttribute('aria-expanded','false');
    expand.setAttribute('aria-label','Подробности · '+item.name);
    expand.setAttribute('aria-controls',extra.join(' '));
    tr.cells[0].append(expand);
    tr.onclick = event => {
      if (event.target.closest('button:not(.row-details)') || !expand.offsetWidth || window.getSelection()?.toString()) return;
      expand.setAttribute('aria-expanded',String(tr.classList.toggle('open')));
    };
  }
  const holder = byId(type);
  holder.replaceChildren(table);
  // On narrow screens the same rows stack, so provide sorting outside the header.
  const mobile = document.createElement('div');
  mobile.className = 'mobile-sort';
  const select = document.createElement('select');
  select.setAttribute('aria-label','Сортировать '+(type==='pairs'?'пары':'продукты'));
  for (const [key,label] of columns[type]) select.add(new Option(label,key));
  select.value = state.key;
  const direction = document.createElement('button');
  direction.dataset.dir = state.desc?'descending':'ascending';
  direction.setAttribute('aria-label',state.desc?'Сортировать по возрастанию':'Сортировать по убыванию');
  direction.innerHTML = icon('sort');
  select.onchange = () => {
    changeSort(type,select.value);
    holder.querySelector('select').focus({preventScroll:true});
  };
  direction.onclick = () => {
    changeSort(type,state.key);
    holder.querySelector('.mobile-sort button').focus({preventScroll:true});
  };
  mobile.append('Сортировка',select,direction);
  holder.prepend(mobile);
}
function renderProducts() {
  makeTable('products',sorted(data.products,sort.products.key,sort.products.desc));
}
function showPairs(page) {
  const {size} = pagination;
  const matches = sorted(findPairs(data.pairs,byId('pairQuery').value),sort.pairs.key,sort.pairs.desc);
  const offset = page*size;
  pagination.page=page;
  byId('pairs').hidden=!matches.length;
  byId('noPairs').hidden=!!matches.length;
  byId('noPairs').textContent=data.pairs.length
    ? 'Таких пар нет. Попробуйте другое название.'
    : 'В этой выборке нет заявок с несколькими компонентами.';
  byId('pairQuery').disabled=!data.pairs.length;
  byId('limitNote').hidden=!matches.length;
  byId('range').parentElement.hidden=!matches.length;
  byId('range').textContent=matches.length ? (offset+1)+'–'+Math.min(offset+size,matches.length)+' из '+matches.length : '';
  byId('prev').disabled=!page;
  byId('next').disabled=offset+size>=matches.length;
  if (matches.length) makeTable('pairs',matches.slice(offset,offset+size));
}
function move(step) {
  showPairs(pagination.page+step);
  if (byId('pairs').getBoundingClientRect().top<0) {
    byId('pairs').scrollIntoView({block:'start'});
    byId('pairs').querySelector('.mobile-sort select').focus({preventScroll:true});
  }
}
byId('prev').onclick = () => move(-1);
byId('next').onclick = () => move(1);
byId('pairQuery').oninput = () => showPairs(0);

function update() {
  const applied = values();
  rows = selectProjects(source,applied);
  data = analyze(rows);
  for (const field of Object.keys(options)) {
    const label = byId(field).parentElement;
    label.classList.toggle('applied',!!applied[field]);
    label.dataset.current = applied[field];
  }
  byId('clearFilters').disabled=!Object.values(applied).some(Boolean);
  byId('report').hidden=!rows.length;
  byId('nothing').hidden=!!rows.length;
  byId('export').disabled=!rows.length;
  byId('pairQuery').value='';
  byId('live').textContent=rows.length
    ? projects(rows.length)+'. Оплатили '+data.paid+' из '+data.eligible+'.'
    : 'Нет проектов. Измените один из фильтров.';
  syncURL();
  if (!rows.length) return;
  summary();
  ranking('components','component',data.components);
  ranking('goals','goal',data.goals);
  renderProducts();
  showPairs(0);
}
filters.onchange=update;
filters.onsubmit=event=>event.preventDefault();
filters.onreset=event=>{
  event.preventDefault();
  for (const field of Object.keys(options)) byId(field).value='';
  expanded=false;
  update();
  byId('format').focus({preventScroll:true});
};
byId('clearAll').onclick=()=>filters.reset();
byId('export').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([toCSV(rows)],{type:'text/csv;charset=utf-8'}));
  link.download='ProActive-demo-'+rows.length+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),8000);
};
const about = byId('about');
byId('method').onclick=()=>{about.showModal();about.scrollTop=0};
about.querySelector('.dismiss').onclick=byId('understood').onclick=()=>about.close();
about.onclick=event=>{
  if (event.target!==about) return;
  const rect=about.getBoundingClientRect();
  if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) about.close();
};
document.addEventListener('keydown',()=>document.documentElement.classList.add('keys'));
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('keys'));
update();
