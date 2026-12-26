/* Vital Motion Alpha 0.6: navigation and read-only program archive. */
(function(){
"use strict";
const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n};
const date=t=>t?new Date(t).toLocaleString("es-EC",{timeZone:"America/Guayaquil",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}):"Sin fecha";
const icons={
 home:'<path d="M3 10 12 3l9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
 plan:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM9 12h6M9 16h6"/>',
 train:'<path d="M3 9v6m4-9v12m10-12v12m4-9v6M7 12h10"/>',
 history:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3m3 0h3"/>',
 progress:'<path d="M3 3v18h18M7 15l5-5 4 3 5-7"/>'
};
function icon(key){const span=E("span",undefined,"vm6-icon");span.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';return span}
function action(label,fn,cls){const b=E("button",label,cls);b.type="button";b.addEventListener("click",fn);return b}
function prescription(x){return [x.sets+(x.laterality==="independiente"?" por lado":"")+" × "+(x.mode==="time"?x.seconds_min+"–"+x.seconds_max+" s":x.reps_min+"–"+x.reps_max),...(x.mode==="time"?[]:["RIR "+x.rir]),x.unit,x.load_basis,...(x.laterality&&x.laterality!=="bilateral"?[x.laterality==="independiente"?"Ambos lados por separado":x.laterality]:[]),...(x.extra_sets?["Extra: "+x.extra_sets]:[]),...(x.rest_seconds!==undefined?["Descanso: "+x.rest_seconds+" s"]:[]),...(x.tempo?["Tempo: "+x.tempo]:[])].join(" · ")}
function comparePlans(old,current){
 const flatten=g=>new Map((g?.plan?.workouts||[]).flatMap(w=>(w.exercises||[]).map(e=>[e.key,{...e,workout:w.code}])));
 const a=flatten(old),b=flatten(current),changes=[];
 if(old.title!==current.title)changes.push("Nombre: "+old.title+" → "+current.title);
 if(old.plan?.weeks!==current.plan?.weeks)changes.push("Semanas: "+old.plan?.weeks+" → "+current.plan?.weeks);
 const orderA=(old.plan?.workouts||[]).map(w=>w.code+":"+(w.exercises||[]).map(x=>x.key).join(",")).join("|");
 const orderB=(current.plan?.workouts||[]).map(w=>w.code+":"+(w.exercises||[]).map(x=>x.key).join(",")).join("|");
 for(const [key,x] of a){if(!b.has(key))changes.push("Retirado: "+x.workout+" / "+x.name)}
 for(const [key,x] of b){
 if(!a.has(key)){changes.push("Añadido: "+x.workout+" / "+x.name+" · "+prescription(x));continue}
 const y=a.get(key),parts=[];
 for(const [k,label] of [["name","Nombre"],["workout","Sesión"],["sets","Series"],["mode","Modalidad"],["laterality","Lateralidad"],["seconds_min","Segundos mín."],["seconds_max","Segundos máx."],["reps_min","Reps mín."],["reps_max","Reps máx."],["rir","RIR"],["unit","Unidad"],["load_basis","Base de carga"],["extra_sets","Series extra"],["rest_seconds","Descanso (s)"],["tempo","Tempo"],["cues","Indicaciones"],["video_url","Vídeo"]])if((y[k]??(k==="extra_sets"?0:""))!==(x[k]??(k==="extra_sets"?0:"")))parts.push(label+" "+(y[k]??"sin prescribir")+" → "+(x[k]??"sin prescribir"));
 if(parts.length)changes.push(x.name+": "+parts.join("; "));
 }
 if(orderA!==orderB)changes.push("Se modificó la distribución o el orden de sesiones/ejercicios.");
 return changes;
}
function archive(programs,sessions,truncated){
 const box=E("section",undefined,"vm6-card vm6-archive");
 box.append(E("small","ARCHIVO DE PLANIFICACIÓN","connected"),E("h2","Historial de versiones"),E("p","Consulta las prescripciones anteriores sin modificarlas. La versión más reciente es la vigente.","muted"));
 if(!programs.length){box.append(E("p","No hay versiones disponibles.","muted"));return box}
 if(truncated)box.append(E("p","Se muestran las 50 versiones más recientes.","muted"));
 const label=E("label","Versión a consultar"),select=E("select");select.id="vm6-version";label.htmlFor=select.id;
 for(const p of programs){const o=E("option","Versión "+p.version+(p.id===programs[0].id?" · Vigente":" · Archivada")+" · "+date(p.created_at));o.value=p.id;select.append(o)}
 const view=E("div");
 function render(){
 const p=programs.find(x=>x.id===select.value);if(!p)return;
 view.replaceChildren();
 const heading=E("div",undefined,"vm6-version-title");heading.append(E("h3",p.title),E("span",p.id===programs[0].id?"Vigente":"Archivada","vm6-chip"));
 view.append(heading,E("small","Versión "+p.version+" · "+date(p.created_at)),E("p",(p.plan?.weeks??"—")+" semanas · "+(p.plan?.workouts?.length??0)+" sesiones de ejemplo"),E("p","Entrenamientos asociados entre los últimos 30 consultados: "+sessions.filter(s=>s.program_id===p.id).length,"muted"));
 for(const w of p.plan?.workouts||[]){
 const d=E("details"),summary=E("summary",w.code),ul=E("ul");
 for(const x of w.exercises||[]){const li=E("li");li.append(E("strong",x.name),E("small",prescription(x)));if(x.cues)li.append(E("p",x.cues));if(x.video_url)li.append(E("small","Demostración asignada: "+x.video_url));ul.append(li)}
 d.append(summary,ul);view.append(d);
 }
 const previous=programs.find(x=>x.version===p.version-1);
 if(previous){const d=E("details");d.append(E("summary","Cambios respecto a versión "+previous.version));const changes=comparePlans(previous,p);
 if(changes.length){const ul=E("ul");changes.forEach(c=>ul.append(E("li",c)));d.append(ul)}else d.append(E("p","Sin cambios en los campos comparados.","muted"));view.append(d)}
 }
 select.addEventListener("change",render);box.append(label,select,view);render();return box;
}
function personalActivity({sessions,series,programs,historyComplete,onHistory}){
 const panel=E("section",undefined,"vm6-card vm65-activity vm6632-calendar"),heading=E("div",undefined,"vm65-heading"),switcher=E("div",undefined,"vm65-range");
 heading.append(E("h3","Mi actividad"),switcher);panel.append(heading);const content=E("div");panel.append(content);
 let days=7;const options=[7,28],buttons=options.map(n=>{const b=action(n+" días",()=>{days=n;render()});switcher.append(b);return b});
 function render(){
 buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(days===options[i])));
 const a=window.VitalMotionCoach.summarize({sessions,series,programs,days,now:Date.now(),historyComplete});
 content.replaceChildren();
 const summary=E("div",undefined,"vm6632-activity-summary");
 const recorded=E("div");recorded.append(E("small","Sesiones registradas"),E("strong",a.period.length));
 const active=E("div");active.append(E("small","Días con registro"),E("strong",a.daysActive+" / "+days));summary.append(recorded,active);content.append(summary);
 const grid=E("div",undefined,"vm65-calendar");
 for(const x of a.timeline){const cell=E("div",undefined,"vm65-day"+(x.count?" vm65-day-active":""));const weekday=new Date(x.date+"T12:00:00Z").toLocaleDateString("es-EC",{weekday:"short",timeZone:"UTC"});cell.title=x.date+": "+x.count+" sesiones registradas";cell.setAttribute("aria-label",cell.title);cell.append(E("small",weekday+" "+x.date.slice(-2)),E("strong",x.count||"·"));grid.append(cell)}
 content.append(grid,E("small",a.start+" a "+a.today+" · Fechas de Ecuador. Los días sin registro pueden ser de descanso."),E("small","Muestra actividad registrada, no cumplimiento de sesiones previstas. Respeta los descansos de tu programa."));
 if(a.incomplete||a.windowLimited)content.append(E("p","Consulta parcial: pueden faltar sesiones del intervalo.","vm65-warning"));
 content.append(action("Ver mi historial",onHistory));
 }
 render();return panel;
}
function mount({root,isCoach,programs,sessions,series,archiveTruncated,initialTab,onTab,historyComplete=true}){
 const program=root.querySelector("#programBox"),history=root.querySelector("#historyBox"),editor=root.querySelector(".vm5-panel"),training=root.querySelector("#record")?.closest("section"),progress=root.querySelector(".vm4-panel");
 if(!program||!history)return;
 const menu=[["home","Inicio"],[isCoach?"plan":"train",isCoach?"Programa":"Entrenar"],["history","Historial"],["progress",isCoach?"Evolución":"Progreso"]];
 const layout=E("div",undefined,"vm6-layout"),nav=E("nav",undefined,"vm6-nav"),pages=E("div",undefined,"vm6-pages");
 nav.setAttribute("aria-label","Navegación principal");
 const panels={},buttons={};
 function show(key,scroll=true){
 if(!panels[key])key="home";
 for(const [k,p] of Object.entries(panels)){p.hidden=k!==key;buttons[k].setAttribute("aria-current",k===key?"page":"false")}
 onTab(key);
 if(scroll)window.scrollTo({top:0,behavior:"auto"});
 }
 for(const [key,label] of menu){
 const pane=E("section",undefined,"vm6-pane");pane.dataset.view=key;pane.id="vm6-"+key;pane.hidden=true;panels[key]=pane;pages.append(pane);
 const b=E("button",undefined,"vm6-nav-button");b.type="button";b.append(icon(key),E("span",label));b.setAttribute("aria-controls",pane.id);b.addEventListener("click",()=>show(key));buttons[key]=b;nav.append(b);
 }
 const home=panels.home,planKey=isCoach?"plan":"train",plan=panels[planKey],current=programs[0];
 const welcome=E("section",undefined,"vm6-hero");
 welcome.append(E("small",isCoach?"PANEL PROFESIONAL":"ÁREA DEPORTISTA","connected"),E("h2",isCoach?"Tu espacio de planificación":"Tu espacio de entrenamiento"),E("p","Cuenta de prueba vinculada. Datos ficticios.","muted"));
 if(current){welcome.append(E("h3",current.title),E("p","Versión "+current.version+" · "+(current.plan?.weeks??"—")+" semanas"),action(isCoach?"Gestionar programa":"Elegir entrenamiento",()=>show(planKey),"primary"))}
 else welcome.append(action("Consultar programa",()=>show(planKey),"primary"));
 home.append(welcome);
 const metrics=E("div",undefined,"vm6-metrics");
 for(const [l,v] of [["Sesiones consultadas",sessions.length],["Series consultadas",series.length],["Ejercicios",new Set(series.map(s=>s.exercise_key)).size],[isCoach?"Versiones consultadas":"Sesiones del plan",isCoach?programs.length:current?.plan?.workouts?.length??0]]){
 const card=E("div",undefined,"vm6-card");card.append(E("small",l),E("strong",v));metrics.append(card)}
 home.append(metrics);
 const recent=E("section",undefined,"vm6-card");recent.append(E("h2","Última actividad"));
 if(sessions[0])recent.append(E("strong",sessions[0].workout_code),E("p",date(sessions[0].performed_at)+" · "+series.filter(s=>s.session_id===sessions[0].id).length+" series consultadas","muted"));
 else recent.append(E("p","Todavía no hay entrenamientos registrados.","muted"));
 recent.append(action("Ver historial",()=>show("history")));home.append(recent);
 if(!isCoach&&window.VitalMotionCoach){try{const calendar=personalActivity({sessions,series,programs,historyComplete,onHistory:()=>show("history")});home.insertBefore(calendar,metrics)}catch(e){home.append(E("p","No se pudo mostrar el calendario. Consulta el historial.","muted"))}}
 if(isCoach&&window.VitalMotionCoach){
 try{const panel=window.VitalMotionCoach.mount({programs,sessions,series,historyComplete,onNavigate:show});metrics.remove();recent.remove();home.append(panel)}catch(e){const note=E("p","El resumen profesional no está disponible. El historial habitual sigue operativo.","muted");home.append(note)}
 }
 if(!isCoach&&training&&training.classList.contains("vm-focus")){
 plan.append(training);
 const assigned=E("details",undefined,"vm-focus-plan");assigned.append(E("summary","Consultar programa completo"),program);plan.append(assigned);
 }else{
 plan.append(E("h2",isCoach?"Planificación":"Mi entrenamiento"),program);
 if(editor)plan.append(editor);
 if(training)plan.append(training);
 }
 if(isCoach)plan.append(archive(programs,sessions,archiveTruncated));
 if(!isCoach&&!training)plan.append(E("p","No hay formulario de entrenamiento disponible.","muted"));
 panels.history.append(E("h2","Historial de entrenamiento"),history);
 const entries=[...history.querySelectorAll("details")],codes=[...new Set(sessions.map(s=>s.workout_code))];
 if(entries.length&&codes.length){
 const filter=E("select"),lbl=E("label","Filtrar por sesión");filter.id="vm6-history-filter";lbl.htmlFor=filter.id;
 for(const c of ["Todas",...codes]){let o=E("option",c);o.value=c==="Todas"?"":c;filter.append(o)}
 filter.addEventListener("change",()=>entries.forEach((d,i)=>d.hidden=!!filter.value&&sessions[i]?.workout_code!==filter.value));history.before(lbl,filter);
 }
 panels.progress.append(E("h2",isCoach?"Evolución deportiva":"Mi progreso"));
 if(progress){if(!isCoach){const caption=progress.querySelector(".connected");if(caption)caption.textContent="SEGUIMIENTO PERSONAL";}panels.progress.append(progress)}
 else panels.progress.append(E("p","No hay análisis disponible. Actualiza el historial.","muted"));
 layout.append(nav,pages);root.replaceChildren(layout);show(initialTab||"home",false);
}
window.VitalMotionNavigation=Object.freeze({mount,comparePlans});
})();