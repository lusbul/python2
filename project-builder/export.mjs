const clean=(v,max=15000)=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/gu,'').trim().slice(0,max);
const html=v=>clean(v).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const href=v=>{try{const u=new URL(clean(v,3000));return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?u.href:'';}catch{return '';}};
const programHref=v=>{const u=href(v);if(!u)return '';const p=new URL(u);return ['github.com','www.github.com','raw.githubusercontent.com'].includes(p.hostname)&&!p.port&&p.pathname.split('/').filter(Boolean).length>=2?p.href:'';};
const safeName=(n,i)=>{
 const name=clean(n,100).normalize('NFC').split(/[\\/]/).at(-1)?.replace(/\.py$/i,'').replace(/[^\p{L}\p{M}\p{N}_.-]/gu,'_').replace(/^[.-]+|[.-]+$/g,'').slice(0,65);
 return (name||'program_'+(i+1))+'.py';
};
const filenameParam=v=>encodeURIComponent(v).replace(/'/g,'%27');
const palettes={
 mint:['#087d6a','#085447','#dff7ee','#89edd6','#2362a7'],
 blue:['#3154d0','#253d9c','#e5edff','#b5cbff','#048778'],
 berry:['#a52c68','#742447','#fbe7f0','#fac3db','#6646b4']
};
const palette=v=>Object.hasOwn(palettes,v)?v:'mint';
function motif(theme){
 const t=theme.toLowerCase();
 if(/череп|turtle|геометр|фрактал|орнамент|візерунк|малюн/u.test(t))return 'draw';
 if(/математ|фізик|формул|наук|графік|числ/u.test(t))return 'math';
 if(/ігр|гра|game|квест|пригод/u.test(t))return 'game';
 if(/робот|sensor|сенсор|автомат|датчик|електрон/u.test(t))return 'circuit';
 return 'code';
}
export function makeCover(project){
 const p=palette(project.palette),[a,b,c,d]=palettes[p];
 const t=clean(project.theme||project.title||'Python',180);
 const kind=motif(t+' '+clean(project.libraries));
 const art={
 draw:'<path d="M65 172l72-104 81 106-153-2z" fill="none" stroke-linejoin="round" stroke-width="10"/><g transform="translate(230 142) rotate(-18)"><ellipse rx="37" ry="28" fill="#fff" stroke-width="5"/><circle cx="36" cy="0" r="12" fill="#fff" stroke-width="5"/><path d="M-26-20l-14-10m17 53-13 12M15-22l13-12M17 26l13 11" stroke-width="7" stroke-linecap="round"/><circle cx="40" cy="-2" r="2.5" fill="#161f42" stroke="none"/></g>',
 math:'<path d="M71 191V61m0 130h190" stroke-width="4"/><path d="M84 156q32-45 60-13t76-63" stroke-dasharray="0" stroke-width="10"/><circle cx="85" cy="156" r="8" fill="#fff"/><circle cx="145" cy="144" r="8" fill="#fff"/><circle cx="219" cy="82" r="8" fill="#fff"/>',
 game:'<rect x="71" y="91" width="163" height="83" rx="32" stroke-width="8"/><path d="M106 131h42m-21-21v43" stroke-width="8" stroke-linecap="round"/><circle cx="195" cy="122" r="7" fill="#fff"/><circle cx="208" cy="144" r="7" fill="#fff"/><path d="m236 72 12-15m8 28 20-6" stroke-width="6" stroke-linecap="round"/>',
 circuit:'<rect x="98" y="78" width="104" height="108" rx="12" stroke-width="7"/><rect x="124" y="104" width="52" height="56" rx="5" stroke-width="6"/><path d="M98 99H67V75m31 56H61m37 33H68v26m134-90h30V74m-30 57h40m-40 33h30v27" stroke-width="4"/><circle cx="66" cy="66" r="8" fill="#fff"/><circle cx="232" cy="66" r="8" fill="#fff"/><circle cx="67" cy="198" r="8" fill="#fff"/><circle cx="233" cy="198" r="8" fill="#fff"/>',
 code:'<path d="m104 94-40 39 40 39m93-78 40 39-40 39m-48-91-17 104" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><circle cx="245" cy="67" r="8" fill="#fff"/><circle cx="63" cy="193" r="6" fill="#fff"/>'
 }[kind];
 const words=t.split(/\s+/u), lines=[''];
 for(const w of words){const k=lines.length-1;if(lines[k].length+w.length+(lines[k]?1:0)>22&&lines[k])lines.push(w);else lines[k]+=(lines[k]?' ':'')+w;}
 const selected=lines.slice(0,3);if(lines.length>3)selected[2]=selected[2].slice(0,19)+'…';
 const rows=selected.map((s,i)=>'<text x="60" y="'+(146+i*52)+'" font-size="42" font-weight="750" textLength="'+Math.min(500,Math.max(28,[...s].length*23))+'" lengthAdjust="spacingAndGlyphs">'+html(s)+'</text>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 490" role="img"><title>'+html('Обкладинка · '+t)+'</title><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#101930"/><stop offset="1" stop-color="'+b+'"/></linearGradient><pattern id="grid" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0v34" stroke="#aac6e144" fill="none"/></pattern></defs><rect width="900" height="490" fill="url(#bg)"/><rect width="900" height="490" fill="url(#grid)" opacity=".36"/><circle cx="795" cy="260" r="267" fill="'+a+'" opacity=".3"/><g font-family="system-ui,sans-serif"><text x="60" y="69" fill="'+d+'" font-size="19" font-weight="650" letter-spacing="4">УЧНІВСЬКИЙ ВЕБПРОЄКТ</text><g fill="white">'+rows+'</g><rect x="60" y="361" width="140" height="48" rx="24" fill="'+c+'"/><text x="130" y="392" fill="'+b+'" font-size="21" font-weight="700" text-anchor="middle">'+html(clean(project.language,18)||'Python')+'</text><text x="62" y="445" fill="#dce7f1" opacity=".92" font-size="17">Паспорт · Програми · Вебсторінка</text></g><g transform="translate(542 100) scale(1.02)" stroke="'+d+'" fill="none">'+art+'</g><path d="M545 425h266" stroke="'+d+'" opacity=".49" stroke-dasharray="5 10"/></svg>';
}
const CSS=`
:root{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#142532;background:#f7f9fa;line-height:1.65;--a:#087d6a;--b:#085447;--wash:#e7f5ef;--line:#dce5e8;color-scheme:light}
body[data-palette=blue]{--a:#3154d0;--b:#253d9c;--wash:#e9efff}body[data-palette=berry]{--a:#a52c68;--b:#742447;--wash:#fbeaf1}
*{box-sizing:border-box}body{margin:0}a{color:var(--b);text-underline-offset:.2em}a:focus-visible,button:focus-visible,textarea:focus-visible{outline:3px solid var(--a);outline-offset:4px}.wrap{width:min(1120px,calc(100% - 56px));margin:auto}.skip{position:absolute;left:-9999px}.skip:focus{left:1rem;top:1rem;background:white;padding:.5rem;z-index:5}
h1,h2,h3{line-height:1.13;letter-spacing:-.035em;margin:0 0 .6rem;overflow-wrap:anywhere}h1{font-size:clamp(2.5rem,5.1vw,4.9rem);font-weight:790}h2{font-size:clamp(1.65rem,3vw,2.45rem)}h3{font-size:1.15rem}p{margin:.4rem 0 .9rem;overflow-wrap:anywhere}.kicker{font-size:.75rem;letter-spacing:.12em;text-transform:uppercase;font-weight:800;color:var(--b)}.prose{white-space:pre-wrap;overflow-wrap:anywhere}.muted{font-size:.86rem;color:#516572}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.14fr);gap:clamp(1.2rem,4vw,3.2rem);align-items:center;padding:clamp(1.7rem,6vw,4.7rem) 0 2.7rem;border-bottom:1px solid var(--line)}.hero-no-image{grid-template-columns:1fr;max-width:100%}.hero-no-image .hero-copy{max-width:850px}.hero h1{margin:1rem 0 1.15rem}.hero .author{color:var(--b);font-weight:750;font-size:1rem;margin:0 0 1rem}.hero .intro{font-size:clamp(1rem,1.6vw,1.19rem);color:#435b6b;max-width:65ch}.hero-figure{margin:0;min-width:0;display:grid;place-items:center;border-radius:1.3rem;overflow:hidden;background:var(--wash)}.hero-figure img{display:block;width:100%;height:auto;max-height:510px;object-fit:contain}
.paper{padding:2.25rem 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.passport-head,.section-head{display:flex;justify-content:space-between;gap:1rem;align-items:center}.stamp{flex:none;color:var(--b);border:1px solid var(--b);font:700 .78rem/1.3 ui-monospace,monospace;border-radius:6px;padding:.45rem .65rem}.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:.9rem;overflow:hidden;margin:1.2rem 0}.facts div{background:#fff;padding:1rem 1.2rem}.facts dt{color:#516572;font-size:.83rem;margin-bottom:.2rem}.facts dd{font-weight:680;margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.block{margin-top:1.5rem;max-width:82ch}
.program-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:1rem;margin-top:1.3rem}.program-card{background:#fff;border:1px solid var(--line);padding:1.25rem;border-radius:1rem;min-width:0;display:flex;flex-direction:column}.program-title{display:flex;gap:.8rem;align-items:flex-start}.program-title p{margin:0}.file-icon{flex:none;display:grid;place-items:center;width:2.55rem;height:2.55rem;border-radius:.7rem;background:var(--wash);font:800 .86rem/1 ui-monospace,monospace;color:var(--b)}.program-card .prose{margin-top:1rem;color:#405567}.row{display:flex;flex-wrap:wrap;align-items:center;gap:.7rem}.program-card .row{margin-top:auto;padding-top:1rem}.source-link{font-size:.86rem}.btn,button{display:inline-flex;gap:.5rem;align-items:center;justify-content:center;text-decoration:none;max-width:100%;min-height:44px;border:1px solid var(--line);border-radius:.65rem;padding:.55rem .85rem;background:white;color:#152e40;font:inherit;font-weight:700;cursor:pointer;overflow-wrap:anywhere}.btn.primary{background:var(--b);color:white;border-color:var(--b)}.btn:hover,button:hover{filter:brightness(.96)}button:disabled{opacity:.55;cursor:default}.repo-list{padding-left:1.2rem}.site-foot{text-align:center;color:#607481;font-size:.8rem;padding:1.5rem 0 2rem}.code-window{width:min(850px,calc(100% - 22px));max-height:calc(100dvh - 20px);border:1px solid var(--line);border-radius:1rem;color:#142532;padding:0;background:white;box-shadow:0 18px 70px #152e4566}.code-window::backdrop{background:#0b2238bb}.code-window header{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:1rem;background:#132c3d;color:white;padding:.75rem 1.1rem;z-index:2}.code-window h2{font-size:clamp(1rem,3vw,1.4rem);margin:0}.code-window header button{flex:none}.window-body{padding:1rem}.readonly-code{white-space:pre;overflow:auto;background:#12263a;color:white;padding:1rem;border-radius:.7rem}.rating-paper{border:0;text-align:center;padding:2.2rem 1rem;background:var(--wash);border-radius:1rem;margin-top:1.7rem}.stars{display:flex;justify-content:center;gap:.35rem;flex-wrap:wrap}.stars button{color:#855800;font-size:1.6rem;min-width:44px;line-height:1;padding:.35rem}.stars button[aria-pressed=true]{outline:2px solid #855800}.rating-summary{font-weight:750}
[hidden]{display:none!important}body:has(.code-window[open]){overflow:hidden}canvas,iframe{max-width:100%}textarea{font:inherit;max-width:100%}
@media(max-width:720px){.wrap{width:calc(100% - 30px)}.hero{grid-template-columns:1fr;gap:1.2rem;padding:1.9rem 0 1.8rem}.hero-figure img{max-height:400px}.paper{padding:1.6rem 0}.facts{grid-template-columns:1fr}.facts div{padding:.75rem 1rem}.rating-paper{padding:1.5rem 1rem}.window-body{padding:.7rem}}
@media print{body{background:white}.wrap{width:100%}.hero{padding:0 0 1rem}.hero img{max-height:280px}.btn,button,.code-window,.rating-paper,.skip{display:none!important}.paper{break-inside:avoid}.site-foot{display:none}}

`;
const RUNTIME=String.raw`
const $=s=>document.querySelector(s);
const dlg=$('#code-window'), slot=$('#runner'), heading=$('#window-title'), info=$('#window-note'), status=$('#editor-status');
let dispose=null, runner=null, dataPromise=null, rev=0;
function clearEditor(){
 ++rev;
 if(typeof dispose==='function')dispose();
 dispose=null;
 slot?.replaceChildren();
}
function data(){
 if(!dataPromise)dataPromise=(async()=>{
  const res=await fetch('./project.json',{credentials:'same-origin'});
  if(!res.ok)throw Error();
  const p=await res.json();
  if(!Array.isArray(p.programs))throw Error();
  return p.programs;
 })().catch(e=>{dataPromise=null;throw e;});
 return dataPromise;
}
function make(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
async function show(button,view){
 if(!dlg||!slot)return;
 clearEditor();
 const ticket=rev, card=button.closest('.program-card');
 heading.textContent=card.querySelector('h3').textContent;
 info.textContent=view==='edit'?'Ваші зміни діють лише в цьому вікні.':'Вихідний код · лише читання';
 status.textContent='Відкриваємо…';
 dlg.showModal();
 try{
  const items=await data();
  if(ticket!==rev||!dlg.open)return;
  const p=items[Number(button.dataset.program)];
  if(!p?.hasCode)throw Error();
  if(view==='read'){
   const pre=make('pre',''),code=make('code',p.code);
   pre.className='readonly-code';pre.tabIndex=0;pre.setAttribute('aria-label',p.filename);pre.append(code);slot.append(pre);
  }else{
   if(!runner)runner=import('./runtime/editor.mjs').catch(e=>{runner=null;throw e;});
   const module=await runner;
   if(ticket!==rev||!dlg.open)return;
   const files=Object.fromEntries(items.filter(x=>x.hasCode&&x.filename!==p.filename).map(x=>[x.filename,x.code]));
   dispose=module.mountRunner(slot,{code:p.code,filename:p.filename,files});
   if(p.desktop)info.textContent='Редагувати можна тут. Для запуску цієї програми завантажте .py та відкрийте його в Python на комп’ютері.';
  }
  status.textContent='';
 }catch{
  if(ticket===rev&&dlg.open)status.textContent='Не вдалося відкрити код. Спробуйте ще раз або завантажте файл .py.';
 }
}
dlg?.addEventListener('close',()=>{if(!dlg.open)clearEditor();});
$('#close-window')?.addEventListener('click',()=>dlg.close());
document.querySelectorAll('[data-mode][data-program]').forEach(b=>b.addEventListener('click',()=>show(b,b.dataset.mode)));

const ratings=$('#ratings'), average=$('#rating-average'), feedback=$('#rating-status'), stars=[...document.querySelectorAll('[data-stars]')];
const RATING_BASE='https://python-project-ratings.lus0561.chatgpt.site';
if(ratings&&ratings.dataset.project&&globalThis.isSecureContext&&location.protocol==='https:'&&RATING_BASE.startsWith('https://')){
 const id=ratings.dataset.project;
 const key='python-project-rating:'+id;
 const address=RATING_BASE+'/api/ratings/'+id;
 let vote=null,busy=false,loadRevision=0;
 let voter;
 // If browser storage is denied, do not misrepresent a temporary ID as persistent.
 try{
  voter=localStorage.getItem(key+':voter');
  if(!voter){voter=crypto.randomUUID();localStorage.setItem(key+':voter',voter);}
  vote=Number(localStorage.getItem(key+':stars'))||null;
 }catch{voter=null;}
 const paint=()=>stars.forEach(a=>{
  const value=Number(a.dataset.stars);a.textContent=vote>=value?'★':'☆';a.setAttribute('aria-pressed',String(vote===value));
  a.disabled=busy||!voter;
 });
 const update=v=>{average.textContent=v.count>0?Number(v.average).toLocaleString('uk-UA',{maximumFractionDigits:1})+' / 5  ·  '+v.count+' · кількість оцінок':'Оцінок ще немає';};
 async function request(args){
  const r=await fetch(address,{...args,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error();
  const v=await r.json();
  if(!Number.isInteger(v.count)||v.count<0||(v.count>0&&(!Number.isFinite(v.average)||v.average<1||v.average>5)))throw Error();
  return v;
 }
 feedback.textContent=voter?'Можна змінити свою оцінку.':'Для оцінювання потрібно дозволити збереження даних у браузері.';
 paint();
 const initial=loadRevision;
 request().then(v=>{if(initial===loadRevision)update(v);}).catch(()=>{if(initial===loadRevision)average.textContent='Не вдалося завантажити оцінки';});
 for(const a of stars)a.addEventListener('click',async()=>{
  if(!voter||busy)return;
  ++loadRevision;busy=true;paint();
  const value=Number(a.dataset.stars);
  feedback.textContent='Зберігаємо оцінку…';
  try{
   update(await request({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stars:value,voterId:voter})}));
   vote=value;
   try{localStorage.setItem(key+':stars',String(vote));}catch{}
   feedback.textContent='Дякуємо! Ваша оцінка: '+vote+' із 5.';
  }catch{feedback.textContent='Оцінку не збережено. Спробуйте ще раз.';}
  finally{busy=false;paint();}
 });
}
`;
function coverFile(project) {
 const v=project.cover;
 const ext=clean(v?.ext,12).toLowerCase().replace(/^\./,'').replace(/^jpeg$/,'jpg');
 const bytes=v?.bytes;
 if(bytes instanceof Uint8Array&&bytes.length<=8*1024*1024){
   const b=(...prefix)=>prefix.every((x,i)=>bytes[i]===x);
   const sig={
    png:()=>b(137,80,78,71,13,10,26,10), jpg:()=>b(255,216,255),
    gif:()=>b(71,73,70,56)&&(bytes[4]===55||bytes[4]===57)&&bytes[5]===97,
    webp:()=>b(82,73,70,70)&&[87,69,66,80].every((x,i)=>bytes[8+i]===x)
   };
   if(Object.hasOwn(sig,ext)&&sig[ext]())return ['cover.'+ext,bytes];
 }
 return null;
}
const readme=(title)=>`# Учнівський Python-проєкт

Це готова статична сторінка Python-проєкту: паспорт, коротка теорія, джерела та добірка програм із редактором коду.

## Опублікувати на своєму GitHub Pages

1. Розпакуйте ZIP. Відкрийте свій репозиторій або створіть окремий репозиторій для проєкту.
2. Перегляньте файли перед публікацією. Не публікуйте телефони, адреси, повні імена без дозволу, паролі, токени, приватні посилання або чужий код без дозволу.
3. У корені репозиторію виберіть **Add file → Upload files**. Додайте **вміст архіву**, зберігши назви та папки (зокрема runtime і programs). Файл index.html має бути в обраній папці публікації, а не всередині ZIP. Зафіксуйте зміни.
4. У **Settings → Pages → Build and deployment** виберіть **Deploy from a branch**, гілку **main** (або свою основну) і папку **/(root)**. Натисніть **Save**. Можливість публікації приватного репозиторію залежить від плану й налаштувань GitHub.
5. Після розгортання відкрийте адресу, яку GitHub покаже в **Settings → Pages**. Перед тим як ділитися, перевірте вигляд сторінки та натисніть «Запустити» на прикладі власного коду.

## Локальний перегляд

Паспорт і посилання на файли відкриваються з index.html. Для редактора потрібен HTTP(S). Якщо Python встановлено, відкрийте термінал у корені розпакованої папки, виконайте \`python -m http.server 8000\` і перейдіть на http://localhost:8000.

Для першого запуску Python у вебредакторі потрібен інтернет. Браузер підтримує навчальний набір команд Turtle, але не повний настільний Turtle/Tkinter. Інші програми можна завантажити як .py й запустити у звичному середовищі. Код не запускається, поки відвідувач не натисне кнопку запуску.
`;
const sections=(rows)=>rows.map(([k,v])=>clean(v)?'<section class="block"><h3>'+k+'</h3><p class="prose">'+html(v)+'</p></section>':'').join('');
export function buildProject(project){
 const a=project??{};
 const title=clean(a.title,180)||'Мій Python-проєкт', author=clean(a.author,180), theme=clean(a.theme,220), lang=clean(a.language,50)||'Python';
 const p=palette(a.palette);
 const ratingId=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(a.ratingId??"")?a.ratingId:"";
 const cover=coverFile({...a,title,theme,language:lang});
 const used=new Set();
 const programs=(Array.isArray(a.programs)?a.programs:[]).slice(0,40).map((v,i)=>{
   const suggestion=safeName(v?.filename||v?.label,i), stem=suggestion.slice(0,-3);let filename=suggestion,j=2;
   while(used.has(filename.toLowerCase())){filename=stem+'_'+j+'.py';j++;}
   used.add(filename.toLowerCase());
   const code=typeof v?.code==='string'?v.code.replace(/^\uFEFF/,''):'';
   const url=programHref(v?.url);
   const desktop=code.split("\n").some(l=>/^\s*(?:from|import)\s+(?:tkinter|pygame)(?:[.\s,]|$)/.test(l));
   return {filename,desktop,label:clean(v?.label,180)||filename,notes:clean(v?.notes,4000),code,hasCode:code.trim().length>0,url};
 }).filter(x=>x.hasCode||x.url);
 const sources=(Array.isArray(a.sources)?a.sources:[]).slice(0,30).map(x=>({url:href(x?.url),label:clean(x?.label,200)})).filter(x=>x.url);
 const extension=' target="_blank" rel="noopener noreferrer"';
 const facts=[['Мова програмування',lang],['Бібліотеки',a.libraries],['Середовище запуску',a.environment],['Тема',theme]].filter(([,v])=>clean(v));
 const pass='<dl class="facts">'+facts.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+html(v)+'</dd></div>').join('')+'</dl>'+sections([['Мета проєкту',a.goal],['Теорія',a.theory]]);
 const list=programs.map((x,i)=>'<article class="program-card"><div class="program-title"><span class="file-icon" aria-hidden="true">'+String(i+1).padStart(2,"0")+'</span><div><h3>'+html(x.label)+'</h3>'+(x.label!==x.filename?'<p class="muted">'+html(x.filename)+'</p>':'')+'</div></div>'+(x.notes?'<p class="prose">'+html(x.notes)+'</p>':'')+'<div class="row">'+(x.hasCode?'<button class="btn primary" type="button" data-mode="edit" data-program="'+i+'" aria-haspopup="dialog">Код і редактор <span aria-hidden="true">↗</span></button>':'')+(x.url?'<a class="'+(x.hasCode?'source-link':'btn primary')+'" href="'+html(x.url)+'"'+extension+'>GitHub ↗</a>':'')+(x.desktop?'<span class="muted">Запуск на комп’ютері</span>':'')+'</div></article>').join('');
 const editor=programs.length?'<section class="paper" id="code"><div class="section-head"><div><p class="kicker">Програмування</p><h2>Програми</h2></div><span class="stamp" aria-hidden="true">'+String(programs.length).padStart(2,"0")+' / PY</span></div><p class="muted">Відкрийте програму, щоб переглянути, змінити або запустити її код.</p><div class="program-list">'+list+'</div></section><dialog class="code-window" id="code-window" aria-labelledby="window-title" aria-describedby="window-note"><header><h2 id="window-title">Код Python</h2><button type="button" id="close-window" autofocus>Закрити ×</button></header><div class="window-body"><p id="window-note" class="muted"></p><p class="muted" role="status" id="editor-status"></p><div id="runner"></div></div></dialog>':'';
 const ratings=ratingId?'<section class="paper rating-paper" id="ratings" data-project="'+ratingId+'"><p class="kicker">Враження від проєкту</p><h2>Відгуки</h2><p>Як Вам проєкт? Поставте від 1 до 5 зірок.</p><div class="stars" role="group" aria-label="Оцінка від 1 до 5">'+[1,2,3,4,5].map(n=>'<button type="button" data-stars="'+n+'" aria-label="'+n+' із 5" aria-pressed="false" disabled>☆</button>').join('')+'</div><p class="rating-summary" id="rating-average" aria-live="polite"></p><p id="rating-status" class="muted" role="status">Оцінювання доступне після публікації на GitHub Pages.</p></section>':'';
 const refs=sources.length?'<section class="paper" id="sources"><p class="kicker">Матеріали</p><h2>Джерела</h2><ul class="repo-list">'+sources.map(x=>'<li><a href="'+html(x.url)+'"'+extension+'>'+html(x.label||x.url)+' ↗</a></li>').join('')+'</ul></section>':'';
 const image=cover?'<figure class="hero-figure"><img src="'+cover[0]+'" alt="'+html(clean(a.coverAlt,220)||'Обкладинка проєкту «'+title+'»')+'"></figure>':'';
 const index='<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>'+html(title)+'</title><link rel="stylesheet" href="project.css">'+((editor||ratings)?'<script type="module" src="project-page.mjs"></script>':'')+'</head><body data-palette="'+p+'"><a class="skip" href="#main">До змісту</a><main class="wrap" id="main"><section class="hero'+(cover?'':' hero-no-image')+'" aria-labelledby="project-title"><div class="hero-copy"><p class="kicker">Учнівський Python-проєкт</p><h1 id="project-title">'+html(title)+'</h1>'+(author?'<p class="author">'+html(author)+'</p>':'')+(a.description?'<p class="prose intro">'+html(a.description)+'</p>':'')+'</div>'+image+'</section><section class="paper passport" id="passport"><div class="passport-head"><div><p class="kicker">Про проєкт</p><h2>Паспорт</h2></div><span class="stamp" aria-hidden="true">PY</span></div>'+pass+'</section>'+editor+refs+ratings+'</main><footer class="site-foot"><div class="wrap">'+html(title)+'</div></footer></body></html>\n';

 const m=new Map([['index.html',index],['project.css',CSS],['project-page.mjs',RUNTIME],['project.json',JSON.stringify({title,programs},null,2)+'\n'],['README.md',readme(title)],['.nojekyll','']]);
 if(cover)m.set(...cover);
 for(const x of programs)if(x.hasCode)m.set('programs/'+x.filename,x.code);
 return m;
}
