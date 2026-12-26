/* m-ia.js — no site, quem responde quando uma página pede um assistente: o principal, com os outros à mão em cada resposta.
   Também se pode escolher que a pergunta siga para a conta que a pessoa já tem no Claude, no ChatGPT ou no Gemini. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {esc, ic, $} = M, velha = M.claude, {falha} = L;
const todos = () => L.todas('ia'), principal = () => L.uma(L.uso('ia')) || todos()[0], nome = l => L.F[l.f].nome;
L.quandoLiga('ia', l => { if (!L.uma(L.uso('ia')) || L.uso('ia-quer') === l.f) L.poeUso('ia', l.id); L.poeUso('ia-quer', null); L.pinta?.(); M.avisa(`${nome(l)} ligado${principal().id === l.id ? ', e é o principal' : ''}.`); });
/* os modelos escrevem às vezes o JSON dentro de um bloco de código, ou com uma frase antes */
const jsonDe = t => { const s = t.replace(/^[\s\S]*?```(?:json)?\s*/i, m => /```/.test(m) ? '' : m).replace(/```[\s\S]*$/, ''); try { return JSON.parse(s); } catch {} const i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i >= 0 && j > i) try { return JSON.parse(t.slice(i, j + 1)); } catch {} throw falha('invalid_json', 'A resposta veio incompleta. Tenta outra vez.'); };
const texto = e => typeof e === 'string' ? e : e.map(m => m.content).join('\n\n');
/* levar a pergunta para uma conversa na conta da pessoa: abre com o texto escrito e, por garantia, deixa-o copiado */
const FORA = [['claude', 'Claude', 'https://claude.ai/new', 1], ['chatgpt', 'ChatGPT', 'https://chatgpt.com/', 1], ['gemini', 'Gemini', 'https://gemini.google.com/app', 0], ['huggingchat', 'HuggingChat', 'https://huggingface.co/chat/', 1], ['mistral', 'Mistral', 'https://chat.mistral.ai/chat', 1]].map(([id, n, u, q]) => ({id, n, u, q}));
/* escolhido em vez de um que responda aqui: fica em uso('ia') como «fora:claude» */
const fora = () => FORA.find(x => 'fora:' + x.id === L.uso('ia'));
/* num ecrã largo abre numa janela estreita, encostada à direita; no telemóvel, no separador ou na aplicação do serviço */
const leva = (id, t) => { const x = FORA.find(y => y.id === id), u = x.q ? x.u + '?q=' + encodeURIComponent(t) : x.u, w = 460; navigator.clipboard?.writeText(t).then(() => M.avisa(x.q ? 'A pergunta ficou copiada, caso não apareça escrita.' : `A pergunta está copiada. Cola-a no ${x.n}.`), () => {});
  open(u.length > 7000 ? x.u : u, '_blank', 'noopener' + (matchMedia('(min-width:1000px) and (pointer:fine)').matches ? `,popup,width=${w},height=${screen.availHeight},left=${(screen.availLeft || 0) + screen.availWidth - w},top=0` : '')); };
const botoesFora = () => FORA.slice(0, 3).map(x => `<button class="bt" data-leva="${x.id}">${x.n} ${ic('fora')}</button>`).join('');
const AQUI = 'Responde aqui dentro';
M.claude = {
  principal, disponivel: async () => !!principal(),
  actual: () => { const x = fora(), p = principal(); return x ? {marca: x.id, t: `${x.n}, na tua conta`} : p ? {marca: p.f, t: nome(p), falta: !!p.falta} : {marca: '', t: 'Nenhum escolhido', nada: 1}; },
  /* o ecrã de escolha. Os que se usam com a conta da pessoa não respondem aqui: levam a pergunta para lá */
  escolhe(depois) {
    const l = todos(), ops = [...FORA.map(x => ({id: 'fora:' + x.id, marca: x.id, nome: x.n, diz: x.q ? 'Abre na tua conta, com a pergunta já escrita.' : 'Abre na tua conta; a pergunta vai copiada, é só colar.', grupo: 'Com a conta que já tens, sem chave'})),
      ...l.map(x => ({id: x.id, marca: x.f, nome: nome(x), diz: 'Já ligado. ' + (x.modelo || ''), grupo: AQUI})), ...Object.values(L.F).filter(f => f.ia && !l.some(x => x.f === f.id)).map(f => ({id: '>' + f.id, marca: f.id, nome: L.nomeServico(f.id, 'ia'), diz: f.diz, grupo: AQUI}))];
    L.escolhe({titulo: 'Que assistente queres usar?', ops, actual: fora() ? L.uso('ia') : principal()?.id, nota: 'O que o Mundos faz sozinho, como escolher a roupa do dia, precisa de um que responda aqui dentro.'}, async v => {
      if (v[0] === '>') { L.poeUso('ia-quer', v.slice(1)); if (!await L.liga(v.slice(1), 'ia')) return L.poeUso('ia-quer', null); } else { L.poeUso('ia', v); L.pinta?.(); M.avisa(`Assistente: ${M.claude.actual().t}.`); }
      depois?.(); });
  },
  async pede(entrada, o = {}) {
    const l = L.uma(o.com) || principal(); if (!l) throw falha('sem-ia', fora() ? `O ${fora().n} abre na tua conta, fora do Mundos. Para isto falta um assistente que responda aqui dentro; o Gemini tem um escalão gratuito.` : 'Para isto falta escolher um assistente, em Definições, Ligações. O Gemini tem um escalão gratuito.');
    const ia = L.f(l).ia; if (o.web === 'obrigatorio' && !ia.web) throw falha('sem', `O ${nome(l)} não pesquisa na Web, e sem fontes não te vou dar notícias. Pergunta a outro assistente.`);
    const msgs = (typeof entrada === 'string' ? [{role: 'user', content: entrada}] : entrada).map(m => ({role: m.role, content: m.content})), r = await ia.pede(L.uma(l.id), {msgs, json: !!o.json, web: !!o.web && ia.web, signal: o.signal, texto: o.texto}); r.de = l.id; return o.json ? jsonDe(r.text) : r;
  },
  async em(el, entrada, o = {}) {
    const x0 = fora(), p0 = principal();
    if (!L.uma(o.com) && (x0 || !p0)) {
      el.hidden = false; el.innerHTML = `<div class="cartao ia-sem">${x0 ? `<p><b>Perguntar ao ${x0.n}.</b> ${x0.q ? 'Abre na tua conta, com a pergunta já escrita.' : 'Abre na tua conta; a pergunta vai copiada, é só colar.'} A resposta fica lá.</p><div class="acoes"><button class="bt cheio" data-leva="${x0.id}">Abrir o ${x0.n} ${ic('fora')}</button>${p0 ? `<button class="bt" data-com="${esc(p0.id)}">Responder aqui, com o ${esc(nome(p0))}</button>` : ''}<button class="lig" data-muda>Mudar de assistente</button></div>`
        : `<p><b>Ainda não escolheste um assistente.</b> Pode ser a conta que já tens no Claude, no ChatGPT ou no Gemini, ou um que responda aqui mesmo.</p><div class="acoes"><button class="bt cheio" data-muda>Escolher um assistente</button></div>`}</div>`;
      el.onclick = e => { const b = e.target.closest('[data-leva],[data-com],[data-muda]'); if (!b) return; if (b.dataset.leva) leva(b.dataset.leva, texto(entrada)); else if (b.dataset.com) M.claude.em(el, entrada, {...o, com: b.dataset.com}); else M.claude.escolhe(() => el.isConnected && M.claude.em(el, entrada, o)); }; return null; }
    const l = L.uma(o.com) || principal(); el.onclick = null; const x = await velha.em(el, entrada, {...o, com: l.id}); if (!el.isConnected) return x;
    const outros = todos().filter(y => y.id !== l.id); el.insertAdjacentHTML('beforeend', `<div class="ia-pe"><small>${x ? 'Respondeu' : 'Perguntei a'}: ${esc(nome(l))}, ${esc(L.uma(l.id)?.modelo || '')}</small>${outros.length ? `<span>Perguntar também a ${outros.map(y => `<button class="lig" data-com="${esc(y.id)}">${esc(nome(y))}</button>`).join(' ')}</span>` : ''}${x ? '' : `<span class="acoes">${botoesFora()}</span>`}</div>`);
    el.onclick = e => { const b = e.target.closest('[data-com],[data-leva]'); if (!b) return; if (b.dataset.com) M.claude.em(el, entrada, {...o, com: b.dataset.com}); else leva(b.dataset.leva, texto(entrada)); };
    return x;
  }
};

/* ---------- o cartão em Definições, Ligações ---------- */
function sIA() {
  const l = todos(), p = principal();
  const opcoes = x => { const ms = x.ms || [], tem = ms.some(m => m.id === x.modelo), livres = ms.filter(m => m.livre), resto = ms.filter(m => !m.livre), op = m => `<option value="${esc(m.id)}" ${m.id === x.modelo ? 'selected' : ''}>${esc(m.n)}</option>`; return (tem ? '' : `<option selected>${esc(x.modelo)}</option>`) + (livres.length && resto.length ? `<optgroup label="Gratuitos">${livres.map(op).join('')}</optgroup><optgroup label="Pagos">${resto.map(op).join('')}</optgroup>` : ms.map(op).join('')) + '<option value="+">Actualizar a lista…</option>'; };
  return `<h2>Assistente</h2><p class="nota">Podes ligar vários. O principal responde em todo o Mundos e, por baixo de cada resposta, perguntas também aos outros. Para responder aqui dentro é preciso uma chave, um login do OpenRouter ou o teu Ollama, porque as assinaturas do ChatGPT, do Claude e do Gemini não funcionam noutros sites. Com elas, a pergunta abre na tua conta, ao lado.</p>${fora() ? `<p class="lg-av">Agora as perguntas vão para o ${fora().n}, na tua conta.</p>` : ''}
  ${l.length ? `<div role="radiogroup" aria-label="Assistente principal">${l.map(x => `<div class="lg-r ia-r"><input type="radio" name="ia" id="ia-${esc(x.id)}" value="${esc(x.id)}" ${!fora() && p.id === x.id ? 'checked' : ''}><label for="ia-${esc(x.id)}"><b>${L.marca(x.f, 'ia')}${esc(L.nome(x))}</b><small>${!fora() && p.id === x.id ? 'Principal' : 'À mão'}${L.F[x.f].ia.web ? '' : ', sem pesquisa na Web'}${x.falta ? '. A chave não foi aceite' : ''}</small></label><select data-modelo="${esc(x.id)}" aria-label="Modelo do ${esc(nome(x))}">${opcoes(x)}</select>${x.falta ? `<button class="bt" data-entra="${esc(x.id)}">Pôr a chave outra vez</button>` : `<button class="bt" data-prova="${esc(x.id)}">Experimentar</button>`}</div>`).join('')}</div>` : ''}
  <div class="acoes"><button class="bt${l.length || fora() ? '' : ' cheio'}" data-sv="ia">${l.length || fora() ? 'Mudar de assistente' : 'Escolher um assistente'}</button>${l.length ? `<button class="bt" data-junta="ia">${ic('mais')} Ligar outro</button>` : ''}</div>`;
}
L.partes.splice(3, 0, ['ia', sIA]);
L.accoes.push((e, x) => {
  if (e.type === 'change') { if (e.target.name === 'ia') { L.poeUso('ia', e.target.value); L.pinta('ia'); M.avisa(`${nome(principal())} é agora o principal.`); return true; }
    if (x.modelo) { const l = L.uma(x.modelo), v = e.target.value; e.target.blur(); if (v !== '+') { L.poe({id: l.id, modelo: v}); return true; } L.f(l).ia.modelos(l).then(ms => { L.poe({id: l.id, ms}); M.avisa(`${ms.length} modelos.`); }, y => M.avisa(y?.pt || 'Não consegui.')).finally(() => L.pinta('ia')); return true; } return false; }
  if (x.prova) { const b = e.target.closest('button'), t = performance.now(); b.disabled = true; b.textContent = 'A perguntar…'; M.claude.pede('Responde só com a palavra: pronto', {com: x.prova}).then(r => M.avisa(`${nome(L.uma(x.prova))} respondeu em ${((performance.now() - t) / 1000).toFixed(1).replace('.', ',')} s: «${r.text.trim().slice(0, 60)}»`), y => M.avisa(y?.pt || 'Não respondeu.')).finally(() => { b.disabled = false; b.textContent = 'Experimentar'; L.pinta('ia'); }); return true; }
  return false;
});
})();
