import {zipFiles,normalizePyName,fetchPy,listRepoPy,MAX_PY_BYTES} from './io.mjs';
import {buildProject} from './export.mjs?v=single-20261223';
const $=s=>document.querySelector(s);
const form=$('#project-form'), programBox=$('#programs'), start=$('#workspace'), cacheKey='python-project-builder-v1';
const fields=['author','title','theme','language','libraries','environment','description','goal','theory','sources','palette','coverAlt'];

const maxPrograms=12;
const freshId=()=>crypto.randomUUID();
const validId=v=>/^[0-9a-f-]{36}$/.test(v??'');
let ratingId=freshId(),coverEpoch=0,coverPending=false;
let active=0,cover=null,coverURL='',exporting=false,dirty=false,review=null,reviewEpoch=0,demoArtwork=false;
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
 if(i===3&&review&&!matches(review))clearReview();
 if(i===0)paintCover();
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
 const problems=[],added=[];
 for(const file of files){
  try{
   if(!/\.py$/i.test(file.name))throw Error(`«${file.name}» має бути файлом із розширенням .py.`);
   if(file.size>MAX_PY_BYTES)throw Error(`«${file.name}» завеликий: максимум 256 КБ.`);
   let content;
   try{content=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
   catch{throw Error(`Не вдалося прочитати «${file.name}». Збережіть його як текст UTF-8 і спробуйте ще раз.`);}
   if(content.includes('\u0000'))throw Error(`«${file.name}» не є текстовим файлом Python.`);
   if(!content.trim())throw Error(`«${file.name}» порожній.`);
   const first=programBox.children.length===1?programBox.firstElementChild:null;
   const blank=first&&Object.values(rowValues(first)).every(v=>!v.trim());
   addImported({filename:file.name,code:content});
   if(blank){first.remove();renumber();}
   added.push(file.name);
  }catch(e){problems.push(msg(e));}
 }
 const summary=added.length?`Додано до списку програм (${added.length}): ${added.join(', ')}.`:'Не вдалося додати файли.';
 say('#pyfiles-status',[summary,...problems].join(' '));
}
$('#pyfiles').addEventListener('change',async e=>{
 const input=e.currentTarget, files=Array.from(input.files||[]);
 if(!files.length)return;
 input.disabled=true;
 say('#pyfiles-status','Читаю файли…');
 try{await localFiles(files);}finally{input.value='';input.disabled=false;}
});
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
 for(const k of ['author','title','theme']){
   if(!v[k])return flag(0,'Заповніть поле, позначене зірочкою.',f(k));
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
 return {...v,ratingId,sources,programs:parsed,...(cover?{cover}: {})};
}
async function paintCover(){
 const img=$('#cover-preview');
 if(coverURL){URL.revokeObjectURL(coverURL);coverURL='';}
 img.hidden=!cover&&!demoArtwork;
 $('#cover-placeholder').hidden=!!cover||demoArtwork;
 if(!cover&&demoArtwork){img.src='demo/cover.webp';return;}
 if(!cover){img.removeAttribute('src');return;}
 coverURL=URL.createObjectURL(new Blob([cover.bytes],{type:'image/'+cover.ext}));
 img.src=coverURL;
}
$('#cover-file').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 const token=++coverEpoch;coverPending=true;clearReview();say("#cover-status","Готуємо обкладинку…");
 try{
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)&&!(!file.type&&/\.(?:png|jpe?g|webp)$/i.test(file.name))||file.size>8*1024*1024)throw Error('Оберіть зображення PNG, JPEG або WebP до 8 МБ.');
  const bmp=await createImageBitmap(file);
  const ratio=Math.min(1,1400/Math.max(bmp.width,bmp.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*ratio));canvas.height=Math.max(1,Math.round(bmp.height*ratio));
  canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.86));
  if(!blob)throw Error('Не вдалося прочитати зображення.');
  const bytes=new Uint8Array(await blob.arrayBuffer());if(token!==coverEpoch)return;
  demoArtwork=false;cover={ext:blob.type==='image/webp'?'webp':'png',bytes};clearReview();$('#remove-cover').hidden=false;dirty=true;paintCover();say('#cover-status','Власну обкладинку додано.');
 }catch(e){if(token===coverEpoch)say('#cover-status',msg(e));}finally{if(token===coverEpoch){coverPending=false;e.target.value='';}}
});
$('#remove-cover').addEventListener('click',()=>{++coverEpoch;coverPending=false;cover=null;demoArtwork=false;clearReview();$('#remove-cover').hidden=true;paintCover();say('#cover-status','Обкладинку видалено. Сторінка буде без зображення.');});
f('palette').addEventListener('change',paintCover);
function getCurrent(){return {version:1,ratingId,fields:values(),programs:rows()};}
function apply(data){
 if(data.version!==1||!data.fields||!Array.isArray(data.programs))throw Error('Невідомий формат чернетки.');
 for(const k of fields){const v=data.fields[k];if(typeof v==='string')f(k).value=k==='language'?'Python 3':v;}
 programBox.replaceChildren();
 for(const p of data.programs.slice(0,maxPrograms))addProgram(p);
 if(!programBox.children.length)addProgram();
 ++coverEpoch;coverPending=false;$('#cover-file').value='';cover=null;demoArtwork=false;ratingId=validId(data.ratingId)?data.ratingId:freshId();clearReview();$('#remove-cover').hidden=true;say('#cover-status','');
 if(data.savedCover&&['webp','png'].includes(data.savedCover.ext)&&typeof data.savedCover.base64==='string'){
  const bytes=Uint8Array.from(atob(data.savedCover.base64),c=>c.charCodeAt(0));
  if(bytes.length<=8*1024*1024){cover={ext:data.savedCover.ext,bytes};$('#remove-cover').hidden=false;say('#cover-status','Обкладинку відновлено.');}
 }else if(data.demoArtwork===true){demoArtwork=true;$('#remove-cover').hidden=false;}
 say('#import-status','');say('#pyfiles-status','');say('#export-status','');step(0);dirty=false;
}
$('#save').addEventListener('click',()=>{
 try{if(coverPending)throw Error('Зображення ще готується.');
 let savedCover=null;
 if(cover){let bin='';for(let i=0;i<cover.bytes.length;i+=32768)bin+=String.fromCharCode(...cover.bytes.subarray(i,i+32768));savedCover={ext:cover.ext,base64:btoa(bin)};}
 localStorage.setItem(cacheKey,JSON.stringify({...getCurrent(),savedCover,demoArtwork}));say('#draft-status','Чернетку разом з обкладинкою збережено в цьому браузері.');dirty=false;}
 catch{say('#draft-status','Браузер не зберіг чернетку. Не закривайте сторінку до завантаження ZIP.');}
});
$('#restore').addEventListener('click',()=>{
 try{const raw=localStorage.getItem(cacheKey);if(!raw)throw Error('У цьому браузері ще немає чернетки.');if(dirty&&!confirm('Замінити поточні поля збереженою чернеткою?'))return;apply(JSON.parse(raw));say('#draft-status','Чернетку відновлено.');}
 catch(e){say('#draft-status',msg(e));}
});
function loadCatDemo(){
 apply({
  "version": 1,
  "fields": {
    "author": "Демонстраційний проєкт",
    "title": "Python котики",
    "theme": "Котики у чотирьох програмах",
    "language": "Python 3",
    "libraries": "turtle, tkinter, pygame",
    "environment": "Браузер (ASCII і Turtle); Python на комп’ютері (усі чотири)",
    "description": "Одна тема, чотири способи її показати: малюнок із символів, контур, віконце з кнопкою та мінігра.",
    "goal": "Показати, як у Python та сама ідея стає текстом, малюнком, інтерактивним вікном або грою.",
    "theory": "ASCII-малюнок складається зі звичайних символів: print() виводить їх рядок за рядком. У Turtle малюнок утворюють команди руху пера. У Tkinter кнопка викликає функцію, яка змінює напис. У Pygame ігровий цикл перевіряє клавіші, оновлює положення котика й перемальовує сцену. Turtle і Tkinter входять до стандартної бібліотеки Python, а Pygame потрібно встановити окремо.",
    "sources": "Документація Turtle | https://docs.python.org/3/library/turtle.html\nДокументація Tkinter | https://docs.python.org/3/library/tkinter.html\nДокументація Pygame | https://www.pygame.org/docs/",
    "palette": "mint",
    "coverAlt": "Обкладинка проєкту «Python котики»"
  },
  "programs": [
    {
      "filename": "01_ascii_cat.py",
      "label": "Котик із символів · ASCII",
      "notes": "Без бібліотек. Змініть вираз мордочки, замінивши символи в одному рядку.",
      "code": "print(r\" /\\_/\\ \")\nprint(r\"( o.o )\")\nprint(r\" > ^ < \")\n"
    },
    {
      "filename": "02_turtle_cat.py",
      "label": "Намалюй котика · Turtle",
      "notes": "Працює в редакторі сайту. Змініть колір контуру або розмір вушок.",
      "code": "import turtle as t\n\nt.bgcolor(\"ivory\")\nt.color(\"purple\")\nt.pensize(3)\nt.speed(0)\n\ndef move(x, y):\n    t.penup()\n    t.goto(x, y)\n    t.pendown()\n\n# Голова\nmove(0, -62)\nt.setheading(0)\nt.circle(55)\n\n# Трикутні вушка\nfor x in (-33, 33):\n    move(x - 16, 31)\n    t.goto(x, 73)\n    t.goto(x + 16, 39)\n\n# Вуса\nfor side in (-1, 1):\n    for y in (-14, -23, -32):\n        move(side * 22, y)\n        t.goto(side * 72, y + 4)\n\n# Очі, носик і ротик\nfor x in (-18, 18):\n    move(x, 3)\n    t.dot(9)\nmove(0, -12)\nt.dot(8, \"salmon\")\nt.goto(0, -22)\nt.goto(-9, -27)\nmove(0, -22)\nt.goto(9, -27)\nt.hideturtle()\nt.done()\n"
    },
    {
      "filename": "03_tkinter_cat.py",
      "label": "Нагодуй котика · Tkinter",
      "notes": "Код можна редагувати й завантажувати тут. Для запуску відкрийте .py у Python на комп’ютері з Tkinter.",
      "code": "import tkinter as tk\n\nroot = tk.Tk()\nroot.title(\"Нагодуй котика\")\nroot.geometry(\"340x240\")\nroot.configure(bg=\"#fff8e8\")\nfish_count = 0\n\ncat = tk.Label(root, text=\"🐈\", font=(\"Segoe UI Emoji\", 44), bg=\"#fff8e8\")\ncat.pack(pady=12)\nscore = tk.Label(root, text=\"Рибок: 0\", font=(\"Arial\", 16), bg=\"#fff8e8\")\nscore.pack()\n\ndef feed():\n    global fish_count\n    fish_count += 1\n    score.config(text=f\"Рибок: {fish_count}\")\n\ntk.Button(root, text=\"Дати рибку\", command=feed, padx=12).pack(pady=15)\nroot.mainloop()\n"
    },
    {
      "filename": "04_pygame_cat.py",
      "label": "Злови рибку · Pygame",
      "notes": "Код можна редагувати й завантажувати тут. На комп’ютері встановіть Pygame: python -m pip install pygame. Керуйте котиком стрілками.",
      "code": "import pygame\n\npygame.init()\nscreen = pygame.display.set_mode((480, 300))\npygame.display.set_caption(\"Злови рибку\")\nclock = pygame.time.Clock()\nfont = pygame.font.Font(None, 30)\ncat = pygame.Rect(65, 156, 42, 32)\nfish = pygame.Rect(365, 148, 16, 22)\nscore = 0\nrunning = True\n\nwhile running:\n    for event in pygame.event.get():\n        if event.type == pygame.QUIT:\n            running = False\n    keys = pygame.key.get_pressed()\n    cat.x += 4 * (keys[pygame.K_RIGHT] - keys[pygame.K_LEFT])\n    cat.y += 4 * (keys[pygame.K_DOWN] - keys[pygame.K_UP])\n    cat.clamp_ip(pygame.Rect(0, 34, 480, 266))\n\n    if cat.colliderect(fish):\n        score += 1\n        fish.x = 65 if fish.x > 240 else 365\n        fish.y = 80 if fish.y > 120 else 180\n\n    screen.fill(\"#d9f5db\")\n    x, y = cat.center\n    for dx in (-13, 13):\n        pygame.draw.polygon(screen, \"white\",\n                            [(x + dx - 8, y - 7), (x + dx, y - 25), (x + dx + 8, y - 7)])\n    pygame.draw.ellipse(screen, \"white\", cat)\n    pygame.draw.ellipse(screen, \"white\", cat)\n    for dx in (-7, 7):\n        pygame.draw.circle(screen, \"#223344\", (x + dx, y - 3), 2)\n    pygame.draw.circle(screen, \"#e78494\", (x, y + 3), 3)\n    cx, cy = fish.center\n    pygame.draw.ellipse(screen, \"#246caa\", fish)\n    pygame.draw.polygon(screen, \"#246caa\", [(cx + 4, cy), (cx + 15, cy - 7), (cx + 15, cy + 7)])\n    pygame.draw.circle(screen, \"white\", (cx - 4, cy - 2), 2)\n    screen.blit(font.render(f\"Fish: {score}\", True, \"#234234\"), (12, 10))\n    pygame.display.flip()\n    clock.tick(60)\n\npygame.quit()\n"
    }
  ]
});
 say('#draft-status','Приклад «Python котики» завантажено. Його можна змінювати.');
}
function clearReview(){
 ++reviewEpoch;
 review=null;$('#zip-actions').hidden=true;$('#preview-area').hidden=true;
 if($('#page-preview').hasAttribute('srcdoc'))$('#page-preview').removeAttribute('srcdoc');
}
function snapshot(){return {data:JSON.stringify(getCurrent()),cover,demoArtwork};}
function matches(s){return s.cover===cover&&s.demoArtwork===demoArtwork&&s.data===JSON.stringify(getCurrent());}
async function renderReview(){
 if(exporting)return;
 if(coverPending){say("#export-status","Зображення ще готується. Спробуйте за мить.");return;}
 clearReview();
 const p=project();if(!p)return;
 const current=snapshot(), epoch=reviewEpoch;
 exporting=true;$('#preview').disabled=true;
 try{
   say('#export-status','Готую сторінку…');
   if(!p.cover&&demoArtwork){
     const image=await fetch(new URL('demo/cover.webp',import.meta.url),{credentials:'omit'});
     if(!image.ok)throw Error('Не вдалося відкрити обкладинку. Спробуйте ще раз.');
     p.cover={ext:'webp',bytes:new Uint8Array(await image.arrayBuffer())};
   }
   const entries=buildProject(p);
   const {renderStandalone}=await import('./live-preview.mjs?v=single-20261223');
   const standalone=await renderStandalone(entries);
   const src=await renderStandalone(entries,{preview:true});
   if(epoch!==reviewEpoch||!matches(current))return;
   review={...current,standalone};
   $('#page-preview').srcdoc=src;
   $('#preview-area').hidden=false;
   $('#zip-actions').hidden=false;
   say('#export-status','');
   $('#preview-area').scrollIntoView({block:'start'});
 }catch(e){say('#export-status',msg(e));}
 finally{exporting=false;$('#preview').disabled=false;}
}
function downloadReviewed(zip=false){
 if(exporting)return;
 const checked=review;
 if(!checked||!matches(checked)){clearReview();say('#export-status','Сторінка змінилася. Перегляньте її ще раз.');return;}
 try{
   const blob=zip?zipFiles(new Map([['index.html',checked.standalone]])):new Blob([checked.standalone],{type:'text/html;charset=utf-8'});
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download=zip?'python-project-pages.zip':'index.html';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
   say('#export-status',zip?'ZIP готовий. Усередині лише index.html.':'Готово! Завантажте index.html у корінь свого репозиторію.');
 }catch(e){say('#export-status',msg(e));}
}
$('#preview').addEventListener('click',renderReview);
$('#download-index').addEventListener('click',()=>downloadReviewed(false));
$('#download-zip').addEventListener('click',()=>downloadReviewed(true));
for(const b of document.querySelectorAll('[data-step]'))b.addEventListener('click',()=>step(+b.dataset.step));
for(const b of document.querySelectorAll('[data-next]'))b.addEventListener('click',()=>step(Math.min(3,active+1)));
for(const b of document.querySelectorAll('[data-prev]'))b.addEventListener('click',()=>step(Math.max(0,active-1)));
form.addEventListener('input',()=>{dirty=true;error();if(review||exporting){clearReview();say('#export-status','');}});
form.addEventListener('submit',e=>e.preventDefault());
addProgram();
paintCover();

if(['python-kotyky-cats','python-kotyky'].includes(new URLSearchParams(location.search).get('demo'))){
 loadCatDemo();
 demoArtwork=true;
 $('#remove-cover').hidden=false;
 step(3,false);
 renderReview();
}
