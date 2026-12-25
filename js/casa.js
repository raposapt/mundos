/* casa.js — no site, a casa dos dados do Mundos: um sítio só, escolhido pela pessoa, onde ficam o plano, os mundos, os registos e as fichas.
   Sem casa escolhida, tudo fica neste aparelho. Os registos dividem-se em fatias, para só viajar o que mudou, e cada um leva a hora em que mudou.
   Ganha sempre o mais recente; os apagados ficam marcados, para não voltarem de outro aparelho; se dois aparelhos mexeram no mesmo registo sem se verem, juntam-se os dois.
   Qualquer fornecedor com {lista, le, escreve} serve de casa. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const KC = 'mundos-casa', KH = 'mundos-casa-horas', ANO = 120 * 864e5;
let casa = L.le(KC), hora = L.le(KH, {}), base = {}, relogio = null, tentativas = 0, aCorrer = null, outra = false, erro = '';
const guardaHoras = (() => { let t; const ja = () => { clearTimeout(t); t = null; L.grava(KH, hora); }; addEventListener('pagehide', () => t && ja()); return agora => { if (agora) return ja(); t = t || setTimeout(ja, 800); }; })();
addEventListener('storage', e => { if (e.key === KH) hora = {...hora, ...L.le(KH, {})}; else if (e.key === KC) { casa = L.le(KC); M.toca('~sinc'); } });
const estado = (s, m = '') => { erro = m; if (M.sinc !== s) { M.sinc = s; M.toca('~sinc'); } else if (m) M.toca('~sinc'); };

/* em que fatia vive cada registo */
const fatia = p => p.startsWith('dias/') ? 'dias-' + p.slice(5, 12) : p.startsWith('estado/estante') ? 'estante' : p.startsWith('itens/risco-') ? 'riscos' : p.startsWith('itens/') ? 'itens' : 'estado';
const obj = x => x && typeof x === 'object' && !Array.isArray(x);
/* junta duas versões do mesmo registo: campo a campo, manda a mais recente; o que só uma tem, fica */
const funde = (velha, nova) => { if (!obj(velha) || !obj(nova)) return nova === undefined ? velha : nova; const r = {...velha}; for (const k in nova) r[k] = k in velha ? funde(velha[k], nova[k]) : nova[k]; return r; };
/* nos calendários, a lista é a soma das duas: os que já têm conta ficam com ela, e ganham o mundo e as escolhas dos que chegam sem conta */
const juntaCals = (velha = [], nova = []) => {
  const r = [], usados = new Set(); for (const n of nova) { const i = velha.findIndex((c, j) => !usados.has(j) && c.id === n.id && (c.lig === n.lig || !n.lig || !c.lig)); if (i < 0) { r.push(n); continue; } usados.add(i); const c = velha[i]; r.push(n.lig || !c.lig ? {...c, ...n} : {...n, ...c, ...(n.m ? {m: n.m} : {}), ...(n.dias ? {dias: n.dias} : {})}); }
  velha.forEach((c, j) => usados.has(j) || r.push(c)); return r;
};
const junta = (p, velha, nova) => { const x = funde(velha, nova); return p === 'estado/agenda' && obj(velha) && obj(nova) ? {...x, calendarios: juntaCals(velha.calendarios, nova.calendarios)} : x; };
const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

M.aoMudar = p => { if (!M.porEnviar().has(p) || base[p] === undefined) base[p] = hora[p] || 0; hora[p] = Math.max(Date.now(), (hora[p] || 0) + 1); guardaHoras(); if (casa) agenda(); };
const agenda = (ms) => { clearTimeout(relogio); relogio = setTimeout(ronda, ms ?? F()?.espera ?? 2500); };
const liga = () => casa && L.uma(casa.lig), F = () => L.f(liga())?.dados;

/* junta o que veio de fora numa fatia; devolve se há aqui coisa mais recente para mandar */
function recebe(r, primeira) {
  let mandar = false; const sujos = M.porEnviar(), mudou = [], entra = (p, v) => { M.recebe(p, v, true); mudou.push(p); };
  for (const p in r) {
    if (!/^(estado|itens|dias)\/./.test(p) || !Array.isArray(r[p])) continue; const [ts, v] = r[p], h = hora[p] || 0, aqui = M.le(p);
    if (primeira) { /* a casa já tinha dados: os de lá mandam, e o que só havia aqui junta-se-lhes */
      const x = v == null ? null : aqui === undefined ? v : junta(p, aqui, v); if (!igual(aqui, x)) entra(p, x); if (igual(x, v)) { hora[p] = ts; M.enviados([p]); } else { hora[p] = Math.max(ts + 1, Date.now()); mandar = true; } continue; }
    if (ts === h) continue;
    if (sujos.has(p) && ts > (base[p] ?? h)) { /* mexeu-se nos dois lados */
      const nova = ts > h, x = v == null || aqui == null ? (nova ? v : aqui) : nova ? junta(p, aqui, v) : junta(p, v, aqui); if (!igual(aqui, x)) entra(p, x);
      if (igual(x, v)) { hora[p] = ts; M.enviados([p]); } else { hora[p] = Math.max(ts, h) + 1; mandar = true; } base[p] = ts; continue; }
    if (ts > h) { entra(p, v); hora[p] = ts; } else mandar = true;
  }
  M.tocaVarios(mudou); return mandar;
}
async function umaRonda() {
  const l = liga(), P = F(); if (!casa) return; if (!l || !P) return estado('falta', 'A casa dos dados não está ligada neste aparelho.');
  const c = JSON.parse(JSON.stringify(casa)), subir = new Set(), la = new Map(), vistos = {}; c.vi = c.vi || {};
  for (const p of M.chaves()) if (!hora[p]) hora[p] = 1;
  const lista = await P.lista(l); if (casa?.lig !== c.lig) return;
  for (const f of lista) { if (!la.has(f.nome)) la.set(f.nome, f); const k = f.id || f.nome; if (!c.primeira && c.vi[k] === f.v) { vistos[k] = f.v; continue; }
    let o; try { o = JSON.parse(await P.le(l, f)); } catch (e) { if (e?.code) throw e; console.warn('fatia estragada', f.nome); continue; } if (casa?.lig !== c.lig) return;
    if (recebe(o?.r || {}, c.primeira)) subir.add(f.nome); vistos[k] = f.v; for (const p of M.chaves()) if (fatia(p) === f.nome && !(o.r || {})[p]) subir.add(f.nome); }
  /* daqui para a frente já está tudo junto: se a rede cair a meio, a próxima ronda é uma como as outras */
  if (c.primeira) { casa = {lig: c.lig, vi: {...vistos}, em: casa.em}; L.grava(KC, casa); guardaHoras(true); }
  for (const p of M.porEnviar()) subir.add(fatia(p)); for (const p of M.chaves()) if (!la.has(fatia(p))) subir.add(fatia(p));
  for (const nome of subir) {
    const r = {}, agora = Date.now(); for (const p in hora) if (fatia(p) === nome) { const v = M.le(p); if (v == null && hora[p] < agora - ANO) { delete hora[p]; continue; } r[p] = [hora[p], v ?? null]; } if (!Object.keys(r).length) continue;
    const f = await P.escreve(l, nome, JSON.stringify({mundos: 1, r}), la.get(nome)); la.set(nome, f); vistos[f.id || nome] = f.v; const ok = []; for (const p in r) if (hora[p] === r[p][0]) { ok.push(p); delete base[p]; } M.enviados(ok);
    casa = {...casa, vi: {...(casa.vi || {}), ...vistos}}; L.grava(KC, casa);
  }
  casa = {lig: c.lig, vi: vistos, em: Date.now()}; L.grava(KC, casa); guardaHoras(true); tentativas = 0; estado('sim');
}
/* uma ronda de cada vez, mesmo com dois separadores abertos */
function ronda() {
  if (!casa) return Promise.resolve(); if (aCorrer) { outra = true; return aCorrer; } clearTimeout(relogio); if (M.sinc !== 'sim') estado('liga');
  const faz = async () => { for (let n = 0; ; n++) try { return await umaRonda(); } catch (e) { if (e?.code !== 'conflito' || n > 4) throw e; await new Promise(k => setTimeout(k, 300 + Math.random() * 900)); } };
  return aCorrer = (navigator.locks ? navigator.locks.request('mundos-casa', faz) : faz()).catch(e => {
    console.warn('casa', e); const parado = ['entrar', 'so-le', 'sem', 'sem-espaco', 'longe', 'falta'].includes(e?.code); estado(e?.code === 'rede' ? 'longe' : parado ? 'parado' : 'erro', e?.pt || 'A casa dos dados não respondeu.'); if (!parado) agenda(Math.min(3e5, 15000 * 2 ** tentativas++));
  }).finally(() => { aCorrer = null; if (outra) { outra = false; agenda(500); } });
}
const falta = () => casa && [...M.porEnviar()].length > 0;
document.addEventListener('visibilitychange', () => { if (!casa) return; if (document.hidden) { if (falta()) ronda(); } else if (Date.now() - (casa.em || 0) > 1e4) ronda(); });
addEventListener('online', () => casa && ronda()); setInterval(() => { if (casa && !document.hidden && M.sinc !== 'parado') ronda(); }, 6e4);
L.aoMudar(() => { if (casa && ['parado', 'falta'].includes(M.sinc) && liga() && !liga().falta) ronda(); });

/* cópia do que estava aqui antes de se juntar a outra casa, para se poder voltar atrás */
const ANTES = '~antes-da-casa';
const fotografa = () => M.estante?.bd('ficheiros', 'readwrite', s => s.put(new Blob([JSON.stringify(M.copiaSeg())], {type: 'application/json'}), ANTES)).catch(() => {});
M.casa = {
  lig: () => casa?.lig || '', erro: () => erro, em: () => casa?.em || 0, porEnviar: () => falta(), agora: ronda,
  arranca() { if (!casa) { M.sinc = 'local'; M.toca('~sinc'); return; } M.sinc = 'liga'; M.toca('~sinc'); return Promise.race([ronda(), new Promise(k => setTimeout(k, 4000))]); },
  /* muda de casa: a nova recebe tudo o que há aqui, e a antiga fica como estava */
  async muda(id) {
    if (!id) { casa = null; L.grava(KC, null); clearTimeout(relogio); return estado('local'); } if (aCorrer) await aCorrer; await fotografa();
    const antes = casa; casa = {lig: id, vi: {}, primeira: true}; L.grava(KC, casa); estado('liga'); await ronda();
    if (M.sinc !== 'sim') { const m = erro || 'Não consegui usar essa casa.'; casa = antes; L.grava(KC, antes); estado(antes ? 'liga' : 'local'); if (antes) ronda(); throw {pt: m}; } M.rota(); },
  /* traz uma vez o que está noutro sítio, sem lá escrever nada */
  async traz(l) { const P = L.f(l).dados, lista = await P.lista(l); if (!lista.length) return 0; await fotografa(); let n = 0; const juntos = []; for (const f of lista) { const o = JSON.parse(await P.le(l, f)); for (const p in o.r || {}) if (/^(estado|itens|dias)\/./.test(p) && Array.isArray(o.r[p]) && o.r[p][1] != null) juntos.push([p, o.r[p][1]]); } for (const [p, v] of juntos) { const a = M.le(p), x = a === undefined ? v : junta(p, a, v); if (!igual(a, x)) { M.poe(p, x); n++; } } M.rota(); return juntos.length; },
  temAntes: async () => !!await M.estante?.bd('ficheiros', 'readonly', s => s.getKey(ANTES)).catch(() => null),
  async voltaAntes() { const b = await M.estante.bd('ficheiros', 'readonly', s => s.get(ANTES)); if (!b) return; const o = JSON.parse(await b.text()); for (const p of M.chaves()) if (/^(estado|itens|dias)\//.test(p) && !(p in o.dados)) M.tira(p); M.poeTudo(o.dados); if (o.agenda?.length) M.agenda.repoe(o.agenda); M.rota(); }
};
})();
