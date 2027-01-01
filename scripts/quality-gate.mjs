// Approval cycle: benchmark -> fail -> readapt -> rerun. No human tester.
import fs from "node:fs";
import { TUTORS, SCENARIOS } from "../src/core.js";
import { createCoach } from "../src/coach.js";
import { buildMessages, createAiClient, parseAiTurn } from "../src/ai.js";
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
    es:"Lo he investigado.", es_exact:"Lo he investigado.",
    explanation_es:"La reconquista española de Buenos Aires en 1806. (Fuente: Wikipedia.)", source:"wikipedia" }) } });
const rejected = await irrelevant.answerAsync("¿cuál es la capital de Francia?");
const relevant = makeCoach({ live: { weather: async () => null,
  search: async () => ({ ja:"調べました", kana:"しらべました", title:"Francia",
    es:"Lo he investigado.", es_exact:"Lo he investigado.",
    explanation_es:"Según Wikipedia sobre «Francia»: su capital es París.", source:"wikipedia" }) } });
const accepted = await relevant.answerAsync("¿cuál es la capital de Francia?");
// Owner regression: level question must stay local even if free AI is broken,
// and free AI must recover via another route after bad/failed replies.
let aiCalls = 0;
const brokenFree = createAiClient({ provider: "free" }, { fetchImpl: async () => {
  aiCalls++; return { ok: true, text: async () => "{roto" }; } });
const levelTurn = await makeCoach({ ai: brokenFree })
  .answerAsync("¿cuál es mi nivel de japonés?");
const routeReplies = ["{roto", null,
  '{"ja_simple":"はい、続けましょう","kana_hiragana":"はい、つづけましょう","es_exact":"Sí, sigamos.","explanation_es":"Seguimos practicando."}'];
// Owner regression live11: legacy short ja + long unrelated Spanish, and
// plain text, must be rejected as unaligned, never displayed.
const misalignedAi = parseAiTurn(JSON.stringify({ ja: "調べたいですね",
  kana: "しらべたいですね",
  es: "Ah, este es el debate de la mañana. Prepara la mochila, mira el tiempo y dime a qué hora salimos porque mañana hay mucho que hacer." }));
const plainAi = parseAiTurn("Claro, mañana salimos temprano y preparamos todo.");
const screenshot = makeCoach().answer("qué vamos a tener que hacer mañana para poder salir");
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
let abilityAiCalls = 0;
const abilityTurn = await makeCoach({ ai: { enabled: true,
    config: { provider: "free" },
    ask: async () => { abilityAiCalls++; return { ok: false, error: "bad-reply" }; } } })
  .answerAsync("sabes hablar en japonés");
const salvagedAi = parseAiTurn("{ja_simple: 'はい、日本語が話せます', kana_hiragana: 'はい、にほんごが はなせます', es_exact: 'Sí, sé hablar japonés.', explanation_es: 'Claro, practiquemos.'}");

// live15: hedged free routes (slow first route must not block a fast
// second), rate-limit cooldown, and context-carrying prompt.
const validTurn = '{"ja_simple":"はい、続けましょう","kana_hiragana":"はい、つづけましょう","es_exact":"Sí, sigamos.","explanation_es":"Seguimos."}';
let hedgeCalls = 0;
const hedged = createAiClient({ provider: "free" }, { hedgeMs: 30, timeoutMs: 3000,
  fetchImpl: async (url, opts = {}) => { hedgeCalls++;
    if (hedgeCalls === 1) return new Promise((_, reject) => {
      const t = setTimeout(() => reject(new Error("slow")), 5000);
      opts.signal?.addEventListener("abort", () => { clearTimeout(t);
        reject(Object.assign(new Error("abort"), { name: "AbortError" })); }); });
    return { ok: true, status: 200, text: async () => validTurn }; } });
const hedgeStart = Date.now();
const hedgedResult = await hedged.ask({ tutor: TUTORS[0], scenario: SCENARIOS[4],
  history: [], text: "algo", state: {} });
const hedgeMsElapsed = Date.now() - hedgeStart;
let cooldownCalls = [];
const cooling = createAiClient({ provider: "free" }, { hedgeMs: 10000, timeoutMs: 3000,
  fetchImpl: async (url) => { cooldownCalls.push(String(url));
    return cooldownCalls.length === 1
      ? { ok: false, status: 429, text: async () => "" }
      : { ok: true, status: 200, text: async () => validTurn }; } });
await cooling.ask({ tutor: TUTORS[0], scenario: SCENARIOS[4], history: [], text: "uno", state: {} });
cooldownCalls = [];
const cooledResult = await cooling.ask({ tutor: TUTORS[0], scenario: SCENARIOS[4],
  history: [], text: "dos", state: {} });
const ctxMessages = buildMessages({ tutor: TUTORS[0], scenario: SCENARIOS[4],
  history: [{ role: "user", content: "quiero ir a Osaka" },
    { role: "assistant", content: "大阪に行きたいです" },
    { role: "user", content: "¿y mañana?" }],
  text: "¿y mañana?",
  state: { context: { input: "quiero ir a Osaka", ja: "大阪に行きたいです",
    es_exact: "Quiero ir a Osaka." }, pending: null } });

const indexHtml = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const checks = {
  abilityLocalNoAi: abilityAiCalls === 0 && abilityTurn.source === "local-language" &&
    abilityTurn.es === "Sí, sé hablar japonés." &&
    /tutor de japonés/.test(abilityTurn.explanation_es) &&
    !/Es cierto|Respuesta offline|bad-reply/.test(abilityTurn.es + abilityTurn.explanation_es),
  aiSalvageMalformed: salvagedAi?.es === "Sí, sé hablar japonés." && salvagedAi.alignment.ok,
  noOfflineBanner: !/Respuesta offline \(la IA gratuita/.test(indexHtml),
  pointsLocalNoAi: pointsAiCalls === 0 && pointsTurn.source === "local-points" &&
    pointsTurn.es === "Te explicaré cómo conseguir más puntos." &&
    /40 XP/.test(pointsTurn.explanation_es) && /15 XP/.test(pointsTurn.explanation_es) &&
    /quiz suma 10 XP/.test(pointsTurn.explanation_es) &&
    !/\*\*/.test(pointsTurn.es + pointsTurn.explanation_es),
  markdownStripped: !/\*\*/.test(parseAiTurn(
    '{"ja_simple":"はい","kana_hiragana":"はい","es_exact":"Sí.","explanation_es":"**Corrección:** bien","correction_es":"**ojo**"}')
    .explanation_es),
  misalignedAiRejected: misalignedAi === null && plainAi === null,
  screenshotAligned: screenshot.ja === "明日、出かけるために何をしなければなりませんか" &&
    screenshot.kana === "あした、でかけるために なにを しなければ なりませんか" &&
    screenshot.es === "¿Qué tenemos que hacer mañana para poder salir?" &&
    screenshot.spoken_ja === screenshot.ja && screenshot.alignment.ok &&
    !/debate de la mañana/.test(screenshot.es + screenshot.explanation_es),
  levelLocalNoAi: aiCalls === 0 && levelTurn.source === "local-level" &&
    levelTurn.es === "Vamos a comprobar tu nivel." &&
    /nivel estimado/.test(levelTurn.explanation_es),
  freeAiMultiRoute: recovered.ok === true && routeIdx === 3,
  fluid: report.ok,
  voiceNeverSpanish: pickJapaneseVoice([{name:"Español",lang:"es-ES",voiceURI:"es"}]) === null,
  naturalSpeech: !/に ほん/.test(naturalJapaneseSpeech("に ほんごを おしえています")),
  translation: !!dictionaryTranslate("gracias", {from:"es",to:"ja",phrases}),
  distinctAvatars: new Set(Object.values(AVATAR_MODELS)).size === 3,
  visemesMove: VISEME_SHAPES.a[0] > VISEME_SHAPES.rest[0] * 3,
  reuseAdapters: Object.keys(REUSE_ADAPTERS).length === 3,
  irrelevantSearchRejected: !/Buenos Aires/.test(rejected.es + rejected.explanation_es) &&
    rejected.source !== "wikipedia",
  relevantSearchAccepted: accepted.es === "Lo he investigado." &&
    /París/.test(accepted.explanation_es) && accepted.source === "wikipedia" &&
    accepted.alignment.ok,
  adversarial: report.adversarial?.ok === true,
  semantic: report.semantic?.ok === true,
  alignmentComplete: report.alignmentRate === 1 && report.fallbackSafe === 0,
  aiAlignmentBenchmark: report.aiAlignment?.ok === true,
  hedgedFreeRoutes: hedgedResult.ok === true && hedgeMsElapsed < 2000,
  rateLimitCooldown: cooledResult.ok === true &&
    !cooldownCalls.some(u => /model=openai(&|$)/.test(u) && !/openai-fast/.test(u)),
  contextPrompt: /tema anterior del alumno: quiero ir a Osaka/.test(ctxMessages[0].content) &&
    ctxMessages.filter(m => m.role === "user" && m.content.includes("¿y mañana?")).length === 1 &&
    /<<<ALUMNO>>>/.test(ctxMessages.at(-1).content),
};
const out = { ok: Object.values(checks).every(Boolean), checks, report, adapters: REUSE_ADAPTERS };
fs.mkdirSync(new URL("../e2e-artifacts/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../e2e-artifacts/quality.json", import.meta.url),
  JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ok: out.ok, checks, turns: report.turns,
  topics: report.topics, passRate: report.passRate,
  fallbackRate: report.fallbackRate, uniqueJapaneseRate: report.uniqueJapaneseRate,
  failures: report.failures, adversarial: report.adversarial,
  semantic: report.semantic, alignmentRate: report.alignmentRate,
  fallbackSafe: report.fallbackSafe, aiAlignment: report.aiAlignment }, null, 2));
process.exit(out.ok ? 0 : 1);
