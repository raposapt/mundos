/* sugestoes.js — o que está com mais procura em filmes, séries e livros, e o que se parece com o que já tens.
   No site vem tudo de catálogos abertos, sem conta nem chave: os filmes e as séries são os artigos mais lidos da Wikipédia inglesa num dia,
   com o título português da Wikidata; os livros, os mais procurados da semana na Open Library que têm edição em português.
   A lista é igual para toda a gente e renova-se uma vez por dia; não segue nada teu no pedido.
   Dentro do Claude a página não chega a esses sítios: é o Claude que procura na Web, no máximo uma vez por semana, e fica em estado/sugestoes. */
(() => {
const M = window.M, L = M.lig, C = M.catalogo, {$, $$, esc, ic} = M, DIA = 864e5, enc = encodeURIComponent;
const DENTRO = !!window.claude?.use, sem = s => M.estante.sem(String(s || '')).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const T = {
  filme: {m: 'cinema', aut: 'nota', oq: 'filmes e séries', lista: '#cinema-lista', onde: x => [`https://www.justwatch.com/pt/busca?q=${enc(x.n)}`, 'Onde dá'],
    de: 'Os filmes e as séries mais lidos na Wikipédia, com dados da <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>.'},
  livro: {m: 'leitura', aut: 'autor', oq: 'livros', lista: '#leitura-fila', onde: x => [`https://www.wook.pt/pesquisa?keyword=${enc(x.n)}`, 'Na Wook'],
    de: 'Os livros mais procurados da semana na <a href="https://openlibrary.org/" target="_blank" rel="noopener">Open Library</a>, com edição em português.'}
};

/* ---------- no site: os catálogos ---------- */
const json = async (u, quem) => { const r = await L.busca(u, {prazo: 20000}, 'catálogo'), x = await r.json().catch(() => null); if (!r.ok || !x) throw L.falha('unavailable', `A ${quem} não respondeu. Tenta daqui a pouco.`, {estado: r.status}); return x; };
/* a descrição curta da Wikipédia inglesa diz o que é: «2026 film by Robert Eggers», «British spy thriller TV series (2022–present)» */
const NAO = /\b(actor|actress|filmmaker|director|producer|screenwriter|critic|composer|company|studio|channel|network|festival|awards?|character|soundtrack|franchise|trilogy|films|film series|season|episodes?|comics?|video game)\b/i;
const oQueE = (t, d) => {
  if (!d || NAO.test(d) || /^List of |filmography|\(franchise\)|\bseason \d/i.test(t)) return null;
  const serie = /\b(television|tv|web|drama|anime|streaming)\b.*\bseries\b|\bminiseries\b|\bsitcom\b|\btelenovela\b/i.test(d); if (!serie && !/\bfilm\b/i.test(d)) return null;
  const quem = serie ? '' : (d.match(/\bby ([^,()]+)$/) || [])[1] || '', ano = (d.match(/\b(?:19|20)\d\d\b/) || t.match(/\b(?:19|20)\d\d\b(?=[^()]*\)$)/) || [])[0] || '';
  return {quem: quem.replace(/ and /g, ' e '), ano, ...(serie ? {serie: 1} : {}), ...(/\bupcoming\b/i.test(d) ? {breve: 1} : {})};
};
async function ecra() {
  let top; for (let n = 1; n < 4 && !top; n++) try { top = (await json(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${new Date(Date.now() - n * DIA).toISOString().slice(0, 10).replace(/-/g, '/')}`, 'Wikipédia')).items[0].articles; } catch (e) { if (n === 3 || e?.estado !== 404) throw e; }   /* o dia de ontem só fica pronto a meio da manhã */
  const nomes = top.map(a => a.article.replace(/_/g, ' ')).filter(a => a !== 'Main Page' && !/^(Special|Wikipedia|Portal|File|Help|Template|Category|User|Talk):/.test(a)), lotes = [], pag = {}; let erro;
  for (let i = 0; i < nomes.length; i += 50) lotes.push(nomes.slice(i, i + 50)); const total = lotes.length; let bons = 0;
  await Promise.all([0, 1, 2].map(async () => { for (let l; l = lotes.shift();) try { const q = (await C.wiki('en.wikipedia.org', {action: 'query', redirects: '1', prop: 'pageprops|pageimages', ppprop: 'wikibase_item|wikibase-shortdesc', piprop: 'thumbnail', pithumbsize: '250', pilicense: 'any', pilimit: '50', titles: l.join('|')})).query || {}; bons++; for (const p of q.pages || []) pag[p.title] = p; for (const r of q.redirects || []) if (pag[r.to]) pag[r.from] = pag[r.to]; } catch (e) { erro = e; } }));
  if (bons < total / 2) throw erro;
  const vistos = new Set(), conta = {}, l = [];
  for (const n of nomes) { const p = pag[n], pp = p?.pageprops || {}, q = pp.wikibase_item, e = oQueE(p?.title || '', pp['wikibase-shortdesc']); if (!e || !q || vistos.has(q)) continue; vistos.add(q); l.push({q, ...e, capa: p.thumbnail?.source.split('?')[0]}); }
  /* só fica o que tem nome em português: é também o que separa o que corre mundo do que só se vê num país. As séries passam cá quase sempre com o nome de origem */
  const pt = {}; for (let i = 0; i < Math.min(l.length, 200); i += 50) Object.assign(pt, (await C.wiki('www.wikidata.org', {action: 'wbgetentities', props: 'labels', languages: 'pt|en', ids: l.slice(i, i + 50).map(x => x.q).join('|')})).entities);
  return l.map(x => ({...x, n: (pt[x.q]?.labels?.pt || x.serie && pt[x.q]?.labels?.en)?.value?.replace(/ \((?:filme|série|minissérie|telenovela)[^()]*\)$/i, '')})).filter(x => x.n && (!x.quem || (conta[x.quem] = (conta[x.quem] || 0) + 1) <= 2))   /* a morte de um realizador enche o dia com os filmes dele */
    .map(({n, quem, ano, serie, breve, capa}) => ({n, s: [quem, ano].filter(Boolean).join(', '), ...(serie ? {serie: 1} : {}), ...(breve ? {breve: 1} : {}), ...(M.capaBoa(capa) ? {capa} : {})}));
}
async function estantes() {
  const t = (await json('https://openlibrary.org/trending/weekly.json?limit=60', 'Open Library')).works || [], ordem = new Map(t.map((x, i) => [x.key, i])), ks = [...ordem.keys()].filter(k => /^\/works\/OL\d+W$/.test(k)); if (!ks.length) return [];
  return (await C.livros(`key:(${ks.map(k => `"${k}"`).join(' OR ')}) language:por`, {limit: '60'})).sort((a, b) => ordem.get(a.key) - ordem.get(b.key)).map(({key, ...x}) => x);
}

/* ---------- dentro do Claude: uma pesquisa ---------- */
const limpa = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x.n === 'string' && x.n.trim()).slice(0, 40).map(x => ({n: x.n.trim().slice(0, 200), s: String(x.s || '').slice(0, 200), ...(x.serie ? {serie: 1} : {}), ...(x.porque ? {porque: String(x.porque).slice(0, 300)} : {})}));
async function pesquisa(tipo) {
  const f = tipo === 'filme', x = await M.claude.pede(`Procura na Web ${f ? 'os filmes e as séries com mais procura esta semana (JustWatch Portugal, IMDb, Rotten Tomatoes, estreias nos cinemas)' : 'os livros mais vendidos e mais falados esta semana em Portugal (Wook, Bertrand, Fnac, listas de mais vendidos)'}. Hoje é ${M.iso()}. Devolve só JSON: {"l": [{"n": "título usado em Portugal", "s": "${f ? 'realizador, ano' : 'autor'}"${f ? ', "serie": true se for série' : ''}}], "fontes": ["endereço https de cada página usada"]}. ${f ? 'Doze filmes e oito séries' : 'Vinte livros'}, por ordem de procura. Só o que encontrares nas páginas: não completes de memória.`, {json: true, web: 'obrigatorio'});
  const l = limpa(x?.l); if (!l.length) throw {pt: 'A pesquisa não trouxe nada desta vez.'}; return {l, fontes: (Array.isArray(x.fontes) ? x.fontes : []).filter(u => /^https:\/\/[^\s"'<>]+$/.test(u)).slice(0, 6)};
}

/* ---------- o que se guarda ---------- */
/* no site é uma cópia do que é público: fica neste aparelho, fora dos teus dados */
const KS = 'mundos-sugestoes', le = () => { if (DENTRO) return M.le('estado/sugestoes', {}); try { return JSON.parse(localStorage.getItem(KS)) || {}; } catch { return {}; } };
const grava = (t, v) => { const x = {...le(), [t]: v}; if (DENTRO) M.poe('estado/sugestoes', x); else try { localStorage.setItem(KS, JSON.stringify(x)); } catch {} };
const VALE = DENTRO ? 7 * DIA : DIA, aPedir = {}, falhou = {};
const guardado = t => { const x = le()[t]; return x?.l?.length ? x : null; }, velho = t => { const x = guardado(t); return !x || Date.now() - x.em > VALE; };
const alta = (t, ja) => { if (!ja && !velho(t)) return Promise.resolve(guardado(t));
  return aPedir[t] = aPedir[t] || (DENTRO ? pesquisa(t) : (t === 'filme' ? ecra() : estantes()).then(l => ({l}))).then(v => { if (!v.l.length) throw {pt: 'Não veio nada desta vez.'}; v = {...v, em: Date.now()}; grava(t, v); delete falhou[t]; return v; }).catch(e => { falhou[t] = Date.now(); throw e; }).finally(() => { delete aPedir[t]; }); };

/* ---------- os azulejos ---------- */
const meus = t => new Set(M.itens(t).map(x => sem(x.nome)));
const azulejo = (t, x, i, ha) => { const tem = ha.has(sem(x.n)), [u, on] = T[t].onde(x); return `<div class="sg${DENTRO ? ' nu' : ''}"><button type="button" data-sg="${i}" ${tem ? 'disabled' : ''} title="${tem ? 'Já está na tua lista' : 'Juntar à tua lista'}" aria-label="${tem ? 'Já está na tua lista' : 'Juntar'}: ${esc(x.n)}"><span class="cat-c">${M.capa(x.capa) || `<i>${esc(x.n.slice(0, 60))}</i>`}<em>${ic(tem ? 'certo' : 'mais')}</em></span>${DENTRO ? '' : `<b>${esc(x.n)}</b>`}<small>${esc([x.serie ? 'série' : '', x.breve ? 'por estrear' : '', x.s].filter(Boolean).join(', '))}</small></button>${x.porque ? `<p>${esc(x.porque)}</p>` : ''}<a href="${esc(u)}" target="_blank" rel="noopener">${on}</a></div>`; };
function grelha(g, t, l) {
  const ha = meus(t); g.innerHTML = l.map((x, i) => azulejo(t, x, i, ha)).join('');
  g.querySelectorAll('img').forEach(im => { im.onerror = () => { const c = im.parentElement, i = document.createElement('i'); i.textContent = c.nextElementSibling.textContent.slice(0, 60); im.replaceWith(i); }; });
  g.onclick = e => { const b = e.target.closest('[data-sg]'); if (!b) return; e.stopPropagation(); const x = l[+b.dataset.sg]; if (meus(t).has(sem(x.n))) return; b.disabled = true; $('em', b).innerHTML = ic('certo');
    M.poeItem({tipo: t, nome: x.n, [T[t].aut]: x.s || '', ordem: M.itens(t).length, ...(t === 'livro' ? {prio: 0} : {}), ...(x.capa ? {capa: x.capa} : {}), ...(x.serie ? {serie: 1} : {})}); M.avisa(`«${x.n}» está na tua lista.`, 'Ver', () => M.ir(T[t].lista.slice(1))); };
}
const erro = e => `<p class="nota">${esc(e?.pt || 'Não consegui ir buscar as sugestões. Tenta daqui a pouco.')}</p>`;
const quando = em => { const d = Math.floor((new Date(M.iso() + 'T00:00') - new Date(M.iso(new Date(em)) + 'T00:00')) / DIA); return d < 1 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };

/* ---------- a tira curta, em «Hoje» e em «A ler» ---------- */
function tira(el, t) {
  const c = document.createElement('div'), pinta = v => { if (!c.isConnected) return; const ha = meus(t), l = v.l.filter(x => !ha.has(sem(x.n)) && !x.breve).slice(0, 6); if (!l.length) return c.remove(); c.className = 'cartao'; c.innerHTML = `<h2>Com mais procura</h2><div class="cat"></div><a class="lig" href="#${T[t].m}-ideias">Mais sugestões ${ic('seta')}</a>`; grelha($('.cat', c), t, l); };
  el.appendChild(c); const g = guardado(t); if (g) pinta(g);
  else if (DENTRO || Date.now() - (falhou[t] || 0) < 6e4) { c.className = 'cartao'; c.innerHTML = `<h2>Sugestões</h2><p>Os ${T[t].oq} com mais procura, para juntares com um toque.</p><a class="bt" href="#${T[t].m}-ideias">Ver sugestões ${ic('seta')}</a>`; }   /* aqui o Claude só pesquisa se abrires o separador */
  if (!DENTRO && velho(t) && Date.now() - (falhou[t] || 0) > 6e4) { if (!g) { c.className = 'cartao'; c.innerHTML = '<p class="pensa">A ver o que tem mais procura…</p>'; } alta(t).then(pinta, () => { if (!g) c.remove(); }); }
}

/* ---------- o separador «Sugestões» ---------- */
const FIL = [['', 'Tudo', () => true], ['f', 'Filmes', x => !x.serie], ['s', 'Séries', x => x.serie]];
function vista(el, t) {
  let fil = '', tudo = false, espera; const mais = M.itens(t), comAutor = mais.filter(x => t === 'livro' ? x.autor : !/^série\b/i.test(x.nota || ''));
  /* de onde partir: o que acabaste ou tens a meio primeiro, e depois o cimo da lista */
  const partidas = [...comAutor].sort((a, b) => !!(b.vendo || b.lendo) - !!(a.vendo || a.lendo) || !!(b.visto || b.fim) - !!(a.visto || a.fim) || (a.prio || 9) - (b.prio || 9)).filter((x, i, l) => t === 'filme' || l.findIndex(y => sem(y.autor) === sem(x.autor)) === i).slice(0, 8);
  el.innerHTML = `<div class="cartao"><h2>Com mais procura</h2>${t === 'filme' ? '<div class="chips" data-fil></div>' : ''}<div data-alta aria-live="polite"></div></div>
  ${C && partidas.length ? `<div class="cartao"><h2>Por gostares de…</h2><p class="nota">${t === 'filme' ? 'Toca num da tua lista para veres outros de quem o fez.' : 'Toca num autor da tua lista para veres outros livros dele.'} O pedido leva só esse nome.</p><div class="chips" data-par>${partidas.map((x, i) => `<button data-i="${i}" aria-pressed="false">${esc(t === 'filme' ? x.nome : x.autor)}</button>`).join('')}</div><div class="cat" data-r aria-live="polite"></div></div>` : ''}
  <div class="cartao"><h2>Escolhidos para ti</h2><p>${mais.length ? `O ${M.IA} parte do que tens na lista e propõe cinco que talvez não conheças.` : `Ainda não tens nada na lista. O ${M.IA} pode sugerir na mesma, mas acerta melhor depois de juntares alguns.`}</p><div class="acoes"><button class="bt cheio" data-go>Sugerir cinco</button></div><div data-ia></div></div>`;
  const a = $('[data-alta]', el), fs = $('[data-fil]', el);
  const pinta = (v, nota) => { if (!a.isConnected) return; const p = FIL.find(x => x[0] === fil)[2], l = v.l.filter(p), n = tudo ? 60 : 18;
    if (fs) { fs.innerHTML = FIL.map(([k, nm, q]) => `<button data-q="${k}" aria-pressed="${k === fil}">${nm} <small>${v.l.filter(q).length}</small></button>`).join(''); fs.onclick = e => { const b = e.target.closest('button'); if (b) { fil = b.dataset.q; tudo = false; pinta(v, nota); } }; }
    a.innerHTML = `<div class="cat"></div>${l.length > n ? '<div class="acoes"><button class="bt" data-tudo>Mostrar mais</button></div>' : ''}${nota || ''}<p class="nota">${DENTRO ? `Procurado na Web ${quando(v.em)}.${v.fontes?.length ? ` Fontes: ${v.fontes.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace(/^www\./, ''))}</a>`).join(', ')}.` : ''} <button class="lig" data-ja>Procurar outra vez</button>` : `${T[t].de} Visto ${quando(v.em)}; renova-se todos os dias.`}</p>`;
    grelha($('.cat', a), t, l.slice(0, n)); const m = $('[data-tudo]', a), j = $('[data-ja]', a); if (m) m.onclick = () => { tudo = true; pinta(v, nota); }; if (j) j.onclick = () => pede(true); };
  const pede = ja => { const g = guardado(t); if (!g || ja) a.innerHTML = `<p class="pensa">${DENTRO ? `O ${M.IA} está a procurar na Web…` : 'A ver o que tem mais procura…'}</p>`; else pinta(g);
    alta(t, ja).then(v => { if (v !== g) pinta(v); }, e => { if (!a.isConnected) return; if (g) return pinta(g, erro(e)); a.innerHTML = `${erro(e)}<div class="acoes"><button class="bt" data-ja>Tentar outra vez</button></div>`; $('[data-ja]', a).onclick = () => pede(true); }); };
  /* dentro do Claude, espera-se pelos dados guardados antes de decidir que é preciso pesquisar */
  const comeca = () => { if (!a.isConnected) return; const g = guardado(t); if (DENTRO && velho(t) && !M.chegou.has('estado')) { if (g) pinta(g); else a.innerHTML = '<p class="pensa">A abrir…</p>'; espera = setTimeout(comeca, 1000); return; } if (DENTRO && velho(t) && falhou[t]) { if (g) return pinta(g); a.innerHTML = '<div class="acoes"><button class="bt" data-ja>Procurar o que tem mais procura</button></div>'; $('[data-ja]', a).onclick = () => pede(true); return; } pede(); };
  M.aoSair(() => clearTimeout(espera)); comeca();
  const par = $('[data-par]', el); if (par) { let vez = 0; par.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const eu = ++vez, r = $('[data-r]', el), x = partidas[+b.dataset.i]; $$('button', par).forEach(y => y.setAttribute('aria-pressed', y === b)); r.innerHTML = '<p class="pensa">A procurar…</p>';
    try { const l = (await C.parecidos(t, x.nome, x[T[t].aut] || '')).filter(y => sem(y.n) !== sem(x.nome)); if (eu !== vez || !r.isConnected) return; if (l.length) grelha(r, t, l.slice(0, 12)); else r.innerHTML = '<p class="nota">Não encontrei outros nos catálogos.</p>'; } catch (y) { if (eu === vez && r.isConnected) r.innerHTML = erro(y); } }; }
  $('[data-go]', el).onclick = async e => { const b = e.currentTarget, r = $('[data-ia]', el), f = t === 'filme', nomes = mais.slice(0, 40).map(x => x.nome + (x.autor ? `, ${x.autor}` : ''));
    const base = `${nomes.length ? `Uma pessoa tem esta lista de ${T[t].oq}: ${nomes.join('; ')}. A partir dela, infere o gosto e sugere` : 'Sugere'} cinco ${f ? 'filmes ou séries' : 'livros'} que não estejam na lista. Não inventes: se não tiveres a certeza de que existem, escolhe outros. Português europeu, ortografia antiga (acordo de 1945).`;
    if (!await M.claude.disponivel()) return M.claude.em(r, `${base} Uma linha por sugestão: título, ${f ? 'realizador, ano' : 'autor'}, e uma frase a dizer porque combina com o gosto.`);
    b.disabled = true; r.innerHTML = '<p class="pensa">A pensar…</p>';
    try { const x = await M.claude.pede(`${base} Devolve só JSON: {"l": [{"n": "título usado em Portugal", "s": "${f ? 'realizador, ano' : 'autor'}"${f ? ', "serie": true se for série' : ''}, "porque": "uma frase curta"}]}`, {json: true, web: DENTRO}); const ha = meus(t); let l = limpa(x?.l).filter(y => !ha.has(sem(y.n))).slice(0, 5), fora = 0;
      /* no site confirma-se no catálogo, que também dá a capa; o que lá não estiver diz-se */
      if (C) l = await Promise.all(l.map(async y => { const c = (await C.procura(t, y.n).catch(() => [])).find(z => sem(z.n) === sem(y.n)); if (!c) fora++; return c?.capa ? {...y, capa: c.capa} : y; }));
      if (!r.isConnected) return; if (!l.length) throw {pt: 'Não veio nenhuma sugestão nova. Tenta outra vez.'}; r.innerHTML = `<div class="cat"></div><p class="nota">Escolhas do ${esc(M.IA)}. ${C && !fora ? 'Encontrei todas no catálogo.' : C ? `${fora} não ${fora === 1 ? 'aparece' : 'aparecem'} no catálogo com este nome: confirma antes de te fiares.` : 'Confirma antes de te fiares.'}</p>`; grelha($('.cat', r), t, l); }
    catch (y) { if (r.isConnected) r.innerHTML = erro(y); } b.disabled = false; };
}
M.sugestoes = {vista, tira, alta};
})();
