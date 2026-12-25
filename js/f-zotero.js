/* f-zotero.js — a biblioteca do Zotero, só de leitura, com uma chave da própria pessoa. Colecções dela e dos grupos dela.
   O que se lê fica numa cópia neste aparelho, para abrir sem rede; não entra nos registos do Mundos, porque a casa desses artigos é o Zotero. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {falha} = L, Z = 'https://api.zotero.org/', KZ = 'mundos-zotero', HORA = 36e5;
const pede = async (l, cam) => {
  const r = await L.busca(Z + cam, {headers: {'Zotero-API-Key': l.t, 'Zotero-API-Version': '3'}}, 'Zotero'); if (r.ok) return r;
  if (r.status === 403 || r.status === 401) { if (L.uma(l.id)) L.poe({id: l.id, falta: 'entrar'}); throw falha('entrar', 'O Zotero não aceitou a chave, ou ela não deixa ler esta biblioteca.'); }
  throw falha(r.status === 404 ? 'longe' : 'unavailable', r.status === 404 ? 'Essa colecção já não existe no Zotero.' : `O Zotero respondeu com o erro ${r.status}.`);
};
const tudo = async (l, cam, max = 1500) => { const s = []; for (let i = 0; i < max; i += 100) { const r = await pede(l, `${cam}${cam.includes('?') ? '&' : '?'}limit=100&start=${i}`), x = await r.json(); s.push(...x); if (x.length < 100 || s.length >= (+r.headers.get('Total-Results') || 1e9)) break; } return s; };
const autores = c => { const n = (c || []).filter(x => x.creatorType !== 'editor' || !(c || []).some(y => y.creatorType === 'author')).map(x => x.name || [x.lastName, (x.firstName || '').split(/[\s-]+/).map(y => y[0]).join('')].filter(Boolean).join(' ')); return n.length > 3 ? n.slice(0, 3).join(', ') + ' et al.' : n.join(', '); };
const zona = c => c.startsWith('g') ? `groups/${c.slice(1).split(':')[0]}` : null;
/* uma colecção é «KEY» na biblioteca da pessoa, ou «g123:KEY» num grupo */
const artigos = {
  async colecoes(l) {
    const nomes = (r, pre, dono) => { const m = new Map(r.map(c => [c.key, c.data])), cam = c => (c.parentCollection && m.has(c.parentCollection) ? cam(m.get(c.parentCollection)) + ' / ' : '') + c.name; return r.map(c => ({k: pre + c.key, n: (dono ? dono + ': ' : '') + cam(c.data), q: c.meta?.numItems})); };
    const s = nomes(await tudo(l, `users/${l.uid}/collections`), '', ''), gs = await tudo(l, `users/${l.uid}/groups`).catch(() => []);
    for (const g of gs) s.push(...nomes(await tudo(l, `groups/${g.id}/collections`).catch(() => []), `g${g.id}:`, g.data?.name || 'Grupo')); return s.sort((a, b) => a.n.localeCompare(b.n, 'pt'));
  },
  async itens(l, col, novo) {
    const c = L.le(KZ, {}), g = c[col]; if (!novo && g && Date.now() - g.em < HORA) return g.l;
    try {
      const z = zona(col) || `users/${l.uid}`, k = col.split(':').pop(), r = await tudo(l, `${z}/collections/${k}/items/top?sort=dateAdded&direction=desc`);
      const s = r.filter(x => !['attachment', 'note', 'annotation'].includes(x.data.itemType)).map(x => { const d = x.data; return {zot: x.key, titulo: d.title || d.shortTitle || 'Sem título', autores: autores(d.creators), rev: d.publicationTitle || d.bookTitle || d.publisher || '', data: x.meta?.parsedDate || d.date || '', ...(d.DOI ? {doi: d.DOI.replace(/^https?:\/\/(dx\.)?doi\.org\//, '')} : {}), u: d.DOI ? 'https://doi.org/' + d.DOI.replace(/^https?:\/\/(dx\.)?doi\.org\//, '') : d.url || '', zu: x.links?.alternate?.href || ''}; });
      const n = {...L.le(KZ, {}), [col]: {em: Date.now(), l: s}}; if (!L.grava(KZ, n)) L.grava(KZ, {[col]: n[col]}); return s;
    } catch (e) { if (g) return g.l; throw e; }
  },
  guardados: col => L.le(KZ, {})[col]?.l || null
};
const entrar = l => L.formulario('Ligar o Zotero', `<ol class="resp lg-passos"><li><a href="https://www.zotero.org/settings/keys/new?name=Mundos&library_access=1&notes_access=0&write_access=0&all_groups=read" target="_blank" rel="noopener">Cria uma chave no Zotero</a>. A página abre já preenchida, só com leitura: carrega em «Save Key».</li><li>Copia a chave que aparece. Só se vê uma vez.</li></ol><label>Chave<input name="t" type="password" required autocomplete="off"></label><button class="bt cheio">Ligar</button><p class="nota">O Mundos só lê: nada muda na tua biblioteca.</p>`, async v => {
  const n = {f: 'zotero', t: v.t.trim(), falta: null}, k = await (await pede(n, 'keys/current')).json(); if (!k.access?.user?.library) throw falha('sem', 'Essa chave não deixa ler a tua biblioteca. Cria outra com «Allow library access».');
  return L.poe({...n, id: 'zotero:' + k.userID, uid: k.userID, nome: k.username || String(k.userID)});
});
L.fornecedor('zotero', {nome: 'Zotero', sigla: 'Z', artigos, diz: 'As tuas colecções, só para ler.', liga: (uso, l) => entrar(l), entra: entrar, larga: () => L.grava(KZ, null), cortar: 'https://www.zotero.org/settings/keys'});
L.quandoLiga('artigos', () => { L.pinta?.(); M.avisa('Zotero ligado. Em cada projecto escolhes que colecções lhe pertencem.'); });
L.partes.splice(4, 0, ['artigos', () => { const l = L.todas('artigos'); return `<h2>Artigos</h2><p class="nota">A procura de artigos e pré-publicações funciona sem ligares nada, pelo Europe PMC. Com o Zotero, cada projecto de Investigação mostra também as colecções que lhe deres.</p>${l.map(x => `<p style="margin:10px 0 0"><i class="lg-s" aria-hidden="true">Z</i><b>${M.esc(x.nome)}</b>, só de leitura.</p>${x.falta ? `<div class="acoes"><button class="bt" data-entra="${M.esc(x.id)}">Pôr outra chave</button></div>` : ''}`).join('')}<div class="acoes">${l.length ? `<a class="bt" href="#investigacao-projectos">Projectos ${M.ic('seta')}</a>` : `<button class="bt" data-junta="artigos">${M.ic('mais')} Ligar o Zotero</button>`}</div>`; }]);
})();
