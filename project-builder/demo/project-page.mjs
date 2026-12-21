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
   if(!runner)runner=import('../runtime/editor.mjs').catch(e=>{runner=null;throw e;});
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
