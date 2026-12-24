/* nuvem.js — a mesma página fora do Claude: cada pessoa entra com a conta Google dela
   e os mundos dela ficam num ficheiro escondido da Drive dela, que só esta aplicação vê.
   Sem identificador configurado (config.js), este ficheiro não faz nada. */
(() => {
const M = window.M, {esc, ic} = M;
const CID = (window.MUNDOS_GOOGLE || '').trim();
const AMBITOS = 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email';
const FICHEIROS = 'https://www.googleapis.com/auth/drive.file';   /* só os ficheiros que esta aplicação lá puser, e só se a pessoa pedir */
const NOME = 'mundos.json', SESSAO = 'mundos1:~conta', FALSO = !!window.MUNDOS_FALSO;
const dentroDoClaude = !!window.claude?.use;
if (!CID && !FALSO) return;                 /* dentro do Claude, ou ainda por configurar */

/* ---------- a conta ---------- */
let tok = '', expira = 0, cliente = null, conta = null, deuFicheiros = false;
const guardada = () => { try { return JSON.parse(localStorage.getItem(SESSAO) || 'null'); } catch { return null; } };
const guarda = c => { try { c ? localStorage.setItem(SESSAO, JSON.stringify(c)) : localStorage.removeItem(SESSAO); } catch {} };

const carregaGIS = () => new Promise((ok, mal) => {
  if (window.google?.accounts?.oauth2) return ok();
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = ok; s.onerror = () => mal(new Error('sem rede para a Google')); document.head.appendChild(s);
});
/* pede um token de acesso; silencioso enquanto a sessão da Google estiver viva */
function pedeToken(silencioso, comFicheiros = guardada()?.f) {
  if (FALSO) { tok = 'falso'; expira = Date.now() + 36e5; return Promise.resolve(tok); }
  return carregaGIS().then(() => new Promise((ok, mal) => {
    cliente = cliente || google.accounts.oauth2.initTokenClient({client_id: CID, scope: AMBITOS, callback: () => {}});
    cliente.callback = r => { if (r.error) return mal(r); deuFicheiros = google.accounts.oauth2.hasGrantedAllScopes(r, FICHEIROS); tok = r.access_token; expira = Date.now() + (r.expires_in - 120) * 1000; ok(tok); };
    cliente.error_callback = e => mal(e);
    try { cliente.requestAccessToken({prompt: silencioso ? '' : 'consent', scope: comFicheiros ? AMBITOS + ' ' + FICHEIROS : AMBITOS}); } catch (e) { mal(e); }
  }));
}
const token = async () => (tok && Date.now() < expira) ? tok : pedeToken(true);

/* ---------- chamadas à Drive ---------- */
async function api(url, o = {}, segunda) {
  const t = await token();
  const r = await fetch(url, {...o, headers: {Authorization: 'Bearer ' + t, ...(o.headers || {})}});
  if (r.status === 401 && !segunda) { tok = ''; return api(url, o, true); }
  if (r.status === 403 && /storageQuota/.test(await r.clone().text())) throw {code: 'sem-espaco', pt: 'a tua Drive está cheia'};
  if (r.status === 403 || r.status === 429 || r.status >= 500) throw {code: 'unavailable', http: r.status};
  if (!r.ok) throw {code: 'erro', http: r.status, texto: (await r.text()).slice(0, 200)};
  return r;
}
const RAIZ = 'https://www.googleapis.com/drive/v3/files', SUBIR = 'https://www.googleapis.com/upload/drive/v3/files';
let acheOuCrie = async function () {
  const r = await api(`${RAIZ}?spaces=appDataFolder&fields=files(id,modifiedTime)&q=${encodeURIComponent(`name='${NOME}'`)}`);
  const f = (await r.json()).files || [];
  if (f.length) return f[0];
  const corpo = new FormData();
  corpo.append('metadata', new Blob([JSON.stringify({name: NOME, parents: ['appDataFolder'], mimeType: 'application/json'})], {type: 'application/json'}));
  corpo.append('file', new Blob(['{}'], {type: 'application/json'}));
  return (await (await api(`${SUBIR}?uploadType=multipart&fields=id,modifiedTime`, {method: 'POST', body: corpo})).json());
};
let baixa = async id => (await api(`${RAIZ}/${id}?alt=media`)).json();
let quando = async id => (await (await api(`${RAIZ}/${id}?fields=modifiedTime`)).json()).modifiedTime;
let sobe = async (id, dados) => (await (await api(`${SUBIR}/${id}?uploadType=media&fields=modifiedTime`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(dados)})).json()).modifiedTime;
async function quemSou() {
  if (FALSO) return {email: 'teste@exemplo.pt'};
  try { return await (await api('https://www.googleapis.com/oauth2/v3/userinfo')).json(); } catch { return {}; }
}
/* uma Drive de mentira, guardada aqui ao lado, para experimentar a página sem conta nenhuma */
if (FALSO) {
  const L = 'mundos1:~falso', ler = () => { try { return JSON.parse(localStorage.getItem(L) || '{"t":"0","d":{}}'); } catch { return {t: '0', d: {}}; } };
  acheOuCrie = async () => ({id: 'f', modifiedTime: ler().t});
  baixa = async () => ler().d;
  quando = async () => ler().t;
  sobe = async (_, d) => { const t = String(Date.now()); localStorage.setItem(L, JSON.stringify({t, d})); return t; };
}

/* ---------- a arrecadação com o feitio da base de dados do artefacto ---------- */
async function criaDb() {
  const f = await acheOuCrie();
  let dados = await baixa(f.id), visto = f.modifiedTime, subs = [], porSubir = new Set(), lote = null, rel = null;

  const docs = (col, ordem, lim) => {
    let l = Object.entries(dados).filter(([p]) => p.startsWith(col + '/') && dados[p] != null)
      .map(([p, v]) => ({id: p.slice(col.length + 1), data: () => v}));
    if (ordem) l.sort((a, b) => { const x = a.data()[ordem[0]], y = b.data()[ordem[0]]; return (x > y ? 1 : x < y ? -1 : 0) * (ordem[1] === 'desc' ? -1 : 1); });
    return lim ? l.slice(0, lim) : l;
  };
  const avisa = () => subs.forEach(s => { try { s.cb({docs: docs(s.col, s.ordem, s.lim), metadata: {fromCache: false}}); } catch (e) { console.warn(e); } });

  /* junta o que mudou do outro lado sem pisar o que ainda não subiu daqui */
  async function puxa() {
    const t = await quando(f.id); if (t === visto) return false;
    const longe = await baixa(f.id); visto = t;
    for (const p in longe) if (!porSubir.has(p)) dados[p] = longe[p];
    for (const p in dados) if (!(p in longe) && !porSubir.has(p)) delete dados[p];
    avisa(); return true;
  }
  async function envia() {
    const meu = lote; lote = null;
    try { await puxa(); visto = await sobe(f.id, dados); porSubir.clear(); meu.ok(); }
    catch (e) { meu.mal(e?.code ? e : {code: 'unavailable', erro: e}); }
  }
  const agenda = () => { lote = lote || (() => { let o, m; const p = new Promise((a, b) => { o = a; m = b; }); return {p, ok: o, mal: m, t: 0}; })();
    clearTimeout(lote.t); lote.t = setTimeout(envia, 1500); return lote.p; };

  rel = setInterval(() => { if (!document.hidden) puxa().catch(() => {}); }, 45000);
  addEventListener('visibilitychange', () => { if (!document.hidden) puxa().catch(() => {}); });
  /* se a página fechar antes de subir, o que falta está guardado neste aparelho e segue na próxima vez */

  return {
    collection(col) { const q = {col, ordem: null, lim: 0, orderBy(c, d) { q.ordem = [c, d]; return q; }, limit(n) { q.lim = n; return q; },
      onSnapshot(cb) { subs.push({col: q.col, ordem: q.ordem, lim: q.lim, cb}); cb({docs: docs(q.col, q.ordem, q.lim), metadata: {fromCache: false}}); } }; return q; },
    doc: p => ({ set: v => { dados[p] = v; porSubir.add(p); return agenda(); },
                 delete: () => { delete dados[p]; porSubir.add(p); return agenda(); } })
  };
}

/* ---------- partituras na Drive ----------
   Vão para uma pasta à vista, «Mundos, partituras», que a pessoa pode abrir, arrumar e apagar quando quiser. */
const PASTA = 'Mundos, partituras'; let pastaP = null;
const comFicheiros = async () => { const g = guardada(); if (g?.f || FALSO) return; await pedeToken(true, true); if (!deuFicheiros) throw {code: 'sem', pt: 'Falta a autorização para guardar ficheiros na tua Drive.'}; guarda({...guardada(), f: 1}); };
const pastaF = () => pastaP = pastaP || (async () => {
  const q = encodeURIComponent(`name='${PASTA}' and mimeType='application/vnd.google-apps.folder' and trashed=false`), f = (await (await api(`${RAIZ}?fields=files(id)&q=${q}`)).json()).files || []; if (f[0]) return f[0].id;
  return (await (await api(`${RAIZ}?fields=id`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name: PASTA, mimeType: 'application/vnd.google-apps.folder'})})).json()).id;
})().catch(e => { pastaP = null; throw e; });
const ficheirosDrive = {nome: 'na tua Drive', chave: 'd', max: 5e9, aceita: () => true,
  async sobe(b, it) {
    await comFicheiros(); const r = await api(`${SUBIR}?uploadType=resumable&fields=id`, {method: 'POST', headers: {'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': b.type || 'application/octet-stream'}, body: JSON.stringify({name: it.nome, parents: [await pastaF()]})});
    const x = await fetch(r.headers.get('Location'), {method: 'PUT', body: b}); if (!x.ok) throw {code: 'unavailable', http: x.status}; return (await x.json()).id;
  },
  async baixa(id) { await comFicheiros(); return (await api(`${RAIZ}/${id}?alt=media`)).blob(); },
  async apaga(id) { await api(`${RAIZ}/${id}`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: '{"trashed":true}'}); }      /* vai para o lixo da Drive, de onde se recupera */
};
if (FALSO) Object.assign(ficheirosDrive, {sobe: async b => { const id = 'falso' + Date.now() + Math.random().toString(36).slice(2, 6); await M.estante.bd('ficheiros', 'readwrite', s => s.put(b, '~' + id)); return id; }, baixa: id => M.estante.bd('ficheiros', 'readonly', s => s.get('~' + id)), apaga: id => M.estante.bd('ficheiros', 'readwrite', s => s.delete('~' + id))});

/* ---------- o ecrã de entrada ---------- */
function ecra(estado, erro) {
  const d = document.createElement('div'); d.id = 'entrada';
  d.innerHTML = `<div class="entrada-c"><h1>Mundos</h1><p>O teu painel de controlo pessoal: a agenda, o estudo, a música, o desporto e a casa, cada um na sua janela.</p>
  ${erro ? `<p class="erro">${esc(erro)}</p>` : ''}
  <button class="bt cheio" data-entra>Entrar com a conta Google</button>
  <p class="nota">Os teus mundos ficam numa pasta escondida da tua Drive, que só esta aplicação consegue ler. Ninguém mais lhes toca, nem eu.</p>
  <button class="bt" data-sem>Continuar sem conta, só neste aparelho</button></div>`;
  document.body.appendChild(d); return d;
}
M.nuvem = {
  conta: () => guardada(),
  ficheiros: () => dentroDoClaude || !guardada() ? null : ficheirosDrive,
  sair() { try { if (tok && !FALSO) fetch('https://oauth2.googleapis.com/revoke?token=' + tok, {method: 'POST', mode: 'no-cors'}); } catch {} guarda(null); localStorage.removeItem('mundos1:~semconta'); location.reload(); },
  async entrada() {
    if (dentroDoClaude) return;                                   /* dentro do Claude manda a base de dados do artefacto */
    M.registaDados(async () => { if (!guardada()) return null; try { return await criaDb(); } catch (e) { M.nuvem.falhou = true; throw e; } });
    if (localStorage.getItem('mundos1:~semconta')) return;
    if (guardada()) { try { await pedeToken(true); return; } catch { /* a sessão caducou: pede outra vez */ } }
    await new Promise(ok => {
      const d = ecra(), fecha = () => { d.remove(); ok(); };
      d.querySelector('[data-sem]').onclick = () => { localStorage.setItem('mundos1:~semconta', '1'); fecha(); };
      d.querySelector('[data-entra]').onclick = async e => {
        e.target.disabled = true; e.target.textContent = 'A abrir a Google…';
        try { await pedeToken(false); conta = await quemSou(); guarda({email: conta.email || '', desde: Date.now()}); fecha(); }
        catch (x) { d.remove(); const n = ecra(null, x?.type === 'popup_closed' ? 'A janela da Google fechou-se antes do fim.' : 'A Google não deixou entrar. Tenta outra vez.'); n.querySelector('[data-sem]').onclick = () => { localStorage.setItem('mundos1:~semconta', '1'); n.remove(); ok(); }; n.querySelector('[data-entra]').onclick = () => location.reload(); }
      };
    });
  }
};
})();
