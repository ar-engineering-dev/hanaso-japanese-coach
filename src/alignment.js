// Semantic alignment contract for every tutor turn.
//
// The three caption lines are ONE sentence, never three different texts:
//   ja             simple Japanese in natural orthography (kanji where a
//                  native writer would use it, kana where kana is natural)
//   kana           the full hiragana reading of exactly that sentence
//   es / es_exact  the exact Spanish translation of exactly that sentence
// Anything else the tutor wants to say (answer detail, lesson, joke,
// follow-up question) belongs in explanation_es and is labelled as such.
// spoken_ja is the simple Japanese sentence the voice reads aloud.
//
// Deterministic turns are aligned from a curated registry / templates, so
// the Spanish is known, not guessed. AI turns must supply the aligned
// triplet explicitly and pass validateAlignment(); an old-style reply whose
// Spanish is a long explanation next to a short Japanese header is rejected
// (owner regression, live11 screenshot: 調べたいですね next to a long
// unrelated Spanish paragraph about tomorrow morning).
import { PHRASEBOOK, TOPICS } from "./conversation.js?v=20270101-live14";
import { WORD_INDEX, VERB_INDEX, japaneseNumber } from "./knowledge.js?v=20270101-live14";

export const stripMarkdown = s => String(s || "")
  .replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1")
  .replace(/(^|\s)\*([^\s*][^*]*)\*/g, "$1$2")
  .replace(/^#{1,6}\s+/gm, "").replace(/`([^`]+)`/g, "$1").trim();

const normJa = s => String(s || "").replace(/[\s　]/g, "")
  .replace(/[!！]/g, "！").replace(/[?？]/g, "？").replace(/[。.]$/, "").trim();
const normKana = s => normJa(toHiragana(s));
export function toHiragana(s = "") {
  return String(s)
    .replace(/\bYuki\b/g, "ゆき").replace(/\bRen\b/g, "れん")
    .replace(/\bAoi\b/g, "あおい").replace(/\bAlberto\b/g, "あるべると")
    .replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/\s+/g, " ").trim();
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const sentenceEs = (es, ja = "") => {
  let out = stripMarkdown(es).replace(/\s+/g, " ").trim();
  if (!out) return out;
  const question = /か[？?]?$|？$/.test(String(ja).trim()) ||
    (/^(¿|qué |cuál |cuánto |cuándo |dónde |cómo |quién )/i.test(out) &&
     !/^qué (bien|bueno|bonito|rico)/i.test(out));
  if (question && !out.includes("?")) out = `¿${out.replace(/[。.]$/, "")}?`;
  if (!/[.!?…]$/.test(out)) out += question ? "" : ".";
  return cap(out);
};

// Natural orthography: kanji where a native writer uses it. Whole-phrase
// replacements first, then bounded word replacements (never inside a word).
const PHRASE_ORTHOGRAPHY = [
  ["すしをたべたいです", "寿司が食べたいです"], ["すしがたべたいです", "寿司が食べたいです"],
  ["すしを好きです", "寿司が好きです"], ["すしが好きです", "寿司が好きです"],
  ["せなかが痛いです", "背中が痛いです"], ["せなかがいたいです", "背中が痛いです"],
  ["えきはどこですか", "駅はどこですか"], ["すみません、えきはどこですか", "すみません、駅はどこですか"],
  ["くうこうはどこですか", "空港はどこですか"], ["やっきょくはどこですか", "薬局はどこですか"],
  ["にほんごを教えています", "日本語を教えています"], ["にほんごを勉強しています", "日本語を勉強しています"],
  ["にほんごを練習しましょう", "日本語を練習しましょう"],
  ["きょうの天気はどうですか", "今日の天気はどうですか"], ["きょうの天気です", "今日の天気です"],
  ["きょうは何曜日ですか", "今日は何曜日ですか"], ["きょうは寒いです", "今日は寒いです"],
  ["あした旅行するんですね", "明日旅行するんですね"],
  ["きのううみべに行きました", "昨日海辺に行きました"],
  ["かいわを練習しましょう", "会話を練習しましょう"],
  ["いっしょに練習しましょう", "一緒に練習しましょう"],
  ["ホテルをよやくしたいです", "ホテルを予約したいです"],
  ["ジャケットをかいたいです", "ジャケットが買いたいです"],
  ["ポイントの増やし方です", "ポイントの増やし方を説明します"],
  ["今のレベルですね", "レベルを調べましょう"],
  ["では、テストです", "テストを始めましょう"],
  ["テスト終わりです", "テストは終わりです"],
  ["comidaの言葉です", "食事の言葉を勉強しましょう"],
  ["trabajoの言葉です", "仕事の言葉を勉強しましょう"],
  ["文法です", "文法を勉強しましょう"],
  ["冗談です", "冗談を言います"], ["面白い話です", "面白い話をします"],
  ["クイズです", "クイズをしましょう"],
  ["はとがの違い", "今日は「は」と「が」を勉強しましょう"],
  ["過去形です", "今日は過去形を勉強しましょう"],
  ["ねとよ", "今日は「ね」と「よ」を勉強しましょう"],
  ["助数詞です", "今日は助数詞を勉強しましょう"],
  ["丁寧とカジュアル", "丁寧な話し方とカジュアルな話し方を勉強しましょう"],
  ["て形です", "今日は「て」形を勉強しましょう"],
  ["語順です", "今日は語順を勉強しましょう"],
  ["あげる、くれる、もらう", "今日は「あげる」「くれる」「もらう」を勉強しましょう"],
  ["たいとほしい", "今日は「たい」と「ほしい」を勉強しましょう"],
  ["できます", "今日は「できます」を勉強しましょう"],
  ["形容詞です", "今日は形容詞を勉強しましょう"],
  ["数字です", "今日は数字を勉強しましょう"],
  ["発音です", "今日は発音を勉強しましょう"],
  ["省略です", "今日は省略を勉強しましょう"],
  ["敬語です", "今日は敬語を勉強しましょう"],
  ["比較です", "今日は比較を勉強しましょう"],
  ["私はYukiです。日本語の先生です", "私はユキです。日本語の先生です"],
  ["私はRenです。日本語の先生です", "私はレンです。日本語の先生です"],
  ["私はAoiです。日本語の先生です", "私はアオイです。日本語の先生です"],
  ["こんにちは、私はYukiです", "こんにちは、私はユキです"],
  ["こんにちは、私はRenです", "こんにちは、私はレンです"],
  ["こんにちは、私はAoiです", "こんにちは、私はアオイです"],
];
const WORD_ORTHOGRAPHY = {
  "でんしゃ": "電車", "すし": "寿司", "さかな": "魚", "にく": "肉", "ごはん": "ご飯",
  "みず": "水", "おちゃ": "お茶", "ほん": "本", "がっこう": "学校", "びょういん": "病院",
  "えき": "駅", "くうこう": "空港", "やっきょく": "薬局", "まち": "町", "うみ": "海",
  "やま": "山", "かわ": "川", "いえ": "家", "へや": "部屋", "くるま": "車",
  "じてんしゃ": "自転車", "ひこうき": "飛行機", "でんわ": "電話", "かぞく": "家族",
  "ともだち": "友達", "せんせい": "先生", "がくせい": "学生", "しごと": "仕事",
  "かいしゃ": "会社", "てんき": "天気", "きょう": "今日", "あした": "明日",
  "きのう": "昨日", "いま": "今", "にほんご": "日本語", "にほん": "日本",
  "きょうと": "京都", "とうきょう": "東京", "おおさか": "大阪", "べんきょう": "勉強",
  "れんしゅう": "練習", "かいわ": "会話", "りょこう": "旅行", "よやく": "予約",
  "しつもん": "質問", "ことば": "言葉", "ぶんぽう": "文法", "かんじ": "漢字",
  "たべもの": "食べ物", "のみもの": "飲み物", "くだもの": "果物", "やさい": "野菜",
  "せなか": "背中", "あたま": "頭", "からだ": "体", "きもち": "気持ち",
  "けんこう": "健康", "しょうらい": "将来", "かんきょう": "環境", "けいけん": "経験",
  "じんこうちのう": "人工知能", "うちゅう": "宇宙", "れきし": "歴史",
  "おかね": "お金", "でんしゃ": "電車",
  "たべる": "食べる", "たべます": "食べます", "たべました": "食べました",
  "たべて": "食べて", "たべたいです": "食べたいです", "たべたい": "食べたい",
  "のむ": "飲む", "のみます": "飲みます", "いく": "行く", "いきます": "行きます",
  "いきました": "行きました", "いきたいです": "行きたいです", "いきたい": "行きたい",
  "くる": "来る", "きます": "来ます", "みる": "見る", "みます": "見ます",
  "きく": "聞く", "ききます": "聞きます", "はなす": "話す", "はなします": "話します",
  "よむ": "読む", "よみます": "読みます", "かく": "書く", "かきます": "書きます",
  "かう": "買う", "かいます": "買います", "かいたいです": "買いたいです",
  "ねる": "寝る", "ねます": "寝ます", "おきる": "起きる", "おきます": "起きます",
  "はたらく": "働く", "はたらきます": "働きます", "おしえる": "教える",
  "おしえます": "教えます", "おしえています": "教えています",
  "べんきょうする": "勉強する", "べんきょうします": "勉強します",
  "りょこうする": "旅行する", "よやくする": "予約する", "よやくしたいです": "予約したいです",
  "すむ": "住む", "すんでいます": "住んでいます", "わかる": "分かる",
  "わかります": "分かります", "おもう": "思う", "おもいます": "思います",
  "いたいです": "痛いです", "さむいです": "寒いです", "あついです": "暑いです",
  "すきです": "好きです", "だいすきです": "大好きです",
};
export function naturalJapanese(ja = "") {
  let out = stripMarkdown(ja).replace(/\s+/g, "").trim();
  for (const [from, to] of PHRASE_ORTHOGRAPHY)
    if (normJa(out) === normJa(from)) return to;
  for (const [from, to] of Object.entries(WORD_ORTHOGRAPHY)
    .sort((a, b) => b[0].length - a[0].length)) {
    const re = new RegExp(`(^|[、。！？「」はがをにへでとも])${from}(?=$|[、。！？」はがをにへでとも])`, "g");
    out = out.replace(re, `$1${to}`);
  }
  return out;
}

// Curated exact translations. Keyed by normalized Japanese and by kana, so
// a header can never drift away from its Spanish line again.
const A = (ja, kana, es) => ({ ja, kana, es });
export const EXACT_ALIGNMENTS = [
  A("こんにちは", "こんにちは", "Hola."),
  A("こんにちは！元気ですか", "こんにちは！げんきですか", "¡Hola! ¿Qué tal?"),
  A("こんにちは、私はユキです", "こんにちは、わたしは ゆきです", "Hola, soy Yuki."),
  A("こんにちは、私はレンです", "こんにちは、わたしは れんです", "Hola, soy Ren."),
  A("こんにちは、私はアオイです", "こんにちは、わたしは あおいです", "Hola, soy Aoi."),
  A("私はユキです。日本語の先生です", "わたしは ゆきです。にほんごの せんせいです", "Soy Yuki. Soy profesora de japonés."),
  A("私はレンです。日本語の先生です", "わたしは れんです。にほんごの せんせいです", "Soy Ren. Soy profesor de japonés."),
  A("私はアオイです。日本語の先生です", "わたしは あおいです。にほんごの せんせいです", "Soy Aoi. Soy profesora de japonés."),
  A("元気です、ありがとう。あなたは？", "げんきです、ありがとう。あなたは？", "Estoy bien, gracias. ¿Y tú?"),
  A("京都から来ました", "きょうとから きました", "Soy de Kioto."),
  A("今日は何曜日ですか", "きょうは なんようびですか", "¿Qué día de la semana es hoy?"),
  A("今日の天気はどうですか", "きょうの てんきは どうですか", "¿Qué tiempo hace hoy?"),
  A("今日の天気です", "きょうの てんきです", "Es el tiempo de hoy."),
  A("日本語を教えています", "にほんごを おしえています", "Estoy enseñando japonés."),
  A("ここにいます", "ここに います", "Estoy aquí."),
  A("少しお腹が空きました", "すこし おなかが すきました", "Tengo un poco de hambre."),
  A("大丈夫です。元気です", "だいじょうぶです。げんきです", "Estoy bien. Me encuentro bien."),
  A("秘密です", "ひみつです", "Es un secreto."),
  A("はい、好きです", "はい、すきです", "Sí, me gusta."),
  A("もちろん、手伝います", "もちろん、てつだいます", "Claro, te ayudo."),
  A("いくらですか", "いくらですか", "¿Cuánto cuesta?"),
  A("一緒に練習しましょう", "いっしょに れんしゅうしましょう", "Practiquemos juntos."),
  A("奥さんは日本人なんですね", "おくさんは にほんじんなんですね", "Ah, tu mujer es japonesa."),
  A("会話を練習しましょう", "かいわを れんしゅうしましょう", "Practiquemos conversación."),
  A("京都は古い町です", "きょうとは ふるい まちです", "Kioto es una ciudad antigua."),
  A("駅はあちらです", "えきは あちらです", "La estación está por allí."),
  A("寒いですね", "さむいですね", "Hace frío, ¿eh?"),
  A("日本語を練習しましょう", "にほんごを れんしゅうしましょう", "Practiquemos japonés."),
  A("もう一度お願いします", "もういちど おねがいします", "Otra vez, por favor."),
  A("まだ聞いていません", "まだ きいていません", "Todavía no me lo has dicho."),
  A("ありがとうございます", "ありがとうございます", "Muchas gracias."),
  A("ありがとう", "ありがとう", "Gracias."),
  A("どういたしまして", "どういたしまして", "De nada."),
  A("さようなら、またね", "さようなら、またね", "Adiós, hasta luego."),
  A("ポイントの増やし方を説明します", "ぽいんとの ふやしかたを せつめいします", "Te explicaré cómo conseguir más puntos."),
  A("レベルを調べましょう", "れべるを しらべましょう", "Vamos a comprobar tu nivel."),
  A("テストを始めましょう", "てすとを はじめましょう", "Empecemos la prueba."),
  A("正解です", "せいかいです", "Es correcto."),
  A("惜しいです", "おしいです", "Casi."),
  A("テストは終わりです", "てすとは おわりです", "La prueba ha terminado."),
  A("明日、出かけるために何をしなければなりませんか", "あした、でかけるために なにを しなければ なりませんか", "¿Qué tenemos que hacer mañana para poder salir?"),
  A("明日は何をしますか", "あしたは なにを しますか", "¿Qué harás mañana?"),
  A("何をしなければなりませんか", "なにを しなければ なりませんか", "¿Qué hay que hacer?"),
  A("調べたいですね", "しらべたいですね", "Me gustaría comprobarlo."),
  A("調べました", "しらべました", "Lo he investigado."),
  A("いい質問ですね", "いい しつもんですね", "Es una buena pregunta."),
  A("もう少し教えてください", "もうすこし おしえてください", "Cuéntame un poco más, por favor."),
  A("一緒に考えましょう", "いっしょに かんがえましょう", "Pensémoslo juntos."),
  A("そうなんだ", "そうなんだ", "Ah, ya veo."),
  A("たしかに", "たしかに", "Es cierto."),
  A("へえ、そうですか", "へえ、そうですか", "Anda, ¿ah, sí?"),
  A("なるほどね", "なるほどね", "Ya veo."),
  A("面白い話だね", "おもしろい はなしだね", "Es una historia interesante, ¿eh?"),
  A("もっと聞かせて", "もっと きかせて", "Cuéntame más."),
  A("あ、そっちですね", "あ、そっちですね", "Ah, te refieres a eso."),
  A("その話ですね", "その はなしですね", "Ah, ese tema."),
  A("覚えています", "おぼえています", "Me acuerdo."),
  A("まだ何も", "まだ なにも", "Todavía nada."),
  A("どれですか", "どれですか", "¿Cuál es?"),
  A("よかったです", "よかったです", "Me alegro."),
  A("大丈夫ですか", "だいじょうぶですか", "¿Estás bien?"),
  A("そうですか", "そうですか", "¿Ah, sí?"),
  A("分かりました", "わかりました", "Entendido."),
  A("私は大丈夫です", "わたしは だいじょうぶです", "Yo estoy bien."),
  A("いいですね", "いいですね", "Qué bien."),
  A("そうですか、すごいですね", "そうですか、すごいですね", "Ah, ¿sí? Eso es genial."),
  A("そうですか、いいですね", "そうですか、いいですね", "Ah, ¿sí? Qué bien."),
  A("明日旅行するんですね", "あした りょこうするんですね", "Ah, mañana vas a viajar."),
  A("お腹が空いたんですね", "おなかが すいたんですね", "Ah, tienes hambre."),
  A("喉が渇いたんですね", "のどが かわいたんですね", "Ah, tienes sed."),
  A("お疲れさまです", "おつかれさまです", "Debes de estar cansado."),
  A("眠いんですね", "ねむいんですね", "Ah, tienes sueño."),
  A("お大事に", "おだいじに", "Cuídate."),
  A("結婚しているんですね", "けっこんしているんですね", "Ah, estás casado."),
  A("日本に行ったんですね", "にほんに いったんですね", "Ah, has estado en Japón."),
  A("日本に行きたいんですね", "にほんに いきたいんですね", "Ah, quieres ir a Japón."),
  A("すごいですね", "すごいですね", "Eso es genial."),
  A("何のことですか", "なんのことですか", "¿De qué estás hablando?"),
  A("大丈夫です。ゆっくり言います", "だいじょうぶです。ゆっくり いいます", "No pasa nada. Lo diré despacio."),
  A("はい、ゆっくり話します", "はい、ゆっくり はなします", "Sí, hablaré despacio."),
  A("はい、速く話します", "はい、はやく はなします", "Sí, hablaré rápido."),
  A("一緒に日本語を練習しましょう", "いっしょに にほんごを れんしゅうしましょう", "Practiquemos japonés juntos."),
  A("その言葉はまだ知りません", "その ことばは まだ しりません", "Todavía no conozco esa palabra."),
  A("分かりません", "わかりません", "No lo sé."),
  A("食事の言葉を勉強しましょう", "しょくじの ことばを べんきょうしましょう", "Vamos a estudiar palabras de comida."),
  A("仕事の言葉を勉強しましょう", "しごとの ことばを べんきょうしましょう", "Vamos a estudiar palabras de trabajo."),
  A("文法を勉強しましょう", "ぶんぽうを べんきょうしましょう", "Vamos a estudiar gramática."),
  A("冗談を言います", "じょうだんを いいます", "Voy a contar un chiste."),
  A("面白い話をします", "おもしろい はなしを します", "Voy a contar algo interesante."),
  A("質問です", "しつもんです", "Es una pregunta."),
  A("クイズをしましょう", "くいずを しましょう", "Hagamos un quiz."),
  A("残念です", "ざんねんです", "Qué pena."),
  A("どうぞ", "どうぞ", "Adelante."),
  A("人工知能は便利です", "じんこうちのうは べんりです", "La inteligencia artificial es útil."),
  A("宇宙は広いです", "うちゅうは ひろいです", "El universo es enorme."),
  A("今日は「は」と「が」を勉強しましょう", "きょうは「は」と「が」を べんきょうしましょう", "Hoy vamos a estudiar «ha» y «ga»."),
  A("今日は過去形を勉強しましょう", "きょうは かこけいを べんきょうしましょう", "Hoy vamos a estudiar el pasado."),
  A("今日は「ね」と「よ」を勉強しましょう", "きょうは「ね」と「よ」を べんきょうしましょう", "Hoy vamos a estudiar «ne» y «yo»."),
  A("今日は助数詞を勉強しましょう", "きょうは じょすうしを べんきょうしましょう", "Hoy vamos a estudiar los contadores."),
  A("丁寧な話し方とカジュアルな話し方を勉強しましょう", "ていねいな はなしかたと かじゅあるな はなしかたを べんきょうしましょう", "Vamos a estudiar la forma cortés y la forma casual de hablar."),
  A("今日は「て」形を勉強しましょう", "きょうは「て」けいを べんきょうしましょう", "Hoy vamos a estudiar la forma «te»."),
  A("今日は語順を勉強しましょう", "きょうは ごじゅんを べんきょうしましょう", "Hoy vamos a estudiar el orden de las palabras."),
  A("今日は「あげる」「くれる」「もらう」を勉強しましょう", "きょうは「あげる」「くれる」「もらう」を べんきょうしましょう", "Hoy vamos a estudiar «ageru», «kureru» y «morau»."),
  A("今日は「たい」と「ほしい」を勉強しましょう", "きょうは「たい」と「ほしい」を べんきょうしましょう", "Hoy vamos a estudiar «tai» y «hoshii»."),
  A("今日は「できます」を勉強しましょう", "きょうは「できます」を べんきょうしましょう", "Hoy vamos a estudiar «dekimasu»."),
  A("今日は形容詞を勉強しましょう", "きょうは けいようしを べんきょうしましょう", "Hoy vamos a estudiar los adjetivos."),
  A("今日は数字を勉強しましょう", "きょうは すうじを べんきょうしましょう", "Hoy vamos a estudiar los números."),
  A("今日は発音を勉強しましょう", "きょうは はつおんを べんきょうしましょう", "Hoy vamos a estudiar la pronunciación."),
  A("今日は省略を勉強しましょう", "きょうは しょうりゃくを べんきょうしましょう", "Hoy vamos a estudiar la omisión."),
  A("今日は敬語を勉強しましょう", "きょうは けいごを べんきょうしましょう", "Hoy vamos a estudiar el lenguaje honorífico."),
  A("今日は比較を勉強しましょう", "きょうは ひかくを べんきょうしましょう", "Hoy vamos a estudiar las comparaciones."),
  A("いろいろ話せます", "いろいろ はなせます", "Podemos hablar de muchas cosas."),
  A("一、二、三、四、五、六、七、八、九、十", "いち、に、さん、し、ご、ろく、なな、はち、きゅう、じゅう", "Uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez."),
  A("赤、青、白、黒、緑、黄色", "あか、あお、しろ、くろ、みどり、きいろ", "Rojo, azul, blanco, negro, verde, amarillo."),
  A("月曜、火曜、水曜、木曜、金曜、土曜、日曜", "げつよう、かよう、すいよう、もくよう、きんよう、どよう、にちよう", "Lunes, martes, miércoles, jueves, viernes, sábado, domingo."),
  A("日本語で話しましょう", "にほんごで はなしましょう", "Hablemos en japonés."),
  A("はい、日本語が話せます", "はい、にほんごが はなせます", "Sí, sé hablar japonés."),
  A("はい、スペイン語が分かります", "はい、すぺいんごが わかります", "Sí, entiendo español."),
  A("英語は少し話せます", "えいごは すこし はなせます", "Sé hablar un poco de inglés."),
  A("日本語とスペイン語が話せます", "にほんごと すぺいんごが はなせます", "Sé hablar japonés y español."),
  A("スペイン語で説明します", "すぺいんごで せつめいします", "Te lo explico en español."),
  A("大丈夫です。一緒に練習しましょう", "だいじょうぶです。いっしょに れんしゅうしましょう", "No pasa nada. Practiquemos juntos."),
  A("すごいですね。日本語で話しましょう", "すごいですね。にほんごで はなしましょう", "Qué bien. Hablemos en japonés."),
  A("私はAIの先生です", "わたしは えーあいの せんせいです", "Soy un tutor de inteligencia artificial."),
];
const EXACT_BY_JA = new Map(EXACT_ALIGNMENTS.map(x => [normJa(x.ja), x]));
const EXACT_BY_KANA = new Map(EXACT_ALIGNMENTS.map(x => [normKana(x.kana), x]));
for (const p of PHRASEBOOK) {
  const x = A(naturalJapanese(p.ja), toHiragana(p.kana), sentenceEs(p.es, p.ja));
  if (!EXACT_BY_JA.has(normJa(x.ja))) EXACT_BY_JA.set(normJa(x.ja), x);
  if (!EXACT_BY_KANA.has(normKana(x.kana))) EXACT_BY_KANA.set(normKana(x.kana), x);
}
const TOPIC_ES = { comida: "comida", viaje: "viajes", familia: "la familia",
  trabajo: "trabajo", aficiones: "aficiones", clima: "el tiempo",
  saludos: "saludos", compras: "compras", escuela: "el estudio del japonés",
  sentimientos: "sentimientos" };
for (const [key, tp] of Object.entries(TOPICS)) {
  const x = A(naturalJapanese(tp.ja), toHiragana(tp.kana),
    `Hablemos de ${TOPIC_ES[key] || key}.`);
  EXACT_BY_JA.set(normJa(x.ja), x); EXACT_BY_KANA.set(normKana(x.kana), x);
}

const ACCENTED_ES = { cafe: "café", platano: "plátano", melon: "melón",
  sandia: "sandía", limon: "limón", melocoton: "melocotón", pina: "piña",
  azucar: "azúcar", jamon: "jamón", bano: "baño", estacion: "estación",
  telefono: "teléfono", television: "televisión", habitacion: "habitación",
  jardin: "jardín", balcon: "balcón", lampara: "lámpara", champu: "champú",
  pantalon: "pantalón", calcetin: "calcetín", boligrafo: "bolígrafo",
  arbol: "árbol", rio: "río", volcan: "volcán", pajaro: "pájaro",
  pinguino: "pingüino", delfin: "delfín", tiburon: "tiburón", arana: "araña",
  avion: "avión", camion: "camión", semaforo: "semáforo", direccion: "dirección",
  pais: "país", telefono2: "teléfono", reunion: "reunión", presentacion: "presentación",
  electronico: "electrónico", informatico: "informático", contrasena: "contraseña",
  lapiz: "lápiz", leccion: "lección", gramatica: "gramática",
  pronunciacion: "pronunciación", japones: "japonés", espanol: "español",
  ingles: "inglés", catalan: "catalán", frances: "francés", aleman: "alemán",
  chino: "chino", matematicas: "matemáticas", geografia: "geografía",
  biologia: "biología", quimica: "química", fisica: "física", musica: "música",
  pelicula: "película", futbol: "fútbol", natacion: "natación", esqui: "esquí",
  fotografia: "fotografía", jardinero: "jardinero", medico: "médico",
  corazon: "corazón", higado: "hígado", pulmon: "pulmón", estomago: "estómago",
  miercoles: "miércoles", sabado: "sábado", otono: "otoño", ano: "año",
  pequeno: "pequeño", rapido: "rápido", dificil: "difícil", facil: "fácil",
  frio: "frío", comodo: "cómodo", incomodo: "incómodo", util: "útil",
  especial: "especial", extrano: "extraño", increible: "increíble",
  maravilloso: "maravilloso", marron: "marrón", espana: "España",
  tokio: "Tokio", kioto: "Kioto", osaka: "Osaka", madrid: "Madrid",
  barcelona: "Barcelona", disney: "Disney" };
const esWord = w => ACCENTED_ES[w?.es] || w?.es || "";
const FEM_ES = new Set(["estación","ciudad","casa","escuela","farmacia","tienda","calle","playa","montaña","noche","mañana","tarde","semana","mesa","silla","puerta","ventana","habitación","cocina","comida","bebida","fruta","verdura","carne","leche","cerveza","música","película","foto","carta","pregunta","respuesta","palabra","frase","historia","familia","madre","hermana","hija","mujer","persona","gente","mano","cabeza","cara","boca","nariz","oreja","espalda","pierna","rodilla","salud","enfermedad","medicina","fiebre","tos","lluvia","nieve","nube","luna","estrella","flor","hoja","llave","bolsa","camisa","falda","chaqueta","gorra","bicicleta","moto","oficina","empresa","reunión","clase","lección","pregunta"]);
const MASC_ES = new Set(["día","mapa","problema","tema","programa","sistema","idioma","clima","sofá","café","té","pie","hotel","hospital","aeropuerto","supermercado","restaurante","parque","museo","cine","banco","mercado","puerto","puente","río","mar","lago","bosque","árbol","perro","gato","pájaro","pez","caballo","libro","cuaderno","lápiz","teléfono","ordenador","coche","tren","avión","barco","autobús","taxi","dinero","precio","billete","pasaporte","equipaje","baño","cuarto","jardín","techo","suelo","ojo","brazo","dedo","diente","cuello","hombro","estómago","corazón","padre","hermano","hijo","hombre","amigo","profesor","estudiante","trabajo","tiempo","año","mes","momento","lugar","país","pueblo","viaje","vuelo","desayuno","almuerzo","sushi","ramen","arroz","pan","queso","huevo","pescado","pollo","vino","zumo","azúcar","sal"]);
const withArticle = w => {
  const es = esWord(w);
  if (!es || /^[A-ZÁÉÍÓÚÑ]/.test(es)) return es;
  if (FEM_ES.has(es) || /(ción|sión|dad|tad|tud|ez|umbre|ie)$/.test(es) ||
      (es.endsWith("a") && !MASC_ES.has(es))) return `la ${es}`;
  return `el ${es}`;
};
// Spanish conjugation for verb templates: infinitive alone is not an exact
// translation of a conjugated Japanese sentence.
const VERB_IRREG = {
  ir:["voy","fui","iré","ve"], venir:["vengo","vine","vendré","ven"],
  ver:["veo","vi","veré","ve"], oir:["oigo","oí","oiré","oye"],
  "oír":["oigo","oí","oiré","oye"], hacer:["hago","hice","haré","haz"],
  dar:["doy","di","daré","da"], salir:["salgo","salí","saldré","sal"],
  conocer:["conozco","conocí","conoceré","conoce"],
  conducir:["conduzco","conduje","conduciré","conduce"],
  volver:["vuelvo","volví","volveré","vuelve"], dormir:["duermo","dormí","dormiré","duerme"],
  morir:["muero","morí","moriré","muere"], sentir:["siento","sentí","sentiré","siente"],
  pensar:["pienso","pensé","pensaré","piensa"], entender:["entiendo","entendí","entenderé","entiende"],
  encontrar:["encuentro","encontré","encontraré","encuentra"],
  perder:["pierdo","perdí","perderé","pierde"], jugar:["juego","jugué","jugaré","juega"],
  empezar:["empiezo","empecé","empezaré","empieza"], cerrar:["cierro","cerré","cerraré","cierra"],
  despertar:["despierto","desperté","despertaré","despierta"],
  reir:["río","reí","reiré","ríe"], "reír":["río","reí","reiré","ríe"],
  recordar:["recuerdo","recordé","recordaré","recuerda"],
  levantar:["levanto","levanté","levantaré","levanta"] };
const conjugateEs = (inf, form) => {
  const base = inf.replace(/se$/, "");
  const irr = VERB_IRREG[inf] || VERB_IRREG[base];
  const idx = { present:0, past:1, future:2, imperative:3 }[form];
  if (irr) return irr[idx];
  if (form === "future") return `${base}é`;
  if (base.endsWith("ar")) return base.slice(0,-2) + {present:"o",past:"é",imperative:"a"}[form];
  if (base.endsWith("er") || base.endsWith("ir"))
    return base.slice(0,-2) + {present:"o",past:"í",imperative:"e"}[form];
  return base;
};
const byKana = kana => {
  const k = normKana(kana);
  return [...WORD_INDEX.values()].find(w => normKana(w.kana) === k) || null;
};
const verbByForm = form => {
  const f = normKana(form);
  for (const v of VERB_INDEX.values())
    for (const key of ["dict", "masu", "past", "te", "negative", "tai"])
      if (normKana(v[key]) === f) return { verb: v, form: key };
  return null;
};

function templateAlignment(ja, kana, explanation) {
  const k = toHiragana(kana).trim();
  let m;
  const word = s => byKana(s);
  const done = es => ({ ja: naturalJapanese(ja), kana: k, es: sentenceEs(es, ja), method: "template" });
  if ((m = k.match(/^(.+?)さん、よろしく おねがいします$/)))
    return done(`Encantado de conocerte, ${/あるべると/.test(m[1]) ? "Alberto" : m[1]}.`);
  if ((m = k.match(/^(.+?)さん です$/)))
    return done(`Eres ${/あるべると/.test(m[1]) ? "Alberto" : m[1]}.`);
  if ((m = ja.match(/^今は(\d{1,2})時(\d{2})分です$/)))
    return done(`Son las ${m[1]}:${m[2]}.`);
  if ((m = ja.match(/^今は(\d{1,2})時です$/)))
    return done(`Son las ${m[1]}:00.`);
  const WEEKDAY = { "月曜日": "lunes", "火曜日": "martes", "水曜日": "miércoles",
    "木曜日": "jueves", "金曜日": "viernes", "土曜日": "sábado", "日曜日": "domingo" };
  if ((m = ja.match(/^今日は(.+曜日)です$/)) && WEEKDAY[m[1]])
    return done(`Hoy es ${WEEKDAY[m[1]]}.`);
  if ((m = ja.match(/^(\d{1,3})歳ですね$/))) return done(`Tienes ${m[1]} años.`);
  if ((m = k.match(/^(.+?)より (.+?)が すきです$/))) {
    const a = word(m[1]), b = word(m[2]);
    if (a && b) return done(`Prefiero ${esWord(b)} a ${esWord(a)}.`);
  }
  const frames = [
    [/^(.+?)が ほしいです$/, w => `Quiero ${esWord(w)}.`],
    [/^(.+?)は いくらですか$/, w => `¿Cuánto cuesta ${withArticle(w)}?`],
    [/^(.+?)が ひつようです$/, w => `Necesito ${esWord(w)}.`],
    [/^(.+?)が だいすきです$/, w => `Me encanta ${esWord(w)}.`],
    [/^(.+?)が すきです$/, w => `Me gusta ${esWord(w)}.`],
    [/^(.+?)は どこですか$/, w => `¿Dónde está ${withArticle(w)}?`],
    [/^すみません、(.+?)は どこですか$/, w => `Perdona, ¿dónde está ${withArticle(w)}?`],
    [/^これは (.+?)です$/, w => `Esto es ${esWord(w)}.`],
    [/^(.+?)が います$/, w => `Hay ${esWord(w)}.`],
    [/^(.+?)が あります$/, w => `Hay ${esWord(w)}.`],
    [/^(.+?)を ください$/, w => `Deme ${esWord(w)}, por favor.`],
    [/^(.+?)は ありますか$/, w => `¿Tienen ${esWord(w)}?`],
    [/^(.+?)を みせて ください$/, w => `Enséñeme ${esWord(w)}.`],
    [/^(.+?)に いきたいです$/, w => `Quiero ir a ${esWord(w)}.`],
    [/^(.+?)から きました$/, w => `Soy de ${esWord(w)}.`],
    [/^(.+?)に すんでいます$/, w => `Vivo en ${esWord(w)}.`],
    [/^(.+?)に いきます$/, w => `Voy a ${esWord(w)}.`],
    [/^(.+?)に います$/, w => `Estoy en ${esWord(w)}.`],
    [/^(.+?)が いたいです$/, w => `Me duele ${esWord(w)}.`],
    [/^きのう (.+?)に いきました$/, w => `Ayer fui a ${esWord(w)}.`],
    [/^あした (.+?)に いきます$/, w => `Mañana iré a ${esWord(w)}.`],
    [/^(.+?)、おいしいね$/, w => `${cap(esWord(w))} está rico, ¿eh?`],
  ];
  for (const [re, make] of frames) if ((m = k.match(re))) {
    const w = word(m[1]); if (w) return done(make(w));
  }
  // Verb frames, with or without an object: すしを たべたいです etc.
  if ((m = k.match(/^(?:(.+?)を )?([ぁ-んー]+)$/))) {
    const vf = verbByForm(m[2]);
    if (vf) {
      const o = m[1] ? word(m[1]) : null;
      if (!m[1] || o) {
        const obj = o ? ` ${esWord(o)}` : "";
        const v = vf.verb.es;
        const es = { tai: `Quiero ${v}${obj}.`,
          past: `Ayer ${conjugateEs(v, "past")}${obj}.`,
          masu: `Mañana ${conjugateEs(v, "future")}${obj}.`,
          negative: `No ${conjugateEs(v, "present")}${obj}.`,
          te: `Por favor, ${conjugateEs(v, "imperative")}${obj}.`,
          dict: `${cap(conjugateEs(v, "present"))}${obj}.` }[vf.form];
        if (es) return done(es);
      }
    }
  }
  if ((m = k.match(/^([ぁ-んー]+)ことが できます$/))) {
    const vf = verbByForm(m[1]);
    if (vf) return done(`Puedo ${vf.verb.es}.`);
  }
  if ((m = k.match(/^(.+?)を ([ぁ-んー]+)ことが できます$/))) {
    const w = word(m[1]), vf = verbByForm(m[2]);
    if (w && vf) return done(`Puedo ${vf.verb.es} ${esWord(w)}.`);
  }
  // A single lexicon word: the Spanish side is that word, nothing more.
  const single = word(k);
  if (single && (normKana(ja) === normKana(k) || ja === naturalJapanese(k)))
    return done(`${cap(esWord(single))}.`);
  // Explicit equality already written in the explanation, but only when the
  // Japanese side is exactly this turn's sentence.
  const eq = String(explanation || "").match(/«([^»]{1,90})»\s*=\s*([ぁ-んァ-ヶ一-龯ー・\s]+)/);
  if (eq && (normKana(eq[2]) === normKana(k) || normJa(eq[2]) === normJa(ja)))
    return done(eq[1]);
  const eq2 = String(explanation || "").match(/([ぁ-んァ-ヶ一-龯ー・]+)\s*=\s*([^.。!?]{2,90})/);
  if (eq2 && (normKana(eq2[1]) === normKana(k) || normJa(eq2[1]) === normJa(ja)))
    return done(eq2[2]);
  return null;
}

const EXPLANATION_MARKERS = /mini-lección|frase útil|casual,|corrección:|pregunta:|mini-broma|palabra del día|según wikipedia|fuente:|quiz:|vocabulario de|gramática \(|en japonés se pregunta|se pregunta:|repítelo|prueba:|di «|xp\b/i;
export function validateAlignment(turn = {}) {
  const ja = String(turn.ja || "").trim(), kana = String(turn.kana || "").trim();
  const es = String(turn.es_exact || turn.es || "").trim();
  const spoken = String(turn.spoken_ja || ja).trim();
  const errors = [];
  if (!ja || !/[ぁ-んァ-ヶ一-龯]/.test(ja)) errors.push("ja-missing");
  if (!kana || /[一-龯ァ-ヶ]/.test(kana)) errors.push("kana-not-hiragana");
  if (!es || /[ぁ-んァ-ヶ一-龯]/.test(es.replace(/«[^»]*»/g, ""))) errors.push("es-not-spanish");
  if (ja.length > 56) errors.push("ja-too-long");
  if (spoken.length > 56 || /[、].*[、]/.test(spoken)) errors.push("spoken-not-simple");
  if (es.length > 170) errors.push("es-too-long");
  if ((ja.match(/[。！？]/g) || []).length > 2) errors.push("ja-too-many-sentences");
  if ((es.match(/[.!?]/g) || []).length > 2) errors.push("es-too-many-sentences");
  if (EXPLANATION_MARKERS.test(es)) errors.push("es-is-explanation");
  const jaQ = /か[？?]?($|、)|？$/.test(ja);
  const esQ = es.replace(/¿(eh|verdad|vale)\?/gi, "").includes("?");
  if (jaQ !== esQ) errors.push("question-mismatch");
  const jaClean = (ja + kana).replace(/\s+/g, "").replace(/すみません/g, "")
    .replace(/しなければなりません/g, "").replace(/なければなりません/g, "");
  const jaNeg = /ないです|ないね|ないよ|ません|じゃない|じゃありません|ありません|知りません|しりません|できない|しないで/.test(jaClean);
  const esNeg = /\b(no|nunca|nada|nadie|sin)\b/i.test(es);
  if (jaNeg && !esNeg && !/de nada|no pasa nada/i.test(es)) errors.push("negation-mismatch");
  const jaNums = (ja.match(/\d+/g) || []).map(Number);
  const esNums = (es.match(/\d+/g) || []).map(Number);
  if (esNums.length === jaNums.length + 1 && esNums.at(-1) === 0) esNums.pop();
  if (jaNums.join(",") !== esNums.join(",")) errors.push("number-mismatch");
  if (ja && es && (es.length / Math.max(ja.length, 1) > 5 ||
      es.length / Math.max(ja.length, 1) < 0.35)) errors.push("length-ratio");
  // Known content words must use natural kanji, not bare kana.
  for (const [reading, kanji] of [["てんき", "天気"], ["にほんご", "日本語"],
      ["せんせい", "先生"], ["えき", "駅"], ["きょう", "今日"], ["あした", "明日"],
      ["きのう", "昨日"], ["れんしゅう", "練習"], ["かいわ", "会話"],
      ["りょこう", "旅行"], ["しごと", "仕事"], ["かぞく", "家族"]])
    if (kana.split(/[\s、。！？「」]+/).some(tok => tok === reading ||
        new RegExp(`^${reading}[はがをにのへとも]`).test(tok)) &&
        !(reading === "きょう" && ja.includes("京都")) &&
        !ja.includes(kanji) && !/「[^」]*」/.test(ja))
      errors.push(`kanji-missing-${kanji}`);
  return { ok: errors.length === 0, errors };
}

// Align one turn. `es` on input is the explanation (legacy contract);
// explicit es_exact/explanation_es win. Output es is always the exact
// translation; the explanation is preserved separately, never merged.
export function alignTurn(input = {}, { phrases = [] } = {}) {
  const explanation = stripMarkdown(input.explanation_es || input.es || "");
  let ja = naturalJapanese(input.ja || input.kana || "");
  let kana = toHiragana(input.kana || input.ja || "");
  let exact = stripMarkdown(input.es_exact || input.translation_es || "");
  let method = exact ? "explicit" : null;
  // An explicit exact translation that fails validation is not trusted:
  // discard it and re-derive from registry/template/safe fallback.
  if (exact && !validateAlignment({ ja, kana, es_exact: sentenceEs(exact, ja),
      spoken_ja: input.spoken_ja || ja }).ok) { exact = ""; method = null; }
  if (!exact) {
    const hit = EXACT_BY_JA.get(normJa(ja)) || EXACT_BY_KANA.get(normKana(kana)) ||
      phrases.map(p => A(naturalJapanese(p.ja), toHiragana(p.kana), sentenceEs(p.es, p.ja)))
        .find(p => normJa(p.ja) === normJa(ja) || normKana(p.kana) === normKana(kana));
    if (hit) { ja = hit.ja; kana = hit.kana; exact = hit.es; method = "registry"; }
  }
  if (!exact) {
    const t = templateAlignment(ja, kana, explanation);
    if (t) { ja = t.ja; kana = t.kana; exact = t.es; method = t.method; }
  }
  if (!exact) {
    // Never present an unaligned pair: fall back to a simple sentence whose
    // translation is known, keeping the real answer as the explanation.
    const safe = EXACT_BY_JA.get(normJa("日本語で話しましょう"));
    ja = safe.ja; kana = safe.kana; exact = safe.es; method = "fallback-safe";
  }
  exact = sentenceEs(exact, ja);
  const spoken = naturalJapanese(input.spoken_ja || ja).replace(/\s+/g, "");
  const out = { ja, kana: toHiragana(kana), es: exact, es_exact: exact,
    explanation_es: explanation, spoken_ja: spoken };
  out.alignment = { ok: validateAlignment(out).ok, method,
    errors: validateAlignment(out).errors };
  return out;
}
export const hourReading = h => ({ 0: "れいじ", 1: "いちじ", 2: "にじ", 3: "さんじ",
  4: "よじ", 5: "ごじ", 6: "ろくじ", 7: "しちじ", 8: "はちじ", 9: "くじ",
  10: "じゅうじ", 11: "じゅういちじ", 12: "じゅうにじ", 13: "じゅうさんじ",
  14: "じゅうよじ", 15: "じゅうごじ", 16: "じゅうろくじ", 17: "じゅうしちじ",
  18: "じゅうはちじ", 19: "じゅうくじ", 20: "にじゅうじ", 21: "にじゅういちじ",
  22: "にじゅうにじ", 23: "にじゅうさんじ" }[h] || `${japaneseNumber(h)}じ`);
export const minuteReading = m => {
  if (!m) return "";
  if (m % 10 === 0) return { 10: "じゅっぷん", 20: "にじゅっぷん",
    30: "さんじゅっぷん", 40: "よんじゅっぷん", 50: "ごじゅっぷん" }[m] || `${japaneseNumber(m)}ぷん`;
  return `${japaneseNumber(m)}${[1, 3, 4, 6, 8].includes(m % 10) ? "ぷん" : "ふん"}`;
};
