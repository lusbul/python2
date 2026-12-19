const base=new URL('./',import.meta.url);
const safeName=/^[\p{L}\p{M}\p{N}_.-]{1,100}\.py$/iu;
const CSP="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: https://cdn.jsdelivr.net; worker-src blob:; connect-src https://cdn.jsdelivr.net; base-uri 'none'; form-action 'none'";
const bridge=String.raw`
 let worker=null,blob=null;
 addEventListener('message',function(e){
  if(e.source!==parent || !e.data || e.data.kind!=='launch' || worker)return;
  const {job,source,payload}=e.data;
  try{
   blob=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   worker=new Worker(blob);
   worker.onmessage=x=>parent.postMessage({job,...x.data},'*');
   worker.onerror=()=>parent.postMessage({job,kind:'fatal',text:'Не вдалося завантажити виконавче середовище Python.'},'*');
   worker.postMessage(payload);
  }catch(error){ parent.postMessage({job,kind:'fatal',text:String(error)},'*'); }
 });
 addEventListener('pagehide',()=>{ if(worker)worker.terminate(); if(blob)URL.revokeObjectURL(blob); });
 parent.postMessage({kind:'runner-ready'},'*');
`;
const doc='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+CSP+'"></head><body><script>'+bridge+'</'+'script></body></html>';
let seq=0,runtime;
const load=()=>runtime??=(Promise.all(['engine.js','turtle.py'].map(async file=>{
 const r=await fetch(new URL(file,base)); if(!r.ok) throw Error('Не знайдено '+file+'. Завантажте папку runtime повністю.');return r.text();
})).catch(e=>{runtime=null;throw e;}));
const limit=65536;
function num(x){return Number.isFinite(x)&&Math.abs(x)<1e7}
export function mountRunner(host,{code='',filename='main.py',files={}}={}){
 if(!(host instanceof HTMLElement))throw new TypeError('Потрібен контейнер редактора');
 filename=typeof filename==='string'&&safeName.test(filename)?filename:'main.py';
 const original=String(code??'');
 const id='pb-runner-'+(++seq);
 const root=document.createElement('div');
 root.className='pb-runner';
 root.innerHTML=`
 <style>
 .pb-runner{display:grid;gap:.7rem;color:#142743}.pb-runner *{box-sizing:border-box}
 .pb-runner label,.pb-runner summary{font-weight:720}.pb-runner summary{cursor:pointer}
 .pb-runner .pr-code,.pb-runner .pr-input{width:100%;resize:vertical;background:#f8fbff;color:#12233e;border:1px solid #9fb2ca;border-radius:.65rem;padding:.75rem;font:500 .91rem/1.55 ui-monospace,monospace;tab-size:4;direction:ltr}
 .pb-runner .pr-code{min-height:190px}.pb-runner .pr-input{min-height:66px}
 .pb-runner .pr-controls{display:flex;flex-wrap:wrap;gap:.5rem}
 .pb-runner button{font:inherit;font-weight:720;cursor:pointer;min-height:44px;max-width:100%;padding:.55rem .8rem;border:1px solid #abbed7;border-radius:.65rem;background:#eff5fc;color:#163767}
 .pb-runner button[data-action=run]{background:#006d61;color:#fff;border-color:#006d61}
 .pb-runner button:disabled{opacity:.55;cursor:default}
 .pb-runner .pr-status{min-height:1.5em;margin:0}
 .pb-runner .pr-console{margin:0;background:#0e2139;color:#eef7ff;min-height:94px;max-height:15rem;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:.7rem;border-radius:.65rem;font:.88rem/1.45 ui-monospace,monospace}
 .pb-runner .pr-help{color:#425873;font-size:.88rem;margin:0}.pb-runner details p{margin:.3rem 0}
 .pb-runner canvas{display:block;max-width:100%;height:auto;border:1px solid #b7c7dc;border-radius:.65rem;background:#fff}
 .pb-runner [hidden]{display:none!important}
 </style>
 <label for="${id}-code">Код Python <span class="pr-file"></span></label>
 <textarea class="pr-code" id="${id}-code" rows="10" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
 <details><summary>Вхідні дані для input()</summary><label for="${id}-input">Одне значення в рядку</label>
 <textarea class="pr-input" id="${id}-input" rows="2" spellcheck="false" placeholder="Наприклад:&#10;12&#10;Олена"></textarea><p class="pr-help">Запишіть відповіді перед запуском програми.</p></details>
 <div class="pr-controls"><button type="button" data-action="run">▶ Запустити</button><button type="button" data-action="stop" disabled>Зупинити</button><button type="button" data-action="restore">Відновити код</button><button type="button" data-action="download">Завантажити .py</button></div>
 <p class="pr-status" role="status" aria-live="polite">Код не запускається автоматично.</p>
 <output class="pr-console" aria-label="Консоль програми" tabindex="0"></output>
 <canvas width="640" height="420" hidden role="img" aria-label="Малюнок, створений командою Turtle"></canvas>
 <p class="pr-help">Для запуску потрібен інтернет. Підтримуються базовий Python і навчальний набір команд Turtle. Tkinter, графічні вікна, події миші та бібліотеки, яких немає в проєкті, можуть потребувати настільного Python.</p>`;
 host.replaceChildren(root);
 const $=q=>root.querySelector(q),edit=$('.pr-code'),input=$('.pr-input'),out=$('.pr-console'),stat=$('.pr-status'),canvas=$('canvas'),ctx=canvas.getContext('2d');
 $('.pr-file').textContent='· '+filename;edit.value=original;
 const run=$('[data-action=run]'),stop=$('[data-action=stop]');
 let iframe=null,job=0,timer=0,disposed=false,ops=[],frames=0,world=null,bg='#ffffff',refresh=0;
 function output(s){
  if(out.textContent.length>=limit)return;
  const prev=out.textContent, next=prev+String(s);
  out.textContent=next.length>=limit?next.slice(0,limit-25)+'\n[Вивід обрізано]\n':next;
  out.scrollTop=out.scrollHeight;
 }
 function redraw(){
  refresh=0;
  canvas.hidden=false;
  const width=canvas.width,height=canvas.height;
  const [llx,lly,urx,ury]=world||[-width/2,-height/2,width/2,height/2];
  const x=v=>(v-llx)/(urx-llx)*width,y=v=>height-(v-lly)/(ury-lly)*height;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#fff';ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
  ctx.lineCap='round';ctx.lineJoin='round';
  const fill=(v)=>{ctx.fillStyle='#142743';if(typeof v==='string')ctx.fillStyle=v.slice(0,100);};
  for(const a of ops){
   const [type,...d]=a;
   if(type==='line' && d.slice(0,4).every(num)){
    ctx.beginPath();ctx.moveTo(x(d[0]),y(d[1]));ctx.lineTo(x(d[2]),y(d[3]));
    ctx.lineWidth=Math.min(50,Math.max(.5,Number(d[5])||1));ctx.strokeStyle='#142743';if(typeof d[4]==='string')ctx.strokeStyle=d[4].slice(0,100);ctx.stroke();
   }else if(type==='dot' && d.slice(0,3).every(num)){
    ctx.beginPath();ctx.arc(x(d[0]),y(d[1]),Math.min(200,Math.max(.25,d[2]/2)),0,Math.PI*2);fill(d[3]);ctx.fill();
   }else if(type==='fill' && Array.isArray(d[0]) && d[0].length<=15000){
    const pts=d[0].filter(p=>Array.isArray(p)&&p.length===2&&p.every(num));
    if(!pts.length)continue;ctx.beginPath();ctx.moveTo(x(pts[0][0]),y(pts[0][1]));for(const p of pts.slice(1))ctx.lineTo(x(p[0]),y(p[1]));ctx.closePath();fill(d[1]);ctx.fill();
   }else if(type==='text' && d.slice(0,2).every(num)){
    fill(d[4]);ctx.textAlign=['center','right'].includes(d[3])?d[3]:'left';ctx.font=Math.min(60,Math.max(9,Number(d[5])||14))+'px sans-serif';ctx.fillText(String(d[2]).slice(0,500),x(d[0]),y(d[1]));
   }
  }
 }
 function draw(pack){
  if(!Array.isArray(pack))return;
  for(const a of pack.slice(0,500)){
   if(!Array.isArray(a)||!Array.isArray(a[1]))continue;
   const [id,entry]=a,[type,...d]=entry;
   if(type==='reset'){ops=[];frames=0;world=null;bg='#fff'}
   else if(type==='clear'){ops=ops.filter(v=>v.at(-1)!==id);}
   else if(type==='bg'&&typeof d[0]==='string'){bg=d[0].slice(0,100);}
   else if(type==='size'&&d.slice(0,2).every(num)){
    canvas.width=Math.max(200,Math.min(1000,Math.round(d[0])));
    canvas.height=Math.max(160,Math.min(800,Math.round(d[1])));
   }else if(type==='world'&&d.length===4&&d.every(num)&&d[0]<d[2]&&d[1]<d[3])world=d;
   else if(['line','dot','fill','text'].includes(type)&&frames<8000){ops.push([...entry,id]);frames++;}
  }
  if(!refresh)refresh=requestAnimationFrame(redraw);
 }
 function finish(message){clearTimeout(timer);window.removeEventListener('message',receive);iframe?.remove();iframe=null;run.disabled=false;stop.disabled=true;if(message)stat.textContent=message;}
 function receive(e){
  if(e.source!==iframe?.contentWindow||e.origin!=='null'||!e.data)return;
  const data=e.data;
  if(data.kind==='runner-ready'){iframe.contentWindow.postMessage({kind:'launch',job,source:iframe._source,payload:iframe._payload},'*'); delete iframe._source;delete iframe._payload;return;}
  if(data.job!==job)return;
  if(data.kind==='ready'){stat.textContent='Виконуємо програму…';clearTimeout(timer);timer=setTimeout(()=>finish('Запуск зупинено: минуло 12 секунд. Перевірте цикли.'),12000);}
  if(data.kind==='stdout')output(data.text+'\n');
  if(data.kind==='stderr')output(data.text+'\n');
  if(data.kind==='draw')draw(data.ops);
  if(data.kind==='fatal'||data.kind==='error'){output(String(data.text)+'\n');finish('Програма завершилася з помилкою. Подивіться консоль.');}
  if(data.kind==='done')finish('Програму виконано.');
 }
 run.addEventListener('click',async()=>{
  const jobNow=++job;
  run.disabled=true;stop.disabled=false;stat.textContent='Завантажуємо Python…';out.textContent='';canvas.hidden=true;ops=[];frames=0;world=null;bg='#fff';canvas.width=640;canvas.height=420;
  if(refresh){cancelAnimationFrame(refresh);refresh=0;}
  const codeToRun=edit.value;
  if(codeToRun.length>250000){finish('Файл завеликий для браузерної лабораторії (понад 250 000 символів).');return;}
  try{
   if(location.protocol==='file:')throw Error('Для редактора відкрийте сторінку на GitHub Pages або через локальний HTTP-сервер, а не як файл.');
   timer=setTimeout(()=>{++job;finish('Python не завантажився вчасно. Перевірте інтернет і спробуйте ще раз.');},35000);
   const [source,turtle]=await load();
   if(jobNow!==job||disposed)return;
   iframe=document.createElement('iframe');
   iframe.hidden=true;iframe.setAttribute('sandbox','allow-scripts');iframe.title='Ізольоване середовище Python';
   const support=Object.fromEntries(Object.entries(files||{}).filter(([f,c])=>safeName.test(f)&&f!==filename&&typeof c==='string'&&c.length<=250000).slice(0,25));
   iframe._source=source;
   iframe._payload={code:codeToRun,filename,support,turtle,inputs:input.value.slice(0,32000).replace(/\r\n?/g,'\n').split('\n')};
   window.addEventListener('message',receive);
   iframe.srcdoc=doc;root.append(iframe);
  }catch(e){if(jobNow===job){output(e.message+'\n');finish('Не вдалося підготувати запуск.');}}
 });
 stop.addEventListener('click',()=>{++job;finish('Запуск зупинено.');});
 $('[data-action=restore]').addEventListener('click',()=>{edit.value=original;stat.textContent='Початковий код відновлено.';});
 $('[data-action=download]').addEventListener('click',()=>{
  const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(new Blob([edit.value],{type:'text/x-python;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 });
 edit.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  if(e.target.dataset.tabMode!=='on')return;e.preventDefault();edit.setRangeText('    ',edit.selectionStart,edit.selectionEnd,'end');
 }});
 const cleanup=()=>{if(disposed)return;disposed=true;++job;finish();if(refresh)cancelAnimationFrame(refresh);root.remove();};
 return cleanup;
}
