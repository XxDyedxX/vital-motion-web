/* Vital Motion Alpha 0.4 — read-only progression for the fictitious pilot.
   No network requests, no credentials, no local persistence. */
(function(){
"use strict";
const fmt=n=>Number(n).toLocaleString("es-EC",{maximumFractionDigits:3});
const day=t=>new Date(t).toLocaleString("es-EC",{timeZone:"America/Guayaquil",day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit"});
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n};
const basisLabels={total:"Carga total",por_mancuerna:"Por mancuerna",por_lado:"Por lado",asistencia:"Asistencia",carga_adicional:"Carga adicional"};
function analyze(sessions,series){
  const byId=new Map(sessions.map(s=>[s.id,s]));
  const grouped=new Map();
  for(const row of series){
    const session=byId.get(row.session_id);
    if(!session||row.load==null||!Number.isFinite(Number(row.load)))continue;
    const mode=row.seconds==null?"reps":"seconds";
    const key=JSON.stringify([row.exercise_key,row.unit,row.load_basis,row.side,row.equipment??"",row.load_context??"",mode]);
    if(!grouped.has(key))grouped.set(key,{name:row.exercise_name,unit:row.unit,basis:row.load_basis,side:row.side,equipment:row.equipment,context:row.load_context,mode,entries:new Map()});
    const g=grouped.get(key);
    if(!g.entries.has(session.id))g.entries.set(session.id,{session,rows:[]});
    g.entries.get(session.id).rows.push(row);
  }
  return [...grouped.values()].map(g=>{
    const entries=[...g.entries.values()].sort((a,b)=>Date.parse(a.session.performed_at)-Date.parse(b.session.performed_at)).map(e=>{
      const rows=e.rows.slice().sort((a,b)=>Number(b.load)-Number(a.load)||Number(b[g.mode]??0)-Number(a[g.mode]??0)||Number(a.set_number)-Number(b.set_number));
      const best=rows[0];const loads=rows.map(r=>Number(r.load));
      return {session:e.session,best,peak:Number(best.load),minimum:Math.min(...loads),count:rows.length,total:rows.reduce((sum,r)=>sum+Number(r[g.mode]??0),0)};
    });
    return {...g,entries};
  }).sort((a,b)=>a.name.localeCompare(b.name,"es"));
}
function metric(label,value){const d=el("div",undefined,"vm4-metric");d.append(el("small",label),el("strong",value));return d}
function graph(group){
 const wrap=el("div");const entries=group.entries;
 if(entries.length<2){wrap.append(el("p","Solo hay un registro de este ejercicio: referencia inicial, no tendencia.","muted"));return wrap}
 const ns="http://www.w3.org/2000/svg";const svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 340 182");svg.setAttribute("role","img");svg.setAttribute("aria-label","Carga máxima registrada por sesión en "+group.unit);svg.setAttribute("class","vm4-chart");
 const node=(tag,attrs,label)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(label!==undefined)e.textContent=label;return e};
 const lo0=Math.min(...entries.map(e=>e.peak)),hi0=Math.max(...entries.map(e=>e.peak));
 const pad=(hi0-lo0||Math.max(hi0*.1,1))*.18;const lo=Math.max(0,lo0-pad),hi=hi0+pad;
 const points=entries.map((e,i)=>[48+i*268/(entries.length-1),140-(e.peak-lo)/(hi-lo)*112]);
 for(const y of [28,84,140]){svg.append(node("line",{x1:48,y1:y,x2:316,y2:y,stroke:"#35435d"}));svg.append(node("text",{x:43,y:y+4,"text-anchor":"end"},fmt(lo+(140-y)/112*(hi-lo))))}
 svg.append(node("polyline",{points:points.map(p=>p.join(",")).join(" "),fill:"none",stroke:"#43d5da","stroke-width":2.5}));
 points.forEach(([x,y],i)=>{const dot=node("circle",{cx:x,cy:y,r:3.5,fill:"#43d5da"});dot.append(node("title",{},day(entries[i].session.performed_at)+": "+fmt(entries[i].peak)+" "+group.unit));svg.append(dot)});
 svg.append(node("text",{x:48,y:160,"text-anchor":"start"},"Primera"));svg.append(node("text",{x:316,y:160,"text-anchor":"end"},"Última"));
 wrap.append(svg,el("small","Carga máxima por sesión ("+group.unit+"). Separación uniforme por registro, no por días."));
 return wrap;
}
function details(group){
 const d=el("div"),last=group.entries[group.entries.length-1],metrics=el("div",undefined,"vm4-grid");
 metrics.append(metric("Última carga máxima",fmt(last.peak)+" "+group.unit),metric("Sesiones comparables",group.entries.length),metric("Series última sesión",last.count));
 d.append(metrics,el("p",[basisLabels[group.basis]||group.basis,group.side,group.equipment||"Equipo no especificado",group.context].filter(Boolean).join(" · "),"muted"));
 d.append(graph(group));
 const scroll=el("div",undefined,"scroll"),table=el("table"),head=el("thead"),tr=el("tr");
 ["Fecha","Carga máxima","Reps / s","RIR","Series","Total "+(group.mode==="reps"?"reps":"segundos")].forEach(x=>tr.append(el("th",x)));
 head.append(tr);table.append(head);const body=el("tbody");
 for(const entry of group.entries.slice().reverse()){
 const row=el("tr");[day(entry.session.performed_at),fmt(entry.peak)+" "+group.unit,entry.best[group.mode]??"—",entry.best.rir??"—",entry.count,entry.total].forEach(v=>row.append(el("td",v)));body.append(row);
 }
 table.append(body);scroll.append(table);d.append(scroll,el("small","Reps y RIR corresponden a la serie de mayor carga. Si hay empate, se selecciona la de más repeticiones o segundos. No es una medición directa de fuerza."));
 return d;
}

function csvForHistory(sessions,series){
 const sessionsById=new Map(sessions.map(s=>[s.id,s]));
 const columns=["fecha_iso","sesion","formato","rpe_global","ejercicio_id","ejercicio","equipo","serie","lado","carga","unidad","base_carga","contexto_carga","repeticiones","segundos","rir","sesion_id"];
 const cell=(value)=>{
  if(value==null)return "";
  if(typeof value==="number"&&Number.isFinite(value))return String(value);
  let raw=String(value);
  const first=raw.trimStart().charAt(0);
  if(["=","+","-","@"].includes(first)||raw.startsWith("\t")||raw.startsWith("\r")||raw.startsWith("\n"))raw="'"+raw;
  return '"'+raw.split('"').join('""')+'"';
 };
 const rows=series.filter(r=>sessionsById.has(r.session_id)).map(r=>{
  const s=sessionsById.get(r.session_id);
  return [s.performed_at,s.workout_code,s.format,s.rpe,r.exercise_key,r.exercise_name,r.equipment,r.set_number,r.side,r.load,r.unit,r.load_basis,r.load_context,r.reps,r.seconds,r.rir,r.session_id].map(cell).join(",");
 });
 return [columns.join(","),...rows].join("\r\n");
}
function downloadCsv(sessions,series){
 if(!confirm("Exportar los registros ficticios consultados a un archivo CSV en este dispositivo?"))return;
 const blob=new Blob(["\uFEFF",csvForHistory(sessions,series)],{type:"text/csv;charset=utf-8"});
 const link=el("a");const url=URL.createObjectURL(blob);
 link.href=url;link.download="vital-motion-registros-prueba.csv";
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function mount(box,sessions,series){
 const panel=el("section",undefined,"program vm4-panel");panel.append(el("small","SEGUIMIENTO PROFESIONAL · ALPHA 0.4","connected"),el("h2","Evolución deportiva"));
 const grid=el("div",undefined,"vm4-grid");grid.append(metric("Sesiones consultadas",sessions.length),metric("Series registradas",series.length),metric("Ejercicios",new Set(series.map(r=>r.exercise_key)).size));panel.append(grid);
 panel.append(el("p","Historial de las últimas 30 sesiones, hasta 1000 series. "+(series.length>=1000?"Se alcanzó el límite: información posiblemente parcial. ":"")+"Se separan las unidades, bases de carga, lados, tipos de registro y equipos/contextos declarados.","muted"));
 const groups=analyze(sessions,series);
 if(!groups.length){panel.append(el("p","No hay registros para analizar.","muted"));box.before(panel);return}
 const label=el("label","Ejercicio y variante");label.htmlFor="vm4-filter";const select=el("select");select.id="vm4-filter";
 groups.forEach((g,i)=>{const opt=el("option",[g.name,g.unit,basisLabels[g.basis]||g.basis,g.side,g.equipment,g.context,g.mode==="seconds"?"tiempo":"repeticiones"].filter(Boolean).join(" · "));opt.value=String(i);select.append(opt)});
 const view=el("div");const render=()=>view.replaceChildren(details(groups[Number(select.value)]));
 select.addEventListener("change",render);panel.append(label,select,view);render();const exportButton=el("button","Exportar historial de prueba (CSV)");exportButton.type="button";exportButton.addEventListener("click",()=>downloadCsv(sessions,series));panel.append(exportButton,el("small","Se descarga en este dispositivo; no se envía a terceros. Exporta únicamente datos de prueba."));box.before(panel);
}
window.VitalMotionProgress=Object.freeze({analyze,mount,csvForHistory});
})();