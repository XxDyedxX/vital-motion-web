/* Vital Motion 0.6.5 — read-only professional decision support. */
(function(){
"use strict";
const E=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e};
const button=(text,fn)=>{const b=E("button",text);b.type="button";b.addEventListener("click",fn);return b};
const zone="America/Guayaquil";
function day(t){const d=new Date(t);if(!Number.isFinite(d.getTime()))return null;const parts=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);const get=k=>parts.find(p=>p.type===k)?.value;return get("year")+"-"+get("month")+"-"+get("day")}
function offsetDay(date,n){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
const num=n=>Number(n).toLocaleString("es-EC",{maximumFractionDigits:1});
const timestamp=t=>new Date(t).toLocaleString("es-EC",{timeZone:zone,day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
function sides(e){return e.laterality==="independiente"?["izquierdo","derecho"]:[e.laterality??"bilateral"]}
function timedComparison(row,session,programs){
 const e=programs.find(p=>p.id===session.program_id)?.plan?.workouts?.find(w=>w.code===session.workout_code)?.exercises?.find(e=>e.key===row.exercise_key);
 if(row.seconds==null)return null;
 if(session.format!=="completa"||!e||e.mode!=="time"||!Number.isInteger(e.seconds_min)||!Number.isInteger(e.seconds_max)||e.seconds_min>e.seconds_max||row.reps!=null||!sides(e).includes(row.side)||row.unit!==e.unit||row.load_basis!==e.load_basis)return {status:"unknown",seconds:Number(row.seconds)};
 const seconds=Number(row.seconds),n=Number(row.set_number);
 if(!Number.isFinite(seconds)||seconds<1||!Number.isInteger(n)||n<1||n>e.sets+(e.extra_sets??0))return {status:"unknown",seconds};
 return {status:seconds<e.seconds_min?"below":seconds>e.seconds_max?"above":"within",seconds,min:e.seconds_min,max:e.seconds_max,extra:n>e.sets};
}
function auditSession(session,programs,series,seriesComplete=true){
 const program=programs.find(p=>p.id===session.program_id);
 const w=program?.plan?.workouts?.find(x=>x.code===session.workout_code);
 const rows=series.filter(r=>r.session_id===session.id);
 const base={session,program,rows,expected:null,recorded:null,repComparable:0,repIn:0,timeComparable:0,timeIn:0,timeBelow:0,timeAbove:0,timeSum:0,rirComparable:0,rirExact:0,rirBelow:0,rirAbove:0,missing:0,other:0,extra:0,omitted:0,exerciseRows:[],status:"unknown"};
 if(!seriesComplete||session.format!=="completa"||!Array.isArray(w?.exercises)||!w.exercises.length)return base;
 const a={...base,expected:0,recorded:0,status:"known"};
 const used=new Set();
 for(const e of w.exercises.flatMap(e=>sides(e).map(side=>({...e,side})))){
 if(!Number.isInteger(e.sets)||e.sets<1)return base;
 const item={name:e.name+(e.side!=="bilateral"?" · "+e.side:""),side:e.side,mode:e.mode??"reps",rangeMin:e.seconds_min,rangeMax:e.seconds_max,timedRows:[],expected:e.sets,recorded:0,repComparable:0,repIn:0,timeComparable:0,timeIn:0,timeBelow:0,timeAbove:0,timeSum:0,rirComparable:0,rirBelow:0,rirAbove:0,rirExact:0,extra:0,omitted:0};
 a.expected+=e.sets;const seen=new Set();
 for(const r of rows){
 if(r.exercise_key!==e.key||r.side!==e.side||(e.mode==="time"?r.seconds==null||r.reps!=null:r.seconds!=null||r.reps==null)||r.unit!==e.unit||r.load_basis!==e.load_basis)continue;
 const n=Number(r.set_number);
 if(!Number.isInteger(n)||n<1||n>e.sets+Math.max(0,Math.min(3,Number(e.extra_sets??0)))||seen.has(n))continue;
 seen.add(n);used.add(r);if(e.mode==="time"){const cmp=timedComparison(r,session,programs);if(cmp&&cmp.status!=="unknown")item.timedRows.push({...cmp,number:n})}if(n>e.sets){item.extra++;continue}item.recorded++;
 if(e.mode==="time"&&r.seconds!=null&&Number.isFinite(+r.seconds)&&Number.isFinite(e.seconds_min)&&Number.isFinite(e.seconds_max)){item.timeComparable++;item.timeSum+=+r.seconds;if(+r.seconds<e.seconds_min)item.timeBelow++;else if(+r.seconds>e.seconds_max)item.timeAbove++;else item.timeIn++;}
 if(e.mode!=="time"&&r.reps!=null&&Number.isFinite(+r.reps)&&Number.isFinite(e.reps_min)&&Number.isFinite(e.reps_max)){
 item.repComparable++;if(+r.reps>=e.reps_min&&+r.reps<=e.reps_max)item.repIn++;
 }
 if(e.mode!=="time"&&r.rir!=null&&Number.isFinite(+r.rir)&&Number.isFinite(e.rir)){
 item.rirComparable++;if(+r.rir===e.rir)item.rirExact++;else if(+r.rir<e.rir)item.rirBelow++;else item.rirAbove++;
 }
 }
 const omissions=Array.isArray(session.demo_omissions)?session.demo_omissions:[];item.omitted=new Set(omissions.filter(o=>o.exercise_key===e.key&&(o.side??"bilateral")===e.side&&Number.isInteger(o.set_number)&&o.set_number>=1&&o.set_number<=e.sets&&!seen.has(o.set_number)).map(o=>o.set_number)).size;
 for(const k of ["recorded","repComparable","repIn","timeComparable","timeIn","timeBelow","timeAbove","timeSum","rirComparable","rirExact","rirBelow","rirAbove","extra","omitted"])a[k]+=item[k];
 a.exerciseRows.push(item);
 }
 a.missing=a.expected-a.recorded;a.other=rows.length-used.size;
 return a;
}
function summarize({sessions,series,programs,days,now,historyComplete=true}){
 const today=day(now),start=offsetDay(today,1-days);
 const period=sessions.filter(s=>{const d=day(s.performed_at);return d&&d>=start&&d<=today}).sort((a,b)=>Date.parse(b.performed_at)-Date.parse(a.performed_at));
 const ids=new Set(period.map(s=>s.id)),r=series.filter(s=>ids.has(s.session_id));
 const incomplete=!historyComplete||series.length>=1000;
 const audits=period.map(s=>auditSession(s,programs,r,!incomplete));
 const known=audits.filter(a=>a.status==="known");
 const sum=k=>known.reduce((n,a)=>n+a[k],0);
 const rpes=period.filter(s=>s.rpe!==null&&s.rpe!==undefined&&Number.isFinite(+s.rpe)).map(s=>+s.rpe);
 const timeline=Array.from({length:days},(_,i)=>{const date=offsetDay(start,i);return {date,count:period.filter(s=>day(s.performed_at)===date).length}});
 return {today,start,period,series:r,audits,known,daysActive:timeline.filter(d=>d.count>0).length,timeline,rpe:rpes.length?rpes.reduce((a,b)=>a+b,0)/rpes.length:null,rpeCount:rpes.length,expected:sum("expected"),recorded:sum("recorded"),repComparable:sum("repComparable"),repIn:sum("repIn"),timeComparable:sum("timeComparable"),timeIn:sum("timeIn"),timeBelow:sum("timeBelow"),timeAbove:sum("timeAbove"),rirComparable:sum("rirComparable"),rirExact:sum("rirExact"),rirBelow:sum("rirBelow"),rirAbove:sum("rirAbove"),extra:sum("extra"),omitted:sum("omitted"),incomplete,windowLimited:sessions.length>=30&&(!sessions[29]||day(sessions[29].performed_at)>=start)};
}
function metric(label,value,detail){const e=E("div",undefined,"vm65-metric");e.append(E("small",label),E("strong",value));if(detail)e.append(E("small",detail));return e}
function progress(label,a,b,detail){const wrap=E("div",undefined,"vm65-measure"),row=E("div",undefined,"vm65-line"),track=E("div",undefined,"vm65-track"),fill=E("div");row.append(E("strong",label),E("span",b?num(100*a/b)+"%":"—"));fill.style.width=(b?100*a/b:0)+"%";track.append(fill);track.setAttribute("role","progressbar");track.setAttribute("aria-label",label);track.setAttribute("aria-valuenow",String(b?Math.round(100*a/b):0));wrap.append(row,track,E("small",detail));return wrap}
function timingCard(x){
 const item=E("section",undefined,"vm6633-time-ex");item.append(E("strong",x.name),E("small","Prescripción: "+x.expected+" × "+x.rangeMin+"–"+x.rangeMax+" s"));
 const rows=x.timedRows??[];
 if(!rows.length){item.append(E("p","Sin series de tiempo comparables registradas.","muted"));return item}
 const max=Math.max(x.rangeMax,...rows.map(r=>r.seconds));
 for(const r of rows.sort((a,b)=>a.number-b.number)){
 const line=E("div",undefined,"vm6633-time-row"),label=E("span","Serie "+r.number+(r.extra?" · Extra":"")),value=E("strong",r.seconds+" s"),status=E("small",({below:"Por debajo",within:"En rango",above:"Por encima"})[r.status]),track=E("div",undefined,"vm6633-time-track"),band=E("div",undefined,"vm6633-time-band"),fill=E("div",undefined,"vm6633-time-fill");
 band.style.left=(100*x.rangeMin/max)+"%";band.style.width=(100*(x.rangeMax-x.rangeMin)/max)+"%";fill.style.width=(100*r.seconds/max)+"%";fill.dataset.relation=r.status;track.append(band,fill);line.append(label,value,track,status);item.append(line);
 }
 const mean=rows.reduce((s,r)=>s+r.seconds,0)/rows.length;
 item.append(E("small","Media de series registradas: "+num(mean)+" s · Total: "+num(rows.reduce((s,r)=>s+r.seconds,0))+" s. Incluye extras."));return item;
}
function auditCard(a){
 const d=E("details",undefined,"vm65-audit"),s=E("summary");
 s.append(E("span",a.session.workout_code),E("small",timestamp(a.session.performed_at)+" · "+(a.program?"v"+a.program.version:"Versión no disponible")));
 d.append(s);
 d.append(E("p","RPE global: "+(a.session.rpe??"Sin registro")+" · "+a.rows.length+" series consultadas","muted"));
 if(a.status!=="known"){d.append(E("p","No se compara esta sesión: falta su prescripción original, no es de formato completo o el historial de series es incompleto.","muted"));return d}
 d.append(progress("Cobertura de series",a.recorded,a.expected,a.recorded+" de "+a.expected+" series prescritas con registro comparable"));
 const table=E("div",undefined,"vm65-audit-grid");
 for(const x of a.exerciseRows){if(x.mode==="time"){table.append(timingCard(x));continue}const item=E("div",undefined,"vm65-audit-ex");item.append(E("strong",x.name),E("small",x.recorded+"/"+x.expected+" series · "+(x.timeComparable?x.timeIn+"/"+x.timeComparable+" en rango de tiempo":x.repIn+"/"+x.repComparable+" en rango de reps")),E("small",x.timeComparable?"Duración: "+x.timeBelow+" por debajo · "+x.timeIn+" en rango · "+x.timeAbove+" por encima · media "+num(x.timeSum/x.timeComparable)+" s":"RIR: "+x.rirBelow+" por debajo · "+x.rirExact+" igual · "+x.rirAbove+" por encima"),E("small",x.extra+" extra · "+x.omitted+" omitidas"));table.append(item)}
 d.append(table);
 d.append(E("p",a.extra+" series extra · "+a.omitted+" omisiones declaradas · "+Math.max(0,a.missing-a.omitted)+" series prescritas sin registro.","muted"));
 if(a.other)d.append(E("small",a.other+" registros sin correspondencia exacta con la prescripción; no se cuentan como cobertura."));
 return d;
}
function clinicalSummary(sessions){
 const records=sessions.filter(s=>s.demo_feedback&&typeof s.demo_feedback==="object"),entries=records.flatMap(s=>Array.isArray(s.demo_feedback.exercises)?s.demo_feedback.exercises:[]).filter(e=>Number.isInteger(e.pain)&&e.pain>=0&&e.pain<=10);
 return {sessions:records.length,entries:entries.length,pain:entries.filter(e=>e.pain>0).length,zero:entries.filter(e=>e.pain===0).length,maximum:entries.length?Math.max(...entries.map(e=>e.pain)):null,worse:entries.filter(e=>e.pain>0&&e.response==="peor").length,tolerance:{buena:records.filter(s=>s.demo_feedback.tolerance==="buena").length,moderada:records.filter(s=>s.demo_feedback.tolerance==="moderada").length,baja:records.filter(s=>s.demo_feedback.tolerance==="baja").length}};
}
function mount({programs,sessions,series,historyComplete,onNavigate}){
 const panel=E("section",undefined,"vm65-panel"),head=E("div",undefined,"vm65-heading"),switcher=E("div",undefined,"vm65-range");
 head.append(E("div",undefined,"vm65-head-text"));head.firstChild.append(E("small","SEGUIMIENTO PROFESIONAL","connected"),E("h2","Resumen de entrenamiento"));
 let days=7;
 const buttons=[7,28].map(n=>{const b=button(n+" días",()=>{days=n;render()});switcher.append(b);return b});
 head.append(switcher);panel.append(head);
 const body=E("div");panel.append(body);
 function render(){
 buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(days===[7,28][i])));
 const a=summarize({sessions,series,programs,days,now:Date.now(),historyComplete});
 body.replaceChildren();
 if(a.incomplete||a.windowLimited)body.append(E("p","Consulta parcial: el historial no se cargó por completo o se alcanzó su límite. No extrapoles estos resultados al periodo completo.","vm65-warning"));
 const metrics=E("div",undefined,"vm65-metrics");metrics.append(metric("Sesiones registradas",a.period.length),metric("Días con registro",a.daysActive+"/"+days),metric("Series consultadas",a.series.length),metric("RPE global medio",a.rpe===null?"—":num(a.rpe),a.rpeCount+" sesiones con RPE"));body.append(metrics);
 const activity=E("section",undefined,"vm6-card vm65-activity");activity.append(E("h3","Actividad por día"));
 const grid=E("div",undefined,"vm65-calendar");grid.style.gridTemplateColumns="repeat(7,minmax(0,1fr))";
 for(const x of a.timeline){const cell=E("div",undefined,"vm65-day"+(x.count?" vm65-day-active":""));cell.title=x.date+": "+x.count+" sesiones";cell.setAttribute("aria-label",cell.title);cell.append(E("small",x.date.slice(-2)),E("strong",x.count||"·"));grid.append(cell)}
 activity.append(grid,E("small","Fechas de Ecuador · "+a.start+" a "+a.today+". Actividad registrada, no cumplimiento semanal."));
 const timed=E("section",undefined,"vm6-card vm6633-time-panel");timed.append(E("h3","Duración de ejercicios por tiempo"));
 if(a.timeComparable){const grid=E("div",undefined,"vm65-rir-grid");grid.append(metric("Por debajo",a.timeBelow),metric("En rango",a.timeIn),metric("Por encima",a.timeAbove));timed.append(grid,E("small",a.timeComparable+" series prescritas comparables · las extras se muestran por separado en cada sesión."))}
 else timed.append(E("p","No hay series prescritas por tiempo comparables en este intervalo.","muted"));
 const latest=a.audits.find(x=>x.status==="known"&&x.exerciseRows.some(y=>y.mode==="time"&&y.timedRows.length));
 if(latest){timed.append(E("h4","Última sesión por tiempo · "+timestamp(latest.session.performed_at)+" · v"+latest.program.version));for(const ex of latest.exerciseRows.filter(x=>x.mode==="time"))timed.append(timingCard(ex));}
 else if(a.series.some(r=>r.seconds!=null))timed.append(E("small","Hay registros por tiempo, pero no se pudo comparar su prescripción original o el historial es parcial."));
 timed.append(E("small","El rango se toma de la versión histórica. Superarlo no equivale automáticamente a mejorar."),button("Ver historial de sesiones",()=>onNavigate("history")),button("Ver evolución por ejercicio",()=>onNavigate("progress")));body.append(activity);
 const clinical=E("section",undefined,"vm6-card vm665-clinical"),clinicalHead=E("h3","Dolor y tolerancia"),c=clinicalSummary(a.period);clinical.append(clinicalHead,E("small",c.sessions+" de "+a.period.length+" sesiones con respuesta clínica registrada."));
 if(c.sessions){const grid=E("div",undefined,"vm65-rir-grid");grid.append(metric("Registros con dolor",c.pain,c.entries+" ejercicios/lados evaluados"),metric("Dolor máximo",c.maximum===null?"—":c.maximum+"/10"),metric("Dolor creciente",c.worse));clinical.append(grid,E("small","Sin dolor: "+c.zero+" registros explícitos. Tolerancia global: "+c.tolerance.buena+" buena · "+c.tolerance.moderada+" moderada · "+c.tolerance.baja+" baja."));}else clinical.append(E("p","No hay respuestas clínicas registradas en este intervalo.","muted"));
 clinical.append(E("small","Sin respuesta no significa ausencia de dolor. Son datos autorreportados, no una evaluación diagnóstica ni una alerta monitorizada."),button("Consultar respuestas por sesión",()=>onNavigate("history")));body.append(clinical,timed);
 const dosage=E("section",undefined,"vm6-card vm65-dosage");dosage.append(E("h3","Prescripción frente a registro"),E("p","Compara cada sesión con la versión del programa que tenía asignada, no con la versión actual.","muted"));
 if(a.known.length){
 dosage.append(progress("Series registradas",a.recorded,a.expected,a.recorded+" / "+a.expected+" prescritas · "+a.known.length+" sesiones comparables"),progress("Repeticiones en rango",a.repIn,a.repComparable,a.repIn+" / "+a.repComparable+" series evaluables"));
 if(a.timeComparable)dosage.append(progress("Duración en rango",a.timeIn,a.timeComparable,a.timeIn+" / "+a.timeComparable+" series prescritas por tiempo evaluables"));
 const rir=E("div",undefined,"vm65-rir-grid");rir.append(metric("RIR por debajo",a.rirBelow,"Mayor esfuerzo percibido"),metric("RIR igual",a.rirExact,"Coincide con objetivo"),metric("RIR por encima",a.rirAbove,"Menor esfuerzo percibido"));dosage.append(E("p","Series extra: "+a.extra+" · Omisiones declaradas: "+a.omitted,"muted"),rir,E("small",a.rirComparable+" series con RIR evaluable. No es una alerta clínica ni una indicación automática de subir o bajar carga."));
 }else dosage.append(E("p","No hay sesiones comparables en este periodo.","muted"));
 dosage.append(E("small","Cobertura del registro no equivale a adherencia: una serie sin registro puede haberse realizado. No hay calendario de sesiones prescritas."));body.append(dosage);
 const review=E("section",undefined,"vm6-card vm65-review");review.append(E("h3","Revisión de sesiones"),E("p","Abre un entrenamiento para revisar su dosificación y diferencias.","muted"));
 if(a.audits.length)a.audits.forEach(x=>review.append(auditCard(x)));else review.append(E("p","Sin sesiones en el intervalo.","muted"));
 review.append(button("Abrir historial completo",()=>onNavigate("history")),button("Consultar evolución de cargas",()=>onNavigate("progress")));body.append(review);
 }
 render();return panel;
}
window.VitalMotionCoach=Object.freeze({clinicalSummary,mount,auditSession,summarize,day,offsetDay,timedComparison});
})();