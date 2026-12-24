/* boneco.js — bonecos animados com esqueleto.
   Uma animação é {k:[posições-chave], ciclo, fluido, vb, props}. Cada posição-chave só escreve o que muda.
   Coordenadas: x para a direita, y para baixo, chão em y=201.
   x,y bacia · t inclinação do tronco (0 = direito, + = para a direita) · c curvatura das costas · h cabeça · s ombros subidos
   w 1 = visto de frente, 0 = de lado · bp/bl braço perto/longe [braço, antebraço] em graus absolutos (0 para baixo, 90 para a frente, 180 para cima)
   mp/ml mão perto/longe [x,y,sentido do cotovelo] · kp/kl coxa e perna em graus absolutos · pp/pl tornozelo [x,y,sentido do joelho]
   fp/fl ângulo do pé (0 = plano, 90 = ponta para baixo) · rq ângulo da raquete · re encurtamento · b bola [x,y]
   d duração até à posição seguinte (ms) · p pausa (ms) · n nome da fase */
(() => {
const M = window.M = window.M || {};
const G = Math.PI / 180, T = 52, PE = 20, U = 28, F = 27, CX = 43, PR = 42;
const BASE = {x:120,y:111,t:0,c:0,h:0,s:0,w:0,bp:[4,12],bl:[-4,6],kp:null,kl:null,pp:[122,195],pl:[118,195],fp:0,fl:0,mp:null,ml:null,rq:null,re:1,b:null};
const mix = (a, b, k) => a + (b - a) * k;
const dir = a => [Math.sin(a * G), Math.cos(a * G)];
const suave = k => k * k * (3 - 2 * k);

function ik(ax, ay, bx, by, l1, l2, s) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .001;
  dx /= d; dy /= d;
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1), l1 + l2 - .3);
  const a = (l1 * l1 + d * d - l2 * l2) / (2 * d), hh = Math.sqrt(Math.max(l1 * l1 - a * a, 0)) * s;
  return [ax + dx * a + dy * hh, ay + dy * a - dx * hh, ax + dx * d, ay + dy * d];
}

/* resolve uma pose em pontos do corpo */
function pontos(q) {
  const st = Math.sin(q.t * G), ct = Math.cos(q.t * G), W = q.w || 0;
  const Bx = q.x, By = q.y, Sx = Bx + T * st + 0, Sy = By - T * ct - (q.s || 0);
  const lado = (v, sg) => [Sx + sg * 14 * W * ct, Sy + sg * 14 * W * st];
  const anca = sg => [Bx + sg * 8 * W, By];
  const pega = (raiz, fk, alvo, l1, l2, s0) => {
    if (alvo) return ik(raiz[0], raiz[1], alvo[0], alvo[1], l1, l2, alvo[2] ?? s0);
    const a = dir(fk[0]), b = dir(fk[1]);
    const jx = raiz[0] + a[0] * l1, jy = raiz[1] + a[1] * l1;
    return [jx, jy, jx + b[0] * l2, jy + b[1] * l2];
  };
  const op = lado(0, 1), ol = lado(0, -1), hp = anca(1), hl = anca(-1), fr = W > .5;
  const ang = q.t + q.h, hx = Sx + PE * Math.sin(ang * G), hy = Sy - PE * Math.cos(ang * G);
  const mid = [(Bx + Sx) / 2 - ct * q.c * 1.6, (By + Sy) / 2 - st * q.c * 1.6];
  return {q, b: [Bx, By], s: [Sx, Sy], mid, cab: [hx, hy], ang, op, ol, hp, hl,
    bp: pega(op, q.bp, q.mp, U, F, fr ? 1 : -1), bl: pega(ol, q.bl, q.ml, U, F, -1),
    kp: pega(hp, q.kp || [0, 0], q.kp ? null : q.pp, CX, PR, 1), kl: pega(hl, q.kl || [0, 0], q.kl ? null : q.pl, CX, PR, fr ? -1 : 1)};
}

/* cápsula afunilada entre dois círculos */
const n1 = v => Math.round(v * 10) / 10;
function cap(ax, ay, ra, bx, by, rb) {
  let dx = bx - ax, dy = by - ay; const d = Math.hypot(dx, dy) || .01; dx /= d; dy /= d;
  const px = -dy, py = dx;
  return `M${n1(ax + px * ra)} ${n1(ay + py * ra)}L${n1(bx + px * rb)} ${n1(by + py * rb)}A${rb} ${rb} 0 0 0 ${n1(bx - px * rb)} ${n1(by - py * rb)}L${n1(ax - px * ra)} ${n1(ay - py * ra)}A${ra} ${ra} 0 0 0 ${n1(ax + px * ra)} ${n1(ay + py * ra)}Z`;
}
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a, pai) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (pai) pai.appendChild(e); return e; };

/* cores: quem 'a' és tu, 'b' é o parceiro */
const ROUPA = {
  desporto: {pele: '#e0a57c', pele2: '#bf8761', camisa: 'var(--bon,#e4552f)', camisa2: 'var(--bon2,#b8401f)', calca: '#26303f', calca2: '#181f2b', cabelo: '#2f221c', curto: true},
  gi: {pele: '#e0a57c', pele2: '#bf8761', camisa: '#f6f3ea', camisa2: '#d5d0c1', calca: '#f6f3ea', calca2: '#d5d0c1', cabelo: '#2f221c', faixa: '#1d1b1a'},
  gib: {pele: '#b9805c', pele2: '#976345', camisa: '#2f62b5', camisa2: '#214a8d', calca: '#2f62b5', calca2: '#214a8d', cabelo: '#17110e', faixa: '#f1eee6'}
};

function corpo(svg, tipo) {
  const R = ROUPA[tipo] || ROUPA.desporto, g = {};
  for (const n of ['longe', 'meio', 'perto']) g[n] = el('g', {}, svg);
  const P = (pai, fill, extra) => el('path', {fill, ...extra}, pai);
  const e = {
    ablF: P(g.longe, R.curto ? R.pele2 : R.camisa2), ablU: P(g.longe, R.curto ? R.pele2 : R.camisa2), ablM: R.curto && P(g.longe, R.camisa2), mol: P(g.longe, R.pele2),
    kl2: P(g.longe, R.curto ? R.pele2 : R.calca2), kl1: P(g.longe, R.curto ? R.pele2 : R.calca2), klM: R.curto && P(g.longe, R.calca2), pel: P(g.longe, R.curto ? '#d9d9d9' : R.pele2),
    pesc: P(g.meio, R.pele), tr: P(g.meio, 'none', {stroke: R.camisa, 'stroke-width': 25, 'stroke-linecap': 'round'}), bac: P(g.meio, R.calca),
    fx: R.faixa && P(g.meio, 'none', {stroke: R.faixa, 'stroke-width': 5, 'stroke-linecap': 'round'}),
    nariz: P(g.meio, R.pele), cab: el('circle', {r: 12, fill: R.pele}, g.meio), cabelo: P(g.meio, R.cabelo),
    kp2: P(g.perto, R.curto ? R.pele : R.calca), kp1: P(g.perto, R.curto ? R.pele : R.calca), kpM: R.curto && P(g.perto, R.calca), pep: P(g.perto, R.curto ? '#fff' : R.pele, R.curto ? {stroke: '#8a8a8a', 'stroke-width': .8} : {}),
    raq: el('g', {}, g.perto), abpU: P(g.perto, R.curto ? R.pele : R.camisa), abpF: P(g.perto, R.curto ? R.pele : R.camisa), abpM: R.curto && P(g.perto, R.camisa), mop: P(g.perto, R.pele)
  };
  if (!R.curto) for (const n of ['abpU', 'abpF', 'kp1', 'kp2', 'ablU', 'ablF', 'kl1', 'kl2']) { e[n].setAttribute('stroke', 'rgba(0,0,0,.16)'); e[n].setAttribute('stroke-width', '.8'); }
  const claro = [['ablF', R.curto ? R.pele : R.camisa], ['ablU', R.curto ? R.pele : R.camisa], ['ablM', R.camisa], ['mol', R.pele], ['kl2', R.curto ? R.pele : R.calca], ['kl1', R.curto ? R.pele : R.calca], ['klM', R.calca], ['pel', R.curto ? '#fff' : R.pele]].map(([n, c]) => e[n] && [e[n], e[n].getAttribute('fill'), c]).filter(Boolean);
  let deFrente = false;
  const pe = (j, ang) => { const c = Math.cos(ang * G), s = Math.sin(ang * G); return cap(j[2] - 3.5 * c - 2 * s, j[3] - 3.5 * s + 2.5 * c, 3.6, j[2] + 12 * c - 2.4 * s, j[3] + 12 * s + 3 * c, 3); };
  return {g, desenha(q) {
    const p = pontos(q), fr = q.w > .5, z = R.curto ? 0 : 1.6;
    if (fr !== deFrente) { deFrente = fr; for (const [n, a, b] of claro) n.setAttribute('fill', fr ? b : a); }
    const braco = (o, j, u, f, m, mao) => {
      e[u].setAttribute('d', cap(o[0], o[1], 7 + z, j[0], j[1], 5.6 + z));
      e[f].setAttribute('d', cap(j[0], j[1], 5.6 + z, j[2], j[3], 4 + z));
      if (e[m]) e[m].setAttribute('d', cap(o[0], o[1], 8.2, mix(o[0], j[0], .62), mix(o[1], j[1], .62), 7.4));
      e[mao].setAttribute('d', cap(j[2], j[3], 4.8, j[2] + (j[2] - j[0]) * .16, j[3] + (j[3] - j[1]) * .16, 4.2));
    };
    const perna = (h, j, a, b, m, pp, fa) => {
      e[a].setAttribute('d', cap(h[0], h[1], 10.5, j[0], j[1], 7.4 + z * .6));
      e[b].setAttribute('d', cap(j[0], j[1], 7.2 + z * .6, j[2], j[3], 4.6 + z));
      if (e[m]) e[m].setAttribute('d', cap(h[0], h[1], 11.8, mix(h[0], j[0], .6), mix(h[1], j[1], .6), 9.8));
      e[pp].setAttribute('d', pe(j, fa));
    };
    braco(p.ol, p.bl, 'ablU', 'ablF', 'ablM', 'mol'); perna(p.hl, p.kl, 'kl1', 'kl2', 'klM', 'pel', fr ? 180 - q.fl : q.fl);
    perna(p.hp, p.kp, 'kp1', 'kp2', 'kpM', 'pep', q.fp); braco(p.op, p.bp, 'abpU', 'abpF', 'abpM', 'mop');
    const up = fr ? 8 : 1; e.tr.setAttribute('d', `M${n1(p.b[0] + up * Math.sin(q.t * G))} ${n1(p.b[1] - up * Math.cos(q.t * G))}Q${n1(p.mid[0])} ${n1(p.mid[1])} ${n1(p.s[0])} ${n1(p.s[1] + 4)}`);
    e.tr.setAttribute('stroke-width', fr ? 33 : 24);
    e.bac.setAttribute('d', cap(p.hl[0], p.hl[1], 12.2, p.hp[0] + .1, p.hp[1], 12.2));
    if (e.fx) { const st = Math.sin(q.t * G), ct = Math.cos(q.t * G), bx = p.b[0] + 9 * st, by = p.b[1] - 9 * ct; e.fx.setAttribute('d', `M${n1(bx - 12 * ct)} ${n1(by - 12 * st)}L${n1(bx + 12 * ct)} ${n1(by + 12 * st)}M${n1(bx + 9 * ct)} ${n1(by + 9 * st)}l${n1(3 * ct - 9 * st)} ${n1(3 * st + 9 * ct)}`); }
    e.pesc.setAttribute('d', cap(p.s[0], p.s[1], 6, p.cab[0], p.cab[1], 5.5));
    e.cab.setAttribute('cx', n1(p.cab[0])); e.cab.setAttribute('cy', n1(p.cab[1]));
    const a = p.ang, s = Math.sin(a * G), c = Math.cos(a * G), L = (x, y) => `${n1(p.cab[0] + x * c - y * s)} ${n1(p.cab[1] + x * s + y * c)}`;
    if (fr) { e.cabelo.setAttribute('d', `M${L(-12.4, -1)}A12.4 12.4 0 0 1 ${L(12.4, -1)}Q${L(9, -7)} ${L(0, -7.4)}Q${L(-9, -7)} ${L(-12.4, -1)}Z`); e.nariz.setAttribute('d', ''); }
    else { e.cabelo.setAttribute('d', `M${L(7.5, -10)}A12.6 12.6 0 1 0 ${L(-7, 10.4)}Q${L(-4.5, 1)} ${L(1, -3.4)}Q${L(6, -4.5)} ${L(7.5, -10)}Z`); e.nariz.setAttribute('d', `M${L(11, -3)}L${L(14.6, 1.6)}L${L(11, 3)}Z`); }
    if (q.rq != null) {
      const [ax, ay] = [p.bp[2], p.bp[3]], u = dir(q.rq), k = q.re ?? 1;
      e.raq.innerHTML = q.pala
        ? `<g transform="translate(${n1(ax)} ${n1(ay)}) rotate(${n1(90 - q.rq)})"><rect x="0" y="-1.8" width="8" height="3.6" rx="1.5" fill="#c79a62"/><ellipse cx="${n1(8 + 9 * k)}" cy="0" rx="${n1(10 * k + 1)}" ry="9.5" fill="#c1272d" stroke="#5e1114"/></g>`
        : `<g transform="translate(${n1(ax)} ${n1(ay)}) rotate(${n1(90 - q.rq)})"><path d="M-3 0H${n1(18 * k)}" stroke="#20242b" stroke-width="3.6" stroke-linecap="round"/><ellipse cx="${n1(18 * k + 15 * k)}" cy="0" rx="${n1(15 * k + 1)}" ry="11.5" fill="rgba(255,255,255,.55)" stroke="var(--bon,#e4552f)" stroke-width="2.6"/></g>`;
    } else if (e.raq.firstChild) e.raq.textContent = '';
    return p;
  }};
}

/* ---------- cenário e adereços ---------- */
const PROP = {
  tapete: p => `<rect x="${p[1]}" y="199.5" width="${p[2]}" height="5" rx="2.5" fill="var(--tapete,#7aa7a0)"/>`,
  parede: p => `<rect x="${p[1]}" y="20" width="9" height="181" fill="var(--prop,#cfc6b6)"/>`,
  cadeira: p => `<g fill="none" stroke="var(--prop,#a98d6b)" stroke-width="6" stroke-linecap="round"><path d="M${p[1]} 152H${p[1] + 46}M${p[1] + 4} 153V199M${p[1] + 42} 153V199M${p[1] + 45} 152V104"/></g>`,
  mesa: p => `<g><rect x="${p[1]}" y="146" width="170" height="5" fill="#1f5c8f"/><rect x="${p[1]}" y="146" width="170" height="1.4" fill="#fff"/><path d="M${p[1] + 22} 151V200M${p[1] + 150} 151V200" stroke="#5b6670" stroke-width="4"/><path d="M${p[1] + 86} 146V133" stroke="#dfe6ea" stroke-width="2.6"/></g>`,
  rede: p => `<path d="M${p[1]} 201V150" stroke="#e9e9e9" stroke-width="4"/><path d="M${p[1]} 151h3" stroke="#fff" stroke-width="5"/>`
};

/* ---------- linha do tempo ---------- */
const NUM = ['x', 'y', 't', 'c', 'h', 's', 'w', 'fp', 'fl', 'rq', 're'], VET = ['bp', 'bl', 'mp', 'ml', 'kp', 'kl', 'pp', 'pl', 'b'];
function completa(ks, base) {
  let ant = {...BASE, ...base};
  const out = ks.map(k => {
    const q = {...ant, ...k};
    if (k.bp) q.mp = null; if (k.bl) q.ml = null; if (k.mp) q.mp = k.mp; if (k.ml) q.ml = k.ml;
    if (k.pp) q.kp = null; if (k.pl) q.kl = null; if (k.kp) q.kp = k.kp; if (k.kl) q.kl = k.kl;
    if (!('b' in k)) q.b = null; if (!('n' in k)) q.n = ''; if (!('p' in k)) q.p = 0; if (!('d' in k)) q.d = undefined;
    ant = q; return q;
  });
  /* se um membro usa alvo numa posição e ângulos noutra, passa tudo a alvo */
  for (const [fk, alvo, ch, l] of [['bp', 'mp', 'bp'], ['bl', 'ml', 'bl'], ['kp', 'pp', 'kp'], ['kl', 'pl', 'kl']]) {
    const perna = fk[0] === 'k', usaFK = q => perna ? !!q[fk] : !q[alvo];
    if (out.some(usaFK) && !out.every(usaFK)) for (const q of out) if (usaFK(q)) {
      const p = pontos(q)[ch], r = fk === 'bp' ? pontos(q).op : fk === 'bl' ? pontos(q).ol : fk === 'kp' ? pontos(q).hp : pontos(q).hl;
      const dx = p[2] - r[0], dy = p[3] - r[1], v = (p[0] - r[0]) * dy - (p[1] - r[1]) * dx;
      q[alvo] = [p[2], p[3], v >= 0 ? 1 : -1]; if (perna) q[fk] = null;
    }
  }
  return out;
}
const cr = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
function entre(A, B, k, Z, D, fl) {
  const q = {...A};
  for (const n of NUM) if (A[n] != null && B[n] != null) q[n] = fl ? cr(Z[n] ?? A[n], A[n], B[n], D[n] ?? B[n], k) : mix(A[n], B[n], k);
  for (const n of VET) {
    const a = A[n], b = B[n];
    if (a && b) q[n] = a.map((v, i) => i === 2 ? mix(a[2] ?? 1, b[2] ?? 1, k) : fl && n !== 'b' ? cr((Z[n] || a)[i], v, b[i], (D[n] || b)[i], k) : mix(v, b[i], k));
    else if (n === 'b') q[n] = null;
  }
  if (q.mp && q.mp.length > 2 && A.mp.length < 3) q.mp[2] = undefined;
  return q;
}
function prepara(an) {
  if (an._p) return an._p;
  const quem = an.par ? ['a', 'b'] : ['a'];
  const ks = {};
  for (const w of quem) ks[w] = completa(an.k.map(k => an.par ? {...k[w], d: k.d, p: k.p, n: k.n} : k), an.par ? an['base' + w] : an.base);
  const n = an.k.length, seq = [], vai = (an.ciclo || 'vaivem') === 'vaivem';
  for (let i = 0; i < n - 1; i++) seq.push([i, i + 1]);
  if (vai) for (let i = n - 1; i > 0; i--) seq.push([i, i - 1]); else if (an.ciclo === 'volta') seq.push([n - 1, 0]);
  let t = 0; const segs = [];
  for (const [i, j] of seq) {
    const pausa = an.k[i].p || 0, d = (j > i ? an.k[i].d : j === 0 && !vai ? an.k[i].d : an.k[j].d) || an.d || 900;
    segs.push({i, j, t0: t, pausa, d}); t += pausa + d;
  }
  if (an.ciclo === 'uma') { segs.push({i: n - 1, j: n - 1, t0: t, pausa: an.fim || 1100, d: 1}); t += (an.fim || 1100) + 1; }
  return an._p = {ks, segs, total: t, quem, n};
}
function amostra(an, t) {
  const P = prepara(an); t = ((t % P.total) + P.total) % P.total;
  let s = P.segs[0]; for (const x of P.segs) if (t >= x.t0) s = x;
  const u = t - s.t0 - s.pausa, k = u <= 0 ? 0 : Math.min(u / s.d, 1), e = an.fluido ? k : suave(k), r = {};
  for (const w of P.quem) { const K = P.ks[w], pre = K[Math.max(s.i - 1, 0)], pos = K[Math.min(s.j + 1, P.n - 1)]; r[w] = entre(K[s.i], K[s.j], e, pre, pos, an.fluido && s.j > s.i); }
  return {q: r, fase: k < .5 ? s.i : s.j};
}
const chave = (an, i) => { const P = prepara(an), r = {}; for (const w of P.quem) r[w] = P.ks[w][Math.min(i, P.n - 1)]; return r; };

/* ---------- cena: svg com um ou dois bonecos ---------- */
function cena(svg, an) {
  svg.textContent = '';
  const vb = an.vb || [0, 0, 240, 212]; svg.setAttribute('viewBox', vb.join(' ')); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  if (!an.semChao) el('path', {d: `M${vb[0] - 400} 201H${vb[0] + vb[2] + 400}V${vb[1] + vb[3] + 200}H${vb[0] - 400}Z`, fill: 'var(--chao,rgba(0,0,0,.08))'}, svg);
  const fundo = el('g', {}, svg); fundo.innerHTML = (an.props || []).filter(p => PROP[p[0]]).map(p => PROP[p[0]](p)).join('') + (an.fundo || '');
  const som = an.semChao ? null : [el('ellipse', {ry: 4, fill: 'rgba(0,0,0,.18)', cy: 202.5}, svg), an.par && el('ellipse', {ry: 4, fill: 'rgba(0,0,0,.18)', cy: 202.5}, svg)];
  const liga = el('path', {fill: 'none', stroke: 'var(--liga,#c0392b)', 'stroke-width': 3, 'stroke-linecap': 'round'}, svg);
  const B = an.par ? corpo(svg, 'gib') : null, A = corpo(svg, an.par ? 'gi' : an.roupa || 'desporto');
  if (an.par) for (const id of an.ordem || ['bl', 'al', 'bm', 'am', 'bp', 'ap']) svg.appendChild((id[0] === 'a' ? A : B).g[{l: 'longe', m: 'meio', p: 'perto'}[id[1]]]);
  if (B && an.espelhoB) for (const n in B.g) B.g[n].setAttribute('transform', `translate(${2 * an.espelhoB} 0) scale(-1 1)`);
  const extra = el('g', {}, svg), bola = el('circle', {r: an.pala ? 3 : 5, fill: an.pala ? '#fff' : '#d8e63c', stroke: '#6d7a12', 'stroke-width': .8, visibility: 'hidden'}, svg);
  const sombra = (s, p) => { const xs = [p.b[0], p.kp[2], p.kl[2], p.s[0]].map(v => s === som[1] && an.espelhoB ? 2 * an.espelhoB - v : v), a = Math.min(...xs), b = Math.max(...xs); s.setAttribute('cx', n1((a + b) / 2)); s.setAttribute('rx', n1((b - a) / 2 + 16)); };
  return {desenha(r) {
    if (an.pala) r.a.pala = 1;
    const p = A.desenha(r.a); if (som) sombra(som[0], p);
    if (B) { const pb = B.desenha(r.b); if (som) sombra(som[1], pb); }
    const lg = (an.props || []).find(x => x[0] === 'elastico');
    if (lg) liga.setAttribute('d', `M${n1(p.bp[2])} ${n1(p.bp[3])}L${lg[1]} ${lg[2]}M${n1(p.bl[2])} ${n1(p.bl[3])}L${lg[1]} ${lg[2]}`);
    if ((an.props || []).some(x => x[0] === 'faixa')) liga.setAttribute('d', `M${n1(p.bp[2])} ${n1(p.bp[3])}L${n1(p.kp[2])} ${n1(p.kp[3])}`);
    const pes = (an.props || []).find(x => x[0] === 'pesos');
    if (pes) extra.innerHTML = (pes[1] === 1 ? [p.bp] : [p.bl, p.bp]).map(h => `<g transform="translate(${n1(h[2])} ${n1(h[3] + 2)})"><rect x="-9" y="-2" width="18" height="4" rx="1.5" fill="#444b55"/><rect x="-12" y="-6" width="6" height="12" rx="2" fill="#2a2f37"/><rect x="6" y="-6" width="6" height="12" rx="2" fill="#2a2f37"/></g>`).join('');
    const b = r.a.b; bola.setAttribute('visibility', b ? 'visible' : 'hidden'); if (b) { bola.setAttribute('cx', n1(b[0])); bola.setAttribute('cy', n1(b[1])); }
  }};
}

/* ---------- relógio comum: só anima o que está à vista ---------- */
const vivos = new Set(); let raf = 0, ultimo = 0;
const parado = matchMedia('(prefers-reduced-motion: reduce)');
function passo(t) { const dt = Math.min(t - ultimo, 60); ultimo = t; for (const v of vivos) v(dt); raf = vivos.size ? requestAnimationFrame(passo) : 0; }
const liga = f => { vivos.add(f); if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(passo); } };
const desliga = f => vivos.delete(f);

M.boneco = {cena, amostra, chave, prepara, el, cap, n1, liga, desliga,
  /* miniatura parada; anima quando o rato passa */
  mini(svg, an) { const c = cena(svg, an), i = an.capa ?? an.k.length - 1; c.desenha(chave(an, i)); return c; },
  /* palco completo com fases, câmara lenta e passo a passo */
  palco(cx, an, o = {}) {
    const P = prepara(an), nomes = an.k.map((k, i) => [k.n, i]).filter(x => x[0]);
    cx.innerHTML = `<div class="palco"><svg role="img" aria-label="${o.nome || 'Demonstração animada'}"></svg></div>
      <div class="palco-ctl"><button class="ic" data-a="play" aria-label="Pausar ou continuar a animação"></button>
      <button class="ic" data-a="menos" aria-label="Fase anterior">‹</button><button class="ic" data-a="mais" aria-label="Fase seguinte">›</button>
      <div class="vel" role="group" aria-label="Velocidade">${[['1', '1×'], ['.5', '½'], ['.25', '¼']].map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === '1'}">${n}</button>`).join('')}</div></div>
      ${nomes.length ? `<ol class="fases">${nomes.map(([n, i]) => `<li><button data-i="${i}">${n}</button></li>`).join('')}</ol>` : ''}`;
    const svg = cx.querySelector('svg'), c = cena(svg, an), bt = cx.querySelector('[data-a=play]');
    let t = 0, vel = o.vel || 1, corre = !parado.matches && o.auto !== false, visto = true, fase = -1;
    const pinta = () => { const r = amostra(an, t); c.desenha(r.q); if (r.fase !== fase) { fase = r.fase; cx.querySelectorAll('.fases button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === fase)); } };
    const f = dt => { if (!visto) return; t += dt * vel; pinta(); };
    const estado = v => { corre = v; bt.textContent = v ? '❚❚' : '▶'; v ? liga(f) : desliga(f); };
    const ir = i => { estado(false); const s = P.segs.find(x => x.i === i) || P.segs[P.segs.length - 1]; t = s.t0; pinta(); };
    cx.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'play') estado(!corre); else if (b.dataset.a) ir((fase + (b.dataset.a === 'mais' ? 1 : -1) + P.n) % P.n);
      else if (b.dataset.v) { vel = +b.dataset.v; cx.querySelectorAll('.vel button').forEach(x => x.setAttribute('aria-pressed', x === b)); estado(true); }
      else if (b.dataset.i) ir(+b.dataset.i);
    };
    const io = new IntersectionObserver(x => { visto = x[0].isIntersecting; }); io.observe(svg);
    pinta(); estado(corre);
    return {fim() { desliga(f); io.disconnect(); }, estado, ir};
  }};
})();
