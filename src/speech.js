// Free speech recognition + translation seams. No paid API, no bundled key.
//
// Recognition order (UI decides, this module provides the pieces):
//   1. Web Speech API (built into some browsers; may be cloud-backed and
//      browser-dependent, so it is never claimed to be offline/private).
//   2. Optional user-configured LOCAL Whisper endpoint (whisper.cpp server
//      or any OpenAI-compatible faster-whisper server) — audio stays on
//      the user's machine/LAN. Nothing is sent anywhere by default.
// Translation order: lesson dictionary -> on-device browser Translator
// API -> optional local endpoint -> free no-key AI (validated output).
// Unknowns are admitted, never invented.
import { findPhrase, shadowScore } from "./core.js?v=20270101-live15";

export const SPEECH_LANGS = { es: "es-ES", ja: "ja-JP" };
export const LOW_CONFIDENCE = 0.45;

export function normalizeLang(input, fallback = "es") {
  const s = String(input || "").toLowerCase();
  if (s.startsWith("ja")) return "ja";
  if (s.startsWith("es")) return "es";
  if (s === "auto") return "auto";
  return fallback;
}
const other = lang => (lang === "ja" ? "es" : "ja");

// Script-first detection. Kana/kanji is decisive; Spanish diacritics are
// strong; plain Latin defaults to Spanish (this app's context) but weakly,
// so romaji Japanese is not treated as a hard mismatch.
const ROMAJI = /^(konnichiwa|konbanwa|ohayou?|arigatou?|sayounara|sumimasen|onegaishimasu|hai|iie|genki desu|wakarimasen)[.!?]*$/i;
export function detectLanguage(text) {
  const t = String(text || "");
  const ja = (t.match(/[\u3040-\u30ff\u31f0-\u31ff\u4e00-\u9fff\uff66-\uff9d]/g) || []).length;
  const latin = (t.match(/[a-záéíóúüñ]/gi) || []).length;
  if (ja && ja >= latin) return { lang: "ja", script: "ja", confidence: 0.95, jaChars: ja, latinChars: latin };
  if (/[áéíóúüñ¿¡]/i.test(t)) return { lang: "es", script: "latin", confidence: 0.9, jaChars: ja, latinChars: latin };
  if (ROMAJI.test(t.trim())) return { lang: "ja", script: "romaji", confidence: 0.7, jaChars: ja, latinChars: latin };
  if (latin) return { lang: "es", script: "latin", confidence: 0.55, jaChars: ja, latinChars: latin };
  return { lang: null, script: "none", confidence: 0, jaChars: ja, latinChars: latin };
}

// Flatten a SpeechRecognitionEvent into n-best alternatives + interim text.
export function parseRecognitionEvent(event) {
  const results = event?.results || [];
  let alternatives = [], interim = "", isFinal = false;
  for (let i = event?.resultIndex || 0; i < results.length; i++) {
    const r = results[i];
    const alts = [];
    for (let j = 0; j < r.length; j++) {
      const a = r[j];
      if (a?.transcript?.trim()) alts.push({
        transcript: a.transcript.trim(),
        // Some engines report 0 for "unknown"; keep null, never fake 0%.
        confidence: typeof a.confidence === "number" && a.confidence > 0 ? a.confidence : null,
      });
    }
    if (r.isFinal) { isFinal = true; if (alts.length) alternatives = alts; }
    else if (alts.length) interim = alts[0].transcript;
  }
  return { alternatives, interim, isFinal };
}

const fold = s => String(s || "").toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ").trim();

// Rank n-best by engine confidence, script/language fit and lesson fit.
// A lower-confidence alternative that is actually a lesson phrase (or in
// the expected script) can beat a confident mis-hearing.
export function rankAlternatives(alternatives, { expectedLang = null, phrases = [] } = {}) {
  const seen = new Set();
  return (alternatives || [])
    .filter(a => a?.transcript && !seen.has(fold(a.transcript)) && seen.add(fold(a.transcript)))
    .map(a => {
      const detected = detectLanguage(a.transcript);
      const conf = a.confidence ?? null;
      let score = (conf ?? 0.5) * 0.7; // unknown confidence is neutral
      if (expectedLang && detected.lang === expectedLang) score += 0.15 * detected.confidence;
      if (expectedLang && detected.lang && detected.lang !== expectedLang && detected.confidence >= 0.8) score -= 0.2;
      const lesson = phrases.length && (findPhrase(phrases, a.transcript) ||
        phrases.some(p => shadowScore(p.kana, a.transcript) >= 0.85));
      if (lesson) score += 0.25;
      return { ...a, confidence: conf, detectedLang: detected.lang,
        detectionConfidence: detected.confidence, lessonMatch: !!lesson, score };
    })
    .sort((x, y) => y.score - x.score);
}

function recognitionResult(ranked, { requestedLang, auto }) {
  const best = ranked[0] || { transcript: "", confidence: null, detectedLang: null };
  const mismatch = !!(best.detectedLang && best.detectedLang !== requestedLang &&
    best.detectionConfidence >= 0.8);
  const lowConfidence = best.confidence != null && best.confidence < LOW_CONFIDENCE;
  const needsRetry = mismatch || lowConfidence;
  return {
    transcript: best.transcript, confidence: best.confidence,
    lang: requestedLang, langTag: SPEECH_LANGS[requestedLang], auto,
    detectedLang: best.detectedLang, alternatives: ranked,
    mismatch, lowConfidence, needsRetry,
    // Web Speech takes exactly one language per utterance, so "auto" means:
    // listen in the expected language, verify script/confidence, and offer
    // a one-tap re-listen in the other language instead of guessing.
    retryLang: needsRetry ? other(requestedLang) : null,
    // Ask the user to choose only when it matters; otherwise use the best.
    needsChoice: mismatch || (lowConfidence && ranked.length > 1),
    source: "web-speech",
  };
}

// webSpeechInput("es-ES") | webSpeechInput({lang:"auto", expected:"ja"})
// Returns null when the browser has no SpeechRecognition (Firefox, etc.).
export function webSpeechInput(options = {}, deps = {}) {
  const R = deps.Recognition || globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!R) return null;
  const opts = typeof options === "string" ? { lang: options } : options;
  let current = null;
  return {
    stop() { try { current?.stop(); } catch {} },
    abort() { try { current?.abort(); } catch {} },
    async listenText(call = {}) { return (await this.listen(call)).transcript; },
    listen(call = {}) {
      const wanted = normalizeLang(call.lang ?? opts.lang ?? "auto", "auto");
      const auto = wanted === "auto";
      const lang = auto ? normalizeLang(call.expected ?? opts.expected, "es") : wanted;
      const phrases = call.phrases ?? opts.phrases ?? [];
      const timeoutMs = call.timeoutMs ?? opts.timeoutMs ?? 15000;
      return new Promise((resolve, reject) => {
        const r = new R(); current = r;
        r.lang = SPEECH_LANGS[lang];
        r.interimResults = true;
        r.continuous = false;
        r.maxAlternatives = call.maxAlternatives ?? opts.maxAlternatives ?? 5;
        let settled = false;
        const done = (fn, v) => { if (!settled) { settled = true; clearTimeout(timer); current = null; fn(v); } };
        const timer = setTimeout(() => {
          try { r.abort(); } catch {}
          done(reject, Object.assign(new Error("Speech recognition timed out"), { code: "timeout" }));
        }, timeoutMs);
        r.onresult = e => {
          const { alternatives, interim, isFinal } = parseRecognitionEvent(e);
          if (interim && !isFinal) (call.onInterim ?? opts.onInterim)?.(interim);
          if (isFinal && alternatives.length)
            done(resolve, recognitionResult(rankAlternatives(alternatives, { expectedLang: lang, phrases }),
              { requestedLang: lang, auto }));
        };
        r.onerror = e => done(reject, Object.assign(
          new Error(`Speech recognition error: ${e?.error || "unknown"}`), { code: e?.error || "unknown" }));
        r.onend = () => done(reject, Object.assign(
          new Error("No speech recognised"), { code: "no-speech" }));
        try { r.start(); } catch (err) { done(reject, err); }
      });
    },
  };
}

// --- Optional local endpoint config -------------------------------------
export const SPEECH_CONFIG_KEY = "hanasoSpeechConfig";
export const DEFAULT_SPEECH_CONFIG = Object.freeze({
  mode: "auto",               // auto | es | ja
  sttEndpoint: "",            // e.g. http://localhost:8080/inference
  sttProtocol: "openai",      // openai | whisper-cpp
  sttModel: "",               // only if the local server requires a name
  preferLocalStt: false,      // record + Whisper instead of Web Speech
  translateEndpoint: "",      // LibreTranslate-compatible, self-hosted
});

// Plain http is allowed only to loopback / .local (the user's own machine
// or LAN); anything remote must be https. Credentials in URL are rejected
// so secrets never land in localStorage via a pasted URL.
export function validateEndpoint(raw) {
  const url = String(raw || "").trim();
  if (!url) return { ok: true, url: "", local: false };
  let u;
  try { u = new URL(url); } catch { return { ok: false, url: "", error: "not a valid URL" }; }
  if (u.username || u.password) return { ok: false, url: "", error: "credentials in URL are not allowed" };
  const host = u.hostname.toLowerCase();
  const local = host === "localhost" || host === "::1" || host.startsWith("127.") || host.endsWith(".local");
  if (u.protocol === "https:") return { ok: true, url: u.href, local };
  if (u.protocol === "http:" && local) return { ok: true, url: u.href, local };
  return { ok: false, url: "", error: "use https, or http only for localhost/.local" };
}

export function parseSpeechConfig(raw) {
  let o = {};
  if (typeof raw === "string") { try { o = JSON.parse(raw) || {}; } catch { o = {}; } }
  else if (raw && typeof raw === "object") o = raw;
  const errors = [];
  const endpoint = (v, name) => {
    const r = validateEndpoint(v);
    if (!r.ok) errors.push(`${name}: ${r.error}`);
    return r.ok ? r.url : "";
  };
  const config = {
    mode: ["auto", "es", "ja"].includes(o.mode) ? o.mode : "auto",
    sttEndpoint: endpoint(o.sttEndpoint, "sttEndpoint"),
    sttProtocol: o.sttProtocol === "whisper-cpp" ? "whisper-cpp" : "openai",
    sttModel: String(o.sttModel || "").trim().slice(0, 120),
    preferLocalStt: !!o.preferLocalStt,
    translateEndpoint: endpoint(o.translateEndpoint, "translateEndpoint"),
  };
  return { config, errors };
}
export function loadSpeechConfig(storage = globalThis.localStorage) {
  try { return parseSpeechConfig(storage?.getItem(SPEECH_CONFIG_KEY)).config; }
  catch { return { ...DEFAULT_SPEECH_CONFIG }; }
}
export function saveSpeechConfig(config, storage = globalThis.localStorage) {
  const { config: clean, errors } = parseSpeechConfig(config);
  try { storage?.setItem(SPEECH_CONFIG_KEY, JSON.stringify(clean)); } catch {}
  return { config: clean, errors };
}

// --- Whisper / local STT endpoint ---------------------------------------
function whisperConfidence(data) {
  const segs = Array.isArray(data?.segments) ? data.segments : [];
  const probs = segs.map(s => typeof s.avg_logprob === "number"
    ? Math.exp(Math.max(-5, Math.min(0, s.avg_logprob))) : null).filter(v => v != null);
  return probs.length ? probs.reduce((a, b) => a + b, 0) / probs.length : null;
}

export async function transcribeAudio(blob, config = {}, deps = {}) {
  const { config: cfg } = parseSpeechConfig(config);
  if (!cfg.sttEndpoint) throw Object.assign(new Error("No local STT endpoint configured"), { code: "no-endpoint" });
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const lang = normalizeLang(deps.lang, "auto");
  const form = new FormData();
  form.append("file", blob, deps.filename || "audio.webm");
  if (cfg.sttProtocol === "whisper-cpp") {
    form.append("language", lang); // whisper.cpp accepts "auto"
    form.append("response_format", "json");
    form.append("temperature", "0");
  } else { // OpenAI-compatible (faster-whisper-server, speaches, ...)
    if (cfg.sttModel) form.append("model", cfg.sttModel);
    if (lang !== "auto") form.append("language", lang);
    form.append("response_format", "verbose_json");
    form.append("temperature", "0");
  }
  const ctl = deps.signal ? null : new AbortController();
  const timer = ctl ? setTimeout(() => ctl.abort(), deps.timeoutMs ?? 60000) : null;
  let res;
  try {
    res = await fetchImpl(cfg.sttEndpoint, { method: "POST", body: form, signal: deps.signal || ctl.signal });
  } catch (err) {
    throw Object.assign(new Error(`Local STT endpoint unreachable: ${err.message}`), { code: "unreachable" });
  } finally { if (timer) clearTimeout(timer); }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw Object.assign(new Error(`Local STT endpoint HTTP ${res.status} ${detail}`.trim()),
      { code: "http", status: res.status });
  }
  const data = await res.json();
  const transcript = String(data?.text || "").trim();
  if (!transcript) throw Object.assign(new Error("Local STT returned no text"), { code: "no-speech" });
  const detected = detectLanguage(transcript);
  const langOut = normalizeLang(data?.language, detected.lang || (lang === "auto" ? "es" : lang));
  const confidence = whisperConfidence(data);
  const mismatch = !!(detected.lang && lang !== "auto" && detected.lang !== lang && detected.confidence >= 0.8);
  return {
    transcript, confidence, lang: langOut, detectedLang: detected.lang,
    // Whisper APIs return no n-best list; do not fabricate alternatives.
    alternatives: [{ transcript, confidence, detectedLang: detected.lang }],
    mismatch, lowConfidence: confidence != null && confidence < LOW_CONFIDENCE,
    needsRetry: mismatch, retryLang: mismatch ? other(lang) : null, needsChoice: false,
    source: "whisper-endpoint", protocol: cfg.sttProtocol,
  };
}

// Minimal MediaRecorder wrapper for the local-Whisper path.
export async function recordAudio(deps = {}) {
  const md = deps.mediaDevices || globalThis.navigator?.mediaDevices;
  const MR = deps.MediaRecorderImpl || globalThis.MediaRecorder;
  if (!md?.getUserMedia || !MR)
    throw Object.assign(new Error("Audio recording is not available in this browser"), { code: "unsupported" });
  const stream = await md.getUserMedia({ audio: true });
  const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]
    .find(m => MR.isTypeSupported?.(m));
  const rec = new MR(stream, mimeType ? { mimeType } : undefined);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
  const stopped = new Promise(res => { rec.onstop = res; });
  rec.start();
  return {
    mimeType: rec.mimeType || mimeType || "audio/webm",
    async stop() {
      if (rec.state !== "inactive") rec.stop();
      await stopped;
      stream.getTracks?.().forEach(t => t.stop());
      return new Blob(chunks, { type: rec.mimeType || mimeType || "audio/webm" });
    },
  };
}


// --- Japanese TTS quality -------------------------------------------------
// Rank real Japanese voices; never read Japanese with a Spanish voice.
// Natural/neural and well-known native voices first, exact ja-JP next.
export function rankJapaneseVoices(voices = []) {
  const score = v => {
    const name = String(v?.name || ""), lang = String(v?.lang || "").replace("_", "-");
    if (!/^ja(?:-|$)/i.test(lang) && !/japanese|日本語/i.test(name)) return -1;
    let n = /^ja-JP$/i.test(lang) ? 50 : 30;
    if (/natural|neural|premium|enhanced/i.test(name)) n += 45;
    if (/google.*(日本語|japanese)|日本語.*google/i.test(name)) n += 40;
    if (/nanami|ayumi|haruka|ichiro|kyoko|otoya|sayaka|keita/i.test(name)) n += 35;
    if (/microsoft/i.test(name)) n += 18;
    if (v?.localService === false) n += 6; // usually higher-quality network voice
    if (/compact|espeak|festival|robot/i.test(name)) n -= 60;
    return n;
  };
  return [...voices].map(v => [score(v), v]).filter(([n]) => n >= 0)
    .sort((a, b) => b[0] - a[0]).map(([, v]) => v);
}
export const pickJapaneseVoice = (voices = [], preferredURI = "") =>
  rankJapaneseVoices(voices).find(v => v.voiceURI === preferredURI) ||
  rankJapaneseVoices(voices)[0] || null;
// TTS text is natural Japanese, not spaced learning kana: remove the
// artificial pauses, speak tutor names in katakana, keep punctuation.
export function naturalJapaneseSpeech(text = "") {
  return String(text)
    .replace(/\bYuki\b/g, "ユキ").replace(/\bRen\b/g, "レン").replace(/\bAoi\b/g, "アオイ")
    .replace(/([ぁ-んァ-ヶ一-龯])\s+(?=[ぁ-んァ-ヶ一-龯])/g, "$1")
    .replace(/\s+([、。！？])/g, "$1").replace(/([、。！？])\s+/g, "$1").replace(/\s+/g, " ").trim();
}
export function speechChunks(text = "", max = 90) {
  const clean = naturalJapaneseSpeech(text); if (!clean) return [];
  const parts = clean.match(/[^。！？!?]+[。！？!?]?/g) || [clean], out = [];
  for (let part of parts) {
    part = part.trim();
    while (part.length > max) {
      let cut = Math.max(part.lastIndexOf("、", max), part.lastIndexOf(" ", max));
      if (cut < 20) cut = max;
      out.push(part.slice(0, cut + 1).trim()); part = part.slice(cut + 1).trim();
    }
    if (part) out.push(part);
  }
  return out;
}

// --- Translation fallback chain -----------------------------------------
export function dictionaryTranslate(text, { from, to, phrases = [] } = {}) {
  const t = String(text || "").trim();
  if (!t || from === to) return null;
  if (from === "es" && to === "ja") {
    const p = findPhrase(phrases, t);
    if (p) return { ok: true, text: p.ja, kana: p.kana, from, to, source: "lesson" };
    for (const ph of phrases) {
      const v = (ph.vocab || []).find(v => fold(v.es) === fold(t));
      if (v) return { ok: true, text: v.ja, kana: v.ja, from, to, source: "lesson" };
    }
  }
  if (from === "ja" && to === "es") {
    const p = phrases.find(ph => ph.ja === t || ph.kana === t) ||
      phrases.find(ph => shadowScore(ph.kana, t) >= 0.9);
    if (p) return { ok: true, text: p.es, kana: p.kana, from, to, source: "lesson" };
    for (const ph of phrases) {
      const v = (ph.vocab || []).find(v => v.ja === t);
      if (v) return { ok: true, text: v.es, kana: v.ja, from, to, source: "lesson" };
    }
  }
  return null;
}

async function browserTranslate(text, from, to, deps) {
  const T = deps.TranslatorImpl || globalThis.Translator;
  if (!T?.create) throw new Error("browser Translator API unavailable");
  if (T.availability) {
    const a = await T.availability({ sourceLanguage: from, targetLanguage: to });
    // Downloading a model is a user decision; default to ready models only.
    if (a === "unavailable" || (a !== "available" && !deps.allowDownload))
      throw new Error(`browser translator ${a}`);
  }
  const tr = await T.create({ sourceLanguage: from, targetLanguage: to });
  try { return String(await tr.translate(text)).trim(); }
  finally { tr.destroy?.(); }
}

async function endpointTranslate(text, from, to, cfg, deps) {
  if (!cfg.translateEndpoint) throw new Error("no local translation endpoint configured");
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const res = await fetchImpl(cfg.translateEndpoint, {
    method: "POST", headers: { "content-type": "application/json" },
    // LibreTranslate-compatible shape (self-hosted, free).
    body: JSON.stringify({ q: text, source: from, target: to, format: "text" }),
    signal: deps.signal,
  });
  if (!res.ok) throw new Error(`translation endpoint HTTP ${res.status}`);
  const data = await res.json();
  const out = String(data?.translatedText || data?.translation || data?.text || "").trim();
  if (!out) throw new Error("translation endpoint returned no text");
  return out;
}


const withTimeout = (promise, ms, label) => Promise.race([promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out`)), ms))]);
export function validTranslation(text, to) {
  const t = String(text || "").trim();
  if (!t || t.length > 2000) return false;
  if (to === "ja") return /[ぁ-んァ-ヶ一-龯]/.test(t) && !/^(translation|traducción)[:：]/i.test(t);
  return /[a-záéíóúüñ]/i.test(t) && !/[ぁ-んァ-ヶ]/.test(t);
}
async function freeAiTranslate(text, from, to, deps) {
  if (deps.freeAi === false) throw new Error("free AI disabled");
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const lang = { es: "Spanish", ja: "Japanese" };
  const prompt = `Translate accurately and naturally from ${lang[from]} to ${lang[to]}. ` +
    `Preserve meaning, tone and politeness; do not add facts. Reply ONLY JSON ` +
    `{"text":"translation","kana":"hiragana reading if Japanese, otherwise empty"}. Text: ${JSON.stringify(text)}`;
  const res = await fetchImpl(`https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai`,
    { signal: deps.signal });
  if (!res.ok) throw new Error(`free AI HTTP ${res.status}`);
  const body = await res.text();
  if (/free limit reached|api key/i.test(body)) throw new Error("free AI limit");
  const m = body.match(/\{[\s\S]*\}/); if (!m) throw new Error("free AI bad reply");
  const o = JSON.parse(m[0]);
  const out = String(o.text || "").trim();
  if (!validTranslation(out, to)) throw new Error("free AI invalid translation");
  return { text: out, kana: String(o.kana || "").trim() || undefined };
}

// Never invents a translation: if every free route fails, ok:false with
// the per-route attempts so the UI can say exactly what is missing.
export async function translateText(text, options = {}) {
  const t = String(text || "").trim();
  const from = normalizeLang(options.from, "auto") === "auto"
    ? (detectLanguage(t).lang || "es") : normalizeLang(options.from);
  const to = options.to ? normalizeLang(options.to) : other(from);
  const attempts = [];
  if (!t) return { ok: false, text: "", from, to, source: null, attempts, error: "empty text" };
  const lesson = dictionaryTranslate(t, { from, to, phrases: options.phrases || [] });
  attempts.push({ source: "lesson", ok: !!lesson });
  if (lesson) return { ...lesson, attempts };
  const { config: cfg } = parseSpeechConfig(options.config || {});
  for (const [source, fn] of [
    ["browser-translator", () => browserTranslate(t, from, to, options)],
    ["local-endpoint", () => endpointTranslate(t, from, to, cfg, options)],
    ["free-ai", () => freeAiTranslate(t, from, to, options)],
  ]) {
    try {
      const raw = await withTimeout(fn(), options.timeoutMs ?? 9000, source);
      const out = typeof raw === "string" ? raw : raw?.text;
      if (out && validTranslation(out, to)) { attempts.push({ source, ok: true });
        return { ok: true, text: out, kana: raw?.kana, from, to, source, attempts }; }
      if (out) throw new Error("invalid translation output");
      attempts.push({ source, ok: false, error: "empty result" });
    } catch (err) { attempts.push({ source, ok: false, error: err.message }); }
  }
  return { ok: false, text: "", from, to, source: null, attempts,
    error: "no free translation route available (lesson miss, no on-device translator, no local endpoint, free AI unavailable)" };
}
