import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { alignTurn, validateAlignment, hourReading, minuteReading }
  from "../src/alignment.js";
import { parseAiTurn } from "../src/ai.js";

const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
const mk = () => createCoach({ phrases, tutor: TUTORS[0], scenario: SCENARIOS[4],
  now: () => new Date(2027, 0, 1, 14, 0) });

test("owner screenshot: Spanish matches the Japanese sentence exactly", () => {
  const r = mk().answer("qué vamos a tener que hacer mañana para poder salir");
  assert.equal(r.ja, "明日、出かけるために何をしなければなりませんか");
  assert.equal(r.kana, "あした、でかけるために なにを しなければ なりませんか");
  assert.equal(r.es, "¿Qué tenemos que hacer mañana para poder salir?");
  assert.equal(r.es_exact, r.es);
  assert.equal(r.spoken_ja, r.ja);
  assert.match(r.explanation_es, /ropa|llaves/);
  assert.doesNotMatch(r.es + r.explanation_es, /debate de la mañana/);
  assert.equal(r.alignment.ok, true);
  assert.notEqual(r.alignment.method, "fallback-safe");
});

test("natural kanji, hiragana reading, exact Spanish, separated detail", () => {
  const r = mk().answer("¿dónde está la estación?");
  assert.equal(r.ja, "すみません、駅はどこですか");
  assert.equal(r.kana, "すみません、えきは どこですか");
  assert.equal(r.es, "Perdona, ¿dónde está la estación?");
  assert.doesNotMatch(r.kana, /[一-龯ァ-ヶ]/);
  assert.equal(validateAlignment(r).ok, true);
});

test("misaligned explicit/AI turns are rejected or re-derived", () => {
  const bad = "Este es el debate de la mañana. Prepara la mochila, mira el " +
    "tiempo y dime a qué hora salimos porque mañana hay mucho que hacer.";
  const r = alignTurn({ ja: "調べたいですね", kana: "しらべたいですね",
    es_exact: bad, explanation_es: "detalle" });
  assert.equal(r.es, "Me gustaría comprobarlo.");
  assert.equal(parseAiTurn(JSON.stringify({ ja: "調べたいですね",
    kana: "しらべたいですね", es: bad })), null);
  assert.equal(parseAiTurn("Claro, mañana salimos temprano."), null);
  const ok = parseAiTurn(JSON.stringify({
    ja_simple: "明日、出かけるために何をしなければなりませんか",
    kana_hiragana: "あした、でかけるために なにを しなければ なりませんか",
    es_exact: "¿Qué tenemos que hacer mañana para poder salir?",
    explanation_es: "Prepara ropa y llaves." }));
  assert.equal(ok.es_exact, "¿Qué tenemos que hacer mañana para poder salir?");
  assert.equal(ok.alignment.method, "explicit");
});

test("verb templates conjugate Spanish, never bare infinitive", () => {
  const past = alignTurn({ ja: "寿司を食べました", kana: "すしを たべました",
    es: "detalle" });
  assert.equal(past.es, "Ayer comí sushi.");
  const neg = alignTurn({ ja: "寿司を食べません", kana: "すしを たべません",
    es: "detalle" });
  assert.equal(neg.es, "No como sushi.");
});

test("hour and minute readings", () => {
  assert.equal(hourReading(9), "くじ");
  assert.equal(hourReading(14), "じゅうよじ");
  assert.equal(minuteReading(1), "いちぷん");
  assert.equal(minuteReading(3), "さんぷん");
  assert.equal(minuteReading(4), "よんぷん");
  assert.equal(minuteReading(6), "ろくぷん");
  assert.equal(minuteReading(8), "はちぷん");
  assert.equal(minuteReading(10), "じゅっぷん");
  assert.equal(minuteReading(30), "さんじゅっぷん");
});
