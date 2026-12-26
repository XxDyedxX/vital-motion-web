
"use strict";
const base="https://pjpnycovirmqxshmbqdv.supabase.co", key="sb_publishable_PM_VyDoyCyIPE0I2VNQL7g_cSb-dIKB";
const q=s=>document.querySelector(s);
let auth=null,busy=false,expiryTimer=null,activeTab="home",exportUI=null;
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c])}
async function request(path,{method="GET",body,token}={}){const headers={apikey:key,"Content-Type":"application/json"};if(token)headers.Authorization="Bearer "+token;let response=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});let raw=await response.text();if(!response.ok){let e=new Error("Solicitud no completada");e.status=response.status;throw e}return raw?JSON.parse(raw):null}
function clear(){exportUI?.dispose();exportUI=null;clearTimeout(expiryTimer);workoutUI?.dispose();workoutUI=null;auth=null;activeTab="home";pending=null;demoProgram=null;q("#dashboard").hidden=true;q("#login").hidden=false;q("#roleTitle").textContent="Área privada";q("#content").replaceChildren();q("#status").textContent="";q("#password").value=""}
function setBusy(v){busy=v;q("#submit").disabled=v;q("#refresh").disabled=v;q("#logout").disabled=v}
async function read(table,params=""){return request("/rest/v1/"+table+"?"+params,{token:auth.access_token})}

let demoProgram=null,pending=null,workoutUI=null;
function attachForm(program,box){
 demoProgram=program;
 box.insertAdjacentHTML("afterend",'<section class="card"><h2>Registrar entrenamiento de prueba</h2><p class="muted">Completa las series que quieras guardar. Utiliza solo datos ficticios.</p><label for="workout">Sesión</label><select id="workout">'+program.plan.workouts.map((w,i)=>'<option value="'+i+'">'+esc(w.code)+'</option>').join("")+'</select><form id="record"><div id="exercises"></div><label for="rpe">RPE global (opcional, 0–10)</label><input id="rpe" type="number" min="0" max="10" step="1" inputmode="numeric"><button id="saveWorkout" class="primary" type="submit">Guardar en la nube</button></form><p id="saveMsg" role="status"></p></section>');
 renderExercises();q("#workout").onchange=renderExercises;q("#record").onsubmit=saveWorkout;
}
function exerciseSlots(w){return w.exercises.flatMap(e=>(e.laterality==="independiente"?["izquierdo","derecho"]:[e.laterality??"bilateral"]).map(side=>({...e,side})))}
function renderExercises(){
 const w=demoProgram.plan.workouts[Number(q("#workout").value)];
 q("#exercises").innerHTML=exerciseSlots(w).map((e,i)=>'<fieldset><legend>'+esc(e.name+(e.side!=="bilateral"?" · "+e.side:""))+'</legend><small>'+esc(e.sets)+' series · '+(e.mode==="time"?esc(e.seconds_min)+'–'+esc(e.seconds_max)+' s':esc(e.reps_min)+'–'+esc(e.reps_max)+' reps · RIR '+esc(e.rir))+' · '+esc(e.unit)+(e.load_basis==="por_mancuerna"?" por mancuerna":" total")+'</small><div class="setline"><small>#</small><small>Carga</small>'+(e.mode==="time"?'<small>Segundos</small>':'<small>Reps</small><small>RIR</small>')+'</div>'+Array.from({length:e.sets+(window.VitalMotionWorkout&&Number.isInteger(e.extra_sets)&&e.extra_sets>=0&&e.extra_sets<=3?e.extra_sets:0)},(_,j)=>'<div class="setline" data-row data-ex="'+i+'" data-set="'+(j+1)+'"><span>'+(j+1)+'</span>'+[["load","Carga","0","99999","0.001"],...(e.mode==="time"?[["seconds","Segundos","1","36000","1"]]:[["reps","Repeticiones","1","1000","1"],["rir","RIR","0","10","1"]])].map(a=>'<input aria-label="'+esc(e.name)+' '+a[1]+' serie '+(j+1)+'" data-v="'+a[0]+'" type="number" min="'+a[2]+'" max="'+a[3]+'" step="'+a[4]+'" inputmode="'+(a[0]==="load"?"decimal":"numeric")+'">').join("")+'</div>').join("")+'</fieldset>').join("");
}
function makePayload(){
 const w=demoProgram.plan.workouts[Number(q("#workout").value)],rows=[],omissions=[];
 for(const r of q("#record").querySelectorAll("[data-row]")){
 if(r.hidden)continue;
 if(r.dataset.omitted){omissions.push({exercise_key:exerciseSlots(w)[Number(r.dataset.ex)].key,set_number:Number(r.dataset.set),side:exerciseSlots(w)[Number(r.dataset.ex)].side,reason:r.dataset.omitted});continue}
 const ex=exerciseSlots(w)[Number(r.dataset.ex)],timed=ex.mode==="time";
 const v=(timed?["load","seconds"]:["load","reps","rir"]).map(k=>r.querySelector('[data-v="'+k+'"]').value);
 if(v.every(x=>x===""))continue;
 if(v.some(x=>x==="")||!Number.isFinite(+v[0])||+v[0]<0||+v[0]>=100000||!Number.isInteger(+v[1])||+v[1]<1||+v[1]>(timed?36000:1000)||(!timed&&(!Number.isInteger(+v[2])||+v[2]<0||+v[2]>10)))throw Error(timed?"Completa carga y segundos reales.":"Completa carga, repeticiones y RIR de cada serie utilizada.");
 rows.push({exercise_key:ex.key,set_number:Number(r.dataset.set),side:ex.side,load:+v[0],...(timed?{seconds:+v[1]}:{reps:+v[1],rir:+v[2]})});
 }
 if(!rows.length&&!omissions.length)throw Error("Registra al menos una serie o una omisión.");
 const rpe=q("#rpe").value;
 if(rpe!==""&&(!Number.isInteger(+rpe)||+rpe<0||+rpe>10))throw Error("RPE debe estar entre 0 y 10.");
 return {p_id:crypto.randomUUID(),p_program_id:demoProgram.id,p_workout:w.code,p_rpe:rpe===""?null:+rpe,p_sets:rows,p_omissions:omissions,p_feedback:workoutUI?.getFeedback?.()??null};
}
async function saveWorkout(ev){
 ev.preventDefault();if(busy||!auth)return;
 const msg=q("#saveMsg");
 if(!pending){try{workoutUI?.validate();pending=makePayload()}catch(e){msg.textContent=e.message;return}}
 const token=auth.access_token;
 workoutUI?.lock();q("#workout").disabled=true;q("#record").querySelectorAll("input").forEach(x=>x.disabled=true);
 setBusy(true);q("#saveWorkout").disabled=true;msg.textContent="Guardando en Supabase…";
 try{
 const id=await request("/rest/v1/rpc/vm_save_demo_session_feedback",{method:"POST",token,body:pending});
 if(!auth||auth.access_token!==token)return;
 if(id!==pending.p_id)throw Error("No se confirmó el identificador");
 pending=null;
 try{await load();if(auth&&auth.access_token===token)q("#status").textContent="Entrenamiento guardado en la nube. Visible para el profesional."}catch(e){if(auth&&auth.access_token===token){q("#content").replaceChildren();q("#status").textContent="Entrenamiento guardado. Pulsa Actualizar para consultarlo."}}
 }catch(e){if(!auth||auth.access_token!==token)return;msg.textContent="No se confirmó el guardado. Reintenta aquí sin recargar la página.";q("#saveWorkout").textContent="Reintentar guardado"}
 finally{setBusy(false);if(q("#saveWorkout"))q("#saveWorkout").disabled=false}
}

function feedbackMarkup(s,programs){const f=s.demo_feedback;if(!f||typeof f!=="object")return "<p class='muted'>Dolor y tolerancia: sin registro.</p>";const w=programs.find(p=>p.id===s.program_id)?.plan?.workouts?.find(w=>w.code===s.workout_code);const entries=Array.isArray(f.exercises)?f.exercises:[];return "<div class='vm665-history'><strong>Dolor y tolerancia</strong>"+(f.tolerance?"<p>Tolerancia global: "+esc(f.tolerance)+"</p>":"<p class='muted'>Tolerancia global: sin registro.</p>")+(entries.length?"<ul>"+entries.map(e=>"<li>"+esc((w?.exercises?.find(x=>x.key===e.exercise_key)?.name??e.exercise_key)+(e.side!=="bilateral"?" · "+e.side:"")+": "+e.pain+"/10"+(e.location?" · "+e.location:"")+(e.response?" · "+({mejor:"Disminuyó",igual:"Se mantuvo",peor:"Aumentó",no_evaluable:"No evaluable"}[e.response]??e.response):""))+"</li>").join("")+"</ul>":"<p class='muted'>Sin evaluación de dolor por ejercicio.</p>")+(f.note?"<p>Observación: "+esc(f.note)+"</p>":"")+"</div>"}
async function load(){
exportUI?.dispose();exportUI=null;
workoutUI?.dispose();workoutUI=null;
demoProgram=null;
q("#content").replaceChildren();q("#status").textContent="Comprobando permisos…";
const user=await request("/auth/v1/user",{token:auth.access_token});
const pairs=await read("vm_pairs","select=id,coach_id,athlete_id,active&active=eq.true");
const pair=pairs.find(p=>p.coach_id===user.id||p.athlete_id===user.id);
if(!pair){q("#roleTitle").textContent="Cuenta sin vincular";q("#status").textContent="Inicio de sesión correcto. El administrador debe asignar tu vínculo.";return}
const isCoach=pair.coach_id===user.id;q("#roleTitle").textContent=isCoach?"Panel profesional":"Área deportista";
q("#status").textContent="Cuenta vinculada · "+(isCoach?"Profesional":"Deportista");
const p="pair_id=eq."+encodeURIComponent(pair.id);
q("#content").innerHTML='<section class="program" id="programBox"><small>PROGRAMA ASIGNADO</small><p>Cargando programa…</p></section><section id="historyBox"><h2>Últimas sesiones</h2><p class="muted">Cargando historial…</p></section>';
const programBox=q("#programBox"), historyBox=q("#historyBox");
let versionList=[],sessionList=[],seriesList=[],archiveTruncated=false,historyComplete=false;
try{
const programs=await read("vm_programs","select=id,version,title,plan,created_at&"+p+"&order=version.desc&limit=51");
if(!auth||!programBox.isConnected)return;
archiveTruncated=programs.length>50;versionList=programs.slice(0,50);
if(programs.length){
const program=programs[0];const workouts=Array.isArray(program.plan?.workouts)?program.plan.workouts:[];
programBox.innerHTML='<small class="connected">PROGRAMA ASIGNADO · CONECTADO A SUPABASE</small><h2>'+esc(program.title)+'</h2><p>Versión '+esc(program.version)+' · '+esc(program.plan?.weeks??"—")+' semanas · '+workouts.length+' sesiones de ejemplo</p>'+workouts.map(w=>'<details><summary>'+esc(w.code)+'</summary><ul>'+ (Array.isArray(w.exercises)?w.exercises:[]).map(e=>'<li>'+esc(e.name)+' · '+esc(e.sets)+(e.laterality==='independiente'?' por lado':e.laterality&&e.laterality!=='bilateral'?' ('+esc(e.laterality)+')':'')+' × '+(e.mode==="time"?esc(e.seconds_min)+'–'+esc(e.seconds_max)+' s':esc(e.reps_min)+'–'+esc(e.reps_max)+' · RIR '+esc(e.rir))+'</li>').join("")+'</ul></details>').join("")+'<small>Solo datos ficticios. No es una prescripción clínica.</small>';
if(!isCoach&&program.plan?.demo===true&&workouts.length)attachForm(program,programBox);
if(isCoach&&program.plan?.demo===true&&window.VitalMotionEditor){
 window.VitalMotionEditor.mount(programBox,program,pair.id,async payload=>{
 if(busy||!auth)throw Error("Sesión no disponible");
 const token=auth.access_token;setBusy(true);
 try{
 const id=await request("/rest/v1/rpc/vm_publish_demo_program",{method:"POST",token,body:payload});
 if(!auth||auth.access_token!==token||id!==payload.p_id)throw Error("Publicación no confirmada");
 await load();
 if(auth&&auth.access_token===token)q("#status").textContent="Nueva versión publicada correctamente.";
 }finally{setBusy(false)}
 });
}
}else{programBox.innerHTML='<small>PROGRAMA ASIGNADO</small><p class="error">No se encontró un programa para este vínculo.</p>'}
}catch(e){if(!auth||!programBox.isConnected)return;programBox.innerHTML='<small>PROGRAMA ASIGNADO</small><p class="error">Error al consultar el programa '+(Number.isInteger(e.status)?'(HTTP '+e.status+')':'(conexión)')+'. Usa Actualizar programa e historial.</p>'}
try{
const sessions=await read("vm_sessions","select=id,program_id,workout_code,format,performed_at,rpe,demo_omissions,demo_feedback&"+p+"&order=performed_at.desc&limit=30");
if(!auth||!historyBox.isConnected)return;
sessionList=sessions;
let markup="<h3>Últimas 30 sesiones</h3>";let historySets=[];
if(!sessions.length){markup+="<p class='muted'>No hay sesiones registradas.</p>"}else{
const ids=sessions.map(s=>s.id).join(",");
const sets=await read("vm_sets","select=session_id,exercise_key,exercise_name,equipment,set_number,side,load,unit,load_basis,load_context,reps,seconds,rir&session_id=in.("+encodeURIComponent(ids)+")&order=set_number.asc&limit=1000");
if(!auth||!historyBox.isConnected)return;
historySets=sets;seriesList=sets;
markup+=sessions.map(s=>"<details><summary>"+esc(s.workout_code)+" · "+esc(new Date(s.performed_at).toLocaleString("es-EC",{timeZone:"America/Guayaquil",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}))+"</summary><small>Programa v"+esc(versionList.find(v=>v.id===s.program_id)?.version??"—")+" · RPE "+esc(s.rpe??"—")+"</small>"+feedbackMarkup(s,versionList)+(Array.isArray(s.demo_omissions)&&s.demo_omissions.length?"<p class='muted'>Series omitidas: "+esc(s.demo_omissions.map(o=>{const ex=versionList.find(v=>v.id===s.program_id)?.plan?.workouts?.find(w=>w.code===s.workout_code)?.exercises?.find(e=>e.key===o.exercise_key);return (ex?.name??o.exercise_key)+(o.side&&o.side!=="bilateral"?" · "+o.side:"")+" #"+o.set_number+" ("+o.reason+")"}).join(" · "))+"</p>":"")+"<div class='scroll'><table><thead><tr><th>Ejercicio</th><th>Serie</th><th>Lado</th><th>Carga</th><th>Reps / s</th><th>RIR</th>"+(isCoach?"<th>Rango temporal</th>":"")+"</tr></thead><tbody>"+sets.filter(x=>x.session_id===s.id).map(x=>"<tr>"+[x.exercise_name,String(x.set_number)+(x.set_number>(versionList.find(v=>v.id===s.program_id)?.plan?.workouts?.find(w=>w.code===s.workout_code)?.exercises?.find(e=>e.key===x.exercise_key)?.sets??Infinity)?" · Extra":""),x.side,x.load+" "+x.unit+(x.load_basis==="por_mancuerna"?" / manc.":""),x.reps??(x.seconds+" s"),x.rir??"—",...(isCoach?[x.seconds==null?"—":(()=>{const c=window.VitalMotionCoach?.timedComparison(x,s,versionList);return c&&c.status!=="unknown"?({below:"Por debajo",within:"En rango",above:"Por encima"})[c.status]+" ("+c.min+"–"+c.max+" s)": "No comparable"})()]:[])].map(v=>"<td>"+esc(v)+"</td>").join("")+"</tr>").join("")+"</tbody></table></div></details>").join("")
}
historyBox.innerHTML=markup;
historyComplete=true;
{try{if(window.VitalMotionProgress)window.VitalMotionProgress.mount(historyBox,sessions,historySets,{programs:versionList,isCoach,historyComplete});else throw Error("Module unavailable")}catch(e){const note=document.createElement("p");note.className="muted";note.textContent="El panel de evolución no está disponible. El historial sigue funcionando.";historyBox.before(note)}}
}catch(e){if(!auth||!historyBox.isConnected)return;historyBox.innerHTML='<h2>Últimas sesiones</h2><p class="error">No se pudo consultar el historial '+(Number.isInteger(e.status)?'(HTTP '+e.status+')':'(conexión)')+'.</p>'}
if(auth&&programBox.isConnected&&!isCoach&&demoProgram&&q("#record")&&window.VitalMotionWorkout){
 try{workoutUI=window.VitalMotionWorkout.mount({form:q("#record"),program:demoProgram,sessions:sessionList,series:seriesList,renderExercises,programs:versionList})}
 catch(e){workoutUI=null;const old=q("#record")?.closest("section");old?.remove();attachForm(demoProgram,programBox);q("#record").querySelectorAll("[data-row]").forEach(r=>{const ex=exerciseSlots(demoProgram.plan.workouts[Number(q("#workout").value)])[Number(r.dataset.ex)];if(Number(r.dataset.set)>ex.sets)r.hidden=true});const n=document.createElement("p");n.className="muted";n.textContent="Ficha avanzada no disponible. El registro básico sigue funcionando.";q("#record").prepend(n)}
}
if(auth&&programBox.isConnected&&window.VitalMotionNavigation){
 try{window.VitalMotionNavigation.mount({root:q("#content"),isCoach,programs:versionList,sessions:sessionList,series:seriesList,archiveTruncated,historyComplete,initialTab:activeTab,onTab:key=>activeTab=key})}
 catch(e){const n=document.createElement("p");n.className="muted";n.textContent="No se pudo organizar la navegación. Actualiza para reintentar.";q("#content").prepend(n)}
}
if(auth&&programBox.isConnected&&window.VitalMotionExport&&versionList.length&&versionList.every(v=>v.plan?.demo===true)){
 const token=auth.access_token;
 exportUI=window.VitalMotionExport.mount({root:q("#content"),fetchRecords:()=>request("/rest/v1/rpc/vm_export_demo_records",{method:"POST",token,body:{p_pair_id:pair.id}}),isCurrent:()=>auth?.access_token===token&&programBox.isConnected});
}
}
q("#loginForm").addEventListener("submit",async e=>{e.preventDefault();if(busy)return;setBusy(true);q("#loginMsg").textContent="";try{const email=q("#email").value.trim(),password=q("#password").value;let result=await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}});if(!result?.access_token)throw Error("Sin sesión");auth={access_token:result.access_token};clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>{clear();q("#loginMsg").textContent="La sesión expiró. Vuelve a ingresar."},Math.max(1,Math.min(3600,Number(result.expires_in)||3600)-10)*1000);q("#password").value="";q("#login").hidden=true;q("#dashboard").hidden=false;await load()}catch(err){clear();q("#loginMsg").textContent="No se pudo iniciar sesión o consultar los permisos. Comprueba las credenciales, la activación de la cuenta y la conexión."}finally{setBusy(false)}});
q("#refresh").onclick=async()=>{if(!auth||busy)return;if(pending){q("#status").textContent="Primero reintenta el guardado pendiente.";return;}if((workoutUI?.dirty()||(q("#record")&&Array.from(q("#record").querySelectorAll("input")).some(x=>x.value!=="")))&&!confirm("Actualizar puede descartar el entrenamiento sin guardar. Continuar?"))return;setBusy(true);try{await load()}catch(e){if(e.status===401){clear();q("#loginMsg").textContent="Sesión no válida. Vuelve a ingresar."}else{q("#status").textContent="No se pudo actualizar el historial."}}finally{setBusy(false)}};
q("#logout").onclick=async()=>{if(!auth||busy)return;if(pending&&!confirm("Hay un guardado sin confirmar. ¿Cerrar sesión de todas formas?"))return;if(!pending&&(workoutUI?.dirty()||(!workoutUI&&q("#record")&&Array.from(q("#record").querySelectorAll("input")).some(x=>x.value!=="")))&&!confirm("Hay series sin guardar. Cerrar sesión descartará este entrenamiento. ¿Continuar?"))return;setBusy(true);try{await request("/auth/v1/logout?scope=local",{method:"POST",token:auth.access_token})}catch(e){}finally{clear();setBusy(false)}};
window.addEventListener("pagehide",()=>{clear()});
