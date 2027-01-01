/* El panel como app instalada (todas las páginas):
   - Registra sw.js y busca versiones nuevas; la nueva entra cuando la app queda en segundo plano,
     nunca en la mitad de una entrega.
   - Botón "Instalar la app" en el inicio de sesión y en Cuenta. En iPhone explica cómo se hace.
   - En Cocina la pantalla no se apaga mientras el panel esté a la vista.
   - Avisos: pide permiso y anota este aparato para que los pedidos lleguen con la app cerrada.
     En iPhone solo funcionan con la app instalada. Al salir, este aparato deja de recibirlos.
   - Pone en el ícono cuántos pedidos esperan (donde el celular lo permite). */
(()=>{
const raiz=new URL('..',document.currentScript.src).href;
if('serviceWorker' in navigator){
  const habia=!!navigator.serviceWorker.controller;let nueva=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!habia)return;nueva=true;
    /* en la entrada no hay nada que perder: se refresca de una vez, salvo que ya estén escribiendo */
    const l=document.getElementById('login');if(l&&![...l.querySelectorAll('input')].some(i=>i.value))location.reload();
  });
  navigator.serviceWorker.register(raiz+'sw.js').then(r=>{
    setInterval(()=>r.update().catch(()=>{}),3600000);
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)return void r.update().catch(()=>{});
      if(nueva&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea'))location.reload();
    });
  }).catch(()=>{});
}

/* en celular, la página actual siempre a la vista en el menú que corre (los contadores llegan después y la empujan) */
{const m=document.querySelector('.menu'),a=m?.querySelector('[aria-current="page"]'),ve=()=>{if(a)m.scrollLeft=a.offsetLeft-m.offsetLeft-(m.clientWidth-a.offsetWidth)/2};ve();if(a&&window.ResizeObserver){const r=new ResizeObserver(ve);[...m.children].forEach(x=>r.observe(x))}}

/* ---------- Instalar ---------- */
const instalada=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let evento=null;
function boton(){
  if(instalada||(!evento&&!iphone)||document.querySelector('.instalar'))return;
  const caja=document.querySelector('.cuenta-menu');if(!caja)return; /* solo adentro del panel, no en la entrada */
  const b=document.createElement('button');b.type='button';b.className='instalar';b.textContent='Instalar la app';
  b.onclick=async()=>{
    if(evento){const e=evento;evento=null;b.remove();e.prompt();await e.userChoice.catch(()=>{});return}
    const p=document.createElement('p');p.className='instalar-como';p.setAttribute('role','status');p.textContent='En Safari toca Compartir y luego "Agregar a inicio".';b.replaceWith(p);
  };
  const salir=caja.querySelector('.salir');salir?salir.before(b):caja.append(b);
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();evento=e;boton()});
addEventListener('appinstalled',()=>{evento=null;document.querySelector('.instalar')?.remove()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boton));else setTimeout(boton);

/* ---------- Pantalla encendida en Cocina ---------- */
if(/cocina\.html$/i.test(location.pathname)&&navigator.wakeLock){
  let luz=null;const prende=async()=>{if(document.hidden||(luz&&!luz.released))return;try{luz=await navigator.wakeLock.request('screen')}catch(e){}};
  prende();document.addEventListener('visibilitychange',prende);document.addEventListener('pointerdown',prende);
}

/* ---------- Número en el ícono ---------- */
if(navigator.setAppBadge&&window.PF?.VIVO)addEventListener('pf-pedidos',()=>{
  const n=PF.load().filter(o=>o.estado==='nuevo').length;(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{});
});

/* ---------- Avisos con la app cerrada ---------- */
const puede=window.PF?.VIVO&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const bytes=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const manda=(ruta,d)=>PF.api(ruta,{method:'POST',body:JSON.stringify(d)});
let llave='';
async function activar(){
  if(await Notification.requestPermission()!=='granted')return PF.aviso('Los avisos quedaron bloqueados. Actívalos en los ajustes del navegador.');
  try{
    const r=await navigator.serviceWorker.ready;
    const s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(llave)});
    await manda('/avisos',{aparato:s,probar:true});pinta(true);PF.aviso('Avisos activados. Te llega uno de prueba.');
  }catch(e){PF.aviso('No se pudieron activar. Intenta otra vez.')}
}
/* franja en Cocina la primera vez, y siempre la opción en Cuenta */
function pinta(listos){
  document.querySelectorAll('.avisos-pide,.avisos-cuenta').forEach(x=>x.remove());
  const menu=document.querySelector('.cuenta-menu'),hazlo=(c,t,f)=>{const b=document.createElement('button');b.type='button';b.className=c;b.textContent=t;b.onclick=f;return b};
  if(menu){const x=listos?Object.assign(document.createElement('span'),{className:'avisos-cuenta',textContent:'Avisos activados'}):hazlo('instalar avisos-cuenta','Activar avisos',activar);menu.querySelector('.salir').before(x)}
  let no=false;try{no=!!localStorage.getItem('palfilo-avisos-no')}catch(e){}
  if(listos||no||Notification.permission!=='default'||!/cocina\.html$/i.test(location.pathname))return;
  const f=document.createElement('div');f.className='avisos-pide';f.innerHTML='<p>Que los pedidos te avisen aunque la app esté cerrada.</p>';
  f.append(hazlo('instalar','Activar avisos',activar),hazlo('avisos-luego','Ahora no',()=>{try{localStorage.setItem('palfilo-avisos-no','1')}catch(e){}f.remove()}));
  document.querySelector('main').prepend(f);
}
if(puede)addEventListener('load',async()=>{
  try{
    llave=(await PF.api('/avisos')).llave;if(!llave)return;
    const r=await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
    /* si cambió la llave del servidor, la suscripción vieja ya no sirve */
    if(s?.options?.applicationServerKey&&btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey)))!==btoa(String.fromCharCode(...bytes(llave)))){await s.unsubscribe();s=null}
    if(s&&Notification.permission==='granted'){await manda('/avisos',{aparato:s});pinta(true)}else pinta(false);
  }catch(e){}
});
/* al salir, este celular deja de recibir pedidos (auth.js espera a esto) */
window.PF_SALIR=async()=>{try{const r=await navigator.serviceWorker?.getRegistration(),s=await r?.pushManager?.getSubscription();if(s){await manda('/avisos/quitar',{destino:s.endpoint}).catch(()=>{});await s.unsubscribe()}}catch(e){}};
})();
