/* m-ia.js — no site, quem responde quando uma página pede um assistente: o principal, com os outros à mão em cada resposta.
   Sem nenhum ligado, a pergunta pode seguir para a conta que a pessoa já tem no Claude, no ChatGPT ou no Gemini. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {esc, ic, $} = M, velha = M.claude, {falha} = L;
const todos = () => L.todas('ia'), principal = () => L.uma(L.uso('ia')) || todos()[0], nome = l => L.F[l.f].nome;
L.quandoLiga('ia', l => { if (!L.uma(L.uso('ia'))) L.poeUso('ia', l.id); L.pinta?.(); M.avisa(`${nome(l)} ligado${principal().id === l.id ? ', e é o principal' : ''}.`); });
/* os modelos escrevem às vezes o JSON dentro de um bloco de código, ou com uma frase antes */
const jsonDe = t => { const s = t.replace(/^[\s\S]*?```(?:json)?\s*/i, m => /```/.test(m) ? '' : m).replace(/```[\s\S]*$/, ''); try { return JSON.parse(s); } catch {} const i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i >= 0 && j > i) try { return JSON.parse(t.slice(i, j + 1)); } catch {} throw falha('invalid_json', 'A resposta veio incompleta. Tenta outra vez.'); };
const texto = e => typeof e === 'string' ? e : e.map(m => m.content).join('\n\n');
/* levar a pergunta para uma conversa na conta da pessoa: abre com o texto escrito e, por garantia, deixa-o copiado */
const FORA = [['Claude', t => 'https://claude.ai/new?q=' + encodeURIComponent(t)], ['ChatGPT', t => 'https://chatgpt.com/?q=' + encodeURIComponent(t)], ['Gemini', () => 'https://gemini.google.com/app']];
const leva = (i, t) => { navigator.clipboard?.writeText(t).then(() => M.avisa('A pergunta ficou copiada, caso não apareça escrita.'), () => {}); const u = FORA[i][1](t); open(u.length > 7000 ? FORA[i][1]('').replace(/\?q=$/, '') : u, '_blank', 'noopener'); };
const botoesFora = () => FORA.map(([n], i) => `<button class="bt" data-leva="${i}">${n} ${ic('fora')}</button>`).join('');
M.claude = {
  principal, disponivel: async () => !!principal(),
  async pede(entrada, o = {}) {
    const l = L.uma(o.com) || principal(); if (!l) throw falha('sem-ia', 'Para isto falta ligar um assistente, em Definições, Ligações. O Gemini tem um escalão gratuito.');
    const ia = L.f(l).ia; if (o.web === 'obrigatorio' && !ia.web) throw falha('sem', `O ${nome(l)} não pesquisa na Web, e sem fontes não te vou dar notícias. Pergunta a outro assistente.`);
    const msgs = (typeof entrada === 'string' ? [{role: 'user', content: entrada}] : entrada).map(m => ({role: m.role, content: m.content})), r = await ia.pede(L.uma(l.id), {msgs, json: !!o.json, web: !!o.web && ia.web, signal: o.signal, texto: o.texto}); r.de = l.id; return o.json ? jsonDe(r.text) : r;
  },
  async em(el, entrada, o = {}) {
    if (!principal()) { el.hidden = false; el.innerHTML = `<div class="cartao ia-sem"><p><b>Ainda não ligaste nenhum assistente.</b> Com um, a resposta aparece aqui mesmo. O Gemini tem um escalão gratuito.</p><div class="acoes"><a class="bt cheio" href="#definicoes-ligacoes">Ligar um assistente ${ic('seta')}</a></div><p class="nota">Ou leva esta pergunta para a conta que já tens:</p><div class="acoes">${botoesFora()}</div></div>`; el.onclick = e => { const b = e.target.closest('[data-leva]'); if (b) leva(+b.dataset.leva, texto(entrada)); }; return null; }
    const l = L.uma(o.com) || principal(); el.onclick = null; const x = await velha.em(el, entrada, {...o, com: l.id}); if (!el.isConnected) return x;
    const outros = todos().filter(y => y.id !== l.id); el.insertAdjacentHTML('beforeend', `<div class="ia-pe"><small>${x ? 'Respondeu' : 'Perguntei a'}: ${esc(nome(l))}, ${esc(L.uma(l.id)?.modelo || '')}</small>${outros.length ? `<span>Perguntar também a ${outros.map(y => `<button class="lig" data-com="${esc(y.id)}">${esc(nome(y))}</button>`).join(' ')}</span>` : ''}${x ? '' : `<span class="acoes">${botoesFora()}</span>`}</div>`);
    el.onclick = e => { const b = e.target.closest('[data-com],[data-leva]'); if (!b) return; if (b.dataset.com) M.claude.em(el, entrada, {...o, com: b.dataset.com}); else leva(+b.dataset.leva, texto(entrada)); };
    return x;
  }
};

/* ---------- o cartão em Definições, Ligações ---------- */
function sIA() {
  const l = todos(), p = principal();
  const opcoes = x => { const ms = x.ms || [], tem = ms.some(m => m.id === x.modelo), livres = ms.filter(m => m.livre), resto = ms.filter(m => !m.livre), op = m => `<option value="${esc(m.id)}" ${m.id === x.modelo ? 'selected' : ''}>${esc(m.n)}</option>`; return (tem ? '' : `<option selected>${esc(x.modelo)}</option>`) + (livres.length && resto.length ? `<optgroup label="Gratuitos">${livres.map(op).join('')}</optgroup><optgroup label="Pagos">${resto.map(op).join('')}</optgroup>` : ms.map(op).join('')) + '<option value="+">Actualizar a lista…</option>'; };
  return `<h2>Assistente</h2><p class="nota">Podes ligar vários. O principal responde em todo o Mundos e, por baixo de cada resposta, perguntas também aos outros. As assinaturas do ChatGPT, do Claude e do Gemini não funcionam noutros sites: aqui usa-se uma chave, um login do OpenRouter ou o teu Ollama.</p>
  ${l.length ? `<div role="radiogroup" aria-label="Assistente principal">${l.map(x => `<div class="lg-r ia-r"><input type="radio" name="ia" id="ia-${esc(x.id)}" value="${esc(x.id)}" ${p.id === x.id ? 'checked' : ''}><label for="ia-${esc(x.id)}"><b><i class="lg-s" aria-hidden="true">${esc(L.F[x.f].sigla)}</i>${esc(L.nome(x))}</b><small>${p.id === x.id ? 'Principal' : 'À mão'}${L.F[x.f].ia.web ? '' : ', sem pesquisa na Web'}${x.falta ? '. A chave não foi aceite' : ''}</small></label><select data-modelo="${esc(x.id)}" aria-label="Modelo do ${esc(nome(x))}">${opcoes(x)}</select>${x.falta ? `<button class="bt" data-entra="${esc(x.id)}">Pôr a chave outra vez</button>` : `<button class="bt" data-prova="${esc(x.id)}">Experimentar</button>`}</div>`).join('')}</div>` : ''}
  <div class="acoes"><button class="bt${l.length ? '' : ' cheio'}" data-junta="ia">${ic('mais')} ${l.length ? 'Ligar outro' : 'Ligar um assistente'}</button></div>`;
}
L.partes.splice(3, 0, ['ia', sIA]);
L.accoes.push((e, x) => {
  if (e.type === 'change') { if (e.target.name === 'ia') { L.poeUso('ia', e.target.value); L.pinta('ia'); M.avisa(`${nome(principal())} é agora o principal.`); return true; }
    if (x.modelo) { const l = L.uma(x.modelo), v = e.target.value; e.target.blur(); if (v !== '+') { L.poe({id: l.id, modelo: v}); return true; } L.f(l).ia.modelos(l).then(ms => { L.poe({id: l.id, ms}); M.avisa(`${ms.length} modelos.`); }, y => M.avisa(y?.pt || 'Não consegui.')).finally(() => L.pinta('ia')); return true; } return false; }
  if (x.prova) { const b = e.target.closest('button'), t = performance.now(); b.disabled = true; b.textContent = 'A perguntar…'; M.claude.pede('Responde só com a palavra: pronto', {com: x.prova}).then(r => M.avisa(`${nome(L.uma(x.prova))} respondeu em ${((performance.now() - t) / 1000).toFixed(1).replace('.', ',')} s: «${r.text.trim().slice(0, 60)}»`), y => M.avisa(y?.pt || 'Não respondeu.')).finally(() => { b.disabled = false; b.textContent = 'Experimentar'; L.pinta('ia'); }); return true; }
  return false;
});
})();
