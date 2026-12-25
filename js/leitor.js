/* leitor.js — partituras e livros dentro do Mundos: vira páginas, lembra onde ficaste, toca as gravações
   que vêm com o livro (mais devagar, em repetição), e leva o metrónomo ao lado. Desenha com o pdf.js. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;

/* ---------- o pdf.js só se carrega quando se abre o primeiro PDF ---------- */
const texto = id => document.getElementById(id)?.textContent;   /* na cópia local o código vem dentro da página, como texto */
const corre = M.corre = (src, id) => new Promise((ok, mal) => { const s = document.createElement('script'), t = texto(id); if (t) { s.textContent = t; document.head.appendChild(s); return ok(); } s.src = src; s.onload = ok; s.onerror = () => mal(new Error('não carregou ' + src)); document.head.appendChild(s); });
const trabalhador = () => new Promise(ok => {
  let w, t; const fim = r => { clearTimeout(t); if (w && !r) w.terminate(); ok(r ? w : null); };
  try { const x = texto('bloco-pdf-trabalho'); w = new Worker(x ? URL.createObjectURL(new Blob([x], {type: 'text/javascript'})) : 'js/pdf.trabalho.js'); } catch { return ok(null); }
  w.addEventListener('message', () => fim(true), {once: true}); w.addEventListener('error', () => fim(false), {once: true}); t = setTimeout(() => fim(false), 9000);
});
let motorP = null;
const motor = () => motorP = motorP || (async () => {
  await corre('js/pdf.js', 'bloco-pdf'); const L = window.pdfjsLib, port = await trabalhador();
  if (!port) await corre('js/pdf.trabalho.js', 'bloco-pdf-trabalho');   /* sem trabalhador à parte: desenha na própria página */
  return {L, w: port ? new L.PDFWorker({port}) : undefined};
})().catch(e => { motorP = null; throw e; });

const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem('mundos1:~' + k); localStorage.setItem('mundos1:~' + k, v); } catch { return null; } };
const MODOS = [['largura', 'Largura'], ['pagina', 'Página'], ['duas', 'Duas páginas']];
const VEL = [.5, .6, .7, .75, .8, .9, 1, 1.1];
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* o ecrã inteiro por baixo do cabeçalho do Mundos */
M.ecraCheio = (el, html) => {
  const topo = $('.topo'), mede = () => { const r = topo?.getBoundingClientRect(); document.documentElement.style.setProperty('--topo', `${r && r.height ? Math.max(0, Math.round(r.bottom)) : 0}px`); };
  mede(); addEventListener('resize', mede); document.body.dataset.leitor = '1'; scrollTo(0, 0); mede();
  M.aoSair(() => { removeEventListener('resize', mede); delete document.body.dataset.leitor; });
  el.innerHTML = html; return el.firstElementChild;
};

/* o = {id, titulo, sub, volta, abre(progresso) -> Blob, cred, indice:[[título, página]], sons:[{id,t,p}], outras:[{t,h}], tipo, pagina, bpm, aoMudar(p,n), menu(),
   num espectáculo: de, ate (só estas páginas), faixa (html com o programa), antes(), depois() (passar de peça), lista() (o programa)} */
M.leitor = (el, o) => {
  if (o.tipo === 'notas') return M.leitorNotas(el, o);
  const estreito = innerWidth < 700, r = M.ecraCheio(el, `<section class="leitor" aria-label="${esc(o.titulo)}"><header class="l-b"><a class="ic" data-volta href="${esc(o.volta)}" aria-label="Voltar" title="Voltar">${ic('esq')}</a><div class="l-t"><b>${esc(o.titulo)}</b><small>${esc(o.sub || '')}</small></div>
    <div class="l-p" data-pdf hidden><button class="ic" data-ant aria-label="Página anterior">${ic('esq')}</button><label><input type="text" inputmode="numeric" data-pag aria-label="Página" value="1"><span data-tot></span></label><button class="ic" data-seg aria-label="Página seguinte">${ic('dir')}</button></div>
    <div class="l-f"><button class="ic" data-ix hidden aria-label="Índice" title="Índice">${ic('indice')}</button><button class="bt" data-modo data-pdf hidden></button><button class="ic" data-menos data-pdf hidden aria-label="Mais pequeno" title="Mais pequeno">−</button><button class="ic" data-mais data-pdf hidden aria-label="Maior" title="Maior">+</button>${o.sons?.length ? `<button class="ic" data-som aria-label="Gravações" title="Gravações" aria-pressed="false">${ic('som')}</button>` : ''}<button class="ic" data-esc hidden aria-label="Escrever na folha" title="Escrever na folha" aria-pressed="false">${ic('lapis')}</button><button class="ic" data-met aria-label="Metrónomo" title="Metrónomo" aria-pressed="false">${ic('relogio')}</button>${o.menu ? `<button class="ic" data-menu aria-label="Mais opções" title="Mais opções">⋯</button>` : ''}</div></header>
    ${o.outras?.length > 1 ? `<nav class="l-o" aria-label="Partes">${o.outras.map(x => `<a href="${esc(x.h)}" ${x.a ? 'aria-current="page"' : ''}>${esc(x.t)}</a>`).join('')}</nav>` : ''}
    ${o.faixa || ''}
    <div class="l-s" data-barra-som hidden></div><div class="l-s" data-barra-met hidden></div>
    <div class="l-c" tabindex="0"><p class="l-n">A abrir…</p></div>${o.cred ? `<p class="l-cr">${esc(o.cred)}</p>` : ''}</section>`);
  const C = $('.l-c', r), campo = $('[data-pag]', r); let R = null;
  let vivo = true, doc = null, n = 0, lo = 1, hi = 1, p = Math.max(1, +o.pagina || 1), modo = guarda('leitor-modo') || '', z = +(guarda('leitor-z') || 1), corta = guarda('leitor-corta'), escuro = guarda('leitor-escuro') === '1', geracao = 0, obs = null, tarefa = null;
  corta = corta == null ? estreito : corta === '1'; const caixas = new Map(), feitas = new Map(), limpa = [];
  M.aoSair(() => { vivo = false; geracao++; obs?.disconnect(); tarefa?.destroy?.(); limpa.forEach(f => f()); feitas.clear(); });

  /* ---------- desenhar ---------- */
  const caixa = async pg => { /* onde está a tinta: corta as margens brancas sem tocar nas notas */
    if (caixas.has(pg.pageNumber)) return caixas.get(pg.pageNumber); const v0 = pg.getViewport({scale: 1}), inteira = {x: 0, y: 0, w: v0.width, h: v0.height}; let b = inteira;
    if (corta) { const e = 260 / v0.width, v = pg.getViewport({scale: e}), c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height); const x = c.getContext('2d', {willReadFrequently: true}); await pg.render({canvasContext: x, viewport: v, background: '#fff'}).promise;
      const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, lin = new Uint32Array(H), col = new Uint32Array(W); for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const k = (y * W + i) * 4; if (d[k] + d[k + 1] + d[k + 2] < 540) { lin[y]++; col[i]++; } }
      const pri = (a, m) => { let i = 0; while (i < a.length && a[i] < m) i++; return i; }, ult = (a, m) => { let i = a.length - 1; while (i > 0 && a[i] < m) i--; return i; }, x0 = pri(col, 2), x1 = ult(col, 2), y0 = pri(lin, 2), y1 = ult(lin, 2);
      if (x1 - x0 > W * .3 && y1 - y0 > H * .12) { const m = 7; b = {x: Math.max(0, x0 - m) / e, y: Math.max(0, y0 - m) / e}; b.w = Math.min(W, x1 + m) / e - b.x; b.h = Math.min(H, y1 + m) / e - b.y; } }
    caixas.set(pg.pageNumber, b); return b;
  };
  const desenha = async (num, larg, alt) => { /* devolve um canvas com a página, à medida pedida */
    const pg = await doc.getPage(num), b = await caixa(pg), s = Math.min(larg / b.w, alt ? alt / b.h : 1e9), k = `${num}:${s.toFixed(3)}:${corta}`; if (feitas.has(k)) { const c = feitas.get(k); feitas.delete(k); feitas.set(k, c); return c; }
    let d = Math.min(devicePixelRatio || 1, 3); const px = b.w * s * d * b.h * s * d; if (px > 13e6) d *= Math.sqrt(13e6 / px);
    const c = document.createElement('canvas'); c.width = Math.floor(b.w * s * d); c.height = Math.floor(b.h * s * d); c.style.width = `${Math.floor(b.w * s)}px`; c.style.height = `${Math.floor(b.h * s)}px`; c.dataset.n = num;
    const v = pg.getViewport({scale: s * d}); await pg.render({canvasContext: c.getContext('2d'), viewport: v, transform: [1, 0, 0, 1, -b.x * s * d, -b.y * s * d], background: '#fff'}).promise;
    if (R) { const f = document.createElement('div'); f.className = 'l-pg'; f.style.width = c.style.width; f.style.height = c.style.height; f.append(c, R.camada(num, b)); feitas.set(k, f); while (feitas.size > 8) feitas.delete(feitas.keys().next().value); return f; }
    feitas.set(k, c); while (feitas.size > 8) feitas.delete(feitas.keys().next().value); return c;
  };
  const cabem = () => modo === 'duas' ? 2 : 1;
  const conta = () => { campo.value = p; $('[data-tot]', r).textContent = `/ ${hi}`; $('[data-ant]', r).disabled = p <= lo; $('[data-seg]', r).disabled = p + (modo === 'duas' ? 1 : 0) >= hi; clearTimeout(conta.t); conta.t = setTimeout(() => vivo && o.aoMudar?.(p, n), 900); };
  async function folhas() { /* uma ou duas páginas, à altura do ecrã */
    const g = ++geracao, W = C.clientWidth - 16, H = C.clientHeight - 12, q = cabem(), l = []; for (let i = 0; i < q && p + i <= hi; i++) l.push(p + i); conta();
    try { const cs = []; for (const x of l) cs.push(await desenha(x, (W - (l.length - 1) * 10) / l.length * z, H * z)); if (g !== geracao || !vivo) return; C.replaceChildren(Object.assign(document.createElement('div'), {className: 'l-par'})); C.firstChild.append(...cs); C.scrollTop = 0;
      for (const x of [p + q, p - q]) if (x >= lo && x <= hi && g === geracao) { await desenha(x, (W - (l.length - 1) * 10) / l.length * z, H * z); if (q === 2 && x + 1 <= hi && g === geracao) await desenha(x + 1, (W - (l.length - 1) * 10) / l.length * z, H * z); } }
    catch (e) { if (g === geracao && vivo) console.warn('página', e); }
  }
  async function rolo() { /* todas as páginas em fila, desenhadas à medida que se aproximam */
    const g = ++geracao; obs?.disconnect(); const W = Math.min(C.clientWidth - (estreito ? 4 : 20), 1500), larg = Math.max(160, Math.min(W, estreito ? W : 940) * z), b1 = await caixa(await doc.getPage(p)); if (g !== geracao || !vivo) return;
    const razao = b1.h / b1.w; C.innerHTML = `<div class="l-fila">${Array.from({length: hi - lo + 1}, (_, i) => `<div class="l-fl" data-n="${lo + i}" style="width:${Math.floor(larg)}px;height:${Math.floor(larg * razao)}px"></div>`).join('')}</div>`;
    const fl = $$('.l-fl', C), vis = new Set(); let ligado = false;
    const pinta = async d => { const x = +d.dataset.n; try { const c = await desenha(x, larg); if (g !== geracao || !vis.has(d)) return; const antes = d.offsetTop + d.offsetHeight < C.scrollTop, h0 = d.offsetHeight; d.style.height = 'auto'; d.replaceChildren(c); if (antes) C.scrollTop += d.offsetHeight - h0; } catch (e) { if (g === geracao) console.warn('página', x, e); } };
    obs = new IntersectionObserver(l => { for (const e of l) { if (e.isIntersecting) { vis.add(e.target); if (!e.target.firstChild) pinta(e.target); } else { vis.delete(e.target); if (e.target.firstChild) { e.target.style.height = e.target.offsetHeight + 'px'; e.target.replaceChildren(); } } } }, {root: C, rootMargin: '900px 0px'}); fl.forEach(d => obs.observe(d));
    C.scrollTop = fl[p - lo].offsetTop - 4 + fr * fl[p - lo].offsetHeight; conta(); requestAnimationFrame(() => { ligado = true; });
    C.onscroll = () => { if (!ligado || g !== geracao) return; const m = C.scrollTop + C.clientHeight * .4; let x = p; for (const d of fl) if (d.offsetTop <= m) x = +d.dataset.n; else break; if (x !== p) { p = x; conta(); } };
  }
  let fr = 0; /* que parte da página já passou para cima do ecrã */
  const vista = () => { const a = $(`.l-fl[data-n="${p}"]`, C); fr = a ? Math.max(0, (C.scrollTop - a.offsetTop) / a.offsetHeight) : 0; C.onscroll = null; obs?.disconnect(); r.dataset.modo = modo; r.dataset.escuro = escuro ? '1' : ''; $('[data-modo]', r).textContent = MODOS.find(x => x[0] === modo)[1]; return modo === 'largura' ? rolo() : folhas(); };
  const vai = x => { x = Math.min(hi, Math.max(lo, x)); if (modo === 'duas' && x > lo && x === hi && (hi - lo) % 2) x = hi - 1; if (x === p && modo !== 'largura') return; p = x; if (modo === 'largura') { const d = $(`.l-fl[data-n="${p}"]`, C); if (d) C.scrollTo({top: d.offsetTop - 4, behavior: 'instant'}); conta(); } else folhas(); };
  /* virar: nas folhas soltas é a página; no rolo é quase um ecrã, para um pedal servir */
  /* no fim da peça passa-se à seguinte do programa, e no princípio à anterior */
  const passar = s => { const f = s > 0 ? o.depois : o.antes; if (f) f(); return !!f; };
  const vira = s => { if (modo !== 'largura') return (s > 0 ? p + cabem() > hi : p <= lo) && passar(s) ? undefined : vai(p + s * cabem());
    if ((s > 0 ? C.scrollTop + C.clientHeight >= C.scrollHeight - 4 : C.scrollTop <= 4) && passar(s)) return; C.scrollBy({top: s * C.clientHeight * .86, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'}); };
  const zoom = f => { z = Math.min(3, Math.max(.5, Math.round(z * f * 100) / 100)); guarda('leitor-z', z); return vista(); };

  /* ---------- gravações: mais devagar e em repetição ---------- */
  const S = $('[data-barra-som]', r); let audio = null, A = null, B = null, urlSom = '';
  const montaSom = () => {
    const v0 = +(guarda('leitor-vel') || 1);
    S.innerHTML = `<button class="ic" data-toca aria-label="Tocar">${ic('tocar')}</button><select data-faixa aria-label="Faixa">${o.sons.map((x, i) => `<option value="${i}">${esc(x.t)}</option>`).join('')}</select><span class="l-tp" data-tp>0:00</span><input type="range" data-seek min="0" max="1000" value="0" aria-label="Posição na gravação"><select data-vel aria-label="Velocidade">${VEL.map(v => `<option value="${v}" ${v === v0 ? 'selected' : ''}>${String(v).replace('.', ',')}×</option>`).join('')}</select><button class="bt" data-ab title="Repetir um trecho: marca o princípio e depois o fim">A–B</button>`;
    audio = new Audio(); audio.preservesPitch = true; audio.preload = 'auto'; let raf = 0; const tq = $('[data-toca]', S), sk = $('[data-seek]', S), ab = $('[data-ab]', S), fx = $('[data-faixa]', S);
    const carrega = async toca => { const x = o.sons[+fx.value]; A = B = null; ab.textContent = 'A–B'; ab.setAttribute('aria-pressed', 'false'); $('[data-tp]', S).textContent = '…'; try { const b = await x.abre(); if (!vivo) return; if (urlSom) URL.revokeObjectURL(urlSom); urlSom = URL.createObjectURL(b); audio.src = urlSom; audio.playbackRate = +$('[data-vel]', S).value; if (toca) await audio.play(); } catch (e) { $('[data-tp]', S).textContent = '–'; M.avisa(e?.code === 'longe' ? 'Esta gravação está no computador, não neste aparelho.' : 'Não consegui abrir esta gravação.'); } };
    const tic = () => { if (B != null && audio.currentTime >= B) audio.currentTime = A; if (audio.duration) { if (document.activeElement !== sk) sk.value = audio.currentTime / audio.duration * 1000; $('[data-tp]', S).textContent = `${mmss(audio.currentTime)} / ${mmss(audio.duration)}`; } if (!audio.paused) raf = requestAnimationFrame(tic); };
    audio.onplay = () => { tq.innerHTML = ic('pausa'); tq.setAttribute('aria-label', 'Pausa'); cancelAnimationFrame(raf); tic(); }; audio.onpause = () => { tq.innerHTML = ic('tocar'); tq.setAttribute('aria-label', 'Tocar'); }; audio.onloadedmetadata = tic; audio.onended = () => { if (A != null && B == null) { audio.currentTime = A; audio.play(); } };
    tq.onclick = () => audio.src ? (audio.paused ? audio.play() : audio.pause()) : carrega(true); fx.onchange = () => { const x = o.sons[+fx.value]; if (x.p && doc) vai(x.p); return carrega(true); };   /* a folha vai para a página da peça */ sk.oninput = () => { if (audio.duration) audio.currentTime = sk.value / 1000 * audio.duration; };
    $('[data-vel]', S).onchange = e => { audio.playbackRate = +e.target.value; guarda('leitor-vel', e.target.value); };
    ab.onclick = () => { if (!audio.src) return; if (A == null) { A = audio.currentTime; ab.textContent = `${mmss(A)} – ?`; ab.setAttribute('aria-pressed', 'true'); } else if (B == null && audio.currentTime > A + .4) { B = audio.currentTime; ab.textContent = `${mmss(A)} – ${mmss(B)}`; } else { A = B = null; ab.textContent = 'A–B'; ab.setAttribute('aria-pressed', 'false'); } };
    limpa.push(() => { audio.pause(); cancelAnimationFrame(raf); if (urlSom) URL.revokeObjectURL(urlSom); });
  };
  const abreSom = () => { if (!audio) montaSom(); S.hidden = !S.hidden; $('[data-som]', r)?.setAttribute('aria-pressed', !S.hidden); if (S.hidden) audio.pause(); refaz(); };

  /* ---------- metrónomo ---------- */
  const Q = $('[data-barra-met]', r); let bpm = +o.bpm || M.cfg('bpm', 80), pulso = null, comp = 4, toques = [];
  const montaMet = () => {
    Q.innerHTML = `<button class="ic" data-go aria-label="Começar">${ic('tocar')}</button><b class="l-bpm" data-b>${bpm}</b><input type="range" data-r min="30" max="240" value="${bpm}" aria-label="Batimentos por minuto"><button class="bt" data-tap>Marcar</button><button class="bt" data-c>${comp} tempos</button><i class="l-luz" data-l></i>`;
    const go = $('[data-go]', Q), mostra = () => { $('[data-b]', Q).textContent = bpm; $('[data-r]', Q).value = bpm; clearTimeout(mostra.t); mostra.t = setTimeout(() => o.aoBpm?.(bpm), 900); }, luz = $('[data-l]', Q);
    go.onclick = () => { if (pulso) { pulso(); pulso = null; go.innerHTML = ic('tocar'); return; } go.innerHTML = ic('parar'); pulso = M.som.pulso(() => bpm, (i, t) => { M.som.clique(i % comp === 0, t); M.som.quando(t, () => { luz.dataset.f = i % comp ? '1' : '2'; setTimeout(() => { luz.dataset.f = ''; }, 90); }); }); };
    $('[data-r]', Q).oninput = e => { bpm = +e.target.value; mostra(); }; $('[data-c]', Q).onclick = e => { comp = comp >= 7 ? 2 : comp + 1; e.target.textContent = comp + ' tempos'; };
    $('[data-tap]', Q).onclick = () => { const t = performance.now(); toques = toques.filter(x => t - x < 2500); toques.push(t); if (toques.length > 2) { bpm = Math.min(240, Math.max(30, Math.round(6e4 / ((t - toques[0]) / (toques.length - 1))))); mostra(); } };
    limpa.push(() => pulso?.());
  };
  const abreMet = () => { if (!Q.firstChild) montaMet(); Q.hidden = !Q.hidden; $('[data-met]', r).setAttribute('aria-pressed', !Q.hidden); if (Q.hidden && pulso) $('[data-go]', Q).click(); refaz(); };

  /* ---------- comandos ---------- */
  let tR; const refaz = () => { clearTimeout(tR); tR = setTimeout(() => { if (doc && vivo) vista(); }, 160); };
  $('[data-ant]', r).onclick = () => modo === 'largura' ? vai(p - 1) : vira(-1); $('[data-seg]', r).onclick = () => modo === 'largura' ? vai(p + 1) : vira(1);
  campo.onchange = () => { const x = parseInt(campo.value, 10); if (x) vai(x); else conta(); }; campo.onfocus = () => campo.select();
  $('[data-modo]', r).onclick = () => muda();
  $('[data-menos]', r).onclick = () => zoom(1 / 1.15); $('[data-mais]', r).onclick = () => zoom(1.15);
  $('[data-met]', r).onclick = abreMet; const bs = $('[data-som]', r); if (bs) bs.onclick = abreSom;
  const muda = () => { const l = MODOS.map(x => x[0]).filter(x => x !== 'duas' || C.clientWidth > 620 && hi > lo); modo = l[(l.indexOf(modo) + 1) % l.length]; guarda('leitor-modo', modo); z = 1; guarda('leitor-z', 1); vista(); };
  /* índice: o que o próprio PDF traz, ou o que a estante sabe do livro ([título, página]) */
  let indice = (o.indice || []).map(x => ({t: x[0], p: x[1], k: 0}));
  const LIXO = /\.(tiff?|jpe?g|png|pdf)$|^[\d\s._-]+$|_Image_|^(untitled|cover page|content|table of contents|last page.*)$/i, plano = (l, k = 0) => (l || []).flatMap(x => [...(x.dest && x.title?.trim() ? [{t: x.title.trim(), d: x.dest, k}] : []), ...plano(x.items, k + 1)]);
  const leIndice = async () => { if (indice.length) return; const l = plano(await doc.getOutline().catch(() => null)), b = l.filter(x => !LIXO.test(x.t)); if (b.length > 1 && b.length > l.length * .4) indice = b.slice(0, 600); };
  const resolve = async x => { if (!x.p) { const d = typeof x.d === 'string' ? await doc.getDestination(x.d) : x.d; x.p = typeof d[0] === 'number' ? d[0] + 1 : await doc.getPageIndex(d[0]) + 1; } return x.p; };
  const salta = async x => { try { await resolve(x); if (vivo) vai(x.p); } catch { M.avisa('Não encontrei essa página.'); } };
  const abreIndice = () => M.folha('Índice', `${indice.length > 12 ? '<input type="search" data-q placeholder="Procurar neste livro" aria-label="Procurar neste livro" autocomplete="off">' : ''}<div class="menu l-ix">${indice.map((x, i) => `<button data-i="${i}" ${x.k ? `style="padding-left:${14 + Math.min(3, x.k) * 16}px"` : ''}><span>${esc(x.t)}</span>${x.p ? `<small>${x.p}</small>` : ''}</button>`).join('')}</div>`, (f, fecha) => {
    f.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { fecha(); salta(indice[+b.dataset.i]); } }; const q = $('[data-q]', f), sem = M.estante?.sem || (z => z.toLowerCase());
    if (q) q.oninput = () => { const w = sem(q.value).split(/\s+/).filter(Boolean); $$('[data-i]', f).forEach(b => { b.hidden = !w.every(k => sem(b.textContent).includes(k)); }); }; });
  const extras = () => doc ? [...(R?.menu() || []), ...(indice.length && !o.lista ? [['Índice', abreIndice]] : []), ...(innerWidth <= 700 ? [[modo === 'largura' ? 'Uma página de cada vez' : 'Correr as páginas de seguida', muda]] : []), [corta ? 'Mostrar as margens da folha' : 'Cortar as margens brancas', () => { corta = !corta; guarda('leitor-corta', corta ? '1' : '0'); caixas.clear(); feitas.clear(); vista(); }], [escuro ? 'Folha branca' : 'Folha escura, para a noite', () => { escuro = !escuro; guarda('leitor-escuro', escuro ? '1' : '0'); r.dataset.escuro = escuro ? '1' : ''; }]] : [];
  $('[data-ix]', r).onclick = () => o.lista ? o.lista() : abreIndice(); if (o.lista) Object.assign($('[data-ix]', r), {hidden: false, title: 'Programa'}).setAttribute('aria-label', 'Programa');
  const bm = $('[data-menu]', r); if (bm) bm.onclick = () => { const l = [...extras(), ...o.menu()]; M.folha(o.titulo, `<div class="menu">${l.map((x, i) => `<button data-i="${i}">${esc(x[0])}</button>`).join('')}</div>`, (f, fecha) => { f.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { fecha(); l[+b.dataset.i][1](); } }; }); };
  let dx = null; C.addEventListener('pointerdown', e => { dx = e.isPrimary ? [e.clientX, e.clientY, Date.now()] : null; });
  C.addEventListener('pointerup', e => { if (!dx || !doc || modo === 'largura' || R?.activo()) return; const x = e.clientX - dx[0], y = e.clientY - dx[1], q = C.getBoundingClientRect(), f = (e.clientX - q.left) / q.width; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y) && z <= 1.02) vira(x < 0 ? 1 : -1); else if (Math.abs(x) < 9 && Math.abs(y) < 9 && Date.now() - dx[2] < 450) { if (f > .66) vira(1); else if (f < .34) vira(-1); } dx = null; });
  M.teclas = e => { if (e.key === 'n' && o.depois) { o.depois(); return true; } if (e.key === 'p' && o.antes) { o.antes(); return true; } if (e.key === 'm') { abreMet(); return true; } if (e.key === 'i' && (o.lista || doc && indice.length)) { o.lista ? o.lista() : abreIndice(); return true; } if (e.key === 'g' && o.sons?.length) { abreSom(); return true; } if (!doc) { if (['ArrowRight', 'PageDown'].includes(e.key) && passar(1) || ['ArrowLeft', 'PageUp'].includes(e.key) && passar(-1)) return true; if (e.key === ' ' && audio) { $('[data-toca]', S).click(); return true; } return false; }
    if (e.key === 'e' && R) { R.liga(!R.activo()); return true; } if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { vira(e.key === ' ' && e.shiftKey ? -1 : 1); return true; } if (['ArrowLeft', 'PageUp'].includes(e.key)) { vira(-1); return true; } if (e.key === 'Home') { vai(lo); return true; } if (e.key === 'End') { vai(hi); return true; } if (e.key === '+' || e.key === '=') { zoom(1.15); return true; } if (e.key === '-') { zoom(1 / 1.15); return true; } return false; };
  /* beliscar: mostra logo a escala e só redesenha quando largas os dedos */
  let g = null; const dd = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), alvo = () => C.firstElementChild;
  C.addEventListener('touchstart', e => { if (doc && e.touches.length === 2) { dx = null; const q = C.getBoundingClientRect(); g = {d: dd(e.touches), f: 1, x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - q.left + C.scrollLeft, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 - q.top + C.scrollTop}; } }, {passive: true});
  C.addEventListener('touchmove', e => { if (!g || e.touches.length !== 2) return; e.preventDefault(); g.f = Math.min(3 / z, Math.max(.5 / z, dd(e.touches) / g.d)); const a = alvo(); a.style.transformOrigin = `${g.x}px ${g.y}px`; a.style.transform = `scale(${g.f})`; }, {passive: false});
  const larga = () => { if (!g) return; const f = g.f, x = g.x, y = g.y, l = C.scrollLeft, t = C.scrollTop; g = null; const a = alvo(); a.style.transform = ''; if (Math.abs(f - 1) < .04) return; Promise.resolve(zoom(f)).then(() => { C.scrollLeft = l + x * (f - 1); if (modo !== 'largura') C.scrollTop = t + y * (f - 1); }); };
  C.addEventListener('touchend', larga); C.addEventListener('touchcancel', larga);
  C.addEventListener('wheel', e => { if (!doc || !e.ctrlKey) return; e.preventDefault(); clearTimeout(tR); z = Math.min(3, Math.max(.5, z * Math.exp(-e.deltaY / 260))); guarda('leitor-z', z); tR = setTimeout(() => vivo && vista(), 130); }, {passive: false});
  let larg0 = 0; const ro = new ResizeObserver(() => { const k = C.clientWidth + 'x' + (modo === 'largura' ? '' : C.clientHeight); if (larg0 && k !== larg0) refaz(); larg0 = k; }); ro.observe(C); limpa.push(() => ro.disconnect());
  /* o ecrã não se apaga enquanto tocas */
  let tranca = null; const acorda = async () => { try { if (vivo && document.visibilityState === 'visible' && document.featurePolicy?.allowsFeature('screen-wake-lock') !== false) tranca = await navigator.wakeLock?.request('screen'); } catch {} }; acorda(); document.addEventListener('visibilitychange', acorda); limpa.push(() => { document.removeEventListener('visibilitychange', acorda); tranca?.release?.().catch(() => {}); });

  /* ---------- abrir ---------- */
  const falhou = e => { if (!vivo) return; console.warn('leitor', e); C.innerHTML = `<div class="l-n"><h2>${e?.code === 'longe' ? 'Não está neste aparelho' : 'Não abriu'}</h2><p>${esc(e?.code === 'longe' ? (o.longe || 'Este ficheiro ainda está só no computador.') : e?.name === 'PasswordException' ? 'Este PDF pede uma palavra-passe. Abre-o à parte.' : e?.pt || 'O ficheiro pode estar estragado, ou não é um PDF.')}</p><div class="acoes" data-ac></div></div>`; o.aoFalhar?.($('[data-ac]', C), e); };
  (async () => {
    try {
      if (o.tipo === 'som') { montaSom(); const i = Math.max(0, o.sons.findIndex(x => x.id === o.id)), fx = $('[data-faixa]', S); fx.value = i; S.hidden = false;
        C.innerHTML = `<div class="l-fx">${o.sons.map((x, k) => `<button data-fx="${k}">${ic('som')}<span>${esc(x.t)}</span></button>`).join('')}<p class="nota" style="margin-top:14px">Abranda a gravação sem mudar a afinação, e usa A–B para repetir um trecho.</p></div>`;
        const marca = () => $$('[data-fx]', C).forEach(b => b.setAttribute('aria-current', b.dataset.fx === fx.value)), antes = fx.onchange; fx.onchange = () => { marca(); return antes(); }; marca();
        C.onclick = e => { const b = e.target.closest('[data-fx]'); if (b) { fx.value = b.dataset.fx; fx.onchange(); } }; bs?.setAttribute('aria-pressed', 'true'); o.aoMudar?.(1, 1); return; }
      let t0 = Date.now(); const espera = $('.l-n', C), b = await o.abre(f => { if (vivo && Date.now() - t0 > 500 && f < 1) espera.textContent = `A abrir… ${Math.round(f * 100)}%`; }); if (!vivo) return;
      if (o.tipo === 'imagem' || o.tipo === 'video') { const u = URL.createObjectURL(b); limpa.push(() => URL.revokeObjectURL(u)); C.innerHTML = o.tipo === 'video' ? '<video controls playsinline></video>' : '<img alt="">'; C.firstChild.src = u; C.firstChild.className = 'l-img'; if (o.tipo === 'imagem') C.firstChild.alt = o.titulo; o.aoMudar?.(1, 1); return; }
      const {L, w} = await motor(), dados = new Uint8Array(await b.arrayBuffer()); if (!vivo) return;
      tarefa = L.getDocument({data: dados, worker: w, isEvalSupported: false, disableAutoFetch: true, verbosity: 0}); doc = await tarefa.promise; if (!vivo) return;
      if (o.riscos) R = M.riscos(r, C, o.riscos, () => refaz());
      n = doc.numPages; hi = Math.min(n, o.ate || n); lo = Math.min(hi, Math.max(1, o.de || 1)); if (o.ate && o.de > n) { lo = 1; hi = n; } p = Math.min(hi, Math.max(lo, p)); const so = hi === lo; if (!MODOS.some(x => x[0] === modo) || (modo === 'duas' && (C.clientWidth <= 620 || so))) modo = estreito || so && C.clientWidth < 900 ? 'largura' : C.clientWidth > C.clientHeight * 1.25 && !so ? 'duas' : 'pagina';
      $$('[data-pdf]', r).forEach(x => { x.hidden = false; }); C.focus({preventScroll: true}); await vista(); leIndice().then(() => { const b = $('[data-ix]', r); if (b && !o.lista) b.hidden = !indice.length; });
    } catch (e) { falhou(e); }
  })();
  return {pagina: () => p, indice: async () => { const l = []; for (const x of indice) try { l.push([x.t, await resolve(x)]); } catch {} return l; },
    poeIndice: l => { indice = l.map(x => ({t: x[0], p: x[1], k: 0})); $('[data-ix]', r).hidden = !indice.length; }};
};
})();
