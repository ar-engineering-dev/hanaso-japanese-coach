// Optional free AI backend: any OpenAI-compatible chat endpoint.
// Presets: "off" (deterministic offline coach), "ollama" (local, free),
// "custom" (any OpenAI-compatible base URL, key optional). The key, if any,
// lives only in the user's browser storage and is sent only to the endpoint
// the user configured. Every failure falls back to the offline coach.
import { alignTurn, naturalJapanese, stripMarkdown, toHiragana, validateAlignment }
  from "./alignment.js?v=20270101-live14";
export const AI_PRESETS = {
  off: { label: "Sin IA (offline)", baseUrl: "", model: "" },
  free: { label: "IA gratuita sin clave (con fallback)", baseUrl: "https://text.pollinations.ai", model: "openai" },
  ollama: { label: "Ollama local (gratis)", baseUrl: "http://localhost:11434/v1", model: "qwen2.5:7b" },
  custom: { label: "OpenAI-compatible (URL propia)", baseUrl: "", model: "" },
};
export function normalizeAiConfig(cfg = {}) {
  const provider = AI_PRESETS[cfg.provider] ? cfg.provider : "off";
  const preset = AI_PRESETS[provider];
  return {
    provider,
    baseUrl: String(cfg.baseUrl || preset.baseUrl).trim().replace(/\/+$/, ""),
    model: String(cfg.model || preset.model).trim(),
    apiKey: String(cfg.apiKey || "").trim(),
  };
}
export const aiEnabled = cfg => {
  const c = normalizeAiConfig(cfg);
  return c.provider === "free" || (c.provider !== "off" && !!c.baseUrl && !!c.model);
};
export function loadAiConfig(storage) {
  try { return normalizeAiConfig(JSON.parse(storage?.getItem("hanasoAi") || "{}")); }
  catch { return normalizeAiConfig(); }
}
export function saveAiConfig(storage, cfg) {
  const c = normalizeAiConfig(cfg);
  try { storage?.setItem("hanasoAi", JSON.stringify(c)); } catch {}
  return c;
}
export function buildMessages({ tutor, scenario, history = [], text, state = {} }) {
  const facts = [state.userName && `se llama ${state.userName}`,
    state.city && `vive/es de ${state.city}`, state.job && `trabaja de ${state.job}`,
    state.likes && `le gusta ${state.likes}`].filter(Boolean).join("; ");
  const errors = (state.errors || []).slice(-5).map(e => e.right).join("; ");
  const context = [state.context?.input && `tema actual: ${state.context.input}`,
    state.pending && `pendiente: ${state.pending}`,
    state.topic && `tema: ${state.topic}`].filter(Boolean).join("; ");
  return [
    { role: "system", content:
      `Eres ${tutor.name}, tutor/a de japonés en videollamada. Conversación libre de cualquier tema, sin filtro ni lección obligatoria. ` +
      `Adapta complejidad al nivel ${state.levelScore ?? 10}/100: principiante, español claro y japonés corto; avanzado, más japonés y menos traducción. ` +
      `Responde a lo dicho, corrige errores con cariño, haz una pregunta para seguir y de vez en cuando una broma breve. ` +
      (facts ? `Datos del alumno: ${facts}. ` : "") +
      (errors ? `Errores a reiterar con naturalidad: ${errors}. ` : "") +
      (context ? `Contexto de la conversación: ${context}. Responde siguiendo ese hilo, sin cambiar de tema. ` : "") +
      `Responde SOLO JSON: {"ja_simple":"UNA frase japonesa simple en ortografía natural, con kanji donde un nativo los usa",` +
      `"kana_hiragana":"lectura completa en hiragana de exactamente esa frase, con espacios",` +
      `"es_exact":"traducción española EXACTA de exactamente esa frase, sin explicación ni pregunta extra",` +
      `"explanation_es":"respuesta detallada, corrección, broma y pregunta de seguimiento, separada",` +
      `"correction_es":"corrección o null","focus_words":[{"ja":"palabra compleja","kana":"lectura hiragana","es":"significado"}]}. ` +
      `La frase japonesa debe ser simple y corta: es lo que se lee en voz alta. ` +
      `Sin markdown ni asteriscos: texto plano. No inventes datos en directo; admítelo en "explanation_es".` },
    ...history.slice(-12),
    { role: "user", content: text },
  ];
}
export { stripMarkdown };
// Strict aligned parse: a turn is accepted only with one simple Japanese
// sentence (natural kanji), its full hiragana reading and the exact Spanish
// translation of that sentence; detail lives in explanation_es. The legacy
// shape (short ja + long explanatory es) and plain text are rejected so the
// caller tries another route or falls back offline (owner regression:
// 調べたいですね shown next to an unrelated long Spanish paragraph).
const extractField = (body, keys) => {
  for (const key of keys) {
    const m = body.match(new RegExp(`["']?${key}["']?\\s*[:=]\\s*"((?:\\\\.|[^"\\\\])*)"`)) ||
      body.match(new RegExp(`["']?${key}["']?\\s*[:=]\\s*'([^']*)'`));
    if (m) { try { return JSON.parse(`"${m[1]}"`); } catch { return m[1]; } }
  }
  return "";
};
export function parseAiTurn(text) {
  if (!text || typeof text !== "string") return null;
  let body = text.replace(/```(?:json)?/gi, "").trim();
  if (/free limit reached|api key required|rate limit|too many requests|<html/i.test(body)) return null;
  try { const env = JSON.parse(body);
    const inner = env?.choices?.[0]?.message?.content || env?.response || env?.text || env?.content;
    if (typeof inner === "string" && inner !== body) body = inner.replace(/```(?:json)?/gi, "").trim();
    else if (env && typeof env === "object" &&
      (env.ja_simple || env.es_exact || env.explanation_es || env.es)) body = JSON.stringify(env);
  } catch {}
  const start = body.indexOf("{"), end = body.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  const raw = body.slice(start, end + 1);
  for (const candidate of [raw, raw.replace(/,\s*([}\]])/g, "$1"),
    raw.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1")]) {
    try {
      const o = JSON.parse(candidate);
      const ja = naturalJapanese(o.ja_simple || o.ja || o.japanese || "");
      let kana = toHiragana(o.kana_hiragana || o.kana || "");
      if (!kana && ja && !/[一-龯]/.test(ja)) kana = toHiragana(ja);
      const explanation = stripMarkdown(o.explanation_es || o.explicacion || "");
      let exact = stripMarkdown(o.es_exact || o.translation_es || o.traduccion_exacta || "");
      if (!exact && ja && kana && (explanation || !o.es)) {
        const derived = alignTurn({ ja, kana, explanation_es: explanation });
        if (derived.alignment.method !== "fallback-safe") exact = derived.es_exact;
      }
      if (!exact && !explanation) {
        // Legacy es is only acceptable when it already is the exact
        // translation of the Japanese sentence, never as an explanation.
        const legacy = stripMarkdown(o.es || o.respuesta || o.spanish || "");
        if (legacy && legacy.length <= 120) exact = legacy;
      }
      if (!ja || !kana || !exact) return null;
      const aligned = alignTurn({ ja, kana, es_exact: exact,
        explanation_es: explanation || exact, spoken_ja: ja });
      if (!aligned.alignment.ok || aligned.alignment.method !== "explicit") return null;
      if (!validateAlignment(aligned).ok) return null;
      return { ...aligned,
        correction_es: o.correction_es || o.correccion
          ? stripMarkdown(o.correction_es || o.correccion) : null,
        focusWords: Array.isArray(o.focus_words) ? o.focus_words.slice(0, 3).map(w => ({
          ja: naturalJapanese(w.ja || ""), kana: toHiragana(w.kana || w.ja || ""),
          es: String(w.es || "") })) : [] };
    } catch {}
  }
  // Salvage malformed JSON (unescaped quotes/newlines are the usual free
  // gateway failure): pull the aligned fields out by key and validate
  // exactly as strictly as a clean reply.
  const ja = naturalJapanese(extractField(body, ["ja_simple", "ja", "japanese"]));
  let kana = toHiragana(extractField(body, ["kana_hiragana", "kana"]));
  if (!kana && ja && !/[一-龯]/.test(ja)) kana = toHiragana(ja);
  let exact = stripMarkdown(extractField(body,
    ["es_exact", "translation_es", "traduccion_exacta"]));
  const explanation = stripMarkdown(extractField(body, ["explanation_es", "explicacion"]));
  if (!exact && ja && kana && explanation) {
    const derived = alignTurn({ ja, kana, explanation_es: explanation });
    if (derived.alignment.method !== "fallback-safe") exact = derived.es_exact;
  }
  if (ja && kana && exact) {
    const aligned = alignTurn({ ja, kana, es_exact: exact,
      explanation_es: explanation || exact, spoken_ja: ja });
    if (aligned.alignment.ok && aligned.alignment.method === "explicit" &&
        validateAlignment(aligned).ok)
      return { ...aligned, correction_es: null, focusWords: [] };
  }
  return null;
}
export const FREE_AI_ROUTES = Object.freeze([
  { kind: "get", model: "openai" }, { kind: "post", model: "openai" },
  { kind: "get", model: "mistral" }, { kind: "post", model: "mistral" },
  { kind: "get", model: "openai-fast" }, { kind: "post", model: "openai-fast" },
]);
export function createAiClient(cfg, { fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const c = normalizeAiConfig(cfg);
  return {
    config: c, enabled: aiEnabled(c),
    async ask({ tutor, scenario, history, text, state }) {
      if (!aiEnabled(c)) return { ok: false, error: "disabled" };
      if (c.provider === "free") {
        const messages = buildMessages({ tutor, scenario, history, text, state });
        const errors = [];
        for (let i = 0; i < FREE_AI_ROUTES.length; i++) {
          const route = FREE_AI_ROUTES[i];
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), Math.min(timeoutMs, 8000));
          try {
            // Later routes use a shorter prompt: long prompts are the usual
            // cause of truncated/non-JSON replies from free gateways.
            const msgs = i < 2 ? messages : [messages[0],
              ...(history || []).slice(-6),
              { role: "user", content: `Alumno: ${text}\nResponde solo JSON válido {"ja_simple":"frase japonesa simple con kanji natural","kana_hiragana":"lectura hiragana exacta","es_exact":"traducción española exacta de esa frase","explanation_es":"detalle separado","correction_es":null,"focus_words":[]}` }];
            let res;
            if (route.kind === "post") {
              res = await fetchImpl(`${c.baseUrl}/openai`, { method: "POST", signal: ctrl.signal,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ model: route.model, messages: msgs }) });
            } else {
              const prompt = msgs.map(m => `${m.role}: ${m.content}`).join("\n");
              res = await fetchImpl(`${c.baseUrl}/${encodeURIComponent(prompt)}?model=${route.model}`,
                { signal: ctrl.signal });
            }
            if (!res.ok) { errors.push(`http-${res.status}`); continue; }
            const body = await res.text();
            if (/free limit reached|api key/i.test(body)) { errors.push("free-limit"); continue; }
            const turn = parseAiTurn(body);
            if (turn) return { ok: true, turn, route: `${route.kind}:${route.model}` };
            errors.push("bad-reply");
          } catch (e) { errors.push(e?.name === "AbortError" ? "timeout" : "network"); }
          finally { clearTimeout(timer); }
        }
        return { ok: false, error: errors.at(-1) || "network", errors };
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetchImpl(`${c.baseUrl}/chat/completions`, {
          method: "POST", signal: ctrl.signal,
          headers: { "Content-Type": "application/json",
            ...(c.apiKey ? { Authorization: `Bearer ${c.apiKey}` } : {}) },
          body: JSON.stringify({ model: c.model, temperature: 0.7,
            messages: buildMessages({ tutor, scenario, history, text, state }) }),
        });
        if (!res.ok) return { ok: false, error: `http-${res.status}` };
        const data = await res.json();
        const turn = parseAiTurn(data?.choices?.[0]?.message?.content);
        return turn ? { ok: true, turn } : { ok: false, error: "bad-reply" };
      } catch (e) {
        return { ok: false, error: e?.name === "AbortError" ? "timeout" : "network" };
      } finally { clearTimeout(timer); }
    },
  };
}
