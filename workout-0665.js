/* Vital Motion Alpha 0.6.6.2.1 — Focus experience; preserve existing recording and timer logic. */
(function(){
"use strict";
const E=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n};
const button=(text,fn,cls)=>{const b=E("button",text,cls);b.type="button";b.addEventListener("click",fn);return b};
const fmt=n=>Number(n).toLocaleString("es-EC",{maximumFractionDigits:3});
const bases={total:"Carga total",por_mancuerna:"Por mancuerna",por_lado:"Por lado",asistencia:"Asistencia",carga_adicional:"Carga adicional"};
const stamp=t=>new Date(t).toLocaleString("es-EC",{timeZone:"America/Guayaquil",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
function validValues(v){
 return v.length===3&&v.every(x=>x!=="")&&Number.isFinite(+v[0])&&+v[0]>=0&&+v[0]<=99999&&Math.abs(+v[0]*1000-Math.round(+v[0]*1000))<0.0001&&Number.isInteger(+v[1])&&+v[1]>=1&&+v[1]<=1000&&Number.isInteger(+v[2])&&+v[2]>=0&&+v[2]<=10;
}
function validTimed(v){return v.length===2&&v.every(x=>x!=="")&&Number.isFinite(+v[0])&&+v[0]>=0&&+v[0]<=99999&&Math.abs(+v[0]*1000-Math.round(+v[0]*1000))<0.0001&&Number.isInteger(+v[1])&&+v[1]>=1&&+v[1]<=36000}
function expandExercises(exercises){return exercises.flatMap(e=>(e.laterality==="independiente"?["izquierdo","derecho"]:[e.laterality??"bilateral"]).map(side=>({...e,side})))}
function sideName(ex){return ex.name+(ex.side&&ex.side!=="bilateral"?" · "+(ex.side==="izquierdo"?"Izquierdo":"Derecho"):"")}
function latestReference(ex,sessions,series){
 const matches=series.filter(r=>r.exercise_key===ex.key&&r.unit===ex.unit&&r.load_basis===ex.load_basis&&r.side===(ex.side??"bilateral")&&(ex.mode==="time"?r.seconds!=null&&r.reps==null:r.seconds==null&&r.reps!=null)&&r.load!=null&&Number.isFinite(+r.load)&&(r.equipment??"")===(ex.equipment??"")&&(r.load_context??"")===(ex.load_context??""));
 const dates=sessions.slice().sort((a,b)=>Date.parse(b.performed_at)-Date.parse(a.performed_at));
 for(const s of dates){const rows=matches.filter(r=>r.session_id===s.id).sort((a,b)=>a.set_number-b.set_number);if(rows.length)return {session:s,rows}}
 return null;
}
function restDecision({end,manualPending,alreadyConfirmed,now}){
 if(alreadyConfirmed)return {action:"edit",manualPending};
 if(manualPending)return {action:end>now?"keep":"manual-finished",manualPending:false};
 if(end>now)return {action:"keep",manualPending:false};
 return {action:"start",manualPending:false};
}
function prescribedRest(ex){return Number.isInteger(ex?.rest_seconds)&&ex.rest_seconds>=15&&ex.rest_seconds<=600?ex.rest_seconds:120}
function safeVideo(url){return typeof url==="string"&&url.length<=1000&&/^https:\/\/((www\.)?youtube\.com|youtu\.be|(www\.)?vimeo\.com|player\.vimeo\.com|(www\.)?muscleandstrength\.com|(www\.)?catalystathletics\.com)\/[^\s\\]+$/.test(url)}
function extraRemovalState(rows){
 const visible=rows.filter(r=>r.extra&&!r.hidden);
 const last=visible[visible.length-1];
 if(!last)return {action:"none"};
 if(last.confirmed)return {action:"reopen",number:last.number};
 return {action:last.hasValues?"confirm":"remove",number:last.number};
}
function durationTargetState(value,ex){const target=Number(value);if(value===""||!Number.isInteger(target)||target<1||target>3600)return {valid:false,target,relation:"invalid"};return {valid:true,target,relation:target<ex.seconds_min?"below":target>ex.seconds_max?"above":"within"}}
function timerVisualState({active,restEnd,restTotal,finished,duration,now}){if(active){const s=countdownState(active.started,active.target,now);return {phase:"work",left:s.remaining,total:active.target,ratio:s.remaining/active.target}}const left=restEnd?Math.max(0,Math.ceil((restEnd-now)/1000)):finished?0:duration;const total=restEnd?restTotal:duration;return {phase:restEnd?"rest":finished?"done":"ready",left,total,ratio:Math.max(0,Math.min(1,left/Math.max(1,total)))}}
function countdownState(started,target,now){const elapsed=Math.max(0,Math.min(target,Math.floor((now-started)/1000)));return {elapsed,remaining:target-elapsed,complete:elapsed>=target}}
function mount({form,program,sessions,series,renderExercises,programs=[]}){
 program={...program,plan:{...program.plan,workouts:program.plan.workouts.map(w=>({...w,exercises:expandExercises(w.exercises)}))}};
 const section=form.closest("section"),workout=section.querySelector("#workout"),exercises=form.querySelector("#exercises"),rpe=form.querySelector("#rpe"),message=section.querySelector("#saveMsg");
 if(!workout||!exercises||!rpe||!message)throw Error("Formulario incompleto");
 form.noValidate=true;section.classList.add("vm64-workout","vm-focus","vm-focus-compact");
 const title=section.querySelector("h2");if(title)title.textContent="Mi entrenamiento";
 const intro=title?.nextElementSibling;if(intro)intro.textContent="Confirma tus series y guarda la sesión al terminar.";
 const feedbackFields=new Map();let current=0,selected=Number(workout.value),cards=[],locked=false,end=0,interval=null,duration=120,manualPending=false,finished=false;const restOverrides=new Map(),timedControls=new WeakMap(),rowStarts=new WeakMap();let activeMeasure=null,measureInterval=null,restTotal=120,audio=null,soundEnabled=false,vibrationEnabled=false;
 const top=E("div",undefined,"vm64-overview"),counter=E("strong"),bar=E("div",undefined,"vm64-progress"),fill=E("div");bar.append(fill);bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Series confirmadas");bar.setAttribute("aria-valuemin","0");
 top.append(counter,bar);
 const chooser=E("label","Ir a ejercicio"),jump=E("select"),jumpRow=E("div",undefined,"vm-focus-jump");jump.id="vm64-jump";chooser.htmlFor=jump.id;jumpRow.append(chooser,jump);const jumpMenu=E("details",undefined,"vm6641-jump");jumpMenu.append(E("summary","Ir a otro ejercicio"),jumpRow);top.append(jumpMenu);
 const timer=E("section",undefined,"vm64-timer"),time=E("strong","02:00"),timerNote=E("small","Descanso de referencia · ajustable"),timerRow=E("div",undefined,"vm64-timer-row"),durationSelect=E("select");durationSelect.setAttribute("aria-label","Duración del descanso");
 [30,60,90,120,150,180,240,300].forEach(n=>{const opt=E("option",n+" s");opt.value=String(n);durationSelect.append(opt)});durationSelect.value="120";const restLabel=E("small","Referencia: 120 s","vm662-rest-label");
 durationSelect.addEventListener("change",()=>{duration=+durationSelect.value;restOverrides.set(selected+":"+current,duration);if(!end&&!finished)paintTimer();if(end>Date.now())timerNote.textContent="Descanso en curso · ajuste para el próximo descanso."});
 function configureRest(i){const e=program.plan.workouts[selected].exercises[i];const target=prescribedRest(e);duration=restOverrides.get(selected+":"+i)??target;
 durationSelect.replaceChildren();for(const n of [...new Set([15,30,60,90,120,150,180,240,300,360,480,600,target,duration])].sort((a,b)=>a-b)){const opt=E("option",n+" s");opt.value=String(n);durationSelect.append(opt)}durationSelect.value=String(duration);
 restLabel.textContent=(e.rest_seconds===target?"Prescrito: ":"Referencia: ")+target+" s"+(duration!==target?" · Ajustado a "+duration+" s":"")+" para "+sideName(e);
 if(!end){finished=false;timer.classList.remove("vm64-timer-done");timerNote.textContent="Listo para el próximo descanso";paintTimer()}
 }
 const timerHead=E("div",undefined,"vm64-timer-head"),phaseLabel=E("small","Descanso"),timerText=E("div",undefined,"vm6633-timer-text"),dial=E("div",undefined,"vm6633-dial"),dialInner=E("div",undefined,"vm6633-dial-inner"),dialTime=E("strong","02:00"),dialPhase=E("small","Descanso");dialInner.append(dialPhase,dialTime);dial.append(dialInner);dial.setAttribute("aria-hidden","true");timerText.append(phaseLabel,time);timerHead.append(dial,timerText);timer.classList.add("vm6633-timer");
 const startButton=button("Iniciar",()=>{if(locked)return;if(activeMeasure)stopMeasure();else if(end>Date.now())startTimer(true);else{const control=timedControls.get(cards[current]);if(control)control.start();else startTimer(true)}}),stopButton=button("Detener",resetTimer);timerRow.append(startButton,stopButton);const settings=E("details",undefined,"vm-focus-rest-settings");settings.append(E("summary","Ajustes del temporizador"),restLabel,durationSelect);const timerMain=E("div",undefined,"vm-focus-timer-main");timerMain.append(timerHead,timerRow);const timedHost=E("div",undefined,"vm6633-timed-host");timedHost.hidden=true;timer.append(timerMain,timedHost,timerNote,settings);stopButton.hidden=true;
 const alerts=E("div",undefined,"vm6633-alerts"),soundLabel=E("label"),soundToggle=E("input"),vibrationLabel=E("label"),vibrationToggle=E("input"),alertNote=E("small","Avisos opcionales; pueden no funcionar con la pantalla bloqueada.");
 soundToggle.type=vibrationToggle.type="checkbox";soundToggle.dataset.editAction=vibrationToggle.dataset.editAction="true";
 soundLabel.append(soundToggle,E("span","Sonido"));vibrationLabel.append(vibrationToggle,E("span","Vibración"));
 const AudioCtor=window.AudioContext||window.webkitAudioContext;
 if(AudioCtor){alerts.append(soundLabel);soundToggle.addEventListener("change",()=>{soundEnabled=soundToggle.checked;if(!soundEnabled)return;try{audio=audio||new AudioCtor();if(audio.state==="suspended")audio.resume().catch(()=>{soundEnabled=false;soundToggle.checked=false;alertNote.textContent="No se pudo activar el sonido en este navegador."})}catch{soundEnabled=false;soundToggle.checked=false;alertNote.textContent="Sonido no disponible."}})}
 if(typeof navigator.vibrate==="function"){alerts.append(vibrationLabel);vibrationToggle.addEventListener("change",()=>{vibrationEnabled=vibrationToggle.checked})}
 if(alerts.childElementCount)settings.append(alerts,alertNote);
 function notifyEnd(){if(soundEnabled&&audio?.state==="running"){try{const oscillator=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;oscillator.type="sine";oscillator.frequency.value=660;gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.12,t+.02);gain.gain.exponentialRampToValueAtTime(.001,t+.22);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(t);oscillator.stop(t+.24)}catch{}}if(vibrationEnabled){try{navigator.vibrate(150)}catch{}}}
 const nav=E("div",undefined,"vm64-ex-nav"),prev=button("← Anterior",()=>show(current-1)),next=button("Siguiente →",()=>show(current+1));nav.append(prev,next);
 const rpeLabel=form.querySelector('label[for="rpe"]');const sessionOptions=E("details",undefined,"vm6641-session-options"),sessionSummary=E("summary","Esfuerzo global (opcional)");if(rpeLabel){rpeLabel.before(sessionOptions);sessionOptions.append(sessionSummary,rpeLabel,rpe);rpe.addEventListener("input",()=>{sessionSummary.textContent=rpe.value===""?"Esfuerzo global (opcional)":"Esfuerzo global: "+rpe.value+"/10"})}
 const sessionFeedback=E("details",undefined,"vm665-feedback"),sessionFeedbackSummary=E("summary","¿Cómo toleraste la sesión? (opcional)"),tolerance=E("select"),note=E("textarea");
 tolerance.setAttribute("aria-label","Tolerancia global");tolerance.dataset.editAction="true";for(const [v,l] of [["","Sin registrar"],["buena","Buena"],["moderada","Moderada"],["baja","Baja"]]){const o=E("option",l);o.value=v;tolerance.append(o)}note.rows=2;note.maxLength=500;note.placeholder="Observación opcional (solo datos ficticios)";note.setAttribute("aria-label","Observaciones de sesión");note.dataset.editAction="true";
 sessionFeedback.append(sessionFeedbackSummary,E("small","Tolerancia percibida durante esta sesión"),tolerance,note);tolerance.addEventListener("change",()=>{sessionFeedbackSummary.textContent=tolerance.value?"Tolerancia: "+tolerance.value:"¿Cómo toleraste la sesión? (opcional)"});sessionOptions.after(sessionFeedback);
 function getFeedback(){const entries=[];for(const {ex,pain,location,response} of feedbackFields.values()){if(pain.value==="")continue;const n=Number(pain.value);if(!Number.isInteger(n)||n<0||n>10)throw Error("Dolor inválido.");const entry={exercise_key:ex.key,side:ex.side??"bilateral",pain:n};if(n>0){if(location.value.trim())entry.location=location.value.trim();if(response.value)entry.response=response.value}entries.push(entry)}const result={exercises:entries};if(tolerance.value)result.tolerance=tolerance.value;if(note.value.trim())result.note=note.value.trim();return entries.length||result.tolerance||result.note?result:null}
 form.insertBefore(top,exercises);form.insertBefore(timer,exercises);exercises.after(nav);nav.after(message);
 function stopInterval(){if(interval!==null){clearInterval(interval);interval=null}}
 function paintTimer(){
 if(!section.isConnected){stopInterval();return}
 const control=timedControls.get(cards[current]);timer.classList.toggle("vm6633-isometric",!!control);const now=Date.now();let state=timerVisualState({active:activeMeasure,restEnd:end,restTotal,finished,duration,now});const restJustEnded=!!end&&state.left===0&&!activeMeasure;if(control&&!activeMeasure&&(!end||restJustEnded)){const target=control.target();state={phase:"ready-work",left:target,total:target,ratio:target?1:0}}const left=state.left;
 const display=String(Math.floor(left/60)).padStart(2,"0")+":"+String(left%60).padStart(2,"0");
 const work=state.phase==="work",readyWork=state.phase==="ready-work";timer.dataset.phase=state.phase;dial.style.setProperty("--vm-clock-progress",(state.ratio*100)+"%");dialTime.textContent=display;time.textContent=display;phaseLabel.textContent=work?"Ejecución · serie "+activeMeasure.row.dataset.set:readyWork?"Objetivo de ejecución":"Descanso";dialPhase.textContent=work?"EJECUCIÓN":readyWork?"LISTO":state.phase==="done"?"LISTO":"DESCANSO";
 if(work){startButton.disabled=locked;startButton.textContent="Finalizar antes";stopButton.hidden=true;settings.hidden=true;timedHost.hidden=true;return}
 settings.hidden=false;timedHost.hidden=!control||!!(end&&!restJustEnded);
 if(restJustEnded){end=0;finished=true;stopInterval();notifyEnd();stopButton.hidden=true;timerNote.textContent="Descanso finalizado";timer.classList.add("vm64-timer-done");}
 if(readyWork){startButton.textContent=control.hasPending()?"Iniciar serie":"Series resueltas";startButton.disabled=locked||!control.hasPending()||!control.target();stopButton.hidden=true}else{startButton.disabled=locked;startButton.textContent=end?"Reiniciar":"Iniciar";if(restJustEnded){timer.dataset.phase="done";dialPhase.textContent="LISTO"}}
 }
 function startTimer(manual=false,origin=Date.now()){if(activeMeasure){message.textContent="Termina el ejercicio antes de iniciar el descanso.";return}manualPending=manual;finished=false;restTotal=duration;end=origin+duration*1000;startButton.textContent="Reiniciar";stopButton.hidden=false;timer.classList.remove("vm64-timer-done");timerNote.textContent=(manual?"Manual":"Automático")+" · "+program.plan.workouts[selected].exercises[current].name;stopInterval();paintTimer();if(end)interval=setInterval(paintTimer,250)}
 function resetTimer(){end=0;manualPending=false;finished=false;startButton.textContent="Iniciar";stopButton.hidden=true;stopInterval();timer.classList.remove("vm64-timer-done");timerNote.textContent="Descanso de referencia · ajustable";paintTimer()}
 function stopMeasure(clear=false){
 if(measureInterval!==null){clearInterval(measureInterval);measureInterval=null}
 if(!activeMeasure)return;
 const {row,started,target}=activeMeasure;const state=countdownState(started,target,Date.now()),input=row.querySelector('[data-v="seconds"]');
 activeMeasure=null;startButton.textContent="Iniciar";settings.hidden=false;input.disabled=false;
 if(clear)return;
 if(state.elapsed<1){resetTimer();message.textContent="Temporizador cancelado antes de registrar un segundo.";return}
 input.value=String(state.elapsed);row.dataset.restStarted="yes";if(state.complete)notifyEnd();
 configureRest(Number(row.dataset.ex));startTimer(false,state.complete?started+target*1000:Date.now());
 message.textContent=(state.complete?"Objetivo del temporizador completado. ":"Serie detenida antes del objetivo. ")+state.elapsed+" s registrados. Descanso iniciado; confirma la serie si el tiempo corresponde a lo realizado.";
 }
 function rows(){return [...exercises.querySelectorAll("[data-row]")]}
 function fields(r){return [...r.querySelectorAll("input[data-v]")]}
 function values(r){return fields(r).map(x=>x.value)}
 function dirty(){return !!getFeedback()||!!activeMeasure||rpe.value!==""||rows().some(r=>r.dataset.omitted||values(r).some(v=>v!==""))}
 function setProgress(){
 const all=rows().filter(r=>!r.hidden),done=all.filter(r=>r.dataset.confirmed==="yes").length,omitted=all.filter(r=>r.dataset.omitted).length,extra=all.filter(r=>r.dataset.extra==="yes"&&r.dataset.confirmed==="yes").length;
 counter.textContent=done+"/"+all.length+" realizadas"+(omitted?" · "+omitted+" omitidas":"")+(extra?" · "+extra+" extra":"");fill.style.width=(all.length?100*(done+omitted)/all.length:0)+"%";bar.setAttribute("aria-valuemax",String(all.length));bar.setAttribute("aria-valuenow",String(done+omitted));bar.setAttribute("aria-label","Series resueltas: realizadas u omitidas");
 for(const [i,c] of cards.entries()){
 const rr=[...c.querySelectorAll("[data-row]")].filter(r=>!r.hidden);const n=rr.filter(r=>r.dataset.confirmed==="yes").length,o=rr.filter(r=>r.dataset.omitted).length;
 const ex=program.plan.workouts[selected].exercises[i];jump.options[i].textContent=sideName(ex)+" · "+n+" realizadas"+(o?" / "+o+" omitidas":"");
 const remove=c.querySelector(".vm-focus-remove-extra");
 if(remove){const state=extraRemovalState([...c.querySelectorAll("[data-row]")].map(r=>({extra:r.dataset.extra==="yes",hidden:r.hidden,confirmed:r.dataset.confirmed==="yes",hasValues:values(r).some(v=>v!==""),number:Number(r.dataset.set)})));remove.hidden=state.action==="none";remove.textContent=state.action==="none"?"Quitar serie extra":"− Quitar serie extra #"+state.number;remove.disabled=locked;}
 timedControls.get(c)?.refresh();
 const caption=c.querySelector(".vm64-count");if(caption)caption.textContent=(i+1)+"/"+cards.length+" · "+n+"/"+rr.length+" series"+(o?" · "+o+" omitidas":"");
 }
 paintTimer();
 }
 function show(i,scroll=false){
 if(i<0||i>=cards.length)return;if(activeMeasure&&i!==current){jump.value=String(current);message.textContent="Detén la medición de la serie antes de cambiar de ejercicio.";return}const changed=current!==i;current=i;cards.forEach((c,j)=>{c.hidden=j!==i;if(changed){const clinical=c.querySelector(".vm665-feedback");if(clinical)clinical.open=false;const g=c.querySelector(".vm-focus-guide"),b=c.querySelector(".vm-focus-guide-button");if(g)g.hidden=true;if(b){b.setAttribute("aria-expanded","false");b.textContent="Guía"}const a=c.querySelector(".vm66-adapt");if(a)a.open=false}});jump.value=String(i);prev.disabled=i===0;next.disabled=i===cards.length-1;timedHost.replaceChildren();const control=timedControls.get(cards[i]);if(control){timedHost.append(control.node);control.refresh();const header=cards[i].querySelector(".vm64-set-header");if(header)header.before(timer)}else form.insertBefore(timer,exercises);configureRest(i);paintTimer();
 if(scroll)cards[i].scrollIntoView({block:"nearest",behavior:"auto"});
 }
 jump.addEventListener("change",()=>{show(Number(jump.value));jumpMenu.open=false});
 function decorate(){
 cards=[...exercises.querySelectorAll("fieldset")];jump.replaceChildren();feedbackFields.clear();
 const w=program.plan.workouts[selected];
 cards.forEach((card,i)=>{
 const ex=w.exercises[i],timed=ex.mode==="time";card.classList.add("vm64-exercise");if(timed)card.classList.add("vm663-timed");card.setAttribute("aria-label",sideName(ex));
 const oldLegend=card.querySelector("legend"),oldPrescription=oldLegend?.nextElementSibling;
 if(oldLegend)oldLegend.remove();if(oldPrescription&&oldPrescription.tagName==="SMALL")oldPrescription.remove();
 const head=E("div",undefined,"vm64-ex-head"),titleRow=E("div",undefined,"vm-focus-title"),nameBlock=E("div");
 const guidePanel=E("section",undefined,"vm-focus-guide");guidePanel.hidden=true;
 const guideToggle=button("Guía",()=>{guidePanel.hidden=!guidePanel.hidden;guideToggle.setAttribute("aria-expanded",String(!guidePanel.hidden));guideToggle.textContent=guidePanel.hidden?"Guía":"Cerrar guía"},"vm-focus-guide-button");
 guideToggle.setAttribute("aria-expanded","false");guidePanel.id="vm-focus-guide-"+i;guideToggle.setAttribute("aria-controls",guidePanel.id);
 guidePanel.setAttribute("aria-label","Guía del ejercicio");
 const nameLine=E("div",undefined,"vm6641-name");nameLine.append(E("h3",ex.name));if(ex.side!=="bilateral")nameLine.append(E("small",ex.side==="izquierdo"?"Izquierdo":"Derecho","vm664-side"));nameBlock.append(nameLine,E("p",timed?ex.sets+" × "+ex.seconds_min+"–"+ex.seconds_max+" s":ex.sets+" × "+ex.reps_min+"–"+ex.reps_max+" reps · RIR "+ex.rir,"vm-focus-dose"));titleRow.append(nameBlock,guideToggle);
 head.append(E("small",undefined,"vm64-count"),titleRow);card.prepend(head);
 let targetInput=null;
 if(timed){
 const node=E("div",undefined,"vm6633-controls"),line=E("div",undefined,"vm6633-control-line"),targetLabel=E("label","Objetivo (s)"),seriesLabel=E("label","Serie"),seriesSelect=E("select"),hint=E("small");
 targetInput=E("input");targetInput.type="number";targetInput.min="1";targetInput.max="3600";targetInput.step="1";targetInput.value=String(ex.seconds_min);targetInput.inputMode="numeric";targetInput.setAttribute("aria-label","Objetivo de duración en segundos");targetInput.dataset.editAction="true";seriesSelect.setAttribute("aria-label","Serie para temporizador");seriesSelect.dataset.editAction="true";
 const stepper=E("div",undefined,"vm6633-stepper");const step=(delta)=>{const n=Number(targetInput.value)||ex.seconds_min;targetInput.value=String(Math.max(1,Math.min(3600,n+delta)));updateTarget()};const minus=button("−5",()=>step(-5)),plus=button("+5",()=>step(5));minus.setAttribute("aria-label","Reducir objetivo cinco segundos");plus.setAttribute("aria-label","Aumentar objetivo cinco segundos");minus.dataset.editAction=plus.dataset.editAction="true";stepper.append(minus,targetInput,plus);targetLabel.append(stepper);seriesLabel.append(seriesSelect);line.append(seriesLabel,targetLabel);node.append(line,hint);
 const pending=()=>[...card.querySelectorAll("[data-row]")].filter(r=>!r.hidden&&!r.dataset.omitted&&r.dataset.confirmed!=="yes");
 const control={node,target(){const s=durationTargetState(targetInput.value,ex);return s.valid?s.target:0},hasPending(){return pending().length>0},refresh(){const old=seriesSelect.value;const list=pending();seriesSelect.replaceChildren();for(const r of list){const opt=E("option",(r.dataset.extra==="yes"?"+":"")+r.dataset.set);opt.value=r.dataset.set;seriesSelect.append(opt)}if(list.some(r=>r.dataset.set===old))seriesSelect.value=old;else if(list.length)seriesSelect.value=list[0].dataset.set;seriesSelect.disabled=locked||!list.length;targetInput.disabled=locked;minus.disabled=plus.disabled=locked;},start(){const r=pending().find(r=>r.dataset.set===seriesSelect.value);if(r)rowStarts.get(r)?.()}};
 const updateTarget=()=>{const state=durationTargetState(targetInput.value,ex);hint.textContent=!state.valid?"Introduce 1–3600 s.":state.relation==="above"?"Por encima del rango prescrito. Solo si tu profesional lo permite.":state.relation==="below"?"Por debajo del rango prescrito.":"Prescrito: "+ex.seconds_min+"–"+ex.seconds_max+" s";hint.classList.toggle("vm6632-outside",state.valid&&state.relation!=="within");if(cards[current]===card)paintTimer()};targetInput.addEventListener("input",updateTarget);timedControls.set(card,control);updateTarget();
 }
 const validTempo=typeof ex.tempo==="string"&&/^(10|[0-9])-(10|[0-9])-(10|[0-9])-(10|[0-9])$/.test(ex.tempo)&&ex.tempo!=="0-0-0-0";
 const facts=E("div",undefined,"vm-focus-facts");
 facts.append(E("small",timed&&ex.unit==="PC"?"Peso corporal":ex.unit+" · "+(bases[ex.load_basis]||ex.load_basis)),E("small","Descanso "+prescribedRest(ex)+" s"+(ex.rest_seconds===undefined?" (ref.)":"")));
 if(validTempo){const t=E("small","Tempo "+ex.tempo);t.title="Excéntrica · pausa en elongación · concéntrica · pausa en acortamiento";facts.append(t)}
 const advanced=E("div",undefined,"vm662-athlete");
 if(validTempo){advanced.append(E("strong","Tempo "+ex.tempo));const phases=E("div",undefined,"vm662-tempo");ex.tempo.split("-").forEach((n,j)=>{const b=E("div");b.append(E("strong",n+" s"),E("small",["Excéntrica","Pausa elong.","Concéntrica","Pausa acort."][j]));phases.append(b)});advanced.append(phases)}
 if(safeVideo(ex.video_url)){const link=E("a","Ver demostración asignada ↗","vm641-video");link.href=ex.video_url;link.target="_blank";link.rel="noopener noreferrer";advanced.append(link,E("small","Referencia externa elegida por el profesional."))}
 if(advanced.childNodes.length)guidePanel.append(advanced);
 if(window.VitalMotionExerciseGuide)guidePanel.append(window.VitalMotionExerciseGuide.mount(ex));
 else guidePanel.append(E("p","Guía visual no disponible.","muted"));
 // Clinical instructions are never hidden: existing plans do not distinguish critical from optional cues.
 const cue=typeof ex.cues==="string"&&ex.cues.trim()?E("div",undefined,"vm-focus-cue"):null;
 if(cue)cue.append(E("small","Indicaciones del profesional"),E("p",ex.cues,"vm662-cues"));
 head.after(guidePanel);
 guidePanel.after(facts);if(cue)facts.after(cue);
 const option=E("option",sideName(ex));option.value=String(i);jump.append(option);
 const ref=latestReference(ex,sessions,series),refBox=E("div",undefined,"vm64-reference");refBox.append(E("small","Anterior"));
 if(ref){
 const last=ref.rows[ref.rows.length-1];const mean=ref.rows.reduce((s,r)=>s+Number(r.seconds??0),0)/ref.rows.length;refBox.append(E("strong",timed?fmt(Math.round(mean*10)/10)+" s de media"+(ex.unit==="PC"&&ref.rows.every(r=>Number(r.load)===0)?" · Peso corporal":" · Carga máx. "+fmt(Math.max(...ref.rows.map(r=>Number(r.load))))+" "+ex.unit):fmt(last.load)+" "+last.unit+" × "+last.reps+" reps · RIR "+(last.rir??"—")));const refDetails=E("details",undefined,"vm6641-ref-details");refDetails.append(E("summary","Detalles"),E("small",stamp(ref.session.performed_at)+" · "+ref.session.workout_code));refBox.append(refDetails);
 const prevPlan=programs.find(p=>p.id===ref.session.program_id),prevEx=prevPlan?.plan?.workouts?.find(w=>w.code===ref.session.workout_code)?.exercises?.find(e=>e.key===ex.key);
 if(prevEx&&(prevEx.tempo??"")!==(ex.tempo??""))refBox.append(E("small","Tempo anterior: "+(prevEx.tempo??"no prescrito")+" · actual: "+(ex.tempo??"no prescrito")+". Compara la carga con cautela."));
 else if(!prevEx&&ex.tempo)refBox.append(E("small","No se pudo verificar el tempo de la sesión anterior."));
 const copy=button("Usar carga",()=>{
 if(locked)return;
 const r=[...card.querySelectorAll("[data-row]")].find(row=>!row.hidden&&!row.dataset.omitted&&row.dataset.confirmed!=="yes"&&row.querySelector('[data-v="load"]').value==="");
 if(!r){message.textContent="No hay una serie pendiente con carga vacía.";return}
 const old=ref.rows.find(x=>Number(x.set_number)===Number(r.dataset.set));
 if(!old){message.textContent="No hay una carga anterior para esa serie. Introdúcela manualmente.";return}
 r.querySelector('[data-v="load"]').value=String(old.load);
 message.textContent=timed?"Carga copiada. Registra la duración real.":"Carga copiada como referencia. Introduce las repeticiones y el RIR reales.";
 r.querySelector(timed?'[data-v="seconds"]':'[data-v="reps"]').focus();
 },"vm64-copy");copy.dataset.editAction="true";if(!(timed&&ex.unit==="PC"&&ref.rows.every(r=>Number(r.load)===0)))refBox.append(copy);
 }else{refBox.classList.add("vm6641-no-ref");refBox.append(E("small","Sin registro comparable."))}
 (cue||facts).after(refBox);
 const header=card.querySelector(".setline");if(header){header.classList.add("vm64-set-header");if(timed&&ex.unit==="PC")header.children[1].textContent="Carga*";header.append(E("small","OK"))}
 for(const r of card.querySelectorAll("[data-row]")){
 if(timed&&ex.unit==="PC"){card.classList.add("vm6633-bodyweight");const load=r.querySelector('[data-v="load"]');load.placeholder="0";load.setAttribute("aria-label",ex.name+" carga registrada (0 si no hay carga externa), serie "+r.dataset.set)}r.classList.add("vm64-set-row");r.dataset.confirmed="no";r.dataset.everConfirmed="no";if(Number(r.dataset.set)>ex.sets){r.dataset.extra="yes";r.hidden=true;r.firstElementChild.textContent="+"+r.dataset.set;r.firstElementChild.title="Serie adicional";}
 const mark=button("✓",()=>{
 if(locked)return;
 if(activeMeasure){message.textContent="Detén la medición antes de confirmar o editar una serie.";return}
 if(r.dataset.omitted){delete r.dataset.omitted;r.classList.remove("vm66-omitted");fields(r).forEach(x=>x.disabled=false);mark.textContent="✓";mark.setAttribute("aria-label","Confirmar serie "+r.dataset.set);setProgress();message.textContent="Serie reincorporada.";return;}
 if(r.dataset.confirmed==="yes"){
 message.textContent="Serie abierta para edición. Confírmala nuevamente al terminar.";
 r.dataset.confirmed="no";fields(r).forEach(x=>x.disabled=false);mark.setAttribute("aria-pressed","false");mark.setAttribute("aria-label","Confirmar serie "+r.dataset.set);r.classList.remove("vm64-confirmed");setProgress();return;
 }
 if(timed&&ex.unit==="PC"){const load=r.querySelector('[data-v="load"]'),seconds=r.querySelector('[data-v="seconds"]');if(load.value===""&&seconds.value!=="")load.value="0"}
 if(!(timed?validTimed(values(r)):validValues(values(r)))||fields(r).some(x=>!x.checkValidity())){message.textContent=(timed?"Completa carga y duración real válidas":"Completa carga, repeticiones y RIR válidos")+" antes de confirmar la serie "+r.dataset.set+".";const bad=fields(r).find(x=>x.value===""||!x.checkValidity());bad?.focus();return}
 r.dataset.confirmed="yes";fields(r).forEach(x=>x.disabled=true);mark.setAttribute("aria-pressed","true");mark.setAttribute("aria-label","Editar serie "+r.dataset.set);r.classList.add("vm64-confirmed");const decision=restDecision({end,manualPending,alreadyConfirmed:r.dataset.everConfirmed==="yes"||r.dataset.restStarted==="yes",now:Date.now()});
 r.dataset.everConfirmed="yes";manualPending=decision.manualPending;
 if(decision.action==="start"){configureRest(i);startTimer();message.textContent="Serie "+r.dataset.set+" confirmada. Descanso iniciado."}
 else if(decision.action==="keep")message.textContent="Serie "+r.dataset.set+" confirmada. El descanso en curso se conserva.";
 else if(decision.action==="manual-finished")message.textContent="Serie "+r.dataset.set+" confirmada. El descanso manual ya finalizó.";
 else message.textContent="Serie "+r.dataset.set+" confirmada. El descanso no se reinicia.";
 setProgress();
 },"vm64-check");mark.dataset.editAction="true";mark.setAttribute("aria-label","Confirmar serie "+r.dataset.set);mark.setAttribute("aria-pressed","false");if(timed){rowStarts.set(r,()=>{
 if(locked||r.dataset.omitted||r.dataset.confirmed==="yes")return;
 if(activeMeasure){if(activeMeasure.row===r)stopMeasure();else message.textContent="Ya hay una serie en curso.";return}
 if(end>Date.now()){message.textContent="Espera a que termine el descanso o detenlo antes de iniciar otra serie.";return}
 const state=durationTargetState(targetInput.value,ex);if(!state.valid){message.textContent="Introduce un objetivo de 1 a 3600 segundos.";targetInput.focus();return}
 const target=state.target;
 if(state.relation==="above"){if([...card.querySelectorAll("[data-row]")].some(row=>row.dataset.omitted==="dolor")){message.textContent="No amplíes la duración si omitiste series por dolor. Consulta a tu profesional.";return}if(!confirm("La dosis prescrita es "+ex.seconds_min+"–"+ex.seconds_max+" s. Has elegido "+target+" s. Solo continúa si esta adaptación está permitida por tu profesional y puedes mantener una ejecución segura. ¿Iniciar?"))return}
 const input=r.querySelector('[data-v="seconds"]');
 if(input.value!==""&&!confirm("Reemplazar la duración introducida por una nueva cuenta regresiva?"))return;
 resetTimer();delete r.dataset.restStarted;
 activeMeasure={row:r,started:Date.now(),target};input.disabled=true;timerNote.textContent="Serie "+r.dataset.set+" · "+ex.name+" · objetivo "+target+" s";paintTimer();
 measureInterval=setInterval(()=>{if(!section.isConnected){stopMeasure(true);return}if(!activeMeasure)return;const state=countdownState(activeMeasure.started,activeMeasure.target,Date.now());paintTimer();if(state.complete)stopMeasure()},200);
 message.textContent="Cuenta regresiva en curso. Detén antes si no puedes mantener la ejecución.";
 })}r.append(mark);
 for(const x of fields(r)){x.autocomplete="off";x.addEventListener("input",()=>{message.textContent=""})}
 }
 if(timed&&ex.unit==="PC")card.append(E("small","* Carga registrada: deja vacía si no hay carga externa (se guarda 0 al confirmar).","vm6633-load-hint"));
 const adapt=E("details",undefined,"vm66-adapt");adapt.append(E("summary","Adaptar ejercicio"),E("small","La prescripción original se conserva. Registra únicamente lo realizado."));
 const reason=E("select");reason.setAttribute("aria-label","Motivo de omisión");
 for(const [v,l] of [["","Seleccionar motivo"],["fatiga","Fatiga"],["dolor","Dolor"],["tiempo","Falta de tiempo"],["equipo","Equipo no disponible"],["otro","Otro motivo"]]){const o=E("option",l);o.value=v;reason.append(o)}
 reason.dataset.editAction="true";
 const pendingRows=()=>[...card.querySelectorAll("[data-row]")].filter(r=>!r.hidden&&r.dataset.extra!=="yes"&&!r.dataset.omitted&&r.dataset.confirmed!=="yes");
 function omit(all){
 if(locked)return;if(activeMeasure){message.textContent="Detén la medición antes de omitir.";return}if(!reason.value){message.textContent="Selecciona el motivo de omisión.";reason.focus();return}
 const list=pendingRows();if(!list.length){message.textContent="No hay series prescritas pendientes.";return}
 const chosen=all?list:list.slice(0,1);if(chosen.some(r=>values(r).some(v=>v!==""))&&!confirm("Descartar los valores introducidos en las series que se omitirán?"))return;
 for(const r of chosen){delete r.dataset.restStarted;r.dataset.omitted=reason.value;r.classList.add("vm66-omitted");fields(r).forEach(x=>{x.value="";x.disabled=true});const mark=r.querySelector(".vm64-check");mark.textContent="↶";mark.setAttribute("aria-label","Reincorporar serie "+r.dataset.set)}
 if(reason.value==="dolor")message.textContent="Omisión registrada por dolor. No aumentes la carga para compensar; consulta a tu profesional.";
 else message.textContent=chosen.length+" serie(s) omitidas. Puedes reincorporarlas con ↶.";
 setProgress();
 }
 const controls=E("div",undefined,"row"),add=button("+ Añadir serie extra",()=>{
 if(locked)return;
 if([...card.querySelectorAll("[data-row]")].some(r=>r.dataset.omitted==="dolor")){message.textContent="No añadas series si has omitido por dolor. Consulta al profesional.";return}
 const r=card.querySelector('[data-extra="yes"][hidden]');
 if(!r){message.textContent="Límite de series extra autorizadas alcanzado.";return}
 r.hidden=false;setProgress();r.querySelector("input")?.focus();
 },"vm66-extra");
 const remove=button("− Quitar última serie extra",()=>{
 if(locked)return;
 if(activeMeasure){message.textContent="Detén la medición antes de retirar una serie.";return}
 const rr=[...card.querySelectorAll("[data-row]")];
 const state=extraRemovalState(rr.map(r=>({extra:r.dataset.extra==="yes",hidden:r.hidden,confirmed:r.dataset.confirmed==="yes",hasValues:values(r).some(v=>v!==""),number:Number(r.dataset.set)})));
 if(state.action==="none")return;
 if(state.action==="reopen"){message.textContent="La serie extra #"+state.number+" está confirmada. Si fue un error de registro, pulsa su visto para editarla antes de quitarla.";return}
 if(state.action==="confirm"&&!confirm("Quitar la serie extra #"+state.number+" y descartar sus valores introducidos?"))return;
 const r=rr.find(r=>r.dataset.extra==="yes"&&Number(r.dataset.set)===state.number);
 if(!r)return;
 fields(r).forEach(x=>{x.value="";x.disabled=false});
 r.dataset.confirmed="no";r.dataset.everConfirmed="no";delete r.dataset.omitted;delete r.dataset.restStarted;
 r.classList.remove("vm64-confirmed","vm66-omitted");const mark=r.querySelector(".vm64-check");mark.textContent="✓";mark.setAttribute("aria-pressed","false");mark.setAttribute("aria-label","Confirmar serie "+state.number);
 r.hidden=true;setProgress();message.textContent="Serie extra retirada del borrador. La prescripción y el descanso se conservan.";
},"vm-focus-remove-extra");remove.hidden=true;
 const one=button("Omitir próxima serie",()=>omit(false)),all=button("Omitir ejercicio pendiente",()=>omit(true));
 for(const b of [add,remove,one,all])b.dataset.editAction="true";
 if((ex.extra_sets??0)>0)adapt.append(E("small","Series extra autorizadas: "+ex.extra_sets),add,remove);else adapt.append(E("small","Sin series extra autorizadas por el profesional."));
 adapt.append(reason,controls);controls.append(one,all);card.append(adapt);
 const feedback=E("details",undefined,"vm665-feedback"),summary=E("summary","Registrar molestia (opcional)"),pain=E("select"),location=E("input"),response=E("select"),more=E("div");feedback.append(summary,E("small","Dolor máximo percibido durante este ejercicio (0–10)"),pain,more);
 pain.setAttribute("aria-label","Dolor de "+sideName(ex));for(const [v,l] of [["","Sin registrar"],...Array.from({length:11},(_,n)=>[String(n),n===0?"0 · Sin dolor":n===10?"10 · Máximo imaginable":String(n)])]){const o=E("option",l);o.value=v;pain.append(o)}
 location.type="text";location.maxLength=120;location.placeholder="Localización (opcional)";location.setAttribute("aria-label","Localización de la molestia");
 response.setAttribute("aria-label","Comportamiento del dolor");for(const [v,l] of [["","Comportamiento (opcional)"],["mejor","Disminuyó"],["igual","Se mantuvo"],["peor","Aumentó"],["no_evaluable","No evaluable"]]){const o=E("option",l);o.value=v;response.append(o)}
 more.append(location,response,E("small","Si aparece dolor intenso, nuevo o creciente, detén el ejercicio y consulta a tu profesional. No aumentes la dosis para compensar."));more.hidden=true;
 for(const x of [pain,location,response])x.dataset.editAction="true";
 pain.addEventListener("change",()=>{more.hidden=pain.value===""||pain.value==="0";summary.textContent=pain.value===""?"Registrar molestia (opcional)":"Dolor registrado: "+pain.value+"/10";if(more.hidden){location.value="";response.value=""}});card.append(feedback);feedbackFields.set(i,{ex,pain,location,response});

 });
 setProgress();show(0);
 }
 function validate(){
 if(activeMeasure)throw Error("Detén la medición antes de guardar.");
 for(const r of rows()){
 if(r.hidden||r.dataset.omitted)continue;
 const v=values(r);
 if(v.every(x=>x==="")&&r.dataset.confirmed!=="yes")continue;
 if(!(program.plan.workouts[selected].exercises[Number(r.dataset.ex)].mode==="time"?validTimed(v):validValues(v))||r.dataset.confirmed!=="yes"){
 show(Number(r.dataset.ex),true);
 throw Error("Revisa y confirma las series introducidas antes de guardar. Puedes dejar las demás en blanco.");
 }
 }
 if(!rows().some(r=>r.dataset.confirmed==="yes"||r.dataset.omitted))throw Error("Confirma al menos una serie o registra una omisión antes de guardar.");
 }
 function lock(){locked=true;form.querySelectorAll("[data-edit-action]").forEach(x=>x.disabled=true);workout.disabled=true;startButton.disabled=true;stopButton.disabled=true}
 workout.onchange=()=>{
 if(locked){workout.value=String(selected);return}
 if(dirty()&&!confirm("Cambiar de sesión descartará las series no guardadas. ¿Continuar?")){workout.value=String(selected);return}
 stopMeasure(true);form.insertBefore(timer,exercises);timedHost.replaceChildren();selected=Number(workout.value);restOverrides.clear();rpe.value="";tolerance.value="";note.value="";sessionFeedback.open=false;sessionFeedbackSummary.textContent="¿Cómo toleraste la sesión? (opcional)";sessionSummary.textContent="Esfuerzo global (opcional)";sessionOptions.open=false;message.textContent="";resetTimer();renderExercises();decorate();
 };
 decorate();
 return Object.freeze({validate,lock,dirty,getFeedback,dispose:()=>{stopInterval();stopMeasure(true);if(audio){try{audio.close().catch(()=>{})}catch{}}}});
}
window.VitalMotionWorkout=Object.freeze({mount,latestReference,validValues,restDecision,prescribedRest,safeVideo,extraRemovalState,validTimed,countdownState,durationTargetState,timerVisualState,expandExercises,sideName});
})();