import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { PHRASEBOOK, TOPICS } from "../src/conversation.js";
import { createAiClient, normalizeAiConfig, parseAiTurn, aiEnabled } from "../src/ai.js";
const text = r => `${r.explanation_es || ""} ${r.es || ""} ${r.ja || ""} ${r.kana || ""}`;
const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
const mk = (ai = null) => createCoach({ phrases, tutor: TUTORS[0], scenario: SCENARIOS[0], ai });

test("phrasebook is broad and every topic has phrases", () => {
  assert.ok(PHRASEBOOK.length >= 80);
  assert.ok(new Set(PHRASEBOOK.map(p => p.topic)).size >= 12);
  for (const p of PHRASEBOOK) assert.ok(p.es && p.ja && p.kana, p.es);
});

test("many topics/intents beyond hola/qué tal, coherent follow-ups", () => {
  const c = mk();
  assert.match(text(c.answer("hablemos de comida")), /comida favorita/);
  assert.match(text(c.answer("la paella")), /paella/); // pending follow-up
  assert.match(text(c.answer("¿cuál es tu comida favorita?")), /matcha/);
  assert.match(text(c.answer("me gusta el fútbol")), /サッカー|fútbol/);
  assert.match(text(c.answer("¿y tú?")), /leer|matcha|bien/);
  assert.match(text(c.answer("vivo en Barcelona")), /Barcelona/);
  assert.match(text(c.answer("sí")), /Barcelona/); // yes/no follow-up
  assert.match(text(c.answer("soy programador")), /programador/);
  assert.equal(c.state.userName, null); // profession is not a name
  assert.match(text(c.answer("tengo 40 años")), /40/);
  assert.match(text(c.answer("estoy cansado")), /cansado/);
  assert.match(text(c.answer("tengo hambre")), /hambre/);
  assert.match(c.answer("hace sol").kana, /はれ/);
  assert.match(text(c.answer("¿qué tiempo hace?")), /No tengo el tiempo en directo/); // honest, no live data
  assert.match(text(c.answer("¿cuál es la capital de Japón?")), /Tokio/);
  assert.match(text(c.answer("¿qué es el hiragana?")), /46/);
  assert.match(text(c.answer("otro tema")), /Cambiamos a/);
  assert.match(text(c.answer("dame una frase")), /Frase nueva/);
  assert.match(text(c.answer("vocabulario de comida")), /Vocabulario de comida/);
  assert.match(c.answer("¿cómo se dice perro en japonés?").kana, /いぬ/);
  assert.match(c.answer("¿cómo se dice tengo hambre en japonés?").kana, /おなか/);
  assert.match(text(c.answer("¿qué significa ねこ?")), /gato/);
  assert.match(text(c.answer("eres un robot?")), /virtual/);
  for (const key of Object.keys(TOPICS)) assert.ok(mk().answer(`hablemos de ${key}`).answered);
});

test("Japanese and romaji input understood", () => {
  const c = mk();
  assert.match(text(c.answer("おはよう")), /Buenos días/);
  assert.match(text(c.answer("genki desu ka")), /Estoy bien/);
  assert.match(text(c.answer("sumimasen")), /dime/);
  assert.match(text(c.answer("oishii")), /delicioso/);
  assert.match(text(c.answer("わかりません")), /despacio/);
});

test("AI config presets: off default, ollama local, custom", () => {
  assert.equal(aiEnabled(normalizeAiConfig()), false);
  const o = normalizeAiConfig({ provider: "ollama" });
  assert.equal(o.baseUrl, "http://localhost:11434/v1"); assert.ok(o.model);
  assert.equal(aiEnabled(o), true);
  assert.equal(aiEnabled({ provider: "custom", baseUrl: "https://x.test/v1/", model: "m" }), true);
  assert.equal(normalizeAiConfig({ provider: "custom", baseUrl: "https://x.test/v1/" }).baseUrl,
    "https://x.test/v1");
});

test("AI client: OpenAI-compatible shape, key header only when set, parse", async () => {
  let seen;
  const fetchImpl = async (url, opts) => { seen = { url, opts };
    return { ok: true, json: async () => ({ choices: [{ message: { content:
      'Claro: {"ja_simple":"寿司が好きです","kana_hiragana":"すしが すきです","es_exact":"Me gusta el sushi.","explanation_es":"Me gusta el sushi. ¿Y a ti?","correction_es":null}' } }] }) }; };
  const ai = createAiClient({ provider: "custom", baseUrl: "https://x.test/v1", model: "m1", apiKey: "k" },
    { fetchImpl });
  const c = mk(ai);
  const r = await c.answerAsync("¿te gusta el sushi? cuéntame algo de Kioto");
  assert.equal(r.source, "ai"); assert.equal(r.es, "Me gusta el sushi.");
  assert.match(r.explanation_es, /¿Y a ti/); assert.match(r.kana, /すし/);
  assert.equal(r.alignment.ok, true);
  assert.equal(seen.url, "https://x.test/v1/chat/completions");
  assert.equal(seen.opts.headers.Authorization, "Bearer k");
  const body = JSON.parse(seen.opts.body);
  assert.equal(body.model, "m1"); assert.match(body.messages[0].content, /JSON/);
  assert.equal(parseAiTurn("sin json pero respuesta breve"), null);
  assert.equal(parseAiTurn(JSON.stringify({ ja:"調べたいですね", kana:"しらべたいですね",
    es:"Este es el debate de la mañana. Prepara la mochila y dime a qué hora salimos mañana." })), null);
  assert.equal(parseAiTurn("{roto"), null); assert.equal(parseAiTurn(""), null);
});

test("AI failure/timeout falls back to offline coach; drill stays offline", async () => {
  const down = createAiClient({ provider: "ollama" },
    { fetchImpl: async () => { throw new Error("ECONNREFUSED"); } });
  const c = mk(down);
  const r = await c.answerAsync("hablemos de comida");
  assert.equal(r.source, "offline-fallback"); assert.equal(r.ai_error, "network");
  assert.match(text(r), /comida favorita/); // offline still answers coherently
  const slow = createAiClient({ provider: "ollama" }, { timeoutMs: 10,
    fetchImpl: (u, o) => new Promise((_, rej) =>
      o.signal.addEventListener("abort", () => rej(Object.assign(new Error("x"), { name: "AbortError" })))) });
  assert.equal((await mk(slow).answerAsync("hola qué tal cuéntame")).ai_error, "timeout");
  // Drill scoring never goes to the AI, even when configured.
  let called = 0;
  const ai = createAiClient({ provider: "ollama" },
    { fetchImpl: async () => { called++; throw new Error("no"); } });
  const d = mk(ai); const dr = await d.answerAsync("hola");
  assert.ok(dr.score >= 0.95); assert.equal(called, 0);
});

test("weather/day and common questions never hit difficult fallback", async () => {
  const c = mk();
  for (const q of ["¿qué día va a hacer hoy?","¿qué tiempo hace mañana?","¿va a llover?","¿qué haces?","¿dónde estás?","¿cuánto cuesta?"]) {
    const r = c.answer(q);
    assert.doesNotMatch(text(r), /Pregunta difícil|難しい質問/);
    assert.notEqual(r.source, "fallback", q);
  }
  assert.match(text(mk().answer("¿qué día va a hacer hoy?")), /てんき|tiempo/);
  const live = { weather: async () => ({ja:"今日の天気です",kana:"きょうの てんきです",es:"Es el tiempo de hoy.",es_exact:"Es el tiempo de hoy.",explanation_es:"Hoy en Yonago: nieve, 3 °C. Fuente: Open-Meteo.",source:"open-meteo"}),
    search: async () => ({ja:"調べました",kana:"しらべました",title:"Cuásar",es:"Lo he investigado.",es_exact:"Lo he investigado.",explanation_es:"Según Wikipedia sobre «Cuásar»: un quásar exótico es un núcleo galáctico activo.",source:"wikipedia"}) };
  const c2 = createCoach({ phrases, tutor: TUTORS[0], scenario: SCENARIOS[0], live });
  assert.equal((await c2.answerAsync("¿qué día va a hacer hoy?")).source, "open-meteo");
  assert.equal((await c2.answerAsync("¿qué es un quásar exótico?")).source, "wikipedia");
});

test("adversarial context: follow-up, correction, ambiguity, no invention", async () => {
  const c = mk();
  c.answer("quiero comer sushi");
  assert.match(text(c.answer("¿y eso por qué?")), /sushi|Seguimos/);
  assert.match(text(c.answer("no, me refería a Osaka")), /Osaka/);
  assert.match(text(c.answer("¿de qué estábamos hablando?")), /Osaka/);
  assert.match(text(mk().answer("¿dónde está eso?")), /refieres|exactamente/);
  const live = { weather: async () => null, search: async () => ({
    ja:"調べました", kana:"しらべました", title:"Milicias creadas en Buenos Aires",
    es:"Lo he investigado.", es_exact:"Lo he investigado.",
    explanation_es:"La reconquista de Buenos Aires en 1806.", source:"wikipedia" }) };
  const c2 = createCoach({ phrases, tutor: TUTORS[0], scenario: SCENARIOS[0], live });
  const r = await c2.answerAsync("¿cuál es la capital de Francia?");
  assert.doesNotMatch(text(r), /Buenos Aires/); assert.notEqual(r.source, "wikipedia");
});

test("level question is local, never AI fallback; mini assessment flows", async () => {
  let called = 0;
  const ai = createAiClient({ provider: "free" },
    { fetchImpl: async () => { called++; return { ok:true, text: async () => "{roto" }; } });
  const c = mk(ai);
  const r = await c.answerAsync("¿cuál es mi nivel de japonés?");
  assert.equal(called, 0); assert.equal(r.source, "local-level");
  assert.match(text(r), /nivel estimado/); assert.doesNotMatch(text(r), /bad-reply|inventarme/);
  assert.match(text(c.answer("sí")), /1\/3/);
  assert.match(text(c.answer("すしがたべたいです")), /Correcto/);
  assert.match(text(c.answer("きょうはさむいです")), /Correcto/);
  assert.match(text(c.answer("えきはどこですか")), /3\/3/);
});

test("free AI retries multiple routes and parses messy replies", async () => {
  const replies = ["{roto", null,
    "```json\n{\"ja_simple\":\"はい、続けましょう\",\"kana_hiragana\":\"はい、つづけましょう\",\"es_exact\":\"Sí, sigamos.\",\"explanation_es\":\"Claro, seguimos.\",}\n```"];
  let i = 0; const urls = [];
  const ai = createAiClient({ provider: "free" }, { fetchImpl: async (url) => {
    urls.push(String(url)); const body = replies[i++];
    return body === null ? { ok:false, status:503, text: async () => "" }
      : { ok:true, status:200, text: async () => body }; } });
  const r = await ai.ask({ tutor: TUTORS[0], scenario: SCENARIOS[0],
    history: [], text: "algo raro", state: {} });
  assert.equal(r.ok, true); assert.equal(r.turn.es, "Sí, sigamos.");
  assert.equal(r.turn.explanation_es, "Claro, seguimos.");
  assert.equal(urls.length, 3); assert.match(urls[1], /\/openai$/);
  assert.equal(parseAiTurn(JSON.stringify({ choices:[{message:{content:
    '{"ja_simple":"はい","kana_hiragana":"はい","es_exact":"Sí.","explanation_es":"desde sobre"}'}}] })).explanation_es, "desde sobre");
  assert.equal(parseAiTurn('{"ja_simple":"はい","kana_hiragana":"はい","es_exact":"Sí.","explanation_es":"rescatado",}').explanation_es, "rescatado");
});

test("AI markdown is stripped, never shown raw", () => {
  const r = parseAiTurn('{"ja_simple":"はい","kana_hiragana":"はい","es_exact":"Sí.","explanation_es":"**Corrección:** bien. **Pregunta:** ¿seguimos?","correction_es":"**ojo**"}');
  assert.doesNotMatch(r.es + r.explanation_es + r.correction_es, /\*\*/);
  assert.match(r.explanation_es, /Corrección: bien/);
  assert.equal(parseAiTurn("**Palabra del día:** もらえます"), null);
});
