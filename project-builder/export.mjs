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
:root{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#14233c;background:#f2f6fa;line-height:1.62;--a:#087d6a;--b:#085447;--wash:#dff7ee;--line:#d5dfeb;--shadow:0 14px 40px #19375213;color-scheme:light}
body[data-palette=blue]{--a:#3154d0;--b:#253d9c;--wash:#e5edff}body[data-palette=berry]{--a:#a52c68;--b:#742447;--wash:#fbe7f0}
*{box-sizing:border-box}body{margin:0}a{color:var(--b);text-underline-offset:.18em}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid var(--a);outline-offset:3px}
.wrap{width:min(1090px,calc(100% - 32px));margin-inline:auto}.skip{position:absolute;left:-999px}.skip:focus{left:.75rem;top:.5rem;background:white;padding:.6rem;z-index:2}.site-head{background:#14233c;color:#f7fbff}.site-head .wrap{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.5rem 1rem;padding:.8rem 0}.brand{font-weight:800;display:flex;align-items:center;gap:.55rem}.logo{height:32px;width:32px;border-radius:9px;background:#fff2;color:#b8f5eb;display:grid;place-items:center}.site-head a{color:#f0fbff}.nav{display:flex;gap:.9rem;flex-wrap:wrap;font-size:.93rem}
h1,h2,h3{line-height:1.16;letter-spacing:-.028em;margin:0 0 .6rem;overflow-wrap:anywhere}h1{font-size:clamp(2rem,5vw,4rem);line-height:1.02}h2{font-size:clamp(1.4rem,3.6vw,2.15rem)}h3{font-size:1.1rem}p{margin:.36rem 0 .82rem;overflow-wrap:anywhere}.kicker{font-size:.75rem;text-transform:uppercase;font-weight:850;color:var(--b);letter-spacing:.09em;margin:0 0 .5rem}.prose{white-space:pre-wrap;overflow-wrap:anywhere}.hero{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(0,1fr);gap:1.35rem;align-items:center;margin:1.8rem 0 1rem}.hero img{display:block;width:100%;height:auto;max-height:440px;min-height:0;object-fit:contain;border-radius:1.15rem;background:#e8eff6;border:1px solid var(--line)}.hero p{font-size:1.02rem;color:#3b4d68}.hero .kicker{font-size:.75rem;color:var(--b)}.author{font-weight:700}.row{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}.badge{padding:.24rem .64rem;border-radius:99px;background:var(--wash);color:var(--b);font-size:.85rem;font-weight:730;overflow-wrap:anywhere;max-width:100%}
.paper{background:#fff;border:1px solid var(--line);border-radius:1rem;margin:1rem 0;padding:clamp(.9rem,3vw,1.55rem);box-shadow:var(--shadow);overflow-wrap:anywhere}.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem 1rem;margin:.9rem 0}.facts div{background:#f5f8fc;border-radius:.58rem;padding:.55rem .7rem}.facts dt{color:#53647c;font-size:.85rem}.facts dd{margin:0;font-weight:720;white-space:pre-wrap;overflow-wrap:anywhere}.block{padding:.75rem 0;border-top:1px solid var(--line)}.block:last-child{padding-bottom:0}.block p:last-child{margin-bottom:0}
.btn,button{border:1px solid #c6d6e5;border-radius:.6rem;padding:.56rem .77rem;background:#eef5fc;color:#183d64;min-height:44px;font:inherit;font-weight:710;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-align:center;max-width:100%;overflow-wrap:anywhere}.btn:hover,button:hover{background:#dceaf9}.btn.primary{background:var(--b);color:white;border-color:var(--b)}.btn.primary:hover{filter:brightness(1.15)}button:disabled{opacity:.6}select,textarea,input{font:inherit;max-width:100%;color:#14233c}select{padding:.45rem .55rem;min-height:44px;background:white;border:1px solid #bac8d7;border-radius:.5rem}label{font-weight:650}.muted{font-size:.89rem;color:#4e607b}.program-card{border-top:1px solid var(--line);padding:.7rem 0}.program-card:last-child{padding-bottom:0}.pick-row{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;margin:.65rem 0}.pick-row select{min-width:min(100%,14rem)}.repo-list{padding-inline-start:1.3rem}.repo-list li{margin:.4rem 0}.site-foot{text-align:center;color:#485873;margin:2rem 0;padding-bottom:1rem}.sr-hint{padding:.6rem .75rem;background:var(--wash);color:var(--b);border-radius:.55rem}
[hidden]{display:none!important}pre{max-width:100%;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}canvas,iframe{max-width:100%}ol,ul{padding-left:1.3rem}
@media(max-width:690px){.hero{grid-template-columns:minmax(0,1fr);margin-top:1rem}.hero img{max-height:295px}.wrap{width:calc(100% - 24px)}.pick-row select{flex:1}.facts{gap:.35rem}.nav{gap:.7rem}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important}}
@media print{body{background:white}.site-head,.site-foot,.btn,button,#runner,.pick-row,.sr-hint,.skip{display:none!important}.wrap{width:100%}.paper{box-shadow:none;border:1px solid #999;margin:.5rem 0;break-inside:avoid}.hero{grid-template-columns:1fr;margin:.6rem 0}.hero img{display:none}.facts{gap:.3rem}.facts div{background:white;border:1px solid #bbb}}
body{background:radial-gradient(ellipse at 100% 2%,var(--wash) 0,transparent 43rem),#f5f8fc}
.hero{position:relative;overflow:hidden;margin-top:1.55rem;padding:clamp(1.05rem,4vw,2.7rem);border-radius:1.45rem;border:1px solid #223b58;background:radial-gradient(circle at 92% 5%,#2e5275,transparent 60%),#101e35;color:#fff;box-shadow:0 20px 42px #10254234}.hero>div{min-width:0}.hero p,.hero .kicker{color:#e1ecf8}.hero .kicker{color:#a7e5df}.hero .badge{background:#ffffff17;color:#fff;border:1px solid #ffffff2b}.hero img{background:#182a43;border-color:#ffffff32;box-shadow:0 9px 26px #0005}.hero .btn.primary{background:#f3fbff;color:#112a42;border-color:white}.hero .author{color:#abd5dc}.hero a:focus-visible{outline-color:white}
.passport{border-top:5px solid var(--b);background:linear-gradient(180deg,var(--wash) 0,#fff 8.6rem);padding-top:1.25rem}.passport-head,.section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:.8rem}.stamp{flex:none;min-width:3rem;padding:.38rem .56rem;text-align:center;border:2px solid var(--b);border-radius:.55rem;color:var(--b);font:750 .76rem/1.2 ui-monospace,monospace;transform:rotate(4deg)}.passport .facts{gap:.65rem}.passport .facts div{background:#fff;border:1px solid var(--line);border-left:4px solid var(--b)}
.program-list{display:grid;gap:.8rem}.program-card{background:#fbfdff;border:1px solid var(--line);border-radius:.85rem;padding:.85rem 1rem;min-width:0}.program-card:last-child{padding-bottom:.85rem}.program-title{display:flex;gap:.75rem;align-items:flex-start}.file-icon{flex:none;background:var(--wash);color:var(--b);width:2.45rem;height:2.45rem;display:grid;place-items:center;border-radius:.55rem;font:800 .82rem/1 ui-monospace,monospace}.program-title h3{margin-top:.08rem;margin-bottom:.12rem}.program-title p{margin:0}.program-card .row{margin-top:.7rem}.program-card .badge{font-family:ui-monospace,monospace}
.code-window{width:min(860px,calc(100% - 26px));max-height:calc(100dvh - 24px);border:1px solid var(--line);padding:0;border-radius:1.12rem;color:#14233c;background:#fff;box-shadow:0 14px 70px #0a182686;overscroll-behavior:contain}.code-window::backdrop{background:#091c38bc}body:has(.code-window[open]){overflow:hidden}.code-window header{display:flex;position:sticky;top:0;z-index:1;justify-content:space-between;gap:.7rem;padding:.7rem .9rem;background:#132943;color:#fff;align-items:center}.code-window h2{font-size:clamp(1rem,4vw,1.42rem);margin:0}.code-window header button{flex-shrink:0}.window-body{padding:.9rem}.readonly-code{white-space:pre;overflow:auto;max-height:52vh;padding:1rem;background:#112239;color:#eef7ff;border-radius:.7rem;font:.93rem/1.55 ui-monospace,monospace;tab-size:4}.readonly-code code{font:inherit}
.rating-paper{background:linear-gradient(115deg,#fff,var(--wash))}.stars{display:flex;flex-wrap:wrap;gap:.35rem}.stars button{background:#fff;color:#795602;border-color:#d4c49c;font-size:1.65rem;line-height:1;min-width:2.75rem;padding:.22rem .45rem}.stars button[aria-pressed=true]{outline:2px solid #785b0a;outline-offset:1px}.rating-summary{font-weight:750}
@media(max-width:470px){.hero{margin-top:.75rem}.program-card .row .btn{flex:1 1 100%}.facts{grid-template-columns:1fr}.code-window{width:calc(100% - 12px);max-height:calc(100dvh - 12px)}.window-body{padding:.62rem}}
@media print{.hero{background:white;border:0;color:#111;box-shadow:none;padding:0}.hero p,.hero .kicker,.hero .author{color:#222}.hero .badge{color:#222}.rating-paper,.code-window{display:none!important}}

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
 return ['cover.svg',makeCover(project)];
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
 const pass='<dl class="facts">'+facts.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+html(v)+'</dd></div>').join('')+'</dl>'+sections([['Мета проєкту',a.goal],['Теорія коротко',a.theory]]);
 const list=programs.map((x,i)=>'<article class="program-card"><div class="program-title"><span class="file-icon" aria-hidden="true">'+(x.hasCode?'.py':'↗')+'</span><div><h3>'+html(x.label)+'</h3>'+(x.label!==x.filename?'<p class="muted">'+html(x.filename)+'</p>':'')+'</div></div>'+(x.notes?'<p class="prose">'+html(x.notes)+'</p>':'')+'<div class="row">'+(x.hasCode?'<button class="btn" type="button" data-mode="read" data-program="'+i+'" aria-haspopup="dialog">Показати код</button><button class="btn primary" type="button" data-mode="edit" data-program="'+i+'" aria-haspopup="dialog">Відкрити в редакторі</button><a class="btn" href="programs/'+filenameParam(x.filename)+'" download>Завантажити .py ↓</a>':'<span class="badge">Лише посилання</span>')+(x.url?'<a class="btn" href="'+html(x.url)+'"'+extension+'>Переглянути джерело ↗</a>':'')+(x.desktop?'<span class="muted">Запуск на комп’ютері</span>':'')+'</div></article>').join('');
 const editor=programs.length?'<section class="paper" id="code"><div class="section-head"><div><p class="kicker">02 · Майстерня</p><h2>Програми</h2></div><span class="stamp" aria-hidden="true">'+String(programs.length).padStart(2,"0")+' / PY</span></div><p class="muted">Перегляньте код або відкрийте редактор, щоб змінити його та запустити. Код не запускається автоматично.</p><div class="program-list">'+list+'</div></section><dialog class="code-window" id="code-window" aria-labelledby="window-title" aria-describedby="window-note"><header><h2 id="window-title">Код Python</h2><button type="button" id="close-window" autofocus>Закрити ×</button></header><div class="window-body"><p id="window-note" class="muted"></p><p class="muted" role="status" id="editor-status"></p><div id="runner"></div></div></dialog>':'';
 const ratings=ratingId?'<section class="paper rating-paper" id="ratings" data-project="'+ratingId+'"><p class="kicker">Враження від проєкту</p><h2>Відгуки</h2><p>Як Вам проєкт? Поставте від 1 до 5 зірок.</p><div class="stars" role="group" aria-label="Оцінка від 1 до 5">'+[1,2,3,4,5].map(n=>'<button type="button" data-stars="'+n+'" aria-label="'+n+' із 5" aria-pressed="false" disabled>☆</button>').join('')+'</div><p class="rating-summary" id="rating-average" aria-live="polite"></p><p id="rating-status" class="muted" role="status">Оцінювання доступне після публікації на GitHub Pages.</p></section>':'';
 const refs=sources.length?'<section class="paper" id="sources"><p class="kicker">03 · Матеріали</p><h2>Джерела</h2><ul class="repo-list">'+sources.map(x=>'<li><a href="'+html(x.url)+'"'+extension+'>'+html(x.label||x.url)+' ↗</a></li>').join('')+'</ul></section>':'';
 const index='<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>'+html(title)+'</title><link rel="stylesheet" href="project.css">'+((editor||ratings)?'<script type="module" src="project-page.mjs"></script>':'')+'</head><body data-palette="'+p+'"><a class="skip" href="#main">До змісту</a><header class="site-head"><div class="wrap"><span class="brand"><span class="logo" aria-hidden="true">Py</span>Портфоліо учнівських проєктів</span><nav class="nav" aria-label="Навігація проєктом"><a href="#passport">Паспорт</a>'+(editor?'<a href="#code">Код</a>':'')+(refs?'<a href="#sources">Джерела</a>':'')+''+(ratings?'<a href="#ratings">Відгуки</a>':'')+'</nav></div></header><main class="wrap" id="main"><section class="hero" aria-labelledby="project-title"><div><p class="kicker">Учнівський вебпроєкт</p><h1 id="project-title">'+html(title)+'</h1>'+(author?'<p class="author">Авторство: '+html(author)+'</p>':'')+(a.description?'<p class="prose">'+html(a.description)+'</p>':'')+'<div class="row"><span class="badge">'+html(lang)+'</span>'+(theme?'<span class="badge">'+html(theme)+'</span>':'')+'</div>'+(editor?'<p><a class="btn primary" href="#code">До програм ↓</a></p>':'')+'</div><img src="'+cover[0]+'" alt="'+html(clean(a.coverAlt,220)||'Обкладинка проєкту «'+title+'»')+'"></section><section class="paper passport" id="passport"><div class="passport-head"><div><p class="kicker">01 · Відомості</p><h2>Паспорт проєкту</h2></div><span class="stamp" aria-hidden="true">ID / PY</span></div>'+pass+'</section>'+editor+refs+ratings+'</main><footer class="site-foot"><div class="wrap"><a href="#main">↑ На початок</a> · Навчальний вебпроєкт</div></footer></body></html>\n';
 const m=new Map([['index.html',index],['project.css',CSS],['project-page.mjs',RUNTIME],['project.json',JSON.stringify({title,programs},null,2)+'\n'],['README.md',readme(title)],['.nojekyll',''],cover]);
 for(const x of programs)if(x.hasCode)m.set('programs/'+x.filename,x.code);
 return m;
}
