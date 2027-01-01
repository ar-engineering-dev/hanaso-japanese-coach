// Free no-key live data: Open-Meteo weather + relevance-gated Wikipedia.
// A search hit is evidence only when it demonstrably matches the question;
// otherwise it is discarded instead of presented as an answer.
// Every failure returns null so the offline coach answers instead.
const WMO = {0:"despejado",1:"casi despejado",2:"parcialmente nublado",3:"nublado",45:"niebla",48:"niebla helada",51:"llovizna débil",53:"llovizna",55:"llovizna fuerte",61:"lluvia débil",63:"lluvia",65:"lluvia fuerte",66:"lluvia helada",67:"lluvia helada fuerte",71:"nieve débil",73:"nieve",75:"nieve fuerte",77:"granos de nieve",80:"chubascos débiles",81:"chubascos",82:"chubascos fuertes",85:"chubascos de nieve",86:"chubascos de nieve fuertes",95:"tormenta",96:"tormenta con granizo",99:"tormenta con granizo fuerte"};
export const weatherLabel = c => WMO[c] || "tiempo variable";
const STOP = new Set("que quien donde cuando cual cuanto como para por con sin una uno unos unas los las del este esta esto eso ese esa hay fue son ser estar tiene tienen quiero saber dime cuentame explicame sobre entre desde hasta tambien muy mas menos".split(" "));
export const significantTerms = text => [...new Set((text||"").toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9ñ ]/g," ").split(/\s+/)
  .map(w => w.replace(/qu/g,"c").replace(/cu([ao])/g,"c$1")).filter(w => w.length > 3 && !STOP.has(w)))];
export function searchRelevance(query, title = "", body = "") {
  const terms = significantTerms(query);
  if (!terms.length) return { ok:false, coverage:0, terms, matched:[] };
  const hay = ` ${title} ${body} `.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/qu/g,"c").replace(/cu([ao])/g,"c$1");
  const matched = terms.filter(t => hay.includes(t));
  const titleHay = title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/qu/g,"c").replace(/cu([ao])/g,"c$1");
  const titleMatched = terms.filter(t => titleHay.includes(t));
  const coverage = matched.length / terms.length;
  // One shared generic word is not relevance. Require most of the topic
  // and at least one term in the title, except a single-term named topic.
  const ok = coverage >= 0.66 && (titleMatched.length >= 1 || terms.length === 1);
  return { ok, coverage, terms, matched, titleMatched };
}
export const isSearchableQuestion = text => {
  const q = (text||"").toLowerCase();
  if (/\b(eso|esto|ese|esa|él|ella|allí|ahi|ahí|entonces|lo de antes|y luego|cuéntame más|sigue)\b/.test(q)) return false;
  return significantTerms(text).length >= 2;
};
export function parseWeatherCity(q="") {
  const m = q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .match(/(?:tiempo|clima|llover|nevar|temperatura)(?:[^a-z]+(?:en|de))?\s+([a-z][a-z ]{1,30})$/);
  const city = m?.[1]?.replace(/\b(hoy|manana|ahora)\b/g,"").trim();
  return city && !/^(hoy|manana)$/.test(city) ? city : null;
}
export function createLiveClient({ fetchImpl = globalThis.fetch, geolocate = null, timeoutMs = 8000 } = {}) {
  async function getJson(url) {
    const ctrl = new AbortController(); const t = setTimeout(()=>ctrl.abort(), timeoutMs);
    try { const r = await fetchImpl(url, { signal: ctrl.signal });
      return r.ok ? await r.json() : null;
    } catch { return null; } finally { clearTimeout(t); }
  }
  async function weather(query, { tomorrow=false } = {}) {
    let lat, lon, place = parseWeatherCity(query);
    if (place) {
      const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=es&format=json`);
      const hit = g?.results?.[0]; if (!hit) return null;
      ({ latitude: lat, longitude: lon } = hit); place = hit.name;
    } else {
      const pos = geolocate ? await geolocate().catch(()=>null) : null;
      if (pos) { lat = pos.latitude; lon = pos.longitude; place = "tu ubicación"; }
      else { lat = 35.428; lon = 133.331; place = "Yonago (sin ubicación, ciudad por defecto)"; }
    }
    const d = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2`);
    if (!d?.current) return null;
    const i = tomorrow ? 1 : 0, day = tomorrow ? "Mañana" : "Hoy";
    const explanation_es = tomorrow
      ? `${day} en ${place}: ${weatherLabel(d.daily.weather_code[i])}, ${Math.round(d.daily.temperature_2m_min[i])}–${Math.round(d.daily.temperature_2m_max[i])} °C, probabilidad de precipitación ${d.daily.precipitation_probability_max?.[i] ?? "—"} %. En japonés: あしたの てんき (ashita no tenki) = el tiempo de mañana. Fuente: Open-Meteo.`
      : `${day} en ${place}: ${weatherLabel(d.current.weather_code)}, ${Math.round(d.current.temperature_2m)} °C (sensación ${Math.round(d.current.apparent_temperature)} °C), viento ${Math.round(d.current.wind_speed_10m)} km/h. Máx/mín ${Math.round(d.daily.temperature_2m_max[0])}/${Math.round(d.daily.temperature_2m_min[0])} °C, precipitación ${d.daily.precipitation_probability_max?.[0] ?? "—"} %. En japonés: きょうの てんきは どうですか. Fuente: Open-Meteo.`;
    return tomorrow
      ? { ja:"明日の天気です", kana:"あしたの てんきです", es:"Es el tiempo de mañana.",
          es_exact:"Es el tiempo de mañana.", explanation_es, spoken_ja:"明日の天気です",
          source:"open-meteo" }
      : { ja:"今日の天気です", kana:"きょうの てんきです", es:"Es el tiempo de hoy.",
          es_exact:"Es el tiempo de hoy.", explanation_es, spoken_ja:"今日の天気です",
          source:"open-meteo" };
  }
  async function search(text) {
    if (!isSearchableQuestion(text)) return null;
    const topic = text.replace(/^(¿)?(qué|que|quién|quien|dónde|donde|cuándo|cuando|cuál|cual|cuánto|cuanto)\s+(es|son|fue|está|esta|hay)?\s*/i,"").replace(/[?¿]/g,"").trim();
    const s = await getJson(`https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=5&format=json&origin=*`);
    const hits = s?.query?.search || [];
    const ranked = hits.map(h => ({ ...h, rel: searchRelevance(text, h.title, (h.snippet||"").replace(/<[^>]+>/g,"")) }))
      .sort((a,b) => b.rel.coverage - a.rel.coverage);
    const hit = ranked[0];
    if (!hit?.rel.ok) return null;
    const p = await getJson(`https://es.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=1&exchars=300&titles=${encodeURIComponent(hit.title)}&format=json&origin=*`);
    const page = Object.values(p?.query?.pages || {})[0];
    const extract = page?.extract?.replace(/\s+/g," ").trim();
    if (!extract || !searchRelevance(text, hit.title, extract).ok) return null;
    return { ja:"調べました", kana:"しらべました", title:hit.title,
      es:"Lo he investigado.", es_exact:"Lo he investigado.", spoken_ja:"調べました",
      explanation_es:`Según Wikipedia sobre «${hit.title}»: ${extract} ¿Quieres que practiquemos una frase japonesa sobre eso?`,
      source:"wikipedia", relevance:hit.rel.coverage };
  }
  return { weather, search };
}
