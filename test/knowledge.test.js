import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { KNOWLEDGE_STATS, japaneseNumber, GENERATED } from "../src/knowledge.js";
const text = r => `${r.explanation_es || ""} ${r.es || ""} ${r.ja || ""} ${r.kana || ""}`;
const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
const mk = () => createCoach({ phrases, tutor: TUTORS[0], scenario: SCENARIOS[0] });

test("knowledge scale: thousands of phrases, hundreds of words/verbs", () => {
  assert.ok(KNOWLEDGE_STATS.words >= 700, KNOWLEDGE_STATS);
  assert.ok(KNOWLEDGE_STATS.verbs >= 70);
  assert.ok(KNOWLEDGE_STATS.phrases >= 5000);
  assert.ok(KNOWLEDGE_STATS.grammar >= 30);
  assert.equal(GENERATED.length, KNOWLEDGE_STATS.phrases);
  assert.equal(japaneseNumber(25), "にじゅうご");
  assert.equal(japaneseNumber(2027), "にせんにじゅうなな");
});

test("diverse inputs far beyond hola", () => {
  const c = mk();
  const cases = [
    ["¿cómo se dice dinosaurio en japonés?", /きょうりゅう/],
    ["¿cómo se dice ordenador en japonés?", /パソコン/],
    ["quiero comer sushi", /すしを たべたいです/],
    ["quiero un ordenador", /パソコンが ほしいです/],
    ["me encanta el chocolate", /だいすき/],
    ["prefiero el tren al coche", /より/],
    ["¿dónde está la farmacia?", /やっきょくは どこですか/],
    ["me duele la espalda", /せなかが いたいです/],
    ["vocabulario de tecnologia", /Vocabulario de trabajo/],
    ["explícame el pasado", /ました/],
    ["gramatica de particulas", /は tema/],
    ["conjuga comer", /たべました/],
    ["¿cómo se dice 42 en japonés?", /よんじゅうに/],
    ["¿qué opinas de la inteligencia artificial?", /人工知能|IA/],
    ["ayer fui a la playa", /うみべに いきました/],
    ["mañana voy a Tokio", /とうきょうに いきます/],
    ["creo que el japonés es bonito", /と おもいます/],
    ["cuéntame un chiste", /🍣|⛰️|🚄|😴|🐱|🍜|☕|🗻|😄|🍲/],
    ["dato curioso", /Japón|shinkansen|Fuji|cerezos|konbini|Onsen|Tokio|escrituras|mascotas|máquinas/],
    ["pregúntame algo", /\?/],
    ["casa grande", /おおきい いえ/],
    ["tengo un gato", /ねこが います/],
    ["puedo nadar", /およぐことが できます/],
    ["ejemplo con tren", /でんしゃ/],
    ["¿qué significa きょうりゅう?", /dinosaurio/],
  ];
  for (const [input, re] of cases) {
    const r = c.answer(input);
    assert.match(text(r), re, `${input} -> ${r.es} / ${r.explanation_es}`);
    assert.ok(r.answered, input);
  }
  // quiz round-trip
  assert.match(text(c.answer("quiz")), /Quiz/);
  const w = c.state.quiz; assert.ok(w);
  assert.match(text(c.answer(w.kana)), /Correcto/);
  // factual unknown still admitted, never invented
  assert.match(text(c.answer("¿cuál es la capital de Francia?")), /no quiero inventarme/);
  // corrections beyond the old handful
  assert.ok(c.answer("ねこがあります").correction_es);
  assert.ok(c.answer("watashi ha Alberto desu").correction_es);
});

test("naturalness audit: semantic frames, registers, folded keys", () => {
  const { GENERATED: G } = { GENERATED };
  assert.ok(!G.some(p => /Quiero (hoy|rojo|ayer)/.test(p.es)));
  assert.ok(!G.some(p => /dormir (sushi|cafe)/.test(p.es)));
  assert.ok(G.some(p => p.kana.includes("おいしいね"))); // casual ね
  const c = mk();
  assert.match(c.answer("¿cómo se dice piña en japonés?").ja, /パイナップル/);
  assert.match(c.answer("¿cómo se dice piña en japonés?").kana, /ぱいなっぷる/);
  assert.match(c.answer("¿cómo se dice baño en japonés?").ja, /トイレ/);
  assert.match(c.answer("¿cómo se dice baño en japonés?").kana, /といれ/);
  assert.match(text(c.answer("explícame el casual")), /タメ口|ね/);
  assert.match(text(c.answer("gramatica keigo2")), /sonkeigo|いらっしゃる/);
  assert.match(text(c.answer("quiero comer sushi")), /Casual/);
});

test("regression: explicame algo teaches, rotates, never generic", () => {
  const c = mk(); const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const r = c.answer("explícame algo");
    assert.match(text(r), /Mini-lección/); assert.doesNotMatch(r.ja, /面白いですね/);
    assert.ok(!seen.has(r.ja), "lesson repeated: " + r.ja); seen.add(r.ja);
  }
  for (const input of ["enséñame algo","dime algo","quiero aprender algo","algo nuevo","explícame japonés"])
    assert.match(text(c.answer(input)), /Mini-lección/, input);
  assert.match(text(c.answer("explícame el pasado")), /ました/);
  assert.match(text(c.answer("explícame el tren")), /でんしゃ/);
  const unknown = ["zxqw plim total","blabla inventado ayer","cosa rara sin sentido aqui"];
  const jas = unknown.map(x => c.answer(x).ja);
  assert.equal(new Set(jas).size, jas.length, jas.join(" | "));
  assert.ok(!jas.includes("なるほど、面白いですね"));
});
