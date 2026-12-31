/* El panel como app instalada (todas las páginas):
   - Registra sw.js y busca versiones nuevas; la nueva entra cuando la app queda en segundo plano,
     nunca en la mitad de una entrega.
   - Botón "Instalar la app" en el inicio de sesión y en Cuenta. En iPhone explica cómo se hace.
   - En Cocina la pantalla no se apaga mientras el panel esté a la vista.
   - Pone en el ícono cuántos pedidos esperan (donde el celular lo permite). */
(()=>{
const raiz=new URL('..',document.currentScript.src).href;
if('serviceWorker' in navigator){
  const habia=!!navigator.serviceWorker.controller;let nueva=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(habia)nueva=true});
  navigator.serviceWorker.register(raiz+'sw.js').then(r=>{
    setInterval(()=>r.update().catch(()=>{}),3600000);
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)return void r.update().catch(()=>{});
      if(nueva&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea'))location.reload();
    });
  }).catch(()=>{});
}

/* ---------- Instalar ---------- */
const instalada=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let evento=null;
function boton(){
  if(instalada||(!evento&&!iphone)||document.querySelector('.instalar'))return;
  const caja=document.querySelector('.cuenta-menu')||document.querySelector('.login');if(!caja)return;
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
})();
