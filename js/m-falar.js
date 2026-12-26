/* m-falar.js — Línguas, Conversa e Viagem. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
const DIA = 864e5, hoje = () => Math.floor(Date.now() / DIA);
/* repetição espaçada simples: 1, 3, 7, 16, 35 dias */
const PASSOS = [1, 3, 7, 16, 35, 75];
const est = () => M.le('estado/cartas', {}), guarda = e => M.poe('estado/cartas', e);
const devidas = k => { const e = est(), l = M.LINGUAS[k].cartas, d = hoje(); const por = l.filter(c => !e[c.id]), rev = l.filter(c => e[c.id] && e[c.id].q <= d); return {por, rev, prontas: [...rev, ...por.slice(0, Math.max(0, 12 - rev.length))]}; };
const sabidas = k => M.LINGUAS[k].cartas.filter(c => (est()[c.id]?.n || 0) >= 3).length;

M.vistas.linguas = (el, v, id) => {
  const ks = Object.keys(M.LINGUAS), k = M.LINGUAS[id] ? id : M.cfg('lingua', 'it'); if (k !== M.cfg('lingua')) M.poeCfg('lingua', k);
  const L = M.LINGUAS[k], chips = `<div class="chips">${ks.map(x => `<a href="#linguas-${v || 'cartas'}-${x}" ${x === k ? 'aria-pressed="true"' : ''}>${esc(M.LINGUAS[x].nome)}</a>`).join('')}</div>`;
  M.marca('linguas', L.nome, `#linguas-${v || 'cartas'}-${k}`);
  if (v === 'ouvir') return ouvir(el, k, chips);
  if (v === 'falar') return falar(el, k, chips);
  cartas(el, k, chips);
};
function cartas(el, k, chips) {
  const L = M.LINGUAS[k], {prontas, rev, por} = devidas(k);
  el.innerHTML = `${chips}<div data-j></div>`;
  const cx = $('[data-j]', el);
  if (!prontas.length) { cx.innerHTML = `<div class="cartao cor"><h2>Por hoje chega</h2><p>Já reviste tudo o que estava marcado para hoje. ${sabidas(k)} de ${L.cartas.length} cartas estão a entrar.</p><a class="bt" href="#linguas-ouvir-${k}">Ouvir enquanto conduzes ${ic('seta')}</a></div>${lista(k)}`; return listaLigada(cx, k); }
  let i = 0, virada = false; const baralho = [...rev, ...por.slice(0, Math.max(0, 12 - rev.length))];
  const pinta = () => {
    const c = baralho[i], e = est()[c.id], n = e?.n || 0;
    cx.innerHTML = `<div class="carta ${virada ? 'virada' : ''}" style="--b1:${L.bandeira[0]};--b2:${L.bandeira[2]}"><p class="nota">${i + 1} de ${baralho.length} · ${esc(c.g)}${n ? ` · vista ${n}×` : ' · nova'}</p>
    <p class="frente">${esc(c.pt)}</p>${virada ? `<p class="tras" lang="${L.lang.slice(0, 2)}">${esc(c.x)}</p><p class="som">${esc(c.som)}</p>` : '<p class="tras oculta">?</p>'}
    <div class="acoes">${virada ? `<button class="bt" data-r="0">Outra vez</button><button class="bt" data-r="1">Difícil</button><button class="bt cheio" data-r="2">Sabia</button>` : '<button class="bt cheio" data-vira>Ver a resposta</button>'}<button class="ic" data-diz aria-label="Ouvir">${ic('som')}</button></div></div><p class="nota">Espaço vira a carta; 1, 2 e 3 respondem. ${rev.length} para rever, ${por.length} por começar.</p>`;
    if (virada) M.voz.diz(c.x, {lang: L.lang, rate: .95});
  };
  const resp = q => { const c = baralho[i], e = {...est()}, a = e[c.id] || {n: 0}; const n = q === 0 ? 0 : Math.min(a.n + 1, PASSOS.length - 1); e[c.id] = {n, q: hoje() + (q === 0 ? 0 : q === 1 ? Math.max(1, Math.round(PASSOS[n] / 2)) : PASSOS[n])}; guarda(e);
    if (q === 0) baralho.push(c); virada = false; i++; M.mudaDia(d => { d.cartas = (d.cartas || 0) + 1; });
    if (i >= baralho.length) { M.som.bip(2); cx.innerHTML = `<div class="cartao cor"><h2>Ronda feita</h2><p>${baralho.length} cartas. ${sabidas(k)} de ${L.cartas.length} já entraram.</p><div class="acoes"><a class="bt cheio" href="#linguas-falar-${k}">Falar com o ${M.IA} ${ic('seta')}</a><button class="bt" data-outra>Outra ronda</button></div></div>`; $('[data-outra]', cx).onclick = () => cartas(el, k, chips); return; }
    pinta(); };
  cx.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('vira' in b.dataset) { virada = true; pinta(); } else if (b.dataset.r) resp(+b.dataset.r); else if (b.dataset.r === '0') resp(0); else if ('diz' in b.dataset) M.voz.diz(baralho[i].x, {lang: L.lang, rate: .9}); };
  M.teclas = e => { if (e.key === ' ') { if (!virada) { virada = true; pinta(); } return true; } if (virada && /^[123]$/.test(e.key)) { resp(+e.key - 1); return true; } return false; };
  pinta();
}
const lista = k => { const e = est(), g = {}; for (const c of M.LINGUAS[k].cartas) (g[c.g] = g[c.g] || []).push(c);
  return `<div class="cartao"><h2>Todas as frases</h2>${Object.entries(g).map(([n, l]) => `<details><summary>${esc(n)} (${l.length})</summary><ul class="linhas">${l.map(c => `<li><span><b lang="${M.LINGUAS[k].lang.slice(0, 2)}">${esc(c.x)}</b><small>${esc(c.pt)} · ${esc(c.som)}</small></span><button class="ic" data-d="${esc(c.x)}" aria-label="Ouvir">${M.ic('som')}</button>${(e[c.id]?.n || 0) >= 3 ? '<small>sabida</small>' : ''}</li>`).join('')}</ul></details>`).join('')}<p class="nota">${esc(M.LINGUAS[k].nota)}</p></div>`; };
const listaLigada = (cx, k) => { cx.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) M.voz.diz(b.dataset.d, {lang: M.LINGUAS[k].lang, rate: .9}); }); };
function ouvir(el, k, chips) {
  const L = M.LINGUAS[k]; let tocar = false, i = 0, parar = null, so = M.cfg('ouvirSo', 'todas');
  const grupos = [...new Set(L.cartas.map(c => c.g))], fila = () => so === 'todas' ? L.cartas : so === 'devidas' ? devidas(k).prontas : L.cartas.filter(c => c.g === so);
  el.innerHTML = `${chips}<div class="cartao cor"><h2>Português, pausa, ${esc(L.nome.toLowerCase())}</h2><p>Feito para o carro e para os auscultadores: ouves a frase em português, tens tempo para dizer a tua, e depois ouves a certa. O ecrã não é preciso.</p><div class="acoes"><button class="bt cheio" data-go>${ic('tocar')} Começar</button></div><p class="grande" data-agora style="min-height:2.6em"></p></div>
  <div class="cartao"><h2>O que ouvir</h2><div class="chips" data-so><button data-v="todas" aria-pressed="${so === 'todas'}">Tudo</button><button data-v="devidas" aria-pressed="${so === 'devidas'}">Só as de hoje</button>${grupos.map(g => `<button data-v="${esc(g)}" aria-pressed="${so === g}">${esc(g)}</button>`).join('')}</div></div>`;
  const ag = $('[data-agora]', el), go = $('[data-go]', el);
  const para = () => { tocar = false; clearTimeout(parar); M.voz.para(); go.innerHTML = `${ic('tocar')} Começar`; ag.textContent = ''; };
  const roda = async () => { const l = fila(); if (!tocar || !l.length) return para(); const c = l[i++ % l.length];
    ag.textContent = c.pt; await M.voz.diz(c.pt, {lang: 'pt-PT'}); if (!tocar) return;
    parar = setTimeout(async () => { if (!tocar) return; ag.textContent = `${c.pt} → ${c.x}`; await M.voz.diz(c.x, {lang: L.lang, rate: .9}); if (tocar) parar = setTimeout(roda, 900); }, 3200); };
  go.onclick = () => { if (tocar) return para(); tocar = true; i = 0; go.innerHTML = `${ic('parar')} Parar`; roda(); };
  $('[data-so]', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; so = b.dataset.v; M.poeCfg('ouvirSo', so); i = 0; $$('[data-so] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); };
  M.aoSair(para); M.teclas = e => { if (e.key === ' ') { go.click(); return true; } return false; };
}
function falar(el, k, chips) {
  const L = M.LINGUAS[k], cen = {it: ['No café, a pedir o pequeno-almoço', 'A conhecer alguém num ensaio de coro', 'A comprar uma partitura numa loja de música', 'A explicar o teu trabalho com piscinas'], fr: ['Na padaria, de manhã', 'A perguntar o caminho para o museu', 'Num baile, a convidar para dançar', 'A falar do que ensinas']}[k];
  el.innerHTML = `${chips}<div class="cartao"><h2>Conversa curta em ${esc(L.nome.toLowerCase())}</h2><p>O ${M.IA} escreve três a cinco linhas na língua, com a tradução por baixo, e deixa a última réplica para ti.</p><div class="chips" data-c>${cen.map(c => `<button data-t="${esc(c)}">${esc(c)}</button>`).join('')}</div><form class="par" style="margin-top:12px"><input name="t" placeholder="Ou escreve a situação que quiseres" aria-label="Situação"><button class="bt cheio">Criar</button></form></div><div data-r hidden></div>`;
  const vai = t => M.claude.em($('[data-r]', el), `Escreve um diálogo muito curto em ${L.nome.toLowerCase()} (3 a 5 réplicas) na situação: ${t}. Nível A2–B1, frases que se usam mesmo. Depois de cada réplica, põe entre parênteses a tradução em português europeu. No fim deixa a última réplica por completar, para o aluno responder, e sugere duas respostas possíveis. Escreve em português europeu, com a ortografia antiga (acordo de 1945), o resto do texto.`, {nivel: 'default'});
  $('[data-c]', el).onclick = e => { const b = e.target.closest('button'); if (b) vai(b.dataset.t); };
  $('form', el).onsubmit = e => { e.preventDefault(); const t = M.campos(e.target).t.trim(); if (t) vai(t); };
}

/* ---------- conversa ---------- */
M.vistas.conversa = (el, v, id) => {
  if (v === 'temas') return temas(el);
  if (v === 'claude') return falaClaude(el);
  pessoas(el);
};
function pessoas(el) {
  const l = M.itens('pessoa'), d = M.iso(), dias = p => p.visto ? Math.floor((M.deIso(d) - M.deIso(p.visto)) / DIA) : null;
  const ord = l.map(p => ({...p, h: dias(p)})).sort((a, b) => (b.h ?? 1e4) - (a.h ?? 1e4));
  el.innerHTML = `<div class="cartao cor"><h2>Falar com gente</h2><p style="margin:0">O Claude e o dot estão sempre disponíveis, e por isso é fácil deixar passar meses sem ligar a quem gostas. Esta lista existe para isso: quem está no topo é quem não vês há mais tempo.</p></div>
  <div class="cartao"><h2>Pessoas</h2>${ord.length ? `<ul class="linhas">${ord.map(p => `<li><span><b>${esc(p.nome)}</b><small>${p.h == null ? 'ainda sem registo' : p.h === 0 ? 'hoje' : p.h === 1 ? 'ontem' : `há ${p.h} dias`}${p.nota ? ' · ' + esc(p.nota) : ''}</small></span><button class="bt" data-v="${esc(p.id)}">Falei hoje</button><button class="ic" data-x="${esc(p.id)}" aria-label="Tirar">${ic('lixo')}</button></li>`).join('')}</ul>` : '<p>Junta as pessoas com quem queres manter contacto. Não é uma agenda de contactos: é uma lista de quem te faz falta.</p>'}
  <form class="form" style="margin-top:12px"><div class="par"><label>Nome<input name="nome" required maxlength="40"></label><label>Nota<input name="nota" maxlength="40" placeholder="primo, do coro, Berlim"></label></div><button class="bt" style="justify-self:start">${ic('mais')} Juntar</button></form></div>
  <div class="cartao"><h2>Onde falar</h2>${M.barraLigacoes('conversa')}</div>`;
  $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.poeItem({tipo: 'pessoa', nome: f.nome.trim(), nota: f.nota.trim()}); pessoas(el); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) { M.poeItem({id: b.dataset.v, tipo: 'pessoa', visto: M.iso()}); pessoas(el); } else if (b.dataset.x) { const a = M.le('itens/' + b.dataset.x); M.tiraItem(b.dataset.x); pessoas(el); M.avisa('Tirado da lista.', 'Desfazer', () => { M.poe('itens/' + b.dataset.x, a); pessoas(el); }); } };
}
function temas(el) {
  const n = M.nSemana(), T = M.temasConversa, g = T[n % T.length], t = g[1][Math.floor(n / T.length) % g[1].length];
  el.innerHTML = `<div class="cartao cor"><h2>Tema da semana</h2><p class="grande" style="margin:0">${esc(t)}</p><p class="nota">${esc(g[0])}</p><div class="acoes"><button class="bt cheio" data-ir>Falar sobre isto ${ic('seta')}</button></div></div>
  ${T.map(([n2, l]) => `<div class="cartao"><h2>${esc(n2)}</h2><ul class="linhas">${l.map(x => `<li><span><b>${esc(x)}</b></span><button class="bt" data-t="${esc(x)}">Falar</button></li>`).join('')}</ul></div>`).join('')}<div data-r hidden></div>`;
  const vai = x => { M.marca('conversa', x, '#conversa-temas'); M.claude.em($('[data-r]', el), `Fala comigo sobre: ${x}. Responde como um amigo que sabe do assunto e me conhece: dois ou três parágrafos, nada de listas, e acaba com uma pergunta que me faça pensar. Português europeu, ortografia antiga (acordo de 1945).`, {web: true, nivel: 'default'}); $('[data-r]', el).scrollIntoView({block: 'start', behavior: 'smooth'}); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('ir' in b.dataset) vai(t); else if (b.dataset.t) vai(b.dataset.t); };
}
function falaClaude(el) {
  const chave = 'itens/conversa-fio'; let fio = M.le(chave, {tipo: 'fio', l: []}).l || [];
  el.innerHTML = `<div class="fio" data-l aria-live="polite"></div><form class="par caixa"><input name="t" placeholder="Pergunta, conta, discute" aria-label="Mensagem" autocomplete="off"><button class="bt cheio">Enviar</button></form><div class="acoes"><button class="lig" data-limpa>${ic('lixo')} Limpar</button><a class="lig" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir o Claude inteiro ${ic('fora')}</a><a class="lig" href="https://chatgpt.com/" target="_blank" rel="noopener">dot ${ic('fora')}</a></div>`;
  const cx = $('[data-l]', el), pinta = () => { cx.innerHTML = fio.length ? fio.map(m => `<div class="m ${m.role}">${m.role === 'user' ? esc(m.content) : M.md(m.content)}</div>`).join('') : '<p class="nota">Isto é uma conversa curta, para enquanto comes ou esperas. Fica guardada aqui; para uma conversa a sério, abre o Claude.</p>'; cx.scrollTop = 1e6; };
  pinta();
  $('form', el).onsubmit = async e => {
    e.preventDefault(); const i = $('input', e.target), t = i.value.trim(); if (!t) return; i.value = ''; fio = [...fio, {role: 'user', content: t}]; pinta();
    const d = document.createElement('div'); d.className = 'm assistant'; d.innerHTML = '<p class="pensa">A pensar…</p>'; cx.appendChild(d); cx.scrollTop = 1e6;
    try { const r = await M.claude.pede([{role: 'user', content: 'Responde sempre em português europeu com a ortografia antiga (acordo de 1945), em prosa curta, dois parágrafos no máximo. Fala comigo de igual para igual, sem bajular, e contradiz-me quando eu estiver errado.'}, {role: 'assistant', content: 'Combinado.'}, ...fio.slice(-12)], {texto: x => { d.innerHTML = M.md(x); cx.scrollTop = 1e6; }});
      fio = [...fio, {role: 'assistant', content: r.text}]; M.poe(chave, {tipo: 'fio', l: fio.slice(-30)}); M.marca('conversa', t.slice(0, 48), '#conversa-claude'); pinta();
    } catch (x) { if (x?.code === 'sem-ia') return M.claude.em(d, t); /* sem quem responda aqui: escolher um, ou levar a pergunta */ d.innerHTML = `<p class="nota">${esc(x.pt || 'Não consegui responder.')}</p>`; }
  };
  $('[data-limpa]', el).onclick = () => { fio = []; M.poe(chave, {tipo: 'fio', l: []}); pinta(); };
}

/* ---------- viagem ---------- */
M.vistas.viagem = (el, v, id) => {
  if (v === 'licao') return licao(el); if (v === 'listas') return M.vistaDossiers(el, 'viagem', id);
  if (v === 'noticias') return noticias(el);
  const L = M.LINGUAS[M.cfg('lingua', 'it')], p = M.pos('leitura'), b = M.itens('livro').find(x => x.ouvindo);
  el.innerHTML = `<div class="cartao cor"><h2>30 a 60 minutos de caminho</h2><p style="margin:0">Escolhe uma coisa só e carrega antes de arrancares. Com o telemóvel no suporte e os olhos na estrada.</p></div>
  <div class="tres">${[['Ouvir ' + L.nome.toLowerCase(), 'Português, pausa, resposta. Não precisas de olhar.', `#linguas-ouvir-${M.cfg('lingua', 'it')}`, 'som'], ['Mini-lição', 'Dez minutos sobre uma coisa que te interessa, lida em voz alta.', '#viagem-licao', 'balao'], ['O que se passa no mundo', 'Resumo com fontes, para ler antes de sair.', '#viagem-noticias', 'agenda'], [b ? `Continuar «${b.nome}»` : 'Audiolivro', b ? 'Onde ficaste.' : 'Abre o teu livro e marca onde ficaste.', '#leitura-ouvir', 'tocar'], ['Falar com o ' + M.IA, 'Sobre o tema da semana.', '#conversa-temas', 'balao'], ['Música', 'Uma playlist e silêncio na cabeça.', 'https://open.spotify.com/', 'som']].map(([t, s, h, i]) => `<a class="cartao atalho-g" href="${esc(h)}" ${h[0] === 'h' ? 'target="_blank" rel="noopener"' : ''}>${ic(i)}<b>${esc(t)}</b><small>${esc(s)}</small></a>`).join('')}</div>
  <div class="cartao"><h2>Três regras</h2><ul class="resp">${M.frasesViagem.map(([a, b2]) => `<li><b>${esc(a)}.</b> ${esc(b2)}</li>`).join('')}</ul></div>`;
};
function licao(el) {
  const temas = ['regeneração de tecidos', 'matriz extracelular descelularizada', 'interfaces cérebro-máquina', 'autofagia e envelhecimento', 'imunologia dos tumores', 'biofotónica', 'edição genética CRISPR em terapia', 'mecanobiologia das células', 'o ouvido e a percepção do som', 'história da música coral', 'as línguas românicas', 'física do ténis'];
  const t = temas[(M.nSemana() + new Date().getDay()) % temas.length];
  el.innerHTML = `<div class="cartao cor"><h2>Mini-lição de hoje</h2><p class="grande" style="margin:0">${esc(t)}</p><div class="acoes"><button class="bt cheio" data-go>${ic('tocar')} Criar e ler em voz alta</button><button class="bt" data-outro>Outro tema</button></div></div><div class="chips">${temas.map(x => `<button data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div><div data-r hidden></div><div class="acoes" data-vz hidden><button class="bt" data-diz>${ic('som')} Ler em voz alta</button><button class="bt" data-para>${ic('parar')} Parar</button></div>`;
  let texto = '';
  const vai = async x => { M.marca('viagem', `Mini-lição: ${x}`, '#viagem-licao'); const r = await M.claude.em($('[data-r]', el), `Explica-me ${x} como se fosse uma mini-lição de dez minutos para ouvir no carro. Sou professor de Física e Química com formação em engenharia de tecidos: podes usar vocabulário técnico, mas conta como uma história, com o problema primeiro e a solução depois, e termina com uma pergunta em aberto. Prosa corrida, sem listas, 500 a 700 palavras. Português europeu com a ortografia antiga (acordo de 1945).`, {nivel: 'default'});
    if (r) { texto = r.text; $('[data-vz]', el).hidden = false; if (M.cfg('voz', false)) M.voz.diz(texto.replace(/[*#]/g, ''), {lang: 'pt-PT'}); } };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('go' in b.dataset) vai(t); else if (b.dataset.t) vai(b.dataset.t); else if ('outro' in b.dataset) vai(temas[Math.floor(Math.random() * temas.length)]); else if ('diz' in b.dataset) M.voz.diz(texto.replace(/[*#]/g, ''), {lang: 'pt-PT'}); else if ('para' in b.dataset) M.voz.para(); };
  M.aoSair(() => M.voz.para());
}
function noticias(el) {
  const d = M.iso(), guardado = M.le('itens/noticias-' + d);
  el.innerHTML = `<div class="cartao"><h2>O que importa esta semana</h2><p class="nota">O ${M.IA} pesquisa e cita as fontes. Sem fontes, não te dou notícias: a probabilidade de inventar é grande demais.</p><div class="acoes"><button class="bt cheio" data-go>${ic('repetir')} ${guardado ? 'Actualizar' : 'Pesquisar agora'}</button></div></div><div data-r ${guardado ? '' : 'hidden'}>${guardado ? `<div class="resp">${M.md(guardado.texto)}</div>` : ''}</div>`;
  const vai = async () => { const r = await M.claude.em($('[data-r]', el), `Hoje é ${M.porExtenso(new Date())} de ${new Date().getFullYear()}. Pesquisa e resume o que é mesmo importante desta semana, em três partes: 1) ciência, sobretudo biomedicina, engenharia de tecidos, neurociência e inteligência artificial aplicada à saúde; 2) Portugal e o mundo, o que muda a vida das pessoas; 3) uma coisa boa ou curiosa. Três a cinco linhas por parte, com a fonte de cada afirmação. Nada de especulação. Português europeu, ortografia antiga (acordo de 1945).`, {web: 'obrigatorio', nivel: 'default'});
    if (r) M.poeItem({id: 'noticias-' + d, tipo: 'resumo', texto: r.text}); M.marca('viagem', 'Resumo do mundo', '#viagem-noticias'); };
  $('[data-go]', el).onclick = vai;
}
})();
