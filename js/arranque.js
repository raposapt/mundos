/* arranque.js — última peça: abre a vista e liga os dados. */
(() => {
const M = window.M;
/* aplicação de computador: atalho global e avisos quando um bloco começa */
const ATALHO = 'Alt+Shift+M'; let dt = null, pronto = false;
const icone = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#1d4fa3'; x.beginPath(); x.roundRect(0, 0, 256, 256, 54); x.fill(); x.fillStyle = '#ffcf5c'; x.beginPath(); x.moveTo(64, 214); x.lineTo(64, 116); x.arc(128, 116, 64, Math.PI, 0); x.lineTo(192, 214); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 13; x.stroke(); x.beginPath(); x.moveTo(128, 52); x.lineTo(128, 214); x.moveTo(64, 128); x.lineTo(192, 128); x.lineWidth = 9; x.stroke(); return c.toDataURL('image/png'); };
const regista = async () => { try { pronto = await dt.globalShortcut.register(ATALHO, () => { dt.window.show().catch(() => {}); M.ir('painel'); }); } catch { pronto = false; } return pronto; };
M.desktop = {
  notifica(t) { if (M.avisos) return M.avisos.mostra(t); if (dt?.notification) dt.permissions.state('notifications').then(s => s === 'granted' && dt.notification.show({body: t})).catch(() => {}); },
  async pinta(el) {
    if (!el) return; const d = dt || await M.usa('desktop'), e = await d?.install?.state().catch(() => 'unavailable');
    if (d?.fs || d?.globalShortcut) { el.innerHTML = pronto ? `<p>Atalho ligado: <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd> traz o painel para a frente.</p>` : '<button class="bt cheio">Ligar o atalho e os avisos</button><p class="nota">O Claude pede-te autorização para cada um.</p>'; const b = el.querySelector('button'); if (b) b.onclick = async () => { const s = await d.permissions.request(['shortcuts', 'notifications']).catch(() => ({})); if (s.shortcuts === 'granted') await regista(); M.avisa(pronto ? 'Atalho ligado: Alt+Shift+M.' : 'Não consegui registar o atalho. Pode estar ocupado por outro programa.'); M.desktop.pinta(el); }; }
    else if (e === 'available') { el.innerHTML = '<button class="bt cheio">Instalar como aplicação</button>'; el.querySelector('button').onclick = () => d.install.request().then(r => M.avisa(r === 'installed' ? 'A instalar. Abre a aplicação Mundos e volta a este ecrã para ligar o atalho.' : 'Instalação cancelada.')).catch(() => M.avisa('Não consegui abrir a instalação.')); }
    else if (e === 'installed') { el.innerHTML = '<p>A aplicação já está instalada neste computador. Abre-a para ligares o atalho.</p>'; if (d.install.open) { el.insertAdjacentHTML('beforeend', '<button class="bt">Abrir a aplicação</button>'); el.querySelector('button').onclick = () => d.install.open().catch(() => {}); } }
    else el.innerHTML = '<p class="nota">A instalação faz-se na aplicação Claude para computador: abre lá esta página e volta a este ecrã. No telemóvel, usa a Google Agenda: cada bloco leva a ligação para o mundo certo.</p>';
  }
};
/* no site, os avisos do browser: escolha deste aparelho, e só quando a página está aberta mas não à vista */
const KA = 'mundos-avisos'; M.avisos = !window.claude?.use && window.Notification && isSecureContext ? {
  ligados: () => Notification.permission === 'granted' && localStorage.getItem(KA) === '1',
  async liga(sim) { if (sim && await Notification.requestPermission() !== 'granted') { M.avisa('O browser não deixou. Autoriza as notificações deste site nas definições dele.'); sim = false; } try { sim ? localStorage.setItem(KA, '1') : localStorage.removeItem(KA); } catch {} return sim; },
  async mostra(t) { if (!M.avisos.ligados() || !document.hidden) return; const o = {tag: 'mundos-bloco', icon: 'icones/192.png', lang: 'pt-PT'}; try { const r = await navigator.serviceWorker?.getRegistration(); if (r?.active) return await r.showNotification(t, o); const n = new Notification(t, o); n.onclick = () => { focus(); n.close(); }; } catch (e) { console.warn('aviso', e); } }
} : null;
M.usa('desktop').then(async d => { if (!d?.window) return; dt = d; d.app.dock.setIcon(icone()).catch(() => {}); const s = await d.permissions.state().catch(() => ({})); if (s.shortcuts === 'granted') regista(); });
/* sem a aplicação instalada, o atalho só funciona com esta página em primeiro plano */
addEventListener('keydown', e => { if (e.altKey && e.shiftKey && e.code === 'KeyM' && !pronto) { e.preventDefault(); M.ir('painel'); M.avisa('Este atalho só chama o painel de outros programas na aplicação instalada.', 'Como instalar', () => M.ir('definicoes')); } });
M.lig?.chega();   /* se se vem de autorizar um serviço, acaba-se de o ligar */
M.rota(); M.ligaDados().then(() => { M.dossiers.arranca(); let f = false; const go = () => { if (f) return; f = true; clearInterval(s); M.agenda.arranca(); }, s = setInterval(() => { if (!['liga', 'lento'].includes(M.sinc)) go(); }, 300); setTimeout(go, 9000); });
})();
