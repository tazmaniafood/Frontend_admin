/* Mensajes: cotizaciones de catering y preguntas del chat. Llegan de la tienda y se quedan arriba
   hasta que alguien toca "Ya respondí". */
(()=>{
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const h=n=>Date.now()-n*36e5,dia=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
let m=PF.VIVO?null:[
  {id:3,tipo:'catering',nombre:'Paola R.',tel:'(408) 555-0112',creado:h(0.4),atendido:false,datos:{evento:'Cumpleaños',personas:40,fecha:dia(18),ciudad:'San José',nota:'Hay dos vegetarianos',idioma:'es'}},
  {id:2,tipo:'pregunta',nombre:'',tel:'(669) 555-0170',creado:h(2),atendido:false,datos:{pregunta:'¿Llevan a Milpitas?',idioma:'es'}},
  {id:1,tipo:'catering',nombre:'Mark T.',tel:'(650) 555-0199',creado:h(30),atendido:true,datos:{evento:'Oficina',personas:25,fecha:dia(6),ciudad:'Santa Clara',nota:'',idioma:'en'}}];
const fecha=f=>{const d=new Date(f+'T12:00');return isNaN(d)?f:d.toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long'})};
function carta(x){
  const c=x.tipo==='catering',d=x.datos,n=String(x.tel).replace(/[^\d+]/g,'');
  return `<li class="carta${x.atendido?' ya':''}">
    <p class="carta__de"><b>${c?'Catering':'Pregunta'}</b><small>${PF.hace(x.creado)}${d.idioma==='en'?' · escribe en inglés':''}</small></p>
    ${c?`<h2>${esc(d.evento)} para ${esc(d.personas)}</h2><p>${esc(fecha(d.fecha))}, en ${esc(d.ciudad)}</p>${d.nota?`<p class="ojo">${esc(d.nota)}</p>`:''}`:`<h2>${esc(d.pregunta)}</h2>`}
    <p class="carta__quien">${x.nombre?`<b>${esc(x.nombre)}</b> `:''}<a href="tel:${esc(n)}">${esc(x.tel)}</a></p>
    <div class="carta__acc"><a class="btn btn--primario btn--chico" href="sms:${esc(n)}">Responder</a><button class="b-cancela" type="button" data-id="${x.id}">${x.atendido?'Volver a pendientes':'Ya respondí'}</button></div>
  </li>`;
}
function pintar(){
  if(!m)return;
  const g=(t,l)=>l.length?`<section class="grupo"><h2>${t}</h2><ol class="cartas">${l.map(carta).join('')}</ol></section>`:'';
  document.getElementById('lista').innerHTML=g('Por responder',m.filter(x=>!x.atendido))+g('Respondidos',m.filter(x=>x.atendido))||'<p class="empty">No hay mensajes. Aquí llegan las cotizaciones de catering y las preguntas del chat.</p>';
}
async function traer(){if(PF.VIVO)try{m=await PF.api('/mensajes');pintar()}catch(e){if(!m)document.getElementById('lista').innerHTML='<p class="empty">No se pudieron traer los mensajes. Se vuelve a intentar solo.</p>'}}
document.getElementById('lista').addEventListener('click',async e=>{
  const b=e.target.closest('[data-id]');if(!b)return;const x=m.find(y=>y.id===+b.dataset.id);x.atendido=!x.atendido;pintar();
  if(PF.VIVO)try{await PF.api('/mensajes/'+x.id,{method:'PATCH',body:JSON.stringify({atendido:x.atendido})});PF.pendientes()}catch(e){x.atendido=!x.atendido;pintar();PF.aviso('No se guardó. Revisa la conexión.')}
});
pintar();traer();setInterval(()=>{if(!document.hidden)traer()},20000);
})();
