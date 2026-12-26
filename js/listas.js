/* listas.js — as listas todas numa página (#listas), a janela «Nova lista», e trazer ou levar uma lista num ficheiro.
   As listas em si são dossiers (dossiers.js); a partilha com outras pessoas está em partilha.js, e a procura com capas em catalogo.js. */
(() => {
const M = window.M, D = M.dossiers, {$, $$, esc, ic} = M, CLAUDE = !!window.claude?.use;
const TIPOS = [['cinema', 'Filmes e séries'], ['leitura', 'Livros'], ['viagem', 'Música'], ['listas', 'Outra coisa']], COR = {c: '#1d4fa3', t: '#fff', p: '#edf3fc', n: '#0d1b36', a: '#1d4fa3'};
/* capas só dos dois catálogos que o Mundos usa: uma lista partilhada não pode trazer imagens de outro sítio, que ficaria a saber quem a abre */
M.capaBoa = u => typeof u === 'string' && u.length < 600 && /^https:\/\/((?:upload|thumb)\.wikimedia\.org|covers\.openlibrary\.org)\/[^\s"'<>]+$/.test(u);
M.capa = u => !CLAUDE && M.capaBoa(u) ? `<img class="capa" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '';

/* ---------- a página ---------- */
M.vistaListas = el => {
  const {v, id} = M.parte(); el.innerHTML = `<section class="pagina" style="${M.cores(COR)}"></section>`; const c = el.firstChild;
  if (v === 'geral' && id) return M.vistaDossiers(c, 'listas', id);
  if (v === 'juntar' && M.partilhas) return M.partilhas.juntar(c, id);
  const pinta = () => { const l = D.todos().filter(d => !D.mundos[d.m].palco), vivas = l.filter(d => !d.arq), arq = l.filter(d => d.arq);
    c.innerHTML = `<header class="pg-t"><h1>Listas</h1><div class="acoes" style="margin:0"><button class="bt cheio" data-nova>${ic('mais')} Nova lista</button>${M.partilhas ? '<button class="bt" data-conv>Tenho um convite</button>' : ''}</div></header>
    ${vivas.length ? '' : '<section class="cartao cor"><h2>Uma lista para cada ocasião</h2><p>Filmes para o Inverno, livros para as férias, presentes de Natal: faz as que quiseres. O mesmo filme pode estar em várias.</p></section>'}
    ${TIPOS.map(([m, n]) => { const x = vivas.filter(d => d.m === m); return x.length ? `<section><h2 class="e-h">${n}</h2><ul class="d-g">${x.map(D.cartao).join('')}</ul></section>` : ''; }).join('')}
    ${arq.length ? `<details class="cartao"><summary>Arquivadas <small>${arq.length}</small></summary><ul class="d-g" style="margin-top:10px">${arq.map(D.cartao).join('')}</ul></details>` : ''}
    <p class="nota">${CLAUDE ? 'Aqui dentro as listas são só tuas. Para as partilhares com outras pessoas, leva-as num ficheiro («⋯», «Guardar num ficheiro») para o Mundos do browser.' : 'Os filmes por ver e os livros por ler continuam em <a href="#cinema-lista">Cinema</a> e em <a href="#leitura-fila">Leitura</a>.'}</p>`; };
  pinta(); M.quando('itens/dossier-', pinta);
  c.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('nova' in b.dataset) M.novaLista(); else if ('conv' in b.dataset) comConvite(); else if (b.dataset.op) D.opcoes(D.le(b.dataset.op)); };
};
const comConvite = () => M.folha('Entrar numa lista partilhada', '<form class="form"><label>Cola aqui o convite que te mandaram<input name="c" required autocomplete="off" placeholder="https://…#listas-juntar-…" autofocus></label><button class="bt cheio">Continuar</button></form>', (el, fecha) => { $('form', el).onsubmit = e => { e.preventDefault(); const t = M.campos(e.target).c; if (!M.partilhas.leConvite(t)) return M.avisa('Isso não é um convite do Mundos, ou veio cortado.'); fecha(); M.ir('listas-juntar-' + (t.match(/listas-juntar-([\w-]+)/) || [, t.trim()])[1]); }; });

/* ---------- nova lista ---------- */
/* m: de que tipo; l: coisas que já vão lá dentro */
M.novaLista = (m, l = []) => {
  const P = M.partilhas, sv = P?.servicos() || [], pre = sv.length && M.lig.listasEm() || '';
  M.folha('Nova lista', `<form class="form">${m ? '' : `<label>De quê<select name="m">${TIPOS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>`}<label>Nome<input name="nome" required maxlength="80" placeholder="${esc(D.mundos[m || 'cinema'].ex)}" autofocus></label>
    ${sv.length ? `<fieldset><legend>Onde fica</legend>${[{f: '', nome: 'Com os meus dados', diz: 'Só tua. Podes partilhá-la mais tarde.'}, ...sv].map(s => `<label class="sv-o"><input type="radio" name="f" value="${s.f}" ${s.f === pre ? 'checked' : ''}>${M.lig.marca(s.f || 'resto')}<span><b>${s.nome}</b><small>${esc(s.diz)}${s.f && s.f !== 'github' && !s.ja ? ' Pede-te para entrar, só desta vez.' : ''}</small></span></label>`).join('')}</fieldset>` : ''}
    ${l.length ? '' : `<details><summary>Trazer de um ficheiro que já tenhas</summary><label>Texto com uma coisa por linha, CSV (também o do Letterboxd e o do Goodreads) ou uma lista do Mundos<input type="file" name="fi" accept=".txt,.csv,.json,.md,text/plain,text/csv,application/json"></label></details>`}<button class="bt cheio">Criar</button></form>${P && !l.length ? '<p class="nota">Convidaram-te para uma lista? <button class="lig" data-conv>Usar o convite</button></p>' : ''}`, (el, fecha) => {
    const fm = $('form', el), s = fm.elements.m; if (s) s.onchange = () => { fm.nome.placeholder = D.mundos[s.value].ex; }; const cv = $('[data-conv]', el); if (cv) cv.onclick = () => { fecha(); comConvite(); };
    fm.onsubmit = async e => { e.preventDefault(); const f = M.campos(fm), mm = m || f.m, fi = fm.fi?.files?.[0]; let de = l, nota = '';
      if (fi) try { if (fi.size > 4e6) throw 0; const x = D.leFicheiro(await fi.text(), fi.name, D.mundos[mm].tipo); de = x.l; nota = x.nota || ''; if (!de.length) throw 0; } catch { return M.avisa('Não encontrei nenhuma lista nesse ficheiro.'); }
      const id = D.cria(mm, {nome: f.nome.trim(), nota}); if (de.length) D.mete(id, de); fecha(); if (f.f) M.aoChegar = () => P.poeEm(id, f.f); /* só depois de a página mudar, que ao mudar fecha as folhas */ M.ir(D.rota(id)); if (de.length) M.avisa(`Lista criada, com ${de.length} ${de.length === 1 ? 'entrada' : 'entradas'}.`); }; });
};
/* pôr uma coisa da biblioteca numa lista, como numa playlist */
M.poeNumaLista = (m, id) => {
  const x = M.le('itens/' + id), tipo = D.mundos[m].tipo, l = D.todos(m).filter(d => !d.arq), tem = d => d.l.some(y => D.ficha0(y) === id), c = {n: x.nome, s: x.nota || x.autor || '', ...(x.capa ? {capa: x.capa} : {}), ...(x.serie ? {serie: 1} : {})}; if (!l.length) return M.novaLista(m, [c]);
  M.folha('Pôr numa lista', `<div class="menu">${l.map(d => `<button data-d="${esc(d.id)}" ${tem(d) ? 'disabled' : ''}><span>${esc(d.nome)}</span><small>${tem(d) ? 'já lá está' : d.l.length}</small></button>`).join('')}<button data-nova>${ic('mais')} Nova lista</button></div>`, (el, fecha) => { el.onclick = e => { const b = e.target.closest('button'); if (!b) return; fecha(); if (!b.dataset.d) return M.novaLista(m, [c]); D.junta(b.dataset.d, [{de: tipo, id}]); M.avisa('Está na lista.', 'Abrir', () => M.ir(D.rota(b.dataset.d))); }; });
};
/* as listas à mão no cimo de «A minha lista» e de «A seguir» */
M.fitaListas = m => { const l = D.todos(m).filter(d => !d.arq); return `<nav class="chips" aria-label="As tuas listas">${l.slice(0, 12).map(d => `<a href="${D.rota(d.id)}">${d.fich ? ic('pessoas') : ''}${esc(d.nome)} <small>${d.l.length}</small></a>`).join('')}<button data-nl="${m}">${ic('mais')} Nova lista</button></nav>`; };
document.addEventListener('click', e => { const b = e.target.closest?.('[data-nl],[data-pl]'); if (!b) return; if (b.dataset.nl) M.novaLista(b.dataset.nl); else M.poeNumaLista(...b.dataset.pl.split('|')); });

/* ---------- ficheiros ---------- */
const csv = t => { const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',', r = [[]]; let c = '', a = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (a) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else a = false; } else c += x; } else if (x === '"') a = true; else if (x === sep) { r.at(-1).push(c); c = ''; } else if (x === '\n') { r.at(-1).push(c); c = ''; r.push([]); } else if (x !== '\r') c += x; } r.at(-1).push(c); return r.filter(x => x.some(y => y.trim())); };
D.leFicheiro = (t, nome, tipo) => {
  t = t.replace(/^\ufeff/, ''); const corta = x => ({...x, n: String(x.n || '').trim().slice(0, 300), s: String(x.s || '').trim().slice(0, 300)});
  if (/\.json$/i.test(nome)) { const o = JSON.parse(t); if (o?.mundos !== 'lista') throw 0; const l = Object.values(o.r).map(x => x[1]).filter(Boolean).sort((a, b) => (a.o || 0) - (b.o || 0)).map(x => corta({n: x.n, s: x.s, ...(/^https?:\/\//.test(x.u || '') ? {u: String(x.u)} : {}), ...(M.capaBoa(x.capa) ? {capa: x.capa} : {}), ...(x.nota ? {nota: String(x.nota).slice(0, 2000)} : {}), ...(x.serie ? {serie: 1} : {}), ...(x.ok && tipo === 'coisa' ? {ok: 1} : {})})).filter(x => x.n); return {l, nota: String(o.nota || '').slice(0, 2000)}; }
  if (/\.csv$/i.test(nome)) { const r = csv(t), h = r[0].map(x => M.estante.sem(x).trim()), i = re => h.findIndex(x => re.test(x)), n = i(/^(name|title|titulo|nome|filme|livro)$/), a = i(/^(author|autor|director|realizador)$/), y = i(/^(year|ano|original publication year)$/); return {l: (n < 0 ? r : r.slice(1)).map(x => corta(n < 0 ? {n: x[0], s: x.slice(1, 3).filter(Boolean).join(', ')} : {n: x[n], s: [x[a], tipo === 'filme' || a < 0 ? x[y] : ''].filter(Boolean).join(', ')})).filter(x => x.n)}; }
  return {l: D.linhas(t.replace(/^\s*(?:[-*•]|\d+[.)])\s+(\[[ x]\]\s*)?/gim, ''), tipo).map(corta)};
};
/* o mesmo formato do ficheiro partilhado, para uma lista poder ir de um Mundos para outro */
M.guardaLista = d => { const r = {}; d.l.forEach((x, i) => { const y = D.solta(x); r[x.k] = [1, {n: y.t || y.n, s: y.s || '', u: y.u || '', capa: y.capa || '', nota: y.nota || '', serie: y.serie ? 1 : 0, ok: y.ok ? 1 : 0, o: i + 1}]; }); return M.guardaFicheiro(d.nome.replace(/[\\/:*?"<>|]/g, '-') + '.mundos.json', JSON.stringify({mundos: 'lista', nome: d.nome, m: d.m, nota: d.nota || '', hm: 1, r}, null, 1)); };
})();
