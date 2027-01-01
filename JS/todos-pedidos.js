/* Pedidos: arriba el buscador y los estados con su cuenta; abajo los pedidos, agrupados
   por lo que falta hacer. Cada uno muestra por dónde va (4 pasos), quién lo pidió, qué lleva y su pago.
   La foto de entrega se muestra así:
     - si todavía no se envió al servidor, la que quedó guardada en el celular;
     - si ya se envió, se pide al servidor: GET /api/pedidos/{numero}/entrega
       (si el servidor no responde, se muestra la miniatura guardada). */
(()=>{
const API='/api';
let d=PF.load(),filtro='todos',texto='';
/* En cocina: nuevos y en preparación. Por entregar: los listos (domicilio o para llevar) */
const pasa=(o,f)=>f==='todos'?true:f==='nuevo'?['nuevo','cocina1','cocina2'].includes(o.estado):o.estado===f;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

const MEDIO=PF.MEDIOS;
function evidencia(o){
  const mini=o.miniatura||o.foto;
  if(mini)return `<button class="foto" type="button" data-ver="${o.id}" aria-label="Ver foto de entrega del pedido #${o.id}"><img src="${mini}" alt=""></button>${o.fotoPendiente?'<small class="sub">Sin enviar</small>':''}`;
  if(o.fotoEnviada)return `<button class="ver" type="button" data-ver="${o.id}">Ver foto</button>`;
  return '';
}
/* Los pasos del pedido: recibido, en cocina, listo y entregado */
const PASO={nuevo:1,cocina1:2,cocina2:2,listo:3,entregado:4};
function ruta(o){
  const v=PF.vis(o),p=PASO[o.estado]||0,sin=o.estado==='cancelado';
  const nota=sin?'':o.estado==='nuevo'?'Falta empezarlo':p===2?'En la cocina':p===3?(o.tipo==='llevar'?'Pasan a recogerlo':'Va para donde el cliente'):'';
  return `<div class="ruta" style="--c:${v.c}"><b>${v.t}</b>${sin?'':`<span class="pasos" role="img" aria-label="Paso ${p} de 4">${[1,2,3,4].map(i=>`<i${i<=p?' class="ya"':''}></i>`).join('')}</span>`}${nota?`<small>${nota}</small>`:''}</div>`;
}
const MIN=60000,h12=f=>new Date(f).toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'});
const dia=f=>{const d=new Date(f),h=new Date(),a=new Date(Date.now()-864e5);return d.toDateString()===h.toDateString()?'Hoy':d.toDateString()===a.toDateString()?'Ayer':d.toLocaleDateString('es-CO',{weekday:'short',day:'numeric',month:'short'})};
const dura=m=>m<60?`${m} min`:`${Math.floor(m/60)} h ${m%60} min`;
/* El mismo papel de Cocina, con todo lo que se sabe del pedido */
function fila(o){
  const dom=o.tipo!=='llevar',vivo=PASO[o.estado]<4,no=o.estado==='cancelado',tel=String(o.tel||'').replace(/[^\d+]/g,''),uds=o.items.reduce((t,i)=>t+(+i.q||0),0);
  const dato=(t,v)=>v?`<div><dt>${t}</dt><dd>${v}</dd></div>`:'';
  return `<li class="ped${no?' no':''}">
    <header><b>#${esc(o.id)}</b><span>${dia(o.creado)}, ${h12(o.creado)}</span></header>
    ${ruta(o)}
    <ul class="ped__ord">${o.items.map(i=>`<li><b>${esc(i.q)}×</b><span>${esc(i.n)}${i.d?`<small>${esc(i.d)}</small>`:''}</span>${i.p?`<em>${PF.fmt(i.p*i.q)}</em>`:''}</li>`).join('')}</ul>
    ${o.nota?`<p class="ojo"><b>Ojo:</b> ${esc(o.nota)}</p>`:''}
    <p class="ped__total"><span>Total <small>${uds} ${uds===1?'producto':'productos'}</small></span><b>${PF.fmt(o.total)}</b></p>
    <dl>
      ${dato('Pago',`<span${!o.pagado&&vivo?' class="falta-pago"':''}>${esc(MEDIO[o.medio]||o.medio||'Sin definir')}, ${o.pagado?'pagado':'sin pagar'}</span>${!o.pagado&&vivo&&o.medio==='stripe'?`<button class="ya-pago" type="button" data-pago="${o.id}">Ya pagó</button>`:''}`)}
      ${dato('Cliente',`<b>${esc(o.cliente)}</b>${o.idioma==='en'?' <small>Pidió en inglés</small>':''}`)}
      ${dato('Celular',tel?`<a href="tel:${esc(tel)}">${esc(o.tel)}</a>`:'')}
      ${dato('Entrega',dom?(o.dir?`<a href="https://maps.google.com/?q=${encodeURIComponent(o.dir.replace(/\s*\([^)]*\)\s*$/,''))}" target="_blank" rel="noopener">${esc(o.dir)}</a>`:'A domicilio, sin dirección'):'Lo recoge el cliente')}
      ${dato(o.entregado?'Entregado':vivo?'Esperando':'',o.entregado?`${dia(o.entregado)}, ${h12(o.entregado)} <small>Tardó ${dura(Math.max(0,Math.round((o.entregado-o.creado)/MIN)))}</small>`:vivo?dura(PF.minutos(o.creado)):'')}
    </dl>
    ${evidencia(o)?`<div class="ped__foto">${evidencia(o)}</div>`:''}
  </li>`;
}
const GRUPOS=[['nuevo','En cocina'],['listo','Por entregar'],['entregado','Entregados'],['cancelado','Cancelados']];
function pintar(){
  const q=texto.trim().toLowerCase();
  const halla=o=>!q||String(o.id).includes(q)||String(o.cliente).toLowerCase().includes(q)||String(o.tel).replace(/\s/g,'').includes(q.replace(/\s/g,''));
  document.querySelectorAll('.f').forEach(b=>{b.querySelector('b').textContent=d.filter(o=>pasa(o,b.dataset.f)&&halla(o)).length});
  /* lo que está vivo, del más viejo al más nuevo (es lo que urge); lo cerrado, al revés */
  const html=GRUPOS.filter(([k])=>filtro==='todos'||filtro===k).map(([k,t])=>{
    const l=d.filter(o=>pasa(o,k)&&halla(o)).sort((a,b)=>k==='nuevo'||k==='listo'?a.creado-b.creado:b.creado-a.creado);
    return l.length?`<section class="grupo"><h2>${t}</h2><ol>${l.map(fila).join('')}</ol></section>`:'';
  }).join('');
  document.getElementById('filas').innerHTML=html||`<p class="empty">${q?`Nada con “${esc(texto.trim())}”. Prueba con el número, el nombre o el celular.`:'No hay pedidos en esta vista'}</p>`;
}

/* ---- Visor de la foto ---- */
const vis=document.getElementById('visor'),vimg=document.getElementById('visor-img'),vpie=document.getElementById('visor-pie');
function ver(id){
  const o=d.find(x=>x.id===+id);if(!o)return;
  document.getElementById('visor-tit').textContent=`Foto de entrega · pedido #${o.id}`;
  vpie.textContent=o.entregado?`Entregado el ${new Date(o.entregado).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'})}`:'';
  vimg.alt=`Foto de entrega del pedido #${o.id}`;
  const respaldo=o.foto||o.miniatura;
  vimg.onerror=()=>{vimg.onerror=null;if(respaldo)vimg.src=respaldo;else{vimg.removeAttribute('src');vpie.textContent='No se pudo cargar la foto del servidor.'}};
  vimg.src=o.foto?o.foto:o.fotoEnviada?`${API}/pedidos/${encodeURIComponent(o.id)}/entrega`:respaldo;
  vis.showModal();
}
vis.addEventListener('click',e=>{if(e.target===vis||e.target.closest('[data-cerrar]'))vis.close()});

document.addEventListener('click',e=>{
  const f=e.target.closest('.f');
  if(f){filtro=f.dataset.f;document.querySelectorAll('.f').forEach(b=>{const on=b===f;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});return pintar()}
  const y=e.target.closest('[data-pago]');
  if(y){const o=d.find(x=>x.id===+y.dataset.pago);if(o){o.pagado=true;PF.save(d);pintar();PF.aviso(`#${o.id} quedó como pagado`,()=>{o.pagado=false;PF.save(d);pintar()})}return}
  const v=e.target.closest('[data-ver]');if(v)ver(v.dataset.ver);
});
document.getElementById('buscar').addEventListener('input',e=>{texto=e.target.value;pintar()});
pintar();
window.addEventListener('pf-pedidos',()=>{if(!vis.open){d=PF.load();pintar()}});
setInterval(()=>{if(!vis.open){d=PF.load();pintar()}},30000);
})();
