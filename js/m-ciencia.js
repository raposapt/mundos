/* m-ciencia.js — Investigação, Ensino e Mente. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
const area = id => M.areas.find(a => a[0] === id), pub = q => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(q)}&sort=date`;

/* ---------- Investigação ---------- */
M.vistas.investigacao = (el, v, id) => ({mesa, projectos, artigos, areas, protocolos, docs: docsInv}[v] || mesa)(el, id);

function mesa(el) {
  const d = new Date(), fs = (M.foco[M.diaSem(d)] || []).map(area).filter(Boolean), f = fs[M.nSemana() % Math.max(fs.length, 1)];
  const prj = M.itens('projecto').filter(p => !p.fim), tar = M.itens('tarefa').filter(t => !t.fim), ler = M.itens('artigo').filter(a => a.estado !== 'lido');
  M.marca('investigacao', f ? `Foco: ${f[1]}` : 'Mesa de trabalho', '#investigacao-mesa');
  el.innerHTML = `<div class="duas l">
  <div class="pilha"><div class="cartao cor"><p class="nota">${f ? 'Foco de hoje, ' + M.DIAS[d.getDay()] : M.porExtenso(d)}</p><h2 style="font-size:28px;margin:2px 0 6px">${esc(f ? f[1] : 'Dia livre')}</h2><p class="grande" style="margin:0">${esc(f ? f[2] : 'Sem foco marcado para hoje. Lê o que ficou por ler, ou escreve.')}</p>${f ? `<div class="acoes"><a class="bt cheio" href="#investigacao-areas-${f[0]}">Abrir a área ${ic('seta')}</a><a class="bt" href="${pub(f[3])}" target="_blank" rel="noopener">PubMed desta semana ${ic('fora')}</a></div>` : ''}</div>
  <div class="cartao"><h2>Bloco de trabalho profundo</h2><div data-crono></div></div>
  <div class="cartao"><h2>Apanhar uma ideia</h2><form class="form"><textarea name="t" rows="3" placeholder="A ideia que te ocorreu agora e que vais esquecer em dez minutos" required></textarea><div class="acoes"><button class="bt cheio">Guardar</button><select name="k"><option value="ideia">Ideia</option><option value="tarefa">Tarefa</option><option value="duvida">Dúvida</option></select></div></form><ul class="linhas" data-cap></ul></div></div>
  <div class="pilha"><div class="cartao"><h2>Projectos</h2>${prj.length ? `<ul class="linhas">${prj.map(p => `<li><span><b>${esc(p.nome)}</b><small>${esc(p.fase || 'sem fase')}${p.prox ? ' · a seguir: ' + esc(p.prox) : ''}</small></span><a class="bt" href="#investigacao-projectos-${esc(p.id)}">Abrir</a></li>`).join('')}</ul>` : '<p>Sem projectos. Começa por um: a tese, uma candidatura, um artigo.</p>'}<a class="lig" href="#investigacao-projectos">${ic('mais')} Projectos</a></div>
  <div class="cartao"><h2>Por fazer</h2>${tar.length ? `<ul class="linhas">${tar.slice(0, 8).map(t => `<li><label class="int"><input type="checkbox" data-t="${esc(t.id)}"><i></i>${esc(t.texto)}</label></li>`).join('')}</ul>` : '<p class="nota">Nada pendente.</p>'}</div>
  <div class="cartao"><h2>Por ler (${ler.length})</h2>${ler.length ? `<ul class="linhas">${ler.slice(0, 5).map(a => `<li><span><b>${esc(a.titulo)}</b><small>${esc(a.autores || '')}</small></span>${/^https:/.test(a.u || '') ? `<a class="bt" href="${esc(a.u)}" target="_blank" rel="noopener">Abrir</a>` : ''}</li>`).join('')}</ul>` : '<p class="nota">A fila está limpa.</p>'}<a class="lig" href="#investigacao-artigos">Radar e fila ${ic('seta')}</a></div>
  <div class="cartao"><h2>Ferramentas</h2>${M.barraLigacoes('investigacao')}</div>
  <div class="cartao"><h2>Correio e ficheiros</h2><div class="seg"><button data-fonte="mail" aria-pressed="true">Correio</button><button data-fonte="drive" aria-pressed="false">Drive</button></div><div data-fonte-r><p class="nota">Carrega para ler os últimos, com a tua conta.</p></div></div></div></div>`;
  M.blocosCrono($('[data-crono]', el), [['Preparar', 5, 'Fecha tudo o resto. Escreve numa linha o que vais fazer.'], ['Trabalho profundo', 50, 'Sem correio, sem telemóvel.'], ['Pausa', 10, 'Levanta-te, bebe água, olha ao longe.'], ['Segundo bloco', 50, 'Continua ou muda, mas decide agora.'], ['Fechar', 5, 'Escreve onde ficaste e qual é o próximo passo.']], m => M.mudaDia(x => { x.profundo = (x.profundo || 0) + m; }));
  const cap = () => { const l = [...M.itens('ideia'), ...M.itens('duvida')].slice(-5).reverse(); $('[data-cap]', el).innerHTML = l.map(x => `<li><span><b>${esc(x.texto)}</b><small>${x.tipo === 'duvida' ? 'dúvida' : 'ideia'}</small></span><button class="ic" data-x="${esc(x.id)}" aria-label="Apagar">${ic('lixo')}</button></li>`).join(''); }; cap();
  $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.poeItem({tipo: f.k, texto: f.t.trim(), mundo: 'investigacao'}); e.target.reset(); cap(); mesa(el); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { M.poeItem({id: b.dataset.t, tipo: 'tarefa', fim: M.iso()}); setTimeout(() => mesa(el), 250); }
    else if (b.dataset.x) { M.tiraItem(b.dataset.x); cap(); }
    else if (b.dataset.fonte) { $$('[data-fonte]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); fonte($('[data-fonte-r]', el), b.dataset.fonte); } };
  fonte($('[data-fonte-r]', el), 'mail', true);
}
/* correio e drive: só lê quando carregas, e diz-te claramente quando não dá */
async function fonte(cx, qual, passivo) {
  const serv = qual === 'mail' ? 'Gmail' : 'Google Drive';
  if (passivo && !M.liga.jaPode(serv)) { cx.innerHTML = `<p class="nota">Lê os últimos do ${esc(serv)} com a tua conta do Claude.</p><button class="bt" data-ler>${ic('repetir')} Ler ${qual === 'mail' ? 'o correio' : 'os ficheiros'}</button>`; cx.querySelector('[data-ler]').onclick = () => fonte(cx, qual); return; }
  cx.innerHTML = '<p class="nota">A ler…</p>';
  try {
    M.liga.pode(serv);
    if (qual === 'mail') { const r = await M.liga.chama('Gmail', 'search_threads', {query: 'in:inbox newer_than:14d -category:promotions -category:social', pageSize: 8, view: 'THREAD_VIEW_SUMMARY'});
      const t = (r.threads || []).flatMap(x => x.messages?.slice(0, 1) || []);
      cx.innerHTML = t.length ? `<ul class="linhas">${t.map(m => `<li><span><b>${esc(m.subject || '(sem assunto)')}</b><small>${esc((m.sender || '').replace(/<.*>/, '').trim())}</small></span>${/^https:/.test(m.viewUrl || '') ? `<a class="bt" href="${esc(m.viewUrl)}" target="_blank" rel="noopener">Abrir</a>` : ''}</li>`).join('')}</ul>` : '<p class="nota">Nada novo na caixa de entrada.</p>';
    } else { const r = await M.liga.chama('Google Drive', 'list_recent_files', {pageSize: 10, excludeContentSnippets: true});
      const f = r.files || [];
      cx.innerHTML = f.length ? `<ul class="linhas">${f.map(x => `<li><span><b>${esc(x.title || x.name || 'ficheiro')}</b><small>${esc((x.modifiedTime || '').slice(0, 10))}</small></span>${/^https:/.test(x.viewUrl || '') ? `<a class="bt" href="${esc(x.viewUrl)}" target="_blank" rel="noopener">Abrir</a>` : ''}</li>`).join('')}</ul>` : '<p class="nota">Sem ficheiros recentes.</p>';
    }
    cx.insertAdjacentHTML('beforeend', `<button class="lig" data-ler>${ic('repetir')} Actualizar</button>`);
  } catch (e) { cx.innerHTML = `<p class="nota">${esc(e.pt || 'Não consegui ler.')}</p><button class="lig" data-ler>${ic('repetir')} Tentar outra vez</button>`; }
  cx.querySelector('[data-ler]').onclick = () => fonte(cx, qual);
}
function projectos(el, id) {
  const l = M.itens('projecto'), p = l.find(x => x.id === id);
  if (p) {
    const tar = M.itens('tarefa').filter(t => t.proj === p.id), FASES = ['ideia', 'desenho', 'experiências', 'análise', 'escrita', 'submetido'];
    M.marca('investigacao', p.nome, `#investigacao-projectos-${p.id}`);
    el.innerHTML = `<div class="cartao cor"><h2 style="font-size:28px;margin:0 0 4px">${esc(p.nome)}</h2><p>${esc(p.sub || '')}</p><div class="fases">${FASES.map(f => `<button data-f="${f}" aria-pressed="${f === p.fase}">${f}</button>`).join('')}</div></div>
    <div class="duas l"><div class="cartao"><h2>Passos</h2><ul class="linhas">${tar.map(t => `<li><label class="int"><input type="checkbox" data-t="${esc(t.id)}" ${t.fim ? 'checked' : ''}><i></i><span style="${t.fim ? 'opacity:.55;text-decoration:line-through' : ''}">${esc(t.texto)}</span></label><button class="ic" data-x="${esc(t.id)}" aria-label="Apagar">${ic('lixo')}</button></li>`).join('') || '<li class="nota">Sem passos.</li>'}</ul><form class="par" style="margin-top:10px"><input name="t" placeholder="Próximo passo concreto" aria-label="Novo passo"><button class="bt cheio">${ic('mais')}</button></form><label class="form" style="margin-top:14px;font-weight:600">A seguir, em uma linha<input value="${esc(p.prox || '')}" data-prox></label></div>
    <div class="pilha"><div class="cartao"><h2>Caderno</h2><textarea class="caderno" rows="10" placeholder="Decisões, resultados, o que correu mal e porquê.">${esc(p.notas || '')}</textarea></div><div class="cartao"><h2>Documentos deste projecto</h2>${M.barraLigacoes('p-' + p.id)}</div></div></div>
    <div class="acoes"><a class="bt" href="#investigacao-projectos">${ic('esq')} Projectos</a><button class="bt" data-fim>${p.fim ? 'Reabrir' : 'Arquivar'}</button></div>`;
    let t1, t2; $('textarea', el).oninput = e => { clearTimeout(t1); t1 = setTimeout(() => M.poeItem({id: p.id, tipo: 'projecto', notas: e.target.value}), 700); };
    $('[data-prox]', el).oninput = e => { clearTimeout(t2); t2 = setTimeout(() => M.poeItem({id: p.id, tipo: 'projecto', prox: e.target.value}), 700); };
    $('form', el).onsubmit = e => { e.preventDefault(); const x = M.campos(e.target).t.trim(); if (x) { M.poeItem({tipo: 'tarefa', texto: x, proj: p.id}); projectos(el, id); } };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.f) { M.poeItem({id: p.id, tipo: 'projecto', fase: d.f}); $$('[data-f]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (d.t != null && b.tagName !== 'BUTTON') return; else if (d.x) { M.tiraItem(d.x); projectos(el, id); } else if ('fim' in d) { M.poeItem({id: p.id, tipo: 'projecto', fim: p.fim ? null : M.iso()}); projectos(el, id); } };
    el.onchange = e => { const c = e.target.closest('[data-t]'); if (c) M.poeItem({id: c.dataset.t, tipo: 'tarefa', fim: c.checked ? M.iso() : null}); };
    return;
  }
  const abertos = l.filter(x => !x.fim), fechados = l.filter(x => x.fim);
  el.innerHTML = `<div class="cartao"><h2>Projectos</h2>${abertos.length ? `<div class="fila">${abertos.map(x => `<a href="#investigacao-projectos-${esc(x.id)}"><b>${esc(x.nome)}</b><small>${esc(x.fase || 'sem fase')}${x.prox ? ' · ' + esc(x.prox) : ''}</small></a>`).join('')}</div>` : '<p>Ainda não há projectos aqui. Um projecto é qualquer coisa com princípio e fim: uma candidatura, uma revisão, uma série de experiências.</p>'}
  <form class="form" style="margin-top:14px"><div class="par"><label>Nome<input name="nome" required maxlength="60"></label><label>Numa linha<input name="sub" maxlength="80"></label></div><button class="bt cheio" style="justify-self:start">${ic('mais')} Criar projecto</button></form></div>
  ${fechados.length ? `<div class="cartao"><h2>Arquivados</h2><ul class="linhas">${fechados.map(x => `<li><span><b>${esc(x.nome)}</b><small>${esc(x.fim)}</small></span><a class="bt" href="#investigacao-projectos-${esc(x.id)}">Abrir</a></li>`).join('')}</ul></div>` : ''}`;
  $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); const k = M.poeItem({tipo: 'projecto', nome: f.nome.trim(), sub: f.sub.trim(), fase: 'ideia'}); M.ir('investigacao-projectos-' + k); };
}
function artigos(el) {
  const fila = M.itens('artigo'), por = fila.filter(a => a.estado !== 'lido');
  el.innerHTML = `<div class="cartao cor"><h2>Radar do bioRxiv</h2><p>Pré-publicações dos últimos dias nas tuas áreas. Não são revistas por pares: lê-as como quem lê um rascunho.</p><div class="chips" data-cat>${[...new Set(M.areas.map(a => a[4]))].map((c, i) => `<button data-c="${esc(c)}" aria-pressed="${!i}">${esc(c)}</button>`).join('')}</div><div data-radar><p class="nota">Carrega numa categoria para ler as mais recentes.</p></div></div>
  <div class="duas l"><div class="cartao"><h2>Fila de leitura (${por.length})</h2>${por.length ? `<ul class="linhas">${por.map(a => `<li><span><b>${esc(a.titulo)}</b><small>${esc(a.autores || '')}${a.data ? ' · ' + esc(a.data) : ''}</small></span>${/^https:/.test(a.u || '') ? `<a class="bt" href="${esc(a.u)}" target="_blank" rel="noopener">Ler ${ic('fora')}</a>` : ''}<button class="bt" data-n="${esc(a.id)}">Notas</button><button class="ic" data-x="${esc(a.id)}" aria-label="Tirar">${ic('lixo')}</button></li>`).join('')}</ul>` : '<p>A fila está vazia.</p>'}
  <form class="form" style="margin-top:12px"><label>Juntar à mão<input name="titulo" placeholder="Título" required></label><label>Ligação<input name="u" type="url" placeholder="https://doi.org/…"></label><button class="bt" style="justify-self:start">${ic('mais')} Juntar</button></form></div>
  <div class="cartao"><h2>Como ler um artigo em 20 minutos</h2><ol class="resp">${M.passosArtigo.map(([a, b]) => `<li><b>${esc(a)}.</b> ${esc(b)}</li>`).join('')}</ol><h2 style="margin-top:18px">Perguntar à literatura</h2><form class="form" data-q><input name="q" placeholder="O que é que já se sabe sobre…" required aria-label="Pergunta"><button class="bt cheio" style="justify-self:start">Perguntar com pesquisa</button></form><div data-r hidden></div></div></div>`;
  const radar = async c => { const cx = $('[data-radar]', el); cx.innerHTML = '<p class="nota">A procurar…</p>';
    try { M.liga.pode('bioRxiv'); const hoje = new Date(), de = M.iso(M.mais(hoje, -9));
      const r = await M.liga.chama('bioRxiv', 'search_preprints', {server: 'biorxiv', category: c.replace(/-/g, ' '), date_from: de, date_to: M.iso(hoje), limit: 12});
      const l = (r.results || r.preprints || []).slice(0, 12);
      cx.innerHTML = l.length ? `<ul class="linhas">${l.map((x, i) => `<li><span><b>${esc(x.title)}</b><small>${esc((x.authors || '').split(';')[0])}${x.date ? ' · ' + esc(x.date) : ''}</small></span><a class="bt" href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">Abrir ${ic('fora')}</a><button class="bt" data-f="${i}">Ler depois</button></li>`).join('')}</ul>` : '<p class="nota">Nada novo nesta categoria nos últimos dias.</p>';
      cx.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const x = l[+b.dataset.f]; M.poeItem({tipo: 'artigo', titulo: x.title, autores: (x.autores || x.authors || '').split(';')[0], u: 'https://doi.org/' + x.doi, data: x.date, estado: 'fila'}); b.textContent = 'Na fila'; b.disabled = true; };
    } catch (e) { cx.innerHTML = `<p class="nota">${esc(e.pt || 'Não consegui chegar ao bioRxiv.')}</p>`; } };
  $('[data-cat]', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('[data-cat] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); radar(b.dataset.c); };
  $('form:not([data-q])', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.poeItem({tipo: 'artigo', titulo: f.titulo.trim(), u: f.u.trim(), estado: 'fila'}); artigos(el); };
  $('[data-q]', el).onsubmit = e => { e.preventDefault(); const q = M.campos(e.target).q.trim(); M.claude.em($('[data-r]', el), `Pergunta de investigação: ${q}\n\nResponde como um colega de laboratório com formação em engenharia de tecidos. Diz o que está estabelecido, o que está em disputa e o que ainda não se sabe, nessa ordem, em prosa curta. Cita trabalhos concretos com autores e ano e dá as ligações que encontrares. Se não tiveres fontes para uma afirmação, diz que não tens em vez de a fazer. Português europeu, ortografia antiga (acordo de 1945).`, {web: true, nivel: 'complex'}); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { M.tiraItem(b.dataset.x); artigos(el); } else if (b.dataset.n) notas(b.dataset.n, () => artigos(el)); };
}
function notas(id, volta) {
  const a = M.le('itens/' + id, {});
  M.folha(a.titulo || 'Notas', `<form class="form"><label>Qual é a afirmação principal<textarea name="a" rows="2">${esc(a.nA || '')}</textarea></label><label>Com que provas<textarea name="b" rows="2">${esc(a.nB || '')}</textarea></label><label>O que isto muda no que eu faço<textarea name="c" rows="2">${esc(a.nC || '')}</textarea></label><div class="acoes"><button class="bt cheio">Guardar e marcar como lido</button><button class="bt" type="button" data-so>Só guardar</button></div></form>`, (x, fecha) => {
    const g = lido => { const f = M.campos($('form', x)); M.poeItem({id, tipo: 'artigo', nA: f.a, nB: f.b, nC: f.c, ...(lido ? {estado: 'lido', quando: M.iso()} : {})}); fecha(); volta(); };
    $('form', x).onsubmit = e => { e.preventDefault(); g(true); }; $('[data-so]', x).onclick = () => g(false); });
}
function areas(el, id) {
  const a = area(id);
  if (a) { const [k, nome, q, termo, cat] = a, meus = M.itens('projecto').filter(p => p.area === k);
    M.marca('investigacao', nome, `#investigacao-areas-${k}`);
    el.innerHTML = `<div class="cartao cor"><p class="nota">Área</p><h2 style="font-size:30px;margin:2px 0 8px">${esc(nome)}</h2><p class="grande" style="margin:0">${esc(q)}</p></div>
    <div class="duas"><div class="cartao"><h2>Ir à literatura</h2><div class="atalhos"><span class="atalho"><a href="${pub(termo)}" target="_blank" rel="noopener">PubMed, mais recentes</a></span><span class="atalho"><a href="https://scholar.google.com/scholar?q=${encodeURIComponent(termo)}&scisbd=1" target="_blank" rel="noopener">Scholar</a></span><span class="atalho"><a href="https://www.biorxiv.org/collection/${esc(cat)}" target="_blank" rel="noopener">bioRxiv: ${esc(cat)}</a></span><span class="atalho"><a href="https://connectedpapers.com/search?q=${encodeURIComponent(termo)}" target="_blank" rel="noopener">Connected Papers</a></span></div></div>
    <div class="cartao"><h2>O estado da arte, em três parágrafos</h2><button class="bt cheio" data-go style="justify-self:start">Pedir ao Claude, com fontes</button><div data-r hidden></div></div></div>
    <div class="cartao"><h2>O que tenho nesta área</h2>${meus.length ? `<ul class="linhas">${meus.map(p => `<li><span><b>${esc(p.nome)}</b><small>${esc(p.fase || '')}</small></span><a class="bt" href="#investigacao-projectos-${esc(p.id)}">Abrir</a></li>`).join('')}</ul>` : '<p class="nota">Nenhum projecto marcado nesta área.</p>'}<form class="par" style="margin-top:10px"><input name="n" placeholder="Começar um projecto nesta área" aria-label="Novo projecto"><button class="bt cheio">${ic('mais')}</button></form></div>
    <a class="lig" href="#investigacao-areas">${ic('esq')} Todas as áreas</a>`;
    $('[data-go]', el).onclick = () => M.claude.em($('[data-r]', el), `Área: ${nome}. Pergunta central: ${q}\n\nEscreve três parágrafos: o que está estabelecido; onde está a fronteira neste momento; que grupos e abordagens vale a pena seguir. Sou mestre em engenharia de tecidos e medicina regenerativa, podes ser técnico. Cita trabalhos e grupos concretos, com ligações. Onde não tiveres fonte, diz. Português europeu, ortografia antiga (acordo de 1945).`, {web: true, nivel: 'complex'});
    $('form', el).onsubmit = e => { e.preventDefault(); const n = M.campos(e.target).n.trim(); if (n) M.ir('investigacao-projectos-' + M.poeItem({tipo: 'projecto', nome: n, area: k, fase: 'ideia'})); };
    return; }
  const sem = M.diaSem(), hoje = M.foco[sem] || [];
  el.innerHTML = `<div class="cartao"><h2>Rotação da semana</h2><p class="nota">Isto veio dos blocos de estudo que já tinhas no calendário. Podes mudar: o foco só aparece na mesa de trabalho.</p><ul class="linhas">${[1, 2, 3, 4, 5, 6, 7].map(d => `<li ${d === sem ? 'style="background:color-mix(in oklab,var(--c) 14%,transparent);border-radius:8px"' : ''}><span><b style="text-transform:capitalize">${esc(M.DIAS[d % 7].split('-')[0])}</b><small>${(M.foco[d] || []).map(x => esc(area(x)?.[1] || '')).join(' · ') || 'livre'}</small></span>${d === sem ? '<small>hoje</small>' : ''}</li>`).join('')}</ul></div>
  <div class="fila">${M.areas.map(([k, n, q]) => `<a href="#investigacao-areas-${k}" class="${hoje.includes(k) ? 'ok' : ''}"><b>${esc(n)}</b><small>${esc(q)}</small></a>`).join('')}</div>`;
}
function protocolos(el, id) {
  const p = M.protocolos.find(x => x.id === id);
  if (p) { M.marca('investigacao', p.nome, `#investigacao-protocolos-${p.id}`);
    el.innerHTML = `<div class="cartao cor"><p class="nota">Protocolo · ${esc(p.t)}</p><h2 style="font-size:28px;margin:2px 0">${esc(p.nome)}</h2></div>
    <div class="duas l"><div class="cartao"><h2>Passos</h2><ol class="resp" style="font-size:17px">${p.passos.map(x => `<li><label class="int" style="align-items:flex-start"><input type="checkbox"><i></i>${esc(x)}</label></li>`).join('')}</ol></div>
    <div class="pilha"><div class="cartao" style="border-color:var(--a)"><h2>Atenção</h2><p style="margin:0">${esc(p.cuidado)}</p></div><div class="cartao"><h2>Antes de carregar no botão</h2><ul class="resp">${M.sinais.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div></div></div>
    <p class="nota">Estes passos são uma lista de verificação, não um protocolo validado: as concentrações, os tempos e os volumes são os do teu laboratório e os do fornecedor. Não os tirei de lado nenhum nem os inventei.</p><a class="lig" href="#investigacao-protocolos">${ic('esq')} Todos</a>`; return; }
  el.innerHTML = `<div class="fila">${M.protocolos.map(x => `<a href="#investigacao-protocolos-${x.id}"><b>${esc(x.nome)}</b><small>${esc(x.t)}</small></a>`).join('')}</div>
  <div class="cartao"><h2>Caderno de laboratório</h2><p>O caderno é o que transforma trabalho em resultado. Cada entrada precisa de data, objectivo, o que fizeste, o que viste e o que concluis, por essa ordem, e o que correu mal escrito com a mesma clareza que o resto.</p>${M.barraLigacoes('investigacao', x => /benchling|notebook|drive/i.test(x.n))}</div>
  <div class="cartao"><h2>Perguntas que evitam meses perdidos</h2><ul class="resp">${M.sinais.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
}
function docsInv(el) {
  el.innerHTML = `<div class="cartao"><h2>Documentos e planos</h2>${M.barraLigacoes('idocs')}<p class="nota" style="margin-top:10px">Junta aqui os teus documentos do Claude: o programa de investigação, o plano de doutoramento, a tese simulada. Os que forem artefactos abrem dentro do painel, no botão da grelha.</p></div>
  <div class="cartao"><h2>Escrever</h2><div class="atalhos"><span class="atalho"><a href="https://www.overleaf.com/project" target="_blank" rel="noopener">Overleaf</a></span><span class="atalho"><a href="https://docs.google.com/document/u/0/" target="_blank" rel="noopener">Google Docs</a></span><span class="atalho"><a href="https://www.zotero.org/mylibrary" target="_blank" rel="noopener">Zotero</a></span></div></div>
  <div class="cartao"><h2>Candidaturas e bolsas</h2><div class="atalhos"><span class="atalho"><a href="https://www.fct.pt/apoios/bolsas/" target="_blank" rel="noopener">FCT, bolsas</a></span><span class="atalho"><a href="https://euraxess.ec.europa.eu/jobs/search" target="_blank" rel="noopener">EURAXESS</a></span><span class="atalho"><a href="https://marie-sklodowska-curie-actions.ec.europa.eu/" target="_blank" rel="noopener">Marie Curie</a></span><span class="atalho"><a href="https://www.nature.com/naturecareers/jobs" target="_blank" rel="noopener">Nature Careers</a></span></div><p class="nota" style="margin-top:10px">As datas das bolsas mudam todos os anos: confirma sempre na fonte.</p></div>`;
}

/* ---------- Ensino ---------- */
M.vistas.ensino = (el, v, id) => {
  if (v === 'licao') return licao(el);
  if (v === 'docs') { el.innerHTML = `<div class="cartao"><h2>Materiais</h2>${M.barraLigacoes('ensino')}</div><div class="cartao"><h2>Os teus documentos e aulas</h2>${M.barraLigacoes('edocs')}<p class="nota" style="margin-top:10px">Junta aqui os documentos dos módulos, as videoaulas e os slides. Abrem dentro do painel.</p></div>`; return; }
  const t = M.turmas.find(x => x.id === id) || M.turmas[0], eventos = M.agenda.doDia().filter(b => b.m === 'ensino');
  M.marca('ensino', t.nome, `#ensino-aulas-${t.id}`);
  const mods = M.modulos[t.id], prog = M.le('itens/turma-' + t.id, {});
  el.innerHTML = `<div class="chips">${M.turmas.map(x => `<a href="#ensino-aulas-${x.id}" ${x.id === t.id ? 'aria-pressed="true"' : ''}>${esc(x.nome)}</a>`).join('')}</div>
  ${eventos.length ? `<div class="cartao cor"><h2>Hoje</h2><ul class="linhas">${eventos.map(b => `<li><span><b>${esc(b.t)}</b><small>${M.hora(b.i)}–${M.hora(b.f)}</small></span></li>`).join('')}</ul></div>` : ''}
  <div class="duas l"><div class="cartao"><h2>${esc(t.nome)} · ${esc(t.disc)}</h2>${mods ? `<ul class="linhas">${mods.map(([k, n]) => `<li><label class="int"><input type="checkbox" data-m="${esc(k)}" ${prog[k] ? 'checked' : ''}><i></i><span><b>${esc(k)}</b> ${esc(n)}</span></label></li>`).join('')}</ul><p class="nota">Marca os módulos dados.</p>` : `<label class="form" style="font-weight:600">Onde vais no programa<input value="${esc(prog.onde || '')}" data-onde placeholder="Unidade 2, energia e movimentos"></label>`}
  <label class="form" style="margin-top:14px;font-weight:600">A próxima aula<textarea rows="3" data-prox placeholder="O que fica para a próxima">${esc(prog.prox || '')}</textarea></label></div>
  <div class="pilha"><div class="cartao"><h2>Uma aula de 55 minutos</h2><ul class="linhas">${M.momentos.map(([n, m2, s]) => `<li><span><b>${esc(n)}</b><small>${esc(s)}</small></span><small>${m2} min</small></li>`).join('')}</ul></div>
  <div class="cartao"><h2>Caderno da turma</h2><textarea class="caderno" rows="6" placeholder="Quem precisa de apoio, o que resultou, o que não.">${esc(prog.notas || '')}</textarea></div></div></div>`;
  let t1; const guarda = o => { clearTimeout(t1); t1 = setTimeout(() => M.poeItem({id: 'turma-' + t.id, tipo: 'turma', ...o}), 700); };
  $('textarea.caderno', el).oninput = e => guarda({notas: e.target.value});
  $('[data-prox]', el).oninput = e => guarda({prox: e.target.value});
  $('[data-onde]', el)?.addEventListener('input', e => guarda({onde: e.target.value}));
  el.onchange = e => { const c = e.target.closest('[data-m]'); if (c) M.poeItem({id: 'turma-' + t.id, tipo: 'turma', [c.dataset.m]: c.checked ? 1 : 0}); };
};
function licao(el) {
  el.innerHTML = `<div class="cartao cor"><h2>Preparar uma aula</h2><p style="margin:0">Dá o tema e a turma. Sai um plano de 55 minutos com a pergunta de entrada, a demonstração, os exercícios e a pergunta de saída. Depois corriges o que não serve: quem conhece a turma és tu.</p></div>
  <form class="cartao form"><div class="par"><label>Turma<select name="turma">${M.turmas.map(t => `<option>${esc(t.nome)} (${esc(t.disc)})</option>`).join('')}</select></label><label>Tema<input name="tema" required placeholder="Energia cinética e potencial gravítica"></label></div><label>O que eles já sabem e onde costumam tropeçar<input name="nota" placeholder="Confundem força com energia"></label><button class="bt cheio" style="justify-self:start">Preparar</button></form><div data-r hidden></div>
  <div class="cartao"><h2>Erros que valem meia aula</h2><ul class="resp"><li>«A energia gasta-se»: não se gasta, degrada-se. Mostra sempre o balanço completo, com o calor incluído.</li><li>«A força é precisa para manter o movimento»: a primeira lei é contra-intuitiva porque no mundo deles há atrito.</li><li>Unidades no fim: obriga-os a escrever as unidades em cada passo, não só no resultado.</li><li>Algarismos significativos: a calculadora não sabe quantos tu mediste.</li></ul></div>`;
  $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.marca('ensino', `Aula: ${f.tema}`, '#ensino-licao');
    M.claude.em($('[data-r]', el), `Prepara uma aula de 55 minutos de ${f.turma}, sobre: ${f.tema}.${f.nota ? ` Contexto da turma: ${f.nota}.` : ''}\n\nEnsino profissional em Portugal. Estrutura: pergunta de entrada (5 min), ideia nova com uma demonstração concreta e barata (15 min), exercícios a pares com dois níveis de dificuldade (20 min), correcção de um erro típico (10 min), pergunta de saída por escrito (5 min). Dá os exercícios já escritos, com as soluções. Nos tópicos de química, usa a distribuição electrónica em 2-8-8, não orbitais. Português europeu com a ortografia antiga (acordo de 1945).`, {nivel: 'complex'}); };
}

/* ---------- Mente ---------- */
M.vistas.mente = (el, v, id) => {
  if (v === 'fila') return filaMente(el);
  if (v === 'docs') { el.innerHTML = `<div class="cartao"><h2>O curso e as notas</h2>${M.barraLigacoes('mente')}<p class="nota" style="margin-top:10px">Junta aqui o teu curso autodidacta, o cofre do Obsidian e o que mais usares.</p></div>`; return; }
  const mods = M.itens('modulo'), act = mods.find(m => m.estado === 'a fazer') || mods[0];
  M.marca('mente', act ? act.nome : 'Estudo', '#mente-estudo');
  el.innerHTML = `<div class="duas l"><div class="pilha">${act ? `<div class="cartao cor"><p class="nota">A estudar</p><h2 style="font-size:26px;margin:2px 0 6px">${esc(act.nome)}</h2>${act.onde ? `<p class="grande" style="margin:0">${esc(act.onde)}</p>` : ''}<label class="form" style="margin-top:12px;font-weight:600">Onde ficaste<input value="${esc(act.onde || '')}" data-onde placeholder="Capítulo 4, memória de trabalho"></label></div>` : '<div class="cartao cor"><h2>Sem módulos</h2><p style="margin:0">Junta os módulos do teu curso autodidacta na fila ao lado.</p></div>'}
  <div class="cartao"><h2>Sessão de estudo</h2><div data-s></div></div></div>
  <div class="pilha"><div class="cartao"><h2>Escrever para perceber</h2><p class="nota">Explica numa frase, sem jargão, o que acabaste de ler. Se não conseguires, não percebeste.</p><textarea class="caderno" rows="5" placeholder="A ideia de hoje, em palavras minhas" data-expl>${esc(M.le('itens/mente-hoje-' + M.iso(), {}).texto || '')}</textarea><button class="bt" data-ver style="justify-self:start;margin-top:10px">Pedir ao Claude que me aperte</button><div data-r hidden></div></div>
  <div class="cartao"><h2>O que escreveste nos últimos dias</h2><ul class="linhas" data-h></ul></div></div></div>`;
  M.blocosCrono($('[data-s]', el), [['Rever o anterior', 8, 'De memória, sem abrir o livro. Só depois confere.'], ['Ler', 25, 'Uma secção. Marca o que não percebeste.'], ['Escrever', 12, 'Explica por palavras tuas, como se ensinasses.'], ['Perguntas', 10, 'Formula três perguntas que o texto não responde.']], m => M.mudaDia(x => { x.mente = (x.mente || 0) + m; }));
  let t1; $('[data-onde]', el)?.addEventListener('input', e => { clearTimeout(t1); t1 = setTimeout(() => M.poeItem({id: act.id, tipo: 'modulo', onde: e.target.value}), 700); });
  let t2; $('[data-expl]', el).oninput = e => { clearTimeout(t2); t2 = setTimeout(() => M.poeItem({id: 'mente-hoje-' + M.iso(), tipo: 'explicacao', texto: e.target.value, mundo: 'mente'}), 700); };
  $('[data-h]', el).innerHTML = M.itens('explicacao').slice(-6).reverse().map(x => `<li><span><b>${esc((x.texto || '').slice(0, 110))}</b><small>${esc(x.id.replace('mente-hoje-', ''))}</small></span></li>`).join('') || '<li class="nota">Ainda nada.</li>';
  $('[data-ver]', el).onclick = () => { const t = $('[data-expl]', el).value.trim(); if (!t) return M.avisa('Escreve primeiro a tua explicação.');
    M.claude.em($('[data-r]', el), `Escrevi esta explicação para testar se percebi:\n\n${t}\n\nSê exigente, como um bom orientador: aponta o que está errado, o que está vago e o que eu estou a assumir sem dizer. Depois faz-me duas perguntas que só consigo responder se tiver mesmo percebido. Não me elogies. Português europeu, ortografia antiga (acordo de 1945).`, {nivel: 'complex'}); };
};
function filaMente(el) {
  const l = M.itens('modulo'), E = ['por fazer', 'a fazer', 'feito'];
  el.innerHTML = `<div class="cartao"><h2>Módulos</h2>${l.length ? `<ul class="linhas">${l.map(m => `<li><span><b>${esc(m.nome)}</b><small>${esc(m.pre ? 'depois de ' + m.pre : '')}${m.onde ? ' · ' + esc(m.onde) : ''}</small></span><select data-e="${esc(m.id)}">${E.map(x => `<option ${x === (m.estado || 'por fazer') ? 'selected' : ''}>${x}</option>`).join('')}</select><button class="ic" data-x="${esc(m.id)}" aria-label="Tirar">${ic('lixo')}</button></li>`).join('')}</ul>` : '<p>Junta os módulos do teu curso: psicologia cognitiva, neurociência dos sistemas, filosofia da mente, estatística, o que tiveres planeado.</p>'}
  <form class="form" style="margin-top:12px"><div class="par"><label>Módulo<input name="nome" required></label><label>Depende de<input name="pre" placeholder="opcional"></label></div><button class="bt" style="justify-self:start">${ic('mais')} Juntar</button></form></div>
  <div class="cartao"><h2>Leituras</h2>${M.barraLigacoes('mente')}</div>`;
  $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.poeItem({tipo: 'modulo', nome: f.nome.trim(), pre: f.pre.trim(), estado: 'por fazer', ordem: l.length}); filaMente(el); };
  el.onchange = e => { const s = e.target.closest('[data-e]'); if (s) M.poeItem({id: s.dataset.e, tipo: 'modulo', estado: s.value}); };
  el.onclick = e => { const b = e.target.closest('[data-x]'); if (b) { M.tiraItem(b.dataset.x); filaMente(el); } };
}
})();
