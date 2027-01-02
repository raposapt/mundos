/* tempo.js — o tempo em várias cidades, no painel: desliza-se de uma para a outra.
   As cidades e o serviço escolhem-se na página (estado/tempo) e seguem com os outros dados. As chaves dos serviços
   que as pedem ficam só neste aparelho, fora da cópia de segurança e da Drive. Aos serviços vão só as coordenadas.
   Dentro do Claude a página não chega a esses serviços: há uma cidade só, e a previsão vem de uma pesquisa na Web que
   leva a cidade e a data, guardada em estado/previsao para servir todos os aparelhos durante umas horas. */
(() => {
const M = window.M, {$, $$, esc} = M, DENTRO = !M.lig;
const PADRAO = [
  ['lisboa', 'Lisboa', 38.72, -9.14, 'Portugal', 'Europe/Lisbon'], ['copenhaga', 'Copenhaga', 55.68, 12.57, 'Dinamarca', 'Europe/Copenhagen'], ['lausanne', 'Lausanne', 46.52, 6.63, 'Suíça', 'Europe/Zurich'], ['delft', 'Delft', 52.01, 4.36, 'Países Baixos', 'Europe/Amsterdam'],
  ['uppsala', 'Uppsala', 59.86, 17.64, 'Suécia', 'Europe/Stockholm'], ['tubingen', 'Tübingen', 48.52, 9.06, 'Alemanha', 'Europe/Berlin'], ['singapura', 'Singapura', 1.35, 103.82, '', 'Asia/Singapore'], ['osaka', 'Osaka', 34.69, 135.50, 'Japão', 'Asia/Tokyo']
].map(([id, nome, lat, lon, p, z]) => ({id, nome, lat, lon, p, z}));
const H = 36e5, LUZ = 35 * 6e4, K = 'mundos-tempo', KC = 'mundos-tempo-cidade', KK = 'mundos-tempo-chaves', KP = 'mundos-tempo-pedidos', MAX = 16;
const chave = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
let CIDADES = PADRAO;
const lista = () => { if (DENTRO) { const nome = M.cfg('cidade', '') || 'Lisboa'; return CIDADES = [{...(PADRAO.find(c => chave(c.nome) === chave(nome)) || {}), id: 'casa', nome}]; } const l = (M.le('estado/tempo', {}).cidades || []).filter(c => c && c.id && c.nome && isFinite(c.lat) && isFinite(c.lon)); return CIDADES = l.length ? l : PADRAO; };
const chaves = () => { try { return JSON.parse(localStorage.getItem(KK)) || {}; } catch { return {}; } };

/* códigos da OMM: a partir de qual, o que se desenha, a palavra */
const COD = [[0, 'clear', 'Céu limpo', 'Sol'], [2, 'partly', 'Pouco nublado'], [3, 'cloudy', 'Nublado'], [45, 'fog', 'Nevoeiro'], [51, 'rain', 'Chuvisco'], [56, 'rain', 'Chuva gelada'], [61, 'rain', 'Chuva fraca'], [63, 'rain', 'Chuva'], [65, 'rain', 'Chuva forte'], [66, 'rain', 'Chuva gelada'], [68, 'snow', 'Chuva e neve'],
  [71, 'snow', 'Neve fraca'], [73, 'snow', 'Neve'], [75, 'snow', 'Neve forte'], [77, 'snow', 'Neve'], [80, 'rain', 'Aguaceiros'], [82, 'rain', 'Chuva forte'], [85, 'snow', 'Aguaceiros de neve'], [95, 'storm', 'Trovoada'], [96, 'storm', 'Trovoada com granizo']];
const cod = n => COD.filter(c => c[0] <= (n ?? 3)).pop();
/* índice UV: escalões da OMS. Ar: índice europeu (IQAr) nos escalões que o Open-Meteo usa */
const UV = [[3, 'Baixo'], [6, 'Moderado'], [8, 'Alto'], [11, 'Muito alto'], [1e9, 'Extremo']];
const AR = [[20, 'Bom', '#2fa79b'], [40, 'Razoável', '#3f8f3a'], [60, 'Moderado', '#e0b000'], [80, 'Mau', '#e8791a'], [100, 'Muito mau', '#d12f2f'], [1e9, 'Extremamente mau', '#7a2348']];
const uvDe = v => UV.find(x => Math.round(v) < x[0]), arDe = v => AR.find(x => v <= x[0]);
const g = v => `${Math.round(v) || 0}°`.replace('-', '−'), num = v => v == null ? '–' : String(Math.round(v * 10) / 10).replace('.', ',');
const fmt = (z, o) => { try { return new Intl.DateTimeFormat('pt-PT', {...o, timeZone: z}); } catch { return new Intl.DateTimeFormat('pt-PT', o); } };
const horaEm = (t, z) => fmt(z, {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(t);
const diaEm = (t, z) => fmt(z, {year: 'numeric', month: '2-digit', day: '2-digit'}).format(t);

/* ---------- dados ---------- */
let dados = null, pede = null, falhou = false, falhaPt = '', falhouEm = 0, semChave = false;
if (!DENTRO) try { const x = JSON.parse(localStorage.getItem(K)); if (x?.f) dados = x; } catch {}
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
const inicio = (t, z) => Math.floor(meioDia(t, z) / 6e4) * 6e4 - 12 * H; /* a meia-noite de hoje nessa cidade */
/* há serviços que só dão as horas que faltam: as de hoje que já passaram ficam da leitura anterior, se era do mesmo sítio */
const comAntes = (h, c, z) => { const x = dados?.c[c.id]; if (!x || x.z !== z || !h.length || (x.la ?? c.lat) !== c.lat) return h; return [...x.h.filter(p => p.em >= inicio(Date.now(), z) && p.em < h[0].em), ...h]; };
/* cada serviço devolve, por cidade, {n: agora, h: horas, d: dias}, com t em °C e c em código da OMM; u (UV) se o tiver */
const SERV = {
  om: {nome: 'Open-Meteo', url: 'https://open-meteo.com/', vale: 30, mes: 3e5, nota: 'Sem conta. Junta os melhores modelos de cada zona.', async le(cs) {
    const r = await varias('https://api.open-meteo.com/v1/forecast', cs, 'current=temperature_2m,weather_code,is_day,uv_index&hourly=temperature_2m,weather_code,is_day,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&forecast_days=7');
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
const falta = () => DENTRO ? !dados || dados.cidade !== lista()[0].nome || Date.now() - dados.em > 6 * H : !dados || dados.quer !== quer() || Date.now() - dados.em > SERV[dados.f].vale * 6e4 || CIDADES.some(c => !dados.c[c.id]);
/* ---------- dentro do Claude: a previsão por pesquisa ---------- */
const CEU = {'sol': 0, 'pouco nublado': 2, 'nublado': 3, 'nevoeiro': 45, 'chuvisco': 51, 'chuva fraca': 61, 'chuva': 63, 'chuva forte': 65, 'aguaceiros': 80, 'neve': 73, 'trovoada': 95};
/* o instante em que são h horas do dia iso, no fuso z */
const instante = (iso, h, z) => { const t = Date.parse(iso + 'T00:00:00Z') + h * H, p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'}).formatToParts(t).map(x => [x.type, x.value])); return 2 * t - Date.UTC(p.year, p.month - 1, p.day, p.hour); };
/* o índice europeu do ar, a partir dos poluentes em µg/m³: vale o pior deles */
const IQAR = {pm25: [5, 15, 50, 90, 140], pm10: [15, 45, 120, 195, 270], o3: [60, 100, 120, 160, 180], no2: [10, 25, 60, 100, 150]};
const iqar = a => { const l = Object.entries(IQAR).filter(([k]) => a[k] != null).map(([k, e]) => { const i = e.findIndex(x => a[k] <= x); return i < 0 ? 101 : 20 * (i + (a[k] - (e[i - 1] || 0)) / (e[i] - (e[i - 1] || 0))); }); return l.length ? Math.max(...l) : null; };
async function pesquisa() {
  const c0 = lista()[0], agora = new Date(), x = await M.claude.pede(`Procura na Web a previsão do tempo para ${c0.nome}. São ${M.hora(M.agoraMin() | 0)} de ${M.iso()} no aparelho de quem pergunta. Quero a hora actual e as 24 seguintes, hora a hora, e hoje mais os 6 dias seguintes, com temperaturas em °C e índice UV, e os poluentes do ar de hoje em µg/m³. Devolve só JSON:
{"fuso": "fuso IANA da cidade", "lat": número, "lon": número, "horas": [{"dia": "AAAA-MM-DD", "h": 0 a 23, na hora local da cidade, "t": temperatura, "ceu": "…", "uv": número}], "dias": [{"dia": "AAAA-MM-DD", "min": número, "max": número, "ceu": "…", "uv": máximo do dia}], "ar": {"pm25": número, "pm10": número, "o3": número, "no2": número}, "fonte": "endereço https da página de onde vem a previsão"}
Em "ceu" usa só uma destas: ${Object.keys(CEU).join(', ')}. Confirma que as datas da página são estas e não de outro dia. O que não encontrares fica null, e as horas ou os dias que não encontrares ficam de fora. Não adivinhes nem calcules valores.`, {json: true, web: 'obrigatorio'});
  const n = (v, a, b) => typeof v === 'number' && v >= a && v <= b ? v : null, l = v => Array.isArray(v) ? v.filter(y => y && /^\d{4}-\d\d-\d\d$/.test(y.dia)) : [], ceu = v => CEU[String(v).toLowerCase()];
  let z = c0.z; if (!z) try { new Intl.DateTimeFormat('pt-PT', {timeZone: x.fuso}); z = x.fuso; } catch {} z = z || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const c = {...c0, z, lat: c0.lat ?? n(x?.lat, -90, 90) ?? 38.72, lon: c0.lon ?? n(x?.lon, -180, 180) ?? -9.14}, unico = v => [...new Map(v.map(y => [y.em, y])).values()].sort((a, b) => a.em - b.em);
  const h = unico(l(x?.horas).filter(y => Number.isInteger(y.h) && y.h >= 0 && y.h < 24 && n(y.t, -60, 60) != null && ceu(y.ceu) != null).map(y => { const em = instante(y.dia, y.h, z); return {em, t: y.t, c: ceu(y.ceu), d: +claro(c, em), u: n(y.uv, 0, 20)}; }).filter(y => y.em >= inicio(+agora, z) && y.em < +agora + 32 * H));
  const d = unico(l(x?.dias).filter(y => n(y.min, -60, 60) != null && n(y.max, -60, 60) != null && y.min <= y.max && ceu(y.ceu) != null).map(y => { const em = instante(y.dia, 12, z); return {em, c: ceu(y.ceu), hi: y.max, lo: y.min, u: n(y.uv, 0, 20), ...sol(c, em)}; }).filter(y => y.em > agora - 24 * H && y.em < +agora + 8 * 24 * H));
  /* ao fim do dia, muitas páginas já não dão o de hoje: faz-se com as horas que lhe restam */
  const hj = diaEm(+agora, z), restam = h.filter(y => y.em > agora - H && diaEm(y.em, z) === hj); if (restam.length && !d.some(y => diaEm(y.em, z) === hj)) { const [y] = porDias(c, restam); d.unshift({...y, u: null, ...sol(c, y.em)}); }
  if (h.filter(y => y.em > agora - H).length < 6 && d.length < 3) throw {pt: `Não encontrei a previsão para ${c.nome}.`};
  const ar = Object.fromEntries(Object.keys(IQAR).map(k => [k, n(x?.ar?.[k], 0, 2000)])), i = iqar(ar);
  dados = {cidade: c0.nome, em: +agora, fonte: /^https:\/\//.test(x.fonte || '') ? x.fonte : '', c: {casa: {z, n: null, h: dados?.cidade === c0.nome ? comAntes(h, c0, z) : h, d, a: i == null ? null : {...ar, i, em: +agora}}}};
  M.poe('estado/previsao', dados);
}
async function carrega() {
  if (DENTRO) return pesquisa();
  const cs = lista(), q = quer(), om = 'https://air-quality-api.open-meteo.com/v1/air-quality';
  /* o ar vem sempre do CAMS, para o índice ser o mesmo em todos os serviços, e traz o UV a quem não o dá; se falhar, o resto aparece à mesma */
  const pAr = varias(om, cs, 'current=european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&hourly=uv_index&forecast_days=7').catch(e => (console.warn('ar', e), []));
  let r, f, ult; const porque = [];
  for (f of ligados()) { try { const k = chaves()[f]; if (SERV[f].conta && !k) throw {falta: 1}; r = await SERV[f].le(cs, k); break; } catch (e) { console.warn('tempo', f, e); ult = e; porque.push(`${SERV[f].nome}: ${razao(e)}.`); } }
  if (!r) throw ult;
  const ar = await pAr, agora = Date.now(), um = x => x == null || !isFinite(x) ? null : x;
  dados = {f, quer: q, porque: porque.join(' '), em: agora, c: Object.fromEntries(cs.map((c0, i) => {
    const x = r[i], y = ar[i], a = y?.current, z = x.z || c0.z || y?.timezone, c = {...c0, z}, us = new Map((y?.hourly?.time || []).map((t, k) => [t * 1000, y.hourly.uv_index?.[k]]));
    const uh = t => um(us.get(naHora(t))), ud = em => { const l = [...us].filter(([t, u]) => u != null && Math.abs(t - em) <= 12 * H).map(p => p[1]); return l.length ? Math.max(...l) : null; };
    return [c.id, {z, la: c0.lat, n: {...x.n, d: x.n.d ?? +claro(c, agora), u: um(x.n.u) ?? uh(agora)},
      h: comAntes(x.h.filter(p => p.t != null && p.em >= inicio(agora, z) && p.em < agora + 32 * H).map(p => ({em: p.em, t: p.t, c: p.c, d: p.d ?? +claro(c, p.em), u: um(p.u) ?? uh(p.em)})), c0, z),
      d: x.d.filter(d => d.hi != null).map(d => ({...(d.n === undefined || d.p === undefined ? {...d, ...sol(c, d.em)} : d), u: um(d.u) ?? ud(d.em)})),
      a: a && a.european_aqi != null ? {em: a.time * 1000, i: a.european_aqi, pm25: a.pm2_5, pm10: a.pm10, o3: a.ozone, no2: a.nitrogen_dioxide} : null}];
  }))};
  try { localStorage.setItem(K, JSON.stringify(dados)); } catch {}
}
/* se a lista ou o serviço mudarem a meio de uma leitura, lê-se outra vez no fim */
const actualiza = () => pede = pede || carrega().then(() => falta() ? carrega() : 0).then(() => { falhou = false; }, e => { falhou = true; falhaPt = e?.pt || ''; semChave = !!e?.falta; falhouEm = Date.now(); console.warn('tempo', e); }).finally(() => { pede = null; });

/* o que se mostra agora numa cidade; nada, se o que está guardado já não chega à hora actual */
function ve(id) {
  const x = dados?.c[id], t = Date.now(); if (!x || (DENTRO && dados.cidade !== CIDADES[0].nome)) return null;
  const h = x.h.filter(k => k.em <= t && t < k.em + H).pop(), hoje = x.d.find(k => diaEm(k.em, x.z) === diaEm(t, x.z)); if (!hoje || (!h && !DENTRO)) return null;
  const sol = hoje.n > 0 && hoje.p > hoje.n, perto = k => sol && Math.abs(t - k) < LUZ;
  /* a pesquisa pode não trazer a hora actual: então t fica nulo, e mostra-se só o dia */
  const n = (t - dados.em < H && x.n) || h || {t: null, c: hoje.c, d: 1}, junto = n.t == null ? [] : [n.t];
  const fase = perto(hoje.n) ? 'dawn' : perto(hoje.p) ? 'dusk' : (sol ? t >= hoje.n && t < hoje.p : n.d) ? 'day' : 'night', k = cod(n.c);
  return {z: x.z, t: n.t, uv: n.u, uvMax: hoje.u, hi: Math.max(hoje.hi, ...junto), lo: Math.min(hoje.lo, ...junto), parc: hoje.parc, c: hoje.c, fase, tipo: k[1], ceu: fase !== 'night' && k[3] || k[2], ar: x.a && t - x.a.em < (DENTRO ? 12 : 4) * H ? x.a : null, todas: x.h.filter(q => q.em >= inicio(t, x.z)), horas: x.h.filter(q => q.em > t), dias: x.d.filter(q => q.em > hoje.em)};
}

/* a previsão entre dois dias para uma cidade escrita à mão, para a Roupa: {min, max, resumo, fonte}. Usa os mesmos serviços, pela mesma ordem.
   Se os dias não estiverem todos na previsão, não dá nada: meia viagem enganava */
M.tempoEntre = async (nome, de, ate) => {
  let c = lista().find(x => chave(x.nome) === chave(nome));
  if (!c) { let j; try { j = await json(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome.split(',')[0].trim())}&count=1&language=pt&format=json`); } catch { throw {pt: 'O serviço de tempo não respondeu. Diz tu como está o tempo.'}; }
    const x = j.results?.[0]; if (!x) throw {pt: 'Não encontrei essa cidade. Confirma o nome em baixo, ou diz tu como está o tempo.'}; c = {id: 'roupa', nome: x.name, lat: x.latitude, lon: x.longitude, z: x.timezone}; }
  for (const f of ligados()) { const k = chaves()[f]; if (SERV[f].conta && !k) continue;
    try { const [x] = await SERV[f].le([c], k), z = x.z || c.z, chaveD = t => diaEm(t, z).split('/').reverse().join('-'), hoje = chaveD(Date.now()), a = de || hoje, b = ate || a, n = Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1, l = x.d.filter(y => { const q = chaveD(y.em); return q >= a && q <= b && isFinite(y.hi) && isFinite(y.lo); }); if (l.length && l.length >= n) return {min: Math.round(Math.min(...l.map(d => d.lo))), max: Math.round(Math.max(...l.map(d => d.hi))), resumo: [...new Set(l.map(d => cod(d.c)[2].toLowerCase()))].slice(0, 4).join(', '), fonte: SERV[f].url}; }
    catch (e) { console.warn('tempo', f, e); } }
  throw {pt: 'O serviço de tempo não respondeu. Diz tu como está o tempo.'};
};
M.tempoHoje = nome => M.tempoEntre(nome);

/* ---------- a tira de cidades ---------- */
const telas = {}; /* o último desenho de cada cidade: voltar ao painel não o refaz */
/* a máxima e a mínima distinguem-se só pela cor: laranja, ou bordeaux a partir dos 30 graus, e azul */
const quente = t => Math.round(t) >= 30 ? 't-hi muito' : 't-hi';
function cartao(c) {
  const v = ve(c.id);
  if (!v) return `<span class="t-q vazio"><b>${esc(c.nome)}</b><i>–</i><em>${falhou ? (semChave ? 'Falta a tua chave' : DENTRO ? 'Sem previsão' : 'Sem ligação. Repetir') : 'A ler o céu…'}</em></span>`;
  return `<span class="t-q${v.fase === 'night' ? ' noite' : ''}"><span class="t-o"><b>${esc(c.nome)}</b><span class="t-gr"><i${v.t == null ? ` class="${quente(v.hi)}"` : ''}>${g(v.t ?? v.hi)}<sup>C</sup></i><span class="t-mm">${v.t == null ? '' : `<b class="${quente(v.hi)}">${g(v.hi)}</b>`}<span class="t-lo">${g(v.lo)}</span></span></span><span class="t-x">${esc(v.ceu)}</span></span>${v.uv == null ? '' : uvSob(v.uv)}</span>`;
}
const resumo = (c, v) => v ? `${c.nome}: ${v.t == null ? 'máxima de ' + g(v.hi) : g(v.t)}C, ${v.ceu.toLowerCase()}${v.t == null ? '' : `, ${v.parc ? 'até' : 'máxima'} ${g(v.hi)}`}, mínima ${g(v.lo)}${v.uv == null ? '' : `, índice UV ${Math.round(v.uv)}, ${uvDe(v.uv)[1].toLowerCase()}`}${v.ar ? `, qualidade do ar ${Math.round(v.ar.i)}, ${arDe(v.ar.i)[1].toLowerCase()}` : ''}. Abrir` : `${c.nome}: ${falhou ? (semChave ? 'falta a tua chave, abrir as opções' : 'sem ligação, tentar outra vez') : 'a ler'}`;
/* onde, no cartão, cabe o farol: no intervalo antes da previsão ou, em ecrã estreito, por baixo das horas e por cima da semana */
const lugar = (w, h, pv) => { const e = pv.offsetLeft, t = pv.offsetTop, hs = $('.t-hs', pv); return e > 150 ? {x: e - 104, b: h - 20, alt: Math.min(h - 26, 176), sol: e - 26, fim: e - 170, chao: h} : {x: w - 62, b: t - 20, alt: Math.min(t - 34 - (hs ? t + hs.offsetTop + hs.offsetHeight : 0), 176), sol: w - 18, fim: w - 130, chao: t}; };
function desenha(bt, pv) {
  const id = bt.dataset.c, v = ve(id), q = $('.t-q', bt); if (!v) return;
  const w = q.clientWidth, h = q.clientHeight, l = lugar(w, h, pv); if (!w || l.alt < 40) return; const k = [w, h, l.x, l.b, v.fase, v.tipo, devicePixelRatio].join();
  if (telas[id]?.k !== k) { const t = document.createElement('canvas'); t.setAttribute('aria-hidden', 'true'); try { M.arteTempo.cena(t, w, h, {phase: v.fase, kind: v.tipo}, {...l, calma: [[0, 0, l.fim, l.chao]], fim: [l.fim, l.chao]}); } catch (e) { return console.warn('aguarela', e); } telas[id] = {k, t}; }
  q.prepend(telas[id].t);
}
/* ---------- a previsão, no mesmo cartão: as horas, os dias e o ar de hoje ---------- */
const uvSob = u => u == null ? '<span class="t-u nada"><small>UV</small> –</span>' : `<span class="t-u u${UV.indexOf(uvDe(u))}" title="Índice UV ${uvDe(u)[1].toLowerCase()}"><small>UV</small> ${Math.round(u)}</span>`;
const sinalDe = (c, noite) => `<canvas data-s="${cod(c)[1]}" ${noite ? 'data-noite' : ''} role="img" aria-label="${cod(c)[2]}" title="${cod(c)[2]}"></canvas>`;
/* cada número do ar tem a cor do seu nível no índice europeu: verde (bom e razoável), amarelo, laranja, vermelho e roxo */
const nivel = (k, v) => { const i = k ? IQAR[k].findIndex(x => v <= x) : AR.findIndex(x => v <= x[0]); return i < 0 ? 5 : i; };
const corAr = (k, v, t) => v == null ? `<b>${t}</b>` : `<b class="n${nivel(k, v)}" title="${AR[nivel(k, v)][1]}">${t}</b>${k ? `<span class="oculto">, ${AR[nivel(k, v)][1].toLowerCase()}</span>` : ''}`;
const POLUENTES = [['PM2,5', 'pm25'], ['PM10', 'pm10'], ['Ozono', 'o3'], ['NO₂', 'no2']];
/* os sinais repetem-se muito: cada um pinta-se uma vez e depois copia-se */
const sinais = {}, poeSinal = (t, tam) => { const noite = 'noite' in t.dataset, k = [t.dataset.s, noite, tam, devicePixelRatio].join(); if (!sinais[k]) M.arteTempo.sinal(sinais[k] = document.createElement('canvas'), tam, t.dataset.s, noite); t.width = sinais[k].width; t.height = sinais[k].height; t.getContext('2d').drawImage(sinais[k], 0, 0); };
function previsao(c) {
  const v = ve(c.id), mudar = DENTRO ? '<button class="lig" data-gere>Mudar cidade</button>' : '';
  if (!v) return DENTRO ? `<p class="t-pn" role="status">${falhou ? `${esc(falhaPt || 'Não consegui ler a previsão.')} <button class="lig" data-outra>Tentar outra vez</button>` : `A procurar a previsão para ${esc(c.nome)}…`} ${mudar}</p>` : '';
  const dias = [{c: v.c, hi: v.hi, lo: v.lo, u: v.uvMax, hoje: 1}, ...v.dias.slice(0, 6)], a = v.ar, nome = x => fmt(v.z, {weekday: 'long'}).format(x.em);
  const agora = Date.now(), hora = x => { const h = horaEm(x.em, v.z).slice(0, 2) + 'h'; return h === '00h' && x.em > agora ? `${esc(nome(x).slice(0, 3))} 00h` : h; };
  /* à vista ficam as horas de três em três; as do meio só se abrem quando se lhes mexe */
  const cheia = x => horaEm(x.em, v.z).slice(0, 2) % 3 === 0, poucas = v.horas.filter(cheia).length < 3;
  return `${v.horas.length ? `<div class="t-hs">${M.ic('esq')}<ol class="t-ph" tabindex="0" aria-label="Tempo de três em três horas. Desliza para ver hora a hora">${v.todas.map(x => `<li data-em="${x.em}" class="${poucas || cheia(x) ? '' : 'meio'}${x.em <= agora ? ' foi' : ''}"><time>${x.em <= agora && agora < x.em + H ? 'Agora' : hora(x)}</time>${sinalDe(x.c, !x.d)}<b>${g(x.t)}</b>${uvSob(x.u)}</li>`).join('')}</ol>${M.ic('dir')}</div>` : '<p class="t-pn">Desta vez não encontrei a previsão hora a hora.</p>'}
  <ol class="t-pd" style="--n:${dias.length}" aria-label="Próximos dias: máxima, mínima e UV máximo">${dias.map(x => `<li><span ${x.hoje ? '' : `aria-label="${esc(nome(x))}"`}>${x.hoje ? 'Hoje' : esc(nome(x).slice(0, 3))}</span>${sinalDe(x.c)}<span class="t-mm"><b class="${quente(x.hi)}">${g(x.hi)}</b> <span class="t-lo">${g(x.lo)}</span></span>${uvSob(x.u)}</li>`).join('')}</ol>
  ${a ? `<p class="t-pa" title="Partículas e gases em µg/m³"><span>Ar ${arDe(a.i)[1].toLowerCase()} ${corAr('', a.i, Math.round(a.i))}</span>${POLUENTES.map(([n, k]) => `<span>${n} ${corAr(k, a[k], num(a[k]))}</span>`).join('')}<small>µg/m³</small></p>` : '<p class="t-pn">Sem dados do ar neste momento.</p>'}
  ${DENTRO ? `<p class="t-pn">${dados.fonte ? `<a href="${esc(dados.fonte)}" target="_blank" rel="noopener">Fonte</a>, lida` : 'Lida'} às ${horaEm(dados.em, undefined)}. ${mudar}</p>` : ''}`;
}
let mostra = null; /* leva a tira a uma cidade escolhida na folha */
M.tempo = el => { let fim = monta(el); const outra = () => { fim(); fim = monta(el); }; M.quando(DENTRO ? 'estado/previsao' : 'estado/tempo', outra); if (DENTRO) { let c = lista()[0].nome; M.quando('estado/geral', () => { if (lista()[0].nome !== c) { c = CIDADES[0].nome; falhou = false; outra(); } }); } M.aoSair(() => fim()); };
function monta(el) {
  lista(); if (DENTRO) dados = M.le('estado/previsao', null); let cid = '', vivo = true; try { cid = localStorage.getItem(KC) || cid; } catch {} if (!CIDADES.some(c => c.id === cid)) cid = CIDADES[0].id;
  el.innerHTML = `<div class="t-w"><div class="t-ag"><div class="t-r">${CIDADES.map(c => `<button class="t-c" data-c="${esc(c.id)}"></button>`).join('')}</div><div class="t-cs"><button data-p="-1" aria-label="Cidade anterior">${M.ic('esq')}</button><div class="t-pts${CIDADES.length > 9 ? ' mtas' : ''}" aria-hidden="true">${CIDADES.map(() => '<i></i>').join('')}</div><button data-p="1" aria-label="Cidade seguinte">${M.ic('dir')}</button></div></div><div class="t-prev"></div></div>`;
  const r = $('.t-r', el), bts = $$('.t-c', el), pts = $$('.t-pts i', el), n = () => CIDADES.findIndex(c => c.id === cid);
  const w = $('.t-w', el), pv = $('.t-prev', el), suave = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'; let feita = '', deQuem = '', olha = 0;
  /* as horas: em repouso, de três em três (q = 0); com o rato em cima, o dedo ou o teclado, abrem-se as do meio (q = 1).
     Ao abrir e ao fechar, a hora que está debaixo do cursor não sai do sítio */
  let q = 0, alvo = 0, anima = 0, fecha = 0, assenta = 0, arrasta = null, rumo = null, dedo = false;
  const tira = () => { const o = $('.t-ph', pv); return o && {o, l: [...o.children], W: +o.dataset.w || 50}; };
  const largura = (x, W, k) => x.classList.contains('meio') ? W * k : W;
  const sitio = (l, i, W, k) => { let s = 0; for (let j = 0; j < i; j++) s += largura(l[j], W, k); return s; };
  const qual = (t, x) => { let i = 0, s = 0; for (; i < t.l.length - 1; i++) { const w = largura(t.l[i], t.W, q); if (s + w > x + .5) break; s += w; } const w = largura(t.l[i], t.W, q); return {i, f: w ? (x - s) / w : 0}; };
  const inicial = l => { const i = l.findIndex(x => +x.dataset.em > Date.now() && !x.classList.contains('meio')); return i < 0 ? Math.max(0, l.length - 1) : i; };
  const setas = o => { const p = o.parentNode; p.classList.toggle('atras', o.scrollLeft > 4); p.classList.toggle('frente', o.scrollLeft < o.scrollWidth - o.clientWidth - 4); };
  /* quantas horas à vista: em ecrã estreito, onde ficam ao lado do tempo de agora, só duas ou três */
  const quantas = l => pv.offsetLeft > 150 ? Math.max(3, Math.floor(l / 50)) : l < 150 ? 2 : l < 350 ? 3 : Math.floor(l / 70);
  const poeHoras = () => { const t = tira(); if (!t) return; const {o, l} = t, W = t.W = o.clientWidth / quantas(o.clientWidth); o.dataset.w = W; o.style.setProperty('--w', W + 'px'); o.style.setProperty('--q', q); const k = olha ? l.findIndex(x => +x.dataset.em === olha) : -1; o.scrollTo({left: sitio(l, k < 0 ? inicial(l) : k, W, q), behavior: 'instant'}); setas(o); };
  const abre = (para, px, logo) => { const t = tira(); if (!t || (alvo === para && (anima || q === para))) return; alvo = para; cancelAnimationFrame(anima); anima = 0; rumo = null; const {o, l, W} = t, a = qual(t, o.scrollLeft + px), de = q, t0 = performance.now(); o.classList.add('livre');
    const passo = agora => { const e = logo || suave() === 'instant' ? 1 : Math.min(1, Math.max(0, (agora - t0) / 240)); q = de + (para - de) * (1 - (1 - e) ** 3); o.style.setProperty('--q', q); o.scrollLeft = sitio(l, a.i, W, q) + a.f * largura(l[a.i], W, q) - px; if (e < 1 && o.isConnected) anima = requestAnimationFrame(passo); else { anima = 0; if (!arrasta) pousa(o); } }; logo ? passo(t0) : anima = requestAnimationFrame(passo); };
  /* no fim de cada gesto, a tira pára certa numa hora */
  const pousa = o => { clearTimeout(assenta); assenta = setTimeout(() => { const t = tira(); if (!t || t.o !== o || arrasta || anima) return; rumo = null; const {i, f} = qual(t, o.scrollLeft), n = sitio(t.l, i, t.W, q) + (f > .5 ? largura(t.l[i], t.W, q) : 0); if (Math.abs(n - o.scrollLeft) > 1.5) o.scrollTo({left: n, behavior: suave()}); o.classList.remove('livre'); }, 160); };
  const fechaJa = ms => { clearTimeout(fecha); fecha = setTimeout(() => { const o = tira()?.o; if (vivo && o && !arrasta && !o.matches(':focus-visible')) abre(0, o.clientWidth / 2); }, ms); };
  const anda = (o, d) => { const max = o.scrollWidth - o.clientWidth, de = rumo ?? o.scrollLeft, n = Math.min(max, Math.max(0, de + d)); if (Math.abs(n - de) < 1) return false; rumo = n; o.classList.add('livre'); o.scrollTo({left: n, behavior: Math.abs(d) >= 40 ? suave() : 'instant'}); return true; };
  const liga = o => {
    const px = e => e.clientX - o.getBoundingClientRect().left;
    o.onpointerenter = e => { dedo = e.pointerType !== 'mouse'; if (!dedo) { clearTimeout(fecha); abre(1, px(e)); } };
    o.onpointerleave = e => { if (e.pointerType === 'mouse') fechaJa(450); };
    o.onpointerdown = e => { if (e.pointerType !== 'mouse') { clearTimeout(fecha); abre(1, px(e), true); return fechaJa(6000); } if (e.button) return; e.preventDefault(); o.focus({preventScroll: true, focusVisible: false}); clearTimeout(assenta); rumo = null; arrasta = {x: e.clientX, s: o.scrollLeft}; o.classList.add('livre', 'agarra'); o.setPointerCapture(e.pointerId); };
    o.onpointermove = e => { if (!arrasta) return; if (anima) { arrasta = {x: e.clientX, s: o.scrollLeft}; return; } o.scrollLeft = arrasta.s - (e.clientX - arrasta.x); };
    o.onpointerup = o.onpointercancel = e => { if (!arrasta) return; arrasta = null; o.classList.remove('agarra'); pousa(o); const r = o.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fechaJa(450); };
    /* a roda anda nas horas; nas pontas, a página volta a rolar como sempre */
    o.addEventListener('wheel', e => { if (e.ctrlKey) return; const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 32 : 1); if (!d) return; if (alvo !== 1) abre(1, px(e), true); if (anima || anda(o, d)) { e.preventDefault(); pousa(o); } }, {passive: false});
    o.onfocus = () => { if (o.matches(':focus-visible')) { dedo = false; clearTimeout(fecha); abre(1, 0); } }; o.onblur = () => fechaJa(300);
    o.onkeydown = e => { const s = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (!s) return; e.preventDefault(); clearTimeout(fecha); if (alvo !== 1) abre(1, 0, true); anda(o, s * tira().W); pousa(o); };
    let th; o.onscroll = () => { setas(o); if (dedo && alvo === 1) fechaJa(6000); clearTimeout(th); th = setTimeout(() => { if (!vivo || !o.isConnected || anima) return; if (!arrasta) pousa(o); const t = tira(), {i, f} = qual(t, o.scrollLeft), k = Math.min(t.l.length - 1, i + (f > .5 ? 1 : 0)); olha = k === inicial(t.l) ? 0 : +t.l[k].dataset.em; }, 120); };
  };
  const prev = () => { const c = CIDADES[n()], v = ve(c.id), h = previsao(c); if (deQuem !== cid) olha = 0; w.classList.toggle('noite', v?.fase === 'night'); w.classList.toggle('so', !h); w.style.setProperty('--chao', v ? M.arteTempo.chao({phase: v.fase, kind: v.tipo}) : ''); w.style.backgroundColor = v ? 'var(--chao)' : ''; if (h === feita && deQuem === cid) return; feita = h; deQuem = cid;
    const foco = pv.contains(document.activeElement) && document.activeElement.classList.contains('t-ph'); cancelAnimationFrame(anima); anima = 0; q = alvo; arrasta = rumo = null; pv.innerHTML = h; $$('canvas', pv).forEach(t => poeSinal(t, 32)); const o = $('.t-ph', pv); if (!o) return; liga(o); poeHoras(); if (foco) o.focus({preventScroll: true}); };
  const sel = id => { cid = id; const i = n(); pts.forEach((p, k) => p.classList.toggle('sel', k === i)); bts.forEach((b, k) => { b.tabIndex = k === i ? 0 : -1; }); try { localStorage.setItem(KC, id); } catch {} prev(); aguarelas(); };
  const vai = (id, suave) => r.scrollTo({left: CIDADES.findIndex(c => c.id === id) * r.clientWidth, behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'});
  /* uma aguarela de cada vez, e só a da cidade à vista e as dos lados, para o painel não prender */
  let fila = 0; const aguarelas = () => { const f = ++fila, i = n(), l = [i, i + 1, i - 1].map(k => bts[k]).filter(Boolean), passo = () => { const b = l.shift(); if (!b || f !== fila || !vivo) return; if ($('.t-q', b)) desenha(b, pv); setTimeout(passo, 16); }; setTimeout(passo, 30); };
  const pinta = () => {
    if (!vivo) return; prev(); bts.forEach((b, i) => { const c = CIDADES[i], v = ve(c.id), t = telas[c.id]; b.innerHTML = cartao(c); b.setAttribute('aria-label', resumo(c, v)); b.disabled = !v && !falhou; if (t && v) $('.t-q', b).prepend(t.t); });
    aguarelas();
  };
  /* dentro do Claude só se pesquisa depois de chegarem os dados: outro aparelho pode já ter feito a pesquisa */
  let espera; const ve2 = () => { pinta(); if (DENTRO && !M.chegou.has('estado')) { clearTimeout(espera); espera = setTimeout(() => vivo && ve2(), 2000); return; }
    if (document.visibilityState === 'visible' && falta() && !(falhou && Date.now() - falhouEm < (DENTRO ? H : 3e5))) actualiza().then(pinta); };
  let ts, preso = 0; r.addEventListener('scroll', () => { clearTimeout(ts); ts = setTimeout(() => { if (Date.now() < preso || !r.clientWidth) return; sel(CIDADES[Math.min(Math.max(Math.round(r.scrollLeft / r.clientWidth), 0), CIDADES.length - 1)].id); }, 90); }, {passive: true});
  const escolhe = (id, suave) => { preso = Date.now() + 900; sel(id); vai(id, suave); }; mostra = id => vivo && escolhe(id);
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p) return escolhe(CIDADES[(n() + +b.dataset.p + CIDADES.length) % CIDADES.length].id, true);
    if ('gere' in b.dataset) return abreGere(); if ('outra' in b.dataset) { falhou = false; pinta(); return actualiza().then(pinta); }
    const c = CIDADES.find(x => x.id === b.dataset.c); if (!c) return; if (ve(c.id)) detalhe(c); else if (falhou && semChave) abreGere(); else { falhou = false; pinta(); actualiza().then(pinta); } };
  let tr; const tam = () => r.clientWidth + 'x' + r.clientHeight; let lw = tam(); const ro = new ResizeObserver(() => { if (tam() === lw) return; lw = tam(); preso = Date.now() + 400; vai(cid); poeHoras(); clearTimeout(tr); tr = setTimeout(pinta, 150); }); ro.observe(r);
  preso = Date.now() + 400; sel(cid); ve2(); vai(cid);
  const rel = setInterval(ve2, 6e4); document.addEventListener('visibilitychange', ve2);
  return () => { vivo = false; mostra = null; clearTimeout(ts); clearTimeout(tr); clearTimeout(espera); clearTimeout(fecha); clearTimeout(assenta); cancelAnimationFrame(anima); clearInterval(rel); ro.disconnect(); document.removeEventListener('visibilitychange', ve2); };
}

/* ---------- uma cidade por dentro ---------- */
function detalhe(c) {
  const v = ve(c.id); if (!v) return; const a = v.ar, sinal = (x, noite) => sinalDe(x.c, noite);
  const uv = u => u == null ? '' : `<span class="t-u u${UV.indexOf(uvDe(u))}">UV ${Math.round(u)}</span>`;
  M.folha(c.nome, `<div class="t-d"><div class="t-nn"><div class="t-n" role="group" aria-label="Cidade">${CIDADES.map(x => `<button data-ir="${esc(x.id)}" aria-pressed="${x.id === c.id}">${esc(x.nome)}</button>`).join('')}</div><button class="lig" data-gere>${M.ic('lapis')} Editar</button></div>
  <p class="grande">${v.t == null ? v.ceu : `${g(v.t)}C, ${v.ceu.toLowerCase()}`}. ${v.parc ? 'Até ao fim do dia, entre ' + g(v.lo) + ' e ' + g(v.hi) : `Máxima ${g(v.hi)}, mínima ${g(v.lo)}`}. São ${horaEm(Date.now(), v.z)}.</p>
  ${v.uv == null ? '' : `<p>Índice UV <b>${Math.round(v.uv)}, ${uvDe(v.uv)[1].toLowerCase()}</b>${v.uvMax == null ? '' : `; máximo de hoje ${Math.round(v.uvMax)}, ${uvDe(v.uvMax)[1].toLowerCase()}`}.</p>`}
  <h3>Próximas horas</h3><ol class="t-h">${v.horas.slice(0, 24).map(x => `<li><time>${horaEm(x.em, v.z)}</time>${sinal(x, !x.d)}<b>${g(x.t)}</b>${uv(x.u)}</li>`).join('')}</ol>
  <h3>Próximos dias</h3><ol class="t-ds">${v.dias.map(x => `<li><span>${esc(fmt(v.z, {weekday: 'long'}).format(x.em))}</span>${sinal(x)}<span><b>${g(x.hi)}</b> ${g(x.lo)}</span>${uv(x.u)}</li>`).join('')}</ol>
  <h3>Ar</h3>${a ? `<p><b>${Math.round(a.i)}, ${arDe(a.i)[1].toLowerCase()}</b> no índice europeu (0 a 20 é bom, acima de 100 é extremamente mau).</p><dl>${POLUENTES.map(([n, k]) => `<div><dt>${n}</dt><dd>${num(a[k])} <small>µg/m³</small></dd></div>`).join('')}</dl>` : '<p class="nota">Sem dados do ar neste momento.</p>'}<p class="nota">Lido às ${horaEm(dados.em)}. ${DENTRO ? `Previsão procurada na Web pelo Claude${dados.fonte ? `, <a href="${esc(dados.fonte)}" target="_blank" rel="noopener">nesta página</a>` : ''}.` : `Tempo: <a href="${SERV[dados.f].url}" target="_blank" rel="noopener">${SERV[dados.f].nome}</a>. Ar: CAMS, pelo <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.${dados.porque ? ' ' + esc(dados.porque) : ''}`}</p></div>`,
  f => { $$('canvas', f).forEach(t => poeSinal(t, 34)); const nav = $('.t-n', f), s = $('[aria-pressed=true]', nav); nav.scrollLeft = s.offsetLeft - (nav.clientWidth - s.offsetWidth) / 2;
    $('[data-gere]', f).onclick = abreGere; nav.onclick = e => { const id = e.target.closest('[data-ir]')?.dataset.ir; if (id) { mostra?.(id); detalhe(CIDADES.find(x => x.id === id)); } }; });
}

/* ---------- escolher as cidades e o serviço: na folha e nas Definições ---------- */
const guarda = v => M.junta('estado/tempo', v);
const abreGere = () => DENTRO ? M.folha('Cidade da previsão', `<form class="form"><label>Cidade<input name="cidade" maxlength="60" value="${esc(lista()[0].nome)}" autocomplete="off" required></label><button class="bt cheio" style="justify-self:start">Guardar</button></form><p class="nota">É a mesma cidade que o conselheiro da roupa usa. Na pesquisa vai só a cidade e a data.</p>`,
  f => { $('form', f).onsubmit = e => { e.preventDefault(); const c = M.campos(e.target).cidade.trim(); if (!c) return; M.poeCfg('cidade', c); M.fechaFolha?.(); }; }) : M.folha('Cidades e serviços', '<div></div>', f => M.tempoGere(f.firstChild));
if (!DENTRO) M.tempoGere = el => {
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
M.indice.push(() => lista().map(c => ({t: `Tempo em ${c.nome}`, s: 'Temperatura, índice UV e qualidade do ar', h: `#painel-tempo-${c.id}`})), {t: DENTRO ? 'Cidade da previsão do tempo' : 'Cidades e serviços do tempo', s: DENTRO ? 'Mudar a cidade' : 'Adicionar, remover, AccuWeather, OpenWeather, Yr', h: '#painel-tempo-editar'});
M.tempoAbre = id => { if (id === 'editar') return abreGere(); const c = lista().find(x => x.id === id); if (c) (ve(id) ? Promise.resolve() : actualiza()).then(() => detalhe(c)); };
})();
