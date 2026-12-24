/* imslp.js — procurar no IMSLP e ver as edições de uma obra sem sair do Mundos. Funciona no site e na cópia local; dentro do Claude não há rede para fora.
   Usa a interface pública deles (api.php), que responde com um pequeno programa em vez de dados. Esse programa corre numa moldura fechada,
   sem acesso a esta página nem ao que está guardado nela: de lá só saem textos, e são lidos como texto. As folhas continuam a abrir no IMSLP. */
(() => {
const M = window.M, {esc} = M, sem = s => M.estante.sem(s), I = M.imslp = {}, S = 'https://imslp.org/';
const pede = (l, espera = 20000) => new Promise((ok, mal) => {
  const f = document.createElement('iframe'), eu = 'i' + Math.random().toString(36).slice(2); f.hidden = true; f.title = 'IMSLP'; f.setAttribute('sandbox', 'allow-scripts');
  const fim = (x, e) => { clearTimeout(t); removeEventListener('message', ouve); f.remove(); e ? mal(e) : ok(x); };
  const ouve = e => { if (e.source !== f.contentWindow || e.data?.eu !== eu) return; const x = [].concat(e.data.x || []).map(s => { try { return typeof s === 'string' ? JSON.parse(s) : null; } catch { return null; } }); x.some(Boolean) ? fim(x) : fim(null, {code: 'http', pt: 'O IMSLP não respondeu.'}); };
  const t = setTimeout(() => fim(null, {code: 'tempo', pt: 'O IMSLP está a demorar demais a responder.'}), espera);
  addEventListener('message', ouve);
  f.srcdoc = `<!doctype html><script>var x=[]<\/script>${l.map((u, i) => `<script>function r${i}(d){x[${i}]=JSON.stringify(d)}<\/script><script src="${esc(`${S}api.php?format=json&callback=r${i}&action=${u}`)}"><\/script>`).join('')}<script>parent.postMessage({eu:"${eu}",x:x},"*")<\/script>`;
  document.body.appendChild(f);
});

/* ---------- moradas ---------- */
I.pagina = nome => S + 'wiki/' + encodeURIComponent(nome.replace(/ /g, '_')).replace(/%2C/g, ',').replace(/%3A/g, ':');
I.folha = n => S + 'wiki/Special:ImagefromIndex/' + n;
I.fora = q => q ? S + 'index.php?title=Special:Search&search=' + encodeURIComponent(q) : S;
/* as obras chamam-se «Título (Apelido, Nome)» */
const pessoa = a => { const p = a.split(/,\s*/); return p.length > 1 ? `${p.slice(1).join(', ')} ${p[0]}` : /^various$/i.test(a) ? 'Vários' : /^anonymous$/i.test(a) ? 'Anónimo' : a; };
I.parte = nome => { const m = nome.match(/^(.*\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/); return m ? {nome, t: m[1], a: pessoa(m[2])} : null; };

/* ---------- procurar ---------- */
/* o catálogo está em inglês: quando as palavras em português dão pouco, tenta-se também com as de lá */
const EN = {nocturno: 'nocturne', noturno: 'nocturne', nocturnos: 'nocturnes', valsa: 'waltz', valsas: 'waltzes', estudo: 'etude', estudos: 'etudes', preludio: 'prelude', preludios: 'preludes', fuga: 'fugue', abertura: 'overture', marcha: 'march', missa: 'mass', sinfonia: 'symphony', sinfonias: 'symphonies', concertos: 'concertos', danca: 'dance', dancas: 'dances', cancao: 'song', cancoes: 'songs', cantico: 'canticle', quarteto: 'quartet', quinteto: 'quintet', sexteto: 'sextet', balada: 'ballade', polaca: 'polonaise', mazurca: 'mazurka', improviso: 'impromptu', fantasia: 'fantasia', variacoes: 'variations', suites: 'suites', duetos: 'duets', dueto: 'duet', metodo: 'method', escalas: 'scales', flauta: 'flute', violino: 'violin', violinos: 'violins', viola: 'viola', violoncelo: 'cello', contrabaixo: 'bass', orgao: 'organ', cravo: 'harpsichord', guitarra: 'guitar', harpa: 'harp', oboe: 'oboe', clarinete: 'clarinet', fagote: 'bassoon', trompa: 'horn', trompete: 'trumpet', acordeao: 'accordion', orquestra: 'orchestra', cordas: 'strings', coro: 'chorus', voz: 'voice', completo: 'complete', completa: 'complete', maior: 'major', menor: 'minor', para: '', com: '', em: '', de: '', da: '', do: '', dos: '', das: '', e: '', o: '', a: '', os: '', as: '', n: 'No.', no: 'No.', numero: 'No.'};
const NOTA = {do: 'C', re: 'D', mi: 'E', fa: 'F', sol: 'G', la: 'A', si: 'B'};
I.ingles = q => sem(q).replace(/\b(do|re|mi|fa|sol|la|si)(?:[ -](sustenido|bemol))?[ -](maior|menor)\b/g, (_, n, a, m) => NOTA[n] + (a ? a === 'bemol' ? '-flat' : '-sharp' : '') + (m === 'maior' ? ' major' : ' minor')).replace(/n\.? ?[ºo°]/g, 'No.').split(/\s+/).map(w => EN[w] ?? w).filter(Boolean).join(' ');
const mem = new Map();
/* com um instrumento escolhido, vêm primeiro as páginas onde ele aparece */
const PALAVRA = {guitarra: 'guitar', piano: 'piano', violino: 'violin', violoncelo: 'cello', flauta: 'flute', acordeao: 'accordion'};
const busca = async (q, i) => {
  const s = encodeURIComponent(q), t = w => `query&list=search&srwhat=text&srnamespace=0&srlimit=50&srprop=size&srsearch=${w}`, w = PALAVRA[i] && !sem(q).includes(PALAVRA[i]) ? PALAVRA[i] : '';
  const r = await pede([...(w ? [t(s + '%20' + w)] : []), `query&list=search&srwhat=title&srnamespace=0%7C14&srlimit=20&srprop=size&srsearch=${s}`, t(s)]);
  return r.flatMap(x => x?.query?.search || []).map(x => String(x?.title || ''));
};
const chaveQ = (q, i) => sem(q).replace(/\s+/g, ' ').trim() + '|' + (PALAVRA[i] ? i : '');
I.tem = (q, i) => mem.has(chaveQ(q, i));
I.procura = async (q, i) => {
  const ch = chaveQ(q, i), k = ch.slice(0, ch.lastIndexOf('|')); if (mem.has(ch)) return mem.get(ch);
  let l = await busca(q, i); const obras = () => { const v = new Set(); return l.map(n => /^[A-Z]\w+:/.test(n) ? null : I.parte(n)).filter(x => { if (!x) return false; const c = sem(x.nome); return v.has(c) ? false : v.add(c); }); };
  const en = I.ingles(q); if (obras().length < 3 && en && sem(en) !== k) try { l = [...l, ...await busca(en, i)]; } catch { /* fica o que já havia */ }
  const w = [k, sem(en)].map(x => x.split(/[\s-]+/).filter(Boolean)), peso = x => { const s = sem(x.nome); return w.some(l => l.length && l.every(y => s.includes(y))) ? 0 : 1; };
  const r = {obras: obras().map((x, i) => [peso(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]),
    autores: [...new Set(l.filter(n => /^Category:(?!For |Scores )[^,()]+, [^()]+$/.test(n)))].slice(0, 4).map(n => ({nome: n, t: pessoa(n.slice(9))}))};
  mem.set(ch, r); return r;
};

/* ---------- uma obra: as edições que há, por secções ---------- */
const tx = n => (n?.textContent || '').replace(/[\s\u00a0]+/g, ' ').trim();
const ficha = d => {
  const a = d.querySelector('a[href*="ImagefromIndex/"]'), n = a?.getAttribute('href').match(/ImagefromIndex\/(\d+)/)?.[1]; if (!n) return null;
  const inf = tx(d.querySelector('.we_file_info2')), ue = tx(d.querySelector('.uctagonly a')).split('/')[2] || '', ano = +(ue.match(/^\d+$/) || [])[0];
  return {n, t: tx(a), mb: +(inf.match(/([\d.]+) ?MB/) || [])[1] || 0, pp: +(inf.match(/(\d+) pp?\./) || [])[1] || 0, tipo: (tx(d.parentElement.querySelector('.we_file_info')).match(/^[A-Z][A-Z0-9]{1,4}\b/) || ['PDF'])[0],
    ue: !(/^N\*?$/.test(ue) || ano > new Date().getFullYear() % 100)};      /* a terceira letra é a situação na União Europeia; N é «não está no domínio público» */
};
const LINHAS = [[/^Edit/i, 'ed'], [/^Arr/i, 'arr'], [/^Pub/i, 'pub'], [/^Copyright/i, 'lic'], [/^Copyist/i, 'cop'], [/^Transl/i, 'tr']];
const le = (h, nome) => {
  const doc = new DOMParser().parseFromString(h, 'text/html'), g = []; let sec = '', a = '', b = '';
  doc.querySelectorAll('script,style,.noanon,.hidden,#toc,.toc,#wpaudiosection,[id^=tabAudio]').forEach(x => x.remove()); doc.querySelectorAll('.we_edition_info br').forEach(x => x.replaceWith(', '));
  for (const n of doc.querySelectorAll('h2,h3,h4,h5,h6,.we')) {
    if (/^H\d$/.test(n.tagName)) { const t = tx(n.querySelector('.mw-headline') || n), k = +n.tagName[1]; if (k < 4) { sec = t; a = b = ''; } else if (k === 4) { a = t; b = ''; } else b = t; continue; }
    const fs = [...n.querySelectorAll('.we_file_download')].map(ficha).filter(Boolean); if (!fs.length) continue; const e = {};
    for (const r of n.querySelectorAll('.we_edition_info tr')) { const c = tx(r.querySelector('th')), k = LINHAS.find(x => x[0].test(c))?.[1], v = tx(r.querySelector('td')); if (k && v && !e[k] && !r.querySelector('table')) e[k] = v; }
    g.push({sec: sec || 'Scores', sub: [b && /^complete$/i.test(a) ? '' : a, b].filter(Boolean), fs, ...e});
  }
  return {...(I.parte(nome) || {nome, t: nome, a: ''}), g};
};
I.obra = async nome => {
  const k = 'obra:' + nome; if (mem.has(k)) return mem.get(k);
  const [d] = await pede(['parse&prop=text&redirects=&page=' + encodeURIComponent(nome)], 30000), h = d?.parse?.text?.['*'];
  if (typeof h !== 'string') throw {code: 'nada', pt: 'Não encontrei esta obra no IMSLP.'};
  const o = le(h, String(d.parse.title || nome)); mem.set(k, o); return o;
};

/* ---------- pôr em português o que é sempre igual ---------- */
const FR = {'scores and parts': 'Partituras e partes', scores: 'Partituras', 'full scores': 'Partituras completas', parts: 'Partes', 'arrangements and transcriptions': 'Arranjos e transcrições', libretti: 'Libretos', other: 'Outros', 'source files': 'Ficheiros de edição', 'sheet music': 'Partituras', complete: 'Completas', selections: 'Excertos', manuscripts: 'Manuscritos', 'vocal scores': 'Reduções para canto e piano', 'piano scores': 'Reduções para piano', 'complete score': 'Partitura completa', 'complete score and part': 'Partitura e parte', 'complete score and parts': 'Partitura e partes', 'complete scores and parts': 'Partituras e partes', 'complete parts': 'Todas as partes', 'all parts': 'Todas as partes', 'full score': 'Partitura completa', 'complete book': 'Livro completo', score: 'Partitura', 'piano score': 'Partitura para piano', 'vocal score': 'Canto e piano', 'study score': 'Partitura de estudo', 'cover': 'Capa', 'preface': 'Prefácio', 'title page': 'Rosto', 'color cover': 'Capa a cores', 'front matter': 'Páginas iniciais', 'critical notes': 'Notas críticas', 'solo part': 'Parte de solista', 'piano reduction': 'Redução para piano', 'autograph manuscript': 'Manuscrito autógrafo', 'holograph manuscript': 'Manuscrito autógrafo'};
const PL = {flute: 'flauta', flutes: 'flautas', piccolo: 'flautim', violin: 'violino', violins: 'violinos', viola: 'viola', violas: 'violas', cello: 'violoncelo', cellos: 'violoncelos', bass: 'baixo', basses: 'contrabaixos', piano: 'piano', pianos: 'pianos', guitar: 'guitarra', guitars: 'guitarras', accordion: 'acordeão', accordions: 'acordeões', harpsichord: 'cravo', harp: 'harpa', harps: 'harpas', organ: 'órgão', oboe: 'oboé', oboes: 'oboés', clarinet: 'clarinete', clarinets: 'clarinetes', bassoon: 'fagote', bassoons: 'fagotes', horn: 'trompa', horns: 'trompas', trumpet: 'trompete', trumpets: 'trompetes', trombone: 'trombone', trombones: 'trombones', tuba: 'tuba', saxophone: 'saxofone', saxophones: 'saxofones', recorder: 'flauta de bisel', recorders: 'flautas de bisel', strings: 'cordas', orchestra: 'orquestra', continuo: 'baixo contínuo', voice: 'voz', voices: 'vozes', chorus: 'coro', timpani: 'tímpanos', percussion: 'percussão', brass: 'metais', woodwinds: 'madeiras', winds: 'sopros', mandolin: 'bandolim', mandolins: 'bandolins', keyboard: 'teclado', soprano: 'soprano', alto: 'contralto', tenor: 'tenor', and: 'e', or: 'ou', solo: 'solo', hands: 'mãos', part: 'parte', parts: 'partes', obbligato: 'obrigada', ripieno: 'ripieno', players: 'músicos', instruments: 'instrumentos', reduction: 'redução'};
const DUP = [[/\bdouble bass(es)?\b/gi, 'contrabaixo'], [/\bpiano[, ]+4 hands\b/gi, 'piano a 4 mãos'], [/\bmixed chorus\b/gi, 'coro misto'], [/\benglish horn\b/gi, 'corne inglês'], [/\bbass clarinet\b/gi, 'clarinete baixo'], [/\balto flute\b/gi, 'flauta alto'], [/\bstring quartet\b/gi, 'quarteto de cordas'], [/\bstring orchestra\b/gi, 'orquestra de cordas']];
const JA = new Set(DUP.flatMap(x => x[1].split(' ')).concat(Object.values(PL).flatMap(x => x.split(' '))));
/* só traduz quando conhece as palavras todas: meia frase em cada língua lê-se pior do que uma só */
I.pt = s => {
  const [, corpo, r0] = s.match(/^([^(]*?)(\s*\(.*)?$/) || [, s, ''], resto = (r0 || '').replace(/\bmonochrome\b|\bblack and white\b|\bB\/W\b/i, 'preto e branco').replace(/\((?:in )?colou?r\)/i, '(a cores)'); const f = FR[corpo.toLowerCase().replace(/\s+/g, ' ').trim()]; if (f) return f + resto;
  const de = corpo.match(/^(.+?) (parts?)$/i); if (de && !/^for /i.test(corpo)) { const x = I.pt(de[1]); if (x !== de[1] || PL[de[1].toLowerCase()]) return `${/s$/i.test(de[2]) ? 'Partes' : 'Parte'} de ${x[0].toLowerCase() + x.slice(1)}${resto}`; }
  const para = /^for /i.test(corpo); let c = corpo.replace(/^for /i, ''); for (const [r, t] of DUP) c = c.replace(r, t);
  let ok = true; c = c.replace(/[\p{L}.]+/gu, w => { const k = w.toLowerCase(); if (PL[k]) return PL[k]; if (JA.has(k) || /^([ivx]+|[a-h]|nos?\.|op\.)$/i.test(w)) return w; ok = false; return w; });
  if (!ok) return s; c = para ? 'Para ' + c : c; return c[0].toUpperCase() + c.slice(1) + resto;
};
I.licenca = s => /public domain/i.test(s) ? 'domínio público' : s.replace(/^.*?Creative Commons /i, 'CC ').replace(/Attribution/i, 'BY').replace(/-?NonCommercial/i, '-NC').replace(/-?NoDerivs|-?NoDerivatives/i, '-ND').replace(/-?ShareAlike/i, '-SA').replace(/\s*\[.*$/, '');
I.edicao = g => [g.arr && 'arranjo de ' + g.arr, g.ed && 'edição de ' + g.ed, g.cop && 'cópia de ' + g.cop.replace(/^copyist /i, ''), g.pub && g.pub.replace(/\s*\b(Plate|Reprinted|Reissue)\b.*$/i, '').replace(/^Manuscript\b/, 'manuscrito').replace(/\bn\.d\.\s*/g, 's. d. ').replace(/ ,/g, ',').replace(/[\s,.;]+$/, '').replace(/\bs\. d$/, 's. d.'), g.lic && I.licenca(g.lic)].filter(Boolean).map(x => x.length > 110 ? x.slice(0, 107).trim() + '…' : x).join(' · ');
/* a que instrumento pertence, para a estante a arrumar: vale o que estiver mais perto da folha */
const INS = [['flauta', /\bflutes?\b/i], ['violino', /\bviolins?\b/i], ['violoncelo', /\bcellos?\b|violoncello/i], ['guitarra', /\bguitars?\b/i], ['acordeao', /accordion/i], ['voz', /\bvoices?\b|\bchorus\b|\bvocal\b|soprano|\btenor\b/i], ['piano', /\bpianos?\b|keyboard/i]];
I.instrumento = (...s) => { for (const x of s) { const i = x && INS.find(y => y[1].test(x)); if (i) return i[0]; } return ''; };
})();
