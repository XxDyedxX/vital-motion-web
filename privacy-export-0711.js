/* Vital Motion — encrypted demo data export. No account credentials or database restore. */
(function(){
"use strict";
const E=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true}),iterations=600000;
function validate(data){
 if(!data||data.schema!=="vital-motion-demo-export-v1"||!Array.isArray(data.programs)||!Array.isArray(data.sessions)||!Array.isArray(data.series)||!data.programs.length)throw Error("Formato no reconocido");
 const ids=rows=>new Set(rows.map(r=>r.id));
 const p=ids(data.programs),s=ids(data.sessions);
 if(p.size!==data.programs.length||s.size!==data.sessions.length||data.programs.some(x=>x.plan?.demo!==true)||data.sessions.some(x=>!p.has(x.program_id))||data.series.some(x=>!s.has(x.session_id)))throw Error("Referencias incompletas");
 return {programs:p.size,sessions:s.size,series:data.series.length};
}
const b64=bytes=>{let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derive(pass,salt){const material=await crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
const aad=enc.encode("vital-motion-encrypted-export-v1");
async function encrypt(data,pass){validate(data);const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await derive(pass,salt),cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},key,enc.encode(JSON.stringify(data)));return {schema:"vital-motion-encrypted-export-v1",kdf:"PBKDF2-SHA256",iterations,cipher:"AES-256-GCM",salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(cipher))}}
async function decrypt(file,pass){if(file?.schema!=="vital-motion-encrypted-export-v1"||file.kdf!=="PBKDF2-SHA256"||file.iterations!==iterations||file.cipher!=="AES-256-GCM")throw Error("Formato de archivo no válido");const salt=unb64(file.salt),iv=unb64(file.iv);if(salt.length!==16||iv.length!==12)throw Error("Archivo inválido");const key=await derive(pass,salt),bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:aad},key,unb64(file.data));const data=JSON.parse(dec.decode(bytes));validate(data);return data}
function mount({root,fetchRecords,isCurrent}){
 const panel=E("details"),summary=E("summary","Privacidad y exportación de datos de prueba");panel.className="vm071-export";panel.append(summary,E("p","Exporta los registros guardados de este vínculo de prueba. No incluye usuarios de Auth, contraseñas ni configuración del servidor. No es un respaldo completo ni restaura datos."));
 const pass=E("input"),confirmPass=E("input"),file=E("input"),status=E("p"),save=E("button","1. Preparar archivo cifrado"),verify=E("button","Verificar archivo local");
 for(const [x,label] of [[pass,"Frase de cifrado (mín. 16 caracteres)"],[confirmPass,"Repite la frase para exportar"]]){x.type="password";x.autocomplete="new-password";x.placeholder=label;x.setAttribute("aria-label",label)}
 file.type="file";file.accept=".json,application/json";file.setAttribute("aria-label","Archivo cifrado de Vital Motion");
 status.setAttribute("role","status");status.setAttribute("aria-live","polite");save.type=verify.type="button";
 const ready=E("div"),download=E("a","2. Descargar archivo cifrado"),fallback=E("details"),cipherText=E("textarea"),selectText=E("button","Seleccionar texto cifrado");
 ready.hidden=true;ready.className="vm0711-ready";download.className="vm0711-download";download.setAttribute("role","link");
 fallback.append(E("summary","Si el navegador no descarga el archivo"),E("p","Selecciona y copia únicamente este texto cifrado. Guárdalo en un archivo de texto con extensión .json. No contiene la frase de cifrado."),cipherText,selectText);
 cipherText.readOnly=true;cipherText.rows=3;cipherText.setAttribute("aria-label","Contenido cifrado");selectText.type="button";selectText.onclick=()=>{cipherText.focus();cipherText.select()};
 ready.append(download,E("small","El archivo está preparado. Pulsa el enlace para descargarlo; comprueba tu carpeta de Descargas."),fallback);
 panel.append(pass,confirmPass,save,status,ready,E("small","Guarda la frase por separado. Sin ella no se puede abrir el archivo. No la compartas por chat."),E("hr"),file,verify);
 let objectUrl=null,disposed=false;
 function current(){return !disposed&&panel.isConnected&&isCurrent()}
 function release(){if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null}download.removeAttribute("href");download.removeAttribute("download");ready.hidden=true;fallback.open=false;cipherText.value=""}
 function dispose(){disposed=true;release();pass.value=confirmPass.value=file.value=""}
 function busy(v){save.disabled=verify.disabled=v}
 download.addEventListener("click",ev=>{if(!current()||!objectUrl){ev.preventDefault();return}status.textContent="Descarga solicitada. Si no aparece, utiliza la alternativa de texto cifrado."});
 save.onclick=async()=>{
  if(!current())return;
  const secret=pass.value;if(secret.length<16||secret!==confirmPass.value){status.textContent="La frase debe tener al menos 16 caracteres y coincidir en ambos campos.";return}
  if(!window.isSecureContext||!window.crypto?.subtle){status.textContent="Cifrado no disponible: abre Vital Motion mediante HTTPS en un navegador actualizado.";return}
  release();busy(true);let stage="consulta";
  try{
   status.textContent="1/3 · Consultando registros autorizados…";const data=await fetchRecords();if(!current())return;
   stage="validación";const counts=validate(data);status.textContent="2/3 · Cifrando y verificando el archivo…";
   stage="cifrado";const encrypted=await encrypt(data,secret);const checked=await decrypt(encrypted,secret);if(JSON.stringify(checked)!==JSON.stringify(data))throw Error("Round trip mismatch");if(!current())return;
   stage="preparación";const serialized=JSON.stringify(encrypted);cipherText.value=serialized;download.download="vital-motion-demo-"+new Date().toISOString().slice(0,10)+".json";
   try{objectUrl=URL.createObjectURL(new Blob([serialized],{type:"application/json"}));download.href=objectUrl;download.hidden=false}catch{download.hidden=true;fallback.open=true}
   ready.hidden=false;status.textContent="3/3 · Archivo cifrado verificado: "+counts.programs+" programas, "+counts.sessions+" sesiones y "+counts.series+" series. "+(objectUrl?"Pulsa Descargar archivo cifrado.":"Enlace no disponible; utiliza el texto cifrado.");
  }catch(e){if(current()){release();const http=Number.isInteger(e?.status)?" (HTTP "+e.status+")":"";status.textContent=({consulta:"No se pudieron consultar los registros"+http+". Actualiza la sesión e inténtalo nuevamente.",validación:"La respuesta del servidor no contiene una exportación completa.",cifrado:"No se pudo cifrar o verificar el archivo en este navegador.",preparación:"No se pudo preparar el archivo local."})[stage]||"Error de exportación."}}finally{pass.value=confirmPass.value="";busy(false)}
 };
 verify.onclick=async()=>{if(!current())return;const secret=pass.value,f=file.files?.[0];if(!f||!secret||f.size>25000000){status.textContent="Selecciona un archivo de hasta 25 MB e introduce su frase en el primer campo.";return}busy(true);try{status.textContent="Verificando archivo local…";const data=await decrypt(JSON.parse(await f.text()),secret);const c=validate(data);if(current())status.textContent="Archivo íntegro y legible: "+c.programs+" programas, "+c.sessions+" sesiones, "+c.series+" series. No se ha importado nada."}catch{if(current())status.textContent="No se pudo verificar: frase incorrecta, archivo dañado o formato no válido."}finally{pass.value=confirmPass.value="";file.value="";busy(false)}};
 root.append(panel);return {dispose};
}
window.VitalMotionExport=Object.freeze({mount,validate,encrypt,decrypt});
})();