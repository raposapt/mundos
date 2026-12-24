/* m-estante.js — o separador Partituras: os teus materiais por instrumento, a procura, e as páginas que abrem cá dentro.
   Rotas: #instrumentos-estante, …-de~piano, …-q~palavras, …-<ficheiro>, …-mu~<caminho>, …-imslp~palavras, …-web~<endereço>. */
(() => {
const M = window.M, {$, $$, esc, ic} = M, E = M.estante, CLAUDE = !!window.claude?.use;
const SITIO = 'https://raposapt.github.io/mundos/';      /* o Mundos no browser, onde outros sites podem abrir cá dentro */
const NI = {piano: 'Piano', violino: 'Violino', violoncelo: 'Violoncelo', flauta: 'Flauta', guitarra: 'Guitarra', acordeao: 'Acordeão', voz: 'Voz e coro', teoria: 'Teoria', geral: 'Outras'};
const LETRA = {p: 'piano', v: 'violino', c: 'violoncelo', f: 'flauta', g: 'guitarra', a: 'acordeao', z: 'voz'};
/* o que fica escolhido enquanto a página está aberta, para voltares de uma partitura ao mesmo sítio */
const est = {instrumentos: {q: '', i: '', ab: new Set(), y: 0}, coro: {q: '', i: 'voz', ab: new Set(), y: 0}};
const vai = (m, id) => `#${m}-estante${id ? '-' + id : ''}`, cod = s => encodeURIComponent(s).replace(/[-!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const visiveis = m => E.lista().filter(x => !E.meu(x.id).x && (m !== 'coro' || x.i === 'voz'));

/* ---------- a Mutopia: índice cá dentro, carregado só quando se procura ---------- */
let muP = null;
const mutopia = () => M.mutopia ? Promise.resolve(M.mutopia) : (muP = muP || M.corre('js/dados-mutopia.js', 'bloco-mutopia').then(() => M.mutopia, () => { muP = null; return null; }));
const MUT = 'https://mutopiaproject.github.io/MutopiaProject/ftp/', LIC = ['domínio público', 'CC BY', 'CC BY-SA'];
const muUrl = p => `${MUT}${p[0]}/${p[0].split('/').pop()}${p[6] ? '-a4-pdfs.zip' : '-a4.pdf'}`, muAutor = p => M.mutopia.comp[p[0].split('/')[0]] || '';
const procuraMu = (q, i) => { const w = E.sem(q).split(/\s+/).filter(Boolean), L = Object.keys(LETRA).find(k => LETRA[k] === i); if (!w.length) return [];
  return M.mutopia.pecas.filter(p => { const s = p.s = p.s || E.sem(`${p[1]} ${muAutor(p)} ${p[2]} ${p[0]}`); return w.every(k => s.includes(k)); }).sort((a, b) => (L ? b[3].includes(L) - a[3].includes(L) : 0) || a[1].localeCompare(b[1], 'pt', {numeric: true})); };

/* ---------- a lista ---------- */
/* a mesma peça em várias versões (parte solta, com piano, outra edição) ocupa uma linha só */
const nat = (a, b) => a.localeCompare(b, 'pt', {numeric: true}), pesoV = x => !x.v ? 0 : /^(com )?piano/i.test(x.v) ? (/outra/.test(x.v) ? 3 : 2) : 1;   /* a parte de quem toca vem primeiro */
const sonsDe = p => p.map(E.sonsDe).find(l => l.length) || [];
const junta = l => { const m = new Map(); for (const x of l) { const k = [x.i, x.g, x.a, x.t].join('|'); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return [...m.values()].map(p => p.length > 1 ? p.sort((a, b) => pesoV(a) - pesoV(b) || nat(a.v || '', b.v || '')) : p); };
const ONDE = {pasta: ['pc', 'Está na pasta deste computador'], aparelho: ['certo', 'Guardada neste aparelho, abre sem rede'], nuvem: ['nuvem', 'Abre em qualquer aparelho teu'], longe: ['pasta', 'Só na pasta do computador']};
const linha = (m, p) => {
  const x = p[0], s = sonsDe(p), mu = E.meu(x.id), o = ONDE[E.onde(x.id)], sub = [x.a, x.n && x.n !== x.g && !x.t.includes(x.n.replace(/\D/g, '')) ? x.n : '', mu.p > 1 ? `ficaste na p. ${mu.p} de ${mu.n}` : ''].filter(Boolean).join(' · ');
  const vs = p.length > 1 || s.length && x.k === 'pdf' ? `<span class="e-v">${p.map((y, i) => `<a href="${vai(m, y.id)}">${esc(y.v || (p.length > 1 ? `Edição ${i + 1}` : 'Partitura'))}</a>`).join('')}${s.length ? `<a href="${vai(m, s[0].id)}">${ic('som')} ${s.length}</a>` : ''}</span>` : '';
  return `<li><a class="e-t" href="${vai(m, x.id)}"><b>${esc(x.t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</a>${vs}<span class="e-o" title="${o[1]}" role="img" aria-label="${o[1]}">${ic(o[0])}</span><button class="ic e-e" data-est="${x.id}" aria-pressed="${!!mu.e}" aria-label="Favorita: ${esc(x.t)}">${ic('estrela')}</button></li>`;
};
const soltos = (m, l) => l.map(v => `<li><a class="e-t" href="${vai(m, v[0].id)}"><b>${esc(v.length > 1 ? v[0].g === 'Outros' ? v[0].t : v[0].g : v[0].t)}</b><small>${v.length > 1 ? v.length + ' gravações' : 'gravação'}</small></a><span class="e-o">${ic('som')}</span></li>`).join('');
const ordena = l => l.sort((a, b) => a[0].no - b[0].no || nat(a[0].a, b[0].a) || nat(a[0].t, b[0].t));
/* grupos de um instrumento: primeiro os graus, depois os outros por nome */
function grupos(l) {
  const g = new Map(); for (const x of l) { const k = x.g || 'Outras'; g.has(k) ? g.get(k).push(x) : g.set(k, [x]); }
  const peso = k => { const n = k.match(/^(\d+)\.º (ano|grau)$/); return n ? +n[1] + (n[2] === 'grau' ? .5 : 0) - (k === '0.º grau' ? 1 : 0) : 99; };
  return [...g].sort((a, b) => peso(a[0]) - peso(b[0]) || nat(a[0], b[0]));
}

/* ---------- o ecrã ---------- */
let temNuvem = false;
const resumo = m => { const l = visiveis(m).filter(x => x.k !== 'outro'), o = {pasta: 0, aparelho: 0, nuvem: 0, longe: 0}; l.forEach(x => o[E.onde(x.id)]++); return {l, o, longe: o.longe, porLevar: temNuvem ? l.filter(x => !E.naNuvem(x.id) && E.onde(x.id) !== 'longe') : []}; };
function estante(fora, m) {
  fora.innerHTML = '<div class="pilha"></div>'; const el = fora.firstChild;
  const s = est[m], todas = visiveis(m), cont = {}; for (const x of todas) if (x.k === 'pdf' || x.k === 'imagem') cont[x.i] = (cont[x.i] || 0) + 1;
  const ins = Object.keys(NI).filter(i => cont[i]);
  M.marca(m, 'Partituras', vai(m));
  el.innerHTML = `<div class="e-topo"><label class="e-q">${ic('lupa')}<input type="search" data-q placeholder="${m === 'coro' ? 'Peça ou compositor' : 'Peça, autor, método ou grau'}" value="${esc(s.q)}" aria-label="Procurar partituras" autocomplete="off" enterkeyhint="search"></label><button class="bt" data-junta aria-label="Juntar ficheiros">${ic('mais')}<span>Juntar ficheiros</span></button></div>
  ${ins.length > 1 && m !== 'coro' ? `<div class="chips" data-ins><button data-i="" aria-pressed="${!s.i}">Tudo</button>${ins.map(i => `<button data-i="${i}" aria-pressed="${s.i === i}">${NI[i]} <small>${cont[i]}</small></button>`).join('')}</div>` : ''}
  <div class="pilha" data-l></div><div data-of></div><input type="file" multiple hidden data-f accept=".pdf,.zip,.mp3,.m4a,.aac,.ogg,.wav,.flac,.mp4,.webm,.jpg,.jpeg,.png,.webp">`;
  const L = $('[data-l]', el), q = $('[data-q]', el); let vez = 0;
  const pinta = async () => {
    const eu = ++vez, w = s.q.trim(); if (w) return resultados(L, m, w, () => eu === vez && el.isConnected);
    const l = visiveis(m).filter(x => !s.i || x.i === s.i), pdf = l.filter(x => x.k === 'pdf' || x.k === 'imagem'), rec = l.filter(x => E.meu(x.id).q).sort((a, b) => E.meu(b.id).q - E.meu(a.id).q).slice(0, 6), fav = junta(pdf).filter(p => p.some(x => E.meu(x.id).e)), sol = E.sonsSoltos().filter(v => l.includes(v[0]));
    const out = l.filter(x => x.k === 'outro' || x.k === 'video');
    if (!todas.length) { L.innerHTML = vazio(m); return; }
    L.innerHTML = `${rec.length ? `<section><h2 class="e-h">A continuar</h2><div class="e-rec">${rec.map(x => { const u = E.meu(x.id); return `<a href="${vai(m, x.id)}"><b>${esc(x.t)}</b><small>${esc([x.a, x.v].filter(Boolean).join(' · ') || NI[x.i])}</small><i><u style="width:${u.n > 1 ? Math.max(4, u.p / u.n * 100) : 100}%"></u></i><small>${x.k === 'som' ? 'gravação' : u.n > 1 ? `p. ${u.p} de ${u.n}` : 'uma página'}</small></a>`; }).join('')}</div></section>` : ''}
    ${fav.length ? `<section class="cartao"><h2>Favoritas</h2><ul class="e-ls">${ordena(fav).map(p => linha(m, p)).join('')}</ul></section>` : ''}
    ${(s.i || m === 'coro' ? [[s.i, pdf]] : ins.map(i => [i, pdf.filter(x => x.i === i)])).map(([i, x]) => { const g = grupos(x); return `<section class="cartao e-g"><h2>${m === 'coro' ? 'Coro' : NI[i] || 'Partituras'}</h2>${g.map(([k, y]) => { const j = ordena(junta(y)), id = i + '|' + k; return `<details data-g="${esc(id)}" ${s.ab.has(id) || g.length === 1 ? 'open' : ''}><summary>${esc(k)} <small>${j.length}</small></summary><ul class="e-ls">${j.map(p => linha(m, p)).join('')}</ul></details>`; }).join('')}</section>`; }).join('')}
    ${sol.length ? `<section class="cartao e-g"><details data-g="sons" ${s.ab.has('sons') ? 'open' : ''}><summary>Gravações sem partitura <small>${sol.length}</small></summary><ul class="e-ls">${soltos(m, sol)}</ul></details></section>` : ''}
    ${out.length ? `<section class="cartao e-g"><details data-g="outros" ${s.ab.has('outros') ? 'open' : ''}><summary>Outros ficheiros <small>${out.length}</small></summary><ul class="e-ls">${out.map(x => linha(m, [x])).join('')}</ul></details></section>` : ''}`;
  };
  const oficina = () => { const o = $('[data-of]', el); if (o) o.innerHTML = ondeEstao(m); };
  pinta(); oficina(); scrollTo(0, s.y); E.nuvem().then(n => { const t = !!n?.sobe; if (t !== temNuvem) { temNuvem = t; oficina(); } }); M.aoSair(() => { s.y = scrollY; vez++; });
  let t; q.oninput = () => { s.q = q.value; clearTimeout(t); t = setTimeout(pinta, 140); };
  q.onkeydown = e => { if (e.key === 'Escape' && q.value) { e.stopPropagation(); q.value = s.q = ''; pinta(); } };
  let tr; const refaz = () => { clearTimeout(tr); tr = setTimeout(() => { if (!el.isConnected) return; pinta(); oficina(); }, 200); }; M.quando('estado/estante-l', refaz); M.quando('estado/estante-nuvem', refaz);
  el.addEventListener('toggle', e => { const g = e.target.dataset?.g; if (g) e.target.open ? s.ab.add(g) : s.ab.delete(g); }, true);
  const fi = $('[data-f]', el); fi.onchange = () => { recebe([...fi.files], m, s.i); fi.value = ''; };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.i != null) { s.i = d.i; $$('[data-ins] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); pinta(); }
    else if (d.est) { const on = b.getAttribute('aria-pressed') !== 'true'; E.poeMeu(d.est, {e: on ? 1 : undefined}); b.setAttribute('aria-pressed', on); }
    else if ('junta' in d) fi.click(); else accao(d, m, refaz); };
  ouveLargar(m, () => s.i);
  /* a pasta que ligaste da última vez volta sozinha, se o browser deixar */
  if (!E.pasta() && E.podePasta()) E.retoma(false).then(r => { if (r?.total) { refaz(); if (r.novos.length) M.avisa(`${r.novos.length} ${r.novos.length === 1 ? 'ficheiro novo' : 'ficheiros novos'} na pasta.`); } else if (r === 'pede') oficina(); });
}
const vazio = m => `<section class="cartao cor"><h2>Ainda não há partituras aqui</h2><p>Junta as tuas: aparecem arrumadas por instrumento e abrem dentro do Mundos, com metrónomo e com as gravações que estiverem na mesma pasta.</p><div class="acoes">${E.podePasta() ? '<button class="bt cheio" data-liga>Ligar uma pasta do computador</button>' : ''}<button class="bt" data-junta>Escolher ficheiros</button></div></section>
  <section class="cartao"><h2>Ou começa por uma partitura livre</h2><p>Escreve o nome de uma peça lá em cima. A procura vê também a Mutopia, com mais de duas mil partituras que podes usar à vontade.</p></section>`;

/* onde estão os ficheiros, e o que fazer para os ter noutro aparelho */
function ondeEstao(m) {
  const {l, o, longe, porLevar} = resumo(m); if (!l.length) return ''; const n = l.length, fora = l.filter(x => E.naNuvem(x.id)).length, abertos = n - longe, p = E.pasta();
  const f = [o.pasta && `${o.pasta} na pasta «${p}» deste computador`, fora && `${fora} ${CLAUDE ? 'no teu Mundos do Claude, em qualquer aparelho' : 'na tua Drive, em qualquer aparelho'}`, o.aparelho && `${o.aparelho} ${o.aparelho === 1 ? 'guardado' : 'guardados'} neste aparelho`].filter(Boolean);
  return `<section class="cartao"><h2>Onde estão os ficheiros</h2><p>${f.length ? f.join('. ') + '.' : 'Nenhum está neste aparelho.'}${longe ? ` ${longe} ${longe === 1 ? 'está' : 'estão'} só na pasta do computador.` : ''}</p>
  <div class="acoes">${E.podePasta() ? `<button class="bt${abertos ? '' : ' cheio'}" data-liga>${ic('pasta')} ${p ? 'Ler a pasta outra vez' : 'Ligar a pasta do computador'}</button>` : longe && !matchMedia('(pointer:coarse)').matches && !p ? `<button class="bt" data-amao>${ic('pasta')} Escolher a pasta</button>` : ''}${porLevar.length ? `<button class="bt" data-leva>${ic('nuvem')} Levar ${porLevar.length === 1 ? 'o que falta' : `os ${porLevar.length} que faltam`} para os outros aparelhos</button>` : ''}${abertos ? `<button class="bt" data-aqui>${ic('baixar')} Guardar favoritas para tocar sem rede</button>` : ''}</div>
  <p class="nota" data-pr>${CLAUDE ? 'Ficam guardadas no teu artefacto, que só tu abres. Se um dia o partilhares, as partituras vão com ele.' : 'As partituras são tuas: ficam na pasta, neste aparelho ou na tua Drive. Este site não recebe nenhuma.'}</p></section>`;
}
async function accao(d, m, refaz) {
  if ('liga' in d) { try { const r = E.pasta() ? await E.retoma(true) : (await E.pastaGuardada()) ? await E.retoma(true) : await E.ligaPasta(); const z = r?.total != null ? r : await E.ligaPasta(); M.avisa(z.novos.length ? `Pasta lida: ${z.total} ficheiros, ${z.novos.length} novos.` : `Pasta lida: ${z.total} ficheiros.`); refaz(); } catch (e) { if (e?.name !== 'AbortError') M.avisa('Não consegui ler essa pasta.'); } }
  else if ('amao' in d) escolhePasta().then(r => { if (r) { M.avisa(`Pasta lida: ${r.total} ficheiros.`); refaz(); } });
  else if ('leva' in d) leva(resumo(m).porLevar.map(x => x.id), refaz);
  else if ('aqui' in d) { const f = visiveis(m).filter(x => E.meu(x.id).e); if (!f.length) return M.avisa('Marca primeiro com a estrela as que queres levar.'); let n = 0; for (const x of f) try { await E.guardaAqui(x.id); n++; } catch {} M.avisa(`${n} de ${f.length} ${f.length === 1 ? 'favorita guardada' : 'favoritas guardadas'} neste aparelho.`); refaz(); }
}
/* nos browsers sem ligação a pastas, escolhe-se a pasta à mão */
const escolhePasta = () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.multiple = true; i.onchange = () => ok(i.files.length ? E.pastaAMao(i.files) : null); i.oncancel = () => ok(null); i.click(); });
async function leva(ids, refaz) {
  let para = false;
  M.folha('Levar para os outros aparelhos', `<p data-t>A começar…</p><div class="barra" style="background:var(--line)"><i style="width:0;background:#1d4fa3"></i></div><p class="nota">Deixa esta janela aberta até acabar.</p><div class="acoes"><button class="bt" data-p>Parar</button></div>`, async (x, fecha) => {
    $('[data-p]', x).onclick = () => { para = true; fecha(); };
    try { const r = await E.leva(ids, (a, n, it) => { if (para) return false; $('[data-t]', x).textContent = it ? `${a + 1} de ${n}: ${it.t}` : 'Feito.'; $('.barra i', x).style.width = a / n * 100 + '%'; }); if (!para) fecha(); M.avisa(r.falhas.length ? `${r.feitos} levados, ${r.falhas.length} ficaram: ${r.falhas[0][1]}.` : `${r.feitos} ${r.feitos === 1 ? 'ficheiro levado' : 'ficheiros levados'}.`); }
    catch (e) { fecha(); M.avisa(e?.pt || 'Não consegui guardar para os outros aparelhos.'); } refaz?.(); });
}

/* largar ficheiros em qualquer ponto da página */
const ouveLargar = (m, i) => {
  const larga = e => { if (![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); document.body.classList.toggle('larga-aqui', e.type === 'dragover'); if (e.type === 'drop') recebe([...e.dataTransfer.files], m, i()); };
  for (const n of ['dragover', 'dragleave', 'drop']) addEventListener(n, larga); M.aoSair(() => { for (const n of ['dragover', 'dragleave', 'drop']) removeEventListener(n, larga); document.body.classList.remove('larga-aqui'); });
};
/* ---------- receber ficheiros: um pede nome, muitos entram todos de uma vez ---------- */
const opcoesI = i => Object.entries(NI).map(([k, n]) => `<option value="${k}" ${k === i ? 'selected' : ''}>${n}</option>`).join('');
async function recebe(ficheiros, m, i, sugere = {}) {
  ficheiros = ficheiros.filter(f => E.tipo(f.name) || /\.zip$/i.test(f.name)); if (!ficheiros.length) return M.avisa('Esses ficheiros não abrem aqui. Aceito PDF, imagens, gravações e .zip com partituras.');
  const um = ficheiros.length === 1 && !/\.zip$/i.test(ficheiros[0].name), g = um ? E.limpa(ficheiros[0].name, E.tipo(ficheiros[0].name)) : null, i0 = i || (m === 'coro' ? 'voz' : sugere.i || (g && g.i !== 'geral' ? g.i : M.le('estado/estudio', {})['musica-estudio-v1']?.course) || 'geral');
  M.folha(um ? 'Juntar à estante' : `Juntar ${ficheiros.length} ficheiros`, `<form class="form">${um ? `<label>Título<input name="t" required value="${esc(sugere.t || g.t)}" autofocus></label><label>Autor<input name="a" value="${esc(sugere.a || g.a)}"></label>` : ''}<div class="par"><label>Instrumento<select name="i">${opcoesI(i0)}</select></label><label>Grupo ou grau<input name="g" placeholder="3.º grau" value=""></label></div><button class="bt cheio">Guardar</button></form>`, (x, fecha) => {
    $('form', x).onsubmit = async ev => { ev.preventDefault(); const f = M.campos(ev.target), bt = $('button', x); bt.disabled = true; bt.textContent = 'A guardar…';
      try { const gr = f.g.trim() || 'Juntas por mim', r = await E.junta(ficheiros); if (!r.novos.length) throw {pt: 'Não encontrei partituras aí dentro.'};
        for (const id of r.novos) { const n = E.item(id); E.renomeia(id, um ? [f.t.trim(), f.a.trim(), f.i, null, gr] : [n?.t || null, null, f.i, null, gr]); }
        fecha(); est[m].ab.add(f.i + '|' + gr); M.avisa(um ? 'Está na estante.' : `${r.novos.length} ficheiros na estante.`);
        E.nuvem().then(n => n?.sobe && E.leva(r.novos)).catch(() => {});      /* se houver nuvem, segue já para os outros aparelhos */
        if (um) M.ir(vai(m, r.novos[0])); else M.rota(); }
      catch (e) { bt.disabled = false; bt.textContent = 'Guardar'; M.avisa(e?.pt || 'Não consegui guardar. O aparelho pode estar sem espaço.'); } }; });
}

/* ---------- procurar: primeiro nas tuas, depois na Mutopia, depois lá fora ---------- */
const COMO = CLAUDE ? 'Dentro do Claude não posso mostrar outros sites, por isso abrem no browser. Traz depois o PDF com «Juntar ficheiros».' : 'O IMSLP pede às vezes que mostres que és uma pessoa: carrega tu na verificação. Quando descarregares o PDF, larga-o em cima desta página.';
async function resultados(L, m, q, vivo) {
  const s = est[m], l = E.procura(q, visiveis(m)), pdf = junta(l.filter(x => x.k !== 'som')), so = l.filter(x => x.k === 'som'), M0 = 40;
  const fora = `<section class="cartao"><h2>Procurar «${esc(q)}» noutros sítios</h2><div class="acoes">${CLAUDE ? `<a class="bt" href="https://imslp.org/index.php?title=Special:Search&search=${encodeURIComponent(q)}" target="_blank" rel="noopener">IMSLP ${ic('fora')}</a>` : `<a class="bt cheio" href="${vai(m, 'imslp~' + cod(q))}">IMSLP, aqui dentro</a>`}${m === 'coro' ? `<a class="bt" href="https://www.cpdl.org/wiki/index.php?search=${encodeURIComponent(q)}" target="_blank" rel="noopener">CPDL, música coral ${ic('fora')}</a>` : `<a class="bt" href="https://www.flutetunes.com/" data-ft target="_blank" rel="noopener">FluteTunes ${ic('fora')}</a>`}</div><p class="nota">${COMO}${m === 'coro' ? '' : ' A FluteTunes não deixa mostrar as páginas dela dentro de outra, por isso abre à parte; as palavras vão copiadas, é só colar na procura.'}</p></section>`;
  const bloco = (mu, falta) => { L.innerHTML = `<section class="cartao"><h2>Nas tuas <small>${pdf.length + (so.length ? 1 : 0) ? pdf.length + so.length : ''}</small></h2>${pdf.length || so.length ? `<ul class="e-ls">${ordena(pdf).slice(0, M0).map(p => linha(m, p)).join('')}${so.slice(0, 12).map(x => `<li><a class="e-t" href="${vai(m, x.id)}"><b>${esc(x.t)}</b><small>${esc([x.a, x.n].filter(Boolean).join(' · '))}</small></a><span class="e-o">${ic('som')}</span></li>`).join('')}</ul>${pdf.length > M0 ? `<p class="nota">E mais ${pdf.length - M0}. Escreve mais uma palavra para afinar.</p>` : ''}` : '<p>Não tens nenhuma com essas palavras.</p>'}</section>
    <section class="cartao"><h2>Mutopia <small>${mu ? mu.length || '' : ''}</small></h2>${mu ? mu.length ? `<ul class="e-ls">${mu.slice(0, 30).map(p => `<li><a class="e-t" ${CLAUDE ? `href="${SITIO}${vai('instrumentos', 'mu~' + cod(p[0]))}" target="_blank" rel="noopener"` : `href="${vai(m, 'mu~' + cod(p[0]))}"`}><b>${esc(p[1])}</b><small>${esc([muAutor(p), p[2], [...p[3]].map(k => NI[LETRA[k]] || '').filter(Boolean).join(', '), LIC[p[5]]].filter(Boolean).join(' · '))}</small></a><span class="e-o">${ic(CLAUDE ? 'fora' : 'folha')}</span></li>`).join('')}</ul>${mu.length > 30 ? `<p class="nota">E mais ${mu.length - 30}.</p>` : ''}${CLAUDE ? '<p class="nota">Abrem no Mundos do browser, com o mesmo leitor.</p>' : ''}` : '<p>Nada na Mutopia com essas palavras.</p>' : falta ? '<p>Não consegui carregar o índice.</p>' : '<p class="pensa">A procurar…</p>'}</section>${fora}`; };
  if (M.mutopia) bloco(procuraMu(q, s.i || (m === 'coro' ? 'voz' : ''))); else { bloco(null); const x = await mutopia(); if (!vivo()) return; bloco(x && procuraMu(q, s.i || (m === 'coro' ? 'voz' : '')), !x); }
  const ft = $('[data-ft]', L); if (ft) ft.onclick = () => { navigator.clipboard?.writeText(q).catch(() => {}); };
}

/* ---------- abrir uma partitura da estante ---------- */
function ler(el, m, it) {
  const meu = E.meu(it.id), fam = it.k === 'som' ? [] : (junta(E.lista().filter(x => x.i === it.i && x.g === it.g && x.a === it.a && x.t === it.t && x.k === it.k))[0] || []), sons = it.k === 'som' ? E.irmaosSom(it) : sonsDe([it, ...fam]), h = vai(m, it.id);
  const nome = it.k === 'som' ? it.n ? `${it.a || it.g}, ${it.n.toLowerCase()}` : it.t : it.t;
  M.marca(m, it.t, h);
  if (it.k === 'outro') return outro(el, m, it);
  M.leitor(el, {id: it.id, tipo: it.k, titulo: nome, sub: [it.a, it.v, it.n].filter(Boolean).join(' · ') || NI[it.i], volta: vai(m), pagina: meu.p, bpm: meu.b, cred: it.cred,
    sons: sons.map(x => ({id: x.id, t: x.t, abre: () => E.abre(x.id)})), outras: fam.length > 1 ? fam.map((x, i) => ({t: x.v || `Edição ${i + 1}`, h: vai(m, x.id), a: x.id === it.id})) : null,
    abre: () => E.abre(it.id), aoMudar: (p, n) => { E.poeMeu(it.id, {p, n, q: Date.now()}); M.marca(m, n > 1 && p > 1 ? `${it.t}, p. ${p}` : it.t, h); }, aoBpm: b => E.poeMeu(it.id, {b}),
    longe: `«${it.t}» está na pasta do teu computador e ainda não foi levada para os outros aparelhos.`,
    aoFalhar: (x, e) => { const toque = matchMedia('(pointer:coarse)').matches; x.innerHTML = e?.code === 'longe' ? (toque ? `<button class="bt cheio" data-pede>Pedir ao computador</button>` : `<button class="bt cheio" data-pasta>${ic('pasta')} Escolher a pasta</button>`) + `<a class="bt" href="${vai(m)}">Voltar às partituras</a>` : `<button class="bt" data-de>Tentar outra vez</button>`;
      x.onclick = async ev => { const d = ev.target.closest('button')?.dataset; if (!d) return; if ('pede' in d) { E.pede(it.id); M.avisa('Pedida. Segue para aqui quando abrires as Partituras no computador.'); } else if ('de' in d) M.rota(); else { try { const r = E.podePasta() ? await E.retoma(true) : null; if (!r?.total) await (E.podePasta() ? E.ligaPasta() : escolhePasta()); } catch {} M.rota(); } }; },
    menu: () => menuDe(m, it)});
}
const menuDe = (m, it) => { const fav = E.meu(it.id).e, onde = E.onde(it.id), nv = E.naNuvem(it.id); return [
  [fav ? 'Tirar das favoritas' : 'Marcar como favorita', () => { E.poeMeu(it.id, {e: fav ? undefined : 1}); M.avisa(fav ? 'Tirada das favoritas.' : 'Nas favoritas.'); }],
  onde === 'aparelho' ? ['Tirar a cópia deste aparelho', () => E.largaAqui(it.id).then(() => M.avisa('Cópia tirada deste aparelho.'))] : ['Guardar neste aparelho, para tocar sem rede', () => E.guardaAqui(it.id).then(() => M.avisa('Guardada neste aparelho.'), () => M.avisa('Não consegui guardar aqui.'))],
  ...(nv || !temNuvem ? [] : [['Levar para os outros aparelhos', () => leva([it.id])]]),
  ['Mudar título, autor ou instrumento', () => muda(m, it)],
  ['Descarregar ou abrir noutra aplicação', () => tiraCa(it)],
  it.o === 'j' ? ['Apagar da estante', () => M.avisa(`Apagar «${it.t}»?`, 'Apagar', () => E.tira(it.id).then(() => M.ir(vai(m))))] : ['Esconder da lista', () => { E.poeMeu(it.id, {x: 1}); M.ir(vai(m)); M.avisa('Escondida.', 'Desfazer', () => { E.poeMeu(it.id, {x: undefined}); M.rota(); }); }]
]; };
function muda(m, it) {
  M.folha('Mudar esta partitura', `<form class="form"><label>Título<input name="t" required value="${esc(it.t)}" autofocus></label><label>Autor<input name="a" value="${esc(it.a)}"></label><div class="par"><label>Instrumento<select name="i">${opcoesI(it.i)}</select></label><label>Grupo ou grau<input name="g" value="${esc(it.g)}"></label></div><button class="bt cheio">Guardar</button></form>`, (x, fecha) => { $('form', x).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target), a = (M.le('estado/estante-nomes', {})[it.id] || []).slice(); while (a.length < 5) a.push(null); a[0] = f.t.trim(); a[1] = f.a.trim(); a[2] = f.i; a[4] = f.g.trim() || 'Outras'; E.renomeia(it.id, a); fecha(); M.rota(); }; });
}
async function tiraCa(it) {
  try { const b = await E.abre(it.id), d = await M.usa('downloads'); if (d?.save) { await d.save({filename: it.nome, data: b}); return; }
    const f = new File([b], it.nome, {type: b.type}); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [f]})) return void await navigator.share({files: [f], title: it.t});
    const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = it.nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
  catch (e) { if (e?.name !== 'AbortError' && e?.code !== 'declined') M.avisa(e?.pt || 'Não consegui tirar o ficheiro daqui.'); }
}
function outro(el, m, it) {
  const r = M.ecraCheio(el, barra(m, it.t, it.a || NI[it.i], '') + `<div class="l-c"><div class="l-n"><h2>${esc(it.t)}</h2><p>Este ficheiro (${esc(it.nome.split('.').pop().toUpperCase())}) abre noutra aplicação.</p><div class="acoes"><button class="bt cheio" data-d>Descarregar</button></div></div></div></section>`); $('[data-d]', r).onclick = () => tiraCa(it);
}

/* ---------- partituras da Mutopia, dentro do leitor ---------- */
async function mutopiaPeca(el, m, cam) {
  el.innerHTML = '<p class="nota">A abrir…</p>'; const x = await mutopia(); if (!el.isConnected) return; const p = x?.pecas.find(k => k[0] === cam);
  if (!p) { el.innerHTML = `<div class="cartao"><h2>Não encontrei essa partitura</h2><a class="lig" href="${vai(m)}">Voltar às partituras ${ic('seta')}</a></div>`; return; }
  const u = muUrl(p), h = vai(m, 'mu~' + cod(cam)), a = muAutor(p), i = LETRA[p[3][0]] || 'geral', cred = `Mutopia Project · edição de ${p[7] || 'voluntários'} · ${LIC[p[5]]}`; let partes = null; const n = est.parte?.c === cam ? est.parte.n : 0;
  const traz = async () => { const r = await fetch(u); if (!r.ok) throw {code: 'http', http: r.status, pt: r.status === 404 ? 'A Mutopia já não tem este ficheiro.' : 'A Mutopia não respondeu.'}; return r.blob(); };
  if (p[6]) { try { partes = (await E.abreZip(await traz())).filter(z => /\.pdf$/i.test(z.nome)); } catch (e) { partes = null; console.warn('mutopia', e); } if (!el.isConnected) return; }
  const so = z => z.nome.split('/').pop().replace(/-?a4\.pdf$/i, '').replace(/[-_]+/g, ' ').trim() || 'Partitura', actual = partes?.[Math.min(n, partes.length - 1)];
  M.marca(m, p[1], h);
  M.leitor(el, {id: 'mu', tipo: 'pdf', titulo: p[1], sub: [a, p[2]].filter(Boolean).join(' · '), volta: vai(m), cred, sons: [], abre: () => actual ? actual.abre() : traz(),
    outras: partes?.length > 1 ? partes.map((z, k) => ({t: so(z), h: '#', a: z === actual, n: k})) : null,
    aoFalhar: x => { x.innerHTML = `<a class="bt cheio" href="${esc(u)}" target="_blank" rel="noopener">Abrir na Mutopia ${ic('fora')}</a><a class="bt" href="${vai(m)}">Voltar</a>`; },
    menu: () => [['Guardar na minha estante', async () => { try { const b = actual ? await actual.abre() : await traz(), nome = (actual ? actual.nome : u).split('/').pop(), r = await E.junta([new File([b], nome, {type: 'application/pdf'})], {pasta: 'Mutopia'}); E.renomeia(r.novos[0], [p[1], a, i, null, 'Mutopia', actual && partes.length > 1 ? so(actual) : null, cred]); M.avisa('Está na estante.'); E.nuvem().then(k => k?.sobe && E.leva(r.novos)).catch(() => {}); M.ir(vai(m, r.novos[0])); } catch (e) { M.avisa(e?.pt || 'Não consegui guardar.'); } }],
      ['Abrir na Mutopia', () => open(u, '_blank', 'noopener')]]});
  const o = $('.l-o', el); if (o) o.onclick = e => { const b = e.target.closest('a'); if (!b) return; e.preventDefault(); est.parte = {c: cam, n: $$('a', o).indexOf(b)}; M.rota(); };
}

/* ---------- outros sites, dentro de uma moldura com o cabeçalho do Mundos ---------- */
/* só estes endereços: a página nunca mostra dentro dela um sítio qualquer */
const TRAZ = matchMedia('(pointer:coarse)').matches ? 'Descarrega o PDF e traz-o para a estante no botão «PDF».' : 'Descarrega o PDF e larga-o em cima do cabeçalho, ou usa «Juntar o PDF».';
const DEIXA = ['imslp.org', 'www.cpdl.org', 'conservatorio-viseu.org', 'www.emcn.edu.pt', 'conservatoriodebraga.pt', 'www.conservatorioescoladasartes.com'];
const deixa = u => { try { const x = new URL(u); return x.protocol === 'https:' && DEIXA.includes(x.hostname) ? x.href : ''; } catch { return ''; } };
const barra = (m, t, s, fim) => `<section class="quadro" aria-label="${esc(t)}"><header class="l-b"><a class="ic" data-volta href="${vai(m)}" aria-label="Voltar" title="Voltar">${ic('esq')}</a><div class="l-t"><b>${esc(t)}</b><small>${esc(s)}</small></div><div class="l-f">${fim}</div></header>`;
function quadro(el, m, u, t, nota) {
  const ok = deixa(u); if (!ok) { el.innerHTML = `<div class="cartao"><h2>Esse endereço não abre aqui dentro</h2><a class="lig" href="${vai(m)}">Voltar às partituras ${ic('seta')}</a></div>`; return; }
  const r = M.ecraCheio(el, barra(m, t, new URL(ok).hostname, `<button class="bt" data-j aria-label="Juntar o PDF">${ic('mais')} <span>Juntar o</span> PDF</button><a class="bt" href="${esc(ok)}" target="_blank" rel="noopener" aria-label="Abrir à parte"><span>Abrir à parte</span> ${ic('fora')}</a>`) + `${nota ? `<p class="q-n"><span>${nota}</span><button data-x aria-label="Fechar aviso">${ic('x')}</button></p>` : ''}<iframe src="${esc(ok)}" title="${esc(t)}" referrerpolicy="no-referrer-when-downgrade" allow="fullscreen"></iframe><input type="file" hidden multiple accept=".pdf,.zip"></section>`);
  ouveLargar(m, () => est[m].i);
  const f = $('input', r); $('[data-j]', r).onclick = () => f.click(); f.onchange = () => { recebe([...f.files], m, est[m].i); f.value = ''; }; const x = $('[data-x]', r); if (x) x.onclick = () => x.parentElement.remove();
}
/* ligações do estúdio e dos outros separadores que podem ficar cá dentro; devolve a rota, ou '' */
M.porDentro = (u, m = 'instrumentos') => {
  if (CLAUDE || M.podeQuadro === false) return ''; let x; try { x = new URL(u); } catch { return ''; }
  if (x.hostname === 'www.mutopiaproject.org') { const p = x.pathname.match(/^\/ftp\/(.+)\/[^/]+-a4\.pdf$/), q = x.searchParams.get('searchingfor'); return p ? vai(m, 'mu~' + cod(decodeURIComponent(p[1]))) : q ? vai(m, 'q~' + cod(q)) : ''; }
  if (!deixa(u)) return ''; if (/\.pdf($|[?#])/i.test(u) && navigator.pdfViewerEnabled === false) return ''; return vai(m, 'web~' + cod(u));
};

/* ---------- a porta de entrada ---------- */
M.vistaEstante = (el, m, id) => {
  const [k, ...r] = (id || '').split('~'), arg = (() => { try { return decodeURIComponent(r.join('~')); } catch { return ''; } })();
  if (k === 'chegou') { el.innerHTML = '<p class="nota">A guardar…</p>'; E.chegados().then(n => { if (n.length) M.avisa(n.length === 1 ? 'Está na estante.' : `${n.length} ficheiros na estante.`); M.ir(vai(m, n.length === 1 ? n[0] : '')); if (n.length) E.nuvem().then(x => x?.sobe && E.leva(n)).catch(() => {}); }); return; }
  if (k === 'de') { est[m].i = NI[arg] ? arg : ''; est[m].q = ''; est[m].y = 0; history.replaceState(null, '', vai(m)); return estante(el, m); }
  if (k === 'q') { est[m].q = arg; est[m].y = 0; history.replaceState(null, '', vai(m)); return estante(el, m); }
  if (k === 'mu') return mutopiaPeca(el, m, arg);
  if (k === 'imslp') { est[m].q = arg; return quadro(el, m, 'https://imslp.org/' + (arg ? 'index.php?title=Special:Search&search=' + encodeURIComponent(arg) : 'wiki/Main_Page'), arg ? `IMSLP: ${arg}` : 'IMSLP', 'Se o IMSLP pedir para mostrares que és uma pessoa, carrega tu na verificação. ' + TRAZ); }
  if (k === 'web') return quadro(el, m, arg, /imslp/.test(arg) ? 'IMSLP' : /\.pdf/i.test(arg) ? 'Documento' : 'Página', /imslp/.test(arg) ? 'Se o IMSLP pedir para mostrares que és uma pessoa, carrega tu na verificação.' : '');
  if (!id) return estante(el, m);
  const it = E.item(id); if (it) return ler(el, m, it);
  /* a lista ainda pode estar a chegar */
  el.innerHTML = '<p class="nota">A procurar essa partitura…</p>'; let feito = false; const tenta = fim => { if (feito || !el.isConnected) return; if (E.item(id)) { feito = true; M.rota(); } else if (fim) { feito = true; el.innerHTML = `<div class="cartao"><h2>Essa partitura não está na estante</h2><p>Pode ter sido apagada, ou ainda não chegou a este aparelho.</p><a class="lig" href="${vai(m)}">Ver todas ${ic('seta')}</a></div>`; } };
  M.quando('estado/estante', () => tenta(false)); M.quando('~sinc', () => tenta(M.sinc === 'sim')); if (M.sinc === 'sim' || M.sinc === 'local') tenta(true); else setTimeout(() => tenta(true), 9000);
};
/* as tuas, para mostrar noutros separadores: por instrumento e, se quiseres, por grau */
M.estanteDe = (m, i, n, max = 8) => { const l = junta(visiveis(m).filter(x => x.k === 'pdf' && x.i === i && (!n || x.n === n))); return {total: l.length, html: ordena(l).slice(0, max).map(p => linha(m, p)).join('')}; };
M.ultimasDe = (m, i, max = 3) => visiveis(m).filter(x => x.i === i && E.meu(x.id).q && x.k === 'pdf').sort((a, b) => E.meu(b.id).q - E.meu(a.id).q).slice(0, max).map(x => ({t: x.t, a: x.a, p: E.meu(x.id).p, n: E.meu(x.id).n, h: vai(m, x.id)}));
M.indice.push({t: 'Partituras', s: 'Os teus materiais, Mutopia, IMSLP', h: '#instrumentos-estante', m: 'instrumentos'});
})();
