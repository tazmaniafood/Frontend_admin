/* Estadísticas de la semana, en una página corta:
   - Arriba: ingresos, la calificación de Google (al centro, más grande) y pedidos.
   - Una tarjeta con pestañas: Ventas (por día y por hora), Productos (lo más vendido de cada
     parte del menú de la tienda) y Pagos y entregas.
   Son DATOS DE EJEMPLO fijos hasta que el servidor guarde los pedidos reales. */
(()=>{
const fmt=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt0=n=>'$'+Math.round(n).toLocaleString('en-US');
const num=n=>n.toLocaleString('es-CO'),pct=(a,b)=>Math.round(a/b*100)+'%';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

/* ---------- Semana: los últimos 5 días abiertos (miércoles a domingo) ----------
   [pedidos, ingresos, gastos] por día de la semana (0 = domingo) */
const POR_DIA={3:[71,1512,1130],4:[78,1690,1210],5:[104,2330,1560],6:[121,2790,1680],0:[100,2120,1400]};
const ANTERIOR={ingresos:9310,pedidos:441};
const DIAS=['dom','lun','mar','mié','jue','vie','sáb'],DIAS_L=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const hoy=new Date();hoy.setHours(0,0,0,0);
const fechas=[];for(const f=new Date(hoy);fechas.length<5;f.setDate(f.getDate()-1))if(POR_DIA[f.getDay()])fechas.unshift(new Date(f));
const SEMANA=fechas.map(f=>POR_DIA[f.getDay()]);
const fCorta=f=>f.toLocaleDateString('es-CO',{day:'numeric',month:'long'});
const mes=f=>f.toLocaleDateString('es-CO',{month:'long'});
document.getElementById('rango').textContent=`Del ${fechas[0].getDate()}${mes(fechas[0])===mes(fechas[4])?'':' de '+mes(fechas[0])} al ${fCorta(fechas[4])}`;
const ingresos=SEMANA.reduce((t,d)=>t+d[1],0),pedidos=SEMANA.reduce((t,d)=>t+d[0],0);
/* [hora, pedidos, ventas] promedio por día */
const HORAS=[[18,22,486],[19,26,585],[20,23,512],[21,15,331],[22,9,174]];
const hora=h=>(h%12||12)+(h<12?' am':' pm');

/* ---------- Lo más vendido (unidades en la semana) ---------- */
const PIZZAS=[['Hawaiana',64],['Ay Dios Mío',58],['Pepperoni',41],['La 4K',32],['Pizza a tu gusto',28],['Tropical',20],['Californiana',16],['Legendaria',12],['Camarones',9]];
const OTROS=[['La Pa\'l Filo',72],['La Rebosá',55],['La Mazorcada de la Esquina',47]];
const BEBIDAS=[['Coca-Cola',74,21,18],['Pepsi',39,12,9],['Sprite',31,10,6]]; // [marca, lata, 1.5 L, 2 L]
const TOPPINGS=[['Queso extra',96,'Pizza'],['Tocineta',71,'Salchicosteñas'],['Jalapeño',44,'Salchicosteñas'],['Pepperoni',41,'Pizza'],['Champiñones',38,'Pizza'],
  ['Maíz',35,'Mazorcada'],['Pollo desmechado',33,'Salchicosteñas'],['Jamón',31,'Pizza'],['Chorizo',27,'Salchicosteñas'],['Piña',25,'Pizza'],
  ['Carne desmechada',22,'Mazorcada'],['Cebolla',21,'Salchicosteñas'],['Camarones',18,'Pizza'],['Carne molida',16,'Salchicosteñas'],['Pimentón',14,'Pizza'],
  ['Tomate',12,'Salchicosteñas'],['Durazno',8,'Pizza'],['Cereza',6,'Pizza']];
const SALSAS=[['Salsa Pa\'l Filo',164,'Salchicosteñas'],['Salsa rosada',142,'Salchicosteñas'],['Salsa de tomate',88,'Salchicosteñas'],['Salsa verde',67,'Mazorcada'],['Salsa BBQ',41,'Pizza'],['Salsa de tocino',29,'Mazorcada'],['Salsa de chile',18,'Salchicosteñas']];
const TAMANOS=[['Familiar',120],['Medium',98],['Personal',62]];
const BORDES=[['Normal',154],['Queso',77],['Bocadillo',49]];
const MEDIOS=[['Stripe',353],['Efectivo',121]];
const TIPO=[['Domicilio',318],['Para llevar',156]];
/* Gastos de la semana (ejemplo): por categoría y por día (mismos días que SEMANA) */
const GASTOS=[['Ingredientes e insumos',3650],['Nómina',1820],['Arriendo',560],['Servicios (luz, gas, agua)',310],['Empaques',240],['Comisiones de Stripe',230],['Domicilios (gasolina)',120],['Publicidad',50]];
const GASTOS_DIA=SEMANA.map(d=>d[2]);
const GASTOS_ANTERIOR=6610;
const PLATOS=[...PIZZAS.map(([n,q])=>[n.startsWith('Pizza')?n:'Pizza '+n,q]),...OTROS].sort((a,b)=>b[1]-a[1]);
const suma=a=>a.reduce((t,f)=>t+f[1],0);
const bebTot=BEBIDAS.map(([n,a,b,c])=>[n,a+b+c,`Lata ${a} · 1.5 L ${b} · 2 L ${c}`]).sort((a,b)=>b[1]-a[1]);
const tamBeb=[['Lata',BEBIDAS.reduce((t,b)=>t+b[1],0)],['1.5 L',BEBIDAS.reduce((t,b)=>t+b[2],0)],['2 L',BEBIDAS.reduce((t,b)=>t+b[3],0)]];

/* ---------- Números clave ---------- */
const vs=(a,b)=>{const v=Math.round((a-b)/b*100);return `<span class="${v>=0?'sube':'baja'}">${v>=0?'+':''}${v}%</span> vs. semana anterior`};
/* en gastos, subir es malo: rojo si suben, verde si bajan */
const vsGasto=(a,b)=>{const v=Math.round((a-b)/b*100);return `<span class="${v>0?'baja':'sube'}">${v>=0?'+':''}${v}%</span> vs. semana anterior`};
/* Calificación de Google (ejemplo). Cuando se conecte, sale de Google Business Profile / Places API */
const GOOGLE={nota:4.8,resenas:312,nuevas:14,dist:[[5,251],[4,41],[3,11],[2,4],[1,5]]};
function estrellas(n){ // 5 estrellas con relleno parcial
  return `<span class="estrellas" role="img" aria-label="${n} de 5 estrellas">${[0,1,2,3,4].map(i=>{
    const f=Math.max(0,Math.min(1,n-i))*100;
    return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><defs><linearGradient id="e${i}"><stop offset="${f}%" stop-color="#FFB700"/><stop offset="${f}%" stop-color="#FFF1DC" stop-opacity=".18"/></linearGradient></defs><path fill="url(#e${i})" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>`}).join('')}</span>`;
}
const maxG=Math.max(...GOOGLE.dist.map(d=>d[1]));
/* los cinco días en chiquito, para ver la forma de la semana de una mirada */
const mini=v=>{const m=Math.max(...v);return `<span class="mini" aria-hidden="true">${v.map(x=>`<i style="height:${Math.round(x/m*100)}%"></i>`).join('')}</span>`};
const gastoTot=suma(GASTOS),ganTot=ingresos-gastoTot;
document.getElementById('kpis').innerHTML=`
  <div class="kpi c-venta"><small>Ingresos</small><b>${fmt0(ingresos)}</b>${mini(SEMANA.map(d=>d[1]))}<em>${vs(ingresos,ANTERIOR.ingresos)}</em></div>
  <div class="kpi c-gana"><small>Ganancia</small><b>${fmt0(ganTot)}</b>${mini(SEMANA.map(d=>d[1]-d[2]))}<em>${vs(ganTot,ANTERIOR.ingresos-GASTOS_ANTERIOR)}</em></div>
  <div class="kpi c-venta"><small>Pedidos</small><b>${num(pedidos)}</b>${mini(SEMANA.map(d=>d[0]))}<em>${vs(pedidos,ANTERIOR.pedidos)}</em></div>
  <div class="kpi k-google">
    <div class="g-nota"><small><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.2a11 11 0 0 0 0 9.9z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg> Calificación en Google</small>
      <div class="g-fila"><b>${GOOGLE.nota.toFixed(1)}</b>${estrellas(GOOGLE.nota)}</div>
      <em>${num(GOOGLE.resenas)} reseñas · <span class="sube">+${GOOGLE.nuevas}</span> esta semana</em></div>
    <ol class="g-dist" aria-label="Reseñas por estrellas">${GOOGLE.dist.map(([e,c])=>`<li><span>${e}★</span><i><b style="width:${(c/maxG*100).toFixed(1)}%"></b></i><span>${c}</span></li>`).join('')}</ol>
  </div>`;

/* ---------- Piezas ---------- */
function barras(datos,cls){ // una sola serie: [etiqueta, valor, texto del tooltip]
  const max=Math.max(...datos.map(d=>d[1]));
  return `<div class="barras ${cls}" style="--n:${datos.length}" role="img">${datos.map(([lab,v,tip])=>`<div class="b${v===max?' pico':''}" tabindex="0" aria-label="${tip.replace(/<[^>]+>/g,'')}">
    <i style="height:${(v/max*100).toFixed(1)}%">${v===max?`<em>${fmt0(v)}</em>`:''}<span class="tip">${tip}</span></i><small>${lab}</small></div>`).join('')}</div>`;
}
function lista(filas,unidad,dos){ // filas: [nombre, cantidad, detalle opcional]
  const total=suma(filas),max=Math.max(...filas.map(f=>f[1]));
  return `<ol class="rank${dos?' dos':''}">${filas.map(([n,q,det],i)=>`<li title="${esc(n)}: ${q} ${unidad} (${pct(q,total)})">
    <span class="pos">${i+1}</span><span class="nm">${esc(n)}${det?`<small>${esc(det)}</small>`:''}</span>
    <span class="pista"><i style="width:${(q/max*100).toFixed(1)}%"${i===0?' class="lider"':''}></i></span>
    <b>${unidad==='dólares'?fmt0(q):num(q)}</b><span class="pc">${pct(q,total)}</span></li>`).join('')}</ol>`;
}
const bloque=(tit,sub,html,col='venta')=>`<div class="bloque-est c-${col}"><h3>${tit}${sub?` <small>${sub}</small>`:''}</h3>${html}</div>`;
const dato=(et,v)=>`<div class="dato"><small>${et}</small><b>${v}</b></div>`;

/* ---------- Vistas ---------- */
const platos=(t,s,h)=>bloque(t,s,h,'plato');
const PROD={
  top:['Top 10',()=>platos('Los 10 platos más vendidos','unidades de la semana',lista(PLATOS.slice(0,10),'unidades',true))],
  pizzas:['Pizzas',()=>platos('Pizzas',`${suma(PIZZAS)} vendidas`,lista(PIZZAS,'pizzas',true))],
  otros:['Salchicosteñas y mazorcada',()=>platos('Salchicosteñas y mazorcada',`${suma(OTROS)} vendidas`,lista(OTROS,'unidades'))],
  bebidas:['Bebidas',()=>`<div class="dos-col">${platos('Por marca',`${suma(bebTot)} bebidas`,lista(bebTot,'bebidas'))}${platos('Por tamaño','todas las marcas',lista(tamBeb,'bebidas'))}</div>`],
  toppings:['Toppings',()=>platos('Toppings extra','veces pedido y plato donde más se pide',lista(TOPPINGS.map(([n,q,p])=>[n,q,'Más en '+p]),'veces',true))],
  salsas:['Salsas',()=>platos('Salsas extra','veces pedida y plato donde más se pide',lista(SALSAS.map(([n,q,p])=>[n,q,'Más en '+p]),'veces'))],
  pizza:['Tamaño y borde',()=>`<div class="dos-col">${platos('Tamaño de pizza','',lista(TAMANOS,'pizzas'))}${platos('Borde de pizza','',lista(BORDES,'pizzas'))}</div>`]
};
let vista='ventas',prod='top';
const VISTAS={
  ventas:()=>`<div class="dos-col graf">
      ${bloque('Ingresos por día',`total ${fmt0(ingresos)}`,barras(SEMANA.map(([p,v],i)=>{const f=fechas[i];return [`${DIAS[f.getDay()]} ${f.getDate()}`,v,`${DIAS_L[f.getDay()]} ${fCorta(f)} · <b>${fmt(v)}</b> · ${p} pedidos`]}),'dias'))}
      ${bloque('Ventas por hora','promedio por noche',barras(HORAS.map(([h,p,v])=>[hora(h).replace(' ',''),v,`${hora(h)} · <b>${fmt(v)}</b> · ${p} pedidos`]),'horas'))}
    </div>
    <div class="datos">${dato('Hora pico',hora(HORAS.reduce((m,h)=>h[2]>m[2]?h:m)[0]))}${dato('Plato estrella',PLATOS[0][0])}${dato('Ticket promedio',fmt(ingresos/pedidos))}${dato('Pedidos por día',Math.round(pedidos/SEMANA.length))}</div>`,
  productos:()=>`<div class="chips sub-tabs" role="tablist" aria-label="Parte del menú">${Object.entries(PROD).map(([k,[t]])=>`<button class="pl${k===prod?' on':''}" type="button" role="tab" aria-selected="${k===prod}" data-prod="${k}">${t}</button>`).join('')}</div>${PROD[prod][1]()}`,
  gastos:()=>{
    const gastos=suma(GASTOS),ganancia=ingresos-gastos,margen=Math.round(ganancia/ingresos*100);
    const gan=SEMANA.map(([p,v],i)=>{const f=fechas[i],g=v-GASTOS_DIA[i];return [`${DIAS[f.getDay()]} ${f.getDate()}`,g,`${DIAS_L[f.getDay()]} · ingresos <b>${fmt0(v)}</b> · gastos <b>${fmt0(GASTOS_DIA[i])}</b> · ganancia <b>${fmt0(g)}</b>`]});
    return `<div class="resumen-gastos">
        <div class="rg rg-gasto"><small>Gastos de la semana</small><b>${fmt0(gastos)}</b><em>${vsGasto(gastos,GASTOS_ANTERIOR)}</em></div>
        <div class="rg rg-gan"><small>Ganancia</small><b>${fmt0(ganancia)}</b><em>ingresos ${fmt0(ingresos)} − gastos</em></div>
        <div class="rg rg-margen"><small>Margen</small><b>${margen}%</b><em>de cada $100 vendidos quedan $${margen}</em></div>
        <div class="rg rg-mayor"><small>Mayor gasto</small><b>${GASTOS[0][0].split(' ')[0]}</b><em>${pct(GASTOS[0][1],gastos)} de los gastos</em></div>
      </div>
      <div class="dos-col graf">
        ${bloque('Ganancia por día','ingresos menos gastos',barras(gan,'dias'),'gana')}
        ${bloque('Gastos por categoría',`${fmt0(gastos)} en total`,lista(GASTOS.map(([n,v])=>[n,v]),'dólares'),'gasto')}
      </div>`},
  pagos:()=>`<div class="dos-col">${bloque('Medios de pago',`${suma(MEDIOS)} pedidos`,lista(MEDIOS,'pedidos'))}${bloque('Domicilio o para llevar',`${suma(TIPO)} pedidos`,lista(TIPO,'pedidos'))}</div>`
};
function pintar(){
  document.querySelectorAll('[data-vista]').forEach(b=>{const on=b.dataset.vista===vista;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  document.getElementById('vista').innerHTML=VISTAS[vista]();
}
document.addEventListener('click',e=>{
  const v=e.target.closest('[data-vista]');if(v){vista=v.dataset.vista;return pintar()}
  const p=e.target.closest('[data-prod]');if(p){prod=p.dataset.prod;pintar()}
});
pintar();
})();
