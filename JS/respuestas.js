/* Respuestas: lo que espera que una persona conteste. A un lado lo que el chat no pudo resolver
   (la pregunta, el resumen de lo que se habló y a dónde contestar); al otro, las cotizaciones de
   catering. Se quedan arriba hasta que alguien toca "Ya respondí". */
(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const h=n=>Date.now()-n*36e5,dia=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
let m=PF.VIVO?null:[
  {id:4,tipo:'pregunta',nombre:'',tel:'',creado:h(0.2),atendido:false,datos:{pregunta:'¿La masa de la pizza tiene leche?',resumen:'Quiero una hawaiana medium\nSoy alérgica a la leche\nLleva en el pedido: 1x Pizza Hawaiana',correo:'ana@ejemplo.com',idioma:'es'}},
  {id:3,tipo:'catering',nombre:'Paola R.',tel:'(408) 555-0112',creado:h(0.4),atendido:false,datos:{evento:'Cumpleaños',personas:40,fecha:dia(18),ciudad:'San José',nota:'Hay dos vegetarianos',idioma:'es'}},
  {id:2,tipo:'pregunta',nombre:'',tel:'(669) 555-0170',creado:h(2),atendido:false,datos:{pregunta:'¿Llevan a Milpitas?',resumen:'Hola\n¿Llevan a domicilio?',idioma:'es'}},
  {id:1,tipo:'catering',nombre:'Mark T.',tel:'(650) 555-0199',creado:h(30),atendido:true,datos:{evento:'Oficina',personas:25,fecha:dia(6),ciudad:'Santa Clara',nota:'',idioma:'en'}}];
const fecha=f=>{const d=new Date(f+'T12:00');return isNaN(d)?f:d.toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long'})};
function carta(x){
  const c=x.tipo==='catering',d=x.datos,n=String(x.tel||'').replace(/[^\d+]/g,''),mail=d.correo||'',asunto=encodeURIComponent(d.idioma==='en'?"Your question to Pa'l Filo":"Tu pregunta a Pa'l Filo");
  const dijo=String(d.resumen||'').split('\n').filter(t=>t.trim()&&t.trim()!==String(d.pregunta||'').trim());
  return `<li class="carta${x.atendido?' ya':''}">
    <p class="carta__de"><small>${PF.hace(x.creado)}</small>${d.idioma==='en'?'<small>Escribe en inglés</small>':''}</p>
    ${c?`<h3>${esc(d.evento)} para ${esc(d.personas)}</h3><p>${esc(fecha(d.fecha))}, en ${esc(d.ciudad)}</p>${d.nota?`<p class="ojo">${esc(d.nota)}</p>`:''}`:`<h3>${esc(d.pregunta)}</h3>${dijo.length?`<div class="carta__res"><b>Antes escribió</b><ul>${dijo.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}`}
    <p class="carta__quien">${x.nombre?`<b>${esc(x.nombre)}</b>`:''}${n?`<a href="tel:${esc(n)}">${esc(x.tel)}</a>`:''}${mail?`<a href="mailto:${esc(mail)}?subject=${asunto}">${esc(mail)}</a>`:''}</p>
    <div class="carta__acc">${n?`<a class="btn btn--primario btn--chico" href="sms:${esc(n)}">Mensaje</a>`:''}${mail?`<a class="btn btn--primario btn--chico" href="mailto:${esc(mail)}?subject=${asunto}">Correo</a>`:''}<button class="b-cancela" type="button" data-id="${x.id}">${x.atendido?'Volver a pendientes':'Ya respondí'}</button></div>
  </li>`;
}
let abiertos={}; /* los "Respondidos" que están desplegados, para que no se cierren al refrescar */
function lado(tipo,titulo,vacio){
  const t=m.filter(x=>x.tipo===tipo),pend=t.filter(x=>!x.atendido),ya=t.filter(x=>x.atendido);
  return `<section class="resp"><h2>${titulo}<b class="n">${pend.length}</b></h2>
    ${pend.length?`<ol class="cartas">${pend.map(carta).join('')}</ol>`:`<p class="empty">${vacio}</p>`}
    ${ya.length?`<details data-t="${tipo}"${abiertos[tipo]?' open':''}><summary>Respondidos (${ya.length})</summary><ol class="cartas">${ya.map(carta).join('')}</ol></details>`:''}</section>`;
}
const caja=document.getElementById('lista');
function pintar(){if(m)caja.innerHTML=lado('pregunta','El chat no pudo resolver','Nada pendiente del chat')+lado('catering','Cotizaciones de catering','No hay cotizaciones por responder')}
async function traer(){if(PF.VIVO)try{m=await PF.api('/mensajes');pintar()}catch(e){if(!m)caja.innerHTML='<p class="empty">No se pudieron traer. Se vuelve a intentar solo.</p>'}}
caja.addEventListener('toggle',e=>{if(e.target.dataset?.t)abiertos[e.target.dataset.t]=e.target.open},true);
caja.addEventListener('click',async e=>{
  const b=e.target.closest('[data-id]');if(!b)return;const x=m.find(y=>y.id===+b.dataset.id);x.atendido=!x.atendido;pintar();
  if(PF.VIVO)try{await PF.api('/mensajes/'+x.id,{method:'PATCH',body:JSON.stringify({atendido:x.atendido})});PF.respuestas()}catch(e){x.atendido=!x.atendido;pintar();PF.aviso('No se guardó. Revisa la conexión.')}
});
pintar();traer();setInterval(()=>{if(!document.hidden)traer()},20000);
})();
