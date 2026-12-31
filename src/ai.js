// Optional free AI backend: any OpenAI-compatible chat endpoint.
// Presets: "off" (deterministic offline coach), "ollama" (local, free),
// "custom" (any OpenAI-compatible base URL, key optional). The key, if any,
// lives only in the user's browser storage and is sent only to the endpoint
// the user configured. Every failure falls back to the offline coach.
export const AI_PRESETS = {
  off: { label: "Sin IA (offline)", baseUrl: "", model: "" },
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
  return c.provider !== "off" && !!c.baseUrl && !!c.model;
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
  return [
    { role: "system", content:
      `Eres ${tutor.name}, tutor/a de japonés en una videollamada con un alumno hispanohablante (nivel inicial). ` +
      `Responde SIEMPRE primero a lo que pregunta o dice, de forma coherente y breve (1-3 frases), ` +
      `luego, si encaja, sugiere practicar el objetivo: ${scenario?.goal_es || "conversación libre"}. ` +
      `Habla de cualquier tema (comida, viajes, familia, trabajo, aficiones, clima, sentimientos). ` +
      (facts ? `Datos del alumno: ${facts}. ` : "") +
      `Responde SOLO con JSON válido, sin markdown: {"ja":"frase en japonés","kana":"la misma en kana con espacios",` +
      `"es":"explicación/respuesta en español","correction_es":"corrección breve o null"}. ` +
      `El japonés debe ser sencillo (N5). No inventes datos en directo (clima, noticias, hora): dilo en "es".` },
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
          es: o.es.trim(), correction_es: o.correction_es || null };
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
