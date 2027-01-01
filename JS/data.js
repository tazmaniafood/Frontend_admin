/* Datos compartidos del panel (cocina, entregas, todos los pedidos, estadísticas).
   - En el servidor los pedidos vienen de la tienda: se piden a /api/pedidos cada 8 segundos y cada
     cambio se manda de una vez. load() da la última copia y save(d) manda solo lo que cambió.
   - En la muestra (GitHub Pages) son pedidos inventados, guardados en el navegador. */
(()=>{
const VIVO=!window.PF_AUTH?.muestra,KEY=VIVO?'palfilo-admin-vivo':'palfilo-admin',MIN=60000;
/* Estados del pedido (los mismos colores en todo el panel; ver --e-* en panel.css):
   nuevo -> en preparación (cocina1 o cocina2) -> listo -> entregado, o cancelado en cualquier momento.
   Un pedido "listo" se muestra como "En reparto" si es a domicilio y "Para llevar" si se recoge. */
const ESTADOS={
  nuevo:{t:'Nuevo',c:'#FFF1DC'},
  cocina1:{t:'En preparación',c:'#FFB700'},
  cocina2:{t:'En preparación',c:'#FFB700'},
  listo:{t:'Listo',c:'#7CFF6B'},
  entregado:{t:'Entregado',c:'#7CFF6B'},
  cancelado:{t:'Cancelado',c:'#FF2440'}
};
/* Estado visible: clave de color + texto */
function vis(o){
  if(o.estado==='listo')return o.tipo==='llevar'?{k:'llevar',t:'Para llevar',c:'#7CFF6B'}:{k:'reparto',t:'En reparto',c:'#7CFF6B'};
  const e=ESTADOS[o.estado]||ESTADOS.nuevo;return {k:o.estado in ESTADOS?o.estado:'nuevo',t:e.t,c:e.c};
}
const pastilla=o=>{const v=vis(o);return `<span class="estado e-${v.k}">${v.t}</span>`};

/* Tipo de pedido: 'domicilio' (lo lleva el repartidor) o 'llevar' (el cliente lo recoge en el local) */
const LLEVAR=[1040,1036,1034];
/* Medio de pago y si el pago ya está confirmado (mismos valores que la tabla pedidos del servidor) */
/* Solo dos medios de pago: Stripe (en línea, con tarjeta) y efectivo */
const MEDIOS={stripe:'Stripe',efectivo:'Efectivo'};
const PAGOS={1041:['stripe',true],1040:['efectivo',false],1039:['stripe',true],1038:['stripe',true],1037:['efectivo',false],
             1036:['efectivo',false],1035:['stripe',true],1034:['efectivo',true],1033:['stripe',true],1032:['stripe',true]};
const pago=id=>PAGOS[id]||['efectivo',false];
function seed(){
  const now=Date.now();
  const o=(id,min,estado,cliente,tel,dir,items,total,rep)=>({id,creado:now-min*MIN,estado,tipo:LLEVAR.includes(id)?'llevar':'domicilio',medio:pago(id)[0],pagado:pago(id)[1],cliente,tel,dir,items,total,repartidor:rep||''});
  return [
    o(1041,2,'nuevo','Laura M.','+1 408 555 0141','1180 Lincoln Ave, San Jose',[{q:1,n:'Pizza Hawaiana',d:'Familiar · Borde de bocadillo'},{q:2,n:'Coca-Cola'}],32),
    o(1040,6,'nuevo','Jorge P.','+1 669 555 0177','455 Park Ave, San Jose',[{q:1,n:'La Rebosá',d:'Extra: Tocineta'}],20.5),
    o(1039,11,'cocina1','Ana R.','+1 408 555 0102','77 Race St, San Jose',[{q:1,n:'Pizza a tu gusto',d:'Medium · Pollo, Champiñones, Maíz'},{q:1,n:'Sprite'}],24.5),
    o(1038,17,'cocina2','Miguel S.','+1 650 555 0190','2010 The Alameda, San Jose',[{q:2,n:'La Pa\'l Filo',d:'Extra: Tocineta'},{q:2,n:'Pepsi'}],41),
    o(1037,24,'listo','Valentina C.','+1 408 555 0133','63 N Keeble Ave, San Jose',[{q:1,n:'Pizza La 4K',d:'Personal'}],22),
    o(1036,31,'listo','Pedro G.','+1 669 555 0118','300 Meridian Ave, San Jose',[{q:1,n:'La Mazorcada de la Esquina',d:'Extra: Queso extra'},{q:1,n:'Sprite'}],20),
    o(1035,38,'listo','Sofía L.','+1 408 555 0165','901 Bird Ave, San Jose',[{q:1,n:'Pizza Californiana',d:'Familiar'}],29,'Carlos'),
    o(1034,55,'entregado','Camilo H.','+1 650 555 0124','150 Stockton Ave, San Jose',[{q:2,n:'La Mazorcada de la Esquina'}],32,'Daniela'),
    o(1033,70,'entregado','Isabel T.','+1 408 555 0187','520 W San Carlos St, San Jose',[{q:1,n:'Pizza Camarones',d:'Medium'},{q:1,n:'Coca-Cola'}],28.5,'Andrés'),
    o(1032,95,'cancelado','Tomás V.','+1 408 555 0199','88 S 4th St, San Jose',[{q:1,n:'Pizza Pepperoni',d:'Medium'}],19)
  ];
}
/* ---------- Con servidor ---------- */
let copia=[],conexion=true;
/* lo que solo sabe este celular: las fotos que faltan por enviar */
const fotos=()=>{try{return JSON.parse(localStorage.getItem('palfilo-fotos'))||{}}catch(e){return {}}};
function guardarFotos(d){
  const f={};d.forEach(o=>{if(o.fotoPendiente||(o.miniatura&&Date.now()-(o.entregado||0)<864e5))f[o.id]={foto:o.foto,fotoPendiente:o.fotoPendiente,miniatura:o.miniatura,entregado:o.entregado}});
  localStorage.setItem('palfilo-fotos',JSON.stringify(f));
}
const conFotos=o=>{const f=fotos()[o.id];return !f?o:f.fotoPendiente?{...o,...f,estado:'entregado',pagado:true}:{...o,miniatura:f.miniatura}};
async function api(ruta,op={}){
  const r=await fetch('/api'+ruta,{...op,headers:op.body?{'Content-Type':'application/json'}:{}});
  if(r.status===401){PF_AUTH.vencio();throw new Error('sesión')}
  if(!r.ok)throw new Error(r.status);return r.json();
}
let enviando=0,ultimo=0;
async function traer(){
  if(enviando)return;
  try{
    const d=await api('/pedidos');if(enviando)return;
    const antes=ultimo;ultimo=Math.max(0,...d.map(o=>o.id));copia=d;
    try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}
    red(true);avisar();
    if(antes&&ultimo>antes){aviso(`Entró un pedido: #${ultimo}`);timbre()}
  }catch(e){if(e.message!=='sesión')red(false)}
}
const avisar=()=>{pendientes();window.dispatchEvent(new Event('pf-pedidos'))};
function red(ok){
  if(ok===conexion)return;conexion=ok;
  let b=document.getElementById('sinRed');if(!b){b=document.createElement('p');b.id='sinRed';b.className='sin-red';b.setAttribute('role','alert');b.textContent='Sin conexión con el servidor. Lo que ves puede estar viejo.';document.querySelector('main').prepend(b)}
  b.hidden=ok;
}
/* dos notas cortas cuando entra un pedido (el navegador lo deja sonar después del primer toque) */
let audio=null;document.addEventListener('pointerdown',()=>{audio=audio||new (window.AudioContext||window.webkitAudioContext)()},{once:true});
function timbre(){
  if(!audio)return;[[880,0],[1175,0.18]].forEach(([f,t])=>{const o=audio.createOscillator(),g=audio.createGain(),i=audio.currentTime+t;o.frequency.value=f;g.gain.setValueAtTime(0.25,i);g.gain.exponentialRampToValueAtTime(0.001,i+0.45);o.connect(g).connect(audio.destination);o.start(i);o.stop(i+0.5)});
}
async function mandar(d){
  const eran=new Map(copia.map(o=>[o.id,o])),va=[];
  d.forEach(o=>{const a=eran.get(o.id);if(!a||o.fotoPendiente)return;const c={};if(a.estado!==o.estado)c.estado=o.estado;if(a.pagado!==o.pagado)c.pagado=o.pagado;if(Object.keys(c).length)va.push([o.id,c])});
  copia=d.map(o=>({...o}));avisarPronto();if(!va.length)return;
  enviando++;let mal=false;
  for(const [id,c] of va)try{await api('/pedidos/'+id,{method:'PATCH',body:JSON.stringify(c)})}catch(e){mal=true}
  enviando--;if(mal)aviso('No se guardó el cambio. Revisa la conexión.');traer();
}
const avisarPronto=()=>setTimeout(pendientes);
function load(){
  if(VIVO)return copia.map(o=>conFotos({...o,items:o.items.map(i=>({...i}))}));
  try{const d=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(d)&&d.length){
    /* Estados de versiones anteriores: "En preparación" es En cocina y "En camino" es Listo */
    const MAPA={prep:'nuevo',cocina:'cocina1',camino:'listo'};let cambio=false;d.forEach(o=>{if(MAPA[o.estado]){o.estado=MAPA[o.estado];cambio=true}
      if(!o.tipo){o.tipo=LLEVAR.includes(o.id)?'llevar':'domicilio';cambio=true}
      if(o.medio===undefined){[o.medio,o.pagado]=pago(o.id);cambio=true}
      /* medios que ya no existen (tarjeta, nequi, ...) pasan a Stripe */
      if(!MEDIOS[o.medio]){o.medio='stripe';cambio=true}});if(cambio)save(d);return d}}catch(e){}
  const d=seed();save(d);return d;
}
function save(d){if(VIVO){try{guardarFotos(d)}catch(e){}mandar(d);return}try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}pendientes()}
const fmt=n=>'$'+n.toFixed(2);
const hace=t=>{const m=Math.max(0,Math.round((Date.now()-t)/MIN));return m<1?'ahora':m<60?`hace ${m} min`:`hace ${Math.floor(m/60)} h ${m%60} min`};
const minutos=t=>Math.round((Date.now()-t)/MIN);

/* Reloj del header + aviso */
function reloj(){const el=document.getElementById('reloj');if(!el)return;const f=()=>el.textContent=new Date().toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'});f();setInterval(f,15000)}
function aviso(txt,deshacer){ // con deshacer (función) sale un botón y el aviso dura más
  const t=document.getElementById('toast');if(!t)return;
  t.textContent=txt;t.classList.toggle('con',!!deshacer);
  if(deshacer){const b=document.createElement('button');b.type='button';b.textContent='Deshacer';b.onclick=()=>{t.classList.remove('on');deshacer()};t.append(b)}
  t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),deshacer?7000:1800);
}

window.PF={VIVO,api,guardarFotos,ESTADOS,vis,pastilla,MEDIOS,load,save,reset(){const d=seed();save(d);return d},fmt,hace,minutos,aviso,pendientes,respuestas};
/* Cuántos pedidos esperan, al lado de Cocina y de Entregas en el menú */
function pendientes(){
  const d=load(),coc=d.filter(o=>['nuevo','cocina1','cocina2'].includes(o.estado)),ent=d.filter(o=>o.estado==='listo');
  const pon=(k,n,tarde)=>{const el=document.querySelector(`[data-hay="${k}"]`);if(!el)return;el.textContent=n||'';el.classList.toggle('tarde',!!tarde)};
  pon('cocina',coc.length,coc.some(o=>minutos(o.creado)>=15));pon('entregas',ent.length);
}
/* lo que falta por responder (chat y catering), cada 30 segundos */
async function respuestas(){if(!VIVO||document.hidden)return;try{const n=(await api('/mensajes')).filter(m=>!m.atendido).length,el=document.querySelector('[data-hay="respuestas"]');if(el)el.textContent=n||''}catch(e){}}
if(VIVO)try{copia=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){}
document.addEventListener('DOMContentLoaded',()=>{reloj();pendientes();setInterval(pendientes,15000);
  if(VIVO){traer();respuestas();setInterval(respuestas,30000);setInterval(()=>{if(!document.hidden)traer()},8000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)traer()})}
  if(!VIVO){const p=document.createElement('p');p.className='sin-red muestra';p.textContent='Muestra con pedidos inventados. El panel de verdad está en admin.palfilo.com.';document.querySelector('main')?.prepend(p)}
});
window.addEventListener('storage',pendientes);
})();
