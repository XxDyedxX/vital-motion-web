"use strict";
const VM_AUTH_BASE="https://pjpnycovirmqxshmbqdv.supabase.co",VM_PUBLIC_KEY="sb_publishable_PM_VyDoyCyIPE0I2VNQL7g_cSb-dIKB";
(function(){
const q=s=>document.querySelector(s);
const email=q("#recoveryEmail"),code=q("#recoveryCode"),password=q("#newPassword"),again=q("#confirmPassword"),send=q("#sendCode"),reset=q("#resetPassword"),status=q("#recoveryStatus");
const generic="Si existe una cuenta con ese correo, recibirás un código temporal. Revisa también Spam.";
let busy=false,nextSend=0,timer=null,finished=false;
function setStatus(s){status.textContent=s}
function refresh(){const remaining=Math.max(0,Math.ceil((nextSend-Date.now())/1000));send.disabled=busy||finished||remaining>0;reset.disabled=busy||finished;email.disabled=code.disabled=password.disabled=again.disabled=busy||finished;send.textContent=remaining>0?"Solicitar código ("+remaining+" s)":"Solicitar código"}
function cooldown(){nextSend=Date.now()+60000;clearInterval(timer);timer=setInterval(()=>{refresh();if(Date.now()>=nextSend){clearInterval(timer);timer=null}},1000);refresh()}
function clean(){code.value=password.value=again.value=""}
async function api(path,method,body,token){
 const headers={apikey:VM_PUBLIC_KEY,"Content-Type":"application/json"};if(token)headers.Authorization="Bearer "+token;
 const response=await fetch(VM_AUTH_BASE+"/auth/v1/"+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
 if(!response.ok){const e=new Error("Auth request failed");e.status=response.status;throw e}
 const raw=await response.text();return raw?JSON.parse(raw):null
}
function validEmail(){return email.value.trim()!==""&&email.checkValidity()}
function validPassword(value,confirmation){return value===confirmation&&Array.from(value).length>=16&&new TextEncoder().encode(value).length<=72}
send.addEventListener("click",async()=>{
 if(busy||finished||Date.now()<nextSend)return;
 if(!validEmail()){setStatus("Introduce un correo electrónico válido.");email.focus();return}
 busy=true;refresh();code.value="";setStatus("Solicitando código…");
 try{await api("recover","POST",{email:email.value.trim()});setStatus(generic)}
 catch(e){setStatus(e.status?generic:"No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo.")}
 finally{busy=false;cooldown()}
});
q("#recoveryForm").addEventListener("submit",async ev=>{
 ev.preventDefault();if(busy||finished)return;
 if(!validEmail()){setStatus("Introduce un correo electrónico válido.");return}
 const otp=code.value.trim(),newPassword=password.value;
 if(!/^\d{6,10}$/.test(otp)){setStatus("Introduce el código numérico del correo.");return}
 if(!validPassword(newPassword,again.value)){setStatus("Las contraseñas deben coincidir, tener al menos 16 caracteres y no superar 72 bytes.");return}
 busy=true;refresh();let access=null,changed=false,stage="verify",revoked=false;
 setStatus("Verificando código…");
 try{
  const result=await api("verify","POST",{email:email.value.trim(),token:otp,type:"recovery"});
  if(typeof result?.access_token!=="string"||!result.access_token)throw Error("No recovery session");
  access=result.access_token;stage="update";setStatus("Actualizando contraseña…");
  await api("user","PUT",{password:newPassword},access);changed=true;
  stage="logout";setStatus("Cerrando sesiones…");
  await api("logout?scope=global","POST",undefined,access);revoked=true;
 }catch(e){
  if(stage==="verify")setStatus("No se pudo verificar el código. Puede ser incorrecto, haber caducado o haberse utilizado. Solicita otro si es necesario.");
  else if(stage==="update")setStatus("No se pudo confirmar el cambio de contraseña. Si el código fue consumido, solicita otro. Si persiste, contacta al administrador.");
  else setStatus("Contraseña actualizada, pero no se pudo confirmar el cierre de todas las sesiones. Contacta al administrador si sospechas acceso no autorizado.");
 }finally{
  if(access&&!changed){try{await api("logout?scope=local","POST",undefined,access)}catch{}}
  access=null;clean();busy=false;
  if(changed){finished=true;clearInterval(timer);timer=null;if(revoked)setStatus("Contraseña actualizada. Se solicitó el cierre global de sesiones. Inicia sesión de nuevo con tu nueva contraseña.")}
  refresh()
 }
});
window.addEventListener("pagehide",()=>{clean();clearInterval(timer);timer=null});
refresh();
})();