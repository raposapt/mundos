/* rosto.js — cara animada (visto de frente) e passos de dança (vistos de cima). */
(() => {
const M = window.M, {el, liga, desliga} = M.boneco;
/* parâmetros: br sobrancelhas · of olhos abertos · mw largura da boca · mo boca aberta · ms sorriso · bico · be/bd bochechas · lg língua · cab cabeça para trás · dedos [[x,y]] · gira raio do círculo · mov deslocamento dos dedos */
const B0 = {br: 0, of: 1, mw: 26, mo: 0, ms: 2, bico: 0, be: 0, bd: 0, lg: 0, cab: 0, gira: 0, mx: 0, my: 0};
const R = M.rostos = {
  testa: {d: 1100, dedos: [[88, 84], [102, 80], [138, 80], [152, 84]], k: [{br: 0, n: 'Dedos seguram'}, {br: 9, n: 'Sobrancelhas empurram', p: 700}]},
  olhos: {d: 700, k: [{of: 1.3, br: 7, n: 'Abrir muito', p: 500}, {of: 0, br: -4, ms: 5, be: .3, bd: .3, n: 'Apertar', p: 500}]},
  macas: {d: 900, dedos: [[84, 134], [156, 134]], k: [{ms: 1, n: 'Lábios fechados'}, {ms: 13, mw: 36, be: .55, bd: .55, of: .72, n: 'Subir as maçãs do rosto', p: 900}]},
  oe: {d: 700, k: [{mw: 15, mo: 24, n: 'O grande', p: 350}, {mw: 40, mo: 9, ms: 7, n: 'E largo', p: 350}]},
  ar: {d: 800, k: [{be: 1, bd: .1, mw: 20, n: 'Ar à esquerda'}, {be: .1, bd: 1, mw: 20, n: 'Ar à direita'}]},
  beijo: {d: 1200, k: [{cab: 1, bico: 0, n: 'Olhar para o tecto'}, {cab: 1, bico: 1, mw: 13, mo: 3, n: 'Beijo', p: 900}]},
  ceu: {d: 1100, dedos: [[120, 200]], k: [{my: 6, n: 'Descansar'}, {my: 0, br: 1, n: 'Língua contra o céu da boca', p: 900}]},
  leao: {d: 900, k: [{of: .9, mo: 0, n: 'Inspirar pelo nariz'}, {of: 1.32, br: 10, mw: 34, mo: 24, lg: 1, n: 'Língua fora, expirar', p: 1100}]},
  mandibula: {d: 1600, dedos: [[74, 156], [80, 166], [166, 156], [160, 166]], gira: 6, k: [{mo: 0}, {mo: 6}]},
  temporas: {d: 1600, dedos: [[66, 104], [68, 114], [174, 104], [172, 114]], gira: 6, k: [{of: .5}, {of: .3}]},
  couro: {d: 1500, dedos: [[82, 62], [96, 52], [110, 47], [130, 47], [144, 52], [158, 62]], gira: 7, k: [{of: .35, ms: 4}, {of: .2, ms: 6, br: 3}]},
  nuca: {d: 1500, dedos: [[58, 122], [57, 134], [60, 146], [182, 122], [183, 134], [180, 146]], gira: 6, k: [{of: .35, ms: 4, cab: .2}, {of: .2, ms: 6, cab: .35}]},
  lavar: {d: 900, dedos: [[84, 128], [94, 140], [156, 128], [146, 140]], gira: 11, agua: 1, k: [{of: 0}, {of: 0, be: .2, bd: .2}]},
  creme: {d: 1100, dedos: [[88, 150], [98, 156], [152, 150], [142, 156]], k: [{my: 8, of: .8}, {my: -28, of: .5, ms: 5}]},
  dentes: {d: 420, escova: 1, k: [{mw: 38, mo: 13, mx: -13, of: .9}, {mw: 38, mo: 13, mx: 13, of: .9}]},
  fio: {d: 700, fio: 1, k: [{mw: 38, mo: 15, my: -3}, {mw: 38, mo: 15, my: 4}]}
};
const mix = (a, b, k) => a + (b - a) * k, sv = k => k * k * (3 - 2 * k), f = v => Math.round(v * 10) / 10;
function desenho(svg, an) {
  svg.setAttribute('viewBox', '20 14 200 224'); svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  svg.innerHTML = `<path d="M30 260Q34 222 92 212H148Q206 222 210 260Z" fill="var(--bon,#2d7d84)"/><path d="M98 176H142V212Q120 230 98 212Z" fill="#c98d66"/>
   <g data-g="tudo"><ellipse cx="59" cy="124" rx="9" ry="15" fill="#d3966e"/><ellipse cx="181" cy="124" rx="9" ry="15" fill="#d3966e"/><path data-g="cara" fill="#e8b08a"/><path data-g="som" fill="#d99b74" opacity=".55"/>
   <path d="M58 112Q50 40 120 36Q190 40 182 112Q178 78 152 70Q120 62 88 70Q62 78 58 112Z" fill="#2f221c"/>
   <g data-g="f"><path data-g="sb" fill="none" stroke="#2f221c" stroke-width="5" stroke-linecap="round"/><g data-g="ol"></g><path data-g="nz" d="M120 112Q117 130 113 137Q120 142 127 137" fill="none" stroke="#b97a55" stroke-width="3" stroke-linecap="round"/><g data-g="bc"></g></g></g><g data-g="dd"></g>`;
  const g = n => svg.querySelector(`[data-g=${n}]`), [cara, som, sb, ol, bc, dd, feic] = ['cara', 'som', 'sb', 'ol', 'bc', 'dd', 'f'].map(g);
  return q => {
    const c = q.cab, uy = -c * 13;
    feic.setAttribute('transform', `translate(0 ${f(uy)}) scale(1 ${f(1 - c * .08)})`);
    const e = q.be * 13, d = q.bd * 13, qx = 190 - c * 7 + q.mo * .42;
    cara.setAttribute('d', `M62 104Q60 58 120 54Q180 58 178 104Q${f(180 + d)} ${f(140)} ${f(166 + d * .8)} 162Q148 ${f(qx)} 120 ${f(qx + 4)}Q92 ${f(qx)} ${f(74 - e * .8)} 162Q${f(60 - e)} 140 62 104Z`);
    som.setAttribute('d', `M${f(166 + d * .8)} 162Q148 ${f(qx)} 120 ${f(qx + 4)}Q104 ${f(qx + 3)} 94 ${f(qx - 8)}Q136 ${f(qx - 6)} ${f(166 + d * .8)} 162Z`);
    const b = -q.br; sb.setAttribute('d', `M80 ${f(97 + b)}Q92 ${f(89 + b * 1.25)} 105 ${f(96 + b)}M135 ${f(96 + b)}Q148 ${f(89 + b * 1.25)} 160 ${f(97 + b)}`);
    const o = Math.max(q.of, 0);
    ol.innerHTML = [92, 148].map(x => o < .08 ? `<path d="M${x - 11} 111Q${x} 116 ${x + 11} 111" fill="none" stroke="#5a3a28" stroke-width="3.4" stroke-linecap="round"/>` : `<ellipse cx="${x}" cy="110" rx="11" ry="${f(6.4 * o)}" fill="#fff"/><circle cx="${x}" cy="${f(110 - c * 3)}" r="${f(Math.min(4.8, 6.2 * o))}" fill="#3a2a20"/><path d="M${x - 11.5} 110Q${x} ${f(110 - 12.8 * o)} ${x + 11.5} 110" fill="none" stroke="#5a3a28" stroke-width="2.6"/>`).join('');
    const y = 160, w = q.mw / 2 * (1 - q.bico * .35) + 3, m = q.mo, s = q.ms;
    let h = m > 1.5 ? `<path d="M${f(120 - w)} ${f(y - s * .5)}Q120 ${f(y - 5 - m * .32 + s * .12)} ${f(120 + w)} ${f(y - s * .5)}Q${f(120 + w * .72)} ${f(y + m)} 120 ${f(y + m)}Q${f(120 - w * .72)} ${f(y + m)} ${f(120 - w)} ${f(y - s * .5)}Z" fill="#5e1f22" stroke="#b5574f" stroke-width="3"/>` : `<path d="M${f(120 - w)} ${f(y - s * .6)}Q120 ${f(y + s * .75)} ${f(120 + w)} ${f(y - s * .6)}" fill="none" stroke="#b5574f" stroke-width="${f(4 + q.bico * 5)}" stroke-linecap="round"/>`;
    if (an.escova || an.fio) h += `<path d="M${f(120 - w * .84)} ${y - 1}Q120 ${y - 7} ${f(120 + w * .84)} ${y - 1}V${y + 4}Q120 ${y + 3} ${f(120 - w * .84)} ${y + 4}Z" fill="#fff"/>`;
    if (q.lg > .05) h += `<path d="M110 ${y + 8}H130V${f(y + 8 + 26 * q.lg)}A10 10 0 0 1 110 ${f(y + 8 + 26 * q.lg)}Z" fill="#d9686b"/>`;
    bc.innerHTML = h;
    let t = '';
    if (an.dedos) { const n = an.dedos.length; t = an.dedos.map(([x, yy], i) => { const a = q.ang * (x < 120 ? 1 : -1), r = an.gira || 0, px = x + Math.cos(a) * r + q.mx, py = yy + Math.sin(a) * r + q.my + uy * .8; return `<circle cx="${f(px)}" cy="${f(py)}" r="7.5" fill="#f3c6a5" stroke="#a7683f" stroke-width="1.6"/>`; }).join(''); if (an.agua) t += [[74, 176], [120, 196], [164, 178]].map(([x, yy], i) => `<path d="M${x} ${f(yy + (q.ang * 6 + i * 9) % 26)}q4 7 0 10q-4 -3 0 -10z" fill="#7cc5e8"/>`).join(''); }
    if (an.escova) t = `<g transform="translate(${f(120 + q.mx)} ${y + 1})"><rect x="-13" y="-5" width="26" height="8" rx="2" fill="#fff" stroke="#8fb9c2"/><rect x="8" y="-2.5" width="86" height="6.5" rx="3" fill="#1f7f8a"/></g>`;
    if (an.fio) t = `<path d="M70 ${f(150 + q.my * 2)}L117 ${f(y + q.my)}V${f(y + 8 + q.my)}M170 ${f(150 + q.my * 2)}L117 ${f(y + q.my)}" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="68" cy="${f(149 + q.my * 2)}" r="8" fill="#f3c6a5" stroke="#a7683f"/><circle cx="172" cy="${f(149 + q.my * 2)}" r="8" fill="#f3c6a5" stroke="#a7683f"/>`;
    dd.innerHTML = t;
  };
}
function estado(an, t) {
  const k = an.k.map(x => ({...B0, ...x})), A = k[0], Z = k[k.length - 1], d = an.d, pa = A.p || 0, pz = Z.p || 0, T = 2 * d + pa + pz;
  let u = t % T, e, i;
  if (u < pa) { e = 0; i = 0; } else if (u < pa + d) { e = sv((u - pa) / d); i = e > .5 ? 1 : 0; } else if (u < pa + d + pz) { e = 1; i = 1; } else { e = 1 - sv((u - pa - d - pz) / d); i = e > .5 ? 1 : 0; }
  const q = {}; for (const n in B0) q[n] = mix(A[n], Z[n], e); q.ang = t / 420; q.fase = i; return q;
}
M.rosto = {
  mini(svg, an) { const f = desenho(svg, an); f({...estado(an, (an.k[0].p || 0) + an.d + 10)}); },
  palco(cx, an, o = {}) {
    const nomes = an.k.map(x => x.n).filter(Boolean);
    cx.innerHTML = `<div class="palco rosto"><svg role="img" aria-label="${o.nome || 'Cara a mostrar o exercício'}"></svg></div>${nomes.length ? `<ol class="fases">${nomes.map((n, i) => `<li><button tabindex="-1" data-i="${i}">${n}</button></li>`).join('')}</ol>` : ''}`;
    const p = desenho(cx.querySelector('svg'), an); let t = 0, fase = -1;
    const pinta = () => { const q = estado(an, t); p(q); if (q.fase !== fase) { fase = q.fase; cx.querySelectorAll('.fases button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === fase)); } };
    const v = dt => { t += dt; pinta(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { t = an.d; pinta(); } else liga(v);
    pinta(); return {fim() { desliga(v); }};
  }};

/* ---------- pés: cada passo é [pé 'E'|'D', x, y, rotação, tempo, etiqueta] ---------- */
const PE_D = 'M0 -15C6 -15 8 -8 7 -1C6 5 6 9 5 13C4 17 -3 17 -4 13C-5 8 -7 2 -7 -4C-7 -11 -5 -15 0 -15Z';
M.pes = {
  palco(cx, ps, o = {}) {
    const vb = ps.vb || [-84, -78, 168, 156];
    cx.innerHTML = `<div class="palco pes"><svg viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Pegadas do passo ${o.nome || ''}"></svg><div class="contagem" aria-hidden="true"></div></div>`;
    const svg = cx.querySelector('svg'), ct = cx.querySelector('.contagem');
    for (let x = -160; x <= 160; x += 40) el('path', {d: `M${x} -160V160`, stroke: 'rgba(0,0,0,.09)', 'stroke-width': 1.4}, svg);
    for (let i = 0; i < 9; i++) for (let j = -4; j < 5; j++) el('path', {d: `M${j * 40} ${-160 + i * 40 + (j & 1) * 20}h40`, stroke: 'rgba(0,0,0,.07)', 'stroke-width': 1.2}, svg);
    const pega = (l, cl) => el('path', {d: PE_D, class: cl, transform: ''}, svg);
    const pos = (e, x, y, r, l, z = 1) => e.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${l === 'E' ? -z : z} ${z})`);
    const rasto = ps.p.map((p, i) => { const e = pega(p[0], 'rasto ' + p[0]); pos(e, p[1], p[2], p[3], p[0], .92); return e; });
    const nums = ps.p.map(p => { const t = el('text', {x: p[1], y: p[2] + 3, 'text-anchor': 'middle', class: 'num'}, svg); t.textContent = p[5] ?? p[4]; return t; });
    const E = pega('E', 'vivo E'), D = pega('D', 'vivo D'); nums.forEach(t => svg.appendChild(t));
    const ult = l => [...ps.p].reverse().find(p => p[0] === l), onde = {E: ult('E') || [0, -9, 0, 0], D: ult('D') || [0, 9, 0, 0]};
    const poe = () => { pos(E, onde.E[1], onde.E[2], onde.E[3], 'E'); pos(D, onde.D[1], onde.D[2], onde.D[3], 'D'); };
    poe();
    return {tempo(t) { /* t = tempo actual, com decimais nos contratempos */
      const p = ps.p.findIndex(x => Math.abs(x[4] - t) < .01); ct.textContent = ps.voz?.[t] ?? (Number.isInteger(t) ? t : 'e');
      rasto.forEach((r, i) => r.classList.toggle('on', i === p));
      if (p >= 0) { onde[ps.p[p][0]] = ps.p[p]; poe(); }
    }, zera() { onde.E = ult('E') || onde.E; onde.D = ult('D') || onde.D; poe(); rasto.forEach(r => r.classList.remove('on')); ct.textContent = ''; }, fim() {}};
  }};
})();
