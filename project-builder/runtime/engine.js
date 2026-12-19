/* Dedicated worker; spawned from a sandboxed opaque-origin iframe. */
const version='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
const send=({kind,...d})=>postMessage({kind,...d});
let busy=false, logLeft=65000, drawLeft=8000;
function log(kind,text){
 if(logLeft<=0)return;
 text=String(text).slice(0,Math.min(logLeft,2000));logLeft-=text.length+1;send({kind,text});
}
onmessage=async e=>{
 if(busy)return;busy=true;
 const d=e.data||{};
 try{
  importScripts(version+'pyodide.js');
  const py=await loadPyodide({indexURL:version,stdout:v=>log('stdout',v),stderr:v=>log('stderr',v)});
  const input=Array.isArray(d.inputs)?d.inputs.slice(0,1000):[];
  let line=0;
  py.setStdin({stdin:()=>line<input.length?input[line++]:null,isatty:true});
  py.FS.mkdir('/project');
  py.FS.chdir('/project');
  const safe=/^[\p{L}\p{M}\p{N}_.-]{1,100}\.py$/iu;
  for(const [f,s] of Object.entries(d.support||{})){
   if(safe.test(f)&&typeof s==='string'&&s.length<=250000)py.FS.writeFile('/project/'+f,s,{encoding:'utf8'});
  }
  const filename=safe.test(d.filename)?d.filename:'main.py';
  py.FS.writeFile('/project/'+filename,String(d.code??''),{encoding:'utf8'});
  py.FS.mkdir('/__school_runtime');
  py.FS.writeFile('/__school_runtime/turtle.py',String(d.turtle??''),{encoding:'utf8'});
  function draw(s){
   if(drawLeft<=0||typeof s!=='string'||s.length>180000)return;
   try{
    const ops=JSON.parse(s);
    if(!Array.isArray(ops))return;
    const part=ops.slice(0,Math.min(128,drawLeft));
    drawLeft-=part.length;send({kind:'draw',ops:part});
   }catch{}
  }
  py.globals.set('__school_ops',draw);
  py.globals.set('__school_filename',filename);
  send({kind:'ready'});
  await py.runPythonAsync(`
import importlib.util as _util
import sys as _sys
_sys.path.insert(0, "/project")
_school_spec = _util.spec_from_file_location("turtle", "/__school_runtime/turtle.py")
_school_turtle = _util.module_from_spec(_school_spec)
_school_spec.loader.exec_module(_school_turtle)
_school_turtle._emit = __school_ops
_sys.modules["turtle"] = _school_turtle
_school_path = "/project/" + __school_filename
_school_scope = {"__name__": "__main__", "__file__": _school_path}
try:
    with open(_school_path, encoding="utf-8") as _school_file:
        exec(compile(_school_file.read(), _school_path, "exec"), _school_scope)
finally:
    _school_turtle._flush()
`);
  send({kind:'done'});
 }catch(err){
  const msg=String(err).slice(0,10000);
  let note='';
  if(/ModuleNotFoundError|_tkinter|Tkinter/.test(msg))note='\nЦя бібліотека може вимагати настільного Python. Для імпорту власних модулів додайте відповідні .py файли.\n';
  if(/EOFError/.test(msg))note='\nДля input() додайте відповіді в блоці «Вхідні дані» перед запуском.\n';
  send({kind:'error',text:msg+note});
 }
};
