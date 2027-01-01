// Approval-cycle benchmark: fluid interaction, not three canned phrases.
// A release fails here before a human ever has to test it.
export const QUALITY_THRESHOLDS = Object.freeze({
  minTurns: 60, minTopics: 12, minPassRate: 0.95, maxFallbackRate: 0.05,
  minUniqueJapaneseRate: 0.75, maxConsecutiveRepeats: 0,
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
const GENERIC = /Pregunta difícil|難しい質問|なるほど、面白いですね|Cuéntame un detalle más y te ayudo/;
export function runFluidBenchmark(coach) {
  const rows = FLUID_BENCHMARK.map(c => {
    const r = coach.answer(c.input);
    const generic = GENERIC.test(r.es + r.ja) || r.source === "fallback";
    return { ...c, ja: r.ja, es: r.es, source: r.source || "coach",
      correction: r.correction_es || null,
      pass: c.expect.test(r.es + " " + r.ja + " " + r.kana) && !generic && r.answered !== false };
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
    failures: rows.filter(r => !r.pass).map(({topic,input,ja,es,source}) =>
      ({topic,input,ja,es:es.slice(0,160),source})) };
  const t = QUALITY_THRESHOLDS;
  report.ok = report.turns >= t.minTurns && report.topics >= t.minTopics &&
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
