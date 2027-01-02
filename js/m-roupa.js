/* m-roupa.js — Roupa: o que vestir hoje, o guarda-roupa, e o que há para comprar e vender na Vinted e na OLX. */
(() => {
const M = window.M, {$, esc, ic} = M;
/* nenhum destes sites pode ser mostrado dentro do Mundos: abrem num separador novo ou na aplicação do telemóvel */
const LOJAS = [['Vinted', 'https://www.vinted.pt/'], ['OLX', 'https://www.olx.pt/moda/']];
const TIPOS = ['Camisolas e t-shirts', 'Camisas', 'Calças', 'Casacos', 'Vestidos e saias', 'Desporto', 'Calçado', 'Acessórios', 'Interior e dormir', 'Outros'];
const CLIMAS = ['Qualquer tempo', 'Calor', 'Meia-estação', 'Frio', 'Chuva'];
/* cada peça é um registo itens/roupa-…, e o campo «lista» diz em qual destas está */
const PARTES = {
  armario: {titulo: 'O que tenho', juntar: 'Juntar ao guarda-roupa', vazio: 'O guarda-roupa está vazio. Junta as tuas peças, e o conselheiro passa a contar com elas.', ex: 'camisa azul de linho&#10;camisa branca'},
  comprar: {titulo: 'Quero comprar', juntar: 'Juntar à lista', fim: 'Comprado', preco: 'Até quanto (€)', vazio: 'Ainda não há nada para comprar. Junta aqui o que te faz falta.', ex: 'casaco de lã, tamanho M'},
  vender: {titulo: 'Quero vender', juntar: 'Juntar à lista', fim: 'Vendido', preco: 'Preço pedido (€)', vazio: 'Ainda não há nada para vender. Junta aqui o que já não vestes.', ex: 'botas castanhas, 42'}
};
const lojas = () => `<div class="r-lojas">${LOJAS.map(([n, u]) => `<a class="bt cheio" href="${u}" target="_blank" rel="noopener">Abrir a ${n} ${ic('fora')}</a>`).join('')}</div>`;
const pecas = lista => M.itens('roupa').filter(x => x.lista === lista && !x.fim);
/* para o conselheiro não contam as que já não servem, a roupa interior, nem o que está para lavar ou em arranjo */
const vestiveis = () => pecas('armario').filter(x => !x.naoserve && !x.fora && x.cat !== 'Interior e dormir');
M.roupa = {TIPOS, CLIMAS, pecas, semIA: () => semIA()};
let tipo = '';   /* o tipo escolhido ao lado; vazio = todos */

M.vistas.roupa = (el, v) => v === 'hoje' ? hoje(el) : v === 'inventario' ? M.inventario.vista(el) : v === 'cuidar' ? M.usos.cuidar(el) : v === 'malas' ? M.usos.malas(el) : listas(el, v);

/* ---------- guarda-roupa, comprar e vender ---------- */
function listas(el, v) {
  const p = PARTES[v], tenho = v === 'armario';
  el.innerHTML = `${tenho && M.fotosRoupa ? '<div class="cartao" data-fotos></div>' : ''}${lojas()}
  <div class="r-corpo"><nav class="r-tipos" aria-label="Tipos de roupa"></nav>
  <div class="pilha">${v === 'vender' && M.vendas ? '<div class="cartao" data-vendas></div>' : ''}<div class="cartao" data-lista></div>
  <div class="cartao"><h2>${p.juntar}</h2><form class="form">${tenho ? `<label>Peças, uma por linha<textarea name="nome" rows="4" required placeholder="${p.ex}"></textarea></label>` : `<label>Peça<input name="nome" required maxlength="80" placeholder="${p.ex}"></label>`}<div class="par"><label>Tipo<select name="cat">${TIPOS.map(t => `<option ${t === tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${tenho ? `<label>Para que tempo<select name="clima">${CLIMAS.map(c => `<option>${c}</option>`).join('')}</select></label>` : `<label>${p.preco}<input name="preco" type="number" min="0" step="0.5" inputmode="decimal"></label>`}</div><button class="bt" style="justify-self:start">${ic('mais')} Juntar</button></form></div></div></div>`;
  const linha = x => {
    const sub = [x.cat, tenho && x.cor, tenho && x.tam, tenho && x.naoserve ? 'já não serve' : '', x.preco && !tenho ? String(x.preco).replace('.', ',') + ' €' : '', x.fim && x.onde ? 'na ' + x.onde : '', tenho && x.usada ? 'vestida a ' + M.deIso(x.usada).toLocaleDateString('pt-PT', {day: 'numeric', month: 'numeric'}) : '', tenho && M.usos.porUso(x) != null ? M.inventario.eur(Math.round(M.usos.porUso(x) * 100) / 100) + ' por vez' : ''].filter(Boolean).join(' · ');
    const bt = (a, t) => `<button class="bt" data-a="${a}" data-id="${esc(x.id)}">${t}</button>`;
    const simb = (a, i, v, t, x) => `<button class="ic r-simb" data-a="${a}" data-id="${esc(x.id)}" aria-pressed="${v}" title="${t}" aria-label="${t}: ${esc(x.nome)}">${ic(i)}</button>`, onde = tenho && M.usos.estado(x);
    const accoes = x.fim ? bt('repor', 'Repor') : tenho ? `<select class="r-clima" data-id="${esc(x.id)}" aria-label="Para que tempo é: ${esc(x.nome)}">${CLIMAS.map(c => `<option ${c === (x.clima || CLIMAS[0]) ? 'selected' : ''}>${c}</option>`).join('')}</select>${x.fora === 'arranjo' ? '' : simb('usei', 'certo', M.usos.vestiu(x, M.iso()), 'Vesti hoje', x) + simb('lavar', 'gota', x.fora === 'lavar', 'Para lavar', x)}${bt('vender', 'Pôr à venda')}` : v === 'comprar' ? bt('comprei', 'Já comprei') : bt('ficar', 'Ficar com ela') + bt('vendi', 'Já vendi');
    return `<li>${M.inventario.mini(x)}<span>${tenho ? `<button class="r-nome" data-a="ficha" data-id="${esc(x.id)}" aria-label="Abrir a ficha: ${esc(x.nome)}"><b>${esc(x.nome)}</b></button>` : `<b>${esc(x.nome)}</b>`}<small>${onde ? `<b class="r-fora">${onde}</b> ` : ''}${esc(sub)}</small></span>${accoes}<button class="ic" data-a="tirar" data-id="${esc(x.id)}" aria-label="Tirar ${esc(x.nome)}">${ic('lixo')}</button></li>`;
  };
  const pinta = () => {
    const l = M.itens('roupa').filter(x => x.lista === v), por = l.filter(x => !x.fim), conta = t => por.filter(x => !t || x.cat === t).length;
    const ve = l.filter(x => !tipo || x.cat === tipo), abertos = ve.filter(x => !x.fim), fechados = ve.filter(x => x.fim).sort((a, b) => b.fim.localeCompare(a.fim));
    $('.r-tipos', el).innerHTML = ['', ...TIPOS].map(t => `<button data-t="${t}" aria-pressed="${t === tipo}"><span>${t || 'Tudo'}</span>${conta(t) ? `<small>${conta(t)}</small>` : ''}</button>`).join('');
    $('[data-lista]', el).innerHTML = `<h2>${p.titulo}${tipo ? ': ' + tipo.toLowerCase() : ''}</h2>${abertos.length ? `<ul class="linhas">${abertos.map(linha).join('')}</ul>` : `<p>${tipo && por.length ? 'Não há nada deste tipo na lista.' : p.vazio}</p>`}${fechados.length ? `<details><summary>${p.fim} (${fechados.length})</summary><ul class="linhas">${fechados.map(linha).join('')}</ul></details>` : ''}`;
  };
  pinta(); M.quando('itens/roupa', pinta); if ($('[data-vendas]', el)) M.vendas.monta($('[data-vendas]', el)); if ($('[data-fotos]', el)) M.fotosRoupa.monta($('[data-fotos]', el));
  $('form', el).onsubmit = e => {
    e.preventDefault(); const f = M.campos(e.target), nomes = f.nome.split('\n').map(x => x.trim().slice(0, 80)).filter(Boolean); if (!nomes.length) return;
    if (tipo && f.cat !== tipo) tipo = '';
    nomes.forEach(nome => M.poeItem({tipo: 'roupa', lista: v, nome, cat: f.cat, ...(tenho ? {clima: f.clima} : {preco: +f.preco || 0})}));
    pinta(); e.target.nome.value = ''; if (e.target.preco) e.target.preco.value = ''; e.target.nome.focus();
  };
  $('.r-tipos', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; tipo = b.dataset.t; if (tipo) $('[name=cat]', el).value = tipo; pinta(); [...el.querySelectorAll('.r-tipos button')].find(x => x.dataset.t === tipo)?.focus({preventScroll: true}); };
  $('[data-lista]', el).onchange = e => { const s = e.target.closest('.r-clima'); if (s) M.junta('itens/' + s.dataset.id, {clima: s.value}); };
  $('[data-lista]', el).onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const {a, id} = b.dataset, antes = M.le('itens/' + id); if (!antes) return;
    if (a === 'ficha') return M.inventario.ficha(id);
    if (a === 'usei' || a === 'lavar') { const U = M.usos, liga = b.getAttribute('aria-pressed') !== 'true', r = a === 'usei' ? (liga ? U.veste : U.despe)([id]) : (liga ? U.paraLavar : U.lavou)([id]);
      M.avisa(a === 'usei' ? liga ? 'Vestida hoje.' : 'Já não conta como vestida hoje.' : liga ? 'Está para lavar.' : 'Lavada. Volta a entrar nas sugestões.', 'Desfazer', r.desfaz); $(`[data-a=${a}][data-id="${CSS.escape(id)}"]`, el)?.focus({preventScroll: true}); return; }
    const muda = (campos, aviso) => { campos ? M.junta('itens/' + id, campos) : M.tiraItem(id); M.avisa(aviso, 'Desfazer', () => M.poe('itens/' + id, antes)); };
    if (a === 'comprei') muda({lista: 'armario', fim: '', desde: M.iso(), ...(antes.pago == null && antes.preco ? {pago: antes.preco, estim: 1} : {})}, 'Comprada. Está agora no guarda-roupa.');
    else if (a === 'vendi') muda({fim: M.iso()}, 'Marcada como vendida.');
    else if (a === 'vender') muda({lista: 'vender'}, 'Passou para a lista de vender.');
    else if (a === 'ficar') muda({lista: 'armario'}, 'Voltou ao guarda-roupa.');
    else if (a === 'repor') muda({fim: '', venda: '', onde: ''}, 'Voltou à lista.');
    else if (a === 'tirar') muda(null, 'Peça tirada.');
  };
}

/* ---------- o conselheiro ---------- */
/* a sugestão fica em dias/<data>.vestir = {tempo, pecas, porque}, para só se pedir uma vez por dia em todos os aparelhos */
/* uma sugestão por vestir deixa de servir se alguma peça foi entretanto para lavar, para arranjar ou para vender */
const MINIMO = 3, sugestao = () => { const s = M.dia().vestir; return s && !s.vestido && s.pecas.some(id => { const x = M.le('itens/' + id); return !x || x.fora || x.lista !== 'armario' || x.naoserve; }) ? undefined : s; };
const graus = t => [t.min != null && t.max != null ? `${t.min} a ${t.max} °C` : '', t.resumo].filter(Boolean).join(', ');
const nomes = s => s.pecas.map(id => M.le('itens/' + id)?.nome).filter(Boolean);
/* no site, a previsão vem dos serviços do cartão do tempo (tempo.js); dentro do Claude, onde a página não chega a eles, vem de uma pesquisa na Web,
   que leva só a cidade e a data. As peças e a agenda vão noutro pedido, que não pesquisa */
const noSite = !!M.lig, semIA = () => noSite && !M.claude.principal?.();
async function previsao(cidade) {
  if (noSite) return M.tempoHoje(cidade);
  const x = await M.claude.pede(`Procura na Web a previsão do tempo para hoje, ${M.porExtenso(new Date())} de ${new Date().getFullYear()}, em ${cidade}. Devolve só JSON: {"min": temperatura mínima em °C, "max": temperatura máxima em °C, "resumo": "até seis palavras sobre chuva, vento e céu, em português europeu", "fonte": "endereço https da página"}. Se não encontrares a previsão deste dia para esta cidade, devolve {"min": null, "max": null}. Não adivinhes.`, {json: true, web: 'obrigatorio'}).catch(async e => { throw e?.code === 'sem' && await M.claude.disponivel() ? {pt: `Aqui o ${M.IA} não consegue procurar a previsão. Diz tu como está o tempo.`} : e; });
  const n = k => typeof x?.[k] === 'number' && Math.abs(x[k]) < 60 ? Math.round(x[k]) : null, min = n('min'), max = n('max');
  if (min == null || max == null) throw {pt: 'Não encontrei a previsão de hoje para essa cidade. Diz tu como está o tempo.'};
  return {min, max, resumo: String(x.resumo || '').slice(0, 80), fonte: /^https:\/\//.test(x.fonte || '') ? x.fonte : ''};
}
async function escolhe(tempo, recusadas) {
  const l = vestiveis(), hoje0 = M.deIso(M.iso()), ha = x => x.usada ? `, vestida há ${Math.round((hoje0 - M.deIso(x.usada)) / 864e5)} dias` : '';
  const agenda = M.agenda.doDia().map(b => `${M.hora(b.i)} ${b.t}`).join('; ');
  const x = await M.claude.pede(`És um conselheiro de roupa. Escolhe o que vestir hoje, só com peças desta lista.\n\nTempo: ${graus(tempo)}.\nAgenda do dia: ${agenda || 'nada marcado'}.\nPeças:\n${l.map((p, i) => `${i + 1}. ${p.nome} (${p.cat}${p.cor ? ', ' + p.cor : ''}; ${p.clima || CLIMAS[0]}${ha(p)})`).join('\n')}\n${recusadas?.length ? `\nJá recusei este conjunto, propõe outro: ${recusadas.join(', ')}.\n` : ''}\nMonta um conjunto completo e coerente: cores que combinem, adequado ao tempo e à agenda. Evita peças vestidas nos últimos três dias, excepto calçado e casacos. Se faltar no guarda-roupa alguma coisa essencial, diz isso no porquê, sem inventar peças. Devolve só JSON: {"pecas": [números da lista], "porque": "uma ou duas frases curtas, em português europeu, com a ortografia anterior ao acordo de 1990"}`, {json: true});
  const ids = [...new Set((Array.isArray(x?.pecas) ? x.pecas : []).map(n => l[n - 1]?.id).filter(Boolean))];
  if (!ids.length) throw {pt: 'O conselheiro não conseguiu montar um conjunto. Tenta outra vez.'};
  return {pecas: ids, porque: String(x.porque || '').slice(0, 300)};
}
let aPedir = null, falha = '', tentou = '';   /* tentou: o dia em que já se pediu sozinho, para não insistir se falhar */
function sugere(manual) {
  if (aPedir) return aPedir; falha = ''; const s = sugestao(), dia = M.iso();
  return aPedir = (async () => {
    try { const tempo = manual || s?.tempo || await previsao(M.cfg('cidade', '')); const r = await escolhe(tempo, s && nomes(s)); M.mudaDia(d => { d.vestir = {tempo, ...r}; }, dia); }
    catch (e) { falha = e?.pt || 'Não consegui fazer a sugestão. Tenta outra vez.'; }
    finally { aPedir = null; }
  })();
}
function hoje(el) {
  const pinta = () => {
    const n = vestiveis().length, s = sugestao(), ns = s && nomes(s), cidade = M.cfg('cidade', '');
    const topo = aPedir ? '<div class="cartao cor"><h2>O que vestir hoje</h2><p class="grande" role="status">A ver o tempo e o guarda-roupa…</p></div>'
      : ns?.length ? `<div class="cartao cor"><p class="nota">Hoje, ${esc(graus(s.tempo))}${s.tempo.fonte ? ` · <a href="${esc(s.tempo.fonte)}" target="_blank" rel="noopener">fonte</a>` : ''}</p><ul class="r-conjunto">${s.pecas.map(id => M.le('itens/' + id)).filter(x => x?.nome).map(x => `<li>${M.inventario.mini(x)}${esc(x.nome)}</li>`).join('')}</ul><p>${esc(s.porque)}</p><div class="acoes">${s.vestido ? `<b>${ic('certo')} Vestido hoje</b>` : `<button class="bt cheio" data-vesti>${ic('certo')} Vou vestir isto</button><button class="bt" data-outra>${ic('repetir')} Outra sugestão</button>`}</div></div>`
      : n < MINIMO ? `<div class="cartao cor"><h2>O que vestir hoje</h2><p class="grande">Regista pelo menos ${MINIMO} peças no guarda-roupa, e eu sugiro-te um conjunto por dia. ${n ? `Já tens ${n}.` : ''}</p><a class="bt cheio" href="#roupa-armario">Abrir o guarda-roupa ${ic('seta')}</a></div>`
      : semIA() ? `<div class="cartao cor"><h2>O que vestir hoje</h2><p>Tens ${n} peças no guarda-roupa. Quem escolhe o conjunto é um assistente, e ainda não ligaste nenhum. O Gemini tem um escalão gratuito.</p><button class="bt cheio" data-sv="ia">Escolher um assistente</button></div>`
      : `<div class="cartao cor"><h2>O que vestir hoje</h2><p>Tens ${n} peças no guarda-roupa. O ${M.IA} vê a previsão do tempo e escolhe um conjunto.</p><button class="bt cheio" data-pede ${cidade ? '' : 'disabled'}>Sugerir</button>${cidade ? '' : '<p class="nota">Primeiro, diz em baixo em que cidade estás.</p>'}</div>`;
    $('[data-topo]', el).innerHTML = topo + (falha && !aPedir ? `<div class="cartao"><p role="alert">${esc(falha)}</p>${n >= MINIMO && !s ? `<form class="form" data-manual><div class="par"><label>Está<select name="t"><option value="0,9">Frio, abaixo de 10 °C</option><option value="10,19">Fresco, 10 a 19 °C</option><option value="20,27">Ameno, 20 a 27 °C</option><option value="28,36">Calor, acima de 27 °C</option></select></label><label>Céu<select name="r"><option>sem chuva</option><option>chuva</option><option>vento</option></select></label></div><button class="bt" style="justify-self:start">Sugerir com este tempo</button></form>` : ''}</div>` : '') + M.usos.cartaoVesti();
  };
  el.innerHTML = `<div class="pilha" data-topo></div>
  <div class="cartao" style="margin-top:18px"><h2>Definições do conselheiro</h2><form class="form" data-cidade><div class="r-cidade"><label>Cidade<input name="cidade" maxlength="60" placeholder="Lisboa" value="${esc(M.cfg('cidade', ''))}" autocomplete="off"></label><button class="bt">Guardar</button></div></form><label class="int"><input type="checkbox" data-auto ${M.cfg('vestirAuto', true) ? 'checked' : ''}><i></i>Mostrar a sugestão todas as manhãs na página inicial</label><p class="nota">${noSite ? 'Aos serviços de tempo vai só a cidade.' : 'Na pesquisa do tempo vai só a cidade e a data.'} Para escolher o conjunto, o ${M.IA} vê o teu guarda-roupa e a agenda do dia.</p></div>
  <div style="margin-top:18px">${lojas()}</div>`;
  const pede = manual => { const p = sugere(manual); pinta(); p.then(() => el.isConnected && $('[data-topo]', el) && pinta()); };
  pinta(); M.quando('dias/', pinta); M.quando('itens/roupa', pinta); if (aPedir) aPedir.then(() => $('[data-topo]', el) && pinta());
  $('[data-topo]', el).onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if ('pede' in b.dataset || 'outra' in b.dataset) pede();
    else if ('vesti' in b.dataset) { const r = M.usos.veste(sugestao().pecas), d0 = M.iso(); M.mudaDia(d => { d.vestir = {...d.vestir, vestido: 1}; }, d0); M.avisa('Registado. Bom dia.', 'Desfazer', () => { r.desfaz(); M.mudaDia(d => { if (d.vestir) delete d.vestir.vestido; }, d0); }); }
    else if ('oque' in b.dataset) M.usos.oQueVesti(); };
  $('[data-topo]', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target), [min, max] = f.t.split(',').map(Number); pede({min, max, resumo: f.r, fonte: ''}); };
  $('[data-cidade]', el).onsubmit = e => { e.preventDefault(); const c = M.campos(e.target).cidade.trim(), antes = M.cfg('cidade', ''); M.poeCfg('cidade', c); falha = ''; if (c !== antes && sugestao() && !sugestao().vestido) M.mudaDia(d => { delete d.vestir; }); pinta(); M.avisa(c ? 'Cidade guardada.' : 'Cidade apagada.'); };
  $('[data-auto]', el).onchange = e => M.poeCfg('vestirAuto', e.target.checked);
}
/* a linha da página inicial; de manhã, a primeira vez que o painel abre, pede a sugestão sozinho */
M.vestirHoje = () => {
  if (!M.cfg('vestirAuto', true) || vestiveis().length < MINIMO) return '';
  const s = sugestao(), ns = s && nomes(s), cartao = (t, sub) => `<a class="p-brief" href="#roupa-hoje"><span>O que vestir hoje</span><b>${esc(t)}</b><small>${esc(sub)}</small></a>`;
  if (ns?.length) return cartao(ns.join(', '), graus(s.tempo));
  if (semIA()) return cartao('Falta ligar um assistente', 'É ele que escolhe o conjunto');
  if (!M.cfg('cidade', '')) return cartao('Falta dizer a cidade', 'Toca para escolher');
  if (!aPedir && tentou !== M.iso() && (M.sinc === 'sim' || (noSite && M.sinc === 'local')) && new Date().getHours() >= 5) { tentou = M.iso(); sugere(); }
  return aPedir ? cartao('A escolher um conjunto…', M.cfg('cidade', '')) : cartao('Pedir uma sugestão', falha || M.cfg('cidade', ''));
};
})();
