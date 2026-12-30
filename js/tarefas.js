/* tarefas.js — apontar depressa, juntar num sítio só o que está por fazer, e encaixá-lo no tempo livre.
   O que é da Casa fica nas listas da Casa (itens/lar-…) e os passos de projecto nos do projecto (itens/tarefa-…, com «dia»). O resto são
   itens/afazer-… {texto, m (mundo), dia ('' = sem dia), dur (minutos), cada (dias; 0 = uma vez), feita, fim}.
   Quando uma tarefa tem hora, há também um bloco só desse dia, em dias/….extra, com «ref» a apontar para ela. */
(() => {
const M = window.M, A = M.agenda, {$, $$, esc, ic} = M;
const hoje = () => M.iso(), item = r => M.le('itens/' + r), nd = (d, n) => M.iso(M.mais(M.deIso(d), n)), clona = x => x == null ? null : JSON.parse(JSON.stringify(x));
const novoId = t => `${t}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, maiuscula = s => s ? s[0].toUpperCase() + s.slice(1) : s;
/* faz mudanças em registos conhecidos e devolve a função que as desfaz */
const comVolta = (ps, f) => { const antes = ps.map(p => [p, clona(M.le(p))]); f(); return () => antes.forEach(([p, v]) => v == null ? M.tira(p) : M.poe(p, v)); };
const quando = d => { const n = Math.round((M.deIso(d) - M.deIso(hoje())) / 864e5); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n < 0 ? `há ${-n} dias` : n < 7 ? M.DIAS[M.deIso(d).getDay()] : M.deIso(d).toLocaleDateString('pt-PT', {day: 'numeric', month: 'short', ...(d.slice(0, 4) !== hoje().slice(0, 4) ? {year: 'numeric'} : {})}); };
const prazo = d => { const q = quando(d); return q === 'ontem' ? 'era para ontem' : q.startsWith('há ') ? q.replace('há', 'atrasada') : q; };
const paraQuando = d => { const q = quando(d); return /feira|sábado|domingo|hoje|amanhã/.test(q) ? 'para ' + q : 'para o dia ' + q; };

/* ---------- perceber uma frase, sem perguntar a ninguém ---------- */
/* tira acentos sem mudar o comprimento, para se poder cortar a frase original nos mesmos sítios */
const lisa = s => [...s].map(c => c.length > 1 ? c : c.normalize('NFD')[0].toLowerCase()).join('');
const NUM = {um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quinze: 15, dezasseis: 16, dezassete: 17, dezoito: 18, dezanove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, noventa: 90};
const N = `(\\d{1,3}|${Object.keys(NUM).sort((a, b) => b.length - a.length).join('|')})`, num = s => s == null ? 0 : NUM[s] ?? +s;
const HORA = `${N}(?:\\s*(?::|h(?:oras?)?)\\s*(\\d{2})?)?(?:\\s*e\\s+(meia|um quarto|dez|quinze|vinte|trinta|quarenta e cinco|\\d{2}))?(?:\\s*(?:horas?)?\\s*da\\s+(manha|tarde|noite|madrugada))?(?![\\w€])`;
const MESES = M.MESES.map(lisa), SEM = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const aHora = (h, mm, e, parte) => {
  h = num(h); if (h > 23) return null; let m = +(mm || 0) + (!e ? 0 : e === 'meia' ? 30 : e === 'um quarto' ? 15 : e === 'quarenta e cinco' ? 45 : num(e)); if (m > 59) return null;
  if (h < 12 && (parte === 'tarde' || parte === 'noite')) h += 12; else if (!parte && h > 0 && h < 7) h += 12;   /* «às 3», sem mais nada, é da tarde */
  return h * 60 + m; };
const RITMO = [1, 2, 3, 7, 14, 30, 91, 182, 365], aRitmo = n => RITMO.reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a);
const INF = /^(?!jantar|lugar|mulher|colher|bar\b|mar\b|par\b)[a-z]{2,}(?:ar|er|ir|or)(?:-\w+)?\b/;

/* palavras que dizem de que mundo é; as fracas só contam se não houver outra */
const PAL = [
  ['casa', /\b(canalizador|electricista|eletricista|torneira|lampada|renda\b|condominio|agua\b|luz\b|gas\b|electricidade|eletricidade|internet\b|seguro|aspirar|lixo|reciclagem|lencois|senhorio|mobilia|jardim|plantas|factura|fatura|irs\b|imi\b|financas|maquina de lavar|frigorifico|esquentador|chave|estores|garantia)/g, /\b(pagar|limpar|arranjar|lavar|conta\b|arrumar|consertar)/g],
  ['corpo', /\b(ginasio|ioga|yoga|pilates|treinar\b|treino|alongar|alongament|correr\b|corrida|fisioterap|medic[oa]\b|dentista|consulta|analises|farmacia|vacina|exame medico|oftalmolog)/g],
  ['investigacao', /\b(artigo|paper\b|doutoramento|laboratori|experiencia|celula|hidrogel|zotero|candidatura|orientador|protocolo|bolsa\b|manuscrito|cartilagem|secretoma|investigacao|revisor)/g, /\b(rever|submeter)/g],
  ['instrumentos', /\b(guitarra|piano|violino|violoncelo|flauta|acordeao|partitura|afinar|instrumento|luthier|conservatorio)/g],
  ['coro', /\b(coro\b|ensaio|maestro|vocaliz|cantar\b|canto\b|requiem)/g],
  ['linguas', /\b(italiano|frances|ingles|alemao|espanhol|duolingo|linguas)/g],
  ['tenis', /\b(tenis\b|raquete|futebol|pingue|padel)/g], ['jiujitsu', /\b(jiu|bjj\b|quimono|kimono)/g], ['danca', /\b(danca|lindy|flamenco|salsa\b|baile|swing\b|forro\b)/g],
  ['ensino', /\b(turma|alun[oa]s?\b|testes?\b|fichas?\b|escola\b|sumario|fisica\b|quimica\b|corrigir|encarregad|explicac|10\.?o\b|11\.?o\b|12\.?o\b)/g, /\b(aulas?\b|notas\b|reuniao)/g],
  ['mente', /\b(psicologia|neurociencia|psicolog)/g],
  ['cozinha', /\b(cozinhar|receita|marmita|supermercado|mercearia|talho|peixaria|padaria|assar\b|sopa\b)/g, /\b(jantar|almoco|almocar)/g],
  ['roupa', /\b(vinted|olx\b|camisas?\b|camisola|calcas|sapatos|sapatilhas|casaco|costureira|vestido|engomar|roupa\b|encomenda)/g],
  ['cinema', /\b(filme|serie\b|cinema|netflix)/g], ['leitura', /\b(livro|ler\b|biblioteca|livraria|audiolivro)/g],
  ['viagem', /\b(viagem|bilhetes?\b|comboio|voo\b|aviao|hotel|malas?\b|passaporte)/g],
  ['conversa', /\b(aniversario|anos d[aeo]|prenda|mae\b|pai\b|avo\b|irma\b|irmao\b|amig[oa]s?\b)/g, /\b(telefonar|visitar|jantar com|almocar com|cafe com)/g]
];
const adivinha = n => {
  let melhor = '', pt = 0; const ve = (m, p) => { if (p > pt) { pt = p; melhor = m; } };
  for (const m of M.itens('mundo')) { const x = lisa(m.nome || ''); if (x.length > 2 && n.includes(x)) ve('x' + m.id.replace(/[^a-z0-9]/gi, ''), 2.5); }
  for (const [m, f, w] of PAL) if (M.mundo(m)) ve(m, (n.match(f) || []).length + (w ? (n.match(w) || []).length * .4 : 0));
  return melhor;
};
const VAZIAS = new Set('para como sobre entre projecto projeto programa anos'.split(' '));
const projectoDe = n => { const pl = new Set(n.split(/[^a-z0-9]+/)); let m = null, k = 0; for (const p of M.itens('projecto')) { if (p.fim) continue; const w = [...new Set(lisa(p.nome || '').split(/[^a-z0-9]+/))].filter(x => x.length > 4 && !VAZIAS.has(x)), q = w.filter(x => pl.has(x)).length / (w.length || 1); if (q >= .5 && q > k) { k = q; m = p; } } return m; };

/* frase -> {como: tarefa|conta|compras|bloco, texto, m, proj, dia, hora (minutos), dur, cada, valor} */
function percebe(frase) {
  let o = String(frase || '').replace(/\s+/g, ' ').trim(), n = lisa(o); const d = {como: 'tarefa', texto: '', m: '', proj: '', dia: '', hora: null, dur: 0, cada: 0, valor: 0}, H = hoje();
  const tira = (re, f) => { const x = re.exec(n); if (!x || f(x) === false) return false; o = o.slice(0, x.index) + ' ' + o.slice(x.index + x[0].length); n = lisa(o); return true; };
  const dataDe = (dia, mes, ano) => { const a = M.deIso(H); let x = new Date(ano || a.getFullYear(), mes, dia); if (x.getDate() !== dia) return ''; if (!ano && M.iso(x) < H) { x = new Date(a.getFullYear() + 1, mes, dia); if (x.getDate() !== dia) return ''; } return M.iso(x); };
  const proxDia = (w, comHoje) => { let k = (w - M.deIso(H).getDay() + 7) % 7; if (!k && !comHoje) k = 7; return nd(H, k); };

  let forcado = ''; tira(/^#?([a-z-]{3,20})(?::\s|\s*:\s*)|#([a-z-]{3,20})\b/, x => { const w = x[1] || x[2], m = M.todos().find(y => y.id === w || lisa(y.nome).startsWith(w)); if (!m) return false; forcado = m.id; });
  tira(/^(?:(?:eu )?(?:tenho (?:de|que)|preciso (?:de)?|lembra(?:-me|r(?:-me)?)? (?:de |para )?|nao (?:me )?(?:posso )?esquecer(?:-me)? (?:de )?|apontar?:? |anotar?:? ))\s*/, () => {});
  tira(/(?:€\s*(\d+(?:[.,]\d{1,2})?)|\b(?:de |sao |por )?(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b))/, x => { d.valor = +(x[1] || x[2]).replace(',', '.'); });
  /* repetições */
  tira(/\b(?:todos os dias|diariamente|cada dia)\b/, () => { d.cada = 1; }) || tira(/\b(?:todas as semanas|cada semana|semanalmente)\b/, () => { d.cada = 7; }) || tira(/\b(?:todos os meses|cada mes|mensalmente)\b/, () => { d.cada = 30; }) || tira(/\b(?:todos os anos|anualmente)\b/, () => { d.cada = 365; })
  || tira(new RegExp(`\\bde ${N} em ${N} (dias?|semanas?|mes(?:es)?|anos?)\\b`), x => { d.cada = aRitmo(num(x[2]) * {d: 1, s: 7, m: 30.4, a: 365}[x[3][0]]); })
  || tira(/\b(?:todas as |todos os |as |aos )(segunda|terca|quarta|quinta|sexta|sabado|domingo)s(?:[- ]feiras?)?\b/, x => { d.cada = 7; d.dia = proxDia(SEM.indexOf(x[1]), true); });
  /* daqui a… */
  tira(new RegExp(`\\b(?:daqui a|dentro de) ${N} (minutos?|min|horas?|dias?|semanas?|mes(?:es)?)\\b`), x => { const q = num(x[1]), u = x[2]; if (/^h|^mi/.test(u)) { const t = new Date(Date.now() + q * (u[0] === 'h' ? 36e5 : 6e4)); d.dia = M.iso(t); d.hora = Math.round((t.getHours() * 60 + t.getMinutes()) / 5) * 5 % 1440; } else if (u[0] === 'm') { const a = M.deIso(H), t = new Date(a.getFullYear(), a.getMonth() + q, 1); t.setDate(Math.min(a.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); d.dia = M.iso(t); } else d.dia = nd(H, q * (u[0] === 's' ? 7 : 1)); });
  /* horas: das 15 às 17; às 15h30; ao meio-dia; 15:30 */
  tira(new RegExp(`\\b(?:das?|entre as) ${HORA}\\s+(?:as|ate as|e as|a) ${HORA}`), x => { const f = aHora(x[5], x[6], x[7], x[8]); let i = aHora(x[1], x[2], x[3], x[4] || x[8]); if (i == null || f == null) return false; if (i >= f && i >= 720 && !x[4]) i -= 720; if (f <= i) return false; d.hora = i; d.dur = f - i; });
  if (d.hora == null) tira(/\b(?:ao |pelo )?meio[- ]dia(\s+e\s+meia)?\b/, x => { d.hora = x[1] ? 750 : 720; });
  if (d.hora == null) tira(new RegExp(`\\b(?:as|a|pelas|(?:a partir|antes|depois) das|por volta das|ate as) ${HORA}`), x => {
    /* «comprar as 3 cadeiras»: sem acento, só é hora se trouxer «h», minutos ou a parte do dia */
    const nu = /^(as|a) /.test(x[0]), certo = /^à/i.test(o.slice(x.index)) || !nu || x[2] || x[3] || x[4] || /\d\s*(h|:)|horas/.test(x[0]) || !n.slice(x.index + x[0].length).trim(); if (!certo) return false; const h = aHora(x[1], x[2], x[3], x[4]); if (h == null) return false; d.hora = h; });
  if (d.hora == null) tira(/\b(\d{1,2})\s*([:h])\s*(\d{2})\b/, x => { if (+x[3] > 59 || +x[1] > 23) return false; if (x[2] === 'h' && +x[1] < 7) d.dur = +x[1] * 60 + +x[3]; else d.hora = +x[1] * 60 + +x[3]; });
  if (d.hora == null) tira(/\b(\d{1,2})\s*h\b/, x => { if (+x[1] > 23) return false; if (+x[1] < 7) d.dur = +x[1] * 60; else d.hora = +x[1] * 60; });
  if (d.hora == null) tira(new RegExp(`(?:^|\\s)${N} da (manha|tarde|noite)\\b`), x => { const h = aHora(x[1], 0, '', x[2]); if (h == null) return false; d.hora = h; });
  /* quanto demora */
  if (!d.dur) tira(new RegExp(`\\b(?:(?:durante|demora|leva|cerca de|por|uns|umas)\\s+)*(?:(meia hora)|(?:uma )?(hora e meia)|${N} ?h(?:oras?)?(?: e (meia|${N.slice(1, -1)})(?: ?min(?:utos?)?)?)?|${N} ?min(?:utos?)?)\\b`), x => { d.dur = x[1] ? 30 : x[2] ? 90 : x[3] ? num(x[3]) * 60 + (x[4] ? x[4] === 'meia' ? 30 : num(x[4]) : 0) : num(x[5]); });
  /* dias */
  const ANTES = '(?:\\b(?:ja|logo|ate|para|a|ao|o|na|no|em|esta|este|d[ae]|proxim[ao])\\s+)*';
  if (!d.dia) {
    tira(new RegExp(ANTES + `\\b(\\d{1,2}) de (${MESES.join('|')})(?: de (\\d{4}))?\\b`), x => { const k = dataDe(+x[1], MESES.indexOf(x[2]), +x[3] || 0); if (!k) return false; d.dia = k; })
    || tira(new RegExp(ANTES + '\\b(\\d{1,2})[/](\\d{1,2})(?:[/](\\d{4}))?\\b'), x => { const k = +x[2] >= 1 && +x[2] <= 12 && dataDe(+x[1], +x[2] - 1, +x[3] || 0); if (!k) return false; d.dia = k; })
    || tira(new RegExp(ANTES + '\\bdia (\\d{1,2})\\b'), x => { const a = M.deIso(H), v = +x[1]; if (v < 1 || v > 31) return false; for (let k = v < a.getDate() ? 1 : 0; k < 4; k++) { const t = new Date(a.getFullYear(), a.getMonth() + k, v); if (t.getDate() === v) { d.dia = M.iso(t); return; } } return false; })
    || tira(new RegExp(ANTES + '\\bdepois de amanha\\b'), () => { d.dia = nd(H, 2); }) || tira(new RegExp(ANTES + '\\bamanha\\b'), () => { d.dia = nd(H, 1); }) || tira(new RegExp(ANTES + '\\bhoje\\b'), () => { d.dia = H; })
    || tira(new RegExp(ANTES + '\\b(segunda|terca|quarta|quinta|sexta|sabado|domingo)([- ]feira)?( (?:que vem|da (?:proxima semana|semana que vem|outra semana)))?\\b'), x => {
      /* «segunda dose», «quinta do avô»: sem «feira», só é dia se o que está à volta o deixar */
      const w = SEM.indexOf(x[1]), depois = n.slice(x.index + x[0].length).trim(), prep = x[0].trim() !== x[1];
      if (!x[2] && !x[3] && w > 0 && w < 6 && !(!depois || /^([,.;\d]|(as|a|de manha|de tarde|ao|pelas|para|com|por|depois|antes|sem|que|e|ou)\b)/.test(depois) || (prep || d.hora != null) && !/^(d[aeo]s?|vez|via|parte|dose|fase|aula)\b/.test(depois) || x.index === 0 && INF.test(depois))) return false;
      d.dia = proxDia(w); if (/proxima semana|semana que vem|outra semana/.test(x[3] || '')) { const seg = nd(H, 8 - M.diaSem(M.deIso(H))); d.dia = nd(seg, (w + 6) % 7); } })
    || tira(new RegExp(ANTES + '\\bfim[- ]de[- ]semana\\b'), () => { d.dia = M.deIso(H).getDay() === 0 ? H : proxDia(6, true); })
    || tira(new RegExp(ANTES + '\\b(?:semana que vem|(?:proxima )semana)\\b|\\bpara a semana\\b'), () => { d.dia = nd(H, 8 - M.diaSem(M.deIso(H))); })
    || tira(new RegExp(ANTES + '\\b(?:final|fim) do mes\\b'), () => { const a = M.deIso(H); d.dia = M.iso(new Date(a.getFullYear(), a.getMonth() + 1, 0)); })
    || tira(new RegExp(ANTES + '\\b(?:mes que vem|proximo mes)\\b'), () => { const a = M.deIso(H); d.dia = M.iso(new Date(a.getFullYear(), a.getMonth() + 1, 1)); });
  }
  if (d.hora != null && !d.dia) d.dia = d.hora > M.agoraMin() ? H : nd(H, 1);
  if (d.cada && !d.dia) d.dia = H;
  /* o que sobra é o nome */
  o = o.replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim(); for (let k; k !== o;) { k = o; o = o.replace(/[\s,;.:-]+$/, '').replace(/^(?:[\s,;.:-]+|(?:de|da|do) )/, '').replace(/\s(?:para|às|as|à|em|no|na|até|de|e|por|ao|durante)$/i, ''); }
  d.texto = maiuscula(o) || maiuscula(String(frase || '').trim()); n = lisa(o);
  const p = !forcado || forcado === 'investigacao' ? projectoDe(n) : null; d.m = forcado || (p ? 'investigacao' : adivinha(n)); if (p) d.proj = p.id;
  if (/^comprar\s/.test(n) && !forcado && !d.dia && !d.proj && ['', 'cozinha'].includes(d.m)) { d.como = 'compras'; d.m = 'cozinha'; }
  else if (d.m === 'casa' && (/^pagar\s/.test(n) || d.valor && !INF.test(n)) && d.hora == null) d.como = 'conta';
  else if (d.hora != null && !d.cada && !INF.test(n)) d.como = 'bloco';
  if (d.como === 'compras') d.texto = maiuscula(o.replace(/^comprar\s+/i, '')); if (d.como === 'conta') d.texto = maiuscula(o.replace(/^pagar\s+(?:(?:a|o|as|os)\s+)?/i, ''));
  if ((d.m === 'casa' || d.como === 'conta') && !d.dia) d.dia = H;   /* na Casa tudo tem um dia */
  return d;
}

/* ---------- guardar ---------- */
const nomeM = m => M.mundo(m)?.nome || '';
const poeBloco = (d, i, dur, t, m, ref) => M.mudaDia(x => { x.extra = [...(x.extra || []).filter(b => !ref || b.ref !== ref), {id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), t, m, i: M.hora(i), f: M.hora(Math.min(i + dur, 1439)), n: '', ...(ref ? {ref} : {})}]; }, d);
function guarda(x) {
  const texto = String(x.texto || '').trim(); if (!texto) return null; const d = {como: 'tarefa', m: '', proj: '', dia: '', hora: null, dur: 0, cada: 0, valor: 0, ...x, texto}, H = hoje(); let ref = '', onde = '', ps = [], f;
  if (d.hora != null && !d.dia) d.dia = d.hora > M.agoraMin() ? H : nd(H, 1);
  if (d.como === 'compras') { const l = texto.split(/,|\s+e\s+/).map(s => s.trim()).filter(Boolean); ps = ['estado/compras']; onde = 'na lista de compras'; f = () => M.poe('estado/compras', [...M.le('estado/compras', []), ...l.map(n => ({n}))]); }
  else if (d.como === 'bloco') { d.dia = d.dia || H; d.hora = d.hora ?? 540; ps = ['dias/' + d.dia]; onde = `na agenda${d.m ? ', em ' + nomeM(d.m) : ''}, ${paraQuando(d.dia)} às ${M.hora(d.hora)}`; f = () => poeBloco(d.dia, d.hora, d.dur || 60, texto, d.m); }
  else {
    let v; const dia = d.dia;
    if (d.como === 'conta') { ref = novoId('lar'); const pr = dia || H; v = {tipo: 'lar', lista: 'conta', nome: texto, valor: +d.valor || 0, meses: {30: 1, 91: 3, 182: 6, 365: 12}[d.cada] || 0, prox: pr, dia: +pr.slice(8), auto: 0}; onde = 'nas contas da Casa'; d.m = 'casa'; }
    else if (d.m === 'casa') { ref = novoId('lar'); v = {tipo: 'lar', lista: 'tarefa', nome: texto, zona: 'Casa toda', cada: d.cada || 0, prox: dia || H, ...(d.dur ? {dur: d.dur} : {})}; onde = 'em Casa'; }
    else if (d.proj && item(d.proj)) { ref = novoId('tarefa'); v = {tipo: 'tarefa', texto, proj: d.proj, dia, ...(d.dur ? {dur: d.dur} : {})}; onde = `no projecto «${item(d.proj).nome}»`; }
    else { ref = novoId('afazer'); v = {tipo: 'afazer', texto, m: d.m, dia, dur: d.dur || 0, cada: d.cada || 0}; onde = d.m ? 'em ' + nomeM(d.m) : 'nas tarefas'; }
    const dd = v.prox || v.dia; onde += dd ? `, ${paraQuando(dd)}` : ', sem dia marcado'; if (d.hora != null) onde += ` às ${M.hora(d.hora)}`;
    ps = ['itens/' + ref, ...(d.hora != null ? ['dias/' + d.dia] : [])]; f = () => { M.poe('itens/' + ref, {criado: Date.now(), ...v}); if (d.hora != null) poeBloco(d.dia, d.hora, d.dur || 30, texto, d.m, ref); };
  }
  const desfaz = comVolta(ps, f); return {ref, frase: `Guardado ${onde}.`, onde, dia: d.dia, desfaz};
}

/* ---------- tudo o que está por fazer, venha de onde vier ---------- */
/* tarefas com um bloco de hoje para a frente, ainda por fazer: já têm hora, não é preciso lembrá-las */
const marcadas = () => { const H = hoje(), t = M.agoraMin(), r = new Map(); for (const p of M.chaves()) if (p.startsWith('dias/') && p.slice(5) >= H) { const d = p.slice(5), x = M.le(p); for (const b of x?.extra || []) if (b.ref && !x.feito?.[b.id] && !x.saltado?.[b.id]) { const h = x.hora?.[b.id] || [M.min(b.i), M.min(b.f)]; if (d > H || h[1] > t) r.set(b.ref, {d, i: h[0], f: h[1], k: b.id}); } } return r; };
M.porFazer = () => {
  const mk = marcadas(), l = [];
  for (const x of M.lar?.tarefas() || []) l.push({ref: x.id, tipo: 'lar', t: x.nome, m: 'casa', dia: x.prox || '', dur: x.dur || 0, cada: +x.cada || 0, sub: ''});
  for (const x of M.lar?.contas() || []) l.push({ref: x.id, tipo: 'conta', t: 'Pagar ' + x.nome, m: 'casa', dia: x.prox || '', dur: x.dur || 0, cada: +x.meses || 0, auto: !!x.auto, sub: +x.valor ? M.lar.euros(x.valor) : ''});
  for (const x of M.itens('afazer')) if (!x.fim) l.push({ref: x.id, tipo: 'afazer', t: x.texto, m: x.m || '', dia: x.dia || '', dur: x.dur || 0, cada: +x.cada || 0, sub: ''});
  for (const x of M.itens('tarefa')) { const p = item(x.proj); if (!x.fim && !p?.fim) l.push({ref: x.id, tipo: 'tarefa', t: x.texto, m: 'investigacao', dia: x.dia || '', dur: x.dur || 0, cada: 0, proj: x.proj, sub: p?.nome || ''}); }
  return l.map(x => ({...x, marcado: mk.get(x.ref) || null})).sort((a, b) => (a.dia || '9').localeCompare(b.dia || '9'));
};
const proximos = () => M.itens('projecto').filter(p => !p.fim && String(p.prox || '').trim()).map(p => ({ref: p.id, tipo: 'proj', t: p.prox.trim(), m: 'investigacao', dia: '', dur: 0, sub: p.nome, marcado: marcadas().get(p.id) || null}));
const acha = ref => M.porFazer().find(x => x.ref === ref) || proximos().find(x => x.ref === ref);
/* dá uma tarefa por feita e devolve como desfazer; o bloco dela, se houver, conta como feito também */
const feito = (ref, calado) => {
  const v = item(ref); if (!v) return () => {}; const H = hoje(), p = 'itens/' + ref; let ps = [p], f, msg = 'Feito.';
  if (v.tipo === 'lar') { const des = M.lar.fecha(ref); return des; }
  if (v.tipo === 'projecto') { const id = novoId('tarefa'); ps.push('itens/' + id); msg = 'Passo feito.'; f = () => { M.poe('itens/' + id, {criado: Date.now(), tipo: 'tarefa', texto: v.prox, proj: ref, fim: H}); M.junta(p, {prox: ''}); }; }
  else if (v.tipo === 'afazer' && +v.cada) { const q = nd(H, +v.cada); msg = `Feito. Volta ${quando(q)}.`; f = () => M.junta(p, {feita: H, dia: q}); }
  else f = () => M.junta(p, {fim: H, feita: H});
  const des = comVolta(ps, f); if (!calado) { M.avisa(msg, 'Desfazer', des); if (v.tipo === 'projecto') passoSeguinte(ref); } return des;
};
/* ao sair do modo foco a página muda, e a mudança fecha as folhas: espera-se por ela */
const passoSeguinte = id => setTimeout(() => M.folha('E a seguir?', `<form class="form"><p style="margin:0">Qual é o próximo passo concreto de «${esc(item(id).nome)}»?</p><label>Próximo passo<input name="t" maxlength="160" autofocus></label><div class="acoes"><button class="bt cheio">Guardar</button><button type="button" class="bt" data-fecha>Agora não</button></div></form>`, (el, fecha) => { $('form', el).onsubmit = e => { e.preventDefault(); const t = M.campos(e.target).t.trim(); if (t) M.junta('itens/' + id, {prox: t}); fecha(); }; }), document.body.dataset.onde === 'foco' ? 600 : 0);
/* um bloco da agenda com «ref» dado por feito, ou por desfazer, leva a tarefa atrás */
A.aoFazer = (k, v) => {
  const d = hoje(), x = M.dia(d), b = (x.extra || []).find(y => y.id === k); if (!b?.ref) return;
  if (v) { const a = clona(item(b.ref)); if (!a || a.fim) return; M.mudaDia(y => { (y.antes = y.antes || {})[k] = a; }, d); feito(b.ref, true); if (a.tipo === 'projecto') passoSeguinte(b.ref); }
  else if (x.antes?.[k]) { M.poe('itens/' + b.ref, x.antes[k]); M.mudaDia(y => { delete y.antes[k]; }, d); }
};
/* e uma tarefa fechada noutro sítio risca o bloco dela */
A.refFeita = (ref, d) => { const v = item(ref); return !!v && (v.fim ? v.fim <= d || v.fim === d : (v.feita || v.paga) === d && v.tipo !== 'projecto'); };

/* ---------- encaixar no tempo livre ---------- */
/* espaços com pelo menos «dur» minutos nos próximos dias, fora do que já está marcado. Nada antes das 8:30 nem depois das 22:00; telefonemas, das 9 às 19 */
async function vagas(dur, o = {}) {
  const H = hoje(), dias = o.dias || 14, fim = nd(H, dias), [J0, J1] = o.janela || [510, 1320]; let evs = A.sabidos(H, fim), falha = ''; if (A.ligado() && A.activos().length) try { const r = await A.entre(H, fim); evs = r.l; falha = r.falha; } catch {}
  const out = [];
  for (let n = 0; n < dias && out.length < (o.n || 6); n++) {
    const d = nd(H, n); let c = n ? J0 : Math.max(J0, Math.ceil((M.agoraMin() + 5) / 15) * 15), q = 0;
    const oc = A.doDia(d, evs).filter(b => !b.feito && b.ref !== o.ref).map(b => b.cal ? [b.i - 10, b.f + 10] : [b.i, b.f]).filter(b => b[1] > c).sort((a, b) => a[0] - b[0]), td = A.todoDia(d, evs).map(e => e.t);
    const cabe = (i, f) => { i = Math.ceil(i / 5) * 5; if (f - i < dur || q > 1) return; out.push({d, i, f: i + dur, td}); q++; const tarde = Math.max(i + dur + 150, 840); if (q < 2 && f - tarde >= dur) { out.push({d, i: tarde, f: tarde + dur, td}); q++; } };
    for (const [i, f] of [...oc, [J1, J1]]) { cabe(c, Math.min(i, J1)); c = Math.max(c, f); }
  }
  const l = out.sort((a, b) => a.d.localeCompare(b.d) || a.i - b.i).slice(0, o.n || 6); l.falha = falha; return l;
}
const encaixa = (ref, d, i, f) => {
  const x = acha(ref); if (!x) return null; const v = x.marcado, ps = ['dias/' + d, 'itens/' + ref, ...(v && v.d !== d ? ['dias/' + v.d] : [])];
  return comVolta(ps, () => { if (v && v.d !== d) M.mudaDia(y => { y.extra = (y.extra || []).filter(b => b.ref !== ref); }, v.d); poeBloco(d, i, f - i, x.t, x.m, ref); if (x.tipo !== 'proj' && x.dur !== f - i) M.junta('itens/' + ref, {dur: f - i}); });
};
const DUR = [15, 30, 45, 60, 90, 120];
function abreEncaixe(ref) {
  const x = acha(ref); if (!x) return; let dur = x.dur || 30; const fone = /^(ligar|telefonar|marcar|pagar|ir a[os]?)\b/i.test(x.t);
  M.folha('Encaixar no tempo livre', `<p class="grande" style="margin-bottom:12px">${esc(x.t)}</p><p class="tf-r">Quanto demora?</p><div class="chips" data-ds role="group" aria-label="Quanto demora"></div><div data-vs aria-live="polite"></div>
    <details class="tf-mao"><summary>Escolher eu a hora</summary><form class="form"><div class="par"><label>Dia<input type="date" name="d" required min="${hoje()}" value="${hoje()}"></label><label>Começa às<input type="time" name="i" required value="${M.hora(Math.ceil(M.agoraMin() / 15) * 15 % 1440)}"></label></div><button class="bt" style="justify-self:start">Marcar</button></form></details>`, (el, fecha) => {
    let vez = 0; const poe = (d, i) => { const des = encaixa(ref, d, i, i + dur); fecha(); M.avisa(`Marcado ${paraQuando(d)}, às ${M.hora(i)}.`, 'Desfazer', des); };
    const pinta = async () => {
      const eu = ++vez, cx = $('[data-vs]', el); $('[data-ds]', el).innerHTML = [...new Set([...DUR, dur])].sort((a, b) => a - b).map(n => `<button data-n="${n}" aria-pressed="${n === dur}">${M.duracao(n)}</button>`).join(''); cx.innerHTML = '<p class="nota" style="margin-top:14px">A ver o calendário…</p>';
      const l = await vagas(dur, {ref, janela: fone ? [540, 1140] : null}); if (eu !== vez || !cx.isConnected) return;
      const fora = v => x.dia && x.dia >= hoje() && v.d > x.dia; cx.innerHTML = l.length ? `<p class="tf-r">Cabe aqui</p><ul class="tf-v">${l.map((v, i) => `<li><button data-v="${i}"><b>${esc(maiuscula(quando(v.d)))}</b><span>${M.hora(v.i)}–${M.hora(v.f)}</span>${fora(v) ? '<small>depois do dia marcado</small>' : v.td.length ? `<small>${esc(v.td[0])}, todo o dia</small>` : ''}</button></li>`).join('')}</ul>${l.falha ? `<p class="nota">${esc(l.falha)} Pode haver coisas que não estou a ver.</p>` : !A.ligado() ? '<p class="nota">Só estou a ver o plano da semana: ainda não há calendários ligados neste aparelho.</p>' : ''}` : '<p style="margin-top:14px">Não há um espaço desses nas próximas duas semanas. Experimenta menos tempo.</p>';
      $$('[data-v]', cx).forEach(b => { b.onclick = () => { const v = l[+b.dataset.v]; poe(v.d, v.i); }; });
    };
    $('[data-ds]', el).onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (n) { dur = +n; pinta(); } };
    $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target), i = M.min(f.i); if (f.d < hoje()) return M.avisa('Esse dia já passou.'); poe(f.d, i); };
    pinta();
  });
}

/* ---------- a caixa de apontar ---------- */
const ditado = async (el, campo, btn, est, muda) => {
  let d = await M.usa('dictation'); d = d || M.ditaBrowser?.(el); if (!d || !btn.isConnected) return; btn.hidden = false; let on = false, base = '';
  d.onState?.(({state}) => { on = state === 'listening'; btn.innerHTML = on ? `${ic('parar')} Parar` : `${ic('micro')} Ditar`; });
  d.onPartial?.(({text}) => { campo.value = base + text; muda(); }); d.onFinal?.(({text}) => { base = (base + text).trim() + ' '; campo.value = base; muda(); });
  btn.onclick = () => { if (on) return d.stop?.(); base = campo.value ? campo.value.trim() + ' ' : ''; d.start().catch(e => { est.textContent = e?.code === 'not_granted' ? 'O microfone não está autorizado. Podes escrever.' : 'Não consegui ligar o microfone.'; }); };
};
function abre(txt = '', o = {}) {
  M.folha('Apontar', `<form class="form tf-cap"><label class="oculto" for="tf-t">O que queres apontar</label><textarea id="tf-t" rows="2" maxlength="300" autofocus placeholder="ligar ao canalizador sexta">${esc(txt)}</textarea>
    <div class="acoes"><button type="button" class="bt" data-voz hidden>${ic('micro')} Ditar</button><p class="nota" data-e style="margin:0">Diz o quê e quando: «ligar ao canalizador sexta», «dentista dia 12 às 15h», «comprar leite e pão».</p></div>
    <div data-pre hidden><p class="tf-r">Vai para</p><div class="tf-g"><label>Guardar como<select name="como"><option value="tarefa">Tarefa</option><option value="bloco">Compromisso</option><option value="conta">Conta</option><option value="compras">Lista de compras</option></select></label><label data-l="m">Mundo<select name="m"></select></label><label data-l="dia">Dia<input type="date" name="dia"></label><label data-l="hora">Hora<input type="time" name="hora"></label></div><p class="tf-n" data-n></p></div>
    <div class="acoes"><button class="bt cheio">Guardar</button><button type="button" class="bt" data-enc hidden>${ic('relogio')} Guardar e encaixar</button></div></form>`, (el, fecha) => {
    const f = $('form', el), ta = $('textarea', f), pre = $('[data-pre]', f), mao = {}; let d = null;   /* mao: o que a pessoa corrigiu, e que a frase já não muda */
    const ps = M.itens('projecto').filter(p => !p.fim); f.m.innerHTML = `<option value="">Nenhum</option>${M.todos().map(m => `<option value="${esc(m.id)}">${esc(m.nome)}</option>`).join('')}${ps.length ? `<optgroup label="Projectos">${ps.map(p => `<option value="p:${esc(p.id)}">${esc(p.nome)}</option>`).join('')}</optgroup>` : ''}`;
    const pinta = () => {
      const t = ta.value.trim(); pre.hidden = !t; $('[data-enc]', f).hidden = true; if (!t) { d = null; return; }
      d = {...percebe(t), ...mao}; const conta = d.como === 'conta', cmp = d.como === 'compras';
      f.como.value = d.como; f.m.value = d.proj ? 'p:' + d.proj : d.m; f.dia.value = d.dia; f.hora.value = d.hora == null ? '' : M.hora(d.hora);
      $('[data-l=m]', f).hidden = conta || cmp; $('[data-l=dia]', f).hidden = cmp; $('[data-l=hora]', f).hidden = cmp || conta;
      $('[data-n]', f).textContent = [`«${d.texto}»`, d.dur ? M.duracao(d.dur) : '', conta && d.valor ? M.lar.euros(d.valor) : '', d.cada && !cmp ? {1: 'todos os dias', 7: 'todas as semanas', 14: 'de 2 em 2 semanas', 30: 'todos os meses', 91: 'de 3 em 3 meses', 182: 'de 6 em 6 meses', 365: 'todos os anos'}[d.cada] || `de ${d.cada} em ${d.cada} dias` : '', !cmp && d.dia ? quando(d.dia) : ''].filter(Boolean).join(' · ');
      $('[data-enc]', f).hidden = d.como !== 'tarefa' || d.hora != null;
    };
    const grava = enc => { if (!d) return ta.focus(); const r = guarda(d); if (!r) return; fecha(); if (enc && r.ref) { M.avisa(r.frase); abreEncaixe(r.ref); } else M.avisa(r.frase, 'Desfazer', r.desfaz); o.depois?.(r); };
    ta.oninput = pinta; ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); grava(); } };
    f.onchange = e => { const k = e.target.name; if (!k) return; const v = e.target.value;
      if (k === 'm') { mao.proj = v.startsWith('p:') ? v.slice(2) : ''; mao.m = mao.proj ? 'investigacao' : v; } else if (k === 'hora') mao.hora = v ? M.min(v) : null; else mao[k] = v; pinta(); };
    f.onsubmit = e => { e.preventDefault(); grava(); }; $('[data-enc]', f).onclick = () => grava(true);
    ditado(el, ta, $('[data-voz]', f), $('[data-e]', f), pinta); pinta(); ta.setSelectionRange(ta.value.length, ta.value.length);
  });
}
M.captura = {percebe, guarda, abre,
  /* para quem já sabe os campos, como a conversa por voz: hora em HH:MM, min = duração */
  junta({nome, mundo, dia, hora, min} = {}) { const p = percebe(nome), r = guarda({...p, ...(mundo && M.mundo(mundo) ? {m: mundo, proj: '', como: p.como === 'compras' ? 'tarefa' : p.como, texto: p.como === 'compras' ? maiuscula(String(nome).trim()) : p.texto} : {}), ...(dia ? {dia, ...(p.como === 'compras' ? {como: 'tarefa', texto: maiuscula(String(nome).trim())} : {})} : {}), ...(hora ? {hora: M.min(hora)} : {}), ...(min ? {dur: +min} : {})}); return r && {id: r.ref, onde: r.onde, dia: r.dia, desfaz: r.desfaz}; }};
M.tarefas = {feito, vagas, encaixa, abreEncaixe, proximos, acha, quando, prazo, paraQuando, comVolta, nd, muda: (ref, dia) => { const v = item(ref); return comVolta(['itens/' + ref], () => M.junta('itens/' + ref, v.tipo === 'lar' ? {prox: dia} : {dia})); }};

/* ---------- uma linha, e o que se pode fazer com ela ---------- */
const linha = (x, o = {}) => { const m = M.mundo(x.m), at = x.dia && x.dia < hoje(); return `<li style="--c:${m?.c || '#8a8577'}">${x.auto ? `<span class="tf-au" title="Débito directo">${ic('repetir')}</span>` : `<button class="tf-ok" data-ok="${esc(x.ref)}" aria-label="Marcar «${esc(x.t)}» como feito">${ic('certo')}</button>`}<button class="tf-t" data-ab="${esc(x.ref)}"><b>${esc(x.t)}</b><small>${esc([x.sub || m?.nome || '', x.marcado ? `${quando(x.marcado.d)} às ${M.hora(x.marcado.i)}` : x.dia && (o.dia || at || x.dia > hoje()) ? prazo(x.dia) : '', x.auto ? 'débito directo' : ''].filter(Boolean).join(' · '))}</small></button>${x.auto || x.marcado ? '' : `<button class="tf-e" data-en="${esc(x.ref)}" aria-label="Encaixar «${esc(x.t)}» no tempo livre" title="Encaixar no tempo livre">${ic('relogio')}</button>`}</li>`; };
M.tarefas.linha = linha;
M.tarefas.trata = e => { const b = e.target.closest('button'); if (!b) return false; const x = b.dataset; if (x.ok) feito(x.ok); else if (x.en) abreEncaixe(x.en); else if (x.ab) abreUma(x.ab); else if ('apontar' in x) abre(); else return false; return true; };
function abreUma(ref) {
  const x = acha(ref); if (!x) return; const v = item(ref), casa = v.tipo === 'lar', pj = x.tipo === 'proj', h = casa ? `#casa-${v.lista}s` : x.proj || pj ? `#investigacao-projectos-${x.proj || ref}` : x.m ? '#' + x.m : '', m = M.mundo(x.m);
  M.folha(x.t, `<p class="nota">${esc([m?.nome, x.sub, x.marcado ? `marcado ${paraQuando(x.marcado.d)}, às ${M.hora(x.marcado.i)}` : x.dia ? paraQuando(x.dia) : 'sem dia'].filter(Boolean).join(' · '))}</p><div class="menu">${x.auto ? '' : '<button data-x="ok">Já está feito</button><button data-x="foco">Começar agora, com temporizador</button><button data-x="enc">' + (x.marcado ? 'Mudar a hora' : 'Encaixar no tempo livre') + '</button>'}${pj || x.auto ? '' : '<button data-x="am">Passar para amanhã</button>'}${pj ? '' : '<button data-x="ed">Mudar</button>'}${h ? `<a href="${esc(h)}">${x.proj || pj ? 'Ver o projecto' : 'Entrar em ' + esc(m?.nome || '')}</a>` : ''}${pj ? '' : '<button data-x="ap">Apagar</button>'}</div>`, (el, fecha) => {
    el.onclick = e => { if (e.target.closest('a')) return fecha(); const k = e.target.closest('[data-x]')?.dataset.x; if (!k) return; fecha();
      if (k === 'ok') feito(ref); else if (k === 'foco') M.foco?.comeca({t: x.t, m: x.m, ref, alvo: x.dur || 25}); else if (k === 'enc') abreEncaixe(ref); else if (k === 'ed') casa ? M.lar.edita(ref) : edita(ref);
      else if (k === 'am') M.avisa('Fica para amanhã.', 'Desfazer', (() => { const a = nd(hoje(), 1), ps = ['itens/' + ref, ...(x.marcado ? ['dias/' + x.marcado.d] : [])]; return comVolta(ps, () => { M.junta('itens/' + ref, casa ? {prox: a} : {dia: a}); if (x.marcado) M.mudaDia(y => { y.extra = (y.extra || []).filter(b => b.ref !== ref); }, x.marcado.d); }); })());
      else if (k === 'ap') M.avisa('Apagado.', 'Desfazer', comVolta(['itens/' + ref, ...(x.marcado ? ['dias/' + x.marcado.d] : [])], () => { M.tira('itens/' + ref); if (x.marcado) M.mudaDia(y => { y.extra = (y.extra || []).filter(b => b.ref !== ref); }, x.marcado.d); })); };
  });
}
function edita(ref) {
  const v = item(ref), pj = v.tipo === 'tarefa';
  M.folha('Mudar', `<form class="form"><label>O que é<input name="texto" required maxlength="300" value="${esc(v.texto)}" autofocus></label>${pj ? '' : `<label>Mundo<select name="m"><option value="">Nenhum</option>${M.todos().map(m => `<option value="${esc(m.id)}" ${m.id === v.m ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></label>`}<div class="par"><label>Dia<input type="date" name="dia" value="${esc(v.dia || '')}"></label><label>Quanto demora (min)<input type="number" name="dur" min="0" max="600" step="5" value="${v.dur || ''}"></label></div><button class="bt cheio" style="justify-self:start">Guardar</button></form>`, (el, fecha) => {
    $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); f.texto = f.texto.trim(); if (!f.texto) return; f.dur = +f.dur || 0; M.junta('itens/' + ref, f); fecha(); }; });
}

/* ---------- «Hoje», ao lado da agenda ---------- */
const paraHoje = () => { const H = hoje(), l = M.porFazer().filter(x => !x.marcado); return l.filter(x => x.dia && (x.dia <= H || x.tipo === 'conta' && !x.auto && x.dia <= nd(H, 3))); };
M.hojeCartao = el => {
  let dia = hoje(), tudo = false; const pinta = () => {
    if (!el.isConnected) return; const foco = el.contains(document.activeElement) && document.activeElement.dataset, l = paraHoje(), pr = M.revisao?.prioridades() || [], ps = proximos().filter(x => !x.marcado && !pr.some(p => p.t === x.t)), sem = M.porFazer().filter(x => !x.dia && !x.marcado).length, MAX = 6, lista = (t, h, extra = '') => h ? `<section><h3>${t}</h3><ul class="tf-l">${h}</ul>${extra}</section>` : '';
    const mais = l.length > MAX && !tudo ? `<button class="lig" data-tudo>Ver mais ${l.length - MAX}</button>` : '';
    el.innerHTML = `<header><h2>Por fazer</h2><button class="tf-cx" data-apontar>${ic('mais')}<span>Apontar: «ligar ao canalizador sexta»</span></button></header>${M.revisao?.convite() || ''}
    <div class="tf-cols">${lista('Hoje', l.slice(0, tudo ? 99 : MAX).map(x => linha(x)).join('') || '<li class="nota tf-nada">Nada por fazer hoje, além da agenda.</li>', mais)}${pr.length ? lista('As prioridades da semana', M.revisao.linhas(pr)) : ''}${lista('Próximos passos', ps.slice(0, 3).map(x => linha(x)).join(''), ps.length > 3 ? '<a class="lig" href="#investigacao-projectos">Todos os projectos</a>' : '')}</div>
    <footer><a class="lig" href="#tarefas">Todas as tarefas${sem ? ` (${sem} sem dia)` : ''}</a><a class="lig" href="#revisao">Revisão da semana</a><a class="lig" href="#foco">Modo foco</a></footer>`;
    if (foco) for (const k of ['ok', 'ab', 'en']) if (foco[k]) $(`[data-${k}="${CSS.escape(foco[k])}"]`, el)?.focus({preventScroll: true});
  };
  el.onclick = e => { const b = e.target.closest('button'); if (b && 'tudo' in b.dataset) { tudo = true; return pinta(); } if (b?.dataset.pr) return M.revisao.marca(+b.dataset.pr); M.tarefas.trata(e); };
  pinta(); for (const p of ['itens/lar', 'itens/afazer', 'itens/tarefa', 'itens/proj', 'dias/', 'estado/semanas']) M.quando(p, pinta);
  const rel = setInterval(() => { if (dia !== hoje()) { dia = hoje(); pinta(); } }, 60000); M.aoSair(() => clearInterval(rel));
};
/* dentro de cada mundo, o que lhe ficou apontado. A Casa e os projectos já têm as suas listas */
M.tarefasDoMundo = (el, m) => { if (!el || m.id === 'casa') return; const pinta = () => { if (!el.isConnected) return; const l = M.porFazer().filter(x => x.tipo === 'afazer' && x.m === m.id); el.hidden = !l.length; el.innerHTML = l.length ? `<h2>Por fazer</h2><ul class="tf-l">${l.map(x => linha(x, {dia: true})).join('')}</ul>` : ''; }; el.onclick = M.tarefas.trata; pinta(); M.quando('itens/afazer', pinta); M.quando('dias/', pinta); };

/* ---------- a página com todas ---------- */
M.paginas = M.paginas || {};
M.paginas.tarefas = el => {
  el.innerHTML = `<section class="pagina tf-p"><header class="pg-t"><h1>Todas as tarefas</h1><button class="bt cheio" data-apontar>${ic('mais')} Apontar</button></header><div data-l class="tf-todas"></div></section>`; const raiz = el.firstElementChild, cx = $('[data-l]', raiz); raiz.onclick = M.tarefas.trata;
  const pinta = () => { const H = hoje(), dom = nd(H, 7 - M.diaSem()), l = M.porFazer(), G = [['Já passaram do dia', x => x.dia && x.dia < H], ['Hoje', x => x.dia === H], ['Até domingo', x => x.dia > H && x.dia <= dom], ['Mais tarde', x => x.dia > dom], ['Sem dia', x => !x.dia]];
    cx.innerHTML = G.map(([t, f]) => [t, l.filter(f)]).filter(g => g[1].length).map(([t, q]) => `<div class="cartao"><h2>${t}</h2><ul class="tf-l">${q.map(x => linha(x, {dia: true})).join('')}</ul></div>`).join('') || '<p class="grande">Não há nada por fazer. Aponta a primeira: escreve-a como a dirias, com o dia.</p>'; };
  pinta(); for (const p of ['itens/', 'dias/']) M.quando(p, pinta);
};
M.indice.push(() => [{t: 'Todas as tarefas', s: 'O que está por fazer, de todos os mundos', h: '#tarefas'}, {t: 'Revisão da semana', s: 'O que ficou feito, o que passa e as prioridades', h: '#revisao'}, {t: 'Modo foco', s: 'Temporizador ligado a uma tarefa', h: '#foco'}, ...M.itens('afazer').filter(x => !x.fim).map(x => ({t: x.texto, s: 'Tarefa', h: '#tarefas', m: x.m}))]);
M.procuras.push(p => ({t: `Apontar «${p}»`, s: 'Guardar como tarefa', h: '#apontar-' + encodeURIComponent(p)}));
const bt = $('#b-apontar'); if (bt) { bt.innerHTML = `${ic('mais')}<span>Apontar</span><kbd>N</kbd>`; bt.onclick = () => abre(); }
})();
