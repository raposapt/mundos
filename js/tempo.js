/* tempo.js — o tempo em várias cidades, no painel: desliza-se de uma para a outra.
   Dados do Open-Meteo (CC BY 4.0), sem conta nem chave; vão só as coordenadas das cidades desta lista. */
(() => {
const M = window.M, {$, $$, esc} = M;
const CIDADES = M.CIDADES = [
  ['lisboa', 'Lisboa', 38.72, -9.14], ['copenhaga', 'Copenhaga', 55.68, 12.57], ['lausanne', 'Lausanne', 46.52, 6.63], ['delft', 'Delft', 52.01, 4.36],
  ['uppsala', 'Uppsala', 59.86, 17.64], ['tubingen', 'Tübingen', 48.52, 9.06], ['singapura', 'Singapura', 1.35, 103.82], ['osaka', 'Osaka', 34.69, 135.50]
].map(([id, nome, lat, lon]) => ({id, nome, lat, lon}));
const H = 36e5, LUZ = 35 * 6e4, VALE = 30 * 6e4, K = 'mundos-tempo', KC = 'mundos-tempo-cidade', AQUI = CIDADES.map(c => c.lat + ',' + c.lon).join(';');

/* códigos da OMM: a partir de qual, o que se desenha, a palavra */
const COD = [[0, 'clear', 'Céu limpo', 'Sol'], [2, 'partly', 'Pouco nublado'], [3, 'cloudy', 'Nublado'], [45, 'fog', 'Nevoeiro'], [51, 'rain', 'Chuvisco'], [56, 'rain', 'Chuva gelada'], [61, 'rain', 'Chuva fraca'], [63, 'rain', 'Chuva'], [65, 'rain', 'Chuva forte'], [66, 'rain', 'Chuva gelada'],
  [71, 'snow', 'Neve fraca'], [73, 'snow', 'Neve'], [75, 'snow', 'Neve forte'], [77, 'snow', 'Neve'], [80, 'rain', 'Aguaceiros'], [82, 'rain', 'Chuva forte'], [85, 'snow', 'Aguaceiros de neve'], [95, 'storm', 'Trovoada'], [96, 'storm', 'Trovoada com granizo']];
const cod = n => COD.filter(c => c[0] <= (n ?? 3)).pop();
/* índice UV: escalões da OMS. Ar: índice europeu (IQAr) nos escalões que o Open-Meteo usa */
const UV = [[3, 'Baixo', '#3f8f3a'], [6, 'Moderado', '#e0b000'], [8, 'Alto', '#e8791a'], [11, 'Muito alto', '#d12f2f'], [1e9, 'Extremo', '#8d4bb8']];
const AR = [[20, 'Bom', '#2fa79b'], [40, 'Razoável', '#3f8f3a'], [60, 'Moderado', '#e0b000'], [80, 'Mau', '#e8791a'], [100, 'Muito mau', '#d12f2f'], [1e9, 'Extremamente mau', '#7a2348']];
const uvDe = v => UV.find(x => Math.round(v) < x[0]), arDe = v => AR.find(x => v <= x[0]);
const g = v => `${Math.round(v) || 0}°`.replace('-', '−'), num = v => v == null ? '–' : String(Math.round(v * 10) / 10).replace('.', ',');
const fmt = (z, o) => { try { return new Intl.DateTimeFormat('pt-PT', {...o, timeZone: z}); } catch { return new Intl.DateTimeFormat('pt-PT', o); } };
const horaEm = (t, z) => fmt(z, {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(t);
const diaEm = (t, z) => fmt(z, {year: 'numeric', month: '2-digit', day: '2-digit'}).format(t);

/* ---------- dados ---------- */
let dados = null, pede = null, falhou = false;
try { const x = JSON.parse(localStorage.getItem(K)); if (x?.aqui === AQUI) dados = x; } catch {}
const busca = async (u, q) => { const r = await fetch(`${u}?latitude=${CIDADES.map(c => c.lat)}&longitude=${CIDADES.map(c => c.lon)}&${q}&timezone=auto&timeformat=unixtime`, {signal: AbortSignal.timeout?.(12000)}); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); return Array.isArray(j) ? j : [j]; };
async function carrega() {
  const [tempo, ar] = await Promise.all([
    busca('https://api.open-meteo.com/v1/forecast', 'current=temperature_2m,weather_code,is_day,uv_index&hourly=temperature_2m,weather_code,is_day,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&forecast_days=6'),
    /* se só o ar falhar, o resto aparece à mesma */
    busca('https://air-quality-api.open-meteo.com/v1/air-quality', 'current=european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide').catch(e => (console.warn('ar', e), []))
  ]);
  const agora = Date.now();
  dados = {aqui: AQUI, em: agora, c: Object.fromEntries(CIDADES.map((c, i) => {
    const {current: n, hourly: h, daily: d, timezone: z} = tempo[i], a = ar[i]?.current;
    return [c.id, {z, n: {t: n.temperature_2m, c: n.weather_code, d: n.is_day, u: n.uv_index},
      h: h.time.map((t, k) => ({em: t * 1000, t: h.temperature_2m[k], c: h.weather_code[k], d: h.is_day[k], u: h.uv_index[k]})).filter(x => x.t != null && x.em > agora - H && x.em < agora + 32 * H),
      d: d.time.map((t, k) => ({em: t * 1000 + 12 * H, c: d.weather_code[k], hi: d.temperature_2m_max[k], lo: d.temperature_2m_min[k], n: d.sunrise[k] * 1000, p: d.sunset[k] * 1000, u: d.uv_index_max[k]})).filter(x => x.hi != null),
      a: a && a.european_aqi != null ? {em: a.time * 1000, i: a.european_aqi, pm25: a.pm2_5, pm10: a.pm10, o3: a.ozone, no2: a.nitrogen_dioxide} : null}];
  }))};
  try { localStorage.setItem(K, JSON.stringify(dados)); } catch {}
}
const actualiza = () => pede = pede || carrega().then(() => { falhou = false; }, e => { falhou = true; console.warn('tempo', e); }).finally(() => { pede = null; });

/* o que se mostra agora numa cidade; nada, se o que está guardado já não chega à hora actual */
function ve(id) {
  const x = dados?.c[id], t = Date.now(); if (!x) return null;
  const h = x.h.filter(k => k.em <= t).pop(), hoje = x.d.find(k => diaEm(k.em, x.z) === diaEm(t, x.z)); if (!h || !hoje || t >= h.em + H) return null;
  const n = t - dados.em < H ? x.n : h, sol = hoje.n > 0 && hoje.p > hoje.n, perto = k => sol && Math.abs(t - k) < LUZ;
  const fase = perto(hoje.n) ? 'dawn' : perto(hoje.p) ? 'dusk' : (sol ? t >= hoje.n && t < hoje.p : n.d) ? 'day' : 'night', k = cod(n.c);
  return {z: x.z, t: n.t, uv: n.u, uvMax: hoje.u, hi: Math.max(hoje.hi, n.t), lo: Math.min(hoje.lo, n.t), fase, tipo: k[1], ceu: fase !== 'night' && k[3] || k[2], ar: x.a && t - x.a.em < 4 * H ? x.a : null, horas: x.h.filter(q => q.em > t), dias: x.d.filter(q => q.em > hoje.em)};
}

/* ---------- a tira de cidades ---------- */
const telas = {}; /* o último desenho de cada cidade: voltar ao painel não o refaz */
const medida = (nome, v, esc3, extra) => `<span class="t-m" style="--e:${v == null ? 'transparent' : esc3[2]}"><small>${nome}</small><b>${v == null ? '–' : Math.round(v)}</b><em>${v == null ? 'Sem dados' : esc3[1]}</em>${extra || ''}</span>`;
function cartao(c) {
  const v = ve(c.id);
  if (!v) return `<span class="t-q vazio"><span class="t-p"><b>${c.nome}</b><i>–</i><span>${falhou ? 'Sem ligação' : 'A ler o céu…'}</span></span></span>`;
  return `<span class="t-q${v.fase === 'night' ? ' noite' : ''}"><span class="t-p"><b>${c.nome}</b><i>${g(v.t)}<sup>C</sup></i><span>${v.ceu}</span></span><span class="t-b">${g(v.hi)} máx. · ${g(v.lo)} mín.</span><time>${horaEm(Date.now(), v.z)}</time></span>
  <span class="t-ms">${medida('Índice UV', v.uv, v.uv == null ? null : uvDe(v.uv), v.uvMax == null ? '' : `<small>máx. hoje ${Math.round(v.uvMax)}</small>`)}${medida('Qualidade do ar', v.ar?.i, v.ar && arDe(v.ar.i), '<small>índice europeu</small>')}</span>`;
}
function desenha(bt) {
  const id = bt.dataset.c, v = ve(id), q = $('.t-q', bt); if (!v) return;
  const w = q.clientWidth, h = q.clientHeight, k = [w, h, v.fase, v.tipo, devicePixelRatio].join(); if (!w) return;
  if (telas[id]?.k !== k) { const t = document.createElement('canvas'); t.setAttribute('aria-hidden', 'true'); try { M.arteTempo.cena(t, w, h, {phase: v.fase, kind: v.tipo}); } catch (e) { return console.warn('aguarela', e); } telas[id] = {k, t}; }
  q.prepend(telas[id].t);
}
M.tempo = el => {
  let cid = 'lisboa', vivo = true; try { cid = localStorage.getItem(KC) || cid; } catch {} if (!CIDADES.some(c => c.id === cid)) cid = 'lisboa';
  el.innerHTML = `<div class="t-n" role="group" aria-label="Cidade">${CIDADES.map(c => `<button data-ir="${c.id}">${c.nome}</button>`).join('')}</div><div class="t-r">${CIDADES.map(c => `<button class="t-c" data-c="${c.id}"></button>`).join('')}</div><p class="t-f"><span></span> Dados: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> e CAMS</p>`;
  const r = $('.t-r', el), nav = $('.t-n', el), bts = $$('.t-c', el);
  const sel = id => { cid = id; $$('button', nav).forEach(b => { const s = b.dataset.ir === id; b.setAttribute('aria-pressed', s); if (s) nav.scrollLeft = b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2; }); try { localStorage.setItem(KC, id); } catch {} };
  const vai = (id, suave) => r.scrollTo({left: bts.find(b => b.dataset.c === id).offsetLeft - bts[0].offsetLeft, behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'});
  let fila = 0; const pinta = () => {
    if (!vivo) return; bts.forEach(b => { b.innerHTML = cartao(CIDADES.find(c => c.id === b.dataset.c)); b.disabled = !ve(b.dataset.c); const t = telas[b.dataset.c]; if (t && !b.disabled) $('.t-q', b).prepend(t.t); });
    $('.t-f span', el).innerHTML = falhou ? `${dados ? `Sem ligação; valores das ${horaEm(dados.em)}.` : 'Não consegui ler o tempo.'} <button class="lig">Tentar outra vez</button>` : dados ? `Actualizado às ${horaEm(dados.em)}.` : '';
    /* uma aguarela de cada vez, a começar pela que está à vista, para o painel não prender */
    const f = ++fila, l = [...bts].sort((a, b) => (b.dataset.c === cid) - (a.dataset.c === cid)), passo = () => { const b = l.shift(); if (!b || f !== fila || !vivo) return; desenha(b); setTimeout(passo, 16); }; setTimeout(passo, 30);
  };
  const ve2 = () => { pinta(); if (document.visibilityState === 'visible' && (!dados || Date.now() - dados.em > VALE)) actualiza().then(pinta); };
  /* o deslize escolhe a cidade; um toque no nome leva lá e fica com essa, mesmo que a tira já não possa andar mais */
  let ts, preso = 0; r.addEventListener('scroll', () => { clearTimeout(ts); ts = setTimeout(() => { if (Date.now() < preso || !r.clientWidth) return; const x = r.scrollLeft + bts[0].offsetLeft; sel([...bts].sort((a, b) => Math.abs(a.offsetLeft - x) - Math.abs(b.offsetLeft - x))[0].dataset.c); }, 90); }, {passive: true});
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ir) { preso = Date.now() + 900; sel(b.dataset.ir); vai(b.dataset.ir, true); } else if (b.dataset.c) detalhe(CIDADES.find(c => c.id === b.dataset.c)); else { b.disabled = true; actualiza().then(pinta); } };
  let tr, lw = r.clientWidth; const ro = new ResizeObserver(() => { if (r.clientWidth === lw) return; lw = r.clientWidth; clearTimeout(tr); tr = setTimeout(() => { preso = Date.now() + 300; vai(cid); pinta(); }, 150); }); ro.observe(r);
  preso = Date.now() + 400; sel(cid); ve2(); vai(cid);
  const rel = setInterval(ve2, 6e4); document.addEventListener('visibilitychange', ve2);
  M.aoSair(() => { vivo = false; clearInterval(rel); ro.disconnect(); document.removeEventListener('visibilitychange', ve2); });
};

/* ---------- uma cidade por dentro ---------- */
function detalhe(c) {
  const v = ve(c.id); if (!v) return; const a = v.ar, sinal = (x, noite) => `<canvas data-s="${cod(x.c)[1]}" ${noite ? 'data-noite' : ''} role="img" aria-label="${cod(x.c)[2]}"></canvas>`;
  const uv = u => u == null ? '' : `<span class="t-u" style="--e:${uvDe(u)[2]}">UV ${Math.round(u)}</span>`;
  M.folha(c.nome, `<div class="t-d"><p class="grande">${g(v.t)}C, ${v.ceu.toLowerCase()}. São ${horaEm(Date.now(), v.z)}.</p>
  <h3>Próximas horas</h3><ol class="t-h">${v.horas.slice(0, 24).map(x => `<li><time>${horaEm(x.em, v.z)}</time>${sinal(x, !x.d)}<b>${g(x.t)}</b>${uv(x.u)}</li>`).join('')}</ol>
  <h3>Próximos dias</h3><ol class="t-ds">${v.dias.map(x => `<li><span>${esc(fmt(v.z, {weekday: 'long'}).format(x.em))}</span>${sinal(x)}<span><b>${g(x.hi)}</b> ${g(x.lo)}</span>${uv(x.u)}</li>`).join('')}</ol>
  <h3>Ar</h3>${a ? `<p><b>${Math.round(a.i)}, ${arDe(a.i)[1].toLowerCase()}</b> no índice europeu (0 a 20 é bom, acima de 100 é extremamente mau).</p><dl>${[['PM2,5', a.pm25], ['PM10', a.pm10], ['Ozono', a.o3], ['NO₂', a.no2]].map(([n, x]) => `<div><dt>${n}</dt><dd>${num(x)} <small>µg/m³</small></dd></div>`).join('')}</dl>` : '<p class="nota">Sem dados do ar neste momento.</p>'}</div>`,
  f => $$('canvas', f).forEach(t => M.arteTempo.sinal(t, 34, t.dataset.s, 'noite' in t.dataset)));
}
CIDADES.forEach(c => M.indice.push({t: `Tempo em ${c.nome}`, s: 'Temperatura, índice UV e qualidade do ar', h: `#painel-tempo-${c.id}`}));
M.tempoAbre = id => { const c = CIDADES.find(x => x.id === id); if (c) (ve(id) ? Promise.resolve() : actualiza()).then(() => detalhe(c)); };
})();
