// Adaptive free-conversation helpers: level estimate, gentle correction,
// complex-word focus, questions and jokes. Pure/offline and deterministic.
export const levelLabel = score => score >= 70 ? "B1 · 中級" : score >= 45 ? "A2 · 初中級"
  : score >= 22 ? "A1 · 初級" : "A0 · 入門";
export function estimateLevel(text, previous = 10, score = null) {
  const t = String(text || "");
  const ja = (t.match(/[\u3040-\u30ff\u3400-\u9fff]/g) || []).length;
  const kanji = (t.match(/[\u3400-\u9fff]/g) || []).length;
  const words = t.trim().split(/\s+/).filter(Boolean).length;
  let signal = Math.min(55, ja * 1.4 + kanji * 2 + words * 1.2);
  if (/けど|から|ので|たい|ている|ました|でしょう|と思います/.test(t)) signal += 18;
  if (score != null) signal = signal * .6 + score * 45;
  return Math.round(Math.min(100, Math.max(0, previous * .78 + signal * .22)));
}
const RULES = [
  [/こんにちわ/, "こんにちは", "Se escribe こんにちは (konnichiwa), con は aunque suena «wa»."],
  [/ありがと(?!う)/, "ありがとう", "Completa: ありがとう (arigatō)."],
  [/([^\s]+)を好きです/, "$1が好きです", "Con 好き se usa が, no を: …が好きです."],
  [/\bwatashi ha\b/i, "watashi wa", "La partícula は se pronuncia «wa»: watashi wa."],
  [/\byo wa\b/i, "watashi wa", "Mezcla bonita, pero «yo» es 私 (watashi): watashi wa…"],
  [/\bsoy ([a-záéíóúñ]+) desu\b/i, "watashi wa $1 desu", "En japonés: watashi wa … desu."],
  [/\bgenki desu ka\b.*\bhai genki\b/i, "hai, genki desu", "Respuesta completa: はい、元気です."],
];
export function detectCorrection(text) {
  const t = String(text || "");
  for (const [re, right, es] of RULES) if (re.test(t))
    return { key: right.toLowerCase(), wrong: t.slice(0, 120),
      right: t.replace(re, right), es };
  return null;
}
export const COMPLEX = {
  "経験": ["けいけん", "experiencia"], "環境": ["かんきょう", "entorno"],
  "仕事": ["しごと", "trabajo"], "勉強": ["べんきょう", "estudio"],
  "家族": ["かぞく", "familia"], "旅行": ["りょこう", "viaje"],
  "天気": ["てんき", "tiempo/clima"], "気持ち": ["きもち", "sentimiento"],
  "質問": ["しつもん", "pregunta"], "練習": ["れんしゅう", "práctica"],
  "日本語": ["にほんご", "japonés"], "先生": ["せんせい", "profesor/a"],
  "会社": ["かいしゃ", "empresa"], "電車": ["でんしゃ", "tren"],
  "駅": ["えき", "estación"], "趣味": ["しゅみ", "afición"],
  "健康": ["けんこう", "salud"], "将来": ["しょうらい", "futuro"],
  "難しい": ["むずかしい", "difícil"], "楽しい": ["たのしい", "divertido"],
  "好き": ["すき", "gustar"], "嬉しい": ["うれしい", "contento/a"], "頑張って": ["がんばって", "ánimo/esfuérzate"],
};
export function focusWords(ja = "", kana = "") {
  const found = Object.entries(COMPLEX)
    .filter(([w]) => String(ja).includes(w))
    .map(([w, [k, es]]) => ({ ja: w, kana: k, es }));
  if (found.length) return found.slice(0, 3);
  const long = String(ja).match(/[\u3400-\u9fff]{2,}|[\u30a0-\u30ff]{4,}/g) || [];
  return [...new Set(long)].slice(0, 2).map(w => ({ ja: w, kana: kana || w, es: "palabra clave" }));
}
const QUESTIONS = [
  "¿Y tú qué opinas?", "¿Qué pasó después?", "¿Por qué te gusta eso?",
  "¿Lo harías otra vez?", "¿Qué es lo más divertido de eso?",
  "Cuéntame un detalle más, anda.", "¿Y mañana qué planes tienes?",
];
const JOKES = [
  "Mini-broma: mi japonés es tan bueno que hasta el sushi me pide subtítulos. 🍣",
  "Mini-broma: hoy mi cerebro hizo 勉強… y luego pidió vacaciones. 😄",
  "Mini-broma: si digo すみません tres veces, ¿me dan descuento en errores? 😄",
];
export function engage(es, turn = 0) {
  let out = String(es || "");
  if (turn > 0 && turn % 5 === 0) out += " " + JOKES[Math.floor(turn / 5) % JOKES.length];
  if (!/[?？]\s*$/.test(out) && turn % 2 === 0)
    out += " " + QUESTIONS[turn % QUESTIONS.length];
  return out;
}
