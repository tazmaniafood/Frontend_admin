/* El panel como app: abre rápido y también sin internet.
   - /api/ NUNCA se guarda aquí: pedidos, mensajes y sesión siempre van al servidor.
   - Las páginas se piden primero a internet; la copia guardada solo sale si no hay conexión.
   - Lo que lleva ?v=NN no cambia, así que sale de la copia. Al publicar se sube V junto con los ?v=. */
const V = '63', CACHE = 'palfilo-panel-' + V, LETRAS = 'palfilo-letras';
const PAGINAS = ['index.html', 'Pages/admin.html', 'Pages/cocina.html', 'Pages/entregas.html', 'Pages/todos-pedidos.html', 'Pages/mensajes.html', 'Pages/estadisticas.html'];
const PIEZAS = ['Styles/palfilo.css', 'Styles/panel.css', 'JS/app.js', 'JS/auth.js', 'JS/login.js', 'JS/data.js', 'JS/cocina.js', 'JS/entregas.js', 'JS/todos-pedidos.js', 'JS/mensajes.js', 'JS/estadisticas.js', 'IMG/Logo-palfilo-sello.png', 'IMG/Marca/logo-principal.png', 'IMG/Marca/logo-horizontal.png', 'IMG/favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...PAGINAS.map((p) => new Request(p, { cache: 'reload' })), ...PIEZAS.map((p) => p + '?v=' + V)])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('palfilo-panel-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

const guardar = (nombre, pedido, r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(nombre).then((x) => x.put(pedido, c)); } return r; };
async function pagina(pedido, url) {
  const clave = url.origin + url.pathname; /* sin ?ir=...: es la misma página */
  try { return guardar(CACHE, clave, await fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })); }
  catch { return (await caches.match(clave)) || (await caches.match('index.html')) || Response.error(); }
}
self.addEventListener('fetch', (e) => {
  const p = e.request, url = new URL(p.url);
  if (p.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) { e.respondWith(caches.match(p).then((c) => c || fetch(p).then((r) => guardar(LETRAS, p, r)))); return; }
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (p.mode === 'navigate') { e.respondWith(pagina(p, url)); return; }
  if (url.searchParams.has('v')) e.respondWith(caches.match(p).then((c) => c || fetch(p).then((r) => guardar(CACHE, p, r))));
});
