/* m-lar.js — o mundo Casa: tarefas que se repetem, contas, arranjos e garantias.
   A comida fica na Cozinha; aqui só se mostra a lista de compras, que é a mesma. (js/casa.js é outra coisa: onde ficam os dados.) */
(() => {
const M = window.M, {$, esc, ic} = M;
/* cada linha é um registo itens/lar-…, e o campo «lista» diz de que separador é:
   tarefa {nome, zona, cada (dias; 0 = uma vez só), prox, feita, fim} · conta {nome, valor, meses, prox, dia, auto, paga}
   arranjo {nome, zona, quem, preco, fim} · garantia {nome, comprado, anos, onde} */
const ZONAS = ['Cozinha', 'Casa de banho', 'Quarto', 'Sala', 'Roupa', 'Lá fora', 'Casa toda'];
const RITMOS = [[1, 'Todos os dias'], [2, 'De 2 em 2 dias'], [3, 'De 3 em 3 dias'], [7, 'Todas as semanas'], [14, 'De 2 em 2 semanas'], [30, 'Todos os meses'], [91, 'De 3 em 3 meses'], [182, 'De 6 em 6 meses'], [365, 'Todos os anos'], [0, 'Uma vez só']];
const PERIODOS = [[1, 'Todos os meses'], [2, 'De 2 em 2 meses'], [3, 'De 3 em 3 meses'], [6, 'De 6 em 6 meses'], [12, 'Todos os anos'], [0, 'Uma vez só']];
/* ponto de partida, para quem não quer começar do zero; só entra o que a pessoa escolher */
const IDEIAS = [['Lavar roupa', 'Roupa', 3], ['Levar o lixo e a reciclagem', 'Cozinha', 2], ['Limpar a cozinha a fundo', 'Cozinha', 7], ['Limpar a casa de banho', 'Casa de banho', 7], ['Aspirar e lavar o chão', 'Casa toda', 7], ['Mudar os lençóis', 'Quarto', 14], ['Regar as plantas', 'Sala', 7], ['Limpar o pó', 'Sala', 14], ['Limpar o frigorífico', 'Cozinha', 30], ['Descalcificar a máquina e a chaleira', 'Cozinha', 91], ['Limpar o filtro do exaustor', 'Cozinha', 91], ['Lavar as janelas', 'Casa toda', 91], ['Experimentar os detectores de fumo', 'Casa toda', 182], ['Virar o colchão', 'Quarto', 182]];
const nomeDe = (l, k) => l.find(x => x[0] === +k)?.[1] || '';
const euros = n => (+n).toLocaleString('pt-PT', {style: 'currency', currency: 'EUR'});
const curta = s => M.deIso(s).toLocaleDateString('pt-PT', {day: 'numeric', month: 'short', ...(s.slice(0, 4) !== M.iso().slice(0, 4) ? {year: 'numeric'} : {})});
const falta = s => Math.round((M.deIso(s) - M.deIso(M.iso())) / 864e5);
const quando = s => { const n = falta(s); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'desde ontem' : n < 0 ? `há ${-n} dias` : n < 7 ? M.DIAS[M.deIso(s).getDay()] : curta(s); };
/* soma meses sem saltar o fim do mês: 31 de Janeiro mais um mês é o último dia de Fevereiro, e em Março volta a ser 31 */
const maisMeses = (s, n, dia) => { const d = M.deIso(s), a = new Date(d.getFullYear(), d.getMonth() + n, 1); a.setDate(Math.min(dia || d.getDate(), new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate())); return M.iso(a); };
const lar = lista => M.itens('lar').filter(x => x.lista === lista);
const porData = (a, b) => (a.prox || '9').localeCompare(b.prox || '9');
const passou = x => x.lista === 'conta' && !x.fim && x.auto && !+x.meses && x.prox < M.iso();   /* um débito de uma vez só, já feito */
/* uma conta por débito directo passa sozinha: a data que conta é a próxima, sem ninguém carregar em nada */
const contas = () => lar('conta').filter(x => !x.fim).map(x => { let p = x.prox; if (x.auto && +x.meses) while (p < M.iso()) p = maisMeses(p, +x.meses, x.dia); return {...x, prox: p}; }).filter(x => !passou(x)).sort(porData);
const tarefas = () => lar('tarefa').filter(x => !x.fim).sort(porData);
const fimGarantia = x => maisMeses(x.comprado, Math.round(x.anos * 12));

/* ---------- mudar um registo, sempre com volta atrás ---------- */
const muda = (id, campos, aviso) => { const p = 'itens/' + id, antes = M.le(p); if (!antes) return; campos ? M.junta(p, campos) : M.tiraItem(id); M.avisa(aviso, 'Desfazer', () => M.poe(p, antes)); };
const FAZ = {
  feita: x => +x.cada ? muda(x.id, {feita: M.iso(), prox: M.iso(M.mais(new Date(), +x.cada))}, `Feito. Volta ${quando(M.iso(M.mais(new Date(), +x.cada)))}.`) : muda(x.id, {feita: M.iso(), fim: M.iso()}, 'Feito.'),
  adia: x => muda(x.id, {prox: M.iso(M.mais(new Date(), 1))}, 'Fica para amanhã.'),
  paga: x => +x.meses ? muda(x.id, {paga: M.iso(), prox: maisMeses(x.prox, +x.meses, x.dia)}, `Paga. A próxima é a ${curta(maisMeses(x.prox, +x.meses, x.dia))}.`) : muda(x.id, {paga: M.iso(), fim: M.iso()}, 'Paga.'),
  arranjado: x => muda(x.id, {fim: M.iso()}, 'Arranjado.'),
  repor: x => muda(x.id, {fim: '', ...(x.lista === 'tarefa' ? {prox: M.iso()} : {})}, 'Voltou à lista.'),
  tirar: x => muda(x.id, null, 'Tirado da lista.'),
  editar: x => M.folha('Mudar', `<form class="form">${CAMPOS[x.lista](x)}<button class="bt cheio" style="justify-self:start">Guardar</button></form>`, (el, fecha) => { $('form', el).onsubmit = e => { e.preventDefault(); const v = leForm(e.target, x.lista); if (v) { M.junta('itens/' + x.id, v); fecha(); } }; })
};
/* onclick e não addEventListener: o elemento é o mesmo ao trocar de separador */
const cliques = el => { el.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const x = M.itens('lar').find(i => i.id === b.dataset.id); if (x) FAZ[b.dataset.f](x); }; };
const bt = (f, x, t, cheio) => `<button class="bt${cheio ? ' cheio' : ''}" data-f="${f}" data-id="${esc(x.id)}">${t}</button>`;
const fim = x => `<button class="ic" data-f="editar" data-id="${esc(x.id)}" aria-label="Mudar ${esc(x.nome)}">${ic('lapis')}</button><button class="ic" data-f="tirar" data-id="${esc(x.id)}" aria-label="Tirar ${esc(x.nome)}">${ic('lixo')}</button>`;
const linha = (x, sub, accoes) => `<li><span><b>${esc(x.nome)}</b><small>${esc(sub.filter(Boolean).join(' · '))}</small></span>${accoes}</li>`;
const ul = l => `<ul class="linhas">${l.join('')}</ul>`;

/* ---------- formulários: os mesmos para juntar e para mudar ---------- */
const opc = (l, v) => l.map(([k, n]) => `<option value="${k}" ${+v === k ? 'selected' : ''}>${n}</option>`).join('');
const nome = (x, r, ex) => `<label>${r}<input name="nome" required maxlength="80" value="${esc(x.nome || '')}" placeholder="${ex}"></label>`;
const zona = x => `<label>Onde<select name="zona">${ZONAS.map(z => `<option ${z === (x.zona || 'Casa toda') ? 'selected' : ''}>${z}</option>`).join('')}</select></label>`;
const data = (x, k, r) => `<label>${r}<input name="${k}" type="date" required value="${esc(x[k] || M.iso())}"></label>`;
const dinheiro = (x, k, r) => `<label>${r}<input name="${k}" type="number" min="0" step="0.01" inputmode="decimal" value="${x[k] ? esc(x[k]) : ''}"></label>`;
const CAMPOS = {
  tarefa: x => `${nome(x, 'Tarefa', 'limpar a casa de banho')}<div class="par">${zona(x)}<label>De quanto em quanto tempo<select name="cada">${opc(RITMOS, x.cada ?? 7)}</select></label></div>${data(x, 'prox', x.id ? 'Próxima vez' : 'Primeira vez')}`,
  conta: x => `${nome(x, 'Conta', 'electricidade')}<div class="par">${dinheiro(x, 'valor', 'Quanto costuma ser (€)')}<label>De quanto em quanto tempo<select name="meses">${opc(PERIODOS, x.meses ?? 1)}</select></label></div>${data(x, 'prox', 'Próximo pagamento')}<label class="int"><input type="checkbox" name="auto" ${x.auto ? 'checked' : ''}><i></i>É por débito directo</label>`,
  arranjo: x => `${nome(x, 'O que é preciso arranjar', 'torneira da cozinha a pingar')}<div class="par">${zona(x)}${dinheiro(x, 'preco', 'Orçamento (€)')}</div><label>Quem arranja, ou o contacto<input name="quem" maxlength="120" value="${esc(x.quem || '')}"></label>`,
  garantia: x => `${nome(x, 'O que compraste', 'máquina de lavar')}<div class="par">${data(x, 'comprado', 'Dia da compra')}<label>Anos de garantia<input name="anos" type="number" min="0.5" max="30" step="0.5" required value="${esc(x.anos || 3)}"></label></div><label>Loja, e onde está a factura<input name="onde" maxlength="160" value="${esc(x.onde || '')}" placeholder="factura na gaveta da entrada"></label>`
};
const leForm = (f, lista) => {
  const v = M.campos(f); v.nome = v.nome.trim(); if (!v.nome) return null;
  for (const k of ['cada', 'meses', 'valor', 'preco', 'anos']) if (k in v) v[k] = +v[k] || 0;
  if (lista === 'conta') { v.auto = f.auto.checked ? 1 : 0; v.dia = +v.prox.slice(8); }
  return v;
};

/* ---------- vistas ---------- */
M.vistas.casa = (el, v, id) => v === 'hoje' ? hoje(el) : v === 'espacos' ? espacos(el, id) : separador(el, v);

/* espaços: exemplos por divisão (js/dados-espacos.js). As divisões guardadas ficam em estado/espacos. */
const foto = ([f, t, u], i) => `<figure class="esp-f"><img src="imagens/casa/${f}.webp" alt="${esc(t)}" width="1062" height="708" ${i ? 'loading="lazy"' : ''}><figcaption>${esc(t)}. ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">Negative Space</a>` : 'Imagem criada por IA.'}</figcaption></figure>`;
function espacos(el, id) {
  const l = M.espacos, x = l.find(e => e.id === id), g = () => M.le('estado/espacos', []);
  if (!x) {
    el.innerHTML = `<p class="grande">Exemplos para cada divisão: bons para o corpo e para a cabeça, fáceis de mudar, com pouca coisa e com carácter.</p><div class="esp-g" data-e></div><div class="cartao"><h2>Que tapete escolher</h2><ul class="linhas">${M.fibras.map(([n, o, p]) => `<li><span><b>${n}</b><small>${o}</small><small>${p}</small></span></li>`).join('')}</ul><p class="nota">Nenhum tapete limpa o ar de uma casa. Arejar todos os dias e aspirar todas as semanas faz mais. Um tapete novo pode cheirar: deixa-o a arejar uns dias antes de o pôr no quarto.</p></div>`;
    const pinta = () => { const s = g(); $('[data-e]', el).innerHTML = [...l].sort((a, b) => s.includes(b.id) - s.includes(a.id)).map((e, i) => `<a class="esp-c" href="#casa-espacos-${e.id}"><img src="imagens/casa/${e.f[0][0]}.webp" alt="" width="1062" height="708" ${i > 3 ? 'loading="lazy"' : ''}><b>${e.nome}${s.includes(e.id) ? ' ' + ic('certo') : ''}</b><small>${e.ideia}</small></a>`).join(''); };
    pinta(); M.quando('estado/espacos', pinta); return;
  }
  el.innerHTML = `<a class="lig" href="#casa-espacos">${ic('esq')} Todas as divisões</a><div class="duas l"><div class="pilha">${x.f.map(foto).join('')}</div><div class="cartao"><h2>${x.nome}</h2><p class="grande">${x.ideia}</p><dl class="esp-d">${[['Para o corpo', x.corpo], ['Para a cabeça', x.mente], ['No dia-a-dia', x.uso], ['Fácil de mudar', x.muda], ['No chão', x.tapete]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h3>Por onde começar</h3><p>${x.passo}</p><div class="acoes"><button class="bt cheio" data-tarefa>${ic('mais')} Pôr nas tarefas</button><button class="bt" data-g></button></div></div></div>`;
  const b = $('[data-g]', el), pb = () => { const s = g().includes(x.id); b.setAttribute('aria-pressed', s); b.innerHTML = s ? ic('certo') + ' Guardada' : 'Guardar'; };
  b.onclick = () => { const s = g(); M.poe('estado/espacos', s.includes(x.id) ? s.filter(y => y !== x.id) : [...s, x.id]); };
  pb(); M.quando('estado/espacos', pb);
  $('[data-tarefa]', el).onclick = () => { if (lar('tarefa').some(t => t.nome === x.passo && !t.fim)) return M.avisa('Já está nas tarefas.'); M.poeItem({tipo: 'lar', lista: 'tarefa', nome: x.passo, zona: {quarto: 'Quarto', cozinha: 'Cozinha', banho: 'Casa de banho', sala: 'Sala', varanda: 'Lá fora'}[x.id] || 'Casa toda', cada: 0, prox: M.iso()}); M.avisa('Está nas tarefas de hoje.'); };
}

function hoje(el) {
  el.innerHTML = '<div class="duas l"><div class="cartao" data-t></div><div class="pilha"><div class="cartao" data-c></div><div class="cartao" data-k></div><div class="cartao" data-g></div></div></div>';
  const pT = () => {
    const l = tarefas(), ja = l.filter(x => falta(x.prox) <= 0), logo = l.filter(x => falta(x.prox) > 0 && falta(x.prox) <= 7), feitas = lar('tarefa').filter(x => x.feita === M.iso()).length;
    $('[data-t]', el).innerHTML = `<h2>O que a casa pede hoje</h2>${ja.length ? ul(ja.map(x => linha(x, [x.zona, falta(x.prox) < 0 ? 'por fazer ' + quando(x.prox) : ''], bt('feita', x, ic('certo') + ' Feito', 1) + bt('adia', x, 'Amanhã')))) : `<p class="grande">${l.length || feitas ? 'Está tudo feito por hoje.' : 'Ainda não há tarefas. Escolhe as da tua casa, e aparecem aqui no dia certo.'}</p>`}${feitas ? `<p class="nota">${feitas === 1 ? 'Uma tarefa feita hoje.' : feitas + ' tarefas feitas hoje.'}</p>` : ''}${logo.length ? `<h3 style="margin-top:18px">Nos próximos dias</h3>${ul(logo.map(x => linha(x, [quando(x.prox), x.zona], bt('feita', x, 'Já fiz'))))}` : ''}<div class="acoes"><a class="lig" href="#casa-tarefas">${l.length ? 'Todas as tarefas' : 'Escolher tarefas'} ${ic('seta')}</a></div>`;
    const c = contas().filter(x => falta(x.prox) <= 10);
    $('[data-c]', el).innerHTML = `<h2>Contas a chegar</h2>${c.length ? ul(c.map(x => linha(x, [(falta(x.prox) < 0 ? 'por pagar ' : '') + quando(x.prox), +x.valor ? euros(x.valor) : '', x.auto ? 'débito directo' : ''], x.auto ? '' : bt('paga', x, 'Já paguei')))) : `<p>${contas().length ? 'Nenhuma nos próximos dez dias.' : 'Ainda não há contas registadas.'}</p>`}<a class="lig" href="#casa-contas">Todas as contas ${ic('seta')}</a>`;
    const a = lar('arranjo').filter(x => !x.fim), g = lar('garantia').filter(x => { const n = falta(fimGarantia(x)); return n >= 0 && n <= 60; });
    $('[data-g]', el).innerHTML = `<h2>Arranjos e garantias</h2>${a.length ? `<p>${a.length === 1 ? 'Um arranjo por fazer' : a.length + ' arranjos por fazer'}: ${esc(a.slice(0, 3).map(x => x.nome).join(', '))}${a.length > 3 ? '…' : '.'}</p>` : '<p>Não há nada por arranjar.</p>'}${g.map(x => `<p><b>${esc(x.nome)}</b>: a garantia acaba a ${curta(fimGarantia(x))}.</p>`).join('')}<div class="acoes"><a class="lig" href="#casa-arranjos">Arranjos ${ic('seta')}</a><a class="lig" href="#casa-garantias">Garantias ${ic('seta')}</a></div>`;
  };
  /* a lista de compras é a da Cozinha: o que se junta aqui aparece lá */
  $('[data-k]', el).innerHTML = `<h2>Faz falta comprar</h2><p data-n></p><form class="form"><label>Juntar à lista de compras<input name="n" required maxlength="120" placeholder="detergente, lâmpadas"></label><div class="acoes"><button class="bt">${ic('mais')} Juntar</button><a class="lig" href="#cozinha-compras">Ver a lista ${ic('seta')}</a></div></form>`;
  const pK = () => { const l = M.le('estado/compras', []).filter(x => !x.ok); $('[data-n]', el).textContent = l.length ? `${l.slice(0, 5).map(x => x.n).join(', ')}${l.length > 5 ? ` e mais ${l.length - 5}` : ''}.` : 'A lista está vazia.'; };
  $('form', el).onsubmit = e => { e.preventDefault(); const n = M.campos(e.target).n.split(',').map(x => x.trim()).filter(Boolean); if (n.length) M.poe('estado/compras', [...M.le('estado/compras', []), ...n.map(x => ({n: x}))]); e.target.reset(); };
  pT(); pK(); cliques(el); M.quando('itens/lar', pT); M.quando('estado/compras', pK);
}

const SEP = {
  tarefas: {lista: 'tarefa', titulo: 'Tarefas', juntar: 'Nova tarefa', vazio: 'Ainda não há tarefas. Junta uma, ou escolhe entre as ideias.', fechados: 'Feitas',
    linha: x => linha(x, [x.zona, nomeDe(RITMOS, x.cada), falta(x.prox) < 0 ? 'por fazer ' + quando(x.prox) : quando(x.prox)], bt('feita', x, ic('certo') + ' Feito') + fim(x))},
  contas: {lista: 'conta', titulo: 'Contas', juntar: 'Nova conta', vazio: 'Ainda não há contas. Junta a renda, a luz, a água, a Internet, os seguros.', fechados: 'Pagas, sem repetição',
    linha: x => linha(x, [+x.valor ? euros(x.valor) : '', nomeDe(PERIODOS, x.meses), falta(x.prox) < 0 ? 'por pagar ' + quando(x.prox) : quando(x.prox), x.auto ? 'débito directo' : '', x.paga ? 'última paga a ' + curta(x.paga) : ''], (x.auto ? '' : bt('paga', x, 'Já paguei')) + fim(x))},
  arranjos: {lista: 'arranjo', titulo: 'Por arranjar', juntar: 'Novo arranjo', vazio: 'Não há nada por arranjar.', fechados: 'Arranjados',
    linha: x => linha(x, [x.zona, x.quem, +x.preco ? euros(x.preco) : ''], bt('arranjado', x, 'Já está') + fim(x))},
  garantias: {lista: 'garantia', titulo: 'Garantias', juntar: 'Nova garantia', vazio: 'Ainda não há nada. Junta os aparelhos que compraste, e fica escrito até quando os podes reclamar.', fechados: 'Já acabaram',
    linha: x => linha(x, [(falta(fimGarantia(x)) < 0 ? 'acabou a ' : 'até ') + curta(fimGarantia(x)), 'compra a ' + curta(x.comprado), x.onde], fim(x))}
};
function separador(el, v) {
  const s = SEP[v], t = v === 'tarefas';
  el.innerHTML = `<div class="duas l"><div class="cartao" data-lista></div><div class="pilha"><div class="cartao"><h2>${s.juntar}</h2><form class="form">${CAMPOS[s.lista]({})}<button class="bt cheio" style="justify-self:start">${ic('mais')} Juntar</button></form>${v === 'garantias' ? '<p class="nota">Em Portugal, o que se compra novo numa loja tem três anos de garantia. Nos usados pode ser menos.</p>' : ''}</div>${t ? '<div class="cartao" data-ideias></div>' : ''}</div></div>`;
  const pinta = () => {
    const l = v === 'contas' ? contas() : v === 'tarefas' ? tarefas() : v === 'garantias' ? lar('garantia').filter(x => falta(fimGarantia(x)) >= 0).sort((a, b) => fimGarantia(a).localeCompare(fimGarantia(b))) : lar('arranjo').filter(x => !x.fim);
    const f = v === 'garantias' ? lar('garantia').filter(x => falta(fimGarantia(x)) < 0) : lar(s.lista).map(x => passou(x) ? {...x, fim: x.prox} : x).filter(x => x.fim).sort((a, b) => b.fim.localeCompare(a.fim)).slice(0, 40);
    const mes = v === 'contas' ? l.reduce((n, x) => n + (+x.meses ? (+x.valor || 0) / +x.meses : 0), 0) : 0, aberto = $('details', el)?.open;
    $('[data-lista]', el).innerHTML = `<h2>${s.titulo}</h2>${mes ? `<p class="nota">Dá cerca de <b>${euros(mes)}</b> por mês, com as contas maiores repartidas pelos meses.</p>` : ''}${l.length ? ul(l.map(s.linha)) : `<p>${s.vazio}</p>`}${f.length ? `<details ${aberto ? 'open' : ''}><summary>${s.fechados} (${f.length})</summary>${ul(f.map(x => v === 'garantias' ? s.linha(x) : linha(x, ['a ' + curta(x.fim)], bt('repor', x, 'Repor') + fim(x))))}</details>` : ''}`;
    if (t) { const tem = new Set(lar('tarefa').map(x => x.nome)), i = IDEIAS.map((x, n) => [x, n]).filter(([x]) => !tem.has(x[0])); $('[data-ideias]', el).hidden = !i.length; $('[data-ideias]', el).innerHTML = `<h2>Ideias</h2><p class="nota">Um toque junta a tarefa, com um ritmo que podes mudar depois.</p><div class="chips">${i.map(([x, n]) => `<button data-i="${n}">${ic('mais')} ${x[0]}</button>`).join('')}</div>`; }
  };
  pinta(); cliques(el); M.quando('itens/lar', pinta);
  $('form', el).onsubmit = e => { e.preventDefault(); const x = leForm(e.target, s.lista); if (!x) return; M.poeItem({tipo: 'lar', lista: s.lista, ...x}); e.target.reset(); e.target.nome.focus(); };
  /* as ideias espalham-se pela semana, para não caírem todas no mesmo dia */
  if (t) $('[data-ideias]', el).onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const [n, z, c] = IDEIAS[b.dataset.i]; M.poeItem({tipo: 'lar', lista: 'tarefa', nome: n, zona: z, cada: c, prox: M.iso(M.mais(new Date(), lar('tarefa').length % Math.min(c, 7)))}); };
}

M.indice.push(() => M.espacos.map(x => ({t: x.nome, s: 'Espaços da casa', h: '#casa-espacos-' + x.id, m: 'casa'})));
M.indice.push(() => M.itens('lar').filter(x => !x.fim).map(x => ({t: x.nome, s: {tarefa: 'Tarefa da casa', conta: 'Conta', arranjo: 'Arranjo', garantia: 'Garantia'}[x.lista], h: '#casa-' + x.lista + 's', m: 'casa'})));
})();
