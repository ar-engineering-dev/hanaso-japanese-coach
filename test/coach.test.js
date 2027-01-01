import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { VISEME_SHAPES } from "../src/avatar3d.js";
const text = r => `${r.explanation_es || ""} ${r.es || ""} ${r.ja || ""} ${r.kana || ""}`;
const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
const mk = () => createCoach({ phrases, tutor: TUTORS[0], scenario: SCENARIOS[0],
  now: () => new Date(2026, 11, 31, 11, 5) });

test("answers the actual question first (regression: quien eres / que tal)", () => {
  const c = mk();
  let r = c.answer("¿quién eres?");
  assert.match(text(r), /Yuki/); assert.doesNotMatch(text(r), /estación/);
  assert.equal(r.answered, true); assert.match(r.next_prompt, /Conversación libre/);
  r = c.answer("¿qué tal?");
  assert.match(text(r), /Estoy bien/); assert.doesNotMatch(text(r), /estación/);
  r = c.answer("hola"); assert.match(text(r), /Hola/);
  r = c.answer("¿de dónde eres?"); assert.match(text(r), /Kioto/);
  r = c.answer("¿qué hora es?"); assert.match(text(r), /11:05/);
});
test("memory, how-do-you-say, meaning, honest unknown", () => {
  const c = mk();
  c.answer("me llamo Alberto");
  assert.match(text(c.answer("¿cómo me llamo?")), /Alberto/);
  assert.match(c.answer("¿cómo se dice gracias en japonés?").kana, /ありがとう/);
  assert.match(text(c.answer("¿qué significa ありがとうございます?")), /Gracias/);
  const u = c.answer("¿cuál es la capital de Francia?");
  assert.equal(u.answered, false); assert.match(text(u), /no quiero inventarme/);
  assert.doesNotMatch(text(u), /París/);
});
test("drill still scores and advances only on attempt", () => {
  const c = mk();
  let r = c.answer("hola"); assert.equal(c.state.step, 1); assert.ok(r.score >= 0.95);
  r = c.answer("¿dónde está la estación?");
  assert.equal(c.state.step, 2); assert.match(r.kana, /えき/);
  r = c.answer("gracias"); assert.equal(r.done, true); assert.ok(r.xp > 0);
});
test("viseme mouth shapes differ visibly per vowel", () => {
  assert.ok(VISEME_SHAPES.a[0] > VISEME_SHAPES.i[0] * 3); // a open, i flat
  assert.ok(VISEME_SHAPES.i[1] > VISEME_SHAPES.u[1] * 2); // i wide, u narrow
  assert.equal(VISEME_SHAPES.o[2], 1); assert.ok(VISEME_SHAPES.rest[0] < 0.1);
});

test("points question is local, explains real XP, no markdown", async () => {
  const c = createCoach({ phrases, tutor: TUTORS[0], scenario: SCENARIOS[4],
    profile: { xp: 40, turns: 3, levelScore: 10, errors: [], messages: [], facts: {} },
    ai: { enabled: true, config: { provider: "free" },
      ask: async () => { throw new Error("AI must not be called"); } } });
  const r = await c.answerAsync("¿cómo consigo más puntos?");
  assert.equal(r.source, "local-points");
  assert.match(text(r), /40 XP/); assert.match(text(r), /cada turno.*2 XP/);
  assert.match(text(r), /15 XP/); assert.match(text(r), /quiz suma 10 XP/);
  assert.doesNotMatch(text(r), /\*\*|aprendiendo a medir|superpoderes/);
  assert.match(text(c.answer("¿cuántos XP tengo?")), /42 XP/);
});

test("language ability is local with context follow-up (live13 regression)", async () => {
  let calls = 0;
  const c = createCoach({ phrases, tutor: TUTORS[2], scenario: SCENARIOS[0],
    ai: { enabled: true, config: { provider: "free" },
      ask: async () => { calls++; return { ok: false, error: "bad-reply" }; } } });
  let r = await c.answerAsync("sabes hablar en japonés");
  assert.equal(calls, 0); assert.equal(r.source, "local-language");
  assert.equal(r.ja, "はい、日本語が話せます");
  assert.equal(r.es, "Sí, sé hablar japonés.");
  assert.doesNotMatch(text(r), /Es cierto|Respuesta offline|bad-reply/);
  r = await c.answerAsync("demuéstralo");
  assert.match(text(r), /hablemos en japonés/i);
  r = await c.answerAsync("¿qué idiomas hablas?");
  assert.match(text(r), /japonés y español/);
});
