// Approval cycle: benchmark -> fail -> readapt -> rerun. No human tester.
import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { createAiClient, parseAiTurn } from "../src/ai.js";
import { runFluidBenchmark, REUSE_ADAPTERS } from "../src/quality.js";
import { pickJapaneseVoice, naturalJapaneseSpeech, dictionaryTranslate } from "../src/speech.js";
import { AVATAR_MODELS, VISEME_SHAPES } from "../src/avatar3d.js";
const phrases = JSON.parse(fs.readFileSync(new URL("../data/sample.json", import.meta.url)));
const makeCoach = (extra = {}) => createCoach({ phrases, tutor: TUTORS[0],
  scenario: SCENARIOS[4], now: () => new Date(2027, 0, 1, 14, 0), ...extra });
const report = runFluidBenchmark(makeCoach(), makeCoach);
// Owner regression: an irrelevant Wikipedia hit must be discarded, and a
// relevant one accepted. Mocked live client, deterministic and offline.
const irrelevant = makeCoach({ live: { weather: async () => null,
  search: async () => ({ ja:"調べました", kana:"しらべました", title:"Milicias creadas en Buenos Aires",
    es:"La reconquista española de Buenos Aires en 1806. (Fuente: Wikipedia.)", source:"wikipedia" }) } });
const rejected = await irrelevant.answerAsync("¿cuál es la capital de Francia?");
const relevant = makeCoach({ live: { weather: async () => null,
  search: async () => ({ ja:"調べました", kana:"しらべました", title:"Francia",
    es:"Según Wikipedia sobre «Francia»: su capital es París.", source:"wikipedia" }) } });
const accepted = await relevant.answerAsync("¿cuál es la capital de Francia?");
// Owner regression: level question must stay local even if free AI is broken,
// and free AI must recover via another route after bad/failed replies.
let aiCalls = 0;
const brokenFree = createAiClient({ provider: "free" }, { fetchImpl: async () => {
  aiCalls++; return { ok: true, text: async () => "{roto" }; } });
const levelTurn = await makeCoach({ ai: brokenFree })
  .answerAsync("¿cuál es mi nivel de japonés?");
const routeReplies = ["{roto", null, '{"ja":"はい","kana":"はい","es":"Seguimos."}'];
let routeIdx = 0;
const recoveringFree = createAiClient({ provider: "free" }, { fetchImpl: async () => {
  const body = routeReplies[routeIdx++];
  return body === null ? { ok:false, status:503, text: async () => "" }
    : { ok:true, status:200, text: async () => body }; } });
const recovered = await recoveringFree.ask({ tutor: TUTORS[0],
  scenario: SCENARIOS[4], history: [], text: "algo", state: {} });
let pointsAiCalls = 0;
const pointsTurn = await makeCoach({ profile: { xp: 40, turns: 3, levelScore: 10,
    errors: [], messages: [], facts: {} },
  ai: { enabled: true, config: { provider: "free" },
    ask: async () => { pointsAiCalls++; return { ok: false, error: "bad-reply" }; } } })
  .answerAsync("¿cómo consigo más puntos?");
const checks = {
  pointsLocalNoAi: pointsAiCalls === 0 && pointsTurn.source === "local-points" &&
    /40 XP/.test(pointsTurn.es) && /15 XP/.test(pointsTurn.es) &&
    /quiz suma 10 XP/.test(pointsTurn.es) && !/\*\*/.test(pointsTurn.es),
  markdownStripped: !/\*\*/.test(parseAiTurn(
    '{"es":"**Corrección:** bien","correction_es":"**ojo**"}').es),
  levelLocalNoAi: aiCalls === 0 && levelTurn.source === "local-level" &&
    /nivel estimado/.test(levelTurn.es),
  freeAiMultiRoute: recovered.ok === true && routeIdx === 3,
  fluid: report.ok,
  voiceNeverSpanish: pickJapaneseVoice([{name:"Español",lang:"es-ES",voiceURI:"es"}]) === null,
  naturalSpeech: !/に ほん/.test(naturalJapaneseSpeech("に ほんごを おしえています")),
  translation: !!dictionaryTranslate("gracias", {from:"es",to:"ja",phrases}),
  distinctAvatars: new Set(Object.values(AVATAR_MODELS)).size === 3,
  visemesMove: VISEME_SHAPES.a[0] > VISEME_SHAPES.rest[0] * 3,
  reuseAdapters: Object.keys(REUSE_ADAPTERS).length === 3,
  irrelevantSearchRejected: !/Buenos Aires/.test(rejected.es) && rejected.source !== "wikipedia",
  relevantSearchAccepted: /París/.test(accepted.es) && accepted.source === "wikipedia",
  adversarial: report.adversarial?.ok === true,
};
const out = { ok: Object.values(checks).every(Boolean), checks, report, adapters: REUSE_ADAPTERS };
fs.mkdirSync(new URL("../e2e-artifacts/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../e2e-artifacts/quality.json", import.meta.url),
  JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ok: out.ok, checks, turns: report.turns,
  topics: report.topics, passRate: report.passRate,
  fallbackRate: report.fallbackRate, uniqueJapaneseRate: report.uniqueJapaneseRate,
  failures: report.failures, adversarial: report.adversarial }, null, 2));
process.exit(out.ok ? 0 : 1);
