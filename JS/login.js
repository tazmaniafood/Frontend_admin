/* Inicio de sesión: valida con PF_AUTH y entra al panel (Pages/admin.html). */
(()=>{
const DESTINO='Pages/'+(PF_AUTH.destino()||'admin.html');
if(PF_AUTH.activa()){location.replace(DESTINO);return}
const f=document.getElementById('login'),err=document.getElementById('err'),
      u=document.getElementById('usuario'),c=document.getElementById('clave'),ver=document.getElementById('ver');
ver.addEventListener('click',()=>{const o=c.type==='password';c.type=o?'text':'password';ver.textContent=o?'Ocultar':'Ver';ver.setAttribute('aria-pressed',o)});
document.body.classList.add('retomando');
PF_AUTH.retomar().then(ok=>{if(ok)return location.replace(DESTINO);document.body.classList.remove('retomando');if(matchMedia('(hover: hover)').matches)u.focus()});
if(PF_AUTH.muestra){f.classList.add('muestra');document.querySelector('.login .sub').textContent='Esta es la muestra, con pedidos inventados. El panel de verdad está en admin.palfilo.com.';f.querySelector('.go').textContent='Ver la muestra'}
f.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!PF_AUTH.muestra&&(!u.value.trim()||!c.value)){err.textContent='Escribe tu usuario y contraseña.';return}
  const go=f.querySelector('.go');go.disabled=true;err.textContent='';
  const mal=await PF_AUTH.login(u.value,c.value);go.disabled=false;
  if(!mal)return location.replace(DESTINO);
  err.textContent=mal;c.value='';c.focus();
});
})();
