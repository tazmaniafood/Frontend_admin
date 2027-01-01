/* Cocina: 3 tableros (Nuevos → Preparación → Listos). Todo se hace con un solo botón por pedido:
   - "Preparar" pasa el pedido nuevo a Preparación; "Listo" lo manda a Entregas.
   - Cada cambio deja un aviso con "Deshacer" por si se tocó el que no era.
   En el servidor Preparación se llama cocina1; cocina2 es de cuando había dos cocineros y se ve igual. */
(()=>{
let d=PF.load();
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const boton=(o,a,cls,txt,lab)=>`<button class="${cls}" type="button" data-a="${a}" aria-label="${lab} #${o.id}">${txt}</button>`;
function acciones(o){
  if(o.estado==='nuevo')return boton(o,'cocina1','b-coc prep','Preparar','Empezar a preparar el pedido')+boton(o,'cancelado','b-cancela','Cancelar pedido','Cancelar el pedido');
  if(o.estado==='listo')return '';
  return boton(o,'listo','b-coc listo','✓ Listo','Marcar listo el pedido')+boton(o,'cancelado','b-cancela','Cancelar pedido','Cancelar el pedido');
}
function ticket(o){
  const tarde=o.estado!=='listo'&&PF.minutos(o.creado)>=15;
  return `<article class="ticket${tarde?' tarde':''}" data-id="${o.id}">
    <header><b>#${o.id}</b><span class="t">${PF.hace(o.creado)}</span><span class="para">${o.tipo==='llevar'?'Para llevar':'A domicilio'} · ${esc(o.cliente)}</span></header>
    <ul>${o.items.map(i=>`<li><b>${esc(i.q)}×</b> ${esc(i.n)}${i.d?`<small>${esc(i.d)}</small>`:''}</li>`).join('')}</ul>
    ${o.nota?`<p class="ojo"><b>Ojo:</b> ${esc(o.nota)}</p>`:''}
    ${acciones(o)}
  </article>`;
}
const VACIO={nuevo:'No hay pedidos nuevos',cocina1:'Nada en preparación',listo:'Nada listo todavía'};
function pintar(){
  document.querySelectorAll('.col').forEach(c=>{
    const e=c.dataset.estado,lista=d.filter(o=>(o.estado==='cocina2'?'cocina1':o.estado)===e).sort((a,b)=>a.creado-b.creado);
    c.querySelector('.n').textContent=lista.length;
    c.querySelector('.lista').innerHTML=lista.length?lista.map(ticket).join(''):`<p class="empty">${VACIO[e]}</p>`;
  });
}
const DICE={nuevo:'volvió a Nuevos',cocina1:'en preparación',cocina2:'en preparación',listo:'listo para entregar',cancelado:'cancelado'};
function mover(id,estado,deshacer,seguro){
  d=PF.load(); // lo último guardado: puede haber otra pantalla abierta
  const o=d.find(x=>x.id===+id);if(!o||o.estado===estado)return pintar();
  if(estado==='cancelado'&&!deshacer&&!seguro&&!confirm(`¿Cancelar el pedido #${o.id} de ${o.cliente}?`))return;
  const antes=o.estado;
  o.estado=estado;
  PF.save(d);pintar();
  document.querySelector(`.ticket[data-id="${o.id}"] button`)?.focus({preventScroll:true});
  if(deshacer)PF.aviso(`#${o.id} ${DICE[estado]}`);
  else PF.aviso(`#${o.id} ${DICE[estado]}`,()=>mover(id,antes,true));
}
document.querySelector('.tablero').addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  /* con la página girada el aviso del sistema saldría de lado: se confirma tocando otra vez el mismo botón */
  if(b.dataset.a==='cancelado'&&document.documentElement.classList.contains('girada')){
    if(!b.dataset.seguro){b.dataset.seguro=1;b.textContent='¿Seguro? Toca otra vez';setTimeout(()=>{delete b.dataset.seguro;b.textContent='Cancelar pedido'},4000);return}
    return mover(b.closest('.ticket').dataset.id,'cancelado',null,true);
  }
  mover(b.closest('.ticket').dataset.id,b.dataset.a);
});
pintar();
setInterval(()=>{d=PF.load();pintar()},30000);
['storage','pf-pedidos'].forEach(e=>window.addEventListener(e,()=>{d=PF.load();pintar()}));
})();
