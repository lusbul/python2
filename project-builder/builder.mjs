import {zipFiles,normalizePyName,fetchPy,listRepoPy,MAX_PY_BYTES} from './io.mjs';
import {buildProject,makeCover} from './export.mjs';
const $=s=>document.querySelector(s);
const form=$('#project-form'), programBox=$('#programs'), start=$('#workspace'), cacheKey='python-project-builder-v1';
const fields=['author','title','theme','language','libraries','environment','description','goal','objective','theory','method','test1','out1','test2','out2','result','conclusion','sources','palette','coverAlt'];
const filesForRuntime=['runtime/editor.mjs','runtime/engine.js','runtime/turtle.py'];
const maxPrograms=12;
let active=0,cover=null,coverURL='',exporting=false,dirty=false;
const say=(sel,text='')=>$(sel).textContent=text;
function error(text=''){
 const msg=$('#form-status');msg.hidden=!text;msg.textContent=text;
 if(text)msg.scrollIntoView({block:'nearest'});
}
function step(i,scroll=true){
 active=i;error();
 for(const e of document.querySelectorAll('[data-panel]'))e.hidden=+e.dataset.panel!==i;
 for(const b of document.querySelectorAll('[data-step]')){if(+b.dataset.step===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');}
 if(scroll){start.scrollIntoView({block:'start'});document.querySelector(`[data-panel="${i}"] h2`).focus({preventScroll:true});}
 if(i===3)paintCover();
}
const f=name=>form.elements.namedItem(name);
function values(){return Object.fromEntries(fields.map(k=>[k,f(k).value.trim()]));}
function escURL(v,onlyGit=false){
 if(!v)return '';
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&(!onlyGit||['github.com','raw.githubusercontent.com'].includes(u.hostname))?u.href:'';}catch{return '';}
}
function renumber(){
 [...programBox.children].forEach((r,i)=>{r.querySelector('h3').textContent='Програма '+(i+1);r.querySelector('[data-remove]').setAttribute('aria-label','Видалити програму '+(i+1));});
 $('#add-program').disabled=programBox.children.length>=maxPrograms;
}
function rowValues(r){return Object.fromEntries([...r.querySelectorAll('[data-field]')].map(n=>[n.dataset.field,n.value]));}
function rows(){return [...programBox.children].map(rowValues);}
function addProgram(d={},focus=false){
 if(programBox.children.length>=maxPrograms)throw Error(`У проєкті можна додати до ${maxPrograms} програм.`);
 const frag=$('#program-template').content.cloneNode(true), r=frag.firstElementChild;
 r.querySelectorAll('[data-field]').forEach(x=>x.value=d[x.dataset.field]??'');
 r.querySelector('[data-remove]').addEventListener('click',()=>{r.remove();renumber();dirty=true;});
 programBox.append(frag);renumber();if(focus)r.querySelector('[data-field=label]').focus();
}
function addImported(file){
 const filename=normalizePyName(file.filename);
 const duplicate=rows().some(r=>r.filename.trim().toLowerCase()===filename.toLowerCase());
 if(duplicate)throw Error(`Файл «${filename}» уже додано. Перед імпортом змініть ім’я одного з файлів і перевірте назву його імпорту у вашому коді.`);
 addProgram({...file,filename,label:file.label||filename});dirty=true;
}
const msg=e=>e?.message||'Спробуйте ще раз або додайте файл з комп’ютера.';
async function busy(btn,f){
 const text=btn.textContent;btn.disabled=true;btn.textContent='Завантаження…';say('#import-status','');
 try{await f();}catch(e){say('#import-status',msg(e));}finally{btn.disabled=false;btn.textContent=text;}
}
async function localFiles(files){
 const problems=[];let ok=0;
 for(const file of [...files]){
  try{
   if(file.size>MAX_PY_BYTES)throw Error(`«${file.name}» завеликий для імпорту.`);
   const content=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
   if(content.includes('\u0000'))throw Error(`«${file.name}» не є текстовим файлом Python.`);
   addImported({filename:file.name,code:content});ok++;
  }catch(e){problems.push(msg(e));}
 }
 say('#import-status',[`Додано файлів: ${ok}.`,...problems].join(' '));
}
$('#pyfiles').addEventListener('change',async e=>{await localFiles(e.target.files);e.target.value='';});
$('#fetch-code').addEventListener('click',e=>busy(e.currentTarget,async()=>{const file=await fetchPy($('#fileurl').value.trim());addImported(file);$('#fileurl').value='';say('#import-status',`Додано «${file.filename}».`);}));
$('#scan-repo').addEventListener('click',e=>busy(e.currentTarget,async()=>{
 const box=$('#repo-results');box.hidden=true;box.replaceChildren();
 const found=await listRepoPy($('#repourl').value.trim());
 if(!found.length){say('#import-status','У репозиторії не знайдено доступних файлів .py.');return;}
 const title=document.createElement('p');title.textContent='Позначте потрібні файли';box.append(title);
 for(const it of found){const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.dataset.url=it.url;const s=document.createElement('span');s.textContent=it.path||it.filename;l.append(c,s);box.append(l);}
 const b=document.createElement('button');b.type='button';b.textContent='Імпортувати позначені';box.append(b);box.hidden=false;
 b.addEventListener('click',()=>busy(b,async()=>{
   const chosen=[...box.querySelectorAll('input:checked')];
   if(!chosen.length)throw Error('Спочатку позначте хоча б один файл.');
   if(chosen.length>maxPrograms-programBox.children.length)throw Error(`Можна додати ще щонайбільше ${maxPrograms-programBox.children.length} програм.`);
   let count=0;const bad=[];
   for(const c of chosen){try{const file=await fetchPy(c.dataset.url);addImported(file);c.checked=false;c.disabled=true;count++;}catch(e){bad.push(msg(e));}}
   say('#import-status',[`Додано файлів: ${count}.`,...bad].join(' '));
 }));
 if(found.limitReached)say('#import-status','Показано перші знайдені файли. Решту можна додати прямими посиланнями.');
}));
$('#add-program').addEventListener('click',()=>{try{addProgram({},true);dirty=true;}catch(e){say('#import-status',msg(e));}});
function flag(i,txt,control){
 step(i);if(control)control.focus({preventScroll:true});error(txt);return false;
}
function sourceList(v){
 return v.split('\n').filter(x=>x.trim()).slice(0,15).map(line=>{
   const i=line.lastIndexOf('|');
   const label=i<0?'':line.slice(0,i).trim(), url=escURL((i<0?line:line.slice(i+1)).trim());
   if(!url)throw Error('Укажіть джерела окремими рядками як HTTPS-посилання або «назва | посилання».');
   return {label:label||new URL(url).hostname,url};
 });
}
function project(){
 const v=values();
 for(const k of ['author','title','theme','goal']){
   if(!v[k])return flag(k==='goal'?1:0,'Заповніть поле, позначене зірочкою.',f(k));
 }
 let sources;
 try{sources=sourceList(v.sources);}catch(e){return flag(1,msg(e),f('sources'));}
 const parsed=[], seen=new Set(), rowNodes=[...programBox.children];
 for(const [i,r] of rows().entries()){
   const code=r.code.trim()?r.code:'';
   if(!code&&!r.url.trim()){
     if(r.label.trim()||r.filename.trim()||r.notes.trim())return flag(2,`Додайте код або посилання до програми ${i+1} чи видаліть порожній запис.`,rowNodes[i].querySelector('[data-field=code]'));
     continue;
   }
   const url=escURL(r.url.trim(),true);
   if(r.url.trim()&&!url)return flag(2,`Для програми ${i+1} потрібне публічне HTTPS-посилання на GitHub.`,rowNodes[i].querySelector('[data-field=url]'));
   let filename;
   try{filename=normalizePyName(r.filename.trim()||`program_${i+1}.py`);}catch(e){return flag(2,msg(e),rowNodes[i].querySelector('[data-field=filename]'));}
   if(seen.has(filename.toLowerCase()))return flag(2,`Використайте різні імена файлів: «${filename}» повторюється.`,rowNodes[i].querySelector('[data-field=filename]'));
   seen.add(filename.toLowerCase());
   if(new TextEncoder().encode(code).length>MAX_PY_BYTES)return flag(2,`«${filename}» завеликий.`,rowNodes[i].querySelector('[data-field=code]'));
   if(/-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{25,})\b/.test(code))return flag(2,'У коді схоже є приватний ключ або токен GitHub. Вилучіть його перед пакуванням.',rowNodes[i].querySelector('[data-field=code]'));
   parsed.push({filename,label:r.label.trim()||filename,notes:r.notes.trim(),code,url});
 }
 if(!parsed.length)return flag(2,'Додайте щонайменше одну програму або публічне посилання на код.',$('#add-program'));
 const tests=[1,2].filter(i=>v['test'+i]||v['out'+i]).map(i=>`Запуск ${i}: ${v['test'+i]||'умову не вказано'}. Результат: ${v['out'+i]||'не записано'}.`).join('\n');
 const descriptions=[v.result,tests].filter(Boolean).join('\n\n');
 return {...v,sources,programs:parsed,result:descriptions,...(cover?{cover}: {})};
}
async function paintCover(){
 const img=$('#cover-preview');
 if(coverURL){URL.revokeObjectURL(coverURL);coverURL='';}
 if(cover)coverURL=URL.createObjectURL(new Blob([cover.bytes],{type:'image/png'}));
 else{
   try{const svg=makeCover({...values(),title:values().title||'Ваш Python-проєкт',theme:values().theme||'Дослідження і код'});coverURL=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));}
   catch{img.src='hero.webp';return;}
 }
 img.src=coverURL;
}
$('#cover-file').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Оберіть зображення PNG, JPEG або WebP до 8 МБ.');
  const bmp=await createImageBitmap(file);
  const ratio=Math.min(1,1400/Math.max(bmp.width,bmp.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*ratio));canvas.height=Math.max(1,Math.round(bmp.height*ratio));
  canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('Не вдалося прочитати зображення.');
  cover={ext:'png',bytes:new Uint8Array(await blob.arrayBuffer())};$('#remove-cover').hidden=false;dirty=true;paintCover();say('#export-status','Власну обкладинку додано.');
 }catch(e){say('#export-status',msg(e));}finally{e.target.value='';}
});
$('#remove-cover').addEventListener('click',()=>{cover=null;$('#remove-cover').hidden=true;paintCover();say('#export-status','Автоматичну обкладинку відновлено.');});
f('palette').addEventListener('change',paintCover);
function getCurrent(){return {version:1,fields:values(),programs:rows()};}
function apply(data){
 if(data.version!==1||!data.fields||!Array.isArray(data.programs))throw Error('Невідомий формат чернетки.');
 for(const k of fields){const v=data.fields[k];if(typeof v==='string')f(k).value=v;}
 programBox.replaceChildren();
 for(const p of data.programs.slice(0,maxPrograms))addProgram(p);
 if(!programBox.children.length)addProgram({filename:'program_1.py'});
 cover=null;$('#remove-cover').hidden=true;
 $('#preview-area').hidden=true;
 say('#import-status','');say('#export-status','');step(0);dirty=false;
}
$('#save').addEventListener('click',()=>{
 try{localStorage.setItem(cacheKey,JSON.stringify(getCurrent()));say('#draft-status','Чернетку збережено в цьому браузері. Власне фото не зберігається.');dirty=false;}
 catch{say('#draft-status','Браузер не зберіг чернетку. Не закривайте сторінку до завантаження ZIP.');}
});
$('#restore').addEventListener('click',()=>{
 try{const raw=localStorage.getItem(cacheKey);if(!raw)throw Error('У цьому браузері ще немає чернетки.');if(dirty&&!confirm('Замінити поточні поля збереженою чернеткою?'))return;apply(JSON.parse(raw));say('#draft-status','Чернетку відновлено.');}
 catch(e){say('#draft-status',msg(e));}
});
$('#demo').addEventListener('click',()=>{
 if(dirty&&!confirm('Замінити поточні поля навчальним прикладом?'))return;
 apply({version:1,fields:{author:'Команда Turtle',title:'Сніжинки з різною кількістю променів',theme:'Геометрична симетрія',language:'Python 3 · Turtle',libraries:'turtle',environment:'Thonny та браузер',description:'Дві короткі програми малюють візерунки. Можна змінювати число променів.',goal:'Перевірити, як кількість променів впливає на кут повороту.',objective:'1. Побудувати два візерунки.\n2. Змінити лише кількість променів.\n3. Порівняти форму.',theory:'Щоб рівномірно розмістити n променів, після кожного променя повертаємо на 360° / n.',method:'Запустити обидва файли. Залишити довжину променя 96 кроків. Порівняти кут і зображення.',test1:'6 променів',out1:'Кут 60°, шість рівних секторів',test2:'8 променів',out2:'Кут 45°, вісім рівних секторів',result:'Більше променів дає менший проміжок між ними.',conclusion:'Кількість променів змінює кут повороту, але повний оберт лишається 360°.',sources:'Документація Turtle | https://docs.python.org/3/library/turtle.html',palette:'mint',coverAlt:'Стилізована обкладинка про геометрію сніжинок'},programs:[
 {filename:'snowflake.py',label:'Шість променів',notes:'Змініть число променів і передбачте кут повороту.',code:'import turtle as t\n\nt.bgcolor("ivory")\nt.color("teal")\nt.pensize(3)\nfor _ in range(6):\n    t.forward(96)\n    t.backward(96)\n    t.right(360 / 6)\nt.hideturtle()\nt.done()\n'},
 {filename:'eight_rays.py',label:'Вісім променів',code:'from turtle import *\n\ncolor("purple")\nfor _ in range(8):\n    forward(96)\n    backward(96)\n    right(45)\nhideturtle()\ndone()\n'}
 ]});say('#draft-status','Приклад завантажено. Його можна змінювати.');
});
function textOf(v){return typeof v==='string'?v:new TextDecoder().decode(v);}
function asData(bytes,mime){
 const arr=typeof bytes==='string'?new TextEncoder().encode(bytes):bytes;
 let bin='';for(let i=0;i<arr.length;i+=32768)bin+=String.fromCharCode(...arr.subarray(i,i+32768));
 return `data:${mime};base64,${btoa(bin)}`;
}
function preview(p,entries){
 let src=textOf(entries.get('index.html'));
 const css=[...entries].filter(([k])=>k.endsWith('.css')).map(([,v])=>textOf(v)).join('\n');
 const coverFile=[...entries].find(([k])=>/(?:^|\/)cover\.(?:svg|png|webp|jpe?g)$/.test(k));
 if(coverFile){
  const [name,bytes]=coverFile;
  const mime=name.endsWith('.svg')?'image/svg+xml':name.endsWith('.png')?'image/png':name.endsWith('.webp')?'image/webp':'image/jpeg';
  src=src.replaceAll(name,asData(bytes,mime));
 }
 src=src.replace('</head>',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"><style>${css}</style></head>`);
 $('#page-preview').srcdoc=src;$('#preview-area').hidden=false;say('#export-status','Попередній перегляд відкрито.');
}
async function exportNow({download}){
 const p=project();if(!p)return;
 if(exporting)return;
 exporting=true;$('#download-zip').disabled=true;$('#preview').disabled=true;
 try{
   const entries=buildProject(p);
   if(!download){preview(p,entries);return;}
   say('#export-status','Пакую сторінку, код і редактор…');
   await Promise.all(filesForRuntime.map(async file=>{
    const r=await fetch(new URL(file,import.meta.url),{credentials:'omit'});
    if(!r.ok)throw Error('Не вдалося завантажити редактор. Спробуйте ще раз.');
    entries.set(file,new Uint8Array(await r.arrayBuffer()));
   }));
   const archive=zipFiles(entries), a=document.createElement('a');
   const url=URL.createObjectURL(archive);a.href=url;a.download='python-project-pages.zip';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
   say('#export-status',`ZIP підготовлено: ${entries.size} файлів. Розпакуйте його перед завантаженням на GitHub.`);
 }catch(e){say('#export-status',msg(e));}
 finally{exporting=false;$('#download-zip').disabled=false;$('#preview').disabled=false;}
}
$('#preview').addEventListener('click',()=>exportNow({download:false}));
$('#download-zip').addEventListener('click',()=>exportNow({download:true}));
for(const b of document.querySelectorAll('[data-step]'))b.addEventListener('click',()=>step(+b.dataset.step));
for(const b of document.querySelectorAll('[data-next]'))b.addEventListener('click',()=>step(Math.min(3,active+1)));
for(const b of document.querySelectorAll('[data-prev]'))b.addEventListener('click',()=>step(Math.max(0,active-1)));
for(const b of document.querySelectorAll('[data-hint]'))b.addEventListener('click',()=>{
 const field=f('objective'), tip=b.dataset.hint;
 if(field.value.includes(tip)){say('#hint-status','Ця підказка вже додана.');return;}
 const next=field.value.trim()+(field.value.trim()?'\n':'')+tip;
 if(next.length>field.maxLength){say('#hint-status','Скоротіть текст завдань, щоб додати ще одну підказку.');return;}
 field.value=next;dirty=true;say('#hint-status','Додано. Можна перефразувати своїми словами.');
});
form.addEventListener('input',()=>{dirty=true;error();});
form.addEventListener('submit',e=>e.preventDefault());
addProgram();
