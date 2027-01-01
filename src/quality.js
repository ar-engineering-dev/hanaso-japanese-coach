// Approval-cycle benchmark: fluid interaction, not three canned phrases.
// A release fails here before a human ever has to test it.
import { validateAlignment } from "./alignment.js?v=20270101-live14";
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
 S("quiero comer sushi", "寿司が食べたいです", "すしを たべたいです",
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
    report.semantic = runSemanticBenchmark(makeCoach); }
  report.ok = (!report.adversarial || report.adversarial.ok) &&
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
