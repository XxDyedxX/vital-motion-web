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
 ]},
 plank:{names:["plancha frontal","plancha","plank","plancha sobre antebrazos","plancha frontal sobre antebrazos"],equipment:"Colchoneta · antebrazos",pattern:"Estabilización isométrica del tronco (anti-extensión)",muscles:"Musculatura abdominal, glúteos y estabilizadores escapulares",cues:["Apoya los antebrazos con los codos aproximadamente debajo de los hombros y los pies sobre las puntas.","Eleva la pelvis y mantén cabeza, tronco y piernas aproximadamente alineados, sin forzar la zona lumbar.","Respira con normalidad. Termina la serie si pierdes la posición, aparece dolor o no puedes mantener la técnica."],labels:["Preparación con rodillas apoyadas","Posición de trabajo"],poses:[
 {head:[31,64],torso:[[46,77],[92,93]],legs:[[[92,93],[115,132],[141,132]]],arms:[[[46,77],[47,132],[21,132]]],equipment:"<path d='M9 136H151' stroke-width='5'/>",highlight:[[61,83],[89,93]]},
 {head:[29,56],torso:[[45,70],[93,89]],legs:[[[93,89],[120,111],[146,132]]],arms:[[[45,70],[45,132],[19,132]]],equipment:"<path d='M9 136H151' stroke-width='5'/>",highlight:[[60,76],[90,88]]}
 ]},
 wall:{names:["wall sit","sentadilla isometrica en pared","sentadilla isometrica contra pared","sentadilla en pared"],equipment:"Pared firme · suelo estable",pattern:"Isométrico de extensores de rodilla y cadera",muscles:"Cuádriceps y glúteos",cues:["Apoya la espalda en una pared firme y coloca los pies por delante, separados cómodamente.","Desliza el cuerpo hasta la flexión de rodillas prescrita y tolerada. Mantén los pies apoyados y las rodillas orientadas en la dirección de los pies.","Respira normalmente y conserva el ángulo de trabajo. Finaliza si aparece dolor nuevo o pierdes el control; vuelve de forma segura a la posición inicial."],labels:["Preparación","Posición isométrica (ángulo orientativo)"],poses:[
 {head:[37,22],torso:[[31,40],[32,83]],legs:[[[32,83],[50,106],[67,132],[85,132]],[[32,83],[43,108],[56,132],[72,132]]],arms:[[[31,40],[41,66],[49,87]]],equipment:"<path d='M20 7V138 M13 15L20 8 M13 32L20 25 M13 49L20 42 M13 66L20 59 M13 83L20 76 M13 100L20 93 M13 117L20 110 M13 134L20 127'/>",highlight:[[35,86],[49,104]]},
 {head:[37,42],torso:[[31,59],[31,91]],legs:[[[31,91],[84,94],[84,132],[101,132]],[[31,91],[77,98],[75,132],[92,132]]],arms:[[[31,59],[53,74],[70,75]]],equipment:"<path d='M20 7V138 M13 15L20 8 M13 32L20 25 M13 49L20 42 M13 66L20 59 M13 83L20 76 M13 100L20 93 M13 117L20 110 M13 134L20 127'/>",highlight:[[37,91],[78,94]]}
 ]}
,
 sideplank:{names:["plancha lateral","side plank","plancha lateral sobre antebrazo"],equipment:"Colchoneta · antebrazo",pattern:"Estabilización lateral del tronco",muscles:"Oblicuos, cuadrado lumbar, glúteos y estabilizadores del hombro",cues:["Colócate sobre el lado asignado, con el codo de apoyo debajo del hombro.","Eleva la pelvis manteniendo el tronco y las piernas alineados; utiliza la variante prescrita.","Respira normalmente y detén la serie si pierdes la posición o aparece dolor."],labels:["Preparación","Posición de trabajo"],poses:[
 {head:[28,76],torso:[[45,91],[91,125]],legs:[[[91,125],[119,132],[146,132]]],arms:[[[45,91],[45,131],[21,131]],[[45,91],[68,104],[91,125]]],equipment:"<path d='M9 136H151' stroke-width='5'/>",highlight:[[58,101],[83,119]]},
 {head:[28,43],torso:[[45,60],[94,96]],legs:[[[94,96],[120,115],[147,132]]],arms:[[[45,60],[45,132],[20,132]],[[45,60],[63,78],[91,96]]],equipment:"<path d='M9 136H151' stroke-width='5'/>",highlight:[[59,70],[87,92]]}
 ]},
 legpress:{names:["prensa unilateral","prensa de piernas unilateral","prensa a una pierna"],equipment:"Prensa de piernas · modelo orientativo",pattern:"Extensión de rodilla y cadera unilateral",muscles:"Cuádriceps y glúteos",cues:["Ajusta el asiento, apoya la espalda y coloca el pie de la extremidad asignada sobre la plataforma.","Desciende dentro del rango indicado sin perder el apoyo de pelvis; controla la dirección de la rodilla.","Empuja de forma controlada, sin bloquear bruscamente la rodilla. Mantén el otro pie en una posición segura según el equipo."],labels:["Descenso","Empuje"],poses:[
 {head:[34,57],torso:[[46,73],[75,111]],legs:[[[75,111],[88,65],[124,81],[130,65]],[[75,111],[88,125],[105,132]]],arms:[[[46,73],[64,94],[78,108]]],equipment:"<path d='M24 50L76 120L104 120 M76 120V138 M108 101L147 45 M100 138H150'/>",highlight:[[78,101],[88,69]]},
 {head:[34,57],torso:[[46,73],[75,111]],legs:[[[75,111],[102,79],[137,57],[144,43]],[[75,111],[88,125],[105,132]]],arms:[[[46,73],[64,94],[78,108]]],equipment:"<path d='M24 50L76 120L104 120 M76 120V138 M121 90L157 34 M100 138H150'/>",highlight:[[80,105],[99,82]]}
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
 const details=E("details",undefined,"vm641-technique");details.append(E("summary","Técnica y músculos implicados"));if(guide===library.plank||guide===library.wall)details.open=true;
 details.append(E("p",guide.pattern),E("small",guide.muscles));const ul=E("ul");guide.cues.forEach(c=>ul.append(E("li",c)));details.append(ul,E("small","Sigue el rango y las indicaciones de tu profesional. Si aparece dolor nuevo o creciente, interrumpe el ejercicio y consulta."));
 section.append(details);
 if(guide.url){const link=E("a","Ver demostración en vídeo ↗","vm641-video");link.href=guide.url;link.target="_blank";link.rel="noopener noreferrer";section.append(link,E("small","Fuente externa: "+guide.provider+" · se abre en otra pestaña."))}else section.append(E("small","Ilustraciones originales de referencia. Puedes consultar un vídeo si tu profesional lo ha asignado."));
 return section;
}
window.VitalMotionExerciseGuide=Object.freeze({guideFor,mount});
})();