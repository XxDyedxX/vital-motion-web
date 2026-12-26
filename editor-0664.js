/* Vital Motion Alpha 0.5: versioned editor for demonstration programs. */
(function(){
"use strict";
const E=(tag,text,cls)=>{let n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n};
const units=["kg","lb","placas","discos","PC"];
const bases={total:"Total",por_mancuerna:"Por mancuerna",por_lado:"Por lado",asistencia:"Asistencia",carga_adicional:"Carga adicional"};
function validVideo(url){return typeof url==="string"&&url.length<=1000&&/^https:\/\/((www\.)?youtube\.com|youtu\.be|(www\.)?vimeo\.com|player\.vimeo\.com|(www\.)?muscleandstrength\.com|(www\.)?catalystathletics\.com)\/[^\s\\]+$/.test(url)}
function validateAdvanced(x){
 if(Object.hasOwn(x,"rest_seconds")&&(!Number.isInteger(x.rest_seconds)||x.rest_seconds<15||x.rest_seconds>600))throw Error("Descanso: 15–600 segundos en "+x.name+".");
 if(Object.hasOwn(x,"tempo")&&(typeof x.tempo!=="string"||!/^(10|[0-9])-(10|[0-9])-(10|[0-9])-(10|[0-9])$/.test(x.tempo)||x.tempo==="0-0-0-0"))throw Error("Tempo inválido en "+x.name+". Usa cuatro fases de 0–10 s, ej. 3-1-1-0.");
 if(Object.hasOwn(x,"cues")&&(typeof x.cues!=="string"||x.cues.length>1000))throw Error("Indicaciones: máximo 1000 caracteres.");
 if(Object.hasOwn(x,"video_url")&&!validVideo(x.video_url))throw Error("Usa un enlace HTTPS de YouTube, Vimeo, Muscle & Strength o Catalyst Athletics.");
}
function validate(title,plan){
 if(typeof title!=="string"||!title.trim()||title.trim().length>160)throw Error("Escribe un título válido.");
 if(plan.demo!==true||!Number.isInteger(plan.weeks)||plan.weeks<1||plan.weeks>52)throw Error("Duración: 1–52 semanas.");
 if(!Array.isArray(plan.workouts)||plan.workouts.length<1||plan.workouts.length>12)throw Error("Incluye 1–12 sesiones.");
 const names=new Set(),keys=new Set();
 for(const w of plan.workouts){
  const n=w.code.trim().toLowerCase();
  if(!n||w.code.trim().length>80||names.has(n))throw Error("Los nombres de las sesiones deben ser únicos y no vacíos.");
  names.add(n);
  if(w.exercises.length<1||w.exercises.length>20)throw Error("Cada sesión necesita 1–20 ejercicios.");
  let total=0;
  for(const x of w.exercises){
   if(!x.name.trim()||x.name.trim().length>160||!/^[a-zA-Z0-9_-]{1,120}$/.test(x.key)||keys.has(x.key))throw Error("Revisa los nombres e identificadores de los ejercicios.");
   keys.add(x.key);
   if(!units.includes(x.unit)||!Object.hasOwn(bases,x.load_basis))throw Error("Unidad o base de carga incorrecta.");
   if(!["reps","time"].includes(x.mode??"reps"))throw Error("Modalidad inválida.");
   const timed=x.mode==="time";if(timed&&["reps_min","reps_max","rir","tempo"].some(k=>Object.hasOwn(x,k))||!timed&&["seconds_min","seconds_max"].some(k=>Object.hasOwn(x,k)))throw Error("No mezcles repeticiones y tiempo.");
   for(const [value,min,max] of [[x.sets,1,10],...(timed?[[x.seconds_min,1,3600],[x.seconds_max,x.seconds_min,3600]]:[[x.reps_min,1,100],[x.reps_max,x.reps_min,100],[x.rir,0,10]])])if(!Number.isInteger(value)||value<min||value>max)throw Error("Dosificación incorrecta en "+x.name+".");
   if(!Number.isInteger(x.extra_sets??0)||(x.extra_sets??0)<0||(x.extra_sets??0)>3)throw Error("Series extra autorizadas: 0–3.");
   if(!["bilateral","izquierdo","derecho","independiente"].includes(x.laterality??"bilateral"))throw Error("Lateralidad inválida.");
   validateAdvanced(x);
   total+=(x.sets+(x.extra_sets??0))*(x.laterality==="independiente"?2:1);
  }
  if(total>100)throw Error("Máximo 100 series por sesión.");
 }
 return true;
}
function stableKeys(plan,original,uuid){
 const old=new Map(original.workouts.flatMap(w=>w.exercises).map(x=>[x.key,x]));
 const copy=JSON.parse(JSON.stringify(plan));
 for(const w of copy.workouts){w.code=w.code.trim();for(const x of w.exercises){
 x.name=x.name.trim();const previous=old.get(x.key);
 if(previous&&(previous.name!==x.name||previous.unit!==x.unit||previous.load_basis!==x.load_basis||(previous.mode??"reps")!==(x.mode??"reps")||(previous.laterality??"bilateral")!==(x.laterality??"bilateral")))x.key="demo-"+uuid();
 }}
 return copy;
}
function parseImport(raw,original,uuid){
 if(typeof raw!=="string"||raw.length>180000)throw Error("Archivo demasiado grande.");
 let data;try{data=JSON.parse(raw)}catch{throw Error("JSON inválido. Copia el plan estructurado completo.")}
 if(!data||typeof data!=="object"||Array.isArray(data)||!["vital-motion-plan-v1","vital-motion-plan-v2","vital-motion-plan-v3","vital-motion-plan-v4"].includes(data.schema)||typeof data.title!=="string"||!data.plan||data.plan.demo!==true||!Array.isArray(data.plan.workouts))throw Error("Formato no reconocido. Usa vital-motion-plan-v1, v2, v3 o v4 y demo:true.");
 const allowed=(o,keys)=>{if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(k=>!keys.includes(k)))throw Error("El plan contiene campos no compatibles con esta versión.")};
 allowed(data,["schema","title","plan"]);allowed(data.plan,["demo","weeks","workouts"]);
 const old=original.workouts.flatMap(w=>w.exercises.map(e=>({...e,code:w.code}))),used=new Set();
 const plan={demo:true,weeks:data.plan.weeks,workouts:data.plan.workouts.map(w=>{
 allowed(w,["code","exercises"]);if(typeof w.code!=="string"||!Array.isArray(w.exercises))throw Error("Sesión inválida.");
 return {code:w.code.trim(),exercises:w.exercises.map(x=>{
 allowed(x,["key","name","sets","reps_min","reps_max","rir","unit","load_basis","extra_sets","rest_seconds","tempo","cues","video_url","mode","seconds_min","seconds_max","laterality"]);if(typeof x.name!=="string")throw Error("Nombre de ejercicio inválido.");
 const name=x.name.trim(),same=e=>e.name.trim().toLowerCase()===name.toLowerCase()&&e.unit===x.unit&&e.load_basis===x.load_basis&&(e.mode??"reps")===(x.mode??"reps")&&(e.laterality??"bilateral")===(x.laterality??"bilateral");
 let candidates=old.filter(e=>same(e)&&e.code.trim().toLowerCase()===w.code.trim().toLowerCase()&&!used.has(e.key));
 if(candidates.length!==1)candidates=old.filter(e=>same(e)&&!used.has(e.key));
 const explicit=typeof x.key==="string"?old.find(e=>e.key===x.key&&same(e)&&!used.has(e.key)):null;
 const key=explicit?.key||(candidates.length===1?candidates[0].key:"demo-"+uuid());
 used.add(key);const exercise={key,name,sets:x.sets,unit:x.unit,load_basis:x.load_basis,extra_sets:x.extra_sets??0};for(const k of ["laterality","mode","reps_min","reps_max","rir","seconds_min","seconds_max","rest_seconds","tempo","cues","video_url"])if(Object.hasOwn(x,k))exercise[k]=x[k];return exercise;
 })};
 })};
 validate(data.title,plan);return {title:data.title.trim(),plan};
}
function mount(box,program,pairId,onPublish){
 if(program.plan?.demo!==true)return;
 const original=JSON.parse(JSON.stringify(program.plan));let draft=JSON.parse(JSON.stringify(program.plan)),title=program.title,locked=false,pending=null,opened=false;
 const panel=E("section",undefined,"program vm5-panel"),toggle=E("button","Editar programa de prueba"),body=E("div"),notice=E("p",undefined,"muted");
 toggle.type="button";body.hidden=true;
 panel.append(E("small","PLANIFICACIÓN PROFESIONAL","connected"),E("h2","Editor de rutinas"),E("p","Los cambios crean una nueva versión. Las sesiones anteriores conservan su programa original.","muted"),toggle,body);
 box.after(panel);
 function button(text,handler){const b=E("button",text);b.type="button";b.addEventListener("click",handler);return b}
 function field(label,value,onChange,options={}){
 const wrap=E("label",label),input=E(options.choices?"select":"input");
 if(options.choices){for(const [v,l] of options.choices){const o=E("option",l);o.value=v;input.append(o)}}
 else{input.type=options.numeric?"number":"text";if(options.numeric){input.min=String(options.min);input.max=String(options.max);input.step="1";input.inputMode="numeric"}else input.maxLength=options.max||160;}
 input.value=String(value??"");
 input.addEventListener(options.choices?"change":"input",()=>onChange(options.numeric?(input.value===""?NaN:Number(input.value)):input.value));
 wrap.append(input);return wrap;
 }
 function render(){
 body.replaceChildren();
 body.append(E("p","Editando versión "+program.version+" → "+(program.version+1)+". Solo datos ficticios.","muted"));
 const importer=E("details",undefined,"vm66-import");importer.append(E("summary","Importar plan completo (JSON)"),E("p","Pega el plan preparado con tu asistente. Primero se valida y carga como borrador editable; no se publica automáticamente.","muted"));
 const area=E("textarea");area.rows=6;area.maxLength=180000;area.setAttribute("aria-label","Plan JSON");area.placeholder='{"schema":"vital-motion-plan-v4","title":"...","plan":{...}}';
 const file=E("input");file.type="file";file.accept=".json,application/json";file.setAttribute("aria-label","Archivo JSON de plan");file.addEventListener("change",async()=>{const f=file.files?.[0];if(!f)return;if(f.size>180000){notice.textContent="Archivo demasiado grande.";return}try{area.value=await f.text()}catch{notice.textContent="No se pudo leer el archivo."}});
 const sample=button("Copiar plan vigente como plantilla",async()=>{const value=JSON.stringify({schema:"vital-motion-plan-v4",title:program.title,plan:program.plan},null,2);area.value=value;try{await navigator.clipboard.writeText(value);notice.textContent="Plantilla copiada."}catch{notice.textContent="Plantilla visible: puedes copiarla manualmente."}});
 const apply=button("Validar y cargar borrador",()=>{try{const parsed=parseImport(area.value,original,()=>crypto.randomUUID());if(!confirm("Reemplazar el borrador actual por "+parsed.plan.workouts.length+" sesiones importadas? El programa vigente no cambia."))return;draft=parsed.plan;title=parsed.title;render();notice.textContent="Plan importado. Revisa las sesiones antes de publicar."}catch(e){notice.textContent=e.message}});
 importer.append(file,area,sample,apply);body.append(importer,field("Nombre del programa",title,v=>title=v),field("Semanas",draft.weeks,v=>draft.weeks=v,{numeric:true,min:1,max:52}));
 for(let wi=0;wi<draft.workouts.length;wi++){
 const w=draft.workouts[wi],card=E("fieldset"),legend=E("legend","Sesión "+(wi+1));card.append(legend,field("Nombre de la sesión",w.code,v=>w.code=v,{max:80}));
 for(let ei=0;ei<w.exercises.length;ei++){
 const x=w.exercises[ei],ex=E("div",undefined,"vm5-exercise"),grid=E("div",undefined,"vm5-grid");
 ex.append(E("strong","Ejercicio "+(ei+1)),field("Nombre",x.name,v=>x.name=v));
 ex.append(field("Modalidad",x.mode??"reps",v=>{if(v===(x.mode??"reps"))return;if(!confirm("Cambiar modalidad? Se reinicia la dosificación de este ejercicio, sin modificar el historial.")){render();return}x.mode=v;if(v==="time"){delete x.reps_min;delete x.reps_max;delete x.rir;delete x.tempo;x.seconds_min=20;x.seconds_max=30}else{delete x.seconds_min;delete x.seconds_max;x.reps_min=8;x.reps_max=10;x.rir=3}render()},{choices:[["reps","Repeticiones"],["time","Por tiempo / isométrico"]]}));
 ex.append(field("Lateralidad",x.laterality??"bilateral",v=>{x.laterality=v;render()},{choices:[["bilateral","Bilateral"],["independiente","Ambos lados por separado"],["izquierdo","Solo izquierdo"],["derecho","Solo derecho"]]}));
 if(x.laterality==="independiente")ex.append(E("small","La dosis se aplica a cada lado. Para dosis diferentes, crea un ejercicio por lado."));
 for(const [label,key,min,max] of [[x.laterality==="independiente"?"Series por lado":"Series","sets",1,10],...(x.mode==="time"?[["Segundos mín.","seconds_min",1,3600],["Segundos máx.","seconds_max",1,3600]]:[["Reps mín.","reps_min",1,100],["Reps máx.","reps_max",1,100],["RIR","rir",0,10]])])grid.append(field(label,x[key],v=>x[key]=v,{numeric:true,min,max}));
 grid.append(field("Series extra autorizadas",x.extra_sets??0,v=>x.extra_sets=v,{numeric:true,min:0,max:3}));
 ex.append(grid,field("Unidad",x.unit,v=>x.unit=v,{choices:units.map(u=>[u,u])}),field("Base de carga",x.load_basis,v=>x.load_basis=v,{choices:Object.entries(bases)}));
 const advanced=E("details",undefined,"vm662-advanced");advanced.append(E("summary","Prescripción avanzada"),E("small","Opcional · Si no se prescribe descanso, se mantiene la referencia de 120 s."));
 const optional=(k,v)=>{if(v==="")delete x[k];else x[k]=v};
 const rest=field("Descanso prescrito (s)",x.rest_seconds??"",v=>optional("rest_seconds",v),{numeric:true,min:15,max:600});const restInput=rest.querySelector("input");restInput.placeholder="120 (referencia)";restInput.addEventListener("input",()=>{if(restInput.value==="")delete x.rest_seconds});
 const tempo=field("Tempo (ej. 3-1-1-0)",x.tempo??"",v=>optional("tempo",v),{max:11});
 const tempoHint=E("small","Excéntrica · pausa en elongación · concéntrica · pausa en acortamiento. Segundos por fase.");
 const cueLabel=E("label","Indicaciones personalizadas"),cue=E("textarea");cue.rows=3;cue.maxLength=1000;cue.value=x.cues??"";cue.addEventListener("input",()=>optional("cues",cue.value));cueLabel.append(cue);
 const video=field("URL de demostración (HTTPS)",x.video_url??"",v=>optional("video_url",v.trim()),{max:1000});video.querySelector("input").placeholder="https://...";
 advanced.append(rest,...(x.mode==="time"?[]:[tempo,tempoHint]),cueLabel,video,E("small","YouTube, Vimeo, Muscle & Strength o Catalyst Athletics. Se abrirá fuera de Vital Motion."));
 if(["rest_seconds","tempo","cues","video_url"].some(k=>Object.hasOwn(x,k)))advanced.open=true;ex.append(advanced);
 const actions=E("div",undefined,"row");
 if(ei>0)actions.append(button("Subir",()=>{[w.exercises[ei-1],w.exercises[ei]]=[w.exercises[ei],w.exercises[ei-1]];render()}));
 if(ei<w.exercises.length-1)actions.append(button("Bajar",()=>{[w.exercises[ei+1],w.exercises[ei]]=[w.exercises[ei],w.exercises[ei+1]];render()}));
 actions.append(button("Quitar ejercicio",()=>{if(confirm("Quitar este ejercicio del borrador?")){w.exercises.splice(ei,1);render()}}));ex.append(actions);card.append(ex);
 }
 card.append(button("+ Añadir ejercicio",()=>{if(w.exercises.length>=20)return;w.exercises.push({key:"demo-"+crypto.randomUUID(),name:"",sets:3,reps_min:8,reps_max:10,rir:3,unit:"kg",load_basis:"total"});render()}));
 card.append(button("Quitar sesión",()=>{if(confirm("Quitar esta sesión del borrador?")){draft.workouts.splice(wi,1);render()}}));body.append(card);
 }
 body.append(button("+ Añadir sesión",()=>{if(draft.workouts.length>=12)return;draft.workouts.push({code:"Nueva sesión "+(draft.workouts.length+1),exercises:[]});render()}));
 const publish=button("Publicar nueva versión",async()=>{
 if(locked)return;
 if(!pending){
 try{validate(title,draft);const plan=stableKeys(draft,original,()=>crypto.randomUUID());validate(title,plan);
 if(!confirm("Publicar la versión "+(program.version+1)+" para la cuenta deportista de prueba? Las versiones anteriores se conservan."))return;
 pending={p_id:crypto.randomUUID(),p_pair_id:pairId,p_base_version:program.version,p_title:title.trim(),p_plan:plan};
 }catch(e){notice.textContent=e.message;return}
 }
 locked=true;body.querySelectorAll("input,select,textarea,button").forEach(x=>x.disabled=true);toggle.disabled=true;notice.textContent="Publicando…";
 try{await onPublish(pending);if(panel.isConnected)notice.textContent="Versión confirmada. Actualiza para verla."}
 catch(e){if(panel.isConnected){notice.textContent="No se confirmó la publicación. Reintenta con los mismos datos o cancela y consulta la versión vigente.";publish.textContent="Reintentar publicación";publish.disabled=false;cancel.disabled=false;}}
 finally{locked=false}
 });
 publish.className="primary";
 const cancel=button("Cancelar edición",()=>{if(!locked&&confirm("Descartar el borrador y consultar el programa vigente?")){pending=null;panel.remove()}});
 body.append(publish,cancel,notice);
 }
 toggle.addEventListener("click",()=>{if(locked)return;opened=!opened;body.hidden=!opened;toggle.textContent=opened?"Ocultar editor":"Editar programa de prueba";if(opened&&!body.hasChildNodes())render()});
}
window.VitalMotionEditor=Object.freeze({validate,validateAdvanced,validVideo,stableKeys,parseImport,mount});
})();