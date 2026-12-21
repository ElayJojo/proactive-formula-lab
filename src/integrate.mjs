import fs from 'node:fs';
const snippet=fs.readFileSync('src/modal.html','utf8');
const local=snippet.replaceAll('https://elayjojo.github.io/proactive-formula-lab/','../');
fs.mkdirSync('docs/embed',{recursive:true});
fs.writeFileSync('docs/embed/index.html',`<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer"><link rel="icon" href="data:,"><title>Конфигуратор в модальном окне</title>
<style>body{display:grid;place-content:center;min-height:100svh;text-align:center;margin:0;padding:24px;box-sizing:border-box;color:#111333;background:linear-gradient(138deg,#d9e3f7,#fff 58%,#ece5f7);font:17px/1.5 Arial,sans-serif}h1{font-size:clamp(35px,5vw,68px);letter-spacing:-.05em;line-height:1.04;margin:0}p{margin:18px auto 28px;color:#434c66;max-width:37ch}</style></head>
<body><h1>Пептидная формула</h1><p>Проверьте, как откроется подбор в окне поверх страницы сайта.</p>${local}</body></html>`);
