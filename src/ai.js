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
      `No inventes datos en directo; admítelo en "es".` },
    ...history.slice(-12),
    { role: "user", content: text },
  ];
}
// Tolerant parse: JSON object anywhere in the reply; plain text becomes "es"
// only if it is short prose (never a drill prompt). Invalid -> null.
export function parseAiTurn(text) {
  if (!text || typeof text !== "string") return null;
  const m = text.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const o = JSON.parse(m[0]);
      if (typeof o.es === "string" && o.es.trim())
        return { ja: String(o.ja || o.kana || ""), kana: String(o.kana || o.ja || ""),
          es: o.es.trim(), correction_es: o.correction_es || null,
          focusWords: Array.isArray(o.focus_words) ? o.focus_words.slice(0,3).map(w => ({
            ja: String(w.ja || ""), kana: String(w.kana || w.ja || ""), es: String(w.es || "") })) : [] };
    } catch {}
    return null;
  }
  const plain = text.trim();
  if (plain.includes("{")) return null; // broken JSON is not prose
  return plain.length >= 2 && plain.length <= 600
    ? { ja: "", kana: "", es: plain, correction_es: null } : null;
}
export function createAiClient(cfg, { fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const c = normalizeAiConfig(cfg);
  return {
    config: c, enabled: aiEnabled(c),
    async ask({ tutor, scenario, history, text, state }) {
      if (!aiEnabled(c)) return { ok: false, error: "disabled" };
      if (c.provider === "free") {
        const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
          const prompt = buildMessages({ tutor, scenario, history, text, state })
            .map(m => `${m.role}: ${m.content}`).join("\n");
          const res = await fetchImpl(`${c.baseUrl}/${encodeURIComponent(prompt)}?model=${c.model}`,
            { signal: ctrl.signal });
          if (!res.ok) return { ok: false, error: `http-${res.status}` };
          const body = await res.text();
          if (/free limit reached|api key/i.test(body)) return { ok: false, error: "free-limit" };
          const turn = parseAiTurn(body);
          return turn ? { ok: true, turn } : { ok: false, error: "bad-reply" };
        } catch (e) { return { ok: false, error: e?.name === "AbortError" ? "timeout" : "network" }; }
        finally { clearTimeout(timer); }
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
