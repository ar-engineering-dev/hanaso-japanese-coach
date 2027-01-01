// Optional free AI backend: any OpenAI-compatible chat endpoint.
// Presets: "off" (deterministic offline coach), "ollama" (local, free),
// "custom" (any OpenAI-compatible base URL, key optional). The key, if any,
// lives only in the user's browser storage and is sent only to the endpoint
// the user configured. Every failure falls back to the offline coach.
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
  return [
    { role: "system", content:
      `Eres ${tutor.name}, tutor/a de japonés en videollamada. Conversación libre de cualquier tema, sin filtro ni lección obligatoria. ` +
      `Adapta complejidad al nivel ${state.levelScore ?? 10}/100: principiante, español claro y japonés corto; avanzado, más japonés y menos traducción. ` +
      `Responde a lo dicho, corrige errores con cariño, haz una pregunta para seguir y de vez en cuando una broma breve. ` +
      (facts ? `Datos del alumno: ${facts}. ` : "") +
      (errors ? `Errores a reiterar con naturalidad: ${errors}. ` : "") +
      `Responde SOLO JSON: {"ja":"japonés","kana":"kana con espacios","es":"respuesta en español",` +
      `"correction_es":"corrección o null","focus_words":[{"ja":"palabra compleja","kana":"lectura","es":"significado"}]}. ` +
      `Sin markdown ni asteriscos: texto plano. No inventes datos en directo; admítelo en "es".` },
    ...history.slice(-12),
    { role: "user", content: text },
  ];
}
// Tolerant parse: JSON object anywhere in the reply; plain text becomes "es"
// only if it is short prose (never a drill prompt). Invalid -> null.
export const stripMarkdown = s => String(s || "")
  .replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1")
  .replace(/(^|\s)\*([^\s*][^*]*)\*/g, "$1$2")
  .replace(/^#{1,6}\s+/gm, "").replace(/`([^`]+)`/g, "$1").trim();
export function parseAiTurn(text) {
  if (!text || typeof text !== "string") return null;
  let body = text.replace(/```(?:json)?/gi, "").trim();
  if (/free limit reached|api key required|rate limit|too many requests|<html/i.test(body)) return null;
  // Some free gateways wrap the model reply in JSON envelopes.
  try { const env = JSON.parse(body);
    const inner = env?.choices?.[0]?.message?.content || env?.response || env?.text || env?.content;
    if (typeof inner === "string" && inner !== body) body = inner.replace(/```(?:json)?/gi, "").trim();
    else if (env && typeof env === "object" && (env.es || env.respuesta || env.spanish)) body = JSON.stringify(env);
  } catch {}
  const start = body.indexOf("{"), end = body.lastIndexOf("}");
  if (start >= 0 && end > start) {
    const raw = body.slice(start, end + 1);
    for (const candidate of [raw, raw.replace(/,\s*([}\]])/g, "$1"),
      raw.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, "$1")]) {
      try {
        const o = JSON.parse(candidate);
        const es = o.es || o.respuesta || o.spanish || o.explanation_es || o.explicacion;
        if (typeof es === "string" && es.trim())
          return { ja: String(o.ja || o.japanese || o.kana || ""), kana: String(o.kana || o.ja || o.japanese || ""),
            es: stripMarkdown(es), correction_es: o.correction_es || o.correccion ? stripMarkdown(o.correction_es || o.correccion) : null,
            focusWords: Array.isArray(o.focus_words) ? o.focus_words.slice(0,3).map(w => ({
              ja: String(w.ja || ""), kana: String(w.kana || w.ja || ""), es: String(w.es || "") })) : [] };
      } catch {}
    }
    // Broken JSON: salvage a quoted Spanish field rather than failing.
    const salvaged = raw.match(/"(?:es|respuesta|spanish)"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    if (salvaged) { try { const es = JSON.parse(`"${salvaged[1]}"`);
      if (es.trim()) return { ja:"", kana:"", es:stripMarkdown(es), correction_es:null, focusWords:[] }; } catch {} }
    return null;
  }
  const plain = body.replace(/^(?:assistant|tutor|yuki)\s*:\s*/i, "").trim();
  if (plain.includes("{")) return null;
  return plain.length >= 2 && plain.length <= 1200
    ? { ja: "", kana: "", es: stripMarkdown(plain), correction_es: null, focusWords: [] } : null;
}
export const FREE_AI_ROUTES = Object.freeze([
  { kind: "get", model: "openai" }, { kind: "post", model: "openai" },
  { kind: "get", model: "mistral" }, { kind: "get", model: "openai-fast" },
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
          const timer = setTimeout(() => ctrl.abort(), Math.min(timeoutMs, 9000));
          try {
            // Later routes use a shorter prompt: long prompts are the usual
            // cause of truncated/non-JSON replies from free gateways.
            const msgs = i < 2 ? messages : [messages[0],
              { role: "user", content: `Alumno: ${text}\nResponde solo JSON válido {"ja":"","kana":"","es":"","correction_es":null,"focus_words":[]}` }];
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
