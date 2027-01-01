// Approval-cycle benchmark: fluid interaction, not three canned phrases.
// A release fails here before a human ever has to test it.
import { validateAlignment } from "./alignment.js?v=20270101-live15";
import { parseAiTurn } from "./ai.js?v=20270101-live15";
export const QUALITY_THRESHOLDS = Object.freeze({
  minTurns: 60, minTopics: 12, minPassRate: 0.95, maxFallbackRate: 0.05,
  minUniqueJapaneseRate: 0.75, maxConsecutiveRepeats: 0,
  minAlignmentRate: 1, maxFallbackSafe: 0,
});
const C = (topic, input, expect) => ({ topic, input, expect });
export const FLUID_BENCHMARK = [
 C("saludos","hola",/Hola/),C("identidad","¿quién eres?",/Yuki/),C("saludos","¿qué tal?",/Estoy bien/),
 C("memoria","me llamo Alberto",/Alberto/),C("memoria","¿cómo me llamo?",/Te llamas Alberto/),
 C("identidad","¿de dónde eres?",/Kioto/),C("tiempo","¿qué hora es?",/14:00/),C("tiempo","¿qué día es hoy?",/viernes/),
 C("clima","¿qué día va a hacer hoy?",/てんき|tiempo/),C("charla","¿qué haces?",/enseñándote/),
 C("charla","¿dónde estás?",/llamada/),C("comida","quiero comer sushi",/たべたい/),
 C("gustos","me gusta el café",/コーヒー|cafe/),C("pasado","ayer fui a la playa",/いきました/),
 C("viaje","mañana quiero viajar a Osaka",/Osaka|osaka/),C("vocabulario","¿cómo se dice tren en japonés?",/でんしゃ/),
 C("vocabulario","¿cómo se dice gracias en japonés?",/ありがとう/),C("leccion","explícame algo",/Mini-lección/),
 C("leccion","enséñame algo nuevo",/Mini-lección/),C("leccion","quiero aprender",/Mini-lección/),
 C("humor","cuéntame un chiste",/にゃん|shinkansen|atún|gato/),C("salud","me duele la espalda",/せなか/),
 C("comida","tengo hambre",/おなか/),C("salud","estoy cansado",/つかれました/),
 C("compras","¿cuánto cuesta?",/いくら/),C("viaje","¿dónde está la estación?",/えき/),
 C("viaje","¿dónde está el baño?",/トイレ/),C("ayuda","necesito ayuda",/te ayudo/),
 C("ayuda","no entiendo",/Sin problema/),C("ayuda","más despacio",/despacio/),
 C("vocabulario","vocabulario de comida",/Vocabulario de comida/),C("trabajo","vocabulario de tecnologia",/Vocabulario/),
 C("gramatica","explícame el pasado",/ました/),C("opinion","¿qué opinas de la inteligencia artificial?",/IA|人工知能/),
 C("opinion","hoy he pensado en agujeros negros y café",/universo|agujeros/),
 C("gustos","me gusta viajar",/viajar/),C("trabajo","trabajo como programador",/programador/),
 C("familia","tengo dos hijos",/むすこ|hijo/),C("familia","mi mujer es japonesa",/japonesa|にほんじん/),
 C("viaje","quiero ir a Disney",/いきたい/),C("clima","hace frío hoy",/さむい/),
 C("compras","quiero comprar una chaqueta",/かいたい/),C("ayuda","¿puedes ayudarme?",/te ayudo/),
 C("charla","quiero practicar conversación",/conversación libre/),C("cultura","háblame de Kioto",/Kioto/),
 C("cultura","cuéntame algo de Japón",/cerezos|hanami|Japón/),C("viaje","quiero reservar un hotel",/ホテル/),
 C("comida","quiero pedir ramen",/ラーメン/),C("charla","¿qué quieres hacer?",/practicamos/),
 C("charla","gracias",/Gracias|どういたしまして/),C("saludos","hasta luego",/Adiós/),
 C("japones","すしを好きです",/すき/),C("japones","こんにちは",/Hola/),C("japones","ありがとうございます",/De nada/),
 C("japones","駅はどこですか",/estación/),C("japones","今日は寒いです",/frío/),C("japones","日本語を勉強しています",/japonés/),
 C("leccion","explícame algo",/Mini-lección/),C("leccion","explícame algo",/Mini-lección/),
 C("correccion","すしを好きです",/すき/),C("memoria","¿cómo me llamo?",/Alberto/),
];
// Semantic alignment regression (owner screenshot live11): the Spanish
// shown must be the exact translation of the Japanese sentence, with
// natural kanji + hiragana reading; detail only in the explanation.
const S = (input, ja, kana, es, explanation) => ({ input, ja, kana, es, explanation });
export const SEMANTIC_BENCHMARK = [
 S("qué vamos a tener que hacer mañana para poder salir",
   "明日、出かけるために何をしなければなりませんか",
   "あした、でかけるために なにを しなければ なりませんか",
   "¿Qué tenemos que hacer mañana para poder salir?", /ropa|llaves|cartera/),
 S("¿dónde está la estación?", "すみません、駅はどこですか",
   "すみません、えきは どこですか", "Perdona, ¿dónde está la estación?", /preguntarlo/),
 S("¿qué hora es?", "今は14時です", "いまは じゅうよじです",
   "Son las 14:00.", /dispositivo/),
 S("¿qué día es hoy?", "今日は金曜日です", "きょうは きんようびです",
   "Hoy es viernes.", /Hoy es/),
 S("¿cómo consigo más puntos?", "ポイントの増やし方を説明します",
   "ぽいんとの ふやしかたを せつめいします",
   "Te explicaré cómo conseguir más puntos.", /15 XP/),
 S("¿cuál es mi nivel de japonés?", "レベルを調べましょう",
   "れべるを しらべましょう", "Vamos a comprobar tu nivel.", /nivel estimado/),
 S("sabes hablar en japonés", "はい、日本語が話せます",
   "はい、にほんごが はなせます", "Sí, sé hablar japonés.", /tutor de japonés|kanji e hiragana/),
 S("quiero comer sushi", "寿司が食べたいです", "すしが たべたいです",
   "Quiero comer sushi.", /sushi|すし/),
];
export function runSemanticBenchmark(makeCoach) {
  const rows = SEMANTIC_BENCHMARK.map(c => {
    const r = makeCoach().answer(c.input);
    const pass = r.ja === c.ja && r.kana === c.kana && r.es === c.es &&
      r.es_exact === c.es && r.spoken_ja === c.ja &&
      c.explanation.test(r.explanation_es || "") &&
      r.alignment?.ok && r.alignment.method !== "fallback-safe" &&
      validateAlignment(r).ok && !/debate de la mañana/.test(r.es + r.explanation_es);
    return { ...c, got: { ja: r.ja, kana: r.kana, es: r.es,
      explanation_es: r.explanation_es, alignment: r.alignment }, pass };
  });
  return { turns: rows.length, passed: rows.filter(r => r.pass).length,
    ok: rows.every(r => r.pass),
    failures: rows.filter(r => !r.pass).map(({ input, ja, kana, es, got }) =>
      ({ input, expected: { ja, kana, es }, got })) };
}
const alignedOk = r => !!r.alignment?.ok && r.alignment.method !== "fallback-safe" &&
  validateAlignment(r).ok && r.es === r.es_exact && !!r.spoken_ja &&
  !/[一-龯ァ-ヶ]/.test(r.kana || "");
const GENERIC = /Pregunta difícil|難しい質問|なるほど、面白いですね|Cuéntame un detalle más y te ayudo|bad-reply|IA no disponible|Respuesta offline|offline-fallback|\*\*/;
// Adversarial multi-turn sequences: context, ellipsis, correction, topic
// switch, ambiguity and no-invention. Each sequence runs on a fresh coach.
const A = (name, turns) => ({ name, turns });
export const ADVERSARIAL_BENCHMARK = [
 A("followup-why",[["quiero comer sushi",/たべたい/],["¿y eso por qué?",/sushi|Seguimos/],["cuéntame más",/sushi|ampliar/]]),
 A("correction",[["háblame de Kioto",/Kioto/],["no, me refería a Osaka",/Osaka/],["¿y en japonés?",/そっち|Osaka/]]),
 A("ambiguous",[["¿dónde está eso?",/refieres|exactamente/,/Buenos Aires|Wikipedia/]]),
 A("recall",[["me gusta el café",/コーヒー|cafe/],["¿de qué estábamos hablando?",/café/]]),
 A("yes-no-pending",[["¿qué tal?",/Estoy bien/],["no",/Qué te pasa/]]),
 A("topic-switch",[["quiero comer sushi",/たべたい/],["cambiando de tema, ¿qué hora es?",/14:00/]]),
 A("unknown-honest",[["¿cuál es la capital de Francia?",/no quiero inventarme/,/París|Buenos Aires|Wikipedia/]]),
 A("repeat-unknown",[["¿qué es la materia oscura?",/inventarme|Cuéntame/],["¿qué es la energía oscura?",/inventarme|Cuéntame/]]),
 A("memory-chain",[["me llamo Alberto",/Alberto/],["mi mujer es japonesa",/japonesa/],["¿cómo me llamo?",/Alberto/],["¿y tú?",/Volviendo|bien/]]),
 A("weather-followup",[["¿qué día va a hacer hoy?",/てんき|tiempo/],["sí",/ventana|sol|lluvia/]]),
 A("level-question",[["¿cuál es mi nivel de japonés?",/nivel estimado|A0|N5/,/inventarme|IA no disponible|bad-reply/],
   ["sí",/Mini-evaluación 1\/3/],["すしがたべたいです",/Correcto|2\/3/],
   ["きょうはさむいです",/Correcto|3\/3/],["えきはどこですか",/3\/3|Nivel estimado/]]),
 A("level-variants",[["qué nivel tengo",/nivel estimado/],["evalúa mi japonés",/estimación|Mini-evaluación/]]),
 A("language-ability",[["sabes hablar en japonés",/sé hablar japonés|tutor de japonés/,/Es cierto|Respuesta offline|bad-reply/],
   ["demuéstralo",/hablemos en japonés|repite/],["¿y en español?",/explico en español|entiendo en español/],
   ["¿qué idiomas hablas?",/japonés y español/]]),
 A("language-variants",[["¿hablas japonés?",/sé hablar japonés/],
   ["¿entiendes español?",/entiendo español/],["háblame en japonés",/[Hh]ablemos en japonés/],
   ["no sé hablar japonés",/No pasa nada|practiquemos/]]),
 A("points-question",[["¿cómo consigo más puntos?",/2 XP.*15 XP|15 XP/,/\*\*|inventarme|aprendiendo a medir|superpoderes/],
   ["¿cuántos XP tengo?",/XP en tu perfil/,/\*\*/],["¿para qué sirven los puntos?",/Así se ganan|suma 2 XP/,/\*\*/]]),
 A("ellipsis-time-place",[["quiero ir a Osaka mañana",/大阪に行きたい|Quiero ir a Osaka/],
   ["¿y pasado mañana?",/明後日は|pasado mañana|Seguimos/],
   ["¿y en tren?",/電車は|tren/],["¿cuánto cuesta eso?",/それはいくら|precio/]]),
 A("ellipsis-food",[["me gusta el café",/コーヒー|cafe/],["¿y el té?",/お茶は|té/,/Entendido: y el té, no/],
   ["a mí también",/私もです|Yo también/],["¿por qué?",/té|Seguimos/]]),
 A("ellipsis-questions",[["ayer fui a la playa",/海辺|playa/],["¿con quién?",/誰と|Con quién/],
   ["¿y mañana?",/明日は|Seguimos/]]),
 A("ellipsis-family",[["mi mujer es japonesa",/japonesa/],["¿y tus hijos?",/子供たちは|niños/]]),
 A("ellipsis-shopping",[["quiero comprar una chaqueta",/ジャケット|chaqueta/,/買痛い/],
   ["¿de qué color?",/何色|color/],["esa no, la otra",/別の|otra/]]),
 A("ellipsis-weather-place",[["hace frío hoy",/寒い|frío/],["¿y mañana?",/明日は|Seguimos/],
   ["¿y en Osaka?",/大阪は|Osaka/]]),
 A("ellipsis-work",[["trabajo como programador",/programador/],["¿desde cuándo?",/いつから|Desde cuándo/],
   ["¿te gusta?",/好きですか|te gusta/]]),
 A("bare-yes-no",[["no, eso no",/分かりました|eso no/],["sí",/はい|entendido/],["vale",/よかった|Perfecto/]]),
 A("opinion-followup",[["¿qué opinas de la inteligencia artificial?",/人工知能|IA/],
   ["¿por qué piensas eso?",/なぜ|inteligencia artificial|porque/i]]),
];
export function runAdversarialBenchmark(makeCoach) {
  const rows = [];
  for (const seq of ADVERSARIAL_BENCHMARK) {
    const coach = makeCoach();
    for (const [input, expect, forbid] of seq.turns) {
      const r = coach.answer(input);
      const text = `${r.explanation_es || ""} ${r.es} ${r.ja} ${r.kana}`;
      rows.push({ sequence: seq.name, input, ja: r.ja, kana: r.kana, es: r.es,
        explanation_es: r.explanation_es, spoken_ja: r.spoken_ja,
        alignment: r.alignment,
        pass: expect.test(text) && alignedOk(r) && !/\*\*/.test(text) &&
          !(forbid && forbid.test(text)) &&
          !/Buenos Aires|Milicias creadas/.test(text) });
    }
  }
  // Consecutive unknowns must not repeat the same Japanese line.
  const seq = rows.filter(r => r.sequence === "repeat-unknown");
  if (seq.length === 2 && seq[0].ja === seq[1].ja) seq[1].pass = false;
  return { turns: rows.length, passed: rows.filter(r=>r.pass).length,
    ok: rows.every(r=>r.pass),
    alignmentRate: rows.filter(r => r.alignment?.ok).length / rows.length,
    fallbackSafe: rows.filter(r => r.alignment?.method === "fallback-safe").length,
    failures: rows.filter(r=>!r.pass).map(({sequence,input,ja,kana,es,explanation_es,alignment}) =>
      ({sequence,input,ja,kana,es,explanation_es:(explanation_es||"").slice(0,160),alignment})) };
}

// Adversarial AI triplet corpus: free gateways return plausible-looking
// JSON whose three lines describe different sentences. Every reject case
// must be refused (next route / offline fallback), every accept case kept.
const AI_CASES = [
  ["accept-sushi", { ja_simple:"寿司が食べたいです", kana_hiragana:"すしが たべたいです",
    es_exact:"Quiero comer sushi.", explanation_es:"A mí también." }, true],
  ["accept-station", { ja_simple:"駅はどこですか", kana_hiragana:"えきは どこですか",
    es_exact:"¿Dónde está la estación?", explanation_es:"Por allí." }, true],
  ["accept-rain", { ja_simple:"明日は雨です", kana_hiragana:"あしたは あめです",
    es_exact:"Mañana lloverá.", explanation_es:"Lleva paraguas." }, true],
  ["accept-teacher", { ja_simple:"私は日本語の先生です", kana_hiragana:"わたしは にほんごの せんせいです",
    es_exact:"Soy profesora de japonés.", explanation_es:"Encantada." }, true],
  ["reject-kana-other-sentence", { ja_simple:"寿司が食べたいです", kana_hiragana:"ねこが ねたいです",
    es_exact:"Quiero comer sushi.", explanation_es:"x" }, false],
  ["reject-es-other-verb", { ja_simple:"寿司が食べたいです", kana_hiragana:"すしが たべたいです",
    es_exact:"Quiero dormir mucho.", explanation_es:"x" }, false],
  ["reject-es-other-place", { ja_simple:"駅はどこですか", kana_hiragana:"えきは どこですか",
    es_exact:"¿Dónde está el aeropuerto?", explanation_es:"x" }, false],
  ["reject-es-antonym-weather", { ja_simple:"明日は雨です", kana_hiragana:"あしたは あめです",
    es_exact:"Mañana hará sol.", explanation_es:"x" }, false],
  ["reject-kana-other-person", { ja_simple:"私は学生です", kana_hiragana:"わたしは せんせいです",
    es_exact:"Soy estudiante.", explanation_es:"x" }, false],
  ["reject-legacy-long-es", { ja:"調べたいですね", kana:"しらべたいですね",
    es:"Ah, este es el debate de la mañana. Prepara la mochila y dime a qué hora salimos." }, false],
  ["reject-plain-text", "Claro, mañana salimos temprano.", false],
  ["reject-markdown-only", "**Palabra del día:** もらえます", false],
  ["reject-question-mismatch", { ja_simple:"駅はどこですか", kana_hiragana:"えきは どこですか",
    es_exact:"La estación está allí.", explanation_es:"x" }, false],
  ["reject-negation-mismatch", { ja_simple:"日本語が分かりません", kana_hiragana:"にほんごが わかりません",
    es_exact:"Entiendo japonés.", explanation_es:"x" }, false],
  ["reject-number-mismatch", { ja_simple:"今は3時です", kana_hiragana:"いまは さんじです",
    es_exact:"Son las 5.", explanation_es:"x" }, false],
  ["accept-salvage-single-quotes",
    "{ja_simple: 'はい、日本語が話せます', kana_hiragana: 'はい、にほんごが はなせます', es_exact: 'Sí, sé hablar japonés.', explanation_es: 'Claro.'}", true],
];
export function runAiAlignmentBenchmark() {
  const rows = AI_CASES.map(([name, input, shouldAccept]) => {
    const turn = parseAiTurn(typeof input === "string" ? input : JSON.stringify(input));
    return { name, shouldAccept, accepted: !!turn,
      pass: !!turn === shouldAccept && (!turn || validateAlignment(turn, { strict: true }).ok) };
  });
  const repeat = parseAiTurn(JSON.stringify(AI_CASES[0][1]),
    { previousJa: "寿司が食べたいです" });
  rows.push({ name: "reject-repeat-previous", shouldAccept: false,
    accepted: !!repeat, pass: repeat === null });
  return { turns: rows.length, passed: rows.filter(r => r.pass).length,
    ok: rows.every(r => r.pass), failures: rows.filter(r => !r.pass) };
}

export function runFluidBenchmark(coach, makeCoach = null) {
  const rows = FLUID_BENCHMARK.map(c => {
    const r = coach.answer(c.input);
    const generic = GENERIC.test((r.explanation_es || "") + r.ja) || r.source === "fallback";
    return { ...c, ja: r.ja, kana: r.kana, es: r.es,
      explanation_es: r.explanation_es, spoken_ja: r.spoken_ja,
      alignment: r.alignment, source: r.source || "coach",
      correction: r.correction_es || null,
      pass: c.expect.test((r.explanation_es || "") + " " + r.es + " " + r.ja + " " + r.kana) &&
        !generic && r.answered !== false && alignedOk(r) };
  });
  const uniqueJa = new Set(rows.map(r => r.ja)).size;
  let repeats = 0;
  for (let i = 1; i < rows.length; i++) if (rows[i].ja === rows[i-1].ja) repeats++;
  const report = { turns: rows.length, topics: new Set(rows.map(r => r.topic)).size,
    passed: rows.filter(r => r.pass).length,
    passRate: rows.filter(r => r.pass).length / rows.length,
    fallbackRate: rows.filter(r => r.source === "fallback").length / rows.length,
    uniqueJapaneseRate: uniqueJa / rows.length, consecutiveRepeats: repeats,
    corrections: rows.filter(r => r.correction).length,
    alignmentRate: rows.filter(r => r.alignment?.ok).length / rows.length,
    fallbackSafe: rows.filter(r => r.alignment?.method === "fallback-safe").length,
    failures: rows.filter(r => !r.pass).map(({topic,input,ja,kana,es,explanation_es,alignment,source}) =>
      ({topic,input,ja,kana,es,explanation_es:(explanation_es||"").slice(0,160),alignment,source})) };
  const t = QUALITY_THRESHOLDS;
  if (makeCoach) { report.adversarial = runAdversarialBenchmark(makeCoach);
    report.semantic = runSemanticBenchmark(makeCoach);
    report.aiAlignment = runAiAlignmentBenchmark(); }
  report.ok = (!report.aiAlignment || report.aiAlignment.ok) &&
    (!report.adversarial || report.adversarial.ok) &&
    (!report.semantic || report.semantic.ok) &&
    report.alignmentRate >= t.minAlignmentRate &&
    report.fallbackSafe <= t.maxFallbackSafe &&
    report.turns >= t.minTurns && report.topics >= t.minTopics &&
    report.passRate >= t.minPassRate && report.fallbackRate <= t.maxFallbackRate &&
    report.uniqueJapaneseRate >= t.minUniqueJapaneseRate &&
    report.consecutiveRepeats <= t.maxConsecutiveRepeats && report.corrections >= 1;
  return report;
}
export const REUSE_ADAPTERS = Object.freeze({
  avatar: { name: "TalkingHead", licence: "MIT", mode: "optional-adapter",
    fallback: "bundled Three.js GLB tutors with kana visemes and gestures" },
  listening: { name: "Whisper", licence: "MIT", mode: "optional-local-endpoint",
    fallback: "Web Speech ES/JA with n-best alternatives" },
  voice: { name: "Kokoro", licence: "Apache-2.0", mode: "optional-local-endpoint",
    fallback: "ranked native Japanese browser voice, never Spanish for Japanese" },
});
