/* Original educational movement sketches for the four pilot exercises.
   External demonstrations open only on explicit user action. */
(function(){
"use strict";
const E=(t,s,c)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=s;if(c)e.className=c;return e};
const normalize=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
const library={
 hip:{names:["hip thrust","hip thrust con barra","hip thrust barra"],equipment:"Banco y barra",pattern:"Extensión de cadera",muscles:"Glúteo mayor; asistencia de isquiotibiales y aductores",cues:["Apoya la parte superior de la espalda en un banco estable y protege el contacto de la barra con la pelvis.","Empuja con los pies y extiende la cadera sin compensar con hiperextensión lumbar.","Desciende de forma controlada manteniendo la pelvis estable."],url:"https://www.muscleandstrength.com/exercises/barbell-hip-thrust",provider:"Muscle & Strength",labels:["Posición inferior","Extensión de cadera"],poses:[
 {head:[34,49],torso:[[49,61],[86,96]],legs:[[[86,96],[127,76],[132,132],[146,132]]],arms:[[[49,61],[68,83],[86,91]]],equipment:"<path d='M9 66H56V75H9Z M14 75V137 M51 75V137'/><circle cx='86' cy='94' r='13'/><circle cx='86' cy='94' r='3'/>",highlight:[[75,87],[90,96]]},
 {head:[32,49],torso:[[47,64],[92,67]],legs:[[[92,67],[131,69],[132,132],[146,132]]],arms:[[[47,64],[68,72],[91,64]]],equipment:"<path d='M9 66H56V75H9Z M14 75V137 M51 75V137'/><circle cx='92' cy='65' r='13'/><circle cx='92' cy='65' r='3'/>",highlight:[[78,66],[94,67]]}
 ]},
 smith:{names:["sentadilla smith","sentadilla en smith","sentadilla en maquina smith"],equipment:"Máquina Smith",pattern:"Flexión y extensión de cadera y rodilla",muscles:"Cuádriceps y glúteos",cues:["Ajusta los seguros y comprueba la trayectoria de la barra con carga ligera.","Mantén los pies estables y permite que las rodillas sigan la dirección de los pies.","Desciende hasta el rango indicado y vuelve a subir con control; evita rebotes."],url:"https://www.muscleandstrength.com/exercises/smith-machine-squat.html",provider:"Muscle & Strength",labels:["De pie","Descenso controlado"],poses:[
 {head:[84,21],torso:[[82,38],[85,82]],legs:[[[85,82],[88,107],[91,132],[107,132]],[[85,82],[77,107],[78,132],[94,132]]],arms:[[[82,38],[62,51],[73,40]]],equipment:"<path d='M43 9V138 M115 9V138 M34 138H125 M40 39H119'/><circle cx='115' cy='39' r='8'/>",highlight:[[85,83],[88,105]]},
 {head:[86,44],torso:[[83,61],[65,101]],legs:[[[65,101],[109,105],[91,132],[107,132]],[[65,101],[100,108],[79,132],[94,132]]],arms:[[[83,61],[61,72],[74,61]]],equipment:"<path d='M43 9V138 M115 9V138 M34 138H125 M40 62H119'/><circle cx='115' cy='62' r='8'/>",highlight:[[65,101],[105,105]]}
 ]},
 pulldown:{names:["jalon neutro","jalon agarre neutro","jalon al pecho agarre neutro"],equipment:"Polea alta, agarre neutro",pattern:"Tracción vertical",muscles:"Dorsal ancho, flexores del codo y musculatura escapular",cues:["Ajusta el soporte de muslos y toma las asas con las palmas enfrentadas.","Lleva los codos hacia abajo acercando el agarre al pecho, sin balancear el tronco.","Permite una subida controlada de los brazos dentro del rango tolerado."],url:"https://www.catalystathletics.com/exercise/861/Neutral-Grip-Lat-Pulldown/",provider:"Catalyst Athletics",labels:["Brazos elevados","Tracción hacia el pecho"],poses:[
 {head:[80,49],torso:[[80,66],[80,106]],legs:[[[80,106],[57,111],[57,132],[45,132]],[[80,106],[103,111],[103,132],[115,132]]],arms:[[[80,66],[64,47],[73,23]],[[80,66],[96,47],[87,23]]],equipment:"<path d='M28 138V9H80V22 M65 23H95 M65 110H95V116H65Z M80 116V138 M45 100H115'/>",highlight:[[75,75],[77,96]]},
 {head:[80,49],torso:[[80,66],[80,106]],legs:[[[80,106],[57,111],[57,132],[45,132]],[[80,106],[103,111],[103,132],[115,132]]],arms:[[[80,66],[59,91],[72,65]],[[80,66],[101,91],[88,65]]],equipment:"<path d='M28 138V9H80V64 M65 64H95 M65 110H95V116H65Z M80 116V138 M45 100H115'/>",highlight:[[70,71],[76,96]]}
 ]},
 incline:{names:["press inclinado","press inclinado con mancuernas","press inclinado mancuernas"],equipment:"Banco inclinado y mancuernas",pattern:"Empuje inclinado",muscles:"Pectoral mayor (porción clavicular), deltoides anterior y tríceps",cues:["Ajusta el banco, apoya los pies y mantén una posición estable de la espalda.","Desciende las mancuernas de forma controlada en un rango tolerado por el hombro.","Empuja con las muñecas alineadas con los antebrazos; evita arquear en exceso la zona lumbar."],url:"https://www.muscleandstrength.com/exercises/incline-dumbbell-bench-press.html",provider:"Muscle & Strength",labels:["Descenso","Empuje"],poses:[
 {head:[43,37],torso:[[55,51],[88,92]],legs:[[[88,92],[121,106],[112,132],[128,132]]],arms:[[[55,51],[72,76],[79,48]],[[55,51],[44,70],[50,42]]],equipment:"<path d='M32 40L82 101L102 94 M81 101V137 M38 137H110 M70 48H88 M70 42V54 M88 42V54 M41 42H59 M41 36V48 M59 36V48'/>",highlight:[[56,51],[66,64]]},
 {head:[43,37],torso:[[55,51],[88,92]],legs:[[[88,92],[121,106],[112,132],[128,132]]],arms:[[[55,51],[74,34],[86,13]],[[55,51],[58,31],[70,12]]],equipment:"<path d='M32 40L82 101L102 94 M81 101V137 M38 137H110 M77 13H95 M77 7V19 M95 7V19 M61 12H79 M61 6V18 M79 6V18'/>",highlight:[[56,51],[69,40]]}
 ]}
};
function guideFor(ex){
 const n=normalize(ex.name);
 for(const [k,g] of Object.entries(library)){
 if(!g.names.includes(n))continue;
 if(k==="incline"&&n==="press inclinado"&&ex.load_basis!=="por_mancuerna")return null;
 return g;
 }
 return null;
}
function sketch(p){
 const path=pts=>pts.map((q,i)=>(i?"L":"M")+q.join(" ")).join(" ");
 const limb=(pts,color,width)=>'<path d="'+path(pts)+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 const joint=pts=>pts.slice(1,-1).map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="#A8BBCD"/>').join("");
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 145" aria-hidden="true" focusable="false"><path d="M7 138H153" stroke="#435770" stroke-width="1"/><g fill="none" stroke="#58728F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">'+p.equipment+'</g>'+p.legs.map(l=>limb(l,"#D5E2EF",8)).join("")+limb(p.torso,"#D5E2EF",13)+p.arms.map(l=>limb(l,"#D5E2EF",6)).join("")+'<circle cx="'+p.head[0]+'" cy="'+p.head[1]+'" r="9" fill="#D5E2EF"/>'+limb(p.highlight,"#40E9E0",8)+p.legs.map(joint).join("")+p.arms.map(joint).join("")+'</svg>';
}
function mount(ex){
 const guide=guideFor(ex),section=E("section",undefined,"vm641-guide");
 if(!guide){section.append(E("small","Guía del ejercicio"),E("p","Referencia visual pendiente de asignar por el profesional.","muted"));return section}
 const header=E("div",undefined,"vm641-guide-title");header.append(E("small","Guía de movimiento"),E("span",guide.equipment,"vm641-equipment"));section.append(header);
 const grid=E("div",undefined,"vm641-poses");
 guide.poses.forEach((p,i)=>{const figure=E("figure");const visual=E("div",undefined,"vm641-sketch");visual.innerHTML=sketch(p);figure.append(visual,E("figcaption",guide.labels[i]));grid.append(figure)});section.append(grid,E("small","Esquema orientativo · no representa un rango obligatorio."));
 const details=E("details",undefined,"vm641-technique");details.append(E("summary","Técnica y músculos implicados"));
 details.append(E("p",guide.pattern),E("small",guide.muscles));const ul=E("ul");guide.cues.forEach(c=>ul.append(E("li",c)));details.append(ul,E("small","Sigue el rango y las indicaciones de tu profesional. Si aparece dolor nuevo o creciente, interrumpe el ejercicio y consulta."));
 section.append(details);
 const link=E("a","Ver demostración en vídeo ↗","vm641-video");link.href=guide.url;link.target="_blank";link.rel="noopener noreferrer";section.append(link,E("small","Fuente externa: "+guide.provider+" · se abre en otra pestaña."));
 return section;
}
window.VitalMotionExerciseGuide=Object.freeze({guideFor,mount});
})();