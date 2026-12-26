/* catalogo.js — no site, procurar filmes, séries e livros pelo nome, com capa, para os juntar a uma lista.
   Sem conta nem chave: os filmes vêm da Wikidata (CC0), com o cartaz que estiver na Wikipédia; os livros, da Open Library.
   Os pedidos saem do browser de cada um e levam só as palavras escritas. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {$, esc, ic} = M, guardado = new Map(), enc = encodeURIComponent, sem = s => M.estante.sem(s || '');
const wiki = async (sitio, o) => { const r = await L.busca(`https://${sitio}/w/api.php?` + new URLSearchParams({format: 'json', formatversion: '2', origin: '*', ...o}), {prazo: 12000}, 'catálogo'), x = await r.json().catch(() => null); if (!r.ok || !x || x.error) throw L.falha('unavailable', 'O catálogo não respondeu. Tenta daqui a pouco.'); return x; };
/* o que na Wikidata é um filme, e o que é uma série */
const FILME = ['Q11424', 'Q24862', 'Q202866', 'Q506240', 'Q93204', 'Q24869', 'Q29168811', 'Q226730', 'Q20650540', 'Q24856'], SERIE = ['Q5398426', 'Q1259759', 'Q581714', 'Q63952888', 'Q15416', 'Q526877', 'Q117467246'], WD = 'www.wikidata.org';
const vals = (e, p) => (e.claims?.[p] || []).filter(c => c.rank !== 'deprecated').map(c => c.mainsnak?.datavalue?.value).filter(Boolean), nomeDe = e => e?.labels?.pt?.value || Object.values(e?.labels || {})[0]?.value || '';
async function filmes(q) {
  /* duas procuras: uma por palavras, só entre filmes e séries; outra pelo começo do nome, para o que ainda se está a escrever */
  const [a, b] = await Promise.all([wiki(WD, {action: 'query', list: 'search', srlimit: '14', srsearch: `${q.replace(/[:"~*?\\|]/g, ' ')} haswbstatement:${[...FILME, ...SERIE].map(t => 'P31=' + t).join('|')}`}).then(x => (x.query?.search || []).map(y => y.title)), wiki(WD, {action: 'wbsearchentities', search: q, language: 'pt', uselang: 'pt', type: 'item', limit: '12'}).then(x => (x.search || []).map(y => y.id)).catch(() => [])]);
  return fichas([...new Set([...a, ...b])]);
}
/* dos números da Wikidata às fichas: nome, realizador e ano, cartaz */
async function fichas(ids) {
  ids = ids.filter(x => /^Q\d+$/.test(x)).slice(0, 24); if (!ids.length) return [];
  const ents = (await wiki(WD, {action: 'wbgetentities', ids: ids.join('|'), props: 'labels|claims|sitelinks', languages: 'pt', languagefallback: '1', sitefilter: 'enwiki|ptwiki'})).entities || {};
  const l = ids.map(i => ents[i]).filter(e => e && nomeDe(e) && vals(e, 'P31').some(v => FILME.includes(v.id) || SERIE.includes(v.id))).slice(0, 12); if (!l.length) return [];
  const anos = e => [...vals(e, 'P577'), ...vals(e, 'P580')].map(v => parseInt((v.time || '').slice(1, 5))).filter(Boolean), reais = e => vals(e, 'P57').slice(0, 2).map(v => v.id), rs = [...new Set(l.flatMap(reais))].slice(0, 50);
  const capas = {}, por = {en: l.filter(e => e.sitelinks?.enwiki), pt: l.filter(e => !e.sitelinks?.enwiki && e.sitelinks?.ptwiki)};
  const [quem] = await Promise.all([rs.length ? wiki(WD, {action: 'wbgetentities', ids: rs.join('|'), props: 'labels', languages: 'pt', languagefallback: '1'}).then(x => x.entities || {}).catch(() => ({})) : {}, ...['en', 'pt'].filter(k => por[k].length).map(k => wiki(k + '.wikipedia.org', {action: 'query', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '250', pilicense: 'any', pilimit: '50', titles: por[k].map(e => e.sitelinks[k + 'wiki'].title).join('|')}).then(x => { for (const p of x.query?.pages || []) if (p.thumbnail?.source) capas[k + p.title] = p.thumbnail.source.split('?')[0]; }).catch(() => {}))]);
  return l.map(e => { const an = anos(e), k = e.sitelinks?.enwiki ? 'en' : 'pt', c = capas[k + (e.sitelinks?.[k + 'wiki']?.title || '')], serie = !vals(e, 'P31').some(v => FILME.includes(v.id)); return {n: nomeDe(e), s: [...reais(e).map(i => nomeDe(quem[i])), an.length ? Math.min(...an) : ''].filter(Boolean).join(', '), ...(serie ? {serie: 1} : {}), ...(M.capaBoa(c) ? {capa: c} : {})}; });
}
/* outros de quem fez este: o realizador, ou o criador da série, tirado da ficha que tiver o mesmo nome; os mais ligados primeiro */
async function mesmaMao(nome, nota) {
  const tipos = 'haswbstatement:' + [...FILME, ...SERIE].map(t => 'P31=' + t).join('|'), acha = (s, mais) => wiki(WD, {action: 'query', list: 'search', srlimit: '24', srsearch: s, ...mais}).then(x => (x.query?.search || []).map(y => y.title));
  const ids = (await acha(`${nome.replace(/[:"~*?\\|]/g, ' ')} ${tipos}`, {srlimit: '10'})).filter(x => /^Q\d+$/.test(x)); if (!ids.length) return [];
  const ents = (await wiki(WD, {action: 'wbgetentities', ids: ids.join('|'), props: 'labels|aliases|claims', languages: 'pt|pt-br|en'})).entities || {}, ano = (nota.match(/\b(?:19|20)\d\d\b/) || [])[0];
  const nomes = e => [...Object.values(e.labels || {}), ...Object.values(e.aliases || {}).flat()].map(x => sem(x.value)), mesmos = ids.map(i => ents[i]).filter(e => e && nomes(e).includes(sem(nome))), e = mesmos.find(x => ano && vals(x, 'P577').some(v => (v.time || '').slice(1, 5) === ano)) || mesmos[0]; if (!e) return [];
  const quem = [...vals(e, 'P57').map(v => 'P57=' + v.id), ...vals(e, 'P170').map(v => 'P170=' + v.id)].slice(0, 2); if (!quem.length) return [];
  return fichas((await acha(`haswbstatement:${quem.join('|')} ${tipos}`, {srsort: 'incoming_links_desc'})).filter(i => i !== e.id));
}
/* o autor primeiro, que pode lá estar com o nome noutra língua (Júlio Verne é Jules Verne): fica o que tiver mais obras */
async function doAutor(quem) {
  const r = await L.busca('https://openlibrary.org/search/authors.json?' + new URLSearchParams({q: quem, limit: '5'}), {prazo: 15000}, 'catálogo'), x = await r.json().catch(() => null); if (!r.ok || !x) throw L.falha('unavailable', 'A Open Library não respondeu. Tenta daqui a pouco.');
  const a = (x.docs || []).filter(d => /^OL\d+A$/.test(d.key)).sort((p, q) => (q.work_count || 0) - (p.work_count || 0))[0]; if (!a) return [];
  const v = new Set(); return (await livros(`author_key:${a.key} language:por`, {sort: 'readinglog', limit: '20'})).filter(y => !v.has(sem(y.n)) && v.add(sem(y.n)));
}
async function livros(q, mais) {
  const r = await L.busca('https://openlibrary.org/search.json?' + new URLSearchParams({q, limit: '14', lang: 'pt', ...mais, fields: 'key,title,author_name,first_publish_year,cover_i,editions,editions.title,editions.cover_i'}), {prazo: 15000}, 'catálogo'), x = await r.json().catch(() => null); if (!r.ok || !x) throw L.falha('unavailable', 'A Open Library não respondeu. Tenta daqui a pouco.');
  return (x.docs || []).filter(d => d.title).map(d => { const e = d.editions?.docs?.[0], c = e?.cover_i > 0 ? e.cover_i : d.cover_i; return {...(mais ? {key: d.key} : {}), n: e?.title || d.title, s: (d.author_name || []).slice(0, 2).join(', '), ano: d.first_publish_year || '', ...(c > 0 ? {capa: `https://covers.openlibrary.org/b/id/${+c}-M.jpg`} : {})}; });
}
const T = {filme: {f: filmes, dica: 'Procurar um filme ou uma série', de: 'Dados da <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a>, cartazes da <a href="https://www.wikipedia.org/" target="_blank" rel="noopener">Wikipédia</a>.'}, livro: {f: livros, dica: 'Procurar um livro ou um autor', de: 'Dados e capas da <a href="https://openlibrary.org/" target="_blank" rel="noopener">Open Library</a>.'}};
M.catalogo = {
  wiki, livros,
  /* no mesmo gosto: do mesmo realizador, ou do mesmo autor */
  parecidos: (tipo, nome, de) => tipo === 'filme' ? mesmaMao(nome, de) : doAutor(de),
  serve: tipo => !!T[tipo],
  async procura(tipo, q) { const k = tipo + '|' + sem(q); if (!guardado.has(k)) guardado.set(k, T[tipo].f(q).then(l => { const v = new Set(); return l.filter(x => { const c = sem(x.n + '|' + x.s); return !v.has(c) && v.add(c); }); }).catch(e => { guardado.delete(k); throw e; })); return guardado.get(k); },
  /* a caixa de procura e os resultados; escolhe(x) recebe {n, s, capa, serie} */
  monta(el, tipo, escolhe) {
    const t = T[tipo]; el.innerHTML = `<label class="e-q">${ic('lupa')}<input type="search" placeholder="${t.dica}" aria-label="${t.dica}" autocomplete="off" enterkeyhint="search"></label><div class="cat" aria-live="polite"></div><p class="nota" data-de hidden>${t.de}</p>`;
    const q = $('input', el), g = $('.cat', el), de = $('[data-de]', el); let r = [], tm, vez = 0;
    const pede = async () => { const w = q.value.trim(), eu = ++vez; if (w.length < 3) { g.innerHTML = ''; de.hidden = true; return; } g.innerHTML = '<p class="pensa">A procurar…</p>'; let l, e = null; try { l = await M.catalogo.procura(tipo, w); } catch (x) { e = x; } if (eu !== vez || !el.isConnected) return; r = l || []; de.hidden = !r.length;
      g.innerHTML = r.map((x, i) => `<button type="button" data-i="${i}" title="Juntar ${esc(x.n)}"><span class="cat-c">${M.capa(x.capa) || `<i>${esc(x.n.slice(0, 40))}</i>`}<em>${ic('mais')}</em></span><b>${esc(x.n)}</b><small>${esc([x.serie ? 'série' : '', x.s, x.ano].filter(Boolean).join(', '))}</small></button>`).join('') || `<p class="nota">${e ? esc(e.pt || 'O catálogo não respondeu.') : 'Nada com essas palavras. Podes escrever o nome à mão, aqui em baixo.'}</p>`; };
    q.oninput = () => { clearTimeout(tm); tm = setTimeout(pede, 450); }; q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tm); pede(); } };
    g.addEventListener('error', e => { const c = e.target.closest?.('.cat-c'); if (c) e.target.outerHTML = `<i>${esc(c.nextElementSibling.textContent.slice(0, 40))}</i>`; }, true);
    g.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; e.stopPropagation(); const {ano, ...x} = r[+b.dataset.i]; b.disabled = true; $('em', b).innerHTML = ic('certo'); escolhe(x); };
  }
};
})();
