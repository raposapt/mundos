/* servicos.js — no site, escolher o serviço para cada coisa, sempre no mesmo ecrã: os dados, a agenda, o assistente, os ficheiros, cada lista.
   Abre-se com L.muda(uso, alvo), ou com qualquer botão que tenha data-sv="uso|alvo", na página onde a coisa faz falta.
   Este ficheiro só escolhe: quem liga, copia e confirma são as Ligações (m-ligacoes.js) e a casa (casa.js). */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {esc, ic, $} = M, D = M.drives, A = M.agenda, C = M.casa;
const nomeF = L.nomeServico = (f, uso) => f === 'google' ? {agenda: 'Google Agenda', correio: 'Gmail'}[uso] || 'Google Drive' : f === 'openai' && uso === 'ia' ? 'ChatGPT (OpenAI)' : L.F[f].nome;
const dizF = (f, uso) => { const d = L.F[f].diz; return typeof d === 'string' ? d : d?.[uso] || ''; };

/* ---------- o ecrã ---------- */
/* ops: [{id, marca, uso, nome, diz, grupo}]. Só se avança com uma escolhida; f(id) corre depois de a folha fechar. fim() corre se a pessoa fechar sem escolher. */
L.escolhe = ({titulo, sub = 'Podes mudar quando quiseres.', ops, actual, nota = ''}, f) => {
  let g; M.folha(titulo, `<form class="sv"><p class="sv-i">${esc(sub)}</p><div role="radiogroup" aria-label="${esc(titulo)}">${ops.map(o => { const h = o.grupo && o.grupo !== g ? `<h3>${esc(o.grupo)}</h3>` : ''; g = o.grupo || g; const eh = o.id === actual;
    return `${h}<label class="sv-o"><input type="radio" name="sv" value="${esc(o.id)}" ${eh ? 'checked autofocus' : ''}>${L.marca(o.marca, o.uso)}<span><b>${esc(o.nome)}</b>${o.diz ? `<small>${esc(o.diz)}</small>` : ''}</span>${eh ? '<em>Agora</em>' : ''}</label>`; }).join('')}</div>${nota ? `<p class="nota">${nota}</p>` : ''}<div class="sv-p"><button type="button" class="bt" data-fecha>Fechar</button><button class="bt cheio" ${ops.some(o => o.id === actual) ? '' : 'disabled'}>Continuar</button></div></form>`, (el, fecha) => {
    const fm = $('form', el), bt = $('.bt.cheio', el); fm.onchange = () => { bt.disabled = false; };
    fm.onsubmit = e => { e.preventDefault(); const v = fm.elements.sv.value; fecha(); f(v); };
  });
};
/* as contas que já servem para isto e, por baixo, os serviços por ligar. Com «outra», também os que já têm conta */
const servem = (uso, outra) => { const cs = L.todas(uso), contas = cs.map(l => ({id: l.id, marca: l.f, uso, nome: `${nomeF(l.f, uso)}`, diz: l.nome + (L.tem(l, uso) ? '' : '. Falta só a autorização para isto')})), fs = Object.values(L.F).filter(f => f[uso] && f.liga && (outra || !cs.some(l => l.f === f.id))).map(f => ({id: '>' + f.id, marca: f.id, uso, nome: nomeF(f.id, uso), diz: dizF(f.id, uso)})); return [contas, fs]; };
/* juntar um serviço a um uso que pode ter vários, ou outra conta a um que já tem uma */
L.junta = (uso, titulo) => {
  const [contas, fs] = servem(uso, true), falta = contas.filter(x => !L.tem(L.uma(x.id), uso)).map(x => ({...x, grupo: 'Uma conta que já ligaste'}));
  L.escolhe({titulo, sub: uso === 'agenda' ? 'Podes ligar vários, um de cada vez. Juntam-se todos na mesma agenda.' : undefined, ops: [...falta, ...fs.map(x => falta.length ? {...x, grupo: 'Outra'} : x)]}, v => { const l = L.uma(v); return L.liga(l ? l.f : v.slice(1), uso, l); });
};

/* ---------- cada uso ---------- */
const AQUI = {id: '', marca: 'aparelho', nome: 'Só neste aparelho', diz: 'Nada sai daqui, e nada chega dos outros aparelhos.'};
const sitio = id => { const l = L.uma(id); return !id ? {marca: 'aparelho', t: 'Só neste aparelho'} : {marca: id.split(':')[0], t: l ? nomeF(l.f, 'dados') : L.nomeDe(id), falta: !l || !!l.falta}; };
const lista = g => C.LISTAS.find(x => x[0] === g)?.[1] || '', tipo = k => D.TIPOS.find(x => x[0] === k)?.[1] || '';
/* escolher um sítio: uma conta que já há, ou um serviço que se liga agora; no fim, m-ligacoes.js pergunta e copia */
const escolheSitio = (uso, o, usa, marcaUso) => { const [contas, fs] = servem(uso), l = [...o.antes, ...contas.map(x => ({...x, grupo: 'Os que já ligaste'})), ...fs.map(x => ({...x, grupo: contas.length ? 'Outros' : undefined}))];
  if (contas.length) l.push({id: '+', marca: '', nome: 'Outra conta', diz: 'Mais uma num serviço que já usas.', grupo: 'Outros'});
  L.escolhe({titulo: o.titulo, ops: l, actual: o.actual, nota: o.nota}, v => { if (v === o.actual) return; if (v === '+') { marcaUso(); return L.junta(uso, o.titulo); } if (v[0] === '>') { marcaUso(); return L.liga(v.slice(1), uso); } return usa(v); }); };
const USOS = L.usos = {
  dados: {n: 'Os teus dados', v: () => sitio(C.lig()), muda: () => escolheSitio('dados', {titulo: 'Onde queres guardar os teus dados?', antes: [AQUI], actual: C.lig(), nota: 'O plano, os mundos, os registos e as listas. O que já tens vai junto, sem se perder nem repetir.'}, L.mudaCasa, () => L.poeUso('lista', null))},
  lista: {n: lista, v: g => ({...sitio(C.lig(g)), com: C.propria(g) == null}), muda: g => escolheSitio('dados', {titulo: `Onde queres guardar: ${lista(g)}?`, antes: [{id: '-', marca: 'resto', nome: 'Com o resto dos teus dados', diz: sitio(C.lig()).t + ', por agora.'}, AQUI], actual: C.propria(g) ?? '-', nota: 'Só muda esta lista. O que já tens vai junto.'}, v => L.mudaLista(g, v), () => L.poeUso('lista', g))},
  agenda: {n: 'Agenda', v: () => { const l = L.todas('agenda').filter(x => L.tem(x, 'agenda')); return l.length ? {marca: l[0].f, uso: 'agenda', t: l.length > 1 ? `${l.length} contas` : nomeF(l[0].f, 'agenda'), falta: l.some(x => x.falta)} : {marca: '', t: 'Nenhuma ligada', nada: 1}; }, muda: () => L.junta('agenda', 'Que agenda usas?')},
  ia: {n: 'Assistente', v: () => M.claude.actual(), muda: (_, depois) => M.claude.escolhe(depois)},
  ficheiros: {n: k => k ? 'Ficheiros: ' + tipo(k).toLowerCase() : 'Ficheiros', v: k => sitio(D.escolhida(k || '*')), muda: k => { const c = D.cfg(), t = k || '*'; escolheSitio('ficheiros', {titulo: k ? `Onde queres guardar: ${tipo(k)}?` : 'Onde queres guardar os ficheiros?', antes: [...(k ? [{id: '-', marca: 'resto', nome: 'Com os outros ficheiros', diz: sitio(D.escolhida('*')).t + ', por agora.'}] : []), {...AQUI, diz: 'Não gasta espaço em drive nenhuma, mas só se abrem aqui.'}], actual: c[t] ?? (k ? '-' : ''), nota: 'Conta para os ficheiros novos. Os que já lá estão continuam a abrir de onde estão.'}, v => { L.poeDrive(t, v); L.pinta?.(); }, () => L.poeUso('drive', t)); }},
  listas: {n: 'Listas partilhadas', v: () => { const f = preferida(); return f ? {marca: f, t: nomeF(f, 'listas')} : {marca: '', t: 'Escolhes em cada lista', nada: 1}; }, muda: () => L.escolhe({titulo: 'Onde queres as listas partilhadas?', ops: M.partilhas.servicos().map(s => ({id: s.f, marca: s.f, nome: s.nome, diz: s.diz})), actual: preferida(), nota: 'Vem já escolhido quando crias uma lista de filmes, livros ou músicas para partilhar. As que já tens ficam onde estão.'}, v => { L.poeUso('listas-f', v); L.pinta?.(); M.avisa(`As listas novas para partilhar vão para: ${nomeF(v, 'listas')}.`); })},
  artigos: {n: 'Biblioteca de artigos', v: () => { const l = L.todas('artigos')[0]; return l ? {marca: l.f, t: nomeF(l.f), falta: !!l.falta} : {marca: '', t: 'Nenhuma ligada', nada: 1}; }, muda: () => L.junta('artigos', 'Que biblioteca de artigos usas?')},
  correio: {n: 'Vendas no correio', v: () => { const l = L.todas('correio').filter(x => L.tem(x, 'correio')); return l.length ? {marca: l[0].f, uso: 'correio', t: l.length > 1 ? `${l.length} contas` : nomeF(l[0].f, 'correio'), falta: l.some(x => x.falta)} : {marca: '', t: 'Nenhum ligado', nada: 1}; }, muda: () => L.junta('correio', 'Em que correio recebes as vendas?')}
};
const preferida = L.listasEm = () => L.uso('listas-f') || (L.todas('listas').some(l => l.f === 'google' && L.tem(l, 'listas')) ? 'google' : '');
L.muda = (uso, alvo, depois) => USOS[uso].muda(alvo, depois);

/* ---------- onde se vê e se muda ---------- */
const nome = (u, a) => typeof u.n === 'function' ? u.n(a) : u.n;
const linha = s => { const [k, a] = s.split('|'), u = USOS[k], v = u.v(a); return `<li>${L.marca(v.marca, v.uso)}<span><b>${esc(nome(u, a))}</b><small>${esc(v.t)}${v.falta ? '. Falta entrar outra vez' : ''}</small></span><button class="bt" data-sv="${s}" aria-label="${v.nada ? 'Escolher' : 'Mudar'}: ${esc(nome(u, a))}">${v.nada ? 'Escolher' : 'Mudar'}</button></li>`; };
const TODOS = ['dados', 'agenda', 'ia', 'ficheiros', 'listas', 'artigos', 'correio'], tabela = () => `<ul class="linhas sv-l">${TODOS.map(linha).join('')}</ul>`;
L.partes.unshift(['servicos', () => `<h2>Os teus serviços</h2><p class="nota">Um para cada coisa, à tua escolha. Carrega em Mudar para trocar; por baixo está tudo em pormenor.</p>${tabela()}`]);
/* ao fundo de cada mundo, o que ele usa */
const MUSICA = ['lista|musica', 'ficheiros|partitura'], DELE = {cinema: ['lista|filmes', 'listas', 'ia'], leitura: ['lista|leitura', 'ficheiros|livro', 'listas'], instrumentos: MUSICA, coro: MUSICA, viagem: ['ficheiros|musica', 'listas', 'ia'], roupa: ['lista|roupa', 'correio', 'ia'], investigacao: ['lista|investigacao', 'ficheiros|artigo', 'artigos', 'ia'], cozinha: ['lista|cozinha', 'ia'], casa: ['lista|lar', 'agenda'], conversa: ['ia', 'dados'], linguas: ['dados', 'ia'], mente: ['dados', 'ia'], ensino: ['dados', 'ia']};
M.peMundo = (el, m) => {
  const pinta = () => { if (!el.isConnected) return; const h = `<span>Este mundo usa</span>${(DELE[m.id] || ['dados', 'agenda']).map(s => { const [k, a] = s.split('|'), v = USOS[k].v(a), n = nome(USOS[k], a); return `<button data-sv="${s}" aria-label="${esc(n)}: ${esc(v.t)}. Mudar">${L.marca(v.marca, v.uso)}<span><small>${esc(n)}</small><b>${esc(v.t)}</b></span></button>`; }).join('')}`; if (el._h !== h) el.innerHTML = el._h = h; };
  pinta(); L.aoMudar(pinta); M.quando('~sinc', pinta); M.quando('estado/', pinta);
};
document.addEventListener('click', e => { const b = e.target.closest?.('[data-sv]'); if (!b) return; e.preventDefault(); const [k, a] = b.dataset.sv.split('|');
  if (k === 'tudo') return M.folha('Os teus serviços', `<p class="sv-i">Podes mudar quando quiseres.</p>${tabela()}`); L.muda(k, a); });
})();
