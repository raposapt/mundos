/* criador.js — mundos feitos pelo utilizador: peças prontas montadas pela IA a partir do que escreves ou dizes. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
const DIA = 864e5;
/* ---------- as peças ---------- */
/* Cada peça recebe (el, bloco, ctx) e desenha-se. ctx.k é a chave do mundo; ctx.i o índice do bloco. */
const guardaEm = (ctx, campo, v) => M.poeItem({id: ctx.k, tipo: 'mundo', [campo]: v});
const dados = (ctx, campo, def) => M.le('itens/' + ctx.k, {})[campo] ?? def;
const chave = (ctx, n) => `b${ctx.i}-${n}`;

M.pecas = {
  texto: {nome: 'Texto', desc: 'Um lembrete, uma regra, uma explicação.',
    pinta(el, b) { el.innerHTML = `<div class="cartao${b.destaque ? ' cor' : ''}"><h2>${esc(b.t)}</h2>${M.md(b.corpo || '')}</div>`; }},

  lista: {nome: 'Lista', desc: 'Itens para marcar. Podem repor-se todos os dias.',
    pinta(el, b, ctx) {
      const k = chave(ctx, 'l'), diario = b.diario !== false;
      const lido = () => diario ? (M.dia().listas?.[k] || {}) : dados(ctx, k, {});
      const pinta = () => { const m = lido();
        el.innerHTML = `<div class="cartao"><h2>${esc(b.t)}</h2>${b.nota ? `<p class="nota">${esc(b.nota)}</p>` : ''}<ul class="linhas">${(b.itens || []).map((x, j) => `<li><label class="int"><input type="checkbox" data-j="${j}" ${m[j] ? 'checked' : ''}><i></i><span style="${m[j] ? 'opacity:.55;text-decoration:line-through' : ''}">${esc(x)}</span></label></li>`).join('')}</ul>${diario ? '<p class="nota">Recomeça todos os dias.</p>' : `<button class="lig" data-zera>${ic('repetir')} Desmarcar tudo</button>`}</div>`; };
      pinta();
      el.onchange = e => { const c = e.target.closest('[data-j]'); if (!c) return; const m = {...lido(), [c.dataset.j]: c.checked};
        if (diario) M.mudaDia(d => { (d.listas = d.listas || {})[k] = m; }); else guardaEm(ctx, k, m); pinta(); };
      el.onclick = e => { if (e.target.closest('[data-zera]')) { guardaEm(ctx, k, {}); pinta(); } };
    }},

  sessao: {nome: 'Sessão', desc: 'Passos com cronómetro, um a seguir ao outro.',
    pinta(el, b, ctx) { el.innerHTML = `<div class="cartao"><h2>${esc(b.t)}</h2>${b.nota ? `<p class="nota">${esc(b.nota)}</p>` : ''}<div data-s></div></div>`;
      M.blocosCrono($('[data-s]', el), (b.passos || []).map(p => [p.nome, Math.max(1, p.min || 5), p.como || '']), m => M.mudaDia(d => { (d.min = d.min || {})[ctx.mundo] = (d.min?.[ctx.mundo] || 0) + m; })); }},

  cartas: {nome: 'Cartas', desc: 'Pergunta de um lado, resposta do outro.',
    pinta(el, b, ctx) {
      let i = 0, virada = false; const l = b.cartas || [];
      const pinta = () => { const c = l[i] || ['', ''];
        el.innerHTML = `<div class="carta" style="--b1:var(--c);--b2:var(--a)"><p class="nota">${esc(b.t)} · ${i + 1} de ${l.length}</p><p class="frente">${esc(c[0])}</p>${virada ? `<p class="tras">${esc(c[1])}</p>` : '<p class="tras oculta">?</p>'}<div class="acoes">${virada ? `<button class="bt cheio" data-s>Seguinte ${ic('seta')}</button>` : '<button class="bt cheio" data-v>Ver a resposta</button>'}<button class="ic" data-d aria-label="Ouvir">${ic('som')}</button></div></div>`; };
      pinta();
      el.onclick = e => { const t = e.target.closest('button'); if (!t) return;
        if ('v' in t.dataset) { virada = true; pinta(); } else if ('s' in t.dataset) { i = (i + 1) % l.length; virada = false; pinta(); }
        else if ('d' in t.dataset) M.voz.diz(l[i][virada ? 1 : 0], {lang: b.lang || 'pt-PT'}); };
    }},

  contador: {nome: 'Contador', desc: 'Um número por dia: copos de água, páginas, vendas.',
    pinta(el, b, ctx) {
      const k = chave(ctx, 'c'), hoje = () => M.dia().contas?.[k] || 0;
      const pinta = () => { const n = hoje(), alvo = b.alvo || 0;
        el.innerHTML = `<div class="cartao" style="text-align:center"><h2>${esc(b.t)}</h2><p class="grande" style="font:700 56px/1 var(--tit);margin:10px 0">${n}${alvo ? ` <span style="font-size:22px;opacity:.6">de ${alvo}</span>` : ''}</p>${alvo ? `<div class="barra" style="background:var(--line)"><i style="width:${Math.min(100, n / alvo * 100)}%"></i></div>` : ''}<div class="acoes" style="justify-content:center;margin-top:12px"><button class="bt cheio" data-n="1">${ic('mais')} ${esc(b.unidade || 'Mais um')}</button><button class="bt" data-n="-1">Tirar um</button></div></div>`; };
      pinta();
      el.onclick = e => { const t = e.target.closest('[data-n]'); if (!t) return; M.mudaDia(d => { (d.contas = d.contas || {})[k] = Math.max(0, (d.contas?.[k] || 0) + +t.dataset.n); }); pinta(); };
    }},

  notas: {nome: 'Caderno', desc: 'Um sítio para escrever. Guarda sozinho.',
    pinta(el, b, ctx) { const k = chave(ctx, 'n');
      el.innerHTML = `<div class="cartao"><h2>${esc(b.t)}</h2><textarea class="caderno" rows="${b.linhas || 8}" placeholder="${esc(b.dica || '')}" aria-label="${esc(b.t)}">${esc(dados(ctx, k, ''))}</textarea><p class="nota">Guarda sozinho.</p></div>`;
      let t; $('textarea', el).oninput = e => { clearTimeout(t); t = setTimeout(() => guardaEm(ctx, k, e.target.value), 700); }; }},

  diario: {nome: 'Registo diário', desc: 'Uma entrada por dia, com data.',
    pinta(el, b, ctx) { const k = chave(ctx, 'd');
      const pinta = () => { const h = dados(ctx, k, []);
        el.innerHTML = `<div class="cartao"><h2>${esc(b.t)}</h2><form class="form"><textarea name="x" rows="3" placeholder="${esc(b.dica || 'O que aconteceu hoje')}" required></textarea><button class="bt cheio" style="justify-self:start">Guardar</button></form>${h.length ? `<ul class="linhas" style="margin-top:12px">${h.slice(-12).reverse().map((x, j) => `<li><span><b>${esc(x.x)}</b><small>${esc(x.d)}</small></span><button class="ic" data-x="${h.length - 1 - j}" aria-label="Apagar">${ic('lixo')}</button></li>`).join('')}</ul>` : '<p class="nota" style="margin-top:10px">Ainda sem registos.</p>'}</div>`; };
      pinta();
      el.onsubmit = e => { e.preventDefault(); const v = M.campos(e.target).x.trim(); if (!v) return; guardaEm(ctx, k, [...dados(ctx, k, []), {d: M.iso(), x: v}]); pinta(); };
      el.onclick = e => { const t = e.target.closest('[data-x]'); if (t) { guardaEm(ctx, k, dados(ctx, k, []).filter((_, j) => j !== +t.dataset.x)); pinta(); } };
    }},

  ligacoes: {nome: 'Ligações', desc: 'Os sites e documentos deste mundo.',
    pinta(el, b, ctx) { el.innerHTML = `<div class="cartao"><h2>${esc(b.t)}</h2>${M.barraLigacoes(ctx.k)}</div>`; }},

  perguntar: {nome: 'Perguntar ao ' + M.IA, desc: 'Um botão que faz sempre a mesma pergunta, à tua maneira.',
    pinta(el, b, ctx) {
      el.innerHTML = `<div class="cartao"><h2>${esc(b.t)}</h2>${b.nota ? `<p>${esc(b.nota)}</p>` : ''}<form class="form"><input name="x" placeholder="${esc(b.dica || 'Escreve aqui')}" aria-label="${esc(b.t)}"><button class="bt cheio" style="justify-self:start">Perguntar</button></form><div data-r hidden></div></div>`;
      el.onsubmit = e => { e.preventDefault(); const v = M.campos(e.target).x.trim();
        M.claude.em($('[data-r]', el), `${b.prompt || 'Responde a isto'}\n\n${v}\n\nResponde em português europeu com a ortografia antiga (acordo de 1945), em prosa curta.`, {web: !!b.web, nivel: 'default'}); };
    }}
};

/* ---------- desenhar um mundo feito por ti ---------- */
M.meuMundoSpec = (el, v, id, m) => {
  const it = M.le('itens/' + m.chave, {}), sp = it.spec, sep = (sp?.seps || []).find(s => s.k === v) || sp?.seps?.[0];
  if (!sp || !sep) { el.innerHTML = `<div class="cartao cor"><h2>Mundo vazio</h2><p>Este mundo ainda não tem nada. Descreve o que queres que ele faça e eu monto-o.</p><button class="bt cheio" style="justify-self:start" data-ia>${ic('balao')} Descrever o que quero</button></div>`;
    $('[data-ia]', el).onclick = () => M.pedeMundo(m.chave); return; }
  (sep.blocos || []).forEach((b, i) => { const d = document.createElement('div'); el.appendChild(d);
    try { (M.pecas[b.peca] || M.pecas.texto).pinta(d, b, {k: m.chave, i, mundo: m.id}); } catch (x) { console.error(x); d.innerHTML = '<p class="nota">Esta peça não abriu.</p>'; } });
  const pe = document.createElement('div'); pe.className = 'acoes'; pe.innerHTML = `<button class="bt" data-ia>${ic('balao')} Pedir uma mudança</button><button class="lig" data-fim>${ic('lixo')} Apagar o mundo</button>`; el.appendChild(pe);
  $('[data-ia]', pe).onclick = () => M.pedeMundo(m.chave);
  $('[data-fim]', pe).onclick = () => { const antes = M.le('itens/' + m.chave); M.tiraItem(m.chave); M.ir('painel'); M.avisa('Mundo apagado.', 'Desfazer', () => { M.poe('itens/' + m.chave, antes); M.rota(); }); };
};

/* ---------- a IA monta o mundo ---------- */
const CORES = ['#1d6f86', '#2f6b3f', '#8a5a14', '#a33a5e', '#5b3fa0', '#444c57', '#b4562b', '#1f5a4a'];
const ESQUEMA = `Devolve SÓ um objecto JSON com esta forma, sem texto à volta:
{"nome":"até 22 caracteres","sub":"até 40 caracteres, o que este mundo serve","cor":"um de ${CORES.join(' ')}",
 "seps":[{"k":"minusculas-sem-acentos","n":"Nome do separador","blocos":[ ... ]}]}
Cada bloco é um destes, e nada mais:
{"peca":"texto","t":"título","corpo":"markdown curto","destaque":true}
{"peca":"lista","t":"título","itens":["..."],"diario":true,"nota":"opcional"}
{"peca":"sessao","t":"título","passos":[{"nome":"...","min":10,"como":"uma linha"}]}
{"peca":"cartas","t":"título","cartas":[["frente","verso"]],"lang":"pt-PT"}
{"peca":"contador","t":"título","alvo":8,"unidade":"Mais um"}
{"peca":"notas","t":"título","dica":"placeholder","linhas":8}
{"peca":"diario","t":"título","dica":"placeholder"}
{"peca":"ligacoes","t":"título"}
{"peca":"perguntar","t":"título","prompt":"a instrução fixa dada ao Claude","dica":"placeholder","nota":"opcional","web":false}
Regras: 1 a 4 separadores, 1 a 6 blocos cada. Português europeu com a ortografia antiga (acordo de 1945). Conteúdo concreto e utilizável, nada de exemplos vazios. Não inventes factos que não saibas; para conhecimento que muda, usa a peça "perguntar" com web:true.`;

/* no site dita-se com o reconhecimento de voz do próprio browser, se o tiver: as mesmas funções que o Claude dá */
const ditaBrowser = M.ditaBrowser = el => {
  const R = !window.claude?.use && (window.SpeechRecognition || window.webkitSpeechRecognition); if (!R) return null; let r = null; const o = {}, estado = s => o.s?.({state: s});
  return {onState: f => { o.s = f; }, onPartial: f => { o.p = f; }, onFinal: f => { o.f = f; }, stop: () => r?.stop(), start: () => new Promise((ok, mal) => {
    r = new R(); r.lang = 'pt-PT'; r.continuous = true; r.interimResults = true; let v; r.onstart = () => { v = setInterval(() => el.isConnected || r?.abort(), 500); estado('listening'); ok(); }; /* a janela fechou-se: o microfone também */
    r.onend = () => { clearInterval(v); r = null; estado('idle'); };
    r.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') mal({code: /not-allowed/.test(e.error) ? 'not_granted' : e.error}); };
    r.onresult = e => { let t = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) o.f?.({text: x[0].transcript.trim()}); else t += x[0].transcript; } if (t) o.p?.({text: t}); }; r.start(); })};
};
M.pedeMundo = async (chaveExistente) => {
  const it = chaveExistente ? M.le('itens/' + chaveExistente, {}) : null, mudar = !!it?.spec;
  M.folha(mudar ? `Mudar «${it.nome}»` : 'Novo mundo', `<form class="form"><label>${mudar ? 'O que queres mudar ou acrescentar' : 'Descreve o mundo que queres, como se falasses comigo'}
   <textarea name="d" rows="4" required autofocus placeholder="${mudar ? 'Acrescenta uma lista do que levar, e tira o caderno.' : 'Um mundo para a manutenção de piscinas: lista do que levar na carrinha, registo diário de cada cliente com o que fiz, e um botão para perguntar o que fazer quando a água fica turva.'}"></textarea></label>
   <div class="acoes"><button class="bt cheio">${M.ic('estrela')} Montar</button><button type="button" class="bt" data-voz hidden>${M.ic('som')} Ditar</button></div>
   <p class="nota" data-e>O ${M.IA} monta com peças prontas: listas, sessões com cronómetro, cartas, contadores, cadernos, registos, ligações e botões de pergunta. Podes mudar tudo depois.</p></form>
   <div data-pre hidden></div>`, (el, fecha) => {
    const ta = $('textarea', el), vb = $('[data-voz]', el), est = $('[data-e]', el);
    /* ditar, se o aparelho deixar */
    M.usa('dictation').then(d => { d = d || ditaBrowser(el); if (!d) return; vb.hidden = false; let on = false;
      d.onState?.(({state}) => { on = state === 'listening'; vb.innerHTML = on ? `${M.ic('parar')} Parar` : `${M.ic('som')} Ditar`; });
      d.onPartial?.(({text}) => { ta.dataset.p = text; ta.value = (ta.dataset.base || '') + text; });
      d.onFinal?.(({text}) => { ta.dataset.base = ((ta.dataset.base || '') + ' ' + text).trim() + ' '; ta.value = ta.dataset.base; });
      vb.onclick = () => { if (on) return d.stop?.(); ta.dataset.base = ta.value ? ta.value.trim() + ' ' : ''; d.start().catch(e => { est.textContent = e?.code === 'not_granted' ? 'Não autorizaste o microfone. Escreve em vez de ditar.' : 'Não consegui ligar o microfone.'; vb.hidden = e?.code === 'not_granted'; }); }; });

    $('form', el).onsubmit = async e => {
      e.preventDefault(); const d = M.campos(e.target).d.trim(); if (!d) return;
      const bt = $('button', el); bt.disabled = true; est.textContent = 'A montar o mundo…';
      try {
        const sp = await M.claude.pede(`${ESQUEMA}\n\n${mudar ? `Este é o mundo que já existe:\n${JSON.stringify({nome: it.nome, sub: it.sub, cor: it.cor, seps: it.spec.seps})}\n\nMuda-o conforme este pedido, devolvendo o objecto completo e mantendo o que não for pedido mudar:\n` : 'Monta um mundo a partir deste pedido:\n'}${d}`, {json: true, nivel: 'complex'});
        if (!sp?.seps?.length) throw {pt: 'A resposta veio sem separadores. Tenta descrever de outra maneira.'};
        mostra(el, sp, chaveExistente, fecha, d);
      } catch (x) { est.textContent = x.pt || 'Não consegui montar o mundo.'; bt.disabled = false; }
    };
  });
};
/* pré-visualização antes de guardar */
function mostra(el, sp, chaveExistente, fecha, pedido) {
  const cor = CORES.includes(sp.cor) ? sp.cor : CORES[0], nome = String(sp.nome || 'Mundo novo').slice(0, 22), sub = String(sp.sub || '').slice(0, 40);
  const seps = (sp.seps || []).slice(0, 4).map((s, i) => ({k: String(s.k || 'p' + i).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 14) || 'p' + i, n: String(s.n || 'Parte').slice(0, 20), blocos: (s.blocos || []).slice(0, 6).filter(b => M.pecas[b.peca])}));
  $('form', el).hidden = true;
  const pre = $('[data-pre]', el); pre.hidden = false;
  pre.innerHTML = `<div class="cartao cor" style="--c:${cor};--t:#fff"><h2 style="margin:0 0 4px">${esc(nome)}</h2><p style="margin:0">${esc(sub)}</p></div>
  <ul class="linhas">${seps.map(s => `<li><span><b>${esc(s.n)}</b><small>${s.blocos.map(b => esc(M.pecas[b.peca].nome.toLowerCase() + ': ' + b.t)).join(' · ') || 'vazio'}</small></span></li>`).join('')}</ul>
  <div class="acoes"><button class="bt cheio" data-ok>${M.ic('certo')} Criar</button><button class="bt" data-outra>Outra tentativa</button></div>`;
  $('[data-ok]', pre).onclick = () => { const k = M.poeItem({id: chaveExistente || undefined, tipo: 'mundo', nome, sub, cor, spec: {seps}, pedido}); fecha(); M.ir('x' + k.replace(/[^a-z0-9]/gi, '') + '-' + seps[0].k); };
  $('[data-outra]', pre).onclick = () => { pre.hidden = true; $('form', el).hidden = false; $('button', el).disabled = false; $('[data-e]', el).textContent = 'Diz o que mudar e volta a montar.'; };
}
})();
