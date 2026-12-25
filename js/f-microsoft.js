/* f-microsoft.js — Outlook e Hotmail: os calendários (Microsoft Graph, Calendars.Read) e os e-mails das lojas (Mail.Read; para arquivar, Mail.ReadWrite).
   Cada coisa pede só a sua autorização; o campo «usos» diz as que a conta já tem. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {falha} = L, AUT = 'https://login.microsoftonline.com/common/oauth2/v2.0/', GR = 'https://graph.microsoft.com/v1.0/', KID = 'mundos-microsoft-id', PEDE = {agenda: 'Calendars.Read', correio: 'Mail.Read', arruma: 'Mail.ReadWrite'};
const usosDe = l => l?.usos || ['agenda'], amb = usos => ['openid offline_access User.Read', ...usos.map(u => PEDE[u])].join(' ');   /* as contas de antes do correio só tinham calendários */
const cid = () => (window.MUNDOS_MICROSOFT || L.le(KID, '') || '').trim();
const endereco = (estado, desafio, usos, mais) => AUT + 'authorize?' + new URLSearchParams({client_id: cid(), response_type: 'code', redirect_uri: L.volta, response_mode: 'query', scope: amb(usos), state: estado, code_challenge: desafio, code_challenge_method: 'S256', ...mais});
const troca = async (usos, c) => {
  const r = await L.busca(AUT + 'token', {method: 'POST', body: new URLSearchParams({client_id: cid(), scope: amb(usos), ...c})}, 'serviço da Microsoft'), x = await r.json().catch(() => ({}));
  if (!r.ok) throw falha(x.error === 'invalid_grant' || x.error === 'interaction_required' ? 'entrar' : 'microsoft', `A Microsoft recusou: ${String(x.error_description || r.status).split('\n')[0].slice(0, 160)}`); return x;
};
const guarda = async (x, l, usos) => {
  const base = {tok: x.access_token, ate: Date.now() + (x.expires_in - 120) * 1000, ...(x.refresh_token ? {ref: x.refresh_token} : {}), falta: null}; if (l) return L.poe({id: l.id, ...base});
  const q = await (await L.busca(GR + 'me?$select=mail,userPrincipalName', {headers: {Authorization: 'Bearer ' + x.access_token}}, 'Outlook')).json(), nome = q.mail || q.userPrincipalName || 'conta Microsoft', id = 'microsoft:' + nome.toLowerCase(), ja = L.uma(id), todos = [...new Set([...(ja ? usosDe(ja) : []), ...usos])];
  /* se a conta já tinha mais autorizações do que as desta chave, a próxima leitura pede uma chave com todas */
  return L.poe({id, f: 'microsoft', nome, ...base, usos: todos, ...(todos.length > usos.length ? {ate: 0} : {})});
};
/* a chave dura uma hora; renova-se com a de renovação, que dura um dia, e depois em silêncio se a conta estiver aberta no browser */
const aRenovar = {}, falhouEm = {};
const renova = l => aRenovar[l.id] = aRenovar[l.id] || (async () => {
  if (l.ref) try { return (await guarda(await troca(usosDe(l), {grant_type: 'refresh_token', refresh_token: l.ref}), l)).tok; } catch (e) { if (e.code !== 'entrar') throw e; L.poe({id: l.id, ref: null}); }
  if (Date.now() - (falhouEm[l.id] || 0) < 6e5) throw falha('entrar', '');
  const {verif, desafio} = await L.pkce(); let r; try { r = await L.calado(e => endereco(e, desafio, usosDe(l), {prompt: 'none', login_hint: l.nome})); } catch (e) { falhouEm[l.id] = Date.now(); throw e; }
  return (await guarda(await troca(usosDe(l), {grant_type: 'authorization_code', code: r.code, redirect_uri: L.volta, code_verifier: verif}), l)).tok;
})().catch(e => { if (e.code !== 'entrar') throw e; if (!L.uma(l.id)?.falta) L.poe({id: l.id, falta: 'entrar'}); throw falha('entrar', `A Microsoft pede que voltes a entrar com ${l.nome}.`, {lig: l.id}); }).finally(() => { delete aRenovar[l.id]; });
const chave = async l => { const x = L.uma(l.id) || l; return x.tok && Date.now() < x.ate ? x.tok : renova(x); };
const json = async (l, url, segunda, prefere = '', envia) => {
  const r = await L.busca(url.startsWith('http') ? url : GR + url, {headers: {Authorization: 'Bearer ' + await chave(l), Prefer: 'outlook.timezone="UTC"' + prefere, ...(envia ? {'Content-Type': 'application/json'} : {})}, ...(envia ? {method: 'POST', body: JSON.stringify(envia)} : {})}, 'Outlook');
  if (r.status === 401 && !segunda) { L.poe({id: l.id, tok: '', ate: 0}); return json(l, url, true, prefere, envia); } const x = await r.json().catch(() => ({}));
  if (!r.ok) throw falha(r.status === 429 || r.status >= 500 ? 'unavailable' : 'microsoft', `O Outlook respondeu com o erro ${r.status}${x.error?.message ? ': ' + x.error.message : ''}.`, {http: r.status}); return x;
};
const CORES = {lightBlue: '#5b9bd5', lightGreen: '#6aa84f', lightOrange: '#e69138', lightGray: '#8a8f98', lightYellow: '#d6b11f', lightTeal: '#45a5a5', lightPink: '#d5709b', lightBrown: '#a5774b', lightRed: '#d0504c'};
const utc = x => new Date(x.replace(/\.\d+$/, '') + (/(Z|[+-]\d\d:\d\d)$/.test(x) ? '' : 'Z'));
const agenda = {
  lista: async l => ((await json(l, 'me/calendars?$top=100&$select=id,name,color,hexColor,isDefaultCalendar')).value || []).map(c => ({vista: !!c.isDefaultCalendar, id: c.id, n: c.name, cor: c.hexColor || CORES[c.color], principal: !!c.isDefaultCalendar, escreve: false})),
  async eventos(l, cal, de, ate) {
    const s = []; let u = `me/calendars/${encodeURIComponent(cal)}/calendarView?` + new URLSearchParams({startDateTime: M.deIso(de).toISOString(), endDateTime: M.deIso(ate).toISOString(), $select: 'id,iCalUId,subject,location,start,end,isAllDay,webLink,isCancelled,bodyPreview,responseStatus,onlineMeeting', $orderby: 'start/dateTime', $top: '200'});
    for (let n = 0; u && n < 10; n++) { const r = await json(l, u); for (const x of r.value || []) { if (x.isCancelled || x.responseStatus?.response === 'declined') continue; const todo = !!x.isAllDay; s.push({id: x.id, uid: x.iCalUId, t: x.subject, l: x.location?.displayName, u: x.webLink, desc: x.bodyPreview, reuniao: x.onlineMeeting?.joinUrl, todo, ini: todo ? x.start.dateTime.slice(0, 10) : utc(x.start.dateTime), fim: todo ? x.end.dateTime.slice(0, 10) : utc(x.end.dateTime)}); } u = r['@odata.nextLink']; }
    return s;
  }
};
/* os e-mails. O identificador é o da própria mensagem, porque o do Outlook muda quando ela muda de pasta; o lixo electrónico fica de fora */
const correio = {
  async procura(l, de, dias) {
    const desde = Date.now() - dias * 864e5, nomes = [...new Set(de.map(d => d.split('.')[0]))], lixo = (await json(l, 'me/mailFolders/junkemail?$select=id')).id;
    const r = await json(l, 'me/messages?' + new URLSearchParams({$search: `"${nomes.map(n => 'from:' + n).join(' OR ')}"`, $select: 'id,internetMessageId,receivedDateTime,parentFolderId,from', $top: '250'}).toString().replace(/\+/g, '%20'));
    return (r.value || []).filter(m => m.parentFolderId !== lixo && +new Date(m.receivedDateTime) >= desde && de.some(d => new RegExp(`[@.]${d.replace('.', '\\.')}$`, 'i').test(m.from?.emailAddress?.address || ''))).map(m => ({id: m.internetMessageId || m.id, ref: m.id}));
  },
  async le(l, {ref}) { const m = await json(l, `me/messages/${encodeURIComponent(ref)}?$select=subject,from,receivedDateTime,body,parentFolderId,internetMessageHeaders`, false, ', outlook.body-content-type="text"'); return {de: m.from?.emailAddress?.address || '', assunto: m.subject || '', texto: m.body?.content || '', data: new Date(m.receivedDateTime), entrada: m.parentFolderId === await entradaDe(l), pub: (m.internetMessageHeaders || []).some(h => /^list-unsubscribe$/i.test(h.name))}; }
};
const entradas = {}, entradaDe = async l => entradas[l.id] = entradas[l.id] || (await json(l, 'me/mailFolders/inbox?$select=id')).id;
/* no Outlook, arquivar é mudar de pasta, e o identificador muda também */
const passa = async (l, ref, pasta) => (await json(l, `me/messages/${encodeURIComponent(ref)}/move`, false, '', {destinationId: pasta})).id;
const arruma = {arquiva: (l, {ref}) => passa(l, ref, 'archive'), repoe: (l, {ref}) => passa(l, ref, 'inbox')};
const guia = () => L.formulario('Ligar o Outlook ou o Hotmail', `<p>A Microsoft só deixa um site ler o calendário ou os e-mails com um registo teu. É grátis, mas desde Junho de 2024 pede que a conta tenha um «directório», o que obriga a passar uma vez pelo Azure.</p>
  <ol class="resp lg-passos"><li>Entra no <a href="https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noopener">registo de aplicações do Azure</a> com a tua conta Microsoft. Se disser que não tens directório, cria uma conta gratuita do <a href="https://azure.microsoft.com/free" target="_blank" rel="noopener">Azure</a>: pede um cartão para confirmar quem és.</li>
  <li>«Novo registo». Nome: Mundos. Em tipos de conta escolhe <b>qualquer directório e contas pessoais da Microsoft</b>.</li>
  <li>Em «URI de redireccionamento» escolhe <b>Aplicação de página única (SPA)</b> e junta ${L.copiavel(L.volta)}.</li>
  <li>Carrega em «Registar» e copia o «ID da aplicação (cliente)».</li></ol>
  <label>ID da aplicação<input name="id" required autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="00000000-0000-0000-0000-000000000000" pattern="\\s*[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}\\s*"></label><button class="bt cheio">Guardar e continuar</button>
  <p class="nota">Para o calendário há um caminho mais curto, sem registo: no Outlook, partilha o calendário por ligação ICS e, na Google Agenda, usa «Outros calendários», «A partir do URL». Passa a aparecer com os da Google, com algumas horas de atraso.</p>`, async v => { L.grava(KID, v.id.trim()); return true; });
L.fornecedor('microsoft', {
  nome: 'Outlook e Hotmail', sigla: 'O', agenda, correio, arruma, diz: {agenda: 'Os calendários da tua conta Microsoft, só para ler.', correio: 'O Hotmail ou o Outlook onde recebes os e-mails da Vinted ou da OLX.'}, tem: (l, uso) => usosDe(l).includes(uso), temId: () => !!cid(), guia,
  async liga(uso, l) {
    if (!L.podeSair) throw falha('sem', 'Na cópia aberta do disco não dá para entrar na Microsoft. Usa o site.'); if (!cid() && !await guia()) return null;
    const {verif, desafio} = await L.pkce(), ja = L.uma(l?.id), usos = [...new Set([...(ja ? usosDe(ja) : []), uso])]; return L.sai({f: 'microsoft', uso, usos, verif}, e => endereco(e, desafio, usos, l ? {login_hint: l.nome} : {prompt: 'select_account'}));
  },
  entra(l) { return this.liga(usosDe(l)[0], l); },
  chega: async (r, p) => { const usos = p.usos || [p.uso]; return guarda(await troca(usos, {grant_type: 'authorization_code', code: r.code, redirect_uri: L.volta, code_verifier: p.verif}), null, usos); },
  cortar: 'https://account.live.com/consent/Manage'
});
})();
