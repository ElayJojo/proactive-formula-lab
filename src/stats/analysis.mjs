// A row is a project, not an individual sample or a unit sold.
const alphabet = new Intl.Collator('ru', {numeric:true});
const ratio = (value, total) => total ? value / total : null;
const stages = ['asked','sent','eligible','paid'];
const parts = row => [...new Set(row.actives ? row.actives.split(' + ') : [])].sort(alphabet.compare);

export function choices(rows) {
  function options(values) {return [...new Set(values)].sort(alphabet.compare)}
  return {
    format: options(rows.map(row => row.format)),
    goal: options(rows.map(row => row.goal)),
    component: options(rows.flatMap(parts)),
  };
}

export function selectProjects(rows, {format, goal, component} = {}) {
  return rows.filter(row => (!format || row.format === format)
    && (!goal || row.goal === goal)
    && (!component || parts(row).includes(component)));
}

function group(map, name, row) {
  if (!map.has(name)) map.set(name, {name,n:0,asked:0,sent:0,eligible:0,paid:0});
  const result = map.get(name);
  result.n++;
  for (const key of stages) result[key] += row[key];
}

export function sorted(items, key='n', descending=true) {
  return [...items].sort((a,b) => {
    const x = a[key], y = b[key];
    // A hidden small-sample statistic is never a measured zero.
    if (x == null || y == null) return (x == null) - (y == null);
    const order = typeof x === 'string' ? alphabet.compare(x,y) : x - y;
    return (descending ? -order : order) || b.n-a.n || alphabet.compare(a.name,b.name);
  });
}

export function analyze(rows) {
  const products = new Map(), goals = new Map(), actives = new Map(), pairs = new Map();
  const total = {n:rows.length, asked:0, sent:0, eligible:0, paid:0};
  for (const row of rows) {
    for (const key of stages) total[key] += row[key];
    group(products,row.format,row);
    group(goals,row.goal,row);
    const names = parts(row);
    names.forEach((name,i) => {
      group(actives,name,row);
      for (const partner of names.slice(i+1)) group(pairs,name+' + '+partner,row);
    });
  }
  for (const item of pairs.values()) {
    const [a,b] = item.name.split(' + ');
    item.expected = actives.get(a).n * actives.get(b).n / total.n;
    item.index = item.n >= 5 ? ratio(item.n,item.expected) : null;
    item.conversion = item.eligible >= 5 ? ratio(item.paid,item.eligible) : null;
  }
  for (const item of products.values()) item.conversion = ratio(item.paid,item.eligible);
  return {
    ...total,
    requestRate:ratio(total.asked,total.n),
    deliveryRate:ratio(total.sent,total.asked),
    conversion:ratio(total.paid,total.eligible),
    products: sorted(products.values()),
    components: sorted(actives.values()),
    goals: sorted(goals.values()),
    pairs: sorted(pairs.values()),
  };
}

export function findPairs(pairs, query) {
  const normalize = s => s.toLowerCase().replace(/[^а-яёa-z0-9]+/gi,'');
  const words = query.split(/[+\s]+/).map(normalize).filter(Boolean);
  return pairs.filter(row => words.every(part => normalize(row.name).includes(part)));
}

export function toCSV(rows) {
  const labels = ['Источник','Продукт','Задача','Компоненты','Запросили образцы','Получили образцы','Прошло 60 дней','Первая закупка за 60 дней'];
  const body = rows.map(row => [row.sourceName,row.format,row.goal,row.actives,...stages.map(key => row[key])]);
  const escape = value => '"' + String(value).replaceAll('"','""') + '"';
  return '\uFEFF' + [labels,...body].map(row => row.map(escape).join(';')).join('\r\n') + '\r\n';
}
