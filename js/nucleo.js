/* nucleo.js — dados, navegação, som, voz, Claude e conectores. Tudo pendurado em window.M. */
(() => {
const M = window.M = window.M || {};
M.$ = (s, r = document) => r.querySelector(s);
M.$$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = M.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
M.IA = window.claude?.use ? 'Claude' : 'assistente';   /* quem responde: na app do Claude é ele; no site, o que a pessoa ligar */
M.local = location.protocol === 'file:'; /* a cópia que corre do disco, sem servidor nem conta */
const usa = M.usa = n => window.claude?.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null);

/* ---------- datas ---------- */
const DIAS = M.DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = M.MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const p2 = n => String(n).padStart(2, '0');
M.iso = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
M.deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
M.mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
M.diaSem = (d = new Date()) => d.getDay() || 7; /* 1 = segunda … 7 = domingo */
M.porExtenso = d => `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
M.min = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
M.hora = m => `${p2(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${p2(Math.round(m) % 60)}`;
M.agoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
M.duracao = m => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + p2(m % 60) : ''}`; };
M.relogio = s => `${Math.floor(s / 60)}:${p2(Math.floor(s % 60))}`;
M.semana = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + 4 - M.diaSem(x)); const j = new Date(x.getFullYear(), 0, 1); return `${x.getFullYear()}-S${p2(Math.ceil(((x - j) / 864e5 + 1) / 7))}`; };
M.nSemana = (d = new Date()) => Math.floor((M.mais(d, 1 - M.diaSem(d)) - new Date(2024, 0, 1)) / 6048e5);

/* ---------- dados: memória + localStorage + base de dados do artefacto ---------- */
const K = 'mundos1:', mem = {}, sujos = new Set(), ouvintes = new Set(), filas = {};
let db = null, cheio = false; M.sinc = 'local'; M.chegou = new Set();   /* chegou: as colecções da base de dados do artefacto que já vieram inteiras */
/* cada registo lê-se à parte: um estragado não leva os outros atrás. O que começa por «~» é deste aparelho e não é um registo. */
try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(K) && k[K.length] !== '~') try { mem[k.slice(K.length)] = JSON.parse(localStorage.getItem(k)); } catch (e) { console.warn('registo estragado', k, e); } } } catch {}
try { (JSON.parse(localStorage.getItem(K + '~sujos')) || []).forEach(p => sujos.add(p)); } catch {}
const guardaSujos = () => { try { localStorage.setItem(K + '~sujos', JSON.stringify([...sujos])); } catch {} };
const local = p => { try { mem[p] == null ? localStorage.removeItem(K + p) : localStorage.setItem(K + p, JSON.stringify(mem[p])); } catch { if (!cheio) { cheio = true; setTimeout(() => M.avisa('O espaço deste browser para o Mundos acabou: o que fizeres agora pode não ficar guardado.', 'Ver', () => M.ir('definicoes-dados')), 50); } } guardaSujos(); };
const avisa = M.toca = p => { for (const o of [...ouvintes]) if (p.startsWith(o[0])) o[1](p); };
M.le = (p, def) => mem[p] ?? def;
M.poe = (p, v) => { mem[p] = v; sujos.add(p); local(p); M.aoMudar?.(p); avisa(p); poeFila(p); return v; };
M.junta = (p, v) => M.poe(p, {...(mem[p] || {}), ...v});
M.tira = p => { mem[p] = null; sujos.add(p); local(p); M.aoMudar?.(p); avisa(p); poeFila(p); };
/* o que vem da casa dos dados (casa.js) entra por aqui, sem contar como mudança feita neste aparelho */
M.recebe = (p, v, calado) => { if (v == null) delete mem[p]; else mem[p] = v; sujos.delete(p); local(p); if (!calado) avisa(p); };
/* muitos registos de uma vez: cada ouvinte é chamado uma vez por assunto, e não uma por registo */
M.tocaVarios = l => { const g = new Map(); for (const p of l) { const k = p.startsWith('itens/') ? p.replace(/-.*/, '') : p.startsWith('dias/') ? 'dias/' : p; if (!g.has(k)) g.set(k, p); } g.forEach(p => avisa(p)); };
M.chaves = () => Object.keys(mem); M.porEnviar = () => sujos; M.enviados = l => { for (const p of l) { sujos.delete(p); if (mem[p] == null) delete mem[p]; } guardaSujos(); };
/* dois separadores abertos no mesmo browser: o que um guarda chega logo ao outro */
if (!window.claude?.use) addEventListener('storage', e => { if (!e.key?.startsWith(K) || e.key[K.length] === '~') return; const p = e.key.slice(K.length); try { const v = e.newValue == null ? undefined : JSON.parse(e.newValue); if (JSON.stringify(mem[p]) === JSON.stringify(v)) return; if (v === undefined) delete mem[p]; else mem[p] = v; avisa(p); } catch {} });
M.quando = (p, f) => { const o = [p, f]; ouvintes.add(o); const sai = () => ouvintes.delete(o); M.aoSair?.(sai); return sai; };
M.itens = tipo => Object.entries(mem).filter(([p, v]) => v && v.tipo === tipo && p.startsWith('itens/')).map(([p, v]) => ({...v, id: p.slice(6)})).sort((a, b) => (a.ordem ?? 1e9) - (b.ordem ?? 1e9) || (a.criado || 0) - (b.criado || 0));
M.poeItem = v => { const id = v.id || `${v.tipo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`; const {id: _, ...r} = v; M.poe('itens/' + id, {criado: Date.now(), ...(mem['itens/' + id] || {}), ...r}); return id; };
M.tiraItem = id => M.tira('itens/' + id);
function poeFila(p) { const f = filas[p] = filas[p] || {}; clearTimeout(f.t); f.t = setTimeout(() => escreve(p), 600); }
async function escreve(p) {
  const f = filas[p] = filas[p] || {}; if (!db || f.a) { f.outra = !!f.a; return; }
  f.a = true; const v = mem[p], foto = JSON.stringify(v);
  try { v == null ? await db.doc(p).delete() : await db.doc(p).set(JSON.parse(foto)); if (JSON.stringify(mem[p]) === foto) { sujos.delete(p); if (v == null) delete mem[p]; local(p); } }
  catch (e) { if (e?.code === 'quota_exceeded') M.avisa('A base de dados está cheia. Apaga itens antigos.'); else if (e?.code === 'unavailable') setTimeout(() => escreve(p), 4000 + Math.random() * 3000); }
  f.a = false; if (f.outra) { f.outra = false; poeFila(p); }
}
function ouve(q, col, tudo) {
  q.onSnapshot(s => {
    const vistos = new Set();
    for (const d of s.docs) { const p = `${col}/${d.id}`; vistos.add(p); if (sujos.has(p)) continue; const v = JSON.stringify(d.data()); if (JSON.stringify(mem[p]) !== v) { mem[p] = JSON.parse(v); local(p); avisa(p); } }
    if (!s.metadata.fromCache) { M.chegou.add(col); if (tudo) for (const p in mem) if (p.startsWith(col + '/') && !vistos.has(p) && !sujos.has(p)) { delete mem[p]; local(p); avisa(p); } if (M.sinc !== 'sim') { M.sinc = 'sim'; avisa('~sinc'); } }
  }, e => { M.sinc = 'erro'; avisa('~sinc'); console.warn('dados', col, e?.code); });
}
M.ligaDados = async () => {
  db = await usa('db');
  if (!db) { if (M.casa) return M.casa.arranca(); M.sinc = 'local'; avisa('~sinc'); return; }   /* fora do Claude, a casa dos dados é a que a pessoa escolheu */
  M.sinc = 'liga'; avisa('~sinc');
  ouve(db.collection('estado'), 'estado', true); ouve(db.collection('itens'), 'itens', true); ouve(db.collection('dias').orderBy('dia', 'desc').limit(70), 'dias', false);
  setTimeout(() => { if (M.sinc === 'liga') { M.sinc = 'lento'; avisa('~sinc'); } }, 10000);
  for (const p of sujos) poeFila(p);
};

/* o dia de hoje e onde ficaste em cada mundo */
M.dia = (d = M.iso()) => mem['dias/' + d] || {dia: d};
M.mudaDia = (f, d = M.iso()) => { const x = JSON.parse(JSON.stringify(M.dia(d))); x.dia = d; f(x); M.poe('dias/' + d, x); };
M.marca = (m, t, h) => { const p = M.le('estado/posicoes', {}), a = p[m]; if (a && a.t === t && a.h === h) return; M.poe('estado/posicoes', {...p, [m]: {t, h, ts: Date.now()}}); };
M.pos = m => M.le('estado/posicoes', {})[m];
/* tudo o que está guardado, para a cópia de segurança; e a reposição a partir dela */
M.tudo = () => JSON.parse(JSON.stringify(mem));
M.poeTudo = o => { let n = 0; for (const p in o) if (/^(estado|itens|dias)\//.test(p) && o[p] != null) { M.poe(p, o[p]); n++; } return n; };
M.cfg = (k, def) => M.le('estado/geral', {})[k] ?? def;
M.poeCfg = (k, v) => M.junta('estado/geral', {[k]: v});

/* ---------- navegação ---------- */
let limpar = []; M.vistas = {}; M.barras = {}; M.indice = []; M.procuras = [];   /* procuras: linhas que aparecem na pesquisa geral com as palavras escritas */
M.aoSair = f => limpar.push(f);
M.limpaVista = () => { const l = limpar; limpar = []; l.forEach(f => { try { f(); } catch (e) { console.warn(e); } }); };
M.ir = h => { h = h.replace(/^#/, ''); if (location.hash.slice(1) === h) M.rota(); else location.hash = h; };
M.parte = () => { const [m, v, ...r] = (location.hash.slice(1) || 'painel').split('-'); return {m, v: v || '', id: r.join('-')}; };

/* ---------- pequenas peças de interface ---------- */
const IC = {
  grelha: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', lupa: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21', agenda: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  roda: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  mais: 'M12 5v14M5 12h14', gota: 'M12 3.5q6 6.6 6 11a6 6 0 0 1-12 0q0-4.4 6-11z', micro: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7', certo: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', tocar: 'M8 5l11 7l-11 7z', pausa: 'M8 5v14M16 5v14', seta: 'M5 12h14M13 6l6 6l-6 6', esq: 'M15 5l-7 7l7 7', dir: 'M9 5l7 7l-7 7',
  som: 'M4 10v4h4l5 4V6L8 10zM16 9q2 3 0 6M18.5 6.5q4 5.5 0 11', fora: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', lapis: 'M4 20l1-4L16 5l3 3L8 19z', lixo: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', estrela: 'M12 3l2.7 5.8l6.3.8l-4.6 4.3l1.2 6.2L12 17l-5.6 3.1l1.2-6.2L3 9.6l6.3-.8z',
  recolhe: 'M4 5h16v14H4zM9.5 5v14M16.5 9.5L14 12l2.5 2.5', mostra: 'M4 5h16v14H4zM9.5 5v14M14 9.5l2.5 2.5-2.5 2.5', abre: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7', encolhe: 'M13 5v6h6M20 4l-7 7M11 19v-6H5M4 20l7-7',
  relogio: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2', parar: 'M6 6h12v12H6z', repetir: 'M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5', balao: 'M4 5h16v11H11l-5 4v-4H4z', copia: 'M8 8h12v12H8zM16 8V4H4v12h4',
  pessoas: 'M9 5a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 9 5zM3 19q0-5 6-5t6 5M16 5.5a3 3 0 0 1 0 5.6M17.5 14.3q3.5.8 3.5 4.7',
  nuvem: 'M7 18h10.5a3.6 3.6 0 0 0 .5-7.1A6 6 0 0 0 6.3 9.7A4.2 4.2 0 0 0 7 18z', pasta: 'M3 6h6.5l2 2.5H21V19H3z', baixar: 'M12 4v11M7 11l5 5l5-5M5 20h14', pc: 'M3 5h18v11H3zM9 20h6M12 16v4', folha: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', indice: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01'
};
M.ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
let tAviso; M.avisa = (txt, nome, fn) => {
  const a = M.$('#aviso'); a.innerHTML = `<span>${esc(txt)}</span>${nome ? `<button>${esc(nome)}</button>` : ''}`; a.hidden = false;
  if (nome) a.querySelector('button').onclick = () => { a.hidden = true; fn(); };
  clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, nome ? 7000 : 3600);
};
/* folha: caixa de diálogo dentro da página. html de confiança; os valores do utilizador passam por esc() */
M.folha = (titulo, html, monta) => {
  const d = M.$('#folha'), antes = document.activeElement;
  d.innerHTML = `<div class="folha-c" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><header><h2>${esc(titulo)}</h2><button class="ic" data-fecha aria-label="Fechar">${M.ic('x')}</button></header><div class="folha-m">${html}</div></div>`;
  d.hidden = false; document.body.classList.add('com-folha');
  const fecha = () => { d.hidden = true; d.innerHTML = ''; document.body.classList.remove('com-folha'); antes?.focus?.({preventScroll: true}); };
  d.onclick = e => { if (e.target === d || e.target.closest('[data-fecha]')) fecha(); };
  M.fechaFolha = fecha; monta?.(d.querySelector('.folha-m'), fecha);
  (d.querySelector('[autofocus]') || d.querySelector('.folha-m input,.folha-m button') || d.querySelector('button')).focus({preventScroll: true});
};
M.campos = f => Object.fromEntries(new FormData(f));
/* texto do Claude: escapa tudo e só depois põe negrito, listas, títulos e ligações https */
M.md = t => {
  const linha = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  let h = '', l = ''; const fecha = () => { if (l) { h += `</${l}>`; l = ''; } };
  for (const s of String(t).split('\n')) {
    const m = s.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)/), q = s.match(/^#{1,4}\s+(.*)/);
    if (m) { const n = m[1] ? 'ul' : 'ol'; if (l !== n) { fecha(); h += `<${n}>`; l = n; } h += `<li>${linha(m[3])}</li>`; } else { fecha(); if (q) h += `<h4>${linha(q[1])}</h4>`; else if (s.trim()) h += `<p>${linha(s)}</p>`; }
  } fecha(); return h;
};

/* ---------- som (gerado, sem ficheiros) ---------- */
let ac; const audio = () => { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; };
const S = M.som = {
  ctx: audio,
  tom(f, dur = .15, o = {}) { try { const a = audio(), t = o.t ?? a.currentTime, os = a.createOscillator(), g = a.createGain(); os.type = o.tipo || 'sine'; os.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v ?? .25, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); os.connect(g).connect(a.destination); os.start(t); os.stop(t + dur + .02); } catch {} },
  bip(n = 1) { if (M.cfg('sons', true)) for (let i = 0; i < n; i++) S.tom(880, .18, {t: audio().currentTime + i * .24}); },
  clique(forte, t) { S.tom(forte ? 1700 : 1050, .05, {v: forte ? .4 : .22, tipo: 'square', t}); },
  /* palma seca para o compás */
  palma(forte, t) { const a = audio(), n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * .05, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (forte ? 420 : 200)); n.buffer = b; const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = forte ? 1500 : 2600; g.gain.value = forte ? 1.4 : .4; n.connect(f).connect(g).connect(a.destination); n.start(t ?? a.currentTime); },
  /* nota de piano simples */
  piano(midi, dur = .8, t, v = .3) { const a = audio(), f = 440 * 2 ** ((midi - 69) / 12); t = t ?? a.currentTime; [[1, 1], [2, .35], [3, .16], [4, .07]].forEach(([h, k]) => S.tom(f * h, dur * (1.3 - h * .15), {v: v * k, t, tipo: h === 1 ? 'triangle' : 'sine'})); },
  /* metrónomo afinado pelo relógio de áudio: chama fn(indice, instante) */
  pulso(bpm, fn) { const a = audio(); let i = 0, prox = a.currentTime + .08; const id = setInterval(() => { while (prox < a.currentTime + .15) { const k = i++, q = prox; fn(k, q); prox += 60 / (typeof bpm === 'function' ? bpm() : bpm); } }, 30); return () => clearInterval(id); },
  quando(t, f) { setTimeout(f, Math.max(0, (t - audio().currentTime) * 1000)); },
  /* fundo contínuo: ondas, chuva, vento ou ruído castanho */
  fundo(tipo, vol = .5) {
    const a = audio(), n = a.sampleRate * 8, b = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let u = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (tipo === 'chuva') d[i] = w * .5; else { u = (u + .02 * w) / 1.02; d[i] = u * 3.2; } } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), m = a.createGain(), lfos = []; s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / a.sampleRate;
    f.type = tipo === 'chuva' ? 'bandpass' : 'lowpass'; f.frequency.value = {ondas: 700, chuva: 3400, vento: 420, castanho: 500}[tipo]; f.Q.value = tipo === 'chuva' ? .4 : .7;
    const lfo = (hz, prof, alvo) => { const o = a.createOscillator(), k = a.createGain(); o.frequency.value = hz; k.gain.value = prof; o.connect(k).connect(alvo); o.start(); lfos.push(o); };
    g.gain.value = tipo === 'ondas' ? .55 : .8;
    if (tipo === 'ondas') { lfo(.095, .42, g.gain); lfo(.061, .16, g.gain); lfo(.095, 380, f.frequency); } if (tipo === 'vento') { lfo(.07, .35, g.gain); lfo(.11, 210, f.frequency); }
    m.gain.setValueAtTime(.0001, a.currentTime); m.gain.linearRampToValueAtTime(vol, a.currentTime + 2.5); s.connect(f).connect(g).connect(m).connect(a.destination); s.start();
    return {volume(v) { m.gain.cancelScheduledValues(a.currentTime); m.gain.linearRampToValueAtTime(v, a.currentTime + .3); }, para(seg = 1.5) { m.gain.cancelScheduledValues(a.currentTime); m.gain.setValueAtTime(m.gain.value, a.currentTime); m.gain.linearRampToValueAtTime(.0001, a.currentTime + seg); setTimeout(() => { try { s.stop(); lfos.forEach(o => o.stop()); } catch {} }, seg * 1000 + 100); }};
  }
};

/* ---------- voz: usa a do aparelho se houver na língua certa, senão a do Claude ---------- */
let vz = null, falar = 0;
const vozes = () => { try { return speechSynthesis.getVoices(); } catch { return []; } }; vozes();
M.voz = {
  async diz(txt, o = {}) {
    const eu = ++falar, lg = o.lang || 'pt-PT', v = vozes().find(x => x.lang.replace('_', '-') === lg) || (lg !== 'pt-PT' && vozes().find(x => x.lang.slice(0, 2) === lg.slice(0, 2)));
    if (v) return new Promise(ok => { const u = new SpeechSynthesisUtterance(txt); u.voice = v; u.lang = v.lang; u.rate = o.rate || 1; u.onend = () => ok(true); u.onerror = () => ok(false); if (!o.fila) speechSynthesis.cancel(); speechSynthesis.speak(u); });
    vz = vz || await usa('tts'); if (!vz || eu !== falar) return false;
    const partes = txt.match(/[\s\S]{1,1800}(?:[.!?…]\s|\n|$)/g) || [txt];
    try { await vz.speak(partes.map(p => ({text: p, ...(lg.startsWith('pt') ? {language: 'pt-BR'} : lg.startsWith('en') ? {language: 'en'} : {})})), {rate: Math.min(Math.max(o.rate || 1, .7), 1.5)}); return true; } catch { return false; }
  },
  para() { falar++; try { speechSynthesis.cancel(); } catch {} try { vz?.stop(); } catch {} }
};

/* ---------- Claude dentro da página ---------- */
const FALHA = {not_granted: 'O Claude não foi autorizado nesta página. Recarrega e aceita o pedido para usar esta parte.', sampling_disabled: 'O Claude não está disponível nesta conta.', rate_limited: 'Demasiados pedidos seguidos ou limite de uso atingido. Tenta mais tarde.', session_expired: 'A sessão terminou. Entra outra vez no Claude.', refused: 'O Claude preferiu não responder a este pedido. Muda a pergunta.', invalid_json: 'A resposta veio incompleta. Tenta outra vez.', prompt_too_large: 'O texto é grande demais. Usa um excerto.'};
M.claude = {
  async disponivel() { return !!(M._s = M._s || await usa('sample')); },
  /* o.json devolve dados; o.web deixa pesquisar; o.texto(t) recebe o texto enquanto chega */
  async pede(entrada, o = {}) {
    const s = M._s = M._s || await usa('sample'); if (!s) throw {code: 'sem', pt: 'Esta parte só funciona com a página aberta no Claude.'};
    const op = {signal: o.signal, cache: o.cache ?? false, modelTier: o.nivel || 'default'}; if (o.texto) op.onText = x => o.texto(x.text);
    if (o.web) { const l = await s.limits().catch(() => null); if (l?.webSearch) op.webSearch = true; else if (o.web === 'obrigatorio') throw {code: 'sem', pt: 'Aqui o Claude não consegue pesquisar na Web, e sem fontes não te vou dar notícias. Abre esta página no browser ou na aplicação do Claude.'}; }
    try { return o.json ? await s.json(entrada, op) : await s(entrada, op); } catch (e) { throw {...e, pt: FALHA[e?.code] || (e?.code === 'cancelled' ? '' : 'O Claude não respondeu desta vez. Tenta outra vez.')}; }
  },
  /* escreve a resposta num elemento, com botão de parar; devolve {text, sources} ou null */
  async em(el, entrada, o = {}) {
    const ctl = new AbortController(); M.aoSair(() => ctl.abort());
    el.hidden = false; el.innerHTML = `<div class="resp" aria-live="polite"><p class="pensa">A pensar…</p></div><button class="lig" data-para>${M.ic('parar')} Parar</button>`;
    const r = el.querySelector('.resp'); el.querySelector('[data-para]').onclick = () => ctl.abort();
    try {
      const x = await M.claude.pede(entrada, {...o, signal: ctl.signal, texto: t => { r.innerHTML = M.md(t); }});
      r.innerHTML = M.md(x.text) + (x.truncated ? '<p class="nota">A resposta ficou cortada. Pede uma parte de cada vez.</p>' : '');
      const f = (x.sources || []).filter(s => /^https?:\/\//.test(s.url)); if (f.length) r.innerHTML += `<p class="fontes">Fontes: ${f.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join(' · ')}</p>`;
      el.querySelector('[data-para]')?.remove(); return x;
    } catch (e) { r.innerHTML = (e.text ? M.md(e.text) : '') + (e.pt ? `<p class="nota">${esc(e.pt)}</p>` : ''); el.querySelector('[data-para]')?.remove(); return null; }
  }
};

/* ---------- conectores ---------- */
const LIG = {needs_reauth: s => `A ligação ao ${s} expirou. Volta a ligá-la em Definições → Conectores, no Claude.`, server_not_connected: s => `O ${s} não está ligado a esta conta do Claude.`, not_in_manifest: s => `Não autorizaste o ${s} nesta página.`, consent_required: s => `Falta autorizar o ${s} nesta página.`, approval_required: s => `O ${s} precisa da tua autorização. Carrega outra vez e aceita.`, blocked_by_policy: s => `Esta acção do ${s} não está disponível.`, selection_required: s => `Tens mais do que uma conta de ${s}. Escolhe uma no Claude.`, held_export: () => 'Os conectores não funcionam nesta vista.', response_too_large: () => 'A resposta era grande demais.'};
M.liga = {
  async chama(serv, ferr, dados, o) {
    const m = M._m = M._m || await usa('mcp'); if (!m) throw {code: 'sem', pt: 'Os conectores só funcionam com a página aberta no Claude.'};
    try { const r = await m.callTool(serv, ferr, dados, o); return r.payload ?? r; } catch (e) { throw {...e, pt: (LIG[e?.code] || (s => `O ${s} não respondeu. Tenta daqui a pouco.`))(serv)}; }
  },
  jaPode: s => (M.le('estado/geral', {}).autorizado || []).includes(s),
  pode: s => { const a = M.le('estado/geral', {}).autorizado || []; if (!a.includes(s)) M.poeCfg('autorizado', [...a, s]); }
};
/* mostra outro artefacto do Claude dentro da página */
M.embute = async (el, link, titulo, alto) => {
  el.innerHTML = `<a class="bt" href="${esc(link)}" target="_blank" rel="noopener">Abrir «${esc(titulo)}» ${M.ic('fora')}</a>`; if (alto) el.style.height = alto; el.title = titulo;
  const e = await usa('embed'); try { const r = await e?.render?.(el, {server: 'Artifacts', tool: 'render_artifact', input: {slug: link}}); if (r) M.aoSair(() => r.remove()); } catch {}
};
M.copia = t => navigator.clipboard.writeText(t).then(() => M.avisa('Copiado.'), () => M.avisa('Não consegui copiar. Selecciona o texto à mão.'));
})();
