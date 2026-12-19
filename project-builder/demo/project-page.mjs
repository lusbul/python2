
const $=s=>document.querySelector(s);
const selector=$('#program-picker'), slot=$('#runner'), info=$('#selected-program'), status=$('#editor-status');
let dispose=null, current=0, parsed=null, runner=null, ticket=0;
function make(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function display(index){
 const items=parsed?.programs;if(!items?.length)return;
 current=index;const p=items[index];if(!p)return;
 const rev=++ticket;
 if(typeof dispose==='function')dispose();else if(dispose&&typeof dispose.destroy==='function')dispose.destroy();
 dispose=null;slot.replaceChildren();info.replaceChildren();
 const title=make('h3',p.label||p.filename);info.append(title);
 if(p.notes){const notes=make('p',p.notes);notes.className='prose';info.append(notes);}
 if(!p.hasCode){status.textContent='До цієї програми додано лише посилання. Відкрийте її у списку файлів нижче.';return;}
 status.textContent='Завантажуємо редактор…';
 const moduleFiles=Object.fromEntries(items.filter(x=>x.hasCode&&x.filename!==p.filename).map(x=>[x.filename,x.code]));
 if(!runner)runner=import('../runtime/editor.mjs').catch(e=>{runner=null;throw e;});
 runner.then(r=>{
   if(rev!==ticket)return;
   dispose=r.mountRunner(slot,{code:p.code,filename:p.filename,files:moduleFiles});
   status.textContent='';
 }).catch(e=>{
   if(rev!==ticket)return;
   status.textContent='Редактор не відкрився. Код можна завантажити у списку файлів і запустити у своєму Python.';
   const box=make('pre',p.code);box.setAttribute('aria-label','Вихідний код');slot.replaceChildren(box);
 });
}
async function start(){
 if(!selector)return;
 if(location.protocol==='file:'){status.textContent='У локальному перегляді доступні паспорт і файли. Відкрийте сторінку через локальний вебсервер або GitHub Pages для запуску редактора.';return;}
 try{
   const res=await fetch('./project.json',{credentials:'same-origin'});
   if(!res.ok)throw new Error('Дані проєкту недоступні');
   parsed=await res.json();if(!Array.isArray(parsed.programs)||!parsed.programs.length)throw new Error('Немає програм');
   const first=Math.max(0,parsed.programs.findIndex(p=>p.hasCode));
   selector.replaceChildren();
   parsed.programs.forEach((p,i)=>{const o=make('option',(p.label||p.filename)+(p.hasCode?'':' (лише посилання)'));o.value=String(i);selector.append(o);});
   selector.value=String(first);selector.disabled=false;
   selector.addEventListener('change',()=>display(Number(selector.value)));
   for(const button of document.querySelectorAll('[data-open-program]')){
      const i=Number(button.dataset.openProgram);
      if(!parsed.programs[i]?.hasCode)continue;
      button.disabled=false;
      button.addEventListener('click',()=>{
          if(Number(selector.value)!==i){selector.value=String(i);display(i);}
          selector.scrollIntoView({block:'center'});
          selector.focus({preventScroll:true});
      });
   }
   display(first);
 }catch(e){status.textContent='Дані редактора не завантажилися. Переконайтеся, що project.json і папка runtime є поруч з index.html.';}
}
start();
