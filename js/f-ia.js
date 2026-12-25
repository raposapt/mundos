/* f-ia.js — os assistentes que cada pessoa pode ligar no site: Gemini, OpenAI e Claude com chave própria, OpenRouter com login, e o Ollama do computador dela.
   Todos com as mesmas funções: modelos(l) devolve [{id, n, livre}], pede(l, p) devolve {text, sources, truncated}.
   p = {msgs: [{role, content}], json, web, signal, texto(tudo até agora)}. Os pedidos vão do browser directamente para o serviço. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {falha} = L, esc = M.esc;

/* ---------- ler respostas que chegam aos bocados ---------- */
const linhas = async (r, cada) => { const l = r.body.getReader(), d = new TextDecoder(); let b = ''; for (;;) { const {done, value} = await l.read(); b += done ? d.decode() : d.decode(value, {stream: true}); let i; while ((i = b.indexOf('\n')) >= 0) { const s = b.slice(0, i).replace(/\r$/, ''); b = b.slice(i + 1); if (s) cada(s); } if (done) { if (b.trim()) cada(b); return; } } };
const sse = (r, cada) => linhas(r, s => { if (!s.startsWith('data:')) return; const t = s.slice(5).trim(); if (!t || t === '[DONE]') return; let o; try { o = JSON.parse(t); } catch { return; } cada(o); });
/* o pedido e os erros, ditos de maneira que se perceba o que fazer */
const pede = async (l, url, o, quem) => {
  const r = await L.busca(url, {prazo: 12e4, ...o}, quem); if (r.ok) return r; const t = await r.text().catch(() => ''); let m = ''; try { const x = JSON.parse(t); m = x.error?.message || x.error || x.message || ''; if (Array.isArray(x)) m = x[0]?.error?.message || ''; } catch {} m = String(m).slice(0, 220); console.warn(quem, r.status, m);
  if (r.status === 401 || (r.status === 403 && !/region|country|location/i.test(m)) || (r.status === 400 && /api key/i.test(m))) { if (l.id && L.uma(l.id)) L.poe({id: l.id, falta: 'entrar'}); throw falha('entrar', `O ${quem} não aceitou a chave. Confirma-a em Definições, Ligações.`); }
  if (r.status === 402 || /insufficient_quota|billing|credit/i.test(t)) throw falha('sem-credito', `A tua conta do ${quem} não tem crédito, ou acabou o que tinhas.`);
  if (r.status === 429) throw falha('rate_limited', `O ${quem} diz que já fizeste muitos pedidos por agora. Espera um pouco, ou pergunta a outro assistente.`);
  if (r.status === 404 || /model.*not (found|exist)/i.test(m)) throw falha('modelo', `O ${quem} já não tem esse modelo. Escolhe outro em Definições, Ligações.`);
  if (r.status === 413 || /context|too (large|long|many tokens)/i.test(m)) throw falha('prompt_too_large', 'O texto é grande demais para este modelo. Usa um excerto.');
  throw falha('unavailable', r.status >= 500 ? `O ${quem} está com problemas. Tenta daqui a pouco.` : `O ${quem} recusou o pedido${m ? ': ' + m : ''}.`, {http: r.status});
};
const corpo = (o, h = {}) => ({method: 'POST', headers: {'Content-Type': 'application/json', ...h}, body: JSON.stringify(o)});
/* fontes sem repetições */
const fontes = () => { const m = new Map(); return {junta: (url, title) => { if (/^https?:\/\//.test(url || '') && !m.has(url)) m.set(url, {url, title: title || new URL(url).hostname}); }, lista: () => [...m.values()].slice(0, 12)}; };
const versao = s => (String(s).match(/\d+(?:\.\d+)?/) || ['0'])[0] * 1;
/* uma chave escrita à mão: experimenta-se pedindo a lista de modelos */
const comChave = (id, titulo, passos, dica, padrao) => l => L.formulario(titulo, `${passos}<label>Chave<input name="t" type="password" autocomplete="off" required placeholder="${dica}"></label><button class="bt cheio">Ligar</button><p class="nota">A chave fica só neste aparelho e vai directamente daqui para o serviço.</p>`, async v => {
  const n = {id, f: id, nome: '', t: v.t.trim(), falta: null}, ms = await L.F[id].ia.modelos(n); if (!ms.length) throw falha('sem', 'Essa chave não dá acesso a nenhum modelo.');
  return L.poe({...n, ms, modelo: ms.some(m => m.id === l?.modelo) ? l.modelo : padrao(ms)});
});
const fora = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

/* ---------- Gemini ---------- */
const GE = 'https://generativelanguage.googleapis.com/v1beta/';
const gemini = {
  web: true,
  async modelos(l) { const r = await (await pede(l, GE + 'models?pageSize=1000', {headers: {'x-goog-api-key': l.t}}, 'Gemini')).json(); return (r.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/.test(m.name) && !/image|tts|audio|live|embed|robotics|computer|vision|veo|imagen|exp-|customtools/i.test(m.name)).map(m => ({id: m.name.replace('models/', ''), n: m.displayName || m.name})).sort((a, b) => /latest/.test(b.id) - /latest/.test(a.id) || versao(b.id) - versao(a.id) || a.id.length - b.id.length); },
  async pede(l, p) {
    const sis = p.msgs.filter(m => m.role === 'system').map(m => m.content).join('\n'), o = {contents: p.msgs.filter(m => m.role !== 'system').map(m => ({role: m.role === 'assistant' ? 'model' : 'user', parts: [{text: m.content}]})), ...(sis ? {systemInstruction: {parts: [{text: sis}]}} : {}), ...(p.web ? {tools: [{google_search: {}}]} : p.json ? {generationConfig: {responseMimeType: 'application/json'}} : {})};
    const r = await pede(l, `${GE}models/${l.modelo}:streamGenerateContent?alt=sse`, {...corpo(o, {'x-goog-api-key': l.t}), signal: p.signal}, 'Gemini'), f = fontes(); let t = '', fim = '', nao = '';
    await sse(r, x => { const c = x.candidates?.[0]; for (const q of c?.content?.parts || []) if (q.text && !q.thought) t += q.text; for (const g of c?.groundingMetadata?.groundingChunks || []) f.junta(g.web?.uri, g.web?.title); fim = c?.finishReason || fim; nao = x.promptFeedback?.blockReason || nao; if (t) p.texto?.(t); });
    if (!t) throw falha('refused', nao || /SAFETY|PROHIBITED|RECITATION/.test(fim) ? 'O Gemini preferiu não responder a este pedido. Muda a pergunta.' : 'O Gemini não respondeu desta vez. Tenta outra vez.'); return {text: t, sources: f.lista(), truncated: fim === 'MAX_TOKENS'};
  }
};
L.fornecedor('gemini', {nome: 'Gemini', sigla: 'Ge', ia: gemini, diz: 'Da Google. Tem um escalão gratuito, com limite por dia, e não pede cartão.',
  liga: (uso, l) => ligaGe(l), entra: l => ligaGe(l)});
const ligaGe = comChave('gemini', 'Ligar o Gemini', `<ol class="resp lg-passos"><li>Abre o ${fora('https://aistudio.google.com/apikey', 'Google AI Studio')} com a tua conta Google.</li><li>«Criar chave de API», e copia-a.</li></ol>`, 'AIza…', ms => (ms.find(m => m.id === 'gemini-flash-latest') || ms.find(m => /flash(?!.*lite)/.test(m.id)) || ms[0]).id);

/* ---------- OpenAI ---------- */
const OA = 'https://api.openai.com/v1/';
const openai = {
  web: true,
  async modelos(l) { const r = await (await pede(l, OA + 'models', {headers: {Authorization: 'Bearer ' + l.t}}, 'OpenAI')).json(); return (r.data || []).filter(m => /^(gpt-|o\d|chatgpt)/.test(m.id) && !/audio|realtime|tts|transcribe|image|search|instruct|codex|embed|moderation|\d{4}-\d\d-\d\d|-\d{4}$|gpt-3|gpt-4(?!\.)/.test(m.id)).map(m => ({id: m.id, n: m.id})).sort((a, b) => versao(b.id) - versao(a.id) || a.id.length - b.id.length); },
  async pede(l, p) {
    const o = {model: l.modelo, stream: true, store: false, input: p.msgs.map(m => ({role: m.role === 'system' ? 'developer' : m.role, content: m.content})), ...(p.web ? {tools: [{type: 'web_search'}]} : {}), ...(p.json && !p.web ? {text: {format: {type: 'json_object'}}} : {})};
    const r = await pede(l, OA + 'responses', {...corpo(o, {Authorization: 'Bearer ' + l.t}), signal: p.signal}, 'OpenAI'), f = fontes(); let t = '', corte = false, mau = '';
    await sse(r, x => { if (x.type === 'response.output_text.delta') { t += x.delta; p.texto?.(t); } else if (x.type === 'response.output_text.annotation.added') f.junta(x.annotation?.url, x.annotation?.title); else if (x.type === 'response.incomplete') corte = true; else if (x.type === 'response.failed' || x.type === 'error') mau = x.response?.error?.message || x.message || 'falhou'; else if (x.type === 'response.refusal.delta') mau = 'recusou'; });
    if (!t) throw falha('refused', mau === 'recusou' ? 'O modelo da OpenAI preferiu não responder a este pedido.' : `A OpenAI não respondeu${mau ? ': ' + mau : ''}.`); return {text: t.replace(/ ?\(\[[^\]]+\]\([^)]*utm_source=openai[^)]*\)\)/g, ''), sources: f.lista(), truncated: corte};
  }
};
const ligaOA = comChave('openai', 'Ligar a OpenAI', `<ol class="resp lg-passos"><li>Abre as ${fora('https://platform.openai.com/api-keys', 'chaves da OpenAI')} e cria uma.</li></ol><p class="nota">Paga-se pelo uso e à parte: a assinatura do ChatGPT não serve aqui.</p>`, 'sk-…', ms => (ms.find(m => /^gpt-[\d.]+-mini$/.test(m.id)) || ms.find(m => /^gpt-[\d.]+$/.test(m.id)) || ms[0]).id);
L.fornecedor('openai', {nome: 'OpenAI', sigla: 'AI', ia: openai, diz: 'Os modelos do ChatGPT, com chave paga pelo uso.', liga: (uso, l) => ligaOA(l), entra: l => ligaOA(l)});

/* ---------- Claude ---------- */
const AN = 'https://api.anthropic.com/v1/', cabA = l => ({'x-api-key': l.t, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'});
const claude = {
  web: true,
  async modelos(l) { const r = await (await pede(l, AN + 'models?limit=100', {headers: cabA(l)}, 'Claude')).json(); return (r.data || []).map(m => ({id: m.id, n: m.display_name || m.id})); },
  async pede(l, p) {
    const sis = p.msgs.filter(m => m.role === 'system').map(m => m.content).join('\n'), o = {model: l.modelo, max_tokens: 8000, stream: true, messages: p.msgs.filter(m => m.role !== 'system').map(m => ({role: m.role, content: m.content})), ...(sis ? {system: sis} : {}), ...(p.web ? {tools: [{type: 'web_search_20250305', name: 'web_search', max_uses: 6}]} : {})};
    const r = await pede(l, AN + 'messages', {...corpo(o, cabA(l)), signal: p.signal}, 'Claude'), f = fontes(); let t = '', fim = '', mau = '';
    await sse(r, x => { if (x.type === 'content_block_delta') { if (x.delta?.type === 'text_delta') { t += x.delta.text; p.texto?.(t); } else if (x.delta?.type === 'citations_delta') f.junta(x.delta.citation?.url, x.delta.citation?.title); } else if (x.type === 'message_delta') fim = x.delta?.stop_reason || fim; else if (x.type === 'error') mau = x.error?.message || 'erro'; });
    if (!t) throw falha('refused', fim === 'refusal' ? 'O Claude preferiu não responder a este pedido. Muda a pergunta.' : `O Claude não respondeu${mau ? ': ' + mau : ''}.`); return {text: t, sources: f.lista(), truncated: fim === 'max_tokens'};
  }
};
const ligaCl = comChave('claude', 'Ligar o Claude', `<ol class="resp lg-passos"><li>Abre as ${fora('https://platform.claude.com/settings/keys', 'chaves da Claude Platform')} e cria uma.</li></ol><p class="nota">Paga-se pelo uso e à parte: a assinatura do Claude não serve aqui. Dentro da app do Claude o Mundos continua a usar a tua conta.</p>`, 'sk-ant-…', ms => (ms.find(m => /sonnet/.test(m.id)) || ms[0]).id);
L.fornecedor('claude', {nome: 'Claude', sigla: 'C', ia: claude, diz: 'Da Anthropic, com chave paga pelo uso.', liga: (uso, l) => ligaCl(l), entra: l => ligaCl(l)});

/* ---------- OpenRouter: um login, muitos modelos ---------- */
const OR = 'https://openrouter.ai/api/v1/';
const openrouter = {
  web: true,
  async modelos(l) { const r = await (await pede(l, OR + 'models', {headers: {Authorization: 'Bearer ' + l.t}}, 'OpenRouter')).json(), v = (r.data || []).filter(m => !m.architecture?.output_modalities || m.architecture.output_modalities.includes('text')).map(m => ({id: m.id, n: m.name || m.id, livre: /:free$/.test(m.id) || (m.pricing && +m.pricing.prompt === 0 && +m.pricing.completion === 0) ? 1 : 0})); return v.sort((a, b) => /^openrouter\//.test(b.id) - /^openrouter\//.test(a.id) || b.livre - a.livre || a.n.localeCompare(b.n)); },
  async pede(l, p) {
    const o = {model: l.modelo, stream: true, messages: p.msgs.map(m => ({role: m.role, content: m.content})), ...(p.web ? {plugins: [{id: 'web'}]} : {}), ...(p.json && !p.web ? {response_format: {type: 'json_object'}} : {})};
    const r = await pede(l, OR + 'chat/completions', {...corpo(o, {Authorization: 'Bearer ' + l.t, 'X-Title': 'Mundos'}), signal: p.signal}, 'OpenRouter'), f = fontes(); let t = '', fim = '', mau = '';
    await sse(r, x => { const c = x.choices?.[0]; if (c?.delta?.content) { t += c.delta.content; p.texto?.(t); } for (const a of c?.delta?.annotations || []) f.junta(a.url_citation?.url, a.url_citation?.title); fim = c?.finish_reason || fim; mau = x.error?.message || mau; });
    if (!t) throw falha('refused', `O OpenRouter não respondeu${mau ? ': ' + mau : ''}.`); return {text: t, sources: f.lista(), truncated: fim === 'length'};
  }
};
L.fornecedor('openrouter', {nome: 'OpenRouter', sigla: 'OR', ia: openrouter, semEstado: true, cortar: 'https://openrouter.ai/settings/keys', diz: 'Entra-se com a tua conta de lá, sem copiar chaves. Dá para centenas de modelos, alguns gratuitos.',
  async liga(uso, l) { if (!L.podeSair) throw falha('sem', 'Na cópia aberta do disco não dá para entrar no OpenRouter. Usa o site.'); const {verif, desafio} = await L.pkce(); return L.sai({f: 'openrouter', uso, verif, modelo: l?.modelo}, () => 'https://openrouter.ai/auth?' + new URLSearchParams({callback_url: L.volta, code_challenge: desafio, code_challenge_method: 'S256'})); },
  entra(l) { return this.liga('ia', l); },
  async chega(r, p) { const x = await (await pede({}, OR + 'auth/keys', corpo({code: r.code, code_verifier: p.verif, code_challenge_method: 'S256'}), 'OpenRouter')).json(); if (!x.key) throw falha('sem', 'O OpenRouter não entregou a chave.');
    const n = {id: 'openrouter', f: 'openrouter', nome: '', t: x.key, falta: null}, ms = await openrouter.modelos(n); return L.poe({...n, ms, modelo: p.modelo || (ms.find(m => m.id === 'openrouter/free') || ms.find(m => m.livre) || ms.find(m => m.id === 'openrouter/auto') || ms[0]).id}); }});

/* ---------- Ollama, no computador da pessoa ---------- */
const naRede = u => { const h = new URL(u).hostname; return /^(localhost|127\.|\[::1\])/.test(h) ? 'loopback' : /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$|^[\w-]+$/.test(h) ? 'local' : ''; };
const pedeOl = (l, cam, o = {}) => { const r = naRede(l.base); return pede(l, l.base + cam, {...o, ...(r ? {targetAddressSpace: r} : {})}, 'Ollama').catch(e => { if (e.code === 'rede') throw falha('rede', 'Não cheguei ao Ollama. Confirma que está a correr nesse computador, que lhe deste a variável OLLAMA_ORIGINS, e que o browser autorizou o acesso à rede local.'); if (e.http === 403 || e.code === 'entrar') throw falha('entrar', 'O Ollama recusou este site. Falta a variável OLLAMA_ORIGINS, e reiniciá-lo.'); throw e; }); };
const ollama = {
  web: false,
  modelos: async l => ((await (await pedeOl(l, '/api/tags')).json()).models || []).filter(m => !/embed|bge|minilm/i.test(m.name)).map(m => ({id: m.name, n: m.name.replace(/:latest$/, '') + (m.details?.parameter_size ? ` (${m.details.parameter_size})` : ''), livre: 1})),
  async pede(l, p) {
    const r = await pedeOl(l, '/api/chat', {...corpo({model: l.modelo, stream: true, messages: p.msgs.map(m => ({role: m.role, content: m.content})), ...(p.json ? {format: 'json'} : {})}), signal: p.signal, prazo: 3e5}); let t = '', corte = false, mau = '';
    await linhas(r, s => { let x; try { x = JSON.parse(s); } catch { return; } if (x.message?.content) { t += x.message.content; p.texto?.(t.replace(/^\s*<think>[\s\S]*?(<\/think>|$)/, '')); } if (x.done_reason === 'length') corte = true; mau = x.error || mau; });
    t = t.replace(/^\s*<think>[\s\S]*?<\/think>/, '').trim(); if (!t) throw falha('refused', `O Ollama não respondeu${mau ? ': ' + mau : ''}.`); return {text: t, sources: [], truncated: corte};
  }
};
const ligaOl = l => L.formulario('Ligar o Ollama', `<p>Corre no teu computador: é gratuito e nada sai daí. Não pesquisa na Web.</p><ol class="resp lg-passos"><li>No computador onde está o Ollama, abre o PowerShell e corre ${L.copiavel(`setx OLLAMA_ORIGINS "${location.origin}"`)}. No Mac ou no Linux: ${L.copiavel(`OLLAMA_ORIGINS=${location.origin} ollama serve`)}.</li><li>Fecha o Ollama no ícone ao pé do relógio e volta a abri-lo.</li><li>Ao ligar, o browser pergunta se este site pode chegar a programas do teu computador ou da tua rede. Aceita.</li></ol>
  <label>Endereço<input name="base" required value="${esc(l?.base || 'http://localhost:11434')}" autocapitalize="none" spellcheck="false"></label><button class="bt cheio">Ligar</button><p class="nota">No telemóvel, «localhost» é o próprio telemóvel. Para o usares de lá, o Ollama tem de estar num endereço https, por exemplo pelo Tailscale.</p>`, async v => {
  let base; try { const u = new URL(v.base.trim()); base = u.origin + u.pathname.replace(/\/(api\/?.*)?$/, ''); } catch { throw falha('forma', 'Esse endereço não está bem escrito.'); }
  const n = {id: 'ollama', f: 'ollama', nome: new URL(base).host.replace(/^(localhost|127\.0\.0\.1)(:11434)?$/, 'neste computador'), base, falta: null}, ms = await ollama.modelos(n); if (!ms.length) throw falha('sem', 'O Ollama respondeu, mas ainda não tem modelos. Descarrega um, por exemplo com «ollama pull gemma3».');
  return L.poe({...n, ms, modelo: ms.some(m => m.id === l?.modelo) ? l.modelo : ms[0].id});
});
L.fornecedor('ollama', {nome: 'Ollama', sigla: 'Ol', ia: ollama, diz: 'No teu computador, gratuito e privado.', liga: (uso, l) => ligaOl(l), entra: l => ligaOl(l)});
})();
