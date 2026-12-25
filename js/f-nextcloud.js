/* f-nextcloud.js — a nuvem da própria pessoa: calendários (CalDAV), a casa dos dados e os ficheiros (WebDAV).
   O Nextcloud só responde a outro site com a aplicação WebAppPassword instalada e este endereço autorizado nela. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {falha} = L, enc = encodeURIComponent, D = 'DAV:', C = 'urn:ietf:params:xml:ns:caldav';
const dav = async (l, metodo, cam, o = {}) => {
  const {aceita = [], ...resto} = o, r = await L.busca(l.base + '/remote.php/dav/' + cam, {method: metodo, credentials: 'omit', ...resto, headers: {Authorization: 'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(l.u + ':' + l.p))), ...o.headers}}, 'Nextcloud').catch(e => { if (e.code === 'rede' && navigator.onLine !== false) throw falha('rede', 'O Nextcloud não respondeu. Pode estar desligado, ou falta autorizar este site na aplicação WebAppPassword.'); throw e; });
  if (r.ok || aceita.includes(r.status)) return r;
  if (r.status === 401) { L.uma(l.id) && L.poe({id: l.id, falta: 'entrar'}); throw falha('entrar', 'O Nextcloud não aceitou o utilizador ou a senha de aplicação.', {lig: l.id}); }
  throw falha(r.status === 404 ? 'longe' : r.status === 412 ? 'conflito' : r.status === 507 ? 'sem-espaco' : 'unavailable', r.status === 404 ? 'Já não está no teu Nextcloud.' : r.status === 507 ? 'O teu Nextcloud está cheio.' : `O Nextcloud respondeu com o erro ${r.status}.`, {http: r.status});
};
const xml = async r => { const d = new DOMParser().parseFromString(await r.text(), 'application/xml'); return [...d.getElementsByTagNameNS(D, 'response')].map(x => { const um = (ns, n) => x.getElementsByTagNameNS(ns, n)[0]; return {href: decodeURIComponent(um(D, 'href')?.textContent || ''), t: (ns, n) => um(ns, n)?.textContent || '', tem: (ns, n) => !!um(ns, n), todos: (ns, n) => [...x.getElementsByTagNameNS(ns, n)]}; }); };
const pede = (l, metodo, cam, prof, corpo) => dav(l, metodo, cam, {headers: {Depth: String(prof), 'Content-Type': 'application/xml; charset=utf-8'}, body: '<?xml version="1.0" encoding="utf-8"?>' + corpo}).then(xml);

/* ---------- calendários ---------- */
const casaCal = l => `calendars/${enc(l.uid || l.u)}/`, h = d => M.deIso(d).toISOString().replace(/[-:]|\.\d+/g, '');
const agenda = {
  lista: async l => (await pede(l, 'PROPFIND', casaCal(l), 1, `<d:propfind xmlns:d="DAV:" xmlns:c="${C}" xmlns:a="http://apple.com/ns/ical/"><d:prop><d:resourcetype/><d:displayname/><a:calendar-color/><c:supported-calendar-component-set/><d:current-user-privilege-set/></d:prop></d:propfind>`))
    .filter(x => x.tem(C, 'calendar') && (!x.tem(C, 'comp') || x.todos(C, 'comp').some(k => k.getAttribute('name') === 'VEVENT')))
    .map(x => { const id = x.href.replace(/\/$/, '').split('/').pop(); return {id, n: x.t(D, 'displayname') || id, cor: (x.t('http://apple.com/ns/ical/', 'calendar-color') || '').slice(0, 7) || undefined, principal: id === 'personal', escreve: !x.tem(D, 'privilege') || x.tem(D, 'write') || x.tem(D, 'write-content') || x.tem(D, 'bind')}; }),
  eventos: async (l, cal, de, ate) => (await pede(l, 'REPORT', casaCal(l) + enc(cal) + '/', 1, `<c:calendar-query xmlns:d="DAV:" xmlns:c="${C}"><d:prop><c:calendar-data><c:expand start="${h(de)}" end="${h(ate)}"/></c:calendar-data></d:prop><c:filter><c:comp-filter name="VCALENDAR"><c:comp-filter name="VEVENT"><c:time-range start="${h(de)}" end="${h(ate)}"/></c:comp-filter></c:comp-filter></c:filter></c:calendar-query>`))
    .flatMap(x => L.ics(x.t(C, 'calendar-data')).filter(e => !e.cancelado).map(e => ({...e, id: x.href.split('/').pop() + (e.vez || '')}))),
  async cria(l, cal, e) { const uid = 'mundos-' + crypto.randomUUID(); await dav(l, 'PUT', `${casaCal(l)}${enc(cal)}/${uid}.ics`, {headers: {'Content-Type': 'text/calendar; charset=utf-8', 'If-None-Match': '*'}, body: L.paraIcs({...e, uid})}); return uid + '.ics'; },
  apaga: async (l, cal, id) => { await dav(l, 'DELETE', `${casaCal(l)}${enc(cal)}/${enc(id)}`, {aceita: [404]}); },
  podeEscrever: () => true
};

/* ---------- ficheiros e a casa dos dados ---------- */
const raiz = l => `files/${enc(l.uid || l.u)}/`, cam = p => p.split('/').map(enc).join('/'), feitas = new Set();
const pasta = async (l, p) => { let c = ''; for (const x of p.split('/')) { c += (c ? '/' : '') + x; const k = l.id + c; if (feitas.has(k)) continue; await dav(l, 'MKCOL', raiz(l) + cam(c), {aceita: [405]}); feitas.add(k); } };
const etiqueta = async (l, p, r) => (r.headers.get('oc-etag') || r.headers.get('etag') || (await pede(l, 'PROPFIND', raiz(l) + cam(p), 0, '<d:propfind xmlns:d="DAV:"><d:prop><d:getetag/></d:prop></d:propfind>'))[0]?.t(D, 'getetag') || '').replace(/^W\//, '');
const DADOS = 'Mundos/dados';
const dados = {
  onde: 'na pasta «Mundos/dados» do teu Nextcloud',
  lista: async l => { let x; try { x = await pede(l, 'PROPFIND', raiz(l) + cam(DADOS), 1, '<d:propfind xmlns:d="DAV:"><d:prop><d:getetag/><d:resourcetype/></d:prop></d:propfind>'); } catch (e) { if (e.code === 'longe') return []; throw e; } return x.filter(f => /\.json$/.test(f.href)).map(f => ({nome: f.href.split('/').pop().slice(0, -5), v: f.t(D, 'getetag').replace(/^W\//, '')})); },
  le: async (l, f) => (await dav(l, 'GET', `${raiz(l)}${cam(DADOS)}/${enc(f.nome)}.json`, {cache: 'no-store'})).text(),
  async escreve(l, nome, texto, f) { if (!f) await pasta(l, DADOS); const p = `${DADOS}/${nome}.json`, r = await dav(l, 'PUT', raiz(l) + cam(p), {headers: {'Content-Type': 'application/json', ...(f ? {'If-Match': f.v} : {'If-None-Match': '*'})}, body: texto}); return {nome, v: await etiqueta(l, p, r)}; }
};
const ficheiros = {
  max: 1e10, onde: 'na pasta «Mundos» do teu Nextcloud',
  async sobe(l, b, nome, tipo, passo) {
    const d = 'Mundos/' + tipo; await pasta(l, d); const limpo = nome.replace(/[\\/:*?"<>|]/g, '-'), i = limpo.lastIndexOf('.');
    for (let n = 1; n < 60; n++) { const p = `${d}/${n > 1 ? (i > 0 ? `${limpo.slice(0, i)} (${n})${limpo.slice(i)}` : `${limpo} (${n})`) : limpo}`; const x = await L.envia(`${l.base}/remote.php/dav/${raiz(l)}${cam(p)}`, 'PUT', {Authorization: 'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(l.u + ':' + l.p))), 'If-None-Match': '*', 'Content-Type': b.type || 'application/octet-stream'}, b, passo); if (x.ok) return p; if (x.status !== 412) throw falha(x.status === 507 ? 'sem-espaco' : 'unavailable', `O Nextcloud respondeu com o erro ${x.status}.`); }
    throw falha('unavailable', 'Já lá há ficheiros a mais com esse nome.');
  },
  baixa: async (l, ref, passo) => L.recebe(await dav(l, 'GET', raiz(l) + cam(ref), {prazo: 6e5}), passo),
  apaga: async (l, ref) => { await dav(l, 'DELETE', raiz(l) + cam(ref), {aceita: [404]}); },   /* o Nextcloud guarda-o no lixo */
  async uso(l) { const x = (await pede(l, 'PROPFIND', raiz(l), 0, '<d:propfind xmlns:d="DAV:"><d:prop><d:quota-available-bytes/><d:quota-used-bytes/></d:prop></d:propfind>'))[0], a = +x?.t(D, 'quota-available-bytes'), u = +x?.t(D, 'quota-used-bytes') || 0; return {usado: u, limite: a > 0 ? a + u : 0}; }
};

/* ---------- listas: um ficheiro para cada uma, que se partilha na página do Nextcloud com outra conta da mesma nuvem ---------- */
const OC = 'http://owncloud.org/ns', PROPS = '<d:propfind xmlns:d="DAV:" xmlns:o="http://owncloud.org/ns"><d:prop><d:getetag/><o:fileid/><o:permissions/></d:prop></d:propfind>';
const listas = {
  espera: 2500, onde: 'num ficheiro só dela, na pasta «Mundos/Listas» do teu Nextcloud', cartao: r => r.i ? `${r.b}/index.php/f/${enc(r.i)}` : r.b,
  async cria(l, nome, texto) {
    const d = 'Mundos/Listas', n = nome.replace(/[\\/:*?"<>|]/g, '-'); await pasta(l, d);
    for (let i = 1; i < 60; i++) { const p = `${d}/${n}${i > 1 ? ` (${i})` : ''}.mundos.json`, r = await dav(l, 'PUT', raiz(l) + cam(p), {headers: {'Content-Type': 'application/json', 'If-None-Match': '*'}, body: texto, aceita: [412]}); if (r.status !== 412) return {b: l.base, p, i: (await pede(l, 'PROPFIND', raiz(l) + cam(p), 0, PROPS))[0]?.t(OC, 'fileid') || ''}; }
    throw falha('unavailable', 'Já lá há listas a mais com esse nome.');
  },
  async le(l, r, v) { const x = (await pede(l, 'PROPFIND', raiz(l) + cam(r.p), 0, PROPS))[0], pm = x?.t(OC, 'permissions') || '', o = {v: (x?.t(D, 'getetag') || '').replace(/^W\//, ''), meu: !/S/.test(pm), soLe: !!pm && !/W/.test(pm)}; return v && o.v === v ? {...o, igual: 1} : {...o, texto: await (await dav(l, 'GET', raiz(l) + cam(r.p), {cache: 'no-store'})).text()}; },
  async escreve(l, r, texto, v) { return etiqueta(l, r.p, await dav(l, 'PUT', raiz(l) + cam(r.p), {headers: {'Content-Type': 'application/json', 'If-Match': v}, body: texto})); },
  /* quem recebe tem o ficheiro noutro sítio: procura-se pelo número, que é o mesmo para todos, ou pelo nome */
  async acha(l, r) {
    const nome = r.p.split('/').pop(); for (const d of ['', 'Shared', 'Partilhados', 'Partilhado']) { const x = await pede(l, 'PROPFIND', raiz(l) + cam(d), 1, PROPS).catch(e => { if (e.code === 'longe') return []; throw e; }), js = x.filter(f => /\.mundos\.json$/.test(f.href)), f = js.find(y => r.i && y.t(OC, 'fileid') === r.i) || (!r.i && js.find(y => y.href.split('/').pop() === nome)); if (f) return {b: l.base, p: (d ? d + '/' : '') + f.href.split('/').pop(), i: f.t(OC, 'fileid')}; }
    throw falha('longe', 'Ainda não vejo essa lista no teu Nextcloud. Confirma que a partilharam com esta conta e que está na pasta principal.');
  }
};

const entrar = l => L.formulario(l?.id ? 'Voltar a entrar no Nextcloud' : 'Ligar o Nextcloud', `<ol class="resp lg-passos"><li>No teu Nextcloud, como administrador, instala a aplicação <b>WebAppPassword</b> e, em Definições de administração, junta às origens autorizadas ${L.copiavel(location.origin)}.</li>
  <li>Em Definições pessoais, Segurança, cria uma <b>senha de aplicação</b> com o nome «Mundos». Não uses a tua senha.</li></ol>
  <label>Endereço<input name="base" type="url" required placeholder="https://nuvem.exemplo.pt" value="${M.esc(l?.base || '')}"></label><div class="par"><label>Utilizador<input name="u" required autocapitalize="none" autocomplete="off" spellcheck="false" value="${M.esc(l?.u || '')}"></label><label>Senha de aplicação<input name="p" type="password" required autocomplete="off"></label></div><button class="bt cheio">Ligar</button>`, async v => {
  let base; try { const u = new URL(v.base.trim()); if (u.protocol !== 'https:' && !/^(localhost|127\.)/.test(u.hostname)) throw 0; base = u.origin + u.pathname.replace(/\/(index\.php.*|apps\/.*|remote\.php.*)?$/, '').replace(/\/$/, ''); } catch { throw falha('forma', 'O endereço tem de começar por https://.'); }
  const n = {id: `nextcloud:${base.replace(/^https?:\/\//, '')}:${v.u.trim()}`, f: 'nextcloud', nome: `${v.u.trim()} em ${base.replace(/^https?:\/\//, '')}`, base, u: v.u.trim(), p: v.p.trim().replace(/\s/g, ''), falta: null};
  /* quem entra com o e-mail tem outro nome por dentro, e é esse que vai nos endereços */
  const x = await pede(n, 'PROPFIND', '', 0, '<d:propfind xmlns:d="DAV:"><d:prop><d:current-user-principal/></d:prop></d:propfind>'), q = x[0]?.t(D, 'current-user-principal').match(/principals\/users\/([^/]+)/); if (q) n.uid = decodeURIComponent(q[1]);
  return L.poe(n);
});
L.fornecedor('nextcloud', {nome: 'Nextcloud', agenda, dados, ficheiros, listas, diz: {listas: 'Partilhas com quem tiver conta na mesma nuvem.', agenda: 'Os calendários da tua nuvem.', dados: 'Na tua nuvem, sem passar por mais ninguém.', ficheiros: 'Na pasta «Mundos» da tua nuvem.'}, liga: (uso, l) => entrar(l), entra: entrar, tem: () => true});
})();
