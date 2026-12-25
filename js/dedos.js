/* dedos.js — onde se põem os dedos: notas, escalas, arpejos e acordes nos seis instrumentos.
   Só contas, sem página: a Pauta (pauta.js) desenha o que daqui sai. Carrega-se só quando a Pauta se abre.
   Oitavas: dó4 é o dó central, lá4 dá 440 Hz. */
(() => {
const M = window.M, D = M.dedos = {};

/* ---------- notas com nome próprio: fá♯ e sol♭ soam iguais, mas não se escrevem nem se dedilham da mesma maneira ---------- */
const LET = 'CDEFGAB', SEMI = [0, 2, 4, 5, 7, 9, 11], PT = ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'], ALT = {'-2': '♭♭', '-1': '♭', 0: '', 1: '♯', 2: '♯♯'};
const no = (l, a, o) => ({l, a, o, m: 12 * (o + 1) + SEMI[l] + a});                       /* letra 0–6, alteração, oitava */
const deTexto = t => { const x = /^([A-G])(#{1,2}|b{1,2})?(-?\d)$/.exec(t); return no(LET.indexOf(x[1]), x[2] ? (x[2][0] === '#' ? x[2].length : -x[2].length) : 0, +x[3]); };
const quintas = (l, a) => [0, 2, 4, -1, 1, 3, 5][l] + 7 * a;                               /* sustenidos (+) ou bemóis (−) do tom maior */
const naArmacao = (l, sig) => sig > 0 ? +([3, 0, 4, 1, 5, 2, 6].indexOf(l) < sig) : sig < 0 ? -([6, 2, 5, 1, 4, 0, 3].indexOf(l) < -sig) : 0;
const degrau = n => n.o * 7 + n.l;                                                          /* altura na pauta */
/* escreve um som qualquer com o nome que fica bem numa armação */
const escreve = (m, sig = 0) => { let melhor = null; for (let l = 0; l < 7; l++) for (const a of [0, 1, -1]) { const o = (m - SEMI[l] - a) / 12 - 1; if (!Number.isInteger(o)) continue; const c = (naArmacao(l, sig) === a ? 0 : 2) + (a ? (Math.sign(a) === (sig < 0 ? -1 : 1) ? .5 : 1) : 0) + (sig === 0 && (l === 6 || l === 2) && a === -1 ? -.7 : 0) + (a && (l === 2 && a > 0 || l === 6 && a > 0 || l === 3 && a < 0 || l === 0 && a < 0) ? 3 : 0); if (!melhor || c < melhor.c) melhor = {c, n: no(l, a, o)}; } return melhor.n; };
/* a armação que pede menos acidentes a um conjunto de sons */
const armacao = ms => { let r = {c: 1e9, s: 0}; for (const s of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) { const esc = new Set([0, 1, 2, 3, 4, 5, 6].map(l => (SEMI[l] + naArmacao(l, s) + 12) % 12)); const c = ms.filter(m => !esc.has(m % 12)).length * 10 + Math.abs(s); if (c < r.c) r = {c, s}; } return r.s; };
const diz = (n, letras, oitava = true) => (letras ? LET[n.l] : PT[n.l]) + ALT[n.a] + (oitava ? n.o : '');
Object.assign(D, {no, deTexto, quintas, naArmacao, escreve, armacao, diz, degrau, LET, SEMI, PT});

/* ---------- escalas, arpejos e acordes: [passos na pauta, meios-tons] a contar da tónica ---------- */
const E7 = s => s.map((x, i) => [i, x]);
D.ESCALAS = {
  maior: {n: 'Maior', g: E7([0, 2, 4, 5, 7, 9, 11]), sig: 0},
  menor: {n: 'Menor natural', g: E7([0, 2, 3, 5, 7, 8, 10]), sig: -3},
  harmonica: {n: 'Menor harmónica', g: E7([0, 2, 3, 5, 7, 8, 11]), sig: -3},
  melodica: {n: 'Menor melódica', g: E7([0, 2, 3, 5, 7, 9, 11]), desce: E7([0, 2, 3, 5, 7, 8, 10]), sig: -3},
  cromatica: {n: 'Cromática', cromatica: 1, sig: 0},
  pentamaior: {n: 'Pentatónica maior', g: [[0, 0], [1, 2], [2, 4], [4, 7], [5, 9]], sig: 0},
  pentamenor: {n: 'Pentatónica menor', g: [[0, 0], [2, 3], [3, 5], [4, 7], [6, 10]], sig: -3},
  blues: {n: 'Blues', g: [[0, 0], [2, 3], [3, 5], [4, 6], [4, 7], [6, 10]], sig: -3},
  flamenca: {n: 'Frígia maior (flamenca)', g: E7([0, 1, 4, 5, 7, 8, 10]), sig: -4},
  dorico: {n: 'Modo dórico', g: E7([0, 2, 3, 5, 7, 9, 10]), sig: -2},
  frigio: {n: 'Modo frígio', g: E7([0, 1, 3, 5, 7, 8, 10]), sig: -4},
  lidio: {n: 'Modo lídio', g: E7([0, 2, 4, 6, 7, 9, 11]), sig: 1},
  mixolidio: {n: 'Modo mixolídio', g: E7([0, 2, 4, 5, 7, 9, 10]), sig: -1},
  locrio: {n: 'Modo lócrio', g: E7([0, 1, 3, 5, 6, 8, 10]), sig: -5},
  tons: {n: 'Tons inteiros', g: [[0, 0], [1, 2], [2, 4], [3, 6], [4, 8], [5, 10]], sig: 0}
};
const T = (s, n, g, sig = 0) => ({s, n, g, sig});
D.ACORDES = {
  M: T('', 'Maior', [[0, 0], [2, 4], [4, 7]]), m: T('m', 'Menor', [[0, 0], [2, 3], [4, 7]], -3),
  7: T('7', 'Sétima (dominante)', [[0, 0], [2, 4], [4, 7], [6, 10]], -1), maj7: T('maj7', 'Sétima maior', [[0, 0], [2, 4], [4, 7], [6, 11]]), m7: T('m7', 'Menor com sétima', [[0, 0], [2, 3], [4, 7], [6, 10]], -3),
  dim: T('dim', 'Diminuto', [[0, 0], [2, 3], [4, 6]], -3), dim7: T('dim7', 'Sétima diminuta', [[0, 0], [2, 3], [4, 6], [6, 9]], -3), m7b5: T('m7♭5', 'Meio-diminuto', [[0, 0], [2, 3], [4, 6], [6, 10]], -3),
  aum: T('aug', 'Aumentado', [[0, 0], [2, 4], [4, 8]]), sus4: T('sus4', 'Quarta suspensa', [[0, 0], [3, 5], [4, 7]]), sus2: T('sus2', 'Segunda suspensa', [[0, 0], [1, 2], [4, 7]]), '7sus4': T('7sus4', 'Sétima com quarta suspensa', [[0, 0], [3, 5], [4, 7], [6, 10]], -1),
  6: T('6', 'Sexta', [[0, 0], [2, 4], [4, 7], [5, 9]]), m6: T('m6', 'Menor com sexta', [[0, 0], [2, 3], [4, 7], [5, 9]], -3), mM7: T('m(maj7)', 'Menor com sétima maior', [[0, 0], [2, 3], [4, 7], [6, 11]], -3),
  add9: T('add9', 'Com nona', [[0, 0], [2, 4], [4, 7], [8, 14]]), 9: T('9', 'Nona', [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14]], -1), maj9: T('maj9', 'Nona com sétima maior', [[0, 0], [2, 4], [4, 7], [6, 11], [8, 14]]), m9: T('m9', 'Menor com nona', [[0, 0], [2, 3], [4, 7], [6, 10], [8, 14]], -3),
  '7b9': T('7♭9', 'Sétima com nona menor', [[0, 0], [2, 4], [4, 7], [6, 10], [8, 13]], -1), '7s9': T('7♯9', 'Sétima com nona aumentada', [[0, 0], [2, 4], [4, 7], [6, 10], [8, 15]], -1), 5: T('5', 'Só quinta', [[0, 0], [4, 7]])
};
/* a tónica escreve-se com o nome que dá menos alterações na armação */
const tonica = (pc, sig) => { let r = null; for (let l = 0; l < 7; l++) for (const a of [0, 1, -1]) { if ((SEMI[l] + a + 12) % 12 !== pc) continue; const q = quintas(l, a) + sig, c = Math.abs(q) + (Math.abs(q) > 7 ? 50 : 0) + (q === -6 ? (sig === -3 ? -.1 : .1) : 0) + (a ? .05 : 0); if (!r || c < r.c) r = {c, l, a, sig: q}; } return r; };
D.tonica = tonica;
const soma = (r, [p, s]) => { const g = r.o * 7 + r.l + p, l = ((g % 7) + 7) % 7, o = Math.floor(g / 7), a = r.m + s - (12 * (o + 1) + SEMI[l]); return no(l, a, o); };
const oitava = (r, n) => no(r.l, r.a, r.o + n);
const simples = n => n.a < -1 ? no((n.l + 6) % 7, n.a + (n.l === 0 || n.l === 3 ? 1 : 2), n.o - (n.l === 0 ? 1 : 0)) : n;      /* si♭♭ passa a lá: nos acordes diminutos ninguém o escreve de outra maneira */
/* sobe a partir da nota mais grave possível; devolve as notas e a armação */
D.escala = (pc, tipo, desde, oit, desce = true) => {
  const x = D.ESCALAS[tipo], t = tonica(pc, x.sig); let r = no(t.l, t.a, Math.floor(desde / 12) - 2); while (r.m < desde) r = oitava(r, 1);
  const sobe = [], baixa = [];
  if (x.cromatica) { for (let i = 0; i <= 12 * oit; i++) sobe.push(escreve(r.m + i, 7)); for (let i = 12 * oit - 1; i >= 0; i--) baixa.push(escreve(r.m + i, -5)); sobe.forEach((n, i) => { if (n.a > 0 && (n.l === 2 || n.l === 6)) sobe[i] = escreve(n.m, 0); }); baixa.forEach((n, i) => { if (n.a < 0 && (n.l === 0 || n.l === 3)) baixa[i] = escreve(n.m, 0); }); }
  else { for (let k = 0; k < oit; k++) for (const g of x.g) sobe.push(soma(oitava(r, k), g)); sobe.push(oitava(r, oit)); for (let k = oit - 1; k >= 0; k--) for (const g of [...(x.desce || x.g)].reverse()) baixa.push(soma(oitava(r, k), g)); }
  return {raiz: r, sig: x.cromatica ? 0 : t.sig, notas: desce ? [...sobe, ...baixa] : sobe, sobe: sobe.length};
};
D.arpejo = (pc, tipo, desde, oit, desce = true) => {
  const x = D.ACORDES[tipo], t = tonica(pc, x.sig); let r = no(t.l, t.a, Math.floor(desde / 12) - 2); while (r.m < desde) r = oitava(r, 1);
  const g = x.g.map(([p, s]) => [p % 7, s % 12, p, s]).sort((a, b) => a[1] - b[1]), sobe = []; for (let k = 0; k < oit; k++) for (const y of g) sobe.push(simples(soma(oitava(r, k), y))); sobe.push(oitava(r, oit));
  return {raiz: r, sig: t.sig, notas: desce ? [...sobe, ...sobe.slice(0, -1).reverse()] : sobe, sobe: sobe.length};
};
D.acorde = (pc, tipo, desde = 60) => { const x = D.ACORDES[tipo], t = tonica(pc, x.sig); let r = no(t.l, t.a, Math.floor(desde / 12) - 2); while (r.m < desde) r = oitava(r, 1); return {raiz: r, sig: t.sig, cifra: LET[r.l] + ALT[r.a] + x.s, nome: PT[r.l] + ALT[r.a] + (/^(Maior|Menor|Diminuto|Aumentado|Meio)/.test(x.n) ? ' ' : ', ') + x.n.charAt(0).toLowerCase() + x.n.slice(1), notas: x.g.map(g => simples(soma(r, g))), pcs: x.g.map(g => (r.m + g[1]) % 12)}; };
/* dá a um som o nome que tem no acorde */
D.noAcorde = (m, ac) => { const i = ac.pcs.indexOf(m % 12); if (i < 0) return escreve(m, ac.sig); const n = ac.notas[i], o = n.o + Math.round((m - n.m) / 12); return no(n.l, n.a, o); };

/* ---------- caminho mais cómodo: escolhe uma posição para cada nota, contando o preço de cada mudança ---------- */
function caminho(ev, estados, passa, o = {}) {
  const {dur, fixos, chave} = o;
  let ant = null; const tr = []; let folga = 1;
  ev.forEach((e, i) => { let l = estados(e, i); const q = fixos && fixos[i]; if (q) { const so = l.filter(x => chave(x) === q); if (so.length) l = so; } if (!l.length) { tr.push(null); return; } const at = l.map(s => { let c = 1e9, de = -1; if (ant) ant.forEach((a, j) => { const v = a.c + passa(a.s, s) * folga; if (v < c) { c = v; de = j; } }); else c = 0; return {s, c: c + s.preco, de}; }); tr.push(at); ant = at; folga = dur && dur[i] >= 2 ? .22 : 1; });
  const r = Array(ev.length).fill(null); let j = -1;
  for (let i = ev.length - 1; i >= 0; i--) { const a = tr[i]; if (!a) continue; if (j < 0) j = a.reduce((b, x, k) => x.c < a[b].c ? k : b, 0); r[i] = a[j].s; j = a[j].de; }
  return r;
}
D.caminho = caminho;

/* ================================================= guitarra ================================================= */
const G = D.guitarra = {cordas: [64, 59, 55, 50, 45, 40], trastes: 19, faixa: [40, 83], clave: 'treble-8'};
G.chave = x => x.c + '.' + x.t;
G.sitios = m => G.cordas.map((v, i) => ({c: i + 1, t: m - v})).filter(x => x.t >= 0 && x.t <= G.trastes);
/* f = dedo, p = posição (o traste do indicador) */
const muda = (a, b) => !a.f || !b.f ? 0 : b.p > a.p ? [0, 0, .3, .8, 1.1][b.f] || (b.f === 'ϙ' ? .2 : 0) : a.f === 1 || a.f === 'ϙ' ? 0 : [0, 0, .4, .7, 1][a.f] || 0;
G.digita = (ns, o = {}) => {
  const P = o.pos || 0, preco = p => p <= 1 ? 0 : .15 + .09 * p;
  const est = n => { const r = [];
    for (const {c, t} of G.sitios(n.m)) {
      if (t === 0) { if (P > 1) { r.push({c, t, f: 0, p: P, preco: 2.4}); continue; } for (let p = 1; p <= (P || 9); p++) r.push({c, t, f: 0, p, preco: p > 4 ? .9 : p > 1 ? .35 : 0}); continue; }
      for (const [p, f, x] of [[t, 1, 0], [t - 1, 2, 0], [t - 2, 3, 0], [t - 3, 4, .08], [t - 4, 4, 1.7], [t + 1, 1, 1.5]]) if (p >= 1 && (!P || p === P)) r.push({c, t, f, p, preco: x + preco(p)});
    } return r; };
  const passa = (a, b) => { const dp = Math.abs(a.p - b.p), dc = Math.abs(a.c - b.c); return (dp ? 1.5 + .32 * dp - (a.f === 0 || b.f === 0 ? .5 : 0) + muda(a, b) : 0) + (dc > 1 ? .1 * (dc - 1) : 0) + (a.f && a.f === b.f && a.c !== b.c ? (a.t === b.t ? .2 : 1.1) : 0) + (a.f && b.f && a.c === b.c && dp === 0 && a.f === b.f && a.t !== b.t ? 1 : 0); };
  let r = caminho(ns, est, passa, {...o, chave: G.chave});
  if (P) r = r.map((x, i) => x || {...(G.sitios(ns[i].m)[0] || {c: 1, t: 0}), f: 0, p: P, fora: 1});
  return r;
};
/* que posições fixas dão para tocar tudo isto */
G.posicoes = ns => Array.from({length: 15}, (_, i) => i + 1).filter(p => ns.every(n => G.sitios(n.m).some(({t}) => t === 0 ? p === 1 : t >= p - 1 && t <= p + 4)));
G.opcoes = n => G.sitios(n.m).map(({c, t}) => ({c, t, f: t === 0 ? 0 : t <= 4 ? t : '', p: t === 0 ? 1 : Math.max(1, t - Math.min(t, 4) + 1)})).sort((a, b) => a.t - b.t);

/* dedos de um acorde: [6.ª … 1.ª], -1 = não se toca. Devolve os dedos e a barra, se houver */
G.dedosDe = fr => {
  const d = fr.map(() => 0), pr = fr.map((t, i) => ({t, i})).filter(x => x.t > 0); if (!pr.length) return {d, barra: null};
  const min = Math.min(...pr.map(x => x.t)), no1 = pr.filter(x => x.t === min), de = no1[0].i, ate = no1.at(-1).i; let barra = null, resto = pr;
  const livre = fr.slice(de, ate + 1).every(t => t !== 0 && (t === -1 || t >= min));      /* nenhuma corda solta por baixo da barra */
  const juntas = no1.length > 1 && livre && ate === 5 && no1.length === ate - de + 1;
  if (no1.length > 1 && livre && (pr.length > 4 || juntas && pr.length > no1.length)) { barra = {t: min, de, ate}; no1.forEach(x => { d[x.i] = 1; }); resto = pr.filter(x => x.t > min); }
  let f = barra ? 2 : 1; const gr = [...new Set(resto.map(x => x.t))].sort((a, b) => a - b); let faltam = resto.length;
  for (const t of gr) { const l = resto.filter(x => x.t === t).sort((a, b) => a.i - b.i);
    const salto = barra ? t - min : 0; if (salto >= 2 && f === 2 && faltam <= 2) f = 3;    /* deixa o dedo médio de fora quando o anelar chega melhor */
    if (l.length > 5 - f - (faltam - l.length) && l.length > 1) { l.forEach(x => { d[x.i] = f; }); if (!barra) barra = {t, de: l[0].i, ate: l.at(-1).i, f}; f++; } else l.forEach(x => { d[x.i] = f++; });
    faltam -= l.length; }
  return {d, barra, mau: Math.max(...d) > 4};
};
/* formas que se deslocam no braço: r = traste da tónica; [corda da tónica, trastes da 6.ª à 1.ª em relação a r, x = não se toca] */
const X = 'x', FORMAS = {
  M: [[6, 0, 2, 2, 1, 0, 0], [5, X, 0, 2, 2, 2, 0], [4, X, X, 0, 2, 3, 2], [5, X, 0, -1, -3, -2, -3]],
  m: [[6, 0, 2, 2, 0, 0, 0], [5, X, 0, 2, 2, 1, 0], [4, X, X, 0, 2, 3, 1], [5, X, 0, -2, -3, -2, X]],
  7: [[6, 0, 2, 0, 1, 0, 0], [5, X, 0, 2, 0, 2, 0], [4, X, X, 0, 2, 1, 2], [5, X, 0, -1, 0, -2, X]],
  maj7: [[6, 0, X, 1, 1, 0, X], [5, X, 0, 2, 1, 2, 0], [4, X, X, 0, 2, 2, 2], [5, X, 0, -1, -3, -3, -3]],
  m7: [[6, 0, 2, 0, 0, 0, 0], [5, X, 0, 2, 0, 1, 0], [4, X, X, 0, 2, 1, 1]],
  dim: [[6, 0, 1, 2, 0, X, X], [5, X, 0, 1, 2, 1, X], [4, X, X, 0, 1, 3, 1]],
  dim7: [[6, 0, X, -1, 0, -1, X], [5, X, 0, 1, -1, 1, X], [4, X, X, 0, 1, 0, 1]],
  m7b5: [[6, 0, X, 0, 0, -1, X], [5, X, 0, 1, 0, 1, X], [4, X, X, 0, 1, 1, 1]],
  aum: [[6, 0, X, 2, 1, 1, X], [5, X, 0, -1, -2, -2, X], [4, X, X, 0, 3, 3, 2]],
  sus4: [[6, 0, 2, 2, 2, 0, 0], [5, X, 0, 2, 2, 3, 0], [4, X, X, 0, 2, 3, 3]],
  sus2: [[5, X, 0, 2, 2, 0, 0], [4, X, X, 0, 2, 3, 0]],
  '7sus4': [[6, 0, 2, 0, 2, 0, 0], [5, X, 0, 2, 0, 3, 0], [4, X, X, 0, 2, 1, 3]],
  6: [[6, 0, X, -1, 1, 0, X], [5, X, 0, 2, 2, 2, 2], [4, X, X, 0, 2, 0, 2], [5, X, 0, -1, -1, -2, X]],
  m6: [[6, 0, X, -1, 0, 0, X], [5, X, 0, -2, -1, -2, 0], [4, X, X, 0, 2, 0, 1]],
  mM7: [[6, 0, 2, 1, 0, 0, 0], [5, X, 0, 2, 1, 1, 0], [4, X, X, 0, 2, 2, 1]],
  add9: [[5, X, 0, -1, -3, 0, -3], [5, X, 0, 2, 4, 2, 0]],
  9: [[6, 0, 2, 0, 1, 0, 2], [5, X, 0, -1, 0, 0, 0]],
  maj9: [[5, X, 0, -1, 1, 0, X], [6, 0, X, 1, 1, 0, 2]],
  m9: [[6, 0, 2, 0, 0, 0, 2], [5, X, 0, -2, 0, 0, X]],
  '7b9': [[5, X, 0, -1, 0, -1, X], [6, 0, X, 0, 1, 0, 1]],
  '7s9': [[5, X, 0, -1, 0, 1, X]],
  5: [[6, 0, 2, 2, X, X, X], [5, X, 0, 2, 2, X, X], [4, X, X, 0, 2, 3, X]]
};
/* acordes abertos que não são uma forma deslocada (ou que se dedilham melhor assim), da 6.ª à 1.ª */
const ABERTOS = {
  'C M': ['x32010'], 'C 7': ['x32310'], 'C maj7': ['x32000'], 'C add9': ['x32030'], 'C 6': ['x32210'], 'C sus4': ['x33011'], 'C sus2': ['x30013'], 'C 9': ['x32330'],
  'D M': ['xx0232'], 'D m': ['xx0231'], 'D 7': ['xx0212'], 'D maj7': ['xx0222'], 'D m7': ['xx0211'], 'D sus4': ['xx0233'], 'D sus2': ['xx0230'], 'D 6': ['xx0202'], 'D m6': ['xx0201'], 'D 7sus4': ['xx0213'], 'D 9': ['x54550'],
  'E M': ['022100'], 'E m': ['022000'], 'E 7': ['020100', '022130'], 'E m7': ['020000', '022030'], 'E maj7': ['021100'], 'E sus4': ['022200'], 'E 6': ['022120'], 'E m6': ['022020'], 'E 9': ['020102'], 'E m9': ['020002'], 'E add9': ['024100'], 'E 7sus4': ['020200'], 'E 7s9': ['076780'],
  'F M': ['xx3211'], 'F maj7': ['xx3210'], 'G M': ['320003', '320033'], 'G 7': ['320001'], 'G maj7': ['320002'], 'G 6': ['320000'], 'G sus4': ['330013'], 'G add9': ['3x0203'], 'G 9': ['3x0201'],
  'A M': ['x02220'], 'A m': ['x02210'], 'A 7': ['x02020'], 'A m7': ['x02010'], 'A maj7': ['x02120'], 'A sus4': ['x02230'], 'A sus2': ['x02200'], 'A 6': ['x02222'], 'A m6': ['x02212'], 'A add9': ['x02420'], 'A 9': ['x02423'], 'A m9': ['x02413'], 'A mM7': ['x02110'], 'A 7sus4': ['x02030'],
  'B 7': ['x21202'], 'B m7': ['x20202'], 'B 7sus4': ['x22202']
};
G.acordes = (pc, tipo) => {
  const ac = D.acorde(pc, tipo, 40), vistos = new Set(), r = [], letra = 'C C# D D# E F F# G G# A A# B'.split(' ')[pc];
  const junta = (fr, nome, peso = 0) => { const k = fr.join(); if (vistos.has(k) || r.some(y => y.fr.every((x, i) => fr[i] === x || fr[i] < 0))) return; const som = fr.map((t, i) => t < 0 ? null : G.cordas[5 - i] + t).filter(x => x !== null);
    if (!som.every(m => ac.pcs.includes(m % 12)) || som[0] % 12 !== pc) return; const {d, barra, mau} = G.dedosDe(fr); if (mau) return; vistos.add(k); const pos = fr.filter(t => t > 0); r.push({fr, dedos: d, barra, som, pos: pos.length ? Math.min(...pos) : 0, max: pos.length ? Math.max(...pos) : 0, nome, peso, aberto: nome === 'Aberto'}); };
  (ABERTOS[letra + ' ' + tipo] || []).forEach(s => junta([...s].map(c => c === 'x' ? -1 : +c), 'Aberto'));
    (FORMAS[tipo] || []).forEach(([corda, ...f], nf) => { let t = ((pc - G.cordas[corda - 1]) % 12 + 12) % 12; const min = Math.min(...f.filter(x => x !== X)); while (t + min < 0) t += 12; const nome = `Tónica na ${corda}.ª corda`;
    for (const q of [t, t + 12]) if (q + Math.max(...f.filter(x => x !== X)) <= 15) junta(f.map(x => x === X ? -1 : x + q), nome, nf > 2 ? 3 : 0); });
  r.sort((a, b) => b.aberto - a.aberto || a.pos + a.peso - b.pos - b.peso || b.som.length - a.som.length);
  return {...ac, formas: r};
};

/* ================================================= violino ================================================= */
const V = D.violino = {cordas: [55, 62, 69, 76], letras: [degrau(deTexto('G3')), degrau(deTexto('D4')), degrau(deTexto('A4')), degrau(deTexto('E5'))], nomes: ['Sol', 'Ré', 'Lá', 'Mi'], rom: ['IV', 'III', 'II', 'I'], faixa: [55, 100], clave: 'treble'};
/* no violino o dedo conta-se pelas letras: na posição p, o indicador pisa a p-ésima nota acima da corda solta */
V.sitios = n => { const r = []; V.cordas.forEach((v, s) => { const d = n.m - v; if (d < 0 || d > 26) return; if (d === 0) { r.push({s, d, f: 0, p: 1}); return; } let g = degrau(n) - V.letras[s]; if (g < 1) g = 1; for (let f = 1; f <= 4; f++) { const p = g - f + 1; if (p >= 1 && p <= 12) r.push({s, d, f, p}); } }); return r; };
const precoV = [0, 0, 1.2, .8, 1.5, 1.3, 2, 2, 2.4, 2.6, 2.8, 3, 3.2];
V.digita = (ns, o = {}) => { const P = o.pos || 0;
  const est = n => V.sitios(n).flatMap(x => x.f === 0 ? (P ? [{...x, p: P, preco: P > 1 ? 1.4 : 0}] : [1, 2, 3, 4, 5].map(p => ({...x, p, preco: p > 1 ? .7 : 0}))) : (!P || x.p === P) ? [{...x, preco: precoV[x.p] + (x.f === 4 ? .35 : 0)}] : []);
  const r = caminho(ns, est, (a, b) => { const dp = Math.abs(a.p - b.p), ds = Math.abs(a.s - b.s); return (dp ? 1.3 + .28 * dp - (a.f === 0 || b.f === 0 ? .5 : 0) + muda(a, b) : 0) + (ds > 1 ? .5 * (ds - 1) : 0) + (a.f && a.f === b.f && a.s === b.s && a.d !== b.d ? .5 : 0); }, {...o, chave: V.chave});
  return r.map((x, i) => x || {...(V.sitios(ns[i])[0] || {s: 0, d: 0, f: 0}), fora: 1}); };
V.posicoes = ns => [1, 2, 3, 4, 5, 6, 7].filter(p => ns.every(n => V.sitios(n).some(x => x.f === 0 ? p === 1 : x.p === p)));
/* da corda mais aguda para a mais grave, posição mais baixa primeiro: a corda solta aparece à cabeça */
V.opcoes = n => { const l = V.sitios(n), r = []; for (let s = 3; s >= 0; s--) { const c = l.filter(x => x.s === s).sort((a, b) => a.p - b.p); r.push(...(c.length > 1 ? c.filter(x => x.p <= 7 || x === c[0]) : c)); } return r.sort((a, b) => (a.p > 1) - (b.p > 1) || (a.p > 1 ? a.p - b.p : 0)); };
V.chave = x => x.f && x.p > 1 ? x.s + '.' + x.p : String(x.s);      /* só o número da corda, como a Pauta antiga guardava */
V.nomePos = p => p + '.ª posição';

/* cordas dobradas e acordes: uma nota por corda em cordas seguidas, dedos possíveis */
function acordesArco(I, ac, {max = 7, dedo, quantos = [4, 3, 2]}) {
  const r = [];
  for (const q of quantos) for (let de = 0; de + q <= 4; de++) {
    const op = []; for (let i = 0; i < q; i++) { const v = I.cordas[de + i], l = []; for (let d = 0; d <= max; d++) if (ac.pcs.includes((v + d) % 12)) l.push({s: de + i, d, n: D.noAcorde(v + d, ac)}); op.push(l); }
    const anda = (i, at) => { if (i === q) { const e = avalia(at); if (e) r.push(e); return; } for (const x of op[i]) anda(i + 1, [...at, x]); };
    const avalia = at => {
      const tem = new Set(at.map(x => (I.cordas[x.s] + x.d) % 12)); const pede = q === 4 ? Math.min(ac.pcs.length, 4) : Math.min(ac.pcs.length, q); if (tem.size < Math.min(pede, ac.pcs.length === 5 ? 4 : pede)) return null; if (ac.pcs.length > 3 && !(tem.has(ac.pcs[0]) && tem.has(ac.pcs[1]) && (q < 4 || tem.has(ac.pcs[3])))) return null;
      const fd = at.map(x => ({...x, f: dedo(x)})); if (fd.some(x => x.f == null)) return null;
      let c = 0; const us = {}; for (const x of fd) { if (!x.f) continue; if (us[x.f]) { const y = us[x.f]; if (y.d !== x.d || Math.abs(y.s - x.s) !== 1) return null; c += 1.1; } us[x.f] = x; c += x.f === 4 ? .8 : .3; }
      const pr = fd.filter(x => x.f).sort((a, b) => a.f - b.f); for (let i = 1; i < pr.length; i++) { if (pr[i].d < pr[i - 1].d) return null; if (pr[i].d === pr[i - 1].d && pr[i].f !== pr[i - 1].f) c += .7; }
      const raiz = (I.cordas[at[0].s] + at[0].d) % 12 === ac.pcs[0], sons = at.map(x => I.cordas[x.s] + x.d); c += raiz ? 0 : 1.6; c += (sons.length - new Set(sons).size) * 1.8; c -= fd.filter(x => !x.f).length * .3; c += (4 - q) * .6;
      return {at: fd, som: at.map(x => I.cordas[x.s] + x.d), c, q, raiz};
    };
    anda(0, []);
  }
  r.sort((a, b) => a.c - b.c); const l = [], vistos = new Set();
  for (const x of r) { const k = x.som.join(); if (vistos.has(k)) continue; vistos.add(k); if (l.filter(y => y.q === x.q).length < (x.q === 2 ? 3 : 4)) l.push(x); }
  return l.sort((a, b) => b.raiz - a.raiz || (b.q > 2) - (a.q > 2) || a.c - b.c);
}
const dedoV = x => { if (!x.d) return 0; const g = Math.max(1, degrau(x.n) - V.letras[x.s]); return g <= 4 ? g : null; };
V.acordes = (pc, tipo) => { const ac = D.acorde(pc, tipo, 55); return {...ac, formas: acordesArco(V, ac, {max: 7, dedo: dedoV}).map(x => ({...x, nome: ['', '', 'Corda dupla', 'Três cordas', 'Quatro cordas'][x.q]}))}; };

/* ================================================= violoncelo ================================================= */
const C = D.violoncelo = {cordas: [36, 43, 50, 57], nomes: ['Dó', 'Sol', 'Ré', 'Lá'], rom: ['IV', 'III', 'II', 'I'], faixa: [36, 81], clave: 'bass'};
/* a mão mede-se em meios-tons: b = onde cai o indicador. Fechada 1-2-3-4 em meios-tons seguidos; aberta com um tom entre o 1 e o 2 */
const POSC = {1: ['½', 'meia posição'], 2: ['1', '1.ª posição'], 3: ['2', '2.ª posição'], 4: ['2', '2.ª posição, alta'], 5: ['3', '3.ª posição'], 6: ['3', '3.ª posição, alta'], 7: ['4', '4.ª posição'], 8: ['5', '5.ª posição'], 9: ['5', '5.ª posição, alta'], 10: ['6', '6.ª posição'], 11: ['7', '7.ª posição']};
C.nomePos = (b, ext) => b >= 12 ? 'posição de polegar' : b === 1 && ext ? '1.ª posição, extensão para trás' : (POSC[b] || ['', ''])[1] + (ext ? ', com extensão' : ''); C.grupo = (b, ext) => b >= 12 ? 'P' : b === 1 && ext ? '1' : (POSC[b] || ['1'])[0];
C.sitios = n => { const r = []; C.cordas.forEach((v, s) => { const d = n.m - v; if (d < 0 || d > 24) return; if (d === 0) { r.push({s, d, f: 0, p: 2}); return; }
  for (let b = 1; b <= 7; b++) { const f = d - b + 1; if (f >= 1 && f <= 4) r.push({s, d, f, p: b}); if (d === b && b < 7) r.push({s, d, f: 1, p: b, ext: 1}); if (d - b >= 2 && d - b <= 4) r.push({s, d, f: d - b, p: b, ext: 1}); }
  for (let b = 8; b <= 11; b++) { const x = d - b; if (x === 0) r.push({s, d, f: 1, p: b}); if (x === 1 || x === 2) r.push({s, d, f: 2, p: b}); if (x === 3 || x === 4) r.push({s, d, f: 3, p: b}); }
  for (const b of [12, 14, 15, 17, 19]) { const x = d - b; if (x === 0) r.push({s, d, f: 'ϙ', p: b}); if (x === 2) r.push({s, d, f: 1, p: b}); if (x === 3 || x === 4) r.push({s, d, f: 2, p: b}); if (x === 5) r.push({s, d, f: 3, p: b}); } }); return r; };
C.chave = x => x.s + '.' + x.p + '.' + x.f;
const precoC = b => ({1: .5, 2: 0, 3: 1, 4: .9, 5: 1.1, 6: 1.2, 7: .85, 8: 1.6, 9: 1.6, 10: 1.8, 11: 2.1}[b] ?? 2.2 + .06 * (b - 12));
C.digita = (ns, o = {}) => { const P = o.pos || '';
  const est = n => C.sitios(n).flatMap(x => x.f === 0 ? (P ? [{...x, p: {'½': 1, 1: 2, 2: 3, 3: 5, 4: 7}[P] || 2, preco: P === '1' ? 0 : .8}] : [1, 2, 3, 4, 5, 6, 7].map(p => ({...x, p, preco: p === 2 ? 0 : .5}))) : (!P || C.grupo(x.p, x.ext) === P) ? [{...x, preco: (x.ext && x.p === 1 ? .1 : precoC(x.p)) + (x.ext ? .35 : 0) + (x.f === 'ϙ' ? .1 : 0)}] : []);
  const r = caminho(ns, est, (a, b) => { const dp = Math.abs(a.p - b.p), ds = Math.abs(a.s - b.s); return (dp ? (dp === 1 ? .9 : 1.3 + .16 * dp) - (a.f === 0 || b.f === 0 ? .5 : 0) + muda(a, b) : (!!a.ext !== !!b.ext && a.f && b.f ? .7 : 0)) + (ds > 1 ? .5 * (ds - 1) : 0) + (a.f && a.f === b.f && a.s === b.s && a.d !== b.d ? .5 : 0); }, {...o, chave: C.chave});
  return r.map((x, i) => x || {...(C.sitios(ns[i])[0] || {s: 0, d: 0, f: 0, p: 2}), fora: 1}); };
C.posicoes = ns => ['½', '1', '2', '3', '4', '5', '6', '7', 'P'].filter(g => ns.every(n => C.sitios(n).some(x => x.f === 0 ? g === '1' || g === '½' : C.grupo(x.p, x.ext) === g && (g !== 'P' || x.s > 1))));
C.opcoes = n => { const l = C.sitios(n), r = []; for (let s = 3; s >= 0; s--) { const v = new Set(); for (const x of l.filter(y => y.s === s && !y.ext).sort((a, b) => precoC(a.p) - precoC(b.p))) { const k = C.grupo(x.p) + x.f; if (v.has(k)) continue; v.add(k); r.push(x); } if (!v.size) r.push(...l.filter(y => y.s === s).slice(0, 1)); } return r.sort((a, b) => precoC(a.p) - precoC(b.p) || b.s - a.s); };
const dedoC = x => x.d ? ({2: 1, 3: 2, 4: 3, 5: 4, 6: 4, 1: 1}[x.d] ?? null) : 0;
C.acordes = (pc, tipo) => { const ac = D.acorde(pc, tipo, 36); return {...ac, formas: acordesArco(C, ac, {max: 6, dedo: dedoC}).filter(x => { const f1 = x.at.find(y => y.f === 1); return !(f1 && f1.d === 1 && x.at.some(y => y.d > 5)); }).map(x => ({...x, nome: ['', '', 'Corda dupla', 'Três cordas', 'Quatro cordas'][x.q]}))}; };

/* ================================================= flauta ================================================= */
/* T polegar no si, B polegar no si♭; 1 2 3 dedos; G sol♯; | outra mão; D e d as duas chaves de trilo; v alavanca do si♭;
   E mi♭, C dó♯, c dó, b si, z «gizmo» (só no pé de si). Conferido com o Woodwind Fingering Guide. */
const F = D.flauta = {faixa: [59, 98], clave: 'treble'}, FL = {
  59: ['T123|123b'], 60: ['T123|123c'], 61: ['T123|123C'], 62: ['T123|123'], 63: ['T123|123E'], 64: ['T123|12E'], 65: ['T123|1E'], 66: ['T123|3E', 'T123|2E'], 67: ['T123|E'], 68: ['T123G|E'], 69: ['T12|E'], 70: ['T1|1E', 'B1|E', 'T1|vE'], 71: ['T1|E'], 72: ['1|E'], 73: ['|E', '|123E'],
  74: ['T23|123'], 75: ['T23|123E'], 76: ['T123|12E', 'T123|12dE'], 77: ['T123|1E'], 78: ['T123|3E', 'T123|2E'], 79: ['T123|E'], 80: ['T123G|E'], 81: ['T12|E'], 82: ['T1|1E', 'B1|E', 'T1|vE'], 83: ['T1|E'], 84: ['1|E'], 85: ['|E', '|123'],
  86: ['T23|E'], 87: ['T123G|123E'], 88: ['T12|12E', 'T12|12'], 89: ['T13|1E'], 90: ['T13|3E', 'T13|2E'], 91: ['123|E'], 92: ['23G|E', '23G|23E'], 93: ['T2|1E'], 94: ['T|1D', 'T|1d'], 95: ['T13|d'], 96: ['123G|1z', '123G|1'], 97: ['2G|1c', '2|1'], 98: ['T3|12c', 'B|3']
};
const FLN = {'66.1': 'Para ligar a mi', '78.1': 'Para ligar a mi', '70.1': 'Polegar no si♭: boa em tons com bemóis', '82.1': 'Polegar no si♭: boa em tons com bemóis', '70.2': 'Alavanca do si♭: boa em trilos', '82.2': 'Alavanca do si♭: boa em trilos', '73.1': 'Mais cheia, para passar a ré♯', '85.1': 'Um pouco mais baixa', '76.1': 'Não deixa a nota partir', '88.1': 'Mais baixa: ajuda no ataque forte', '90.1': 'Para ligar a mi', '92.1': 'Mais baixa, segura no forte', '94.1': 'Mais alta', '96.1': 'Pé de dó, sem gizmo', '96.0': 'Pé de si, com o gizmo', '98.1': 'Mais fácil de pôr, responde pior', '59.0': 'Só com pé de si'};
F.chaves = t => { const [e, d] = t.split('|'); return {T: /T/.test(e), B: /B/.test(e), e1: /1/.test(e), e2: /2/.test(e), e3: /3/.test(e), G: /G/.test(e), d1: /1/.test(d), d2: /2/.test(d), d3: /3/.test(d), v: /v/.test(d), D: /D/.test(d), t2: /d/.test(d), E: /E/.test(d), C: /C/.test(d), c: /c/.test(d), b: /b/.test(d), z: /z/.test(d)}; };
F.opcoes = n => (FL[n.m] || []).map((t, i) => ({i, t, k: F.chaves(t), nota: FLN[n.m + '.' + i] || (i ? 'Alternativa' : 'Digitação de base')}));
F.chave = x => String(x.i);
F.digita = (ns, o = {}) => { const temSi = ns.some(n => n.m % 12 === 11); return ns.map((n, i) => { const l = F.opcoes(n), q = o.fixos && o.fixos[i]; if (q && l[+q]) return l[+q]; return l.length ? (n.m === 70 || n.m === 82) && (o.sig || 0) < 0 && !temSi ? l[1] : l[0] : null; }); };
F.dizer = k => { const e = [k.e1 && 'indicador', k.e2 && 'médio', k.e3 && 'anelar', k.G && 'mindinho (sol♯)'].filter(Boolean), d = [k.v && 'indicador (alavanca do si♭)', k.d1 && 'indicador', k.D && 'médio (1.ª chave de trilo)', k.d2 && 'médio', k.t2 && (k.d2 || k.d3 ? '2.ª chave de trilo' : 'anelar (2.ª chave de trilo)'), k.d3 && 'anelar', (k.E || k.C || k.c || k.b || k.z) && 'mindinho (' + [k.E && 'mi♭', k.C && 'dó♯', k.c && 'dó', k.b && 'si', k.z && 'gizmo'].filter(Boolean).join(' e ') + ')'].filter(Boolean); return {e: [k.T && 'polegar (si)', k.B && 'polegar (si♭)', ...e].filter(Boolean), d}; };

/* ================================================= piano ================================================= */
const P = D.piano = {faixa: [21, 108], clave: 'treble'}, preta = m => [1, 3, 6, 8, 10].includes(m % 12);
P.preta = preta;
/* dedos das escalas: [o que se repete em cada oitava, dedo com que se começa, dedo com que se acaba]; a esquerda também a subir */
const ESC_D = {
  maior: ['1231234 1 5', '2312341 2 2', '1231234 1 5', '3123412 3 3', '1231234 1 5', '1234123 1 4', '2341231 2 2', '1231234 1 5', '3412312 3 3', '1231234 1 5', '4123123 2 4', '1231234 1 5'],
  menor: ['1231234 1 5', '3412312 3 3', '1231234 1 5', '3123412 3 3', '1231234 1 5', '1234123 1 4', '3412312 3 3', '1231234 1 5', '3412312 3 3', '1231234 1 5', '4123123 2 4', '1231234 1 5'],
  melodica: {1: '2312341 2 3', 6: '2312341 2 3'}
}, ESC_E = {
  maior: ['1432132 5 1', '3214321 3 3', '1432132 5 1', '3214321 3 3', '1432132 5 1', '1432132 5 1', '4321321 4 4', '1432132 5 1', '3214321 3 3', '1432132 5 1', '3214321 3 3', '1321432 4 1'],
  menor: ['1432132 5 1', '3214321 3 3', '1432132 5 1', '2143213 2 2', '1432132 5 1', '1432132 5 1', '4321321 4 4', '1432132 5 1', '3213214 3 3', '1432132 5 1', '2132143 2 2', '1321432 4 1'],
  harmonica: {8: '3214321 3 3'}, melodica: {8: '3214321 3 3'}
};
/* triades em arpejo: direita e esquerda, padrão por oitava */
const ARP = {
  M: {d: {0: '123', 1: '412', 2: '123', 3: '412', 4: '123', 5: '123', 6: '123', 7: '123', 8: '412', 9: '123', 10: '412', 11: '123'}, e: {0: '542', 1: '214', 2: '532', 3: '214', 4: '532', 5: '542', 6: '532', 7: '542', 8: '214', 9: '532', 10: '321', 11: '532'}},
  m: {d: {0: '123', 1: '412', 2: '123', 3: '123', 4: '123', 5: '123', 6: '412', 7: '123', 8: '412', 9: '123', 10: '231', 11: '123'}, e: {0: '542', 1: '214', 2: '542', 3: '542', 4: '542', 5: '542', 6: '214', 7: '542', 8: '214', 9: '542', 10: '321', 11: '542'}}
};
/* custo de cada passagem entre dois dedos (Parncutt e outros, 1997), em meios-tons, para a mão direita a subir */
const VAO = {'1-2': [-5, -3, 1, 5, 8, 10], '1-3': [-4, -2, 3, 7, 10, 12], '1-4': [-3, -1, 5, 9, 12, 14], '1-5': [-1, 1, 7, 10, 13, 15], '2-3': [1, 1, 1, 2, 3, 5], '2-4': [1, 1, 3, 4, 5, 7], '2-5': [2, 2, 5, 6, 8, 10], '3-4': [1, 1, 1, 2, 2, 4], '3-5': [1, 1, 3, 4, 5, 7], '4-5': [1, 1, 1, 2, 3, 5]};
const solto = (ns, mao, o = {}) => { const s = mao === 'e' ? -1 : 1, ev = ns.map(n => ({m: n.m, k: s * n.m + (s < 0 ? 200 : 0)}));
  const est = e => [1, 2, 3, 4, 5].map(f => ({f, m: e.k, r: e.m, preco: (f === 4 ? .15 : f === 5 ? .2 : 0) + (preta(e.m) ? (f === 1 ? 2 : f === 5 ? 1 : 0) : 0)}));
  return caminho(ev, est, (a, b) => passaP(a, b, a.r, b.r), {...o, chave: x => String(x.f)}).map(x => x ? x.f : 1); };
const passaP = (a, b, ra, rb) => { let d = b.m - a.m; if (a.f === b.f) return d ? 6 + Math.abs(d) * .4 : 0; if (!d) return 4; let x = a, y = b, rx = ra; if (a.f > b.f) { x = b; y = a; d = -d; rx = rb; } const v = VAO[x.f + '-' + y.f]; let c = 0; if (d < v[0] || d > v[5]) c += 14; if (d > v[4]) c += 2 * (d - v[4]); if (d < v[1]) c += 2 * (v[1] - d); if (d < v[2]) c += (x.f === 1 ? .45 : .9) * (v[2] - d); if (d > v[3]) c += (x.f === 1 ? .5 : 1) * (d - v[3]); if (x.f === 1 && d < 0) c += 2.3 + (preta(rx) ? 3 : 0); return c; };
P.livre = solto;
const repete = (pad, n) => Array.from({length: n}, (_, i) => +pad[i % pad.length]);
/* escala inteira: sobe e desce pelo mesmo caminho; a menor melódica desce com os dedos da natural */
const deTabela = (tb, tipo, pc, n) => { const x = (tb[tipo] && tb[tipo][pc]) || (tipo === 'maior' ? tb.maior[pc] : ['menor', 'harmonica', 'melodica'].includes(tipo) ? tb.menor[pc] : null); if (!x) return null; const [p, a, z] = x.split(' '), r = repete(p, n); r[0] = +a; r[n - 1] = +z; return r; };
P.escala = (pc, tipo, notas, n, mao) => {
  if (tipo === 'cromatica') return notas.map((x, i) => preta(x.m) ? 3 : i && (mao === 'd' ? [0, 5] : [4, 11]).includes(x.m % 12) ? 2 : 1);
  const tb = mao === 'd' ? ESC_D : ESC_E, up = deTabela(tb, tipo, pc, n) || solto(notas.slice(0, n), mao); if (notas.length === n) return up;
  const desce = D.ESCALAS[tipo].desce ? deTabela(tb, 'menor', pc, n) : up; return [...up, ...desce.slice(0, -1).reverse()];
};
P.arpejo = (pc, tipo, notas, sobe, mao) => { const t = ARP[tipo], n = sobe; let up;
  if (t) { const pad = (mao === 'd' ? t.d : t.e)[pc]; up = repete(pad, n); if (mao === 'd') { if (pad === '123') up[n - 1] = 5; } else if (pad[0] === '5') { for (let i = 3; i < n; i += 3) up[i] = 1; up[n - 1] = 1; } }
  else { const k = D.ACORDES[tipo].g.length; if (k === 4 && !preta(notas[0].m)) { up = Array.from({length: n}, (_, i) => mao === 'd' ? i % 4 + 1 : [5, 4, 3, 2][i % 4]); if (mao === 'd') up[n - 1] = 5; else for (let i = 4; i < n; i += 4) up[i] = 1; } else up = solto(notas.slice(0, n), mao); }
  return notas.length === n ? up : [...up, ...up.slice(0, -1).reverse()]; };
/* acorde de uma vez: escolhe dedos crescentes com os vãos mais naturais */
P.bloco = (ms, mao) => { const l = [...ms].sort((a, b) => a - b), n = l.length; if (n === 1) return [mao === 'd' ? 1 : 5]; let r = null; const anda = (i, d) => { if (i === n) { let c = 0; for (let k = 1; k < n; k++) { const s = l[k] - l[k - 1], a = d[k - 1], b = d[k], v = VAO[Math.min(a, b) + '-' + Math.max(a, b)]; c += s > v[4] ? 5 * (s - v[4]) : s > v[3] ? (s - v[3]) * .6 : s < v[2] ? (v[2] - s) * .35 : 0; } l.forEach((m, k) => { if (preta(m) && d[k] === 1) c += .4; if (d[k] === 4) c += .25; }); const [fora1, fora2] = mao === 'd' ? [d[0], d[n - 1]] : [d[n - 1], d[0]]; if (fora1 !== 1) c += .8; if (fora2 !== 5) c += .8; if (!r || c < r.c) r = {c, d: [...d]}; return; } const de = mao === 'd' ? (i ? d[i - 1] + 1 : 1) : 1, ate = mao === 'd' ? 5 : (i ? d[i - 1] - 1 : 5); for (let f = de; f <= ate; f++) anda(i + 1, [...d, f]); }; anda(0, []); return r ? r.d : l.map((_, i) => Math.min(5, i + 1)); };
P.digita = (ns, o = {}) => solto(ns, o.mao || 'd', o).map(f => ({f}));
P.chave = x => String(x.f); P.opcoes = () => [1, 2, 3, 4, 5].map(f => ({f}));
P.acordes = (pc, tipo) => { const ac = D.acorde(pc, tipo, 60), k = ac.notas.length, nm = ['Posição fundamental', '1.ª inversão', '2.ª inversão', '3.ª inversão', '4.ª inversão'];
  const base = ac.notas.slice(0, 4).map((n, i) => k === 5 && i === 2 ? ac.notas[4] : n), us = k === 5 ? [ac.notas[0], ac.notas[1], ac.notas[3], ac.notas[4]] : base;      /* com cinco notas deixa-se a quinta de fora */
  const fech = us.map(n => ({pc: n.m % 12})).map(x => x.pc), sobe = i => { const r = []; let m = 59 + ((fech[i] - 11 + 12) % 12 || 12); m = 48 + 12 + fech[i]; r.push(m); for (let j = 1; j < fech.length; j++) { let q = r.at(-1) + 1; while (q % 12 !== fech[(i + j) % fech.length]) q++; r.push(q); } return r; };
  const ord = [...fech].map((p, i) => ({p, d: (p - fech[0] + 12) % 12, i})).sort((a, b) => a.d - b.d).map(x => x.p); fech.splice(0, fech.length, ...ord);
  return {...ac, formas: fech.map((_, i) => { let s = sobe(i); if (s[0] > 67) s = s.map(m => m - 12); return {nome: nm[i], som: s, notas: s.map(m => D.noAcorde(m, ac)), d: P.bloco(s, 'd'), e: P.bloco(s.map(m => m - 12), 'e'), sem5: k === 5}; })}; };

/* ================================================= acordeão ================================================= */
/* mão direita de botões. Fila 1 = a de fora. Sistema C: dó na fila 1; sistema B: dó na fila 3. Cada fila sobe por terceiras menores,
   e as filas 4 e 5 repetem as notas das filas 1 e 2 */
const A = D.acordeao = {faixa: [52, 96], clave: 'treble'}, BASE = {C: 48, B: 46};
A.botoes = (m, sis = 'C', filas = 5) => { const r = []; for (let q = 1; q <= filas; q++) { const k = (m - BASE[sis] - (q - 1)) / 3; if (Number.isInteger(k)) r.push({q, k}); } return r; };
A.xy = ({q, k}, sis = 'C') => ({x: k + (sis === 'C' ? 1 : -1) * .5 * (q - 1), y: q});
A.somDe = (q, k, sis = 'C') => BASE[sis] + 3 * k + q - 1;
/* escalas maiores, sistema C, uma oitava: segundo a fila da tónica (método de Maugain) */
const MAUG = {1: [1, 2, 3, 4, 5, 1, 3, 4], 2: [2, 3, 4, 1, 2, 3, 4, 5], 3: [2, 3, 4, 5, 1, 2, 3, 4]};
A.digita = (ns, o = {}) => { const sis = o.sis || 'C', fl = o.filas || 5;
  const est = n => A.botoes(n.m, sis, fl).flatMap(b => [1, 2, 3, 4, 5].map(f => ({...b, ...A.xy(b, sis), f, m: n.m, preco: (b.q > 3 ? .7 : 0) + (f === 1 ? (b.q > 2 ? 1.2 + b.q * .3 : .15) : 0) + (f === 5 ? .5 : 0)})));
  const passa = (a, b) => { const dm = b.m - a.m; if (!dm) return a.f === b.f && a.q === b.q ? 0 : 2; if (a.f === b.f) return 5; const df = b.f - a.f, dx = (b.x - a.x) * 1.15, dy = b.y - a.y, sobe = dm > 0; let c = Math.abs(dy) > 2 ? (Math.abs(dy) - 2) * 1.3 : 0;
    if (sobe === df > 0) c += Math.abs(dx - df * .62) * .9; else if (a.f === 1 || b.f === 1) c += 1.7 + Math.abs(dx) * .5; else c += 3.4 + Math.abs(dx) * .4;
    if (Math.abs(df) === 1 && (a.f + b.f === 9)) c += .25; return c; };
  return caminho(ns, est, passa, {...o, chave: x => String(x.q)}); };
A.chave = x => String(x.q);
A.escala = (pc, tipo, notas, sobe, o = {}) => { const sis = o.sis || 'C', r = A.digita(notas, o); if (sis !== 'C' || tipo !== 'maior' || sobe !== 8) return r; const q = (pc - BASE.C % 12 + 12) % 3 + 1, f = [...MAUG[q], ...MAUG[q].slice(0, -1).reverse()]; return notas.map((n, i) => { const b = A.botoes(n.m, sis, 3)[0]; return {...b, ...A.xy(b, sis), f: f[i], m: n.m}; }); };
A.opcoes = (n, o = {}) => A.botoes(n.m, o.sis || 'C', o.filas || 5);
/* mão esquerda, baixos standard (Stradella): 20 colunas por quintas (si♭♭ … lá♯); filas: contrabaixo, baixo, maior, menor, sétima, diminuto */
A.FILAS = ['Contrabaixo', 'Baixo', 'Maior', 'Menor', 'Sétima', 'Diminuto'];
A.coluna = i => { const l = [0, 4, 1, 5, 2, 6, 3][((i % 7) + 7) % 7]; return {l, a: Math.round((i - quintas(l, 0)) / 7), i}; };
const ESQ = {M: [[1, 0], [2, 0]], m: [[1, 0], [3, 0]], 7: [[1, 0], [4, 0]], dim: [[1, 0], [5, 0]], dim7: [[1, 0], [5, 0]], maj7: [[1, 0], [3, 4]], m7: [[1, 0], [2, -3]], m7b5: [[1, 0], [3, -3]], 6: [[1, 0], [2, 0], [3, 3]], m6: [[1, 0], [3, 0], [5, 0]],
  9: [[1, 0], [2, 0], [3, 1]], maj9: [[1, 0], [2, 0], [2, 1]], m9: [[1, 0], [3, 0], [3, 1]], '7b9': [[1, 0], [4, 0], [5, -2]], '7s9': [[1, 0], [4, 0], [3, 0]], 5: [[1, 0], [1, 1]]};
A.esquerda = (pc, tipo) => { const t = tonica(pc, D.ACORDES[tipo].sig), c = quintas(t.l, t.a), x = ESQ[tipo]; return x ? x.map(([fila, n]) => ({fila, col: A.coluna(c + n)})) : null; };
A.avisoEsq = tipo => tipo === 'dim' || tipo === 'dim7' ? 'O botão do diminuto dá a tónica, a terceira menor e a sexta: nos baixos standard falta-lhe a quinta diminuta.' : tipo === '7' ? 'O botão da sétima não tem a quinta.' : ESQ[tipo] ? '' : 'Os baixos standard não têm este acorde: faz o baixo com a esquerda e o acorde com a direita.';
/* que notas dá cada botão da esquerda: três no acorde; na sétima e no diminuto falta a quinta */
A.somEsq = (fila, i) => { const pc = ((i * 7) % 12 + 12) % 12, a = 52 + (pc + 8) % 12; return fila === 0 ? [36 + (pc + 4) % 12] : fila === 1 ? [36 + pc] : ({2: [0, 4, 7], 3: [0, 3, 7], 4: [0, 4, 10], 5: [0, 3, 9]})[fila].map(s => a + s); };
/* escala maior nos baixos: [passo por quintas, fila, dedo] */
A.escalaEsq = [[0, 1, 4], [2, 1, 2], [0, 0, 5], [-1, 1, 5], [1, 1, 3], [-1, 0, 4], [1, 0, 2], [0, 1, 4]];
A.acordes = (pc, tipo, o = {}) => { const p = P.acordes(pc, tipo), sis = o.sis || 'C'; return {...p, formas: p.formas.map(f => { const lim = f.som.map(m => m < 60 ? m + 12 : m).sort((a, b) => a - b), at = A.blocoB(lim, sis, o.filas || 5); return {...f, som: lim, notas: lim.map(m => D.noAcorde(m, p)), at}; }), esq: A.esquerda(pc, tipo)}; };
/* acorde nos botões: a combinação de filas mais junta, com dedos por ordem */
A.blocoB = (ms, sis, filas) => { let r = null; const op = ms.map(m => A.botoes(m, sis, filas).map(b => ({...b, ...A.xy(b, sis), m}))); const anda = (i, at) => { if (i === ms.length) { for (let de = 0; de < 2; de++) { const fs = ms.length === 3 ? [[1, 2, 4], [1, 2, 3], [2, 3, 4], [1, 3, 4], [2, 3, 5]] : ms.length === 4 ? [[1, 2, 3, 4], [1, 2, 3, 5], [1, 2, 4, 5], [2, 3, 4, 5]] : [[1, 2, 3, 4, 5]]; for (const f of fs) { let c = 0; for (let k = 1; k < at.length; k++) { const dx = (at[k].x - at[k - 1].x) * 1.15, df = f[k] - f[k - 1]; c += Math.abs(dx - df * .62) + Math.max(0, Math.abs(at[k].y - at[k - 1].y) - 1) * .7; } at.forEach((b, k) => { if (f[k] === 1 && b.q > 2) c += .5 * b.q; if (b.q > 3) c += .5; if (f[k] === 5) c += .2; }); if (!r || c < r.c) r = {c, at: at.map((b, k) => ({...b, f: f[k]}))}; } } return; } for (const b of op[i]) anda(i + 1, [...at, b]); }; anda(0, []); return r ? r.at : []; };

D.INS = {guitarra: G, violino: V, violoncelo: C, flauta: F, piano: P, acordeao: A};
})();
