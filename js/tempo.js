/* tempo.js — o tempo em várias cidades, no painel: desliza-se de uma para a outra.
   As cidades e o serviço escolhem-se na página (estado/tempo) e seguem com os outros dados. As chaves dos serviços
   que as pedem ficam só neste aparelho, fora da cópia de segurança e da Drive. Aos serviços vão só as coordenadas. */
(() => {
const M = window.M, {$, $$, esc} = M;
const PADRAO = [
  ['lisboa', 'Lisboa', 38.72, -9.14, 'Portugal', 'Europe/Lisbon'], ['copenhaga', 'Copenhaga', 55.68, 12.57, 'Dinamarca', 'Europe/Copenhagen'], ['lausanne', 'Lausanne', 46.52, 6.63, 'Suíça', 'Europe/Zurich'], ['delft', 'Delft', 52.01, 4.36, 'Países Baixos', 'Europe/Amsterdam'],
  ['uppsala', 'Uppsala', 59.86, 17.64, 'Suécia', 'Europe/Stockholm'], ['tubingen', 'Tübingen', 48.52, 9.06, 'Alemanha', 'Europe/Berlin'], ['singapura', 'Singapura', 1.35, 103.82, '', 'Asia/Singapore'], ['osaka', 'Osaka', 34.69, 135.50, 'Japão', 'Asia/Tokyo']
].map(([id, nome, lat, lon, p, z]) => ({id, nome, lat, lon, p, z}));
const H = 36e5, LUZ = 35 * 6e4, K = 'mundos-tempo', KC = 'mundos-tempo-cidade', KK = 'mundos-tempo-chaves', KP = 'mundos-tempo-pedidos', MAX = 16;
let CIDADES = PADRAO;
const lista = () => { const l = (M.le('estado/tempo', {}).cidades || []).filter(c => c && c.id && c.nome && isFinite(c.lat) && isFinite(c.lon)); return CIDADES = l.length ? l : PADRAO; };
const chaves = () => { try { return JSON.parse(localStorage.getItem(KK)) || {}; } catch { return {}; } };

/* códigos da OMM: a partir de qual, o que se desenha, a palavra */
const COD = [[0, 'clear', 'Céu limpo', 'Sol'], [2, 'partly', 'Pouco nublado'], [3, 'cloudy', 'Nublado'], [45, 'fog', 'Nevoeiro'], [51, 'rain', 'Chuvisco'], [56, 'rain', 'Chuva gelada'], [61, 'rain', 'Chuva fraca'], [63, 'rain', 'Chuva'], [65, 'rain', 'Chuva forte'], [66, 'rain', 'Chuva gelada'], [68, 'snow', 'Chuva e neve'],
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
let dados = null, pede = null, falhou = false, falhouEm = 0, semChave = false;
try { const x = JSON.parse(localStorage.getItem(K)); if (x?.f) dados = x; } catch {}
/* quantos pedidos fez este browser a cada serviço, hoje e este mês; as contas de um pedido com várias cidades são por cidade */
const pedidos = () => { const d = M.iso(), m = d.slice(0, 7); let x = {}; try { x = JSON.parse(localStorage.getItem(KP)) || {}; } catch {} return {d, m, h: x.d === d ? x.h : {}, t: x.m === m ? x.t : {}}; };
const conta = (f, n = 1) => { const x = pedidos(); x.h[f] = (x.h[f] || 0) + n; x.t[f] = (x.t[f] || 0) + n; try { localStorage.setItem(KP, JSON.stringify(x)); } catch {} };
const DONO = {'api.open-meteo.com': 'om', 'air-quality-api.open-meteo.com': 'om', 'geocoding-api.open-meteo.com': 'om', 'api.met.no': 'met', 'api.openweathermap.org': 'owm', 'api.weatherapi.com': 'wapi', 'dataservice.accuweather.com': 'accu'};
const json = async (u, o = {}) => { const v = new URL(u); conta(DONO[v.host], (v.searchParams.get('latitude') || '').split(',').length); let t; const prazo = new Promise((_, mal) => { t = setTimeout(() => mal(new Error('o serviço demorou')), 12000); });
  /* o prazo conta-se cá fora, e não com um AbortSignal: há janelas que passam os pedidos por mensagem, e esse não passa */
  const pedido = fetch(u, o).then(r => { if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), {http: r.status}); return r.json(); }); return Promise.race([pedido, prazo]).finally(() => clearTimeout(t)); };
const varias = async (u, cs, q) => { const j = await json(`${u}?latitude=${cs.map(c => c.lat)}&longitude=${cs.map(c => c.lon)}&${q}&timezone=auto&timeformat=unixtime`); return Array.isArray(j) ? j : [j]; };
/* nascer e pôr do sol, para os serviços que não os dão */
const RAD = Math.PI / 180, sen = x => Math.sin(x * RAD), cosn = x => Math.cos(x * RAD);
function sol(c, em) {
  const j = Math.round(em / 864e5 - 10957.5 + c.lon / 360) - c.lon / 360, m = 357.5291 + .98560028 * j, l = m + 1.9148 * sen(m) + .02 * sen(2 * m) + 282.9372, sd = sen(l) * sen(23.44);
  const w = (sen(-.833) - sen(c.lat) * sd) / (cosn(c.lat) * Math.sqrt(1 - sd * sd)); if (Math.abs(w) > 1) return {n: 0, p: 0};
  const meio = (j + 10957.5 + .0053 * sen(m) - .0069 * sen(2 * l)) * 864e5, a = Math.acos(w) / RAD / 360 * 864e5; return {n: meio - a, p: meio + a};
}
const meioDia = (t, z) => { const [h, m] = horaEm(t, z).split(':').map(Number); return t - (h - 12) * H - m * 6e4; };
const claro = (c, t) => { const s = sol(c, meioDia(t, c.z)); return s.n ? t >= s.n && t < s.p : sen(c.lat) * (new Date(t).getMonth() > 2 && new Date(t).getMonth() < 9 ? 1 : -1) > 0; };
/* dias feitos a partir das horas; o de hoje só conta o que falta dele */
function porDias(c, pts) {
  const m = new Map(); for (const p of pts) { const k = diaEm(p.em, c.z); m.has(k) ? m.get(k).push(p) : m.set(k, [p]); }
  return [...m.values()].map((l, i) => { const em = meioDia(l[0].em, c.z), perto = l.reduce((a, b) => Math.abs(b.em - em) < Math.abs(a.em - em) ? b : a); return {em, c: perto.c, hi: Math.max(...l.map(p => p.hi ?? p.t)), lo: Math.min(...l.map(p => p.lo ?? p.t)), parc: !i, n: l.length}; }).filter((d, i) => !i || d.n > 2);
}
const deLista = (t, n) => { for (const [v, ks] of t) if (ks.includes(n)) return v; return 3; };
const naHora = t => Math.floor(t / H) * H;
/* cada serviço devolve, por cidade, {n: agora, h: horas, d: dias}, com t em °C e c em código da OMM; u (UV) se o tiver */
const SERV = {
  om: {nome: 'Open-Meteo', url: 'https://open-meteo.com/', vale: 30, mes: 3e5, nota: 'Sem conta. Junta os melhores modelos de cada zona.', async le(cs) {
    const r = await varias('https://api.open-meteo.com/v1/forecast', cs, 'current=temperature_2m,weather_code,is_day,uv_index&hourly=temperature_2m,weather_code,is_day,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&forecast_days=6');
    return r.map(({current: n, hourly: h, daily: d, timezone: z}) => ({z, n: {t: n.temperature_2m, c: n.weather_code, d: n.is_day, u: n.uv_index},
      h: h.time.map((t, k) => ({em: t * 1000, t: h.temperature_2m[k], c: h.weather_code[k], d: h.is_day[k], u: h.uv_index[k]})),
      d: d.time.map((t, k) => ({em: t * 1000 + 12 * H, c: d.weather_code[k], hi: d.temperature_2m_max[k], lo: d.temperature_2m_min[k], n: d.sunrise[k] * 1000, p: d.sunset[k] * 1000, u: d.uv_index_max[k]}))}));
  }},
  met: {nome: 'MET Norway (Yr)', url: 'https://www.yr.no/', vale: 60, nota: 'Sem conta. O instituto norueguês, o mesmo da aplicação Yr.', le: cs => Promise.all(cs.map(async c => {
    const cd = s => { s = s.replace(/_.*/, ''); if (/thunder/.test(s)) return 95; if (/sleet/.test(s)) return 68; const f = /^heavy/.test(s) ? 2 : /^light/.test(s) ? 0 : 1; if (/snowshowers/.test(s)) return 85; if (/snow/.test(s)) return [71, 73, 75][f]; if (/rainshowers/.test(s)) return f > 1 ? 82 : 80; if (/rain/.test(s)) return [61, 63, 65][f]; return {clearsky: 0, fair: 2, partlycloudy: 2, fog: 45}[s] ?? 3; };
    const j = await json(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${c.lat}&lon=${c.lon}`), pts = j.properties.timeseries.map(x => { const d = x.data, s = d.next_1_hours || d.next_6_hours || d.next_12_hours; return s && {em: Date.parse(x.time), t: d.instant.details.air_temperature, c: cd(s.summary.symbol_code), hora: !!d.next_1_hours}; }).filter(Boolean);
    const h = pts.filter(p => p.hora), n = h.filter(p => p.em <= Date.now()).pop() || h[0]; return {n: {t: n.t, c: n.c}, h, d: porDias(c, pts).slice(0, 7)};
  }))},
  owm: {nome: 'OpenWeather', url: 'https://openweathermap.org/', conta: 'https://home.openweathermap.org/users/sign_up', vale: 60, mes: 1e6, nota: 'Com a tua chave, gratuita. Previsão de 3 em 3 horas.', le: (cs, k) => Promise.all(cs.map(async c => {
    const cd = i => i < 300 ? 95 : i < 400 ? 51 : i === 500 ? 61 : i === 501 ? 63 : i === 511 ? 66 : i < 511 ? 65 : i === 522 ? 82 : i < 600 ? 80 : i === 600 ? 71 : i === 601 ? 73 : i === 602 ? 75 : i < 620 ? 68 : i < 700 ? 85 : i < 800 ? 45 : i === 800 ? 0 : i < 803 ? 2 : 3;
    const q = `lat=${c.lat}&lon=${c.lon}&units=metric&appid=${encodeURIComponent(k)}`, [a, f] = await Promise.all([json('https://api.openweathermap.org/data/2.5/weather?' + q), json('https://api.openweathermap.org/data/2.5/forecast?' + q)]);
    const n = {t: a.main.temp, c: cd(a.weather[0].id)}, pts = [{em: naHora(Date.now()), ...n}, ...f.list.map(x => ({em: x.dt * 1000, t: x.main.temp, hi: x.main.temp_max, lo: x.main.temp_min, c: cd(x.weather[0].id)}))].filter((p, i, l) => !i || p.em > l[0].em), h = [];
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], s = pts[i + 1]; for (let t = p.em; t < s.em; t += H) { const e = (t - p.em) / (s.em - p.em); h.push({em: t, t: p.t + (s.t - p.t) * e, c: e < .5 ? p.c : s.c}); } }
    return {n, h, d: porDias(c, pts)};
  }))},
  wapi: {nome: 'WeatherAPI.com', url: 'https://www.weatherapi.com/', conta: 'https://www.weatherapi.com/signup.aspx', vale: 60, mes: 1e5, nota: 'Com a tua chave, gratuita. Previsão de 3 dias.', le: (cs, k) => Promise.all(cs.map(async c => {
    const T = [[0, [1000]], [2, [1003]], [45, [1030, 1135, 1147]], [51, [1150, 1153]], [56, [1072, 1168, 1171]], [61, [1063, 1180, 1183]], [63, [1186, 1189]], [65, [1192, 1195]], [66, [1198, 1201]], [68, [1069, 1204, 1207, 1237, 1249, 1252, 1261, 1264]], [71, [1066, 1210, 1213]], [73, [1216, 1219]], [75, [1114, 1117, 1222, 1225]], [80, [1240, 1243]], [82, [1246]], [85, [1255, 1258]], [95, [1087, 1273, 1276, 1279, 1282]]], cd = x => deLista(T, x.code);
    const j = await json(`https://api.weatherapi.com/v1/forecast.json?key=${encodeURIComponent(k)}&q=${c.lat},${c.lon}&days=6&aqi=no&alerts=no`), n = j.current, fd = j.forecast.forecastday;
    return {z: j.location.tz_id, n: {t: n.temp_c, c: cd(n.condition), d: n.is_day, u: n.uv}, h: fd.flatMap(x => x.hour.map(y => ({em: y.time_epoch * 1000, t: y.temp_c, c: cd(y.condition), d: y.is_day, u: y.uv}))), d: fd.map(x => ({em: x.hour[12].time_epoch * 1000, c: cd(x.day.condition), hi: x.day.maxtemp_c, lo: x.day.mintemp_c, u: x.day.uv}))};
  }))},
  accu: {nome: 'AccuWeather', url: 'https://www.accuweather.com/', conta: 'https://developer.accuweather.com/', vale: 120, nota: 'Com a tua chave. Grátis só 14 dias, depois é pago.', le: (cs, k) => Promise.all(cs.map(async c => {
    const T = [[0, [1, 2, 33, 34]], [2, [3, 4, 5, 35, 36, 37]], [45, [11]], [80, [12, 13, 14, 39, 40]], [95, [15, 16, 17, 41, 42]], [63, [18]], [71, [19, 20, 21]], [73, [22, 23, 43, 44]], [66, [24, 26]], [68, [25, 29]]], cd = x => deLista(T, x), B = 'https://dataservice.accuweather.com/', o = {headers: {Authorization: 'Bearer ' + k}};
    let ls = {}; try { ls = JSON.parse(localStorage.getItem(K + '-locais')) || {}; } catch {} const q = c.lat + ',' + c.lon; let l = ls[q];
    if (!l) { l = (await json(B + 'locations/v1/cities/geoposition/search?q=' + q, o)).Key; try { localStorage.setItem(K + '-locais', JSON.stringify({...JSON.parse(localStorage.getItem(K + '-locais') || '{}'), [q]: l})); } catch {} }
    const [[a], hs, ds] = await Promise.all([json(`${B}currentconditions/v1/${l}?details=true`, o), json(`${B}forecasts/v1/hourly/12hour/${l}?metric=true&details=true`, o), json(`${B}forecasts/v1/daily/5day/${l}?metric=true&details=true`, o)]);
    const n = {t: a.Temperature.Metric.Value, c: cd(a.WeatherIcon), d: a.IsDayTime ? 1 : 0, u: a.UVIndex};
    return {n, h: [{em: naHora(Date.now()), ...n}, ...hs.map(x => ({em: x.EpochDateTime * 1000, t: x.Temperature.Value, c: cd(x.WeatherIcon), d: x.IsDaylight ? 1 : 0, u: x.UVIndex})).filter(x => x.em > naHora(Date.now()))],
      d: ds.DailyForecasts.map(x => ({em: meioDia(x.EpochDate * 1000, c.z), c: cd(x.Day.Icon), hi: x.Temperature.Maximum.Value, lo: x.Temperature.Minimum.Value, u: x.AirAndPollen?.find(y => y.Name === 'UVIndex')?.Value}))};
  }))}
};
/* os serviços ligados, por ordem de uso: o primeiro que responder serve, os outros ficam de reserva */
const ligados = () => { const e = M.le('estado/tempo', {}), l = (e.servicos || (e.servico ? [e.servico, 'om', 'met'] : ['om', 'met'])).filter((k, i, a) => SERV[k] && a.indexOf(k) === i); return l.length ? l : ['om']; };
const quer = () => { const c = chaves(); return ligados().map(k => k + (SERV[k].conta ? ':' + (c[k] ? c[k].length + c[k].slice(-4) : '') : '')).join(); };
const razao = e => e.falta ? 'falta a chave neste aparelho' : e.http === 401 || e.http === 403 ? 'a chave não foi aceite' : e.http === 429 ? 'o limite de pedidos esgotou-se' : 'não respondeu';
const falta = () => !dados || dados.quer !== quer() || Date.now() - dados.em > SERV[dados.f].vale * 6e4 || CIDADES.some(c => !dados.c[c.id]);
async function carrega() {
  const cs = lista(), q = quer(), om = 'https://air-quality-api.open-meteo.com/v1/air-quality';
  /* o ar vem sempre do CAMS, para o índice ser o mesmo em todos os serviços, e traz o UV a quem não o dá; se falhar, o resto aparece à mesma */
  const pAr = varias(om, cs, 'current=european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&hourly=uv_index&forecast_days=6').catch(e => (console.warn('ar', e), []));
  let r, f, ult; const porque = [];
  for (f of ligados()) { try { const k = chaves()[f]; if (SERV[f].conta && !k) throw {falta: 1}; r = await SERV[f].le(cs, k); break; } catch (e) { console.warn('tempo', f, e); ult = e; porque.push(`${SERV[f].nome}: ${razao(e)}.`); } }
  if (!r) throw ult;
  const ar = await pAr, agora = Date.now(), um = x => x == null || !isFinite(x) ? null : x;
  dados = {f, quer: q, porque: porque.join(' '), em: agora, c: Object.fromEntries(cs.map((c0, i) => {
    const x = r[i], y = ar[i], a = y?.current, z = x.z || c0.z || y?.timezone, c = {...c0, z}, us = new Map((y?.hourly?.time || []).map((t, k) => [t * 1000, y.hourly.uv_index?.[k]]));
    const uh = t => um(us.get(naHora(t))), ud = em => { const l = [...us].filter(([t, u]) => u != null && Math.abs(t - em) <= 12 * H).map(p => p[1]); return l.length ? Math.max(...l) : null; };
    return [c.id, {z, n: {...x.n, d: x.n.d ?? +claro(c, agora), u: um(x.n.u) ?? uh(agora)},
      h: x.h.filter(p => p.t != null && p.em > agora - H && p.em < agora + 32 * H).map(p => ({em: p.em, t: p.t, c: p.c, d: p.d ?? +claro(c, p.em), u: um(p.u) ?? uh(p.em)})),
      d: x.d.filter(d => d.hi != null).map(d => ({...(d.n === undefined || d.p === undefined ? {...d, ...sol(c, d.em)} : d), u: um(d.u) ?? ud(d.em)})),
      a: a && a.european_aqi != null ? {em: a.time * 1000, i: a.european_aqi, pm25: a.pm2_5, pm10: a.pm10, o3: a.ozone, no2: a.nitrogen_dioxide} : null}];
  }))};
  try { localStorage.setItem(K, JSON.stringify(dados)); } catch {}
}
/* se a lista ou o serviço mudarem a meio de uma leitura, lê-se outra vez no fim */
const actualiza = () => pede = pede || carrega().then(() => falta() ? carrega() : 0).then(() => { falhou = false; }, e => { falhou = true; semChave = !!e?.falta; falhouEm = Date.now(); console.warn('tempo', e); }).finally(() => { pede = null; });

/* o que se mostra agora numa cidade; nada, se o que está guardado já não chega à hora actual */
function ve(id) {
  const x = dados?.c[id], t = Date.now(); if (!x) return null;
  const h = x.h.filter(k => k.em <= t).pop(), hoje = x.d.find(k => diaEm(k.em, x.z) === diaEm(t, x.z)); if (!h || !hoje || t >= h.em + H) return null;
  const n = t - dados.em < H ? x.n : h, sol = hoje.n > 0 && hoje.p > hoje.n, perto = k => sol && Math.abs(t - k) < LUZ;
  const fase = perto(hoje.n) ? 'dawn' : perto(hoje.p) ? 'dusk' : (sol ? t >= hoje.n && t < hoje.p : n.d) ? 'day' : 'night', k = cod(n.c);
  return {z: x.z, t: n.t, uv: n.u, uvMax: hoje.u, hi: Math.max(hoje.hi, n.t), lo: Math.min(hoje.lo, n.t), parc: hoje.parc, fase, tipo: k[1], ceu: fase !== 'night' && k[3] || k[2], ar: x.a && t - x.a.em < 4 * H ? x.a : null, horas: x.h.filter(q => q.em > t), dias: x.d.filter(q => q.em > hoje.em)};
}

/* a previsão de hoje para uma cidade escrita à mão, para o conselheiro da roupa: {min, max, resumo, fonte}. Usa os mesmos serviços, pela mesma ordem */
const chave = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
M.tempoHoje = async nome => {
  let c = lista().find(x => chave(x.nome) === chave(nome));
  if (!c) { let j; try { j = await json(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome.split(',')[0].trim())}&count=1&language=pt&format=json`); } catch { throw {pt: 'O serviço de tempo não respondeu. Diz tu como está o tempo.'}; }
    const x = j.results?.[0]; if (!x) throw {pt: 'Não encontrei essa cidade. Confirma o nome em baixo, ou diz tu como está o tempo.'}; c = {id: 'roupa', nome: x.name, lat: x.latitude, lon: x.longitude, z: x.timezone}; }
  for (const f of ligados()) { const k = chaves()[f]; if (SERV[f].conta && !k) continue;
    try { const [x] = await SERV[f].le([c], k), z = x.z || c.z, d = x.d.find(y => diaEm(y.em, z) === diaEm(Date.now(), z)); if (d && isFinite(d.hi) && isFinite(d.lo)) return {min: Math.round(d.lo), max: Math.round(d.hi), resumo: cod(d.c)[2].toLowerCase(), fonte: SERV[f].url}; }
    catch (e) { console.warn('tempo', f, e); } }
  throw {pt: 'O serviço de tempo não respondeu. Diz tu como está o tempo.'};
};

/* ---------- a tira de cidades ---------- */
const telas = {}; /* o último desenho de cada cidade: voltar ao painel não o refaz */
const ponto = (n, v, e) => v == null ? '' : `<span style="--e:${e(v)[2]}">${n} ${Math.round(v)}</span>`;
/* de três em três horas, quando a tira é larga */
const proximas = v => { const l = v.horas.filter((_, i) => i % 3 === 2).slice(0, 5); return l.length > 2 ? `<span class="t-pr">${l.map(x => `<span><time>${horaEm(x.em, v.z).slice(0, 2)}h</time><b>${g(x.t)}</b></span>`).join('')}</span>` : ''; };
function cartao(c) {
  const v = ve(c.id);
  if (!v) return `<span class="t-q vazio"><b>${esc(c.nome)}</b><i>–</i><em>${falhou ? (semChave ? 'Falta a tua chave' : 'Sem ligação. Repetir') : 'A ler o céu…'}</em></span>`;
  return `<span class="t-q${v.fase === 'night' ? ' noite' : ''}"><b>${esc(c.nome)}</b><i>${g(v.t)}<sup>C</sup></i><span class="t-x">${esc(v.ceu)}, ${v.parc ? 'até' : 'máxima'} ${g(v.hi)}, mínima ${g(v.lo)}</span><span class="t-m">${ponto('UV', v.uv, uvDe)}${ponto('Ar', v.ar?.i, arDe)}</span>${proximas(v)}</span>`;
}
const resumo = (c, v) => v ? `${c.nome}: ${g(v.t)}C, ${v.ceu.toLowerCase()}${v.uv == null ? '' : `, índice UV ${Math.round(v.uv)}, ${uvDe(v.uv)[1].toLowerCase()}`}${v.ar ? `, qualidade do ar ${Math.round(v.ar.i)}, ${arDe(v.ar.i)[1].toLowerCase()}` : ''}. Abrir` : `${c.nome}: ${falhou ? (semChave ? 'falta a tua chave, abrir as opções' : 'sem ligação, tentar outra vez') : 'a ler'}`;
function desenha(bt) {
  const id = bt.dataset.c, v = ve(id), q = $('.t-q', bt); if (!v) return;
  const w = q.clientWidth, h = q.clientHeight, k = [w, h, v.fase, v.tipo, devicePixelRatio].join(); if (!w) return;
  if (telas[id]?.k !== k) { const t = document.createElement('canvas'); t.setAttribute('aria-hidden', 'true'); try { M.arteTempo.cena(t, w, h, {phase: v.fase, kind: v.tipo}); } catch (e) { return console.warn('aguarela', e); } telas[id] = {k, t}; }
  q.prepend(telas[id].t);
}
let mostra = null; /* leva a tira a uma cidade escolhida na folha */
M.tempo = el => { let fim = monta(el); M.quando('estado/tempo', () => { fim(); fim = monta(el); }); M.aoSair(() => fim()); };
function monta(el) {
  lista(); let cid = '', vivo = true; try { cid = localStorage.getItem(KC) || cid; } catch {} if (!CIDADES.some(c => c.id === cid)) cid = CIDADES[0].id;
  el.innerHTML = `<div class="t-r">${CIDADES.map(c => `<button class="t-c" data-c="${esc(c.id)}"></button>`).join('')}</div><button class="t-s" data-p="-1" aria-label="Cidade anterior">${M.ic('esq')}</button><button class="t-s" data-p="1" aria-label="Cidade seguinte">${M.ic('dir')}</button><div class="t-pts${CIDADES.length > 9 ? ' mtas' : ''}" aria-hidden="true">${CIDADES.map(() => '<i></i>').join('')}</div>`;
  const r = $('.t-r', el), bts = $$('.t-c', el), pts = $$('.t-pts i', el), n = () => CIDADES.findIndex(c => c.id === cid);
  const sel = id => { cid = id; const i = n(); pts.forEach((p, k) => p.classList.toggle('sel', k === i)); bts.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; }); try { localStorage.setItem(KC, id); } catch {} };
  const vai = (id, suave) => r.scrollTo({left: CIDADES.findIndex(c => c.id === id) * r.clientWidth, behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'});
  let fila = 0; const pinta = () => {
    if (!vivo) return; bts.forEach((b, i) => { const c = CIDADES[i], v = ve(c.id), t = telas[c.id]; b.innerHTML = cartao(c); b.setAttribute('aria-label', resumo(c, v)); b.disabled = !v && !falhou; if (t && v) $('.t-q', b).prepend(t.t); });
    /* uma aguarela de cada vez, a começar pela que está à vista, para o painel não prender */
    const f = ++fila, l = [...bts].sort((a, b) => (b.dataset.c === cid) - (a.dataset.c === cid)), passo = () => { const b = l.shift(); if (!b || f !== fila || !vivo) return; desenha(b); setTimeout(passo, 16); }; setTimeout(passo, 30);
  };
  const ve2 = () => { pinta(); if (document.visibilityState === 'visible' && falta() && !(falhou && Date.now() - falhouEm < 3e5)) actualiza().then(pinta); };
  let ts, preso = 0; r.addEventListener('scroll', () => { clearTimeout(ts); ts = setTimeout(() => { if (Date.now() < preso || !r.clientWidth) return; sel(CIDADES[Math.min(Math.max(Math.round(r.scrollLeft / r.clientWidth), 0), CIDADES.length - 1)].id); }, 90); }, {passive: true});
  const escolhe = (id, suave) => { preso = Date.now() + 900; sel(id); vai(id, suave); }; mostra = id => vivo && escolhe(id);
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) return escolhe(CIDADES[(n() + +b.dataset.p + CIDADES.length) % CIDADES.length].id, true);
    const c = CIDADES.find(x => x.id === b.dataset.c); if (ve(c.id)) detalhe(c); else if (falhou && semChave) abreGere(); else { falhou = false; pinta(); actualiza().then(pinta); } };
  let tr; const tam = () => r.clientWidth + 'x' + r.clientHeight; let lw = tam(); const ro = new ResizeObserver(() => { if (tam() === lw) return; lw = tam(); preso = Date.now() + 400; vai(cid); clearTimeout(tr); tr = setTimeout(pinta, 150); }); ro.observe(r);
  preso = Date.now() + 400; sel(cid); ve2(); vai(cid);
  const rel = setInterval(ve2, 6e4); document.addEventListener('visibilitychange', ve2);
  return () => { vivo = false; mostra = null; clearTimeout(ts); clearTimeout(tr); clearInterval(rel); ro.disconnect(); document.removeEventListener('visibilitychange', ve2); };
}

/* ---------- uma cidade por dentro ---------- */
function detalhe(c) {
  const v = ve(c.id); if (!v) return; const a = v.ar, sinal = (x, noite) => `<canvas data-s="${cod(x.c)[1]}" ${noite ? 'data-noite' : ''} role="img" aria-label="${cod(x.c)[2]}"></canvas>`;
  const uv = u => u == null ? '' : `<span class="t-u" style="--e:${uvDe(u)[2]}">UV ${Math.round(u)}</span>`;
  M.folha(c.nome, `<div class="t-d"><div class="t-nn"><div class="t-n" role="group" aria-label="Cidade">${CIDADES.map(x => `<button data-ir="${esc(x.id)}" aria-pressed="${x.id === c.id}">${esc(x.nome)}</button>`).join('')}</div><button class="lig" data-gere>${M.ic('lapis')} Editar</button></div>
  <p class="grande">${g(v.t)}C, ${v.ceu.toLowerCase()}. ${v.parc ? 'Até ao fim do dia, entre ' + g(v.lo) + ' e ' + g(v.hi) : `Máxima ${g(v.hi)}, mínima ${g(v.lo)}`}. São ${horaEm(Date.now(), v.z)}.</p>
  ${v.uv == null ? '' : `<p>Índice UV <b>${Math.round(v.uv)}, ${uvDe(v.uv)[1].toLowerCase()}</b>${v.uvMax == null ? '' : `; máximo de hoje ${Math.round(v.uvMax)}, ${uvDe(v.uvMax)[1].toLowerCase()}`}.</p>`}
  <h3>Próximas horas</h3><ol class="t-h">${v.horas.slice(0, 24).map(x => `<li><time>${horaEm(x.em, v.z)}</time>${sinal(x, !x.d)}<b>${g(x.t)}</b>${uv(x.u)}</li>`).join('')}</ol>
  <h3>Próximos dias</h3><ol class="t-ds">${v.dias.map(x => `<li><span>${esc(fmt(v.z, {weekday: 'long'}).format(x.em))}</span>${sinal(x)}<span><b>${g(x.hi)}</b> ${g(x.lo)}</span>${uv(x.u)}</li>`).join('')}</ol>
  <h3>Ar</h3>${a ? `<p><b>${Math.round(a.i)}, ${arDe(a.i)[1].toLowerCase()}</b> no índice europeu (0 a 20 é bom, acima de 100 é extremamente mau).</p><dl>${[['PM2,5', a.pm25], ['PM10', a.pm10], ['Ozono', a.o3], ['NO₂', a.no2]].map(([n, x]) => `<div><dt>${n}</dt><dd>${num(x)} <small>µg/m³</small></dd></div>`).join('')}</dl>` : '<p class="nota">Sem dados do ar neste momento.</p>'}<p class="nota">Lido às ${horaEm(dados.em)}. Tempo: <a href="${SERV[dados.f].url}" target="_blank" rel="noopener">${SERV[dados.f].nome}</a>. Ar: CAMS, pelo <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.${dados.porque ? ' ' + esc(dados.porque) : ''}</p></div>`,
  f => { $$('canvas', f).forEach(t => M.arteTempo.sinal(t, 34, t.dataset.s, 'noite' in t.dataset)); const nav = $('.t-n', f), s = $('[aria-pressed=true]', nav); nav.scrollLeft = s.offsetLeft - (nav.clientWidth - s.offsetWidth) / 2;
    $('[data-gere]', f).onclick = abreGere; nav.onclick = e => { const id = e.target.closest('[data-ir]')?.dataset.ir; if (id) { mostra?.(id); detalhe(CIDADES.find(x => x.id === id)); } }; });
}

/* ---------- escolher as cidades e o serviço: na folha e nas Definições ---------- */
const guarda = v => M.junta('estado/tempo', v);
const abreGere = () => M.folha('Cidades e serviços', '<div></div>', f => M.tempoGere(f.firstChild));
M.tempoGere = el => {
  lista(); let abre = ''; /* serviço com a caixa da chave aberta */
  el.innerHTML = `<div class="t-g"><h3>Cidades</h3><ul class="linhas" data-cs></ul>
  <form class="form" data-fc><label>Adicionar uma cidade<input type="search" name="q" placeholder="Escreve o nome" autocomplete="off" maxlength="60"></label></form><div class="menu" data-res aria-live="polite"></div>
  <h3>Serviços de tempo</h3><p class="nota">Os pedidos saem do teu browser, com a tua chave, e contam só para ti. Usa-se o primeiro que estiver ligado; os outros ficam de reserva.</p><ul class="t-sv" data-sv></ul>
  <p class="nota">A qualidade do ar, a procura de cidades e, nalguns serviços, o UV vêm sempre do Open-Meteo. Por isso ele conta alguns pedidos mesmo desligado.</p></div>`;
  const cs = $('[data-cs]', el), res = $('[data-res]', el), q = $('[name=q]', el), sv = $('[data-sv]', el), n0 = n => n.toLocaleString('pt-PT', {useGrouping: 'always'});
  const pinta = () => { cs.innerHTML = CIDADES.map(c => `<li><span><b>${esc(c.nome)}</b><small>${esc(c.p || '')}</small></span><button class="ic" data-tira="${esc(c.id)}" aria-label="Remover ${esc(c.nome)}" ${CIDADES.length < 2 ? 'disabled' : ''}>${M.ic('lixo')}</button></li>`).join(''); };
  const servs = () => { const l = ligados(), c = chaves(), p = pedidos();
    sv.innerHTML = [...l, ...Object.keys(SERV).filter(k => !l.includes(k))].map(k => { const x = SERV[k], i = l.indexOf(k), on = i >= 0, tem = !x.conta || c[k], h = p.h[k] || 0, m = p.t[k] || 0;
      return `<li><div class="t-sl"><span><b>${x.nome}</b><small>${on ? (tem ? (l.slice(0, i).some(y => !SERV[y].conta || c[y]) ? '<em>Reserva.</em> ' : '<em>Em uso.</em> ') : '<em>Falta a chave neste aparelho.</em> ') : ''}${x.nota}</small>${m ? `<small>${n0(h)} pedidos hoje, ${n0(m)} este mês${x.mes ? ` (limite ${n0(x.mes)})` : ''}</small>` : ''}</span><label class="int"><input type="checkbox" role="switch" data-liga="${k}" ${on ? 'checked' : ''} aria-label="${x.nome}"><i></i></label></div>
      ${(on && i) || (x.conta && (c[k] || on)) ? `<div class="t-sa">${on && i ? `<button class="lig" data-primeiro="${k}">Usar primeiro</button>` : ''}${x.conta && (c[k] || on) ? `<button class="lig" data-muda="${k}">${c[k] ? 'Mudar chave' : 'Pôr a chave'}</button>` : ''}${c[k] ? `<button class="lig" data-apaga="${k}">Apagar chave</button>` : ''}</div>` : ''}
      ${abre === k ? `<form class="form" data-fk="${k}"><label>A tua chave do ${x.nome}<input name="k" type="password" autocomplete="off" spellcheck="false" required></label><div class="acoes"><button class="bt cheio">Guardar e ligar</button><a class="lig" href="${x.conta}" target="_blank" rel="noopener">Criar conta ${M.ic('fora')}</a></div><p class="nota" data-kr role="status">Fica só neste aparelho; nos outros tens de a pôr outra vez.</p></form>` : ''}</li>`; }).join(''); };
  const poeServ = l => { guarda({servicos: l}); servs(); };
  pinta(); servs(); const rel = setInterval(() => { if (!el.isConnected) clearInterval(rel); else if (!abre && !sv.contains(document.activeElement)) servs(); }, 5000);
  let t, vez = 0, achadas = [];
  const procura = async () => { const n = ++vez, w = q.value.trim(); if (w.length < 2) { res.innerHTML = ''; return; } res.innerHTML = '<p class="nota">A procurar…</p>';
    try { const j = await json(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(w)}&count=6&language=pt&format=json`); if (n !== vez) return; achadas = j.results || [];
      res.innerHTML = achadas.map((x, i) => `<button data-junta="${i}"><b>${esc(x.name)}</b> <small>${esc([x.admin1 !== x.name && x.admin1, x.country].filter(Boolean).join(', '))}</small></button>`).join('') || '<p class="nota">Não encontrei nenhuma cidade com esse nome.</p>'; }
    catch { if (n === vez) res.innerHTML = '<p class="nota">A procura não respondeu. Tenta outra vez daqui a pouco.</p>'; } };
  q.oninput = () => { clearTimeout(t); t = setTimeout(procura, 350); };
  /* as Definições têm os seus próprios ouvintes: o que se passa aqui dentro fica aqui */
  el.onsubmit = async e => { e.preventDefault(); if (e.target.matches('[data-fc]')) { clearTimeout(t); return procura(); }
    const k = e.target.dataset.fk, v = e.target.k.value.trim(), p = $('[data-kr]', el), b = $('button', e.target); if (!v) return; b.disabled = true; p.textContent = 'A experimentar…';
    try { await SERV[k].le([CIDADES[0]], v); } catch (x) { p.textContent = `Não guardei: ${razao(x)}.${x.http === 401 && k === 'owm' ? ' Uma chave nova do OpenWeather pode demorar umas horas a ficar activa.' : ''}`; b.disabled = false; return; }
    try { localStorage.setItem(KK, JSON.stringify({...chaves(), [k]: v})); } catch {} abre = ''; const l = ligados(); poeServ(l.includes(k) ? l : [k, ...l]); M.avisa(`${SERV[k].nome} ligado, com a tua chave.`); };
  el.onchange = e => { e.stopPropagation(); const k = e.target.dataset.liga; if (!k) return; const l = ligados();
    if (!e.target.checked) { if (abre === k) abre = ''; if (l.includes(k) && l.length < 2) { e.target.checked = true; return M.avisa('Tem de ficar pelo menos um serviço ligado.'); } poeServ(l.filter(x => x !== k)); }
    else if (SERV[k].conta && !chaves()[k]) { abre = k; servs(); $('[data-fk] input', sv).focus(); } else poeServ([...l, k]); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.primeiro) { e.stopPropagation(); poeServ([d.primeiro, ...ligados().filter(x => x !== d.primeiro)]); }
    else if (d.muda) { e.stopPropagation(); abre = abre === d.muda ? '' : d.muda; servs(); $('[data-fk] input', sv)?.focus(); }
    else if (d.apaga) { e.stopPropagation(); const k = d.apaga, c = chaves(), l = ligados().filter(x => x !== k); delete c[k]; try { localStorage.setItem(KK, JSON.stringify(c)); } catch {} abre = ''; poeServ(l.length ? l : ['om']); M.avisa(`Chave do ${SERV[k].nome} apagada deste aparelho.`); }
    else if (d.tira) { e.stopPropagation(); const antes = CIDADES, c = antes.find(x => x.id === d.tira); if (!c || antes.length < 2) return; guarda({cidades: antes.filter(x => x !== c)}); lista(); pinta(); M.avisa(`${c.nome} removida.`, 'Desfazer', () => { guarda({cidades: antes}); lista(); if (cs.isConnected) pinta(); }); }
    else if (d.junta) { e.stopPropagation(); const x = achadas[d.junta], c = {id: 'g' + x.id, nome: x.name, p: x.country || '', lat: Math.round(x.latitude * 100) / 100, lon: Math.round(x.longitude * 100) / 100, z: x.timezone || ''};
      if (CIDADES.some(y => y.id === c.id || Math.abs(y.lat - c.lat) + Math.abs(y.lon - c.lon) < .05)) return M.avisa(`${c.nome} já está na lista.`); if (CIDADES.length >= MAX) return M.avisa(`Cabem ${MAX} cidades. Remove uma para juntares outra.`);
      try { localStorage.setItem(KC, c.id); } catch {} guarda({cidades: [...CIDADES, c]}); lista(); pinta(); q.value = ''; res.innerHTML = ''; M.avisa(`${c.nome} adicionada.`); } };
};
M.indice.push(() => lista().map(c => ({t: `Tempo em ${c.nome}`, s: 'Temperatura, índice UV e qualidade do ar', h: `#painel-tempo-${c.id}`})), {t: 'Cidades e serviços do tempo', s: 'Adicionar, remover, AccuWeather, OpenWeather, Yr', h: '#painel-tempo-editar'});
M.tempoAbre = id => { if (id === 'editar') return abreGere(); const c = lista().find(x => x.id === id); if (c) (ve(id) ? Promise.resolve() : actualiza()).then(() => detalhe(c)); };
})();
