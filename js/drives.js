/* drives.js — no site, onde ficam os ficheiros: cada tipo pode ir para a sua drive, e o que já lá está continua a abrir de onde estiver.
   Um sítio é [ligação, referência]; o mesmo ficheiro pode estar em vários. As escolhas acompanham a pessoa (estado/geral); as chaves não. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const TIPOS = [['partitura', 'Partituras'], ['musica', 'Música e gravações'], ['artigo', 'Artigos'], ['livro', 'Livros']], PASTA = {partitura: 'Partituras', musica: 'Música', artigo: 'Artigos', livro: 'Livros'};
const cfg = () => M.cfg('drives', {});
const D = M.drives = {
  TIPOS, cfg, poe: (tipo, id) => { const c = {...cfg()}; if (id == null) delete c[tipo]; else c[tipo] = id; M.poeCfg('drives', c); },
  /* a ligação para onde vão os ficheiros novos deste tipo; vazio é este aparelho */
  escolhida: tipo => cfg()[tipo] ?? cfg()['*'] ?? '',
  para: tipo => { const l = L.uma(D.escolhida(tipo)); return l && L.f(l).ficheiros ? l : null; },
  async sobe(tipo, blob, nome, passo) { const id = D.escolhida(tipo), l = D.para(tipo); if (!l) throw {code: 'sem-nuvem', pt: id ? `A drive escolhida (${id.split(':').slice(1).join(':')}) não está ligada neste aparelho.` : 'Ainda não escolheste onde guardar os ficheiros. É em Definições, Ligações.'}; return [l.id, await L.f(l).ficheiros.sobe(l, blob, nome, PASTA[tipo] || 'Outros', passo)]; },
  /* dos sítios onde o ficheiro está, os que este aparelho alcança */
  abertos: sitios => (sitios || []).filter(([id]) => L.uma(id)), nomes: sitios => (sitios || []).map(([id]) => id.replace(':', ', ').replace(/^(\w)/, x => x.toUpperCase())),
  async baixa(sitios, passo) { let erro = null; for (const [id, ref] of D.abertos(sitios)) { const l = L.uma(id); try { return await L.f(l).ficheiros.baixa(l, ref, passo); } catch (e) { erro = e; console.warn('drive', id, e); } } throw erro || {code: 'longe', pt: sitios?.length ? `Este ficheiro está em ${D.nomes(sitios).join(' e ')}, que não está ligado neste aparelho.` : 'Este ficheiro não está neste aparelho.'}; },
  async apaga(sitios) { for (const [id, ref] of D.abertos(sitios)) { const l = L.uma(id); await L.f(l).ficheiros.apaga(l, ref); } }
};

/* ---------- o ficheiro de uma ficha: o PDF de um artigo, o livro, a música ---------- */
/* na ficha fica arq: {id, nome, s, l: [sítios]}; a cópia deste aparelho vive na mesma base das partituras */
const bd = (...x) => M.estante.bd('ficheiros', ...x);
M.anexos = {
  async junta(item, tipo, f, passo) {
    const id = 'a' + M.estante.id(f.name, f.size).slice(1); await bd('readwrite', s => s.put(f, id)); navigator.storage?.persist?.().catch(() => {});
    const arq = {id, nome: f.name, s: f.size, l: []}; M.poeItem({id: item, arq}); if (!D.escolhida(tipo)) return {arq, onde: 'neste aparelho'};
    try { const sitio = await D.sobe(tipo, f, f.name, passo); arq.l = [sitio]; M.poeItem({id: item, arq: {...arq}}); return {arq, onde: L.f(L.uma(sitio[0])).ficheiros.onde}; } catch (e) { return {arq, onde: 'neste aparelho', falhou: e?.pt || 'não subiu'}; }
  },
  async abre(arq, passo) { const b = await bd('readonly', s => s.get(arq.id)).catch(() => null); if (b) return b; const x = await D.baixa(arq.l, passo); bd('readwrite', s => s.put(x, arq.id)).catch(() => {}); return x; },
  temAqui: async arq => !!await bd('readonly', s => s.getKey(arq.id)).catch(() => null),
  /* leva para a drive do tipo o que ficou só neste aparelho */
  async leva(item, tipo, passo) { const a = M.le('itens/' + item)?.arq; if (!a) return; const s = await D.sobe(tipo, await M.anexos.abre(a), a.nome, passo); M.poeItem({id: item, arq: {...a, l: [...(a.l || []).filter(x => x[0] !== s[0]), s]}}); },
  async tira(item) { const a = M.le('itens/' + item)?.arq; if (!a) return; M.poeItem({id: item, arq: null}); await bd('readwrite', s => s.delete(a.id)).catch(() => {}); await D.apaga(a.l).catch(e => console.warn('anexo', e)); }
};
/* ler o PDF de uma ficha no leitor do Mundos: lembra a página, e num livro ela conta para o que já se leu */
M.leAnexo = (el, id, volta, menu) => {
  const a = M.le('itens/' + id); if (!a?.arq) { el.innerHTML = `<div class="cartao"><h2>Não há PDF nesta ficha</h2><a class="lig" href="${volta}">Voltar ${M.ic('seta')}</a></div>`; return; }
  const m = M.parte().m, t = a.titulo || a.nome; M.leitor(el, {id: 'anexo-' + id, riscos: 'anexo-' + id, tipo: 'pdf', titulo: t, sub: a.autores || a.autor || a.arq.nome, volta, pagina: a.pagPdf || a.pag, abre: f => M.anexos.abre(a.arq, f), longe: 'Este PDF está noutro aparelho ou numa drive que não está ligada aqui.',
    aoMudar: (p, n) => { const x = M.le('itens/' + id); if (!x || x.pagPdf === p) return; M.poeItem({id, tipo: x.tipo, pagPdf: p, ...(x.tipo === 'livro' ? {pag: p, tot: n} : {})}); M.marca(m, p > 1 ? `${t}, p. ${p}` : t, location.hash); }, menu: () => menu?.() || []});
};
})();
