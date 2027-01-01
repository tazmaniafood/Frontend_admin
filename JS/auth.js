/* Sesión del panel: un solo usuario (admin) que ve todo.
   - En el servidor la contraseña se revisa allá (POST /api/entrar) y la sesión vive en una
     cookie que esta página no puede leer. Aquí solo se recuerda que ya se entró, para no
     mostrar el panel vacío; si la sesión venció, el servidor responde 401 y se vuelve a pedir.
   - En GitHub Pages no hay servidor: el panel abre como MUESTRA, con pedidos inventados. */
(()=>{
const KEY='palfilo-admin-sesion';
const MUESTRA=/\.github\.io$/.test(location.hostname);
const ADMIN={rol:MUESTRA?'Muestra':'Admin',inicio:MUESTRA?'estadisticas.html':'cocina.html',paginas:['estadisticas.html','cocina.html','entregas.html','todos-pedidos.html','respuestas.html']};
const USUARIOS={admin:ADMIN};
const TODAS=ADMIN.paginas;
const get=()=>{try{return JSON.parse(sessionStorage.getItem(KEY))}catch(e){return null}};
const set=v=>{try{v?sessionStorage.setItem(KEY,JSON.stringify(v)):sessionStorage.removeItem(KEY)}catch(e){}};
const enPages=/\/Pages\//i.test(location.pathname);
const raiz=enPages?'../':'';
/* hasta cuándo dura la sesión en este aparato: al reabrir la app sin internet deja ver la última copia */
const DENTRO='palfilo-admin-dentro',HORAS=12;
const dentro=v=>{try{v?localStorage.setItem(DENTRO,Date.now()+HORAS*36e5):localStorage.removeItem(DENTRO)}catch(e){}};
/* al salir no se quedan nombres ni direcciones de clientes en el celular (las fotos por enviar sí) */
const olvidar=()=>{dentro(false);try{localStorage.removeItem('palfilo-admin-vivo')}catch(e){}navigator.clearAppBadge?.().catch(()=>{})};
const pagina=(location.pathname.split('/').pop()||'').toLowerCase();

const AUTH={
  /* Usuario de la sesión actual, o null */
  usuario(){const s=get();return s&&USUARIOS[s.u]?Object.assign({u:s.u},USUARIOS[s.u]):null},
  activa:()=>!!AUTH.usuario(),
  muestra:MUESTRA,
  /* '' si entró; si no, qué decirle a la persona */
  async login(u,c){
    if(MUESTRA){set({u:'admin',t:Date.now()});return ''}
    try{
      const r=await fetch('/api/entrar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({usuario:u,clave:c})});
      if(r.ok){set({u:'admin',t:Date.now()});dentro(true);return ''}
      return r.status===401?'Usuario o contraseña incorrectos.':r.status===429?'Demasiados intentos. Espera unos minutos.':'El servidor no responde. Intenta otra vez.';
    }catch(e){return 'No hay conexión con el servidor.'}
  },
  /* al abrir la app: si la sesión del servidor sigue viva, entra sin pedir la contraseña */
  async retomar(){
    if(MUESTRA)return false;
    const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);
    try{const r=await fetch('/api/sesion',{signal:c.signal});if(r.ok){set({u:'admin',t:Date.now()});return true}if(r.status===401)olvidar();return false}
    catch(e){let h=0;try{h=+localStorage.getItem(DENTRO)||0}catch(x){}if(h<Date.now())return false;set({u:'admin',t:Date.now()});return true}
    finally{clearTimeout(t)}
  },
  /* a qué página iba (los accesos directos de la app entran por ahí) */
  destino(){const p=new URLSearchParams(location.search).get('ir');return TODAS.includes(p)?p:''},
  /* la sesión venció: pedir la contraseña otra vez */
  vencio(){set(null);olvidar();location.replace(raiz+'index.html'+(TODAS.includes(pagina)?'?ir='+pagina:''))},
  async salir(){if(!MUESTRA)try{await Promise.race([window.PF_SALIR?.(),new Promise(ok=>setTimeout(ok,4000))]);await fetch('/api/salir',{method:'POST'})}catch(e){}set(null);olvidar();location.replace(raiz+'index.html')},
  /* Página de inicio del usuario, relativa a Pages/ */
  inicio:()=>{const u=AUTH.usuario();return u?u.inicio:'estadisticas.html'}
};
window.PF_AUTH=AUTH;

if(enPages){
  const u=AUTH.usuario();
  /* Sin sesión: al inicio de sesión. Página que no le toca: a su inicio. */
  if(!u){location.replace('../index.html'+(TODAS.includes(pagina)?'?ir='+pagina:''));return}
  if(TODAS.includes(pagina)&&!u.paginas.includes(pagina)){location.replace(u.inicio);return}
  /* Esconder del menú las secciones que este usuario no ve (antes de pintar) */
  const css=TODAS.filter(p=>!u.paginas.includes(p)).map(p=>`.carpa .menu a[href="${p}"]`).join(',');
  const solo=u.paginas.length<2?'.carpa .menu{display:none!important}':'';
  if(css||solo)document.write(`<style>${css?css+'{display:none!important}':''}${solo}</style>`);
  document.addEventListener('DOMContentLoaded',()=>{
    const top=document.querySelector('.carpa'),lado=document.querySelector('.carpa .lado'),brand=document.querySelector('.cuenta-btn');
    if(!top||!lado||!brand)return;
    /* Con una sola sección (repartidor) no hace falta el menú de secciones */
    if(u.paginas.length<2)top.classList.add('solo');
    /* El botón Cuenta abre un menú con el usuario y el botón Salir */
    const m=document.createElement('div');
    m.className='cuenta-menu';m.id='cuenta-menu';m.setAttribute('role','menu');
    m.innerHTML=`<span class="rol">Conectado como <b>${u.rol}</b></span><button class="salir btn btn--primario btn--chico" type="button" role="menuitem">Salir</button>`;
    lado.appendChild(m);brand.setAttribute('aria-controls','cuenta-menu');
    const abrir=on=>{m.classList.toggle('on',on);brand.setAttribute('aria-expanded',on);if(on)m.querySelector('.salir').focus()};
    brand.addEventListener('click',e=>{e.preventDefault();abrir(!m.classList.contains('on'))});
    m.querySelector('.salir').addEventListener('click',AUTH.salir);
    document.addEventListener('click',e=>{if(m.classList.contains('on')&&!m.contains(e.target)&&!brand.contains(e.target))abrir(false)});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.classList.contains('on')){abrir(false);brand.focus()}});
  });
}
})();
