/* riscos.js — escrever por cima de uma partitura ou de um PDF: lápis, marcador, texto e borracha.
   O PDF nunca muda. Cada página riscada é um registo à parte, itens/risco-<ficheiro>-<página>: {tipo: 'risco', f, pg, t: [traços]}, nas medidas da folha,
   e por isso fica no sítio com qualquer ampliação ou corte, e segue para os outros aparelhos com o resto dos dados.
   Um traço: {k: 'l' lápis | 'm' marcador | 't' texto, c: cor, w: grossura, p: [x, y, x, y, …], s: texto}. */
(() => {
const M = window.M, {$, $$, esc, ic} = M, NS = 'http://www.w3.org/2000/svg';
const CORES = [['#1c1b19', 'Preto'], ['#c4281b', 'Vermelho'], ['#1d4fa3', 'Azul'], ['#1c7a43', 'Verde'], ['#f2b600', 'Amarelo']], GR = [['1.1', 'Fino'], ['2.2', 'Médio'], ['4', 'Grosso']];
const est = (() => { try { return JSON.parse(localStorage.getItem('mundos-riscos')) || {}; } catch { return {}; } })(), guardaEst = () => { try { localStorage.setItem('mundos-riscos', JSON.stringify(est)); } catch {} };
est.f = est.f || 'l'; est.c = est.c || CORES[1][0]; est.w = est.w || '2.2';
const limpo = id => String(id).replace(/[^\w-]/g, ''), chave = (f, n) => `risco-${limpo(f)}-${n}`, le = (f, n) => M.le('itens/' + chave(f, n))?.t || [];
const r1 = v => Math.round(v * 10) / 10;
/* pontos para uma curva suave */
const curva = p => { if (p.length < 4) return `M${p[0]} ${p[1]}l.01 0`; let d = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${r1((p[i] + p[i + 2]) / 2)} ${r1((p[i + 1] + p[i + 3]) / 2)}`; return d + `L${p[p.length - 2]} ${p[p.length - 1]}`; };
const larg = t => t.k === 'm' ? t.w * 5 : t.w, corpo = t => 7 + t.w * 3.2;
const faz = t => { const e = document.createElementNS(NS, t.k === 't' ? 'text' : 'path'); if (t.k === 't') { e.setAttribute('x', t.p[0]); e.setAttribute('y', t.p[1]); e.setAttribute('fill', t.c); e.setAttribute('font-size', corpo(t)); e.textContent = t.s; } else { e.setAttribute('d', curva(t.p)); e.setAttribute('stroke', t.c); e.setAttribute('stroke-width', larg(t)); if (t.k === 'm') e.setAttribute('class', 'm'); } return e; };
/* distância de um ponto a um traço */
const perto = (t, x, y, r) => { if (t.k === 't') { const h = corpo(t); return x > t.p[0] - r && x < t.p[0] + t.s.length * h * .55 + r && y > t.p[1] - h - r && y < t.p[1] + r * 1.5; }
  const p = t.p, l = larg(t) / 2 + r; for (let i = 0; i < p.length; i += 2) { const x1 = p[i], y1 = p[i + 1], x2 = p[i + 2] ?? x1, y2 = p[i + 3] ?? y1, dx = x2 - x1, dy = y2 - y1, k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - x1 - k * dx, y - y1 - k * dy) < l) return true; } return false; };

/* r: a secção do leitor; C: onde estão as páginas; id: o ficheiro; refaz: chamado quando muda a altura da barra */
M.riscos = (r, C, id, refaz) => {
  let on = false, esconde = false, feito = [], caneta = false; const vivas = new Set();
  const poe = (n, t) => t.length ? M.poeItem({id: chave(id, n), tipo: 'risco', f: String(id), pg: n, t}) : M.le('itens/' + chave(id, n)) && M.tiraItem(chave(id, n));
  const pinta = s => s.replaceChildren(...le(id, s._n).map(faz)), pintaPag = n => { for (const s of [...vivas]) if (s._n === n) pinta(s); };
  const muda = (n, t) => { feito.push([n, le(id, n)]); if (feito.length > 60) feito.shift(); poe(n, t); pintaPag(n); botoes(); };
  M.quando('itens/risco-', () => { for (const s of vivas) if (!s._meio) pinta(s); });
  /* a camada de uma página; b é a parte da folha que se vê, em medidas da folha */
  const camada = (n, b) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'l-ri'); s.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`); s.setAttribute('aria-hidden', 'true'); s._n = n; vivas.add(s); if (vivas.size > 40) for (const x of vivas) { if (!x.isConnected && x !== s) { vivas.delete(x); break; } } pinta(s); return s; };

  /* ---------- a barra ---------- */
  const barra = document.createElement('div'); barra.className = 'l-s l-rb'; barra.hidden = true; barra.setAttribute('role', 'toolbar'); barra.setAttribute('aria-label', 'Escrever na folha');
  barra.innerHTML = `<div class="seg">${[['l', 'Lápis'], ['m', 'Marcador'], ['t', 'Texto'], ['b', 'Borracha']].map(([k, n]) => `<button data-fe="${k}">${n}</button>`).join('')}</div><div class="l-rc" role="group" aria-label="Cor">${CORES.map(([c, n]) => `<button data-co="${c}" aria-label="${n}" title="${n}" style="--k:${c}"></button>`).join('')}</div><select data-gr aria-label="Grossura">${GR.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select><button class="bt" data-des>Desfazer</button><button class="bt" data-lim>Limpar a página</button><button class="bt cheio" data-fim>Pronto</button>`;
  $('[data-barra-met]', r).after(barra);
  const botoes = () => { $$('[data-fe]', barra).forEach(b => b.setAttribute('aria-pressed', b.dataset.fe === est.f)); $$('[data-co]', barra).forEach(b => b.setAttribute('aria-pressed', b.dataset.co === est.c)); $('[data-gr]', barra).value = est.w; $('[data-des]', barra).disabled = !feito.length; r.dataset.ferramenta = est.f; };
  const visivel = () => { const q = C.getBoundingClientRect(); let m = null, a = 0; for (const s of vivas) { if (!s.isConnected) continue; const b = s.getBoundingClientRect(), h = Math.min(b.bottom, q.bottom) - Math.max(b.top, q.top); if (h > a) { a = h; m = s; } } return m?._n; };
  barra.onchange = e => { if ('gr' in e.target.dataset) { est.w = e.target.value; guardaEst(); e.target.blur(); } };
  barra.onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; if (x.fe) { est.f = x.fe; if (x.fe === 'm' && est.c === CORES[0][0]) est.c = CORES[4][0]; else if (x.fe !== 'm' && est.c === CORES[4][0]) est.c = CORES[1][0];   /* amarelo é para marcar: escrito não se lê */ guardaEst(); botoes(); } else if (x.co) { est.c = x.co; if (est.f === 'b') est.f = 'l'; guardaEst(); botoes(); }
    else if ('des' in x) { const u = feito.pop(); if (u) { poe(u[0], u[1]); pintaPag(u[0]); } botoes(); } else if ('lim' in x) { const n = visivel(); if (n && le(id, n).length) { muda(n, []); M.avisa(`Página ${n} limpa.`, 'Desfazer', () => { const u = feito.pop(); if (u) { poe(u[0], u[1]); pintaPag(u[0]); botoes(); } }); } } else liga(false); };
  const bt = $('[data-esc]', r); const liga = v => { on = v; if (v) esconde = false; barra.hidden = !v; r.dataset.riscar = v ? '1' : ''; r.dataset.semriscos = esconde ? '1' : ''; bt?.setAttribute('aria-pressed', v); botoes(); refaz(); };
  if (bt) { bt.hidden = false; bt.onclick = () => liga(!on); }

  /* ---------- desenhar ---------- */
  let a = null; const ponto = (s, e) => { const m = s.getScreenCTM().inverse(); return [r1(e.clientX * m.a + m.e), r1(e.clientY * m.d + m.f)]; }, nega = () => { if (a) { a.s._meio = false; pinta(a.s); a = null; } };
  C.addEventListener('pointerdown', e => { if (!on || e.button > 0) return; const s = e.target.closest?.('.l-ri'); if (e.pointerType === 'pen') caneta = true; if (!s) return; if (!e.isPrimary) return nega(); if (e.pointerType === 'touch' && caneta) return;   /* quem tem caneta usa o dedo para correr a folha */
    const [x, y] = ponto(s, e), n = s._n; if (est.f === 't') { a = {s, texto: [x, y], x0: e.clientX, y0: e.clientY}; return; }
    e.preventDefault(); try { s.setPointerCapture(e.pointerId); } catch {} s._meio = true; if (est.f === 'b') { a = {s, b: le(id, n).slice(), n0: le(id, n).length}; apaga(x, y); return; }
    const t = {k: est.f, c: est.c, w: +est.w, p: [x, y]}; a = {s, t, e: faz(t)}; s.appendChild(a.e); });
  const apaga = (x, y) => { const m = a.s.getScreenCTM(), t = a.b.filter(k => !perto(k, x, y, 9 / m.a)); if (t.length !== a.b.length) { a.b = t; a.s.replaceChildren(...t.map(faz)); } };
  C.addEventListener('pointermove', e => { if (!a || !on || a.texto) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = ponto(a.s, q); if (a.b) { apaga(x, y); continue; } const p = a.t.p, l = p.length; if (Math.hypot(x - p[l - 2], y - p[l - 1]) < .9) continue; p.push(x, y); } if (a.e) a.e.setAttribute('d', curva(a.t.p)); });
  const larga = e => { if (!a) return; const k = a; a = null; k.s._meio = false; const n = k.s._n;
    if (k.texto) { if (Math.hypot(e.clientX - k.x0, e.clientY - k.y0) < 10) escreve(n, k.texto, k.s); return; }
    if (k.b) { if (k.b.length !== k.n0) muda(n, k.b); return; } muda(n, [...le(id, n), k.t]); };
  C.addEventListener('pointerup', larga); C.addEventListener('pointercancel', nega);
  /* um dedo escreve e dois ampliam; com caneta, o dedo corre a folha */
  C.addEventListener('touchstart', e => { if (!on) return; if (e.touches.length > 1) return nega(); if (e.target.closest?.('.l-ri') && (a || est.f === 't' && !caneta)) e.preventDefault(); }, {passive: false});
  C.addEventListener('touchmove', e => { if (on && a && e.touches.length === 1) e.preventDefault(); }, {passive: false});
  const escreve = (n, [x, y], s) => { const l = le(id, n), j = l.findIndex(t => t.k === 't' && perto(t, x, y, 4 / s.getScreenCTM().a)), t = l[j];
    M.folha(t ? 'Mudar o texto' : 'Escrever aqui', `<form class="form"><label>Texto<input name="s" maxlength="120" autofocus value="${esc(t?.s || '')}" placeholder="p, cresc., respirar, arco para baixo"></label><button class="bt cheio">${t ? 'Guardar' : 'Pôr na folha'}</button></form>`, (f, fecha) => { $('form', f).onsubmit = z => { z.preventDefault(); const v = M.campos(z.target).s.trim(); fecha(); if (t) muda(n, v ? l.map((q, i) => i === j ? {...q, s: v} : q) : l.filter((_, i) => i !== j)); else if (v) muda(n, [...l, {k: 't', c: est.c, w: +est.w, p: [x, y], s: v}]); }; }); };
  M.aoSair(() => vivas.clear());
  const paginas = () => M.itens('risco').filter(x => x.f === String(id) && x.t?.length);
  return {camada, activo: () => on, liga, menu: () => { const p = paginas(); return p.length ? [[esconde ? 'Mostrar o que escrevi' : 'Esconder o que escrevi', () => { if (on) liga(false); esconde = !esconde; r.dataset.semriscos = esconde ? '1' : ''; }], ['Apagar tudo o que escrevi', () => { const antes = p.map(x => [x.pg, x.t]); antes.forEach(([n]) => { poe(n, []); pintaPag(n); }); M.avisa(`Apagado em ${p.length} ${p.length === 1 ? 'página' : 'páginas'}.`, 'Desfazer', () => antes.forEach(([n, t]) => { poe(n, t); pintaPag(n); })); }]] : []; }};
};
/* o ficheiro mudou de identidade (outro nome na pasta): o que se escreveu vai com ele */
M.riscosTroca = (de, para) => { for (const x of M.itens('risco')) if (x.f === String(de)) { M.poeItem({id: chave(para, x.pg), tipo: 'risco', f: String(para), pg: x.pg, t: x.t}); M.tiraItem(x.id); } };
})();
