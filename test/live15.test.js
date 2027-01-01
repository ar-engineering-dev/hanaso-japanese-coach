// live15 regressions: triplet cross-validation, elliptical context,
// hedged free-AI routes with cooldown, orthography idempotency.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { buildMessages, createAiClient, parseAiTurn } from "../src/ai.js";
import { expectedReading, naturalJapanese, validateAlignment } from "../src/alignment.js";
import { runAiAlignmentBenchmark } from "../src/quality.js";
const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
const mk = (extra = {}) => createCoach({ phrases, tutor: TUTORS[0],
  scenario: SCENARIOS[4], now: () => new Date(2027, 0, 1, 14, 0), ...extra });
const aligned = r => r.alignment.ok && r.alignment.method !== "fallback-safe" &&
  validateAlignment(r).ok;

test("AI triplet cross-validation rejects mismatched kana/es", () => {
  const bench = runAiAlignmentBenchmark();
  assert.equal(bench.ok, true, JSON.stringify(bench.failures));
  assert.equal(bench.turns, 17);
  assert.equal(parseAiTurn(JSON.stringify({ ja_simple: "寿司が食べたいです",
    kana_hiragana: "ねこが ねたいです", es_exact: "Quiero comer sushi.",
    explanation_es: "x" })), null);
  assert.equal(parseAiTurn(JSON.stringify({ ja_simple: "明日は雨です",
    kana_hiragana: "あしたは あめです", es_exact: "Mañana hará sol.",
    explanation_es: "x" })), null);
  assert.ok(parseAiTurn(JSON.stringify({ ja_simple: "明日は雨です",
    kana_hiragana: "あしたは あめです", es_exact: "Mañana lloverá.",
    explanation_es: "Paraguas." })));
  assert.equal(expectedReading("寿司が食べたいです").kana, "すしがたべたいです");
});

test("orthography is idempotent and keeps natural kanji", () => {
  for (const x of ["ジャケットをかいたいです", "すしをたべたいです",
      "昨日うみべに行きました", "きょうはさむいです", "せなかがいたいです"])
    assert.equal(naturalJapanese(naturalJapanese(x)), naturalJapanese(x), x);
  assert.equal(naturalJapanese("昨日うみべに行きました"), "昨日海辺に行きました");
  assert.doesNotMatch(naturalJapanese("ジャケットをかいたいです"), /買痛い/);
});

test("elliptical follow-ups keep the previous topic", () => {
  const seqs = [
    ["quiero ir a Osaka mañana", /大阪に行きたいです/, "Quiero ir a Osaka."],
    ["¿y pasado mañana?", /明後日は？|Seguimos/, "¿Y pasado mañana?"],
    ["¿y en tren?", /電車は？/, "¿Y el tren?"],
    ["¿cuánto cuesta eso?", /それはいくらですか/, "¿Cuánto cuesta eso?"],
  ];
  const c = mk();
  for (const [input, jaRe, es] of seqs) {
    const r = c.answer(input);
    assert.match(r.ja, jaRe, input); assert.equal(r.es_exact, es, input);
    assert.ok(aligned(r), input + JSON.stringify(r.alignment));
  }
  const c2 = mk(); c2.answer("me gusta el café");
  const tea = c2.answer("¿y el té?");
  assert.equal(tea.ja, "お茶は？"); assert.doesNotMatch(tea.explanation_es, /té, no/);
  assert.equal(c2.answer("a mí también").ja, "私もです");
  const c3 = mk(); c3.answer("ayer fui a la playa");
  assert.equal(c3.answer("¿con quién?").ja, "誰とですか");
  assert.match(c3.answer("¿y mañana?").explanation_es, /playa|Seguimos/);
  const c4 = mk(); c4.answer("trabajo como programador");
  assert.equal(c4.answer("¿desde cuándo?").ja, "いつからですか");
  assert.equal(c4.answer("¿te gusta?").ja, "あなたは好きですか");
  const c5 = mk();
  assert.ok(aligned(c5.answer("sí")));
  assert.ok(aligned(c5.answer("vale")));
});

test("compose direction and place article are exact", () => {
  const r = mk().answer("quiero ir a Osaka mañana");
  assert.equal(r.ja, "大阪に行きたいです");
  assert.equal(r.kana, "おおさかに いきたいです");
  assert.equal(r.es_exact, "Quiero ir a Osaka.");
  const b = mk().answer("ayer fui a la playa");
  assert.equal(b.ja, "昨日海辺に行きました");
  assert.equal(b.es_exact, "Ayer fui a la playa.");
});

test("free AI hedges slow routes and cools down rate limits", async () => {
  const valid = '{"ja_simple":"はい、続けましょう","kana_hiragana":"はい、つづけましょう","es_exact":"Sí, sigamos.","explanation_es":"Seguimos."}';
  let calls = 0;
  const hedged = createAiClient({ provider: "free" }, { hedgeMs: 25, timeoutMs: 3000,
    fetchImpl: async (url, opts = {}) => { calls++;
      if (calls === 1) return new Promise((_, reject) => {
        const t = setTimeout(() => reject(new Error("slow")), 5000);
        opts.signal?.addEventListener("abort", () => { clearTimeout(t);
          reject(Object.assign(new Error("abort"), { name: "AbortError" })); }); });
      return { ok: true, status: 200, text: async () => valid }; } });
  const t0 = Date.now();
  const r = await hedged.ask({ tutor: TUTORS[0], scenario: SCENARIOS[4],
    history: [], text: "algo", state: {} });
  assert.equal(r.ok, true); assert.ok(Date.now() - t0 < 2000);
  assert.ok(calls >= 2);
  // Second ask starts from the route that worked.
  const before = calls;
  const r2 = await hedged.ask({ tutor: TUTORS[0], scenario: SCENARIOS[4],
    history: [], text: "otra", state: {} });
  assert.equal(r2.ok, true); assert.equal(calls, before + 1);
  assert.equal(r2.route, r.route);
});

test("buildMessages carries context once, delimited", () => {
  const msgs = buildMessages({ tutor: TUTORS[0], scenario: SCENARIOS[4],
    history: [{ role: "user", content: "quiero ir a Osaka" },
      { role: "assistant", content: "大阪に行きたいです" },
      { role: "user", content: "¿y mañana?" }],
    text: "¿y mañana?",
    state: { context: { input: "quiero ir a Osaka", ja: "大阪に行きたいです",
      es_exact: "Quiero ir a Osaka." } } });
  assert.match(msgs[0].content, /tema anterior del alumno: quiero ir a Osaka/);
  assert.match(msgs[0].content, /elíptico/);
  assert.equal(msgs.filter(m => m.role === "user" &&
    m.content.includes("¿y mañana?")).length, 1);
  assert.match(msgs.at(-1).content, /<<<ALUMNO>>>/);
});

test("configured AI gets one repair retry on bad reply", async () => {
  let calls = 0;
  const ai = createAiClient({ provider: "custom", baseUrl: "http://localhost:9/v1",
    model: "m" }, { fetchImpl: async () => { calls++;
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: {
        content: calls === 1 ? "texto suelto sin json"
          : '{"ja_simple":"はい","kana_hiragana":"はい","es_exact":"Sí.","explanation_es":"Vale."}' } }] }) }; } });
  const r = await ai.ask({ tutor: TUTORS[0], scenario: SCENARIOS[4],
    history: [], text: "hola", state: {} });
  assert.equal(r.ok, true); assert.equal(calls, 2);
});
