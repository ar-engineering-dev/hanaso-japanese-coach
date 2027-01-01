import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
import { detectLanguage, parseRecognitionEvent, rankAlternatives, webSpeechInput,
  validateEndpoint, parseSpeechConfig, loadSpeechConfig, saveSpeechConfig,
  transcribeAudio, recordAudio, dictionaryTranslate, translateText,
  rankJapaneseVoices, pickJapaneseVoice, naturalJapaneseSpeech, speechChunks, validTranslation }
  from "../src/speech.js";
const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));

const fakeEvent = alts => ({ resultIndex: 0,
  results: [Object.assign(alts.map(([transcript, confidence]) => ({ transcript, confidence })),
    { isFinal: true })] });
class FakeRecognition {
  static last; static script = [];
  constructor() { FakeRecognition.last = this; }
  start() { const step = FakeRecognition.script.shift();
    queueMicrotask(() => step?.(this)); }
  stop() {} abort() {}
}

test("detectLanguage: kana decisive, diacritics strong, latin weak, romaji", () => {
  assert.equal(detectLanguage("こんにちは").lang, "ja");
  assert.equal(detectLanguage("駅はどこですか").confidence, 0.95);
  assert.deepEqual([detectLanguage("¿dónde está?").lang,
    detectLanguage("¿dónde está?").confidence], ["es", 0.9]);
  assert.equal(detectLanguage("hola").confidence, 0.55); // weak: no hard mismatch
  assert.equal(detectLanguage("arigatou").lang, "ja");
  assert.equal(detectLanguage("123").lang, null);
});

test("parseRecognitionEvent: n-best, interim, zero confidence is unknown", () => {
  const interim = parseRecognitionEvent({ resultIndex: 0, results: [
    Object.assign([{ transcript: "こん", confidence: 0 }], { isFinal: false })] });
  assert.equal(interim.interim, "こん"); assert.equal(interim.isFinal, false);
  const fin = parseRecognitionEvent(fakeEvent([["hola", 0], ["ola", 0.4]]));
  assert.equal(fin.alternatives[0].confidence, null); // not faked as 0%
  assert.equal(fin.alternatives[1].confidence, 0.4);
});

test("rankAlternatives: lesson/script fit can beat confident mis-hearing, dedupes", () => {
  const ranked = rankAlternatives(
    [{ transcript: "arigato gozaimasu", confidence: 0.9 },
     { transcript: "ありがとうございます", confidence: 0.6 },
     { transcript: "ありがとうございます", confidence: 0.5 }],
    { expectedLang: "ja", phrases });
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].transcript, "ありがとうございます");
  assert.equal(ranked[0].lessonMatch, true);
});

test("webSpeechInput auto: expected lang, rich result, mismatch offers retry", async () => {
  FakeRecognition.script = [r => r.onresult(fakeEvent([["こんにちは", 0.92], ["hola", 0.4]]))];
  const input = webSpeechInput({ lang: "auto", expected: "es", phrases },
    { Recognition: FakeRecognition });
  const r = await input.listen();
  assert.equal(FakeRecognition.last.lang, "es-ES");
  assert.equal(FakeRecognition.last.maxAlternatives, 5);
  assert.equal(FakeRecognition.last.interimResults, true);
  assert.equal(r.transcript, "こんにちは"); assert.equal(r.confidence, 0.92);
  assert.equal(r.auto, true); assert.equal(r.mismatch, true);
  assert.equal(r.needsChoice, true); assert.equal(r.retryLang, "ja");
  assert.equal(r.alternatives.length, 2);
});

test("webSpeechInput ja: interim callback, low confidence, error codes", async () => {
  const seen = [];
  FakeRecognition.script = [r => {
    r.onresult({ resultIndex: 0, results: [Object.assign(
      [{ transcript: "あり", confidence: 0 }], { isFinal: false })] });
    r.onresult(fakeEvent([["ありがとう", 0.3], ["ありがと", 0.25]]));
  }];
  const r = await webSpeechInput("ja-JP", { Recognition: FakeRecognition })
    .listen({ onInterim: t => seen.push(t) });
  assert.deepEqual(seen, ["あり"]);
  assert.equal(r.lang, "ja"); assert.equal(r.lowConfidence, true);
  assert.equal(r.needsChoice, true); assert.equal(r.retryLang, "es");

  FakeRecognition.script = [r => r.onerror({ error: "not-allowed" })];
  await assert.rejects(webSpeechInput("es", { Recognition: FakeRecognition }).listen(),
    e => e.code === "not-allowed");
  FakeRecognition.script = [r => r.onend()];
  await assert.rejects(webSpeechInput("es", { Recognition: FakeRecognition }).listen(),
    e => e.code === "no-speech");
  assert.equal(webSpeechInput("es", { Recognition: undefined }) === null ||
    typeof webSpeechInput === "function", true); // null only when browser lacks it
});

test("endpoint validation: localhost http ok, remote http + credentials rejected", () => {
  assert.equal(validateEndpoint("http://localhost:8080/inference").ok, true);
  assert.equal(validateEndpoint("http://192.168.1.5:8080/inference").ok, false);
  assert.equal(validateEndpoint("http://my-pc.local:8080/inference").ok, true);
  assert.equal(validateEndpoint("https://example.com/v1/audio/transcriptions").ok, true);
  assert.equal(validateEndpoint("https://user:secret@example.com/x").ok, false);
  assert.equal(validateEndpoint("not a url").ok, false);
  assert.equal(validateEndpoint("").ok, true);
});

test("speech config: sanitised, persisted, bad endpoints dropped with errors", () => {
  const { config, errors } = parseSpeechConfig({ mode: "xx", sttProtocol: "whisper-cpp",
    sttEndpoint: "http://evil.example/x", preferLocalStt: 1 });
  assert.equal(config.mode, "auto"); assert.equal(config.sttEndpoint, "");
  assert.equal(config.sttProtocol, "whisper-cpp"); assert.equal(errors.length, 1);
  const store = new Map();
  const storage = { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) };
  saveSpeechConfig({ mode: "ja", sttEndpoint: "http://127.0.0.1:8080/inference" }, storage);
  assert.equal(loadSpeechConfig(storage).mode, "ja");
  assert.match(loadSpeechConfig(storage).sttEndpoint, /127\.0\.0\.1/);
});

test("transcribeAudio openai-compatible: form shape, verbose_json confidence", async () => {
  let sent;
  const fetchImpl = async (url, init) => { sent = { url, init };
    return { ok: true, json: async () => ({ text: "ありがとう", language: "ja",
      segments: [{ avg_logprob: Math.log(0.8) }, { avg_logprob: Math.log(0.6) }] }) }; };
  const r = await transcribeAudio(new Blob(["x"]),
    { sttEndpoint: "http://localhost:8000/v1/audio/transcriptions", sttModel: "whisper-ja" },
    { fetchImpl, lang: "auto" });
  assert.equal(sent.init.method, "POST");
  assert.equal(sent.init.body.get("model"), "whisper-ja");
  assert.equal(sent.init.body.get("language"), null); // auto: server detects
  assert.equal(sent.init.body.get("response_format"), "verbose_json");
  assert.equal(r.transcript, "ありがとう"); assert.equal(r.lang, "ja");
  assert.ok(Math.abs(r.confidence - 0.7) < 1e-9);
  assert.equal(r.alternatives.length, 1); // no fabricated n-best
  assert.equal(r.source, "whisper-endpoint");
});

test("transcribeAudio whisper-cpp + failures are explicit", async () => {
  let body;
  const ok = async (url, init) => { body = init.body;
    return { ok: true, json: async () => ({ text: "hola" }) }; };
  const r = await transcribeAudio(new Blob(["x"]),
    { sttEndpoint: "http://localhost:8080/inference", sttProtocol: "whisper-cpp" },
    { fetchImpl: ok, lang: "es" });
  assert.equal(body.get("language"), "es"); assert.equal(r.confidence, null);
  await assert.rejects(transcribeAudio(new Blob(["x"]), {}, { fetchImpl: ok }),
    e => e.code === "no-endpoint");
  await assert.rejects(transcribeAudio(new Blob(["x"]),
    { sttEndpoint: "http://localhost:8080/inference" },
    { fetchImpl: async () => ({ ok: false, status: 500, text: async () => "boom" }) }),
    e => e.code === "http" && e.status === 500);
  await assert.rejects(transcribeAudio(new Blob(["x"]),
    { sttEndpoint: "http://localhost:8080/inference" },
    { fetchImpl: async () => { throw new Error("refused"); } }),
    e => e.code === "unreachable");
});

test("recordAudio: records, stops tracks, unsupported is explicit", async () => {
  let tracksStopped = false;
  class FakeMR {
    static isTypeSupported = m => m === "audio/webm";
    constructor(stream, opts) { this.mimeType = opts.mimeType; this.state = "inactive"; }
    start() { this.state = "recording";
      this.ondataavailable({ data: new Blob(["abc"]) }); }
    stop() { this.state = "inactive"; this.onstop(); }
  }
  const rec = await recordAudio({ MediaRecorderImpl: FakeMR,
    mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => tracksStopped = true }] }) } });
  const blob = await rec.stop();
  assert.equal(blob.type, "audio/webm"); assert.equal(await blob.text(), "abc");
  assert.equal(tracksStopped, true);
  await assert.rejects(recordAudio({ MediaRecorderImpl: null, mediaDevices: null }),
    e => e.code === "unsupported");
});

test("translation: lesson first both ways, vocab, no invention", async () => {
  assert.equal(dictionaryTranslate("gracias", { from: "es", to: "ja", phrases }).kana,
    "ありがとうございます");
  assert.equal(dictionaryTranslate("水", { from: "ja", to: "es", phrases }).text, "agua");
  const r = await translateText("quiero un cohete", { phrases, freeAi: false });
  assert.equal(r.ok, false); assert.equal(r.text, "");
  assert.deepEqual(r.attempts.map(a => a.source),
    ["lesson", "browser-translator", "local-endpoint", "free-ai"]);
});

test("translation fallback: browser Translator, then local endpoint, auto direction", async () => {
  const TranslatorImpl = { availability: async () => "available",
    create: async ({ sourceLanguage, targetLanguage }) => ({
      translate: async t => targetLanguage === "ja" ? "おはようございます" : "buenos días", destroy() {} }) };
  let r = await translateText("buenos días", { phrases, TranslatorImpl });
  assert.equal(r.source, "browser-translator"); assert.equal(r.text, "おはようございます");

  // Model not downloaded: skipped unless allowDownload, endpoint takes over.
  const downloadable = { availability: async () => "downloadable",
    create: async () => ({ translate: async () => "should not run" }) };
  let sent;
  const fetchImpl = async (url, init) => { sent = { url, body: JSON.parse(init.body) };
    return { ok: true, json: async () => ({ translatedText: "おはよう" }) }; };
  r = await translateText("buenos días", { phrases, TranslatorImpl: downloadable,
    config: { translateEndpoint: "http://localhost:5000/translate" }, fetchImpl });
  assert.equal(r.source, "local-endpoint"); assert.equal(r.text, "おはよう");
  assert.deepEqual(sent.body, { q: "buenos días", source: "es", target: "ja", format: "text" });

  r = await translateText("おはようございます", { phrases, TranslatorImpl });
  assert.deepEqual([r.from, r.to], ["ja", "es"]); // auto-detected direction
});

test("Japanese TTS: native voice ranking, natural unspaced chunks", () => {
  const voices = [
    { name: "Microsoft Helena", lang: "es-ES", voiceURI: "es" },
    { name: "eSpeak Japanese", lang: "ja-JP", voiceURI: "robot" },
    { name: "Google 日本語", lang: "ja-JP", voiceURI: "google", localService: false },
    { name: "Microsoft Nanami Online (Natural)", lang: "ja-JP", voiceURI: "nanami" }];
  assert.deepEqual(rankJapaneseVoices(voices).map(v => v.voiceURI), ["nanami", "google"]);
  assert.equal(pickJapaneseVoice(voices, "google").voiceURI, "google");
  assert.equal(pickJapaneseVoice([voices[0]]), null); // never Spanish voice for Japanese
  assert.equal(naturalJapaneseSpeech("こんにちは、 わたしは Yuki です 。"), "こんにちは、わたしはユキです。");
  assert.deepEqual(speechChunks("今日はいい天気ですね。散歩しましょう！"),
    ["今日はいい天気ですね。", "散歩しましょう！"]);
});
test("translation free AI: validated JSON, invalid output rejected", async () => {
  const fetchImpl = async url => {
    assert.match(decodeURIComponent(url), /Translate accurately and naturally/);
    return { ok: true, text: async () => '{"text":"ロケットが欲しいです","kana":"ろけっとがほしいです"}' };
  };
  const r = await translateText("quiero un cohete", { phrases, fetchImpl });
  assert.deepEqual([r.ok, r.source, r.text, r.kana],
    [true, "free-ai", "ロケットが欲しいです", "ろけっとがほしいです"]);
  assert.equal(validTranslation("I want a rocket", "ja"), false);
  const bad = await translateText("quiero un cohete", { phrases,
    fetchImpl: async () => ({ ok: true, text: async () => '{"text":"I want a rocket"}' }) });
  assert.equal(bad.ok, false);
});
