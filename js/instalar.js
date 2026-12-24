/* instalar.js — só no site: instala-se como aplicação no telemóvel, no tablet e no computador, abre sem rede,
   e recebe PDF pelo menu «Partilhar» ou por «Abrir com». Dentro do Claude e na cópia local não faz nada. */
(() => {
const M = window.M, TESTE = !!window.MUNDOS_TESTE;
if (window.claude?.use || !(location.protocol === 'https:' || TESTE && location.hostname === 'localhost')) return;
const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l);
const a = document.createElement('link'); a.rel = 'apple-touch-icon'; a.href = 'icones/180.png'; document.head.appendChild(a);
if (navigator.serviceWorker) {
  const havia = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(e => console.warn('sem rede não abre', e));
  /* saiu uma versão nova enquanto a página estava aberta: diz-se, e recarrega quem quiser. Se a página já abriu com ela, não há nada a dizer. */
  const minha = fetch('sw.js', {cache: 'no-cache'}).then(r => r.ok ? r.text() : '').then(t => (t.match(/mundos-[0-9a-f]+/) || [''])[0], () => '');
  const pronto = c => !c || c.state === 'activated' ? 0 : new Promise(ok => c.addEventListener('statechange', () => c.state === 'activated' && ok()));      /* só então a cópia antiga já foi apagada */
  if (havia) navigator.serviceWorker.addEventListener('controllerchange', async () => { const v = await minha; await pronto(navigator.serviceWorker.controller); if (v && (await caches.keys()).includes(v)) return; M.avisa('Há uma versão nova do Mundos.', 'Recarregar', () => location.reload()); });
}
let pedido = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; M.avisaInstala?.(); }); addEventListener('appinstalled', () => { pedido = null; M.avisa('Instalado. Procura «Mundos» nas tuas aplicações.'); });
const posta = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone, maca = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
M.instala = {pinta(el) {
  if (posta()) { el.innerHTML = '<p>Estás na aplicação. No Android, qualquer PDF que partilhes com «Mundos» entra nas tuas partituras.</p>'; return; }
  el.innerHTML = pedido ? '<button class="bt cheio" data-ja>Instalar neste aparelho</button><p class="nota">Fica com ícone próprio, abre sem rede, e no Android aparece no menu «Partilhar» para receber PDF.</p>'
    : maca ? '<p>No iPhone ou no iPad: abre esta página no Safari, toca em Partilhar e escolhe <b>Adicionar ao ecrã principal</b>.</p>' : '<p>No menu do browser, escolhe <b>Instalar aplicação</b> ou <b>Adicionar ao ecrã principal</b>. Fica com ícone próprio e abre sem rede.</p>';
  const b = el.querySelector('[data-ja]'); if (b) b.onclick = async () => { const p = pedido; pedido = null; await p.prompt(); el.isConnected && M.instala.pinta(el); };
  M.avisaInstala = () => el.isConnected && M.instala.pinta(el);
}};
/* «Abrir com Mundos», no computador */
window.launchQueue?.setConsumer(async p => { if (!p.files?.length) return; const f = await Promise.all(p.files.map(h => h.getFile())), r = await M.estante.junta(f); if (r.novos.length) { M.avisa(r.novos.length === 1 ? 'Está na estante.' : `${r.novos.length} ficheiros na estante.`); M.ir('instrumentos-estante' + (r.novos.length === 1 ? '-' + r.novos[0] : '')); } });
})();
