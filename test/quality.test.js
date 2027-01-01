import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js"; import { createCoach } from "../src/coach.js";
import { runFluidBenchmark, runAdversarialBenchmark, runSemanticBenchmark, REUSE_ADAPTERS } from "../src/quality.js";
test("approval gate: 60+ fluid turns, no generic/repetitive release", () => {
  const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
  const r = runFluidBenchmark(createCoach({ phrases, tutor: TUTORS[0],
    scenario: SCENARIOS[4], now: () => new Date(2027, 0, 1, 14, 0) }));
  assert.equal(r.ok, true, JSON.stringify(r.failures));
  assert.ok(r.turns >= 60 && r.topics >= 12 && r.passRate >= .95);
  assert.equal(r.consecutiveRepeats, 0); assert.ok(r.corrections >= 1);
  assert.equal(r.alignmentRate, 1); assert.equal(r.fallbackSafe, 0);
});
test("reuse adapters are optional with working fallbacks", () => {
  assert.deepEqual(Object.keys(REUSE_ADAPTERS), ["avatar","listening","voice"]);
  for (const a of Object.values(REUSE_ADAPTERS)) assert.ok(a.fallback.length > 20);
});

test("adversarial benchmark: context sequences must pass", () => {
  const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
  const r = runAdversarialBenchmark(() => createCoach({ phrases, tutor: TUTORS[0],
    scenario: SCENARIOS[4], now: () => new Date(2027, 0, 1, 14, 0) }));
  assert.equal(r.ok, true, JSON.stringify(r.failures));
  assert.ok(r.turns >= 20);
});

test("semantic alignment benchmark: exact triplets, no fallback-safe", () => {
  const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
  const r = runSemanticBenchmark(() => createCoach({ phrases, tutor: TUTORS[0],
    scenario: SCENARIOS[4], now: () => new Date(2027, 0, 1, 14, 0) }));
  assert.equal(r.ok, true, JSON.stringify(r.failures));
  assert.ok(r.turns >= 7);
});
