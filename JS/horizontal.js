/* Cocina siempre acostada en el celular: los 4 tableros uno al lado del otro.
   - Si el celular lo permite (app instalada en Android), se le pide al sistema que gire y se quede así.
   - Si no (iPhone o navegador), la página se dibuja girada: al voltear el celular queda derecha,
     aunque tenga bloqueado el giro de pantalla.
   Va en el <head> para que no se vea primero parada. */
(()=>{
const html=document.documentElement,dedo=matchMedia('(pointer: coarse)');
function acomoda(){
  const w=innerWidth,h=innerHeight,cel=dedo.matches&&Math.min(w,h)<600,girada=cel&&h>w;
  html.classList.toggle('girada',girada);
  html.classList.toggle('compacta',(girada?h:w)<1100);
  html.classList.toggle('baja',Math.min(w,h)<480); /* celular: letra más chica para que se alcancen los botones */
}
acomoda();addEventListener('resize',acomoda);screen.orientation?.addEventListener?.('change',()=>setTimeout(acomoda,60));
const o=screen.orientation;
if(dedo.matches&&Math.min(screen.width,screen.height)<600&&o?.lock){
  const fija=()=>{try{o.lock('landscape').catch(()=>{})}catch(e){}};
  fija();document.addEventListener('visibilitychange',()=>{if(!document.hidden)fija()});
  addEventListener('pagehide',()=>{try{o.unlock()}catch(e){}}); /* las demás páginas siguen paradas */
}
})();
