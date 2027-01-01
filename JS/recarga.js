/* Halar para actualizar (celular y tableta), como en la tienda: con la página arriba del todo se
   desliza hacia abajo y, si se hala lo suficiente, al soltar se vuelve a cargar.
   En Cocina la página no corre, corren los tableros: cuenta cuando el tablero que se toca está arriba.
   Y si la cocina está girada, "hacia abajo" es hacia la izquierda de la pantalla. */
(()=>{
const META=80,html=document.documentElement,logo=new URL('../IMG/Logo-palfilo-sello.png',document.currentScript.src).href;
let y0=null,x0=0,d=0,el=null,lista=null;
const pos=t=>html.classList.contains('girada')?[innerWidth-t.clientX,t.clientY]:[t.clientY,t.clientX];
const arriba=()=>scrollY<=0&&(!lista||lista.scrollTop<=0);
const crear=()=>{el=document.createElement('div');el.className='recarga';el.setAttribute('role','status');const i=new Image();i.src=logo;i.alt='';el.append(i,document.createElement('span'));document.body.append(el)};
const poner=(px,suelta)=>{el.classList.toggle('suelta',!!suelta);el.style.setProperty('--y',px+'px');el.style.setProperty('--g',px*3.2+'deg');el.lastChild.textContent=d>=META?'Suelta para actualizar':'Hala para actualizar';el.classList.toggle('lista',d>=META)};
addEventListener('touchstart',e=>{
  lista=e.target.closest('.cocina .lista');d=0;y0=null;
  if(e.touches.length!==1||e.target.closest('dialog,input,textarea,select,.cuenta-menu')||document.querySelector('dialog[open]')||!arriba())return;
  [y0,x0]=pos(e.touches[0]);
},{passive:true});
addEventListener('touchmove',e=>{
  if(y0===null)return;
  const [y,x]=pos(e.touches[0]);d=(y-y0)*0.55;
  if(d<=0||!arriba()||(!el?.matches('.sale')&&Math.abs(x-x0)>Math.abs(y-y0))){if(el){el.classList.remove('sale');poner(0,true)}y0=null;return}
  if(d<6)return;
  if(e.cancelable)e.preventDefault();
  if(!el)crear();el.classList.add('sale');poner(Math.min(d,META+30));
},{passive:false});
const fin=ok=>{
  if(y0===null)return;y0=null;if(!el)return;el.classList.remove('sale');
  if(ok&&d>=META){poner(META,true);el.classList.add('girando');el.lastChild.textContent='Actualizando';setTimeout(()=>location.reload(),400)}
  else{d=0;poner(0,true)}
};
addEventListener('touchend',()=>fin(true));addEventListener('touchcancel',()=>fin(false));
})();
