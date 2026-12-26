/* casa.js — no site, a casa dos dados do Mundos: onde ficam o plano, os mundos, os registos, as listas e as fichas.
   Há uma casa por omissão, e cada lista (filmes, leitura, roupa…) pode ter a sua. Sem casa escolhida, tudo fica neste aparelho.
   Os registos dividem-se em fatias, para só viajar o que mudou; cada fatia é de uma lista só, e cada registo leva a hora em que mudou.
   Ganha sempre o mais recente; os apagados ficam marcados, para não voltarem de outro aparelho; se dois aparelhos mexeram no mesmo registo sem se verem, juntam-se os dois.
   A casa por omissão é escolha deste aparelho; as das listas acompanham a pessoa, em estado/casas {lista: ligação, '' só no aparelho, null como o resto}.
   Qualquer fornecedor com {lista, le, escreve} serve de casa. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const KC = 'mundos-casa', KH = 'mundos-casa-horas', KE = 'mundos-casas', KD = 'mundos-casa-dossiers', CASAS = 'estado/casas', ANO = 120 * 864e5;
const LISTAS = [['filmes', 'Filmes e séries'], ['leitura', 'Leitura'], ['musica', 'Partituras e música'], ['roupa', 'Roupa e vendas'], ['investigacao', 'Investigação e artigos'], ['cozinha', 'Ementa e compras'], ['lar', 'Tarefas e contas da casa']], GRUPOS = ['resto', ...LISTAS.map(x => x[0])];

/* ---------- de que lista é cada registo, e em que fatia vive ---------- */
/* decide-se pelo nome do registo, porque de um apagado só resta o nome. Os dossiers não o trazem no nome: guarda-se à parte. */
const DE = [[/^itens\/filme-/, 'filmes'], [/^itens\/((risco-anexo-)?livro|lv)-/, 'leitura'], [/^itens\/(risco-anexo-)?artigo-|^itens\/(proj|projecto|tarefa|ideia|duvida)-/, 'investigacao'],
  [/^itens\/(roupa|venda|novi)-/, 'roupa'], [/^estado\/(menu|marmitas|compras)$/, 'cozinha'], [/^itens\/lar-|^estado\/espacos$/, 'lar'], [/^estado\/(estante|estudio$)|^itens\/(risco|peca|musica|instrumento)-|^itens\/nota-coro$/, 'musica']];
const MUNDO = {cinema: 'filmes', leitura: 'leitura', instrumentos: 'musica', coro: 'musica', viagem: 'musica'}, dossiers = L.le(KD, {});
const grupo = (p, v = M.le(p)) => {
  if (!p.startsWith('itens/dossier-')) return DE.find(x => x[0].test(p))?.[1] || 'resto';
  const g = MUNDO[v?.m]; if (g && dossiers[p] !== g) { dossiers[p] = g; L.grava(KD, dossiers); } return g || dossiers[p] || 'resto';
};
const fatia = p => { const g = grupo(p); return g === 'resto' ? p.startsWith('dias/') ? 'dias-' + p.slice(5, 12) : p.startsWith('itens/') ? 'itens' : 'estado' : g === 'musica' && p.startsWith('estado/estante') ? 'estante' : p.startsWith('itens/risco-') ? g === 'musica' ? 'riscos' : g + '-riscos' : g; };
const daFatia = n => n === 'estante' || n === 'riscos' ? 'musica' : GRUPOS.find(g => n === g || n === g + '-riscos') || 'resto';

/* ---------- que casa tem cada lista ---------- */
/* est: por casa, {vi: versões já lidas, em: última vez, g: listas já juntas, subir: fatias por mandar, cort: fatias já arrumadas}; sabe: listas que este aparelho já sincronizou com alguém */
let casa = L.le(KC), hora = L.le(KH, {}), {est = {}, sabe = {}} = L.le(KE, {}), prova = {}, base = {}, cauda = Promise.resolve();
const sit = {}, relogios = {}, tentativas = {}, naFila = {};
const guardaEst = () => L.grava(KE, {est, sabe}), leEst = () => { ({est = {}, sabe = {}} = L.le(KE, {})); };
if (casa?.vi) { /* até aqui a casa era uma só: lê-se tudo uma vez, e as listas passam às suas fatias */
  const ja = !casa.primeira; est[casa.lig] = {vi: {}, em: casa.em || 0, g: ja ? Object.fromEntries(GRUPOS.map(g => [g, 1])) : {}}; if (ja) for (const g of GRUPOS) sabe[g] = 1; casa = {lig: casa.lig}; L.grava(KC, casa); guardaEst(); }
const casaDe = g => g in prova ? prova[g] : g === 'resto' ? casa?.lig || '' : M.le(CASAS, {})[g] ?? casaDe('resto');
const gruposDe = id => GRUPOS.filter(g => casaDe(g) === id), usadas = () => [...new Set(GRUPOS.map(casaDe))].filter(Boolean);
/* uma lista que saiu de uma casa, se lá voltar, compara-se outra vez por inteiro */
const arruma = () => { leEst(); let mexi = false; for (const id in est) for (const g in est[id].g) if (casaDe(g) !== id) { delete est[id].g[g]; mexi = true; } if (mexi) guardaEst(); };
const chama = () => { arruma(); for (const id of usadas()) if (gruposDe(id).some(g => !est[id]?.g[g])) agenda(id, 200); };

const guardaHoras = (() => { let t; const ja = () => { clearTimeout(t); t = null; L.grava(KH, hora); }; addEventListener('pagehide', () => t && ja()); return agora => { if (agora) return ja(); t = t || setTimeout(ja, 800); }; })();
addEventListener('storage', e => { if (e.key === KH) hora = {...hora, ...L.le(KH, {})}; else if (e.key === KE) leEst(); else if (e.key === KC) { casa = L.le(KC); M.toca('~sinc'); } });
const estado = (id, s, m = '') => { const a = sit[id]; sit[id] = {s, m}; if (id === casaDe('resto')) M.sinc = id ? s : 'local'; if (a?.s !== s || a?.m !== m) M.toca('~sinc'); };
const obj = x => x && typeof x === 'object' && !Array.isArray(x);
/* junta duas versões do mesmo registo: campo a campo, manda a mais recente; o que só uma tem, fica */
const funde = (velha, nova) => { if (!obj(velha) || !obj(nova)) return nova === undefined ? velha : nova; const r = {...velha}; for (const k in nova) r[k] = k in velha ? funde(velha[k], nova[k]) : nova[k]; return r; };
/* nos calendários, a lista é a soma das duas: os que já têm conta ficam com ela, e ganham o mundo e as escolhas dos que chegam sem conta */
const juntaCals = (velha = [], nova = []) => {
  const r = [], usados = new Set(); for (const n of nova) { const i = velha.findIndex((c, j) => !usados.has(j) && c.id === n.id && (c.lig === n.lig || !n.lig || !c.lig)); if (i < 0) { r.push(n); continue; } usados.add(i); const c = velha[i]; r.push(n.lig || !c.lig ? {...c, ...n} : {...n, ...c, ...(n.m ? {m: n.m} : {}), ...(n.dias ? {dias: n.dias} : {})}); }
  velha.forEach((c, j) => usados.has(j) || r.push(c)); return r;
};
const junta = (p, velha, nova) => { if (velha?.fich && nova?.fich && M.partilhas) return M.partilhas.funde(velha, nova); const x = funde(velha, nova); return p === 'estado/agenda' && obj(velha) && obj(nova) ? {...x, calendarios: juntaCals(velha.calendarios, nova.calendarios)} : x; };
const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

M.aoMudar = p => { if (!M.porEnviar().has(p) || base[p] === undefined) base[p] = hora[p] || 0; hora[p] = Math.max(Date.now(), (hora[p] || 0) + 1); guardaHoras(); const id = casaDe(grupo(p)); if (id) agenda(id); if (p === CASAS) chama(); };
const agenda = (id, ms) => { clearTimeout(relogios[id]); relogios[id] = setTimeout(() => corre(id), ms ?? F(id)?.espera ?? 2500); };
const F = id => L.f(L.uma(id))?.dados;

/* junta um registo que veio de fora; devolve se o daqui é mais recente e tem de seguir para lá */
function recebe(p, [ts, v], primeira, mudou) {
  const h = hora[p] || 0, aqui = M.le(p), sujos = M.porEnviar(), entra = x => { if (!igual(aqui, x)) { M.recebe(p, x, true); mudou.push(p); } };
  const fica = x => { entra(x); if (igual(x, v)) { hora[p] = ts; M.enviados([p]); return false; } hora[p] = Math.max(Math.max(ts, h) + 1, primeira ? Date.now() : 0); return true; };
  if (primeira) { /* a casa já tinha dados desta lista. Num aparelho que nunca os sincronizou mandam os de lá; nos outros manda o mais recente. O que só um lado tem, fica. */
    const meu = h > 1 && h > ts; if (aqui == null) return meu ? true : fica(v ?? null); if (v == null) return meu ? true : fica(null);
    return fica(meu && sabe[grupo(p)] ? junta(p, v, aqui) : junta(p, aqui, v)); }
  if (ts === h) return false;
  if (sujos.has(p) && ts > (base[p] ?? h)) { /* mexeu-se nos dois lados */
    const nova = ts > h, r = fica(v == null || aqui == null ? (nova ? v : aqui) ?? null : nova ? junta(p, aqui, v) : junta(p, v, aqui)); base[p] = ts; return r; }
  if (ts < h) return true; entra(v); M.enviados([p]); hora[p] = ts; return false;
}
async function umaRonda(id) {
  leEst(); const l = L.uma(id), P = F(id); if (!gruposDe(id).length) return; if (!l || !P) return estado(id, 'falta', 'Esta conta não está ligada neste aparelho.');
  const e = {vi: {}, em: 0, g: {}, subir: [], cort: {}, ...JSON.parse(JSON.stringify(est[id] || {}))}, guarda = () => { est = {...est, [id]: JSON.parse(JSON.stringify(e))}; guardaEst(); };
  const chaves = M.chaves(); for (const p of chaves) { if (!hora[p]) hora[p] = 1; grupo(p); }
  const antes = gruposDe(id), junto = antes.every(g => e.g[g]), la = new Map(), lidas = [], subir = new Set(e.subir), mudou = [];
  /* a primeira vez de uma lista lê tudo: num sítio antigo ela ainda pode estar misturada com o resto */
  for (const f of await P.lista(l)) { if (!la.has(f.nome)) la.set(f.nome, f); if (junto && (!antes.includes(daFatia(f.nome)) || e.vi[f.id || f.nome] === f.v)) continue;
    let o; try { o = JSON.parse(await P.le(l, f)); } catch (x) { if (x?.code) throw x; console.warn('fatia estragada', f.nome); continue; } if (obj(o?.r)) lidas.push([f, o.r]); }
  /* o mesmo registo pode estar em duas fatias, se vier de uma versão antiga: conta o mais recente */
  const veio = new Map(); for (const [f, r] of lidas) for (const p in r) if (/^(estado|itens|dias)\/./.test(p) && Array.isArray(r[p]) && !(veio.get(p)?.[0][0] >= r[p][0])) veio.set(p, [r[p], f.nome]);
  /* primeiro, onde vive cada lista: o que já não é daqui não se lê nem se escreve */
  if (veio.has(CASAS) && casaDe('resto') === id) { if (recebe(CASAS, veio.get(CASAS)[0], !e.g.resto, mudou)) subir.add('estado'); veio.delete(CASAS); }
  const meus = gruposDe(id).filter(g => antes.includes(g)), novos = meus.filter(g => !e.g[g]), daqui = p => meus.includes(grupo(p));
  for (const [p, [x, nome]] of veio) { if (x[1] == null && p.startsWith('itens/dossier-') && !dossiers[p] && daFatia(nome) !== 'resto') dossiers[p] = daFatia(nome); const g = grupo(p, x[1] ?? undefined); if (meus.includes(g) && recebe(p, x, novos.includes(g), mudou)) subir.add(fatia(p)); }
  M.tocaVarios(mudou);
  /* o que falta lá: fatias que não existem, registos que só há aqui, e os que ainda não seguiram */
  for (const p of M.chaves()) if (daqui(p)) { const n = fatia(p); if (!la.has(n) || M.porEnviar().has(p) || lidas.some(([f, r]) => f.nome === n && !(p in r))) subir.add(n); }
  for (const [f, r] of lidas) { if (meus.includes(daFatia(f.nome))) { e.vi[f.id || f.nome] = f.v; if (!e.cort[f.nome] && Object.keys(r).some(p => fatia(p) !== f.nome)) { e.cort[f.nome] = 1; subir.add(f.nome); } } }
  /* daqui para a frente já está tudo junto: se a rede cair a meio, a próxima ronda sabe o que falta mandar */
  for (const g of novos) e.g[g] = sabe[g] = 1; e.subir = [...subir]; guardaHoras(true); guarda();
  for (const nome of [...subir].sort((a, b) => (a === 'itens') - (b === 'itens'))) {
    const g = daFatia(nome), r = {}, agora = Date.now(); if (casaDe(g) !== id || !e.g[g]) continue;
    for (const p in hora) if (fatia(p) === nome) { const v = M.le(p); if (v == null && hora[p] < agora - ANO) { delete hora[p]; continue; } r[p] = [hora[p], v ?? null]; }
    if (Object.keys(r).length || la.has(nome)) { const f = await P.escreve(l, nome, JSON.stringify({mundos: 1, r}), la.get(nome)); la.set(nome, f); e.vi[f.id || nome] = f.v; const ok = []; for (const p in r) if (hora[p] === r[p][0]) { ok.push(p); delete base[p]; } M.enviados(ok); }
    e.subir = e.subir.filter(x => x !== nome); guarda();
  }
  e.subir = []; e.em = Date.now(); guarda(); guardaHoras(true); tentativas[id] = 0; estado(id, 'sim'); chama();
}
/* uma ronda de cada vez, mesmo com várias casas e com dois separadores abertos */
const corre = id => { clearTimeout(relogios[id]); return naFila[id] = naFila[id] || (cauda = cauda.then(() => { delete naFila[id]; return faz(id); })); };
async function faz(id) {
  if (!gruposDe(id).length) return; if (sit[id]?.s !== 'sim') estado(id, 'liga');
  const voltas = async () => { for (let n = 0; ; n++) try { return await umaRonda(id); } catch (e) { if (e?.code !== 'conflito' || n > 4) throw e; await new Promise(k => setTimeout(k, 300 + Math.random() * 900)); } };
  try { await (navigator.locks ? navigator.locks.request('mundos-casa', voltas) : voltas()); }
  catch (e) { console.warn('casa', id, e); const parado = ['entrar', 'so-le', 'sem', 'sem-espaco', 'longe', 'falta'].includes(e?.code); estado(id, e?.code === 'rede' ? 'longe' : parado ? 'parado' : 'erro', e?.pt || 'A casa dos dados não respondeu.'); if (!parado) agenda(id, Math.min(3e5, 15000 * 2 ** (tentativas[id] = (tentativas[id] || 0) + 1) / 2)); }
}
const falta = id => [...M.porEnviar()].some(p => { const c = casaDe(grupo(p)); return id ? c === id : !!c; }), todas = f => Promise.all(usadas().filter(id => !f || f(id)).map(corre));
document.addEventListener('visibilitychange', () => { todas(id => document.hidden ? falta(id) : Date.now() - (est[id]?.em || 0) > 1e4); });
/* a quem não responde não se insiste a cada minuto: disso trata a espera crescente */
addEventListener('online', () => todas()); setInterval(() => { if (!document.hidden) todas(id => !['parado', 'longe', 'erro'].includes(sit[id]?.s)); }, 6e4);
L.sempre = () => { todas(id => ['parado', 'falta'].includes(sit[id]?.s) && L.uma(id) && !L.uma(id).falta); };

/* cópia do que estava aqui antes de se juntar a outra casa, para se poder voltar atrás */
const ANTES = '~antes-da-casa';
const fotografa = () => M.estante?.bd('ficheiros', 'readwrite', s => s.put(new Blob([JSON.stringify(M.copiaSeg())], {type: 'application/json'}), ANTES)).catch(() => {});
M.casa = {
  LISTAS, lig: (g = 'resto') => casaDe(g), propria: g => M.le(CASAS, {})[g] ?? null, listasDe: id => LISTAS.filter(([g]) => casaDe(g) === id), usadas,
  sit: id => sit[id] || {s: 'liga', m: ''}, erro: () => sit[casaDe('resto')]?.m || '', em: id => est[id ?? casaDe('resto')]?.em || 0, porEnviar: () => falta(), agora: () => todas(),
  /* os dados desta lista já chegaram a este aparelho? */
  pronta: g => { const id = casaDe(g); return !id || sit[id]?.s === 'sim'; },
  arranca() { arruma(); for (const p of M.chaves()) grupo(p); const id = casaDe('resto'); M.sinc = id ? 'liga' : 'local'; M.toca('~sinc'); if (!usadas().length) return; const r = usadas().map(corre); return Promise.race([r[0], new Promise(k => setTimeout(k, 4000))]); },
  /* muda de casa uma lista, ou tudo o que não tem casa própria: a nova recebe o que há aqui, e a antiga fica como estava.
     id: uma ligação; '' só neste aparelho; null, para uma lista, volta a ir com o resto */
  async muda(id, g = 'resto') {
    await cauda; const antiga = casaDe(g), nova = id ?? casaDe('resto');
    if (nova !== antiga) {
      if (F(antiga)) await corre(antiga);   /* o que lá houver de novo vem primeiro */
      if (nova) { await fotografa(); prova = {[g]: nova}; arruma(); await corre(nova);
        if (sit[nova]?.s !== 'sim') { const m = sit[nova]?.m || 'Não consegui usar essa casa.'; prova = {}; if (!usadas().includes(nova)) delete sit[nova]; arruma(); const r = casaDe('resto'); M.sinc = r ? sit[r]?.s || 'liga' : 'local'; M.toca('~sinc'); chama(); throw {pt: m}; } }
    }
    if (g === 'resto') { casa = nova ? {lig: nova} : null; L.grava(KC, casa); } else M.junta(CASAS, {[g]: id}); prova = {}; arruma();
    const r = casaDe('resto'); M.sinc = r ? sit[r]?.s || 'liga' : 'local'; M.toca('~sinc'); chama(); if (nova !== antiga) M.rota(); },
  /* traz uma vez o que está noutro sítio, sem lá escrever nada */
  async traz(l) { const P = L.f(l).dados, lista = await P.lista(l); if (!lista.length) return 0; await fotografa(); let n = 0; const juntos = []; for (const f of lista) { const o = JSON.parse(await P.le(l, f)); for (const p in o.r || {}) if (/^(estado|itens|dias)\/./.test(p) && Array.isArray(o.r[p]) && o.r[p][1] != null) juntos.push([p, o.r[p][1]]); } for (const [p, v] of juntos) { const a = M.le(p), x = a === undefined ? v : junta(p, a, v); if (!igual(a, x)) { M.poe(p, x); n++; } } M.rota(); return juntos.length; },
  temAntes: async () => !!await M.estante?.bd('ficheiros', 'readonly', s => s.getKey(ANTES)).catch(() => null),
  async voltaAntes() { const b = await M.estante.bd('ficheiros', 'readonly', s => s.get(ANTES)); if (!b) return; const o = JSON.parse(await b.text()); for (const p of M.chaves()) if (/^(estado|itens|dias)\//.test(p) && !(p in o.dados)) M.tira(p); M.poeTudo(o.dados); if (o.agenda?.length) M.agenda.repoe(o.agenda); M.rota(); }
};
})();
