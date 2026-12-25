/* partilha.js — no site, as listas com ficheiro próprio: cada uma é um ficheiro na Google Drive, no Nextcloud ou no GitHub, que se partilha
   sozinho, sem levar mais nada do Mundos. Quem dá acesso é o próprio serviço; o Mundos só lê e escreve o ficheiro com a conta de cada um.
   O ficheiro: {mundos: 'lista', nome, m, nota, hm: hora do nome e da nota, r: {chave: [hora, entrada ou null, hora do sítio, hora do feito]}}. As mudanças
   juntam-se entrada a entrada, e em cada uma ganha a mais recente. O sítio na ordem e o «feito» têm hora à parte, para que mudar uma de sítio não apague
   a nota que outra pessoa lhe escreveu; as que saem ficam marcadas com null, para não voltarem de outro aparelho.
   Na lista daqui (itens/dossier-…) ficam fich: {f, lig, r: onde está}, h: {chave: hora, chave~o: hora do sítio, chave~f: hora do feito} e hm. O que cada um já viu ou leu nunca vai no ficheiro. */
(() => {
const M = window.M, L = M.lig, D = M.dossiers; if (!L) return;
const {$, esc, ic} = M, KP = 'mundos-listas', ANO = 120 * 864e5, MAX = 3000, SERV = ['google', 'nextcloud', 'github'], falha = L.falha;
const P = M.partilhas = {}, sit = {}, relogios = {}, fila = {}, tentativas = {};
const loc = id => L.le(KP, {})[id] || {}, poeLoc = (id, o) => { const t = L.le(KP, {}); if (o) t[id] = {...t[id], ...o}; else delete t[id]; L.grava(KP, t); };
const F = f => L.F[f]?.listas, servico = d => L.F[d.fich.f]?.nome || '', todas = () => D.todos().filter(d => d.fich), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
P.de = lig => todas().filter(d => d.fich.lig === lig); P.onde = d => `no ${servico(d)}`.replace('no Google', 'na Google Drive');

/* ---------- o que vai no ficheiro, e o que se aceita dele ---------- */
const txt = (s, n) => typeof s === 'string' ? s.slice(0, n) : '', url = u => /^https?:\/\/\S+$/i.test(txt(u, 2000)) ? txt(u, 2000) : '', num = (x, d = 0) => Number.isFinite(x) ? x : d, chaveBoa = k => /^[\w-]{1,60}$/.test(k) && !/^__/.test(k);
const limpa = x => { const r = {n: txt(x.t, 300) || txt(x.n, 300), s: txt(x.s, 300), u: url(x.u), capa: M.capaBoa(x.capa) ? x.capa : '', nota: txt(x.nota, 2000), serie: x.serie ? 1 : 0, ok: x.ok ? 1 : 0}; for (const k in r) if (!r[k]) delete r[k]; return {...r, o: num(x.o)}; };
const miolo = x => { if (!x) return null; const {o, ok, ...c} = limpa(x); return c; }, PARTES = [['o', '~o'], ['ok', '~f']];
const mundoBom = m => D.mundos[m] && !D.mundos[m].palco ? m : 'listas';
const pinta = d => { const r = {}, h = d.h || {}, vivos = new Map(d.l.map(x => [x.k, x])), velho = Date.now() - ANO; for (const k in h) { if (k.includes('~')) continue; const x = vivos.get(k); if (x || h[k] > velho) r[k] = x ? [h[k], limpa(x), h[k + '~o'] || 0, h[k + '~f'] || 0] : [h[k], null]; } return {mundos: 'lista', nome: d.nome, m: d.m, nota: d.nota || '', hm: d.hm || 1, r}; };
P.texto = d => JSON.stringify(pinta(d));
const abre = t => { let o; try { o = JSON.parse(t); } catch {} if (o?.mundos !== 'lista' || !o.r || typeof o.r !== 'object') throw falha('forma', 'Esse ficheiro não é uma lista do Mundos, ou está estragado.');
  const r = {}; let n = 0; for (const k of Object.keys(o.r)) { const x = o.r[k]; if (!chaveBoa(k) || !Array.isArray(x) || !(x[0] > 0 && x[0] < 1e15) || n >= MAX) continue; const e = x[1] && typeof x[1] === 'object' ? limpa(x[1]) : null; if (e && !e.n) continue; const hora = t => t > 0 && t < 1e15 ? t : 0; r[k] = [x[0], e, hora(x[2]), hora(x[3])]; n++; }
  return {nome: txt(o.nome, 80) || 'Lista', m: mundoBom(o.m), nota: txt(o.nota, 2000), hm: num(o.hm, 1), r}; };

/* ---------- carimbar o que muda aqui ---------- */
/* a ordem é um número em cada entrada: ao mudar uma de sítio só essa muda, e a ordem dos outros não se perde */
const ordena = l => {
  const o = l.map(x => Number.isFinite(x.o) ? x.o : null), m = [], ant = []; /* fica como está a maior sequência que já vem por ordem */
  o.forEach((v, i) => { m[i] = v == null ? 0 : 1; ant[i] = -1; if (v != null) for (let j = 0; j < i; j++) if (o[j] != null && (o[j] < v || o[j] === v && l[j].k < l[i].k) && m[j] + 1 > m[i]) { m[i] = m[j] + 1; ant[i] = j; } });
  const fica = new Set(); let i = m.length ? m.indexOf(Math.max(...m)) : -1; if (i >= 0 && o[i] == null) i = -1; for (; i >= 0; i = ant[i]) fica.add(i);
  let a = null, mal = false; const r = l.map((x, i) => { if (fica.has(i)) { a = o[i]; return x; } let s = null; for (let j = i + 1; j < l.length; j++) if (fica.has(j)) { s = o[j]; break; } const v = a == null ? s == null ? 1 : s - 1 : s == null ? a + 1 + Math.random() / 2 : a + (s - a) * (.35 + Math.random() * .3); /* um pouco ao acaso, para duas pessoas não darem o mesmo número a coisas diferentes */ if (v === a || v === s) mal = true; a = v; return {...x, o: v}; });
  return mal ? l.map((x, i) => ({...x, o: i + 1})) : r;
};
P.carimba = (antes, d) => {
  const agora = Date.now(), h = {...antes?.h, ...d.h}, l = ordena(d.l.map(D.solta)), era = new Map((antes?.l || []).map(x => [x.k, x])), sobe = k => { h[k] = Math.max(agora, (h[k] || 0) + 1); };
  for (const x of l) { const y = era.get(x.k); era.delete(x.k); if (!y || !h[x.k] || !igual(miolo(x), miolo(y))) sobe(x.k); if (y) for (const [c, s] of PARTES) if (num(x[c]) !== num(y[c])) sobe(x.k + s); } for (const k of era.keys()) sobe(k);
  const mudou = !antes || !antes.hm || ['nome', 'nota', 'm'].some(c => (antes[c] || '') !== (d[c] || ''));
  P.agenda(d.id); return {...d, l, h, hm: mudou ? Math.max(agora, (antes?.hm || 0) + 1) : antes.hm};
};
/* junta o que veio do ficheiro ao que há aqui; sobe diz se aqui há alguma coisa que lá falta */
const junta = (d, f) => {
  const h = {...d.h}, l = new Map(d.l.map(x => [x.k, x])), de = D.mundos[f.hm > (d.hm || 0) ? f.m : d.m].tipo, r = {...d}; let sobe = false;
  for (const k in f.r) {
    const [t, x, ...horas] = f.r[k], a = h[k] || 0, y = l.get(k), n = JSON.stringify(miolo(x)), q = JSON.stringify(miolo(y)), dele = t > a || t === a && n > q;
    if (dele) h[k] = t; else if (t < a || n !== q) sobe = true;
    if (dele ? !x : !y) { l.delete(k); continue; } if (!x) continue;
    if (!y) { l.set(k, {k, de, id: '', so: 1, ...x}); PARTES.forEach(([, s], i) => { if (horas[i]) h[k + s] = horas[i]; }); continue; }
    const e = dele ? {k, de: y.de || de, id: y.id || '', so: 1, ...miolo(x), ...(y.ok ? {ok: 1} : {}), o: num(y.o)} : {...y}; let mexeu = dele;
    PARTES.forEach(([c, s], i) => { const b = h[k + s] || 0, u = horas[i] || 0, vx = num(x[c]), vy = num(y[c]); if (u > b || u === b && vx > vy) { if (u) h[k + s] = u; if (vx || c === 'o') e[c] = vx; else delete e[c]; mexeu = true; } else if (u < b || vx < vy) sobe = true; });
    if (mexeu) l.set(k, e);
  }
  const velho = Date.now() - ANO; for (const k in h) if (!k.includes('~') && !f.r[k] && (l.has(k) || h[k] > velho)) sobe = true;
  if (f.hm > (d.hm || 0)) Object.assign(r, {nome: f.nome, nota: f.nota, m: f.m, hm: f.hm}); else if (f.hm < (d.hm || 0)) sobe = true;
  return {d: {...r, h, l: [...l.values()].map(x => ({...x, de: D.mundos[r.m].tipo})).sort((a, b) => num(a.o) - num(b.o) || (a.k < b.k ? -1 : 1))}, sobe};
};
/* dois aparelhos da mesma pessoa mexeram na lista antes de se verem (casa.js) */
P.funde = (velha, nova) => { const d = {l: [], ...nova}; return junta(d, pinta({l: [], ...velha})).d; };

/* ---------- a ronda: ler, juntar, escrever ---------- */
const estado = (id, s, m = '', e = {}) => { sit[id] = {...sit[id], s, m, code: '', ...e}; M.toca('~lista-' + id); };
P.sit = id => sit[id] || {s: 'liga', m: ''};
P.agenda = (id, ms) => { clearTimeout(relogios[id]); relogios[id] = setTimeout(() => P.agora(id), ms ?? F(D.le(id)?.fich?.f)?.espera ?? 2500); };
async function ronda(id) {
  for (let n = 0; ; n++) {
    let d = D.le(id); if (!d?.fich) return; const l = L.uma(d.fich.lig), g = F(d.fich.f); if (!l || !g || !L.tem(l, 'listas')) throw falha('falta', `Falta entrar nesta conta (${d.fich.lig.split(':').slice(1).join(':')}) neste aparelho.`);
    /* uma entrada sem hora veio de uma versão que não as punha: conta como nova */
    if (!d.hm || d.l.some(x => !d.h?.[x.k])) { M.poeItem(P.carimba(d.hm ? d : null, d)); d = D.le(id); }
    const x = loc(id), sujo = x.env !== P.texto(d), r = await g.le(l, d.fich.r, sujo ? null : x.v); sit[id] = {...sit[id], soLe: r.soLe, meu: r.meu}; if (r.igual) { poeLoc(id, {em: Date.now()}); return; }
    const f = abre(r.texto); d = D.le(id); if (!d?.fich) return; const j = junta(d, f); if (!igual(j.d, d)) M.poe('itens/' + id, (({id: _, ...o}) => o)(j.d));
    const t = P.texto(D.le(id)); if (!j.sobe) { poeLoc(id, {v: r.v, env: t, em: Date.now()}); return; } if (r.soLe) { poeLoc(id, {v: r.v}); throw falha('so-le', 'Só podes ver esta lista. Quem a criou tem de te dar acesso para editar.'); }
    try { const v = await g.escreve(l, d.fich.r, t, r.v); poeLoc(id, {v, env: t, em: Date.now()}); if (P.texto(D.le(id) || {l: []}) !== t) P.agenda(id); return; } catch (e) { if (e?.code !== 'conflito' || n > 4) throw e; await new Promise(k => setTimeout(k, 300 + Math.random() * 900)); }
  }
}
P.agora = id => { clearTimeout(relogios[id]); return fila[id] = fila[id] || (async () => {
  if (sit[id]?.s !== 'sim') estado(id, 'liga'); try { await (navigator.locks ? navigator.locks.request('mundos-lista-' + id, () => ronda(id)) : ronda(id)); tentativas[id] = 0; estado(id, 'sim'); }
  catch (e) { console.warn('lista', id, e); const parado = ['entrar', 'so-le', 'sem', 'sem-espaco', 'longe', 'falta', 'sumiu', 'forma'].includes(e?.code); estado(id, parado ? 'parado' : 'erro', e?.pt || 'O serviço desta lista não respondeu. O que mudares fica aqui e segue depois.', {code: e?.code || ''}); if (!parado) P.agenda(id, Math.min(3e5, 15000 * 2 ** (tentativas[id] = (tentativas[id] || 0) + 1) / 2)); }
  finally { delete fila[id]; } })(); };
const todasJa = () => { if (!document.hidden) for (const d of todas()) if (!['parado', 'erro'].includes(sit[d.id]?.s)) P.agora(d.id); };
document.addEventListener('visibilitychange', () => { for (const d of todas()) if (document.hidden ? loc(d.id).env !== P.texto(d) : Date.now() - (loc(d.id).em || 0) > 1e4 && sit[d.id]?.s !== 'parado') P.agora(d.id); });
addEventListener('online', todasJa); setInterval(todasJa, 6e4); setTimeout(todasJa, 3000);
L.aoMudar(() => { for (const d of todas()) if (['falta', 'entrar'].includes(sit[d.id]?.code) && L.uma(d.fich.lig) && !L.uma(d.fich.lig).falta) P.agora(d.id); });

/* ---------- dar a uma lista o seu ficheiro ---------- */
const conta = f => L.todas('listas').filter(l => l.f === f && L.tem(l, 'listas'));
P.servicos = () => SERV.map(f => ({f, nome: f === 'google' ? 'Google Drive' : L.F[f].nome, diz: L.F[f].diz.listas, ja: f !== 'github' && conta(f).length}));
async function cria(id, l) {
  const d = D.le(id); if (!d || d.fich) return; M.avisa('A criar o ficheiro da lista…');
  try { const c = P.carimba(null, {...d, h: {}}), r = await F(l.f).cria(l, d.nome, P.texto(c)), agora = D.le(id); if (!agora) return; poeLoc(id, null);
    M.poeItem(P.carimba(c, {...c, ...agora, h: c.h, hm: c.hm, l: agora.l.map(x => ({...x, o: c.l.find(y => y.k === x.k)?.o})), fich: {f: l.f, lig: l.id, r}})); await P.agora(id); M.avisa('A lista já tem o seu ficheiro.'); }
  catch (e) { console.warn('lista nova', e); M.avisa(e?.pt || 'Não consegui criar o ficheiro. A lista ficou com os teus dados.'); if (l.so === 'listas' && !P.de(l.id).length) L.tira(l.id); }
  if (location.hash === D.rota(id)) M.rota();
}
/* a conta certa: a que há, a que se escolhe se houver várias, ou uma que se liga agora */
const comConta = (f, p, l0) => { const l = f === 'github' ? [] : conta(f); L.poeUso('lista-p', p); if (l.length === 1 && !l0) return L.ligou(l[0], 'listas'); if (!l.length || l0) { const g = L.todas().filter(x => x.f === f && !x.so); return L.liga(f, 'listas', l0 || (f === 'google' && g.length === 1 ? g[0] : undefined)); }
  M.folha('Com que conta?', `<div class="menu">${l.map(x => `<button data-l="${esc(x.id)}">${esc(x.nome)}</button>`).join('')}<button data-l="">${ic('mais')} Outra conta</button></div>`, (el, fecha) => { el.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; fecha(); const x = L.uma(b.dataset.l); x ? L.ligou(x, 'listas') : L.liga(f, 'listas'); }; }); };
L.quandoLiga('listas', l => { const p = L.uso('lista-p'); L.poeUso('lista-p', null); if (p?.op === 'cria') return cria(p.id, l); if (p?.op === 'junta') return entra(p.inv, l); todasJa(); });
P.poeEm = (id, f) => comConta(f, {op: 'cria', id});

/* ---------- partilhar ---------- */
const b64u = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), deB64u = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
/* o convite diz só onde está o ficheiro e o nome da lista: sem acesso dado pelo serviço, não abre nada */
P.convite = d => location.href.split('#')[0] + '#listas-juntar-' + b64u(JSON.stringify({f: d.fich.f, ...d.fich.r, n: d.nome}));
P.leConvite = t => { try { const o = JSON.parse(deB64u((String(t).match(/listas-juntar-([\w-]+)/) || [, String(t).trim()])[1])), s = (k, re) => typeof o[k] === 'string' && re.test(o[k]); if (o.f === 'google' ? !s('i', /^[\w-]{10,120}$/) : o.f === 'nextcloud' ? !(s('b', /^https:\/\/[^\s?#@]+$/) || s('b', /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/)) || !s('p', /\.mundos\.json$/) || !s('i', /^\d*$/) : o.f === 'github' ? !s('r', /^[\w.-]+\/[\w.-]+$/) || !s('p', /^listas\/[\w-]+\.mundos\.json$/) : true) return null; const r = o.f === 'google' ? {i: o.i} : o.f === 'nextcloud' ? {b: o.b, p: o.p, i: o.i} : {r: o.r, p: o.p}; return {f: o.f, r, n: txt(o.n, 80) || 'Lista'}; } catch { return null; } };
const VAI = '<p class="nota">Vai no ficheiro: o nome e a nota da lista e, de cada entrada, o nome, o autor ou realizador, a capa, a ligação e a nota. Não vai o que já viste ou leste, nem as tuas outras listas.</p>';
P.partilha = id => {
  const d = D.le(id); if (!d) return;
  if (!d.fich) return M.folha('Partilhar esta lista', `<p>Para a partilhares, a lista passa a ter um ficheiro só dela. Onde o queres?</p><div class="lg-f">${P.servicos().map(s => `<button data-f="${s.f}"><b>${s.nome}</b><small>${esc(s.diz)}</small></button>`).join('')}</div>${VAI}`, (el, fecha) => { el.onclick = e => { const f = e.target.closest('[data-f]')?.dataset.f; if (f) { fecha(); P.poeEm(id, f); } }; });
  const g = F(d.fich.f), l = L.uma(d.fich.lig), {f, r} = d.fich, cv = P.convite(d), sair = '<button class="lig" data-sair>Deixar de ligar esta lista ao ficheiro</button>';
  M.folha('Partilhar «' + d.nome + '»', `${f === 'google' ? `<form class="form"><label>E-mail da pessoa, da conta Google dela<input name="mail" type="email" required autocomplete="off" placeholder="nome@gmail.com"></label><button class="bt cheio">Convidar</button></form><p class="nota">A Google manda-lhe um e-mail com o convite, e ela passa a poder ver e mudar esta lista.</p><div data-ps></div>`
    : f === 'nextcloud' ? `<ol class="resp lg-passos"><li><a href="${esc(g.cartao(r))}" target="_blank" rel="noopener">Abre o ficheiro no Nextcloud</a> e partilha-o com a conta da pessoa, com licença para editar. Tem de ser uma conta da mesma nuvem.</li><li>Manda-lhe o convite, para o Mundos dela abrir a lista.</li></ol>`
    : `<ol class="resp lg-passos"><li><a href="${esc(g.cartao(r))}" target="_blank" rel="noopener">Abre os acessos do repositório</a> e junta a conta do GitHub da pessoa.</li><li>Manda-lhe o convite. Ela vai precisar de criar uma chave no GitHub.</li></ol>`}
    <div class="acoes"><button class="bt" data-cv>${ic('copia')} Copiar o convite</button></div><p class="nota">O convite sozinho não dá acesso a ninguém: só abre a quem deste acesso.</p>${VAI}<p>${sair}</p>`, (el, fecha) => {
    const ps = $('[data-ps]', el), pessoas = async () => { if (!ps || !l) return; try { const x = await g.pessoas(l, r); if (!el.isConnected) return; ps.innerHTML = `<h3>Quem tem acesso</h3><ul class="linhas">${x.map(p => `<li><span><b>${esc(p.nome)}</b>${p.dono ? '<small>criou a lista</small>' : ''}</span>${p.dono ? '' : `<button class="bt" data-tp="${esc(p.id)}">Tirar</button>`}</li>`).join('')}</ul>`; } catch { /* quem não criou a lista pode não ver quem lá está */ } }; pessoas();
    const fm = $('form', el); if (fm) fm.onsubmit = async e => { e.preventDefault(); const b = $('button', fm), mail = M.campos(fm).mail.trim(); b.disabled = true; try { if (!l) throw falha('falta', 'Falta entrar nesta conta neste aparelho.'); await g.convida(l, r, mail, `Lista «${d.nome}», no Mundos. Para a teres no teu, abre: ${cv}`); fm.reset(); M.avisa(`Convite enviado a ${mail}.`); pessoas(); } catch (x) { M.avisa(x?.pt || 'Não consegui convidar.'); } b.disabled = false; };
    el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if ('cv' in b.dataset) M.copia(cv); else if ('sair' in b.dataset) { fecha(); P.sai(id); } else if (b.dataset.tp) { b.disabled = true; try { await g.tira(l, r, b.dataset.tp); M.avisa('Já não tem acesso.'); } catch (x) { M.avisa(x?.pt || 'Não consegui.'); } pessoas(); } };
  });
};
P.sai = id => M.folha('Deixar de ligar ao ficheiro?', `<p>A lista fica aqui como está agora, só tua, e deixa de receber e de mandar mudanças. O ficheiro continua ${esc(P.onde(D.le(id)))}, com quem lá tem acesso.</p><div class="acoes"><button class="bt cheio" data-sim>Ficar só com a minha cópia</button></div>`, (el, fecha) => { $('[data-sim]', el).onclick = () => { const {id: _, fich, h, hm, ...d} = D.le(id); M.poe('itens/' + id, d); poeLoc(id, null); delete sit[id]; fecha(); M.rota(); }; });

/* ---------- entrar numa lista de outra pessoa ---------- */
const resumo = (f, r) => [f, r.i || r.r + '/' + r.p, r.i ? '' : r.b || ''].join('|'), daRef = (f, r) => todas().find(d => d.fich.f === f && resumo(f, d.fich.r) === resumo(f, r));
async function entra(inv, l) {
  const g = F(inv.f), ja = daRef(inv.f, inv.r); if (ja) return M.ir(D.rota(ja.id)); M.avisa('A abrir a lista…');
  try {
    let r = inv.r, x; if (inv.f === 'github' && l.r.toLowerCase() !== r.r.toLowerCase()) throw falha('longe', 'Esta chave é de outro repositório.'); if (g.acha) r = await g.acha(l, r);
    try { x = await g.le(l, r); } catch (e) { if (e?.code !== 'longe' || !g.escolhe) throw e; /* só depois de um toque: a janela da Google abre por cima desta página */
      if (!await new Promise(ok => M.folha('Só falta escolher o ficheiro', `<p>A Google só deixa o Mundos abrir um ficheiro de outra pessoa depois de o escolheres. Na janela que vai abrir, escolhe <b>${esc(inv.n)}.mundos.json</b>.</p><div class="acoes"><button class="bt cheio" data-sim>Escolher na Google Drive</button></div>`, (el, fecha) => { $('[data-sim]', el).onclick = () => { fecha(); ok(true); }; const t = setInterval(() => { if (!el.isConnected) { clearInterval(t); ok(false); } }, 400); }))) return;
      if (!await g.escolhe(l, r)) throw falha('longe', `Não vi a lista. Confirma que ta partilharam com a conta ${l.nome}.`); x = await g.le(l, r); }
    const f = abre(x.texto), h = [...resumo(inv.f, r)].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381).toString(36), id = `dossier-p${h}`;
    const {id: _, ...d} = junta({id, tipo: 'dossier', m: f.m, nome: f.nome, nota: f.nota, l: [], h: {}, hm: 0, criado: Date.now(), fich: {f: inv.f, lig: l.id, r, conv: 1}}, f).d; M.poe('itens/' + id, d); poeLoc(id, null); P.agora(id); M.ir(D.rota(id)); M.avisa(`«${f.nome}» está nas tuas listas.`);
  } catch (e) { console.warn('entrar na lista', e); M.avisa(e?.pt || 'Não consegui abrir essa lista.'); }
}
P.juntar = (el, cod) => {
  const inv = P.leConvite(cod), ja = inv && daRef(inv.f, inv.r); if (ja) { setTimeout(() => location.replace(D.rota(ja.id))); return; }
  if (!inv) { el.innerHTML = `<section class="cartao"><h2>Este convite não está completo</h2><p>Pede a quem te convidou que o copie outra vez, em «Partilhar».</p><a class="lig" href="#listas">As minhas listas ${ic('seta')}</a></section>`; return; }
  const s = P.servicos().find(x => x.f === inv.f); el.innerHTML = `<section class="cartao cor"><p class="nota">Convite para uma lista</p><h2 class="d-n">${esc(inv.n)}</h2><p>Está ${inv.f === 'google' ? 'na Google Drive' : inv.f === 'nextcloud' ? `no Nextcloud ${esc(inv.r.b.replace(/^https?:\/\//, ''))}` : `no GitHub, em ${esc(inv.r.r)}`} de quem te convidou. Entras com a tua conta, e depois todos vêem e mudam a mesma lista.</p><div class="acoes"><button class="bt cheio" data-vai>Entrar na lista</button></div></section>`;
  $('[data-vai]', el).onclick = () => { if (s.f === 'nextcloud') { const c = conta('nextcloud').filter(l => l.base === inv.r.b); L.poeUso('lista-p', {op: 'junta', inv}); return c.length ? L.ligou(c[0], 'listas') : L.liga('nextcloud', 'listas', {base: inv.r.b, u: ''}); } if (s.f === 'github') { const c = L.uma('github:' + inv.r.r.toLowerCase()); if (c?.so === 'listas') return entra(inv, c); return comConta('github', {op: 'junta', inv}, {r: inv.r.r, conv: 1}); } comConta('google', {op: 'junta', inv}); };
};

/* ---------- a linha de estado, na página da lista ---------- */
P.mostra = (el, id) => {
  const p = () => { const d = D.le(id); if (!el.isConnected || !d?.fich) return; const s = P.sit(id), em = loc(id).em, h = em && new Date(em), l = L.uma(d.fich.lig);
    el.innerHTML = `<p class="lg-st" data-s="${s.s}">${s.s === 'sim' ? `Guardada ${esc(P.onde(d))}${h ? `, às ${M.hora(h.getHours() * 60 + h.getMinutes())}` : ''}.${s.soLe ? ' Só a podes ver.' : ''}` : s.s === 'liga' ? 'A sincronizar…' : esc(s.m)}</p>${s.s === 'parado' || s.s === 'erro' ? `<div class="acoes">${['falta', 'entrar', 'sem'].includes(s.code) ? '<button class="bt" data-lg="entra">Entrar nesta conta</button>' : s.code === 'longe' && F(d.fich.f).escolhe ? '<button class="bt" data-lg="escolhe">Escolher o ficheiro</button>' : '<button class="bt" data-lg="outra">Tentar outra vez</button>'}</div>` : ''}`;
    const b = $('[data-lg]', el); if (b) b.onclick = async e => { e.stopPropagation(); b.disabled = true; try { const q = b.dataset.lg; if (q === 'entra') { L.poeUso('lista-p', null); if (l && !l.falta && d.fich.f !== 'google') await L.f(l).entra(l); else if (l?.falta) await L.f(l).entra(l); else await L.liga(d.fich.f, 'listas', l || (d.fich.f === 'nextcloud' ? {base: d.fich.r.b, u: ''} : d.fich.f === 'github' ? {r: d.fich.r.r, conv: d.fich.conv} : undefined)); } else if (q === 'escolhe') await F('google').escolhe(l, d.fich.r); } catch (x) { if (x?.code !== 'cancelled') M.avisa(x?.pt || 'Não consegui.'); } P.agora(id); }; };
  p(); M.quando('~lista-' + id, p); P.agora(id); const t = setInterval(() => { if (!document.hidden && !['parado', 'erro'].includes(P.sit(id).s)) P.agora(id); }, 2e4); M.aoSair(() => clearInterval(t));
};
})();
