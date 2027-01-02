/* sw.js — só no site. Duas coisas: abrir sem rede, e receber os ficheiros do menu «Partilhar» do telemóvel.
   Com rede pergunta sempre ao servidor se há versão nova, para nunca misturar ficheiros de duas versões; a cópia guardada só serve quando a rede falha. */
const CAIXA = 'mundos-roupauso0001';
const FICHEIROS = ['./', 'manifest.webmanifest', 'css/artigos.css', 'css/calendario.css', 'css/directo.css', 'css/dossiers.css', 'css/estudio.css', 'css/leitor.css', 'css/ligacoes.css', 'css/magia.css', 'css/mundos.css', 'css/pauta.css', 'css/tarefas.css', 'js/abc.js', 'js/agenda.js', 'js/arranque.js', 'js/boneco.js', 'js/brief.js', 'js/calendario.js', 'js/casa.js', 'js/catalogo.js', 'js/cenas.js', 'js/config.js', 'js/criador.js', 'js/dados-casa.js', 'js/dados-ciencia.js', 'js/dados-corpo.js', 'js/dados-desporto.js', 'js/dados-linguas.js', 'js/dados-musica.js', 'js/dados-mutopia.js', 'js/dedos.js', 'js/directo.js', 'js/dossiers.js', 'js/drives.js', 'js/estante.js', 'js/estudio-motor.js', 'js/f-github.js', 'js/f-google.js', 'js/f-ia.js', 'js/f-microsoft.js', 'js/f-nextcloud.js', 'js/f-zotero.js', 'js/foco.js', 'js/fotos-roupa.js', 'js/guardar.js', 'js/imslp.js', 'js/instalar.js', 'js/jogador.js', 'js/leitor.js', 'js/ligacoes.js', 'js/listas.js', 'js/m-artigos.js', 'js/m-casa.js', 'js/m-ciencia.js', 'js/m-corpo.js', 'js/m-desporto.js', 'js/m-estante.js', 'js/m-falar.js', 'js/m-ia.js', 'js/m-instrumentos.js', 'js/m-inventario.js', 'js/m-lar.js', 'js/m-ligacoes.js', 'js/m-musica.js', 'js/m-roupa.js', 'js/magia.js', 'js/marcas.js', 'js/mundos.js', 'js/notas.js', 'js/nucleo.js', 'js/painel.js', 'js/partilha.js', 'js/pauta.js', 'js/pdf.js', 'js/pdf.trabalho.js', 'js/porta.js', 'js/poses.js', 'js/riscos.js', 'js/rosto.js', 'js/roupa-uso.js', 'js/servicos.js', 'js/sons.js', 'js/sugestoes.js', 'js/tarefas.js', 'js/tempo-arte.js', 'js/tempo.js', 'js/vendas.js', 'icones/180.png', 'icones/192.png', 'icones/512.png', 'icones/mascara-512.png'];
/* os sons gravados são pesados: guardam-se quando se usam pela primeira vez, numa caixa que só muda se eles mudarem */
const CAIXA_SONS = 'mundos-sons-cbc73e2978', eSom = p => /\/js\/som-[a-z]+\.js$|\/libs\//.test(p);   /* e as bibliotecas pesadas, que trazem a versão no nome da pasta */
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAIXA).then(c => Promise.allSettled(FICHEIROS.map(f => c.add(new Request(f, {cache: 'reload'})))))); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CAIXA && k !== CAIXA_SONS && k !== 'arquivo-briefs') await caches.delete(k); await self.clients.claim(); })()));
/* a mesma pequena base que a página usa (estante.js) */
const guarda = x => new Promise((ok, mal) => {
  const r = indexedDB.open('mundos-ficheiros', 1);
  r.onupgradeneeded = () => { for (const s of ['pastas', 'ficheiros', 'chegada']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
  r.onerror = () => mal(r.error); r.onsuccess = () => { const t = r.result.transaction('chegada', 'readwrite'); t.objectStore('chegada').put(x, Date.now() + Math.random().toString(36).slice(2, 6)); t.oncomplete = () => { r.result.close(); ok(); }; t.onerror = () => mal(t.error); };
});
/* tocar num aviso traz o Mundos para a frente */
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => { const j = (await self.clients.matchAll({type: 'window', includeUncontrolled: true}))[0]; return j ? j.focus() : self.clients.openWindow('./'); })()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/partilha')) { e.respondWith((async () => { try { const f = await e.request.formData(); for (const x of f.getAll('ficheiros')) if (x?.name) await guarda({nome: x.name, b: x}); } catch (x) { console.warn('partilha', x); } return Response.redirect('./#instrumentos-estante-chegou', 303); })()); return; }
  if (e.request.method !== 'GET' || u.pathname.endsWith('/volta.html')) return;   /* a página de regresso traz códigos no endereço: nunca se guarda */
  if (eSom(u.pathname)) { e.respondWith((async () => { const c = await caches.open(CAIXA_SONS), g = await c.match(e.request); if (g) return g; const r = await fetch(e.request, {cache: 'no-cache'}); if (r.ok && r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; })()); return; }
  e.respondWith((async () => {
    const c = await caches.open(CAIXA);
    try { const r = await fetch(e.request, {cache: 'no-cache'}); if (r.ok && r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; }
    catch (x) { const g = await c.match(e.request, {ignoreSearch: true}) || (e.request.mode === 'navigate' && await c.match('./')); if (g) return g; throw x; }
  })());
});
