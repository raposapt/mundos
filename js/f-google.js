/* f-google.js — Google: calendários, a casa dos dados (uma pasta escondida da Drive, que só o Mundos vê) e ficheiros (a pasta «Mundos» da Drive).
   Cada coisa pede só a sua autorização, quando se liga. A Google não dá chaves duradouras a sites sem servidor: cada uma vale uma hora
   e renova-se em silêncio enquanto a conta estiver aberta no browser; se não der, pede-se um toque. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {falha} = L, G = 'https://www.googleapis.com/', A = G + 'auth/', KID = 'mundos-google-id';
const AMB = {agenda: A + 'calendar.readonly', escreve: A + 'calendar.events', dados: A + 'drive.appdata', ficheiros: A + 'drive.file', correio: A + 'gmail.readonly', arruma: A + 'gmail.modify'}; AMB.listas = AMB.ficheiros; AMB.tudo = `${AMB.dados} ${AMB.ficheiros}`;   /* a Drive para tudo: os dados e os ficheiros, num pedido só */
const PARA = {agenda: 'ler os teus calendários', escreve: 'escrever no calendário', dados: 'guardar os dados do Mundos', ficheiros: 'guardar ficheiros na tua Drive', correio: 'ler os e-mails da Vinted e da OLX', arruma: 'arquivar e-mails', listas: 'guardar listas na tua Drive', tudo: 'guardar na tua Drive os dados e os ficheiros do Mundos'};
/* a cada uso, um pedido pequeno que diz de quem é a conta, e a peça da Google que tem de estar activada */
const GM = 'https://gmail.googleapis.com/gmail/v1/users/me/', CALE = [G + 'calendar/v3/calendars/primary?fields=id', 'Google Calendar API'], DRI = [G + 'drive/v3/about?fields=user(emailAddress)', 'Google Drive API'];
const QUEM = {agenda: CALE, escreve: CALE, dados: DRI, ficheiros: DRI, correio: [GM + 'profile?fields=emailAddress', 'Gmail API']}; QUEM.arruma = QUEM.correio; QUEM.tudo = QUEM.listas = DRI;
const cid = () => (window.MUNDOS_GOOGLE || L.le(KID, '') || '').trim();

/* ---------- entrar ---------- */
const endereco = (amb, estado, mais) => 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({client_id: cid(), redirect_uri: L.volta, response_type: 'token', scope: amb, include_granted_scopes: 'true', state: estado, ...mais});
let gisP = null; const gis = () => gisP = gisP || M.corre('https://accounts.google.com/gsi/client').catch(e => { gisP = null; throw e; });
/* a janela da própria Google; se o browser não a deixar abrir, vai-se lá e volta-se */
const janela = async (amb, dica, uso) => {
  try { await gis(); } catch { return L.sai({f: 'google', uso}, e => endereco(amb, e, dica ? {login_hint: dica} : {prompt: 'select_account'})); }
  const r = await new Promise((ok, mal) => { const c = google.accounts.oauth2.initTokenClient({client_id: cid(), scope: amb, include_granted_scopes: true, prompt: dica ? '' : 'select_account', ...(dica ? {login_hint: dica} : {}), callback: ok, error_callback: mal}); c.requestAccessToken(); })
    .catch(e => { if (e?.type === 'popup_failed_to_open') return null; throw e?.type === 'popup_closed' ? falha('cancelled', '') : falha('google', 'A Google não respondeu. Tenta outra vez.'); });
  if (!r) return L.sai({f: 'google', uso}, e => endereco(amb, e, dica ? {login_hint: dica} : {prompt: 'select_account'}));
  if (r.error) throw r.error === 'access_denied' ? falha('cancelled', '') : falha('google', `A Google recusou: ${r.error_description || r.error}`); return r;
};
const fica = async (r, uso) => {
  const amb = String(r.scope || '').split(' ').filter(Boolean); if (amb.length && !AMB[uso].split(' ').every(a => amb.includes(a))) throw falha('sem', `Faltou a autorização para ${PARA[uso]}. Tenta outra vez e deixa essa caixa marcada.`);
  const c = {Authorization: 'Bearer ' + r.access_token}, q = await L.busca(QUEM[uso][0], {headers: c}, 'Google'), x = await q.json().catch(() => ({}));
  if (!q.ok) throw falha('google', /has not been used|is disabled/i.test(x.error?.message || '') ? `Falta activar a ${QUEM[uso][1]} no teu projecto da Google.` : `A Google respondeu: ${x.error?.message || q.status}`);
  const nome = x.id || x.user?.emailAddress || x.emailAddress || 'conta Google', id = 'google:' + nome, antes = L.uma(id); if (uso === 'escreve' && !antes) throw falha('outra', `Essa é a conta ${nome}, que ainda não tens aqui. Liga primeiro os calendários dela.`);
  return L.poe({id, f: 'google', nome, amb: [...new Set([...(antes?.amb || []), ...amb, ...AMB[uso].split(' ')])], tok: r.access_token, ate: Date.now() + (Math.max(300, +r.expires_in || 3600) - 120) * 1000, falta: null});
};
/* ---------- a chave de uma hora ---------- */
const aRenovar = {}, falhouEm = {};
const renova = l => aRenovar[l.id] = aRenovar[l.id] || (async () => {
  if (Date.now() - (falhouEm[l.id] || 0) < 6e5) throw 0;
  const amb = l.amb.join(' '), r = await L.calado(e => endereco(amb, e, {prompt: 'none', login_hint: l.nome}));
  return L.poe({id: l.id, tok: r.access_token, ate: Date.now() + (Math.max(300, +r.expires_in || 3600) - 120) * 1000, falta: null}).tok;
})().catch(e => { if (e !== 0) falhouEm[l.id] = Date.now(); if (navigator.onLine === false) throw falha('rede', 'Estás sem Internet.'); if (!L.uma(l.id)?.falta) L.poe({id: l.id, falta: 'entrar'}); throw falha('entrar', `A Google pede que voltes a entrar com ${l.nome}.`, {lig: l.id}); }).finally(() => { delete aRenovar[l.id]; });
const chave = async l => { const x = L.uma(l.id) || l; return x.tok && Date.now() < x.ate ? x.tok : renova(x); };
const api = async (l, url, o = {}, segunda) => {
  const r = await L.busca(url.startsWith('http') ? url : G + url, {...o, headers: {Authorization: 'Bearer ' + await chave(l), ...o.headers}}, 'Google');
  if (r.status === 401 && !segunda) { L.poe({id: l.id, tok: '', ate: 0}); return api(l, url, o, true); }
  if (r.ok) return r; const t = await r.text().catch(() => ''); let m = ''; try { m = JSON.parse(t).error?.message || ''; } catch {}
  if (r.status === 403 && /storageQuota/i.test(t)) throw falha('sem-espaco', 'A tua Drive está cheia.');
  if (r.status === 403 && /has not been used|is disabled/i.test(m)) throw falha('google', 'Falta activar essa API no teu projecto da Google.');
  if (r.status === 403 && /insufficient|scope/i.test(m)) throw falha('sem', 'Falta a autorização para isto. Liga outra vez, em Definições.');
  throw falha(r.status === 404 ? 'longe' : r.status === 429 || r.status >= 500 ? 'unavailable' : 'google', r.status === 404 ? url.startsWith(GM) ? 'Esse e-mail já não está no Gmail.' : 'Já não está na tua Drive.' : `A Google respondeu com o erro ${r.status}${m ? ': ' + m : ''}.`, {http: r.status});
};
const json = async (l, url, o) => (await api(l, url, o)).json();
const corpo = o => ({headers: {'Content-Type': 'application/json'}, body: JSON.stringify(o)});

/* ---------- calendários ---------- */
const CAL = 'calendar/v3/', enc = encodeURIComponent;
const agenda = {
  lista: async l => ((await json(l, CAL + 'users/me/calendarList?maxResults=250&fields=items(id,summary,summaryOverride,backgroundColor,primary,accessRole,selected)')).items || []).map(c => ({vista: !!(c.primary || c.selected), id: c.id, n: c.summaryOverride || c.summary, cor: c.backgroundColor, principal: !!c.primary, escreve: ['owner', 'writer'].includes(c.accessRole)})),
  async eventos(l, cal, de, ate) {
    const s = []; let pag = ''; do {
      const r = await json(l, `${CAL}calendars/${enc(cal)}/events?` + new URLSearchParams({timeMin: M.deIso(de).toISOString(), timeMax: M.deIso(ate).toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '250', fields: 'nextPageToken,items(id,iCalUID,status,summary,description,location,htmlLink,hangoutLink,start,end,attendees(self,responseStatus))', ...(pag ? {pageToken: pag} : {})}));
      for (const x of r.items || []) { if (x.status === 'cancelled' || !x.start || (x.attendees || []).some(a => a.self && a.responseStatus === 'declined')) continue; const todo = !x.start.dateTime; s.push({id: x.id, uid: x.iCalUID, t: x.summary, l: x.location, u: x.htmlLink, desc: x.description, reuniao: x.hangoutLink, todo, ini: todo ? x.start.date : new Date(x.start.dateTime), fim: todo ? x.end?.date : new Date(x.end?.dateTime || x.start.dateTime)}); }
      pag = r.nextPageToken;
    } while (pag && s.length < 2000); return s;
  },
  cria: async (l, cal, e) => (await json(l, `${CAL}calendars/${enc(cal)}/events?fields=id`, {method: 'POST', ...corpo({summary: e.t, location: e.l || undefined, description: e.desc, start: {dateTime: e.ini, timeZone: e.fuso}, end: {dateTime: e.fim, timeZone: e.fuso}, ...(e.regra ? {recurrence: ['RRULE:' + e.regra]} : {}), ...(e.aviso ? {reminders: {useDefault: false, overrides: [{method: 'popup', minutes: e.aviso}]}} : {})})})).id,
  apaga: async (l, cal, id) => { try { await api(l, `${CAL}calendars/${enc(cal)}/events/${enc(id)}`, {method: 'DELETE'}); } catch (e) { if (e.code !== 'longe' && e.http !== 410) throw e; } },
  /* escrever é outra autorização, que só se pede quando alguém o escolhe */
  podeEscrever: l => (l.amb || []).includes(AMB.escreve), pedeEscrever: async l => { await fica(await janela(AMB.escreve, l.nome, 'escreve'), 'escreve'); return agenda.podeEscrever(L.uma(l.id)); }
};

/* ---------- a casa dos dados, na pasta escondida ---------- */
const FI = 'drive/v3/files', SO = G + 'upload/drive/v3/files';
const dados = {
  onde: 'numa pasta escondida da tua Drive, que só o Mundos lê',
  lista: async l => ((await json(l, `${FI}?spaces=appDataFolder&pageSize=1000&orderBy=createdTime&fields=files(id,name,md5Checksum)`)).files || []).filter(f => /^m-.*\.json$/.test(f.name)).map(f => ({nome: f.name.slice(2, -5), id: f.id, v: f.md5Checksum})),
  le: async (l, f) => (await api(l, `${FI}/${f.id}?alt=media`)).text(),
  /* a Drive não sabe recusar uma escrita atrasada: confirma-se a versão mesmo antes. Se ainda assim duas se cruzarem, a ronda seguinte junta o que faltar. */
  async escreve(l, nome, texto, f) {
    if (f) { const agora = (await json(l, `${FI}/${f.id}?fields=md5Checksum`)).md5Checksum; if (agora !== f.v) throw falha('conflito', ''); const r = await (await api(l, `${SO}/${f.id}?uploadType=media&fields=id,md5Checksum`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: texto})).json(); return {nome, id: r.id, v: r.md5Checksum}; }
    const c = new FormData(); c.append('metadata', new Blob([JSON.stringify({name: `m-${nome}.json`, parents: ['appDataFolder'], mimeType: 'application/json'})], {type: 'application/json'})); c.append('file', new Blob([texto], {type: 'application/json'}));
    const r = await (await api(l, `${SO}?uploadType=multipart&fields=id,md5Checksum`, {method: 'POST', body: c})).json(); return {nome, id: r.id, v: r.md5Checksum};
  }
};

/* ---------- ficheiros, numa pasta à vista ---------- */
const PASTA = 'application/vnd.google-apps.folder', pastas = {};
const pasta = (l, nome, pai) => { const k = l.id + '/' + (pai || '') + '/' + nome; return pastas[k] = pastas[k] || (async () => {
  const q = `name='${nome.replace(/'/g, "\\'")}' and mimeType='${PASTA}' and trashed=false${pai ? ` and '${pai}' in parents` : ''}`, f = (await json(l, `${FI}?fields=files(id)&q=${enc(q)}`)).files?.[0]; if (f) return f.id;
  return (await json(l, `${FI}?fields=id`, {method: 'POST', ...corpo({name: nome, mimeType: PASTA, ...(pai ? {parents: [pai]} : {})})})).id;
})().catch(e => { delete pastas[k]; throw e; }); };
const ficheiros = {
  max: 5e9, onde: 'na pasta «Mundos» da tua Drive',
  async sobe(l, b, nome, tipo, passo) {
    const r = await api(l, `${SO}?uploadType=resumable&fields=id`, {method: 'POST', headers: {'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': b.type || 'application/octet-stream'}, body: JSON.stringify({name: nome, parents: [await pasta(l, tipo, await pasta(l, 'Mundos'))]})});
    const x = await L.envia(r.headers.get('Location'), 'PUT', {}, b, passo); if (!x.ok) throw falha('unavailable', `A Drive respondeu com o erro ${x.status}.`); return JSON.parse(x.texto).id;
  },
  baixa: async (l, ref, passo) => L.recebe(await api(l, `${FI}/${ref}?alt=media`, {prazo: 6e5}), passo),
  apaga: async (l, ref) => { await api(l, `${FI}/${ref}`, {method: 'PATCH', ...corpo({trashed: true})}); },   /* vai para o lixo da Drive, de onde se recupera */
  async uso(l) { const q = (await json(l, 'drive/v3/about?fields=storageQuota(limit,usage)')).storageQuota || {}; return {limite: +q.limit || 0, usado: +q.usage || 0}; }
};

/* ---------- correio ---------- */
const deB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const partes = p => p ? [p, ...(p.parts || []).flatMap(partes)] : [];
/* o HTML passa a texto num documento à parte, que não corre nem vai buscar nada */
const semHtml = h => { const d = new DOMParser().parseFromString(h.replace(/<(?:br|\/p|\/div|\/tr|\/h\d|\/li)\b[^>]*>/gi, '$&\n'), 'text/html'); d.querySelectorAll('style,script,title').forEach(x => x.remove()); return (d.body?.textContent || '').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n').trim(); };
const correio = {
  procura: async (l, de, dias) => (await json(l, GM + 'messages?' + new URLSearchParams({q: `from:(${de.join(' OR ')}) newer_than:${dias}d`, maxResults: '300', fields: 'messages(id)'}))).messages || [],
  async le(l, {id}) {
    const m = await json(l, `${GM}messages/${enc(id)}?format=full&fields=id,internalDate,labelIds,snippet,payload`), c = n => (m.payload?.headers || []).find(h => h.name.toLowerCase() === n)?.value || '', ps = partes(m.payload), de = t => ps.find(p => p.mimeType === t && p.body?.data)?.body.data;
    const t = de('text/plain'), h = de('text/html'); return {de: c('from'), assunto: c('subject'), data: new Date(+m.internalDate), texto: t ? deB64(t) : h ? semHtml(deB64(h)) : m.snippet || '', entrada: (m.labelIds || []).includes('INBOX'), pub: (m.labelIds || []).includes('CATEGORY_PROMOTIONS') || !!c('list-unsubscribe')};
  }
};
/* arquivar é tirar da caixa de entrada; a autorização da Google para isto não deixa apagar de vez */
const etiqueta = (l, id, o) => api(l, `${GM}messages/${enc(id)}/modify?fields=id`, {method: 'POST', ...corpo(o)});
const arruma = {arquiva: async (l, {id}) => { await etiqueta(l, id, {removeLabelIds: ['INBOX']}); return id; }, repoe: async (l, {id}) => { await etiqueta(l, id, {addLabelIds: ['INBOX']}); return id; }};

/* ---------- listas: um ficheiro para cada uma, na pasta «Mundos/Listas», que se partilha sozinho (partilha.js) ---------- */
/* com esta autorização o Mundos só vê os ficheiros que criou. O de outra pessoa, mesmo partilhado, só se abre depois de escolhido na janela da Google. */
const pessoasDe = i => `${FI}/${enc(i)}/permissions`;
const listas = {
  espera: 2500, onde: 'num ficheiro só dela, na pasta «Mundos» da tua Drive', cartao: r => `https://drive.google.com/file/d/${enc(r.i)}/view`,
  async cria(l, nome, texto) {
    const c = new FormData(); c.append('metadata', new Blob([JSON.stringify({name: nome.replace(/[\\/]/g, '-') + '.mundos.json', parents: [await pasta(l, 'Listas', await pasta(l, 'Mundos'))], mimeType: 'application/json'})], {type: 'application/json'})); c.append('file', new Blob([texto], {type: 'application/json'}));
    return {i: (await (await api(l, `${SO}?uploadType=multipart&fields=id`, {method: 'POST', body: c})).json()).id};
  },
  async le(l, r, v) {
    const m = await json(l, `${FI}/${enc(r.i)}?supportsAllDrives=true&fields=md5Checksum,trashed,ownedByMe,capabilities(canEdit)`); if (m.trashed) throw falha('sumiu', 'O ficheiro desta lista está no lixo da Google Drive.');
    const o = {v: m.md5Checksum, meu: !!m.ownedByMe, soLe: m.capabilities?.canEdit === false}; return o.v === v ? {...o, igual: 1} : {...o, texto: await (await api(l, `${FI}/${enc(r.i)}?alt=media&supportsAllDrives=true`)).text()};
  },
  async escreve(l, r, texto, v) { if ((await json(l, `${FI}/${enc(r.i)}?supportsAllDrives=true&fields=md5Checksum`)).md5Checksum !== v) throw falha('conflito', ''); return (await (await api(l, `${SO}/${enc(r.i)}?uploadType=media&supportsAllDrives=true&fields=md5Checksum`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: texto})).json()).md5Checksum; },
  convida: (l, r, mail, msg) => json(l, `${pessoasDe(r.i)}?` + new URLSearchParams({sendNotificationEmail: 'true', emailMessage: msg, fields: 'id'}), {method: 'POST', ...corpo({type: 'user', role: 'writer', emailAddress: mail})}),
  pessoas: async (l, r) => ((await json(l, `${pessoasDe(r.i)}?fields=permissions(id,type,role,emailAddress,displayName)`)).permissions || []).map(p => ({id: p.id, nome: p.emailAddress || p.displayName || (p.type === 'anyone' ? 'Qualquer pessoa com a ligação' : p.type), dono: p.role === 'owner'})),
  tira: (l, r, id) => api(l, `${pessoasDe(r.i)}/${enc(id)}`, {method: 'DELETE'}),
  /* a janela da Google, já no ficheiro certo: escolhê-lo é o que dá ao Mundos licença para o abrir */
  async escolhe(l, r) {
    try { if (!window.gapi) await M.corre('https://apis.google.com/js/api.js'); await new Promise((ok, mal) => gapi.load('picker', {callback: ok, onerror: mal, timeout: 15000, ontimeout: mal})); } catch { throw falha('rede', 'Não consegui abrir a janela da Google.'); }
    const t = await chave(l), P = google.picker; return new Promise(ok => { const v = new P.DocsView(P.ViewId.DOCS).setMode(P.DocsViewMode.LIST).setFileIds(r.i), b = new P.PickerBuilder().addView(v).setOAuthToken(t).setAppId(cid().split('-')[0]).setOrigin(location.origin).setLocale('pt-PT').setTitle('Escolhe o ficheiro da lista'); if (window.MUNDOS_GOOGLE_CHAVE) b.setDeveloperKey(window.MUNDOS_GOOGLE_CHAVE);
      b.setCallback(x => { if (x.action === P.Action.PICKED) ok((x.docs || []).some(d => d.id === r.i)); else if (x.action === P.Action.CANCEL) ok(false); }).build().setVisible(true); });
  }
};

/* ---------- o ID: enquanto não houver, mostram-se os passos ---------- */
const origem = location.origin, C = 'https://console.cloud.google.com/';
const guia = () => L.formulario('Ligar a Google', `<p>A Google só deixa um site ler a tua agenda ou a tua Drive com um identificador teu, que se cria uma vez e é grátis. São uns dez minutos, num computador.</p>
  <ol class="resp lg-passos"><li>Abre <a href="${C}projectcreate" target="_blank" rel="noopener">um projecto novo</a>, com o nome «Mundos», e carrega em «Criar».</li>
  <li>Activa as duas peças: <a href="${C}apis/library/calendar-json.googleapis.com" target="_blank" rel="noopener">Google Calendar API</a> e <a href="${C}apis/library/drive.googleapis.com" target="_blank" rel="noopener">Google Drive API</a>. Para o Mundos ler as vendas da Vinted e da OLX, junta a <a href="${C}apis/library/gmail.googleapis.com" target="_blank" rel="noopener">Gmail API</a>. Para entrares em listas que outros partilhem contigo, a <a href="${C}apis/library/picker.googleapis.com" target="_blank" rel="noopener">Google Picker API</a>. Em cada uma, confirma que o projecto lá em cima é o «Mundos» e carrega em «Activar».</li>
  <li>Abre a <a href="${C}auth/overview" target="_blank" rel="noopener">Google Auth Platform</a> e carrega em «Começar». Nome da aplicação: Mundos. Em «Público-alvo» escolhe <b>Externo</b>. Põe o teu e-mail nos dois contactos.</li>
  <li>Em <a href="${C}auth/audience" target="_blank" rel="noopener">Público-alvo</a>, carrega em «Publicar aplicação», para ficar <b>em produção</b>. Assim a autorização não caduca ao fim de sete dias. Se o botão estiver apagado, preenche primeiro a <a href="${C}auth/branding" target="_blank" rel="noopener">Marca</a>: página inicial ${L.copiavel(origem + location.pathname)}, política de privacidade ${L.copiavel(new URL('privacidade.html', location.href).href)}, termos ${L.copiavel(new URL('privacidade.html#condicoes', location.href).href)} e domínio autorizado ${L.copiavel(location.hostname)}. Se mesmo assim não der, junta o teu e-mail em «Utilizadores de teste»: funciona na mesma, mas pode pedir que voltes a autorizar todas as semanas.</li>
  <li>Em <a href="${C}auth/clients" target="_blank" rel="noopener">Clientes</a>, «Criar cliente», tipo <b>Aplicação Web</b>. Em «Origens JavaScript autorizadas» junta ${L.copiavel(origem)}. Em «URIs de redireccionamento autorizados» junta ${L.copiavel(L.volta)}.</li>
  <li>Carrega em «Criar» e copia o «ID de cliente», que acaba em «.apps.googleusercontent.com». O segredo não faz falta.</li></ol>
  <label>ID de cliente<input name="id" required autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="123…apps.googleusercontent.com" pattern="\\s*[\\w.\\-]+\\.apps\\.googleusercontent\\.com\\s*"></label><button class="bt cheio">Guardar e continuar</button>
  <p class="nota">Não é uma senha: fica neste aparelho e, se o puseres em js/config.js, serve para todos os teus aparelhos. Ao entrar, a Google avisa que não verificou esta aplicação. É a tua: «Avançadas» e «Aceder a Mundos».</p>`, async v => { L.grava(KID, v.id.trim()); return true; });

L.fornecedor('google', {
  nome: 'Google', sigla: 'G', agenda, dados, ficheiros, correio, arruma, listas, diz: {agenda: 'Google Agenda, uma conta de cada vez, quantas quiseres.', dados: 'Uma pasta escondida da tua Drive.', ficheiros: 'A pasta «Mundos» da tua Drive.', listas: 'Partilhas com quem tiver conta Google.', correio: 'O Gmail onde recebes os e-mails da Vinted e da OLX.'},
  temId: () => !window.MUNDOS_GOOGLE && !!cid(), prepara: () => { if (cid()) gis().catch(() => {}); }, guia,
  /* l: uma conta que já cá está, para lhe juntar um uso ou voltar a entrar */
  async liga(uso, l) {
    if (!L.podeSair) throw falha('sem', 'Na cópia aberta do disco não dá para entrar na Google. Usa o site.');
    if (!cid()) { if (!await guia()) return null; }
    return fica(await janela(AMB[uso], l?.nome, uso), uso);
  },
  entra: async l => { delete falhouEm[l.id]; const uso = ['agenda', 'dados', 'ficheiros', 'correio'].find(u => l.amb.includes(AMB[u])); return fica(await janela(l.amb.join(' '), l.nome, uso), uso); },
  chega: (r, p) => fica(r, p.uso), tem: (l, uso) => !!AMB[uso] && AMB[uso].split(' ').every(a => (l.amb || []).includes(a)),
  /* desligar aqui não tira o acesso aos outros aparelhos; quem quiser cortar tudo fá-lo na conta */
  cortar: 'https://myaccount.google.com/permissions'
});
})();
