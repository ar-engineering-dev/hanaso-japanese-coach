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
import { PHRASEBOOK, TOPICS } from "./conversation.js?v=20270101-live15";
import { WORD_INDEX, VERB_INDEX, japaneseNumber } from "./knowledge.js?v=20270101-live15";

export const stripMarkdown = s => String(s || "")
  .replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1")
  .replace(/(^|\s)\*([^\s*][^*]*)\*/g, "$1$2")
  .replace(/^#{1,6}\s+/gm, "").replace(/`([^`]+)`/g, "$1")
  .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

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
  "おかね": "お金", "でんしゃ": "電車", "うみべ": "海辺", "おおさか": "大阪",
  "あめ": "雨", "ゆき": "雪", "はれ": "晴れ", "こども": "子供", "おちゃ": "お茶",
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
    // Kanji boundary helps 昨日うみべ -> 昨日海辺, but verb okurigana must
    // not be rewritten: 買いたいです is not 買痛いです (idempotency).
    const boundary = /^(いたい|あつい|さむい)/.test(from) && out.includes("買" + from.slice(0, 2))
      ? "(^|[、。！？「」はがをにへでとも])" : "(^|[、。！？「」はがをにへでとも一-龯])";
    const re = new RegExp(`${boundary}${from}(?=$|[、。！？」はがをにへでとも])`, "g");
    out = out.replace(re, (m, pre) => /[一-龯]/.test(pre) &&
      "買食飲行来見聞話読書寝起働教住分思会知帰歩走泳乗待持使作売払借貸返送休遊歌踊笑泣怒驚疲調出入始終忘覚考".includes(pre) &&
      /(たいです|ます|ました|て)$/.test(from) ? m : pre + to);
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
  A("私もです", "わたしもです", "Yo también."),
  A("はい、そうですか", "はい、そうですか", "Sí, ¿ah, sí?"),
  A("はい、分かりました", "はい、わかりました", "Sí, entendido."),
  A("はい", "はい", "Sí."),
  A("いいえ", "いいえ", "No."),
  A("そうですね", "そうですね", "Es verdad, ¿eh?"),
  A("明日は？", "あしたは？", "¿Y mañana?"),
  A("明後日は？", "あさっては？", "¿Y pasado mañana?"),
  A("昨日は？", "きのうは？", "¿Y ayer?"),
  A("今日は？", "きょうは？", "¿Y hoy?"),
  A("今夜は？", "こんやは？", "¿Y esta noche?"),
  A("週末は？", "しゅうまつは？", "¿Y el fin de semana?"),
  A("来週は？", "らいしゅうは？", "¿Y la semana que viene?"),
  A("誰とですか", "だれとですか", "¿Con quién?"),
  A("いつからですか", "いつからですか", "¿Desde cuándo?"),
  A("何色ですか", "なんいろですか", "¿De qué color?"),
  A("あなたは好きですか", "あなたは すきですか", "¿Te gusta?"),
  A("それはいくらですか", "それは いくらですか", "¿Cuánto cuesta eso?"),
  A("別のですね", "べつのですね", "Es la otra, ¿eh?"),
  A("子供たちは？", "こどもたちは？", "¿Y los niños?"),
  A("大阪は？", "おおさかは？", "¿Y Osaka?"),
  A("お茶は？", "おちゃは？", "¿Y el té?"),
  A("なぜですか", "なぜですか", "¿Por qué?"),
  A("どうしてですか", "どうしてですか", "¿Por qué?"),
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
const toPlace = w => {
  const es = esWord(w);
  if (!es || /^[A-ZÁÉÍÓÚÑ]/.test(es)) return `a ${es}`;
  const art = withArticle(w);
  return art.startsWith("el ") ? `al ${art.slice(3)}` : `a ${art}`;
};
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
    [/^(.+?)に いきたいです$/, w => `Quiero ir ${toPlace(w)}.`],
    [/^(.+?)から きました$/, w => `Soy de ${esWord(w)}.`],
    [/^(.+?)に すんでいます$/, w => `Vivo en ${esWord(w)}.`],
    [/^(.+?)に いきます$/, w => `Voy ${toPlace(w)}.`],
    [/^(.+?)に います$/, w => `Estoy en ${esWord(w)}.`],
    [/^(.+?)が いたいです$/, w => `Me duele ${esWord(w)}.`],
    [/^きのう (.+?)に いきました$/, w => `Ayer fui ${toPlace(w)}.`],
    [/^あした (.+?)に いきます$/, w => `Mañana iré ${toPlace(w)}.`],
    [/^(.+?)、おいしいね$/, w => `${cap(esWord(w))} está rico, ¿eh?`],
  ];
  for (const [re, make] of frames) if ((m = k.match(re))) {
    const w = word(m[1]); if (w) return done(make(w));
  }
  if ((m = k.match(/^(.+?)は？$/))) { const w = word(m[1]);
    if (w) return done(`¿Y ${withArticle(w)}?`); }
  if ((m = k.match(/^(.+?)は どうですか$/))) { const w = word(m[1]);
    if (w) return done(`¿Qué tal ${withArticle(w)}?`); }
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


// --- Cross-validation of the triplet (live15) ---------------------------
// Shape checks alone let a free AI reply pair 寿司が食べたいです with the
// reading ねこがねたいです or the Spanish "Quiero dormir mucho." The
// reading must be the reading OF THAT sentence and the Spanish must not
// introduce content words the Japanese does not contain.
const READINGS = {
  "私":"わたし","私たち":"わたしたち","彼女":"かのじょ","彼":"かれ","先生":"せんせい",
  "学生":"がくせい","生徒":"せいと","日本語":"にほんご","日本":"にほん","日本人":"にほんじん",
  "今日":"きょう","明日":"あした","昨日":"きのう","明後日":"あさって","今夜":"こんや",
  "今":"いま","朝":"あさ","夜":"よる","昼":"ひる","晩":"ばん","午前":"ごぜん","午後":"ごご",
  "毎日":"まいにち","毎週":"まいしゅう","先週":"せんしゅう","来週":"らいしゅう","今週":"こんしゅう",
  "来週":"らいしゅう","今年":"ことし","去年":"きょねん","来年":"らいねん","週末":"しゅうまつ","時間":"じかん",
  "天気":"てんき","雨":"あめ","雪":"ゆき","晴れ":"はれ","曇り":"くもり","風":"かぜ","雲":"くも",
  "空":"そら","星":"ほし","月":"つき","太陽":"たいよう","海":"うみ","海辺":"うみべ","山":"やま",
  "川":"かわ","森":"もり","島":"しま","橋":"はし","道":"みち","町":"まち","村":"むら","市":"し",
  "駅":"えき","空港":"くうこう","薬局":"やっきょく","病院":"びょういん","学校":"がっこう",
  "会社":"かいしゃ","銀行":"ぎんこう","郵便局":"ゆうびんきょく","図書館":"としょかん",
  "美術館":"びじゅつかん","博物館":"はくぶつかん","映画館":"えいがかん","劇場":"げきじょう",
  "公園":"こうえん","動物園":"どうぶつえん","水族館":"すいぞくかん","神社":"じんじゃ","寺":"てら",
  "教会":"きょうかい","城":"しろ","塔":"とう","港":"みなと","市場":"いちば","店":"みせ",
  "食堂":"しょくどう","喫茶店":"きっさてん","旅館":"りょかん","温泉":"おんせん","家":"いえ",
  "部屋":"へや","台所":"だいどころ","風呂":"ふろ","寝室":"しんしつ","玄関":"げんかん",
  "庭":"にわ","窓":"まど","壁":"かべ","床":"ゆか","天井":"てんじょう","階段":"かいだん",
  "机":"つくえ","椅子":"いす","鍵":"かぎ","財布":"さいふ","傘":"かさ","帽子":"ぼうし",
  "手袋":"てぶくろ","靴下":"くつした","服":"ふく","靴":"くつ","眼鏡":"めがね","本":"ほん",
  "新聞":"しんぶん","雑誌":"ざっし","手紙":"てがみ","切符":"きっぷ","荷物":"にもつ",
  "電話":"でんわ","電車":"でんしゃ","車":"くるま","自転車":"じてんしゃ","飛行機":"ひこうき",
  "船":"ふね","家族":"かぞく","友達":"ともだち","子供":"こども","子ども":"こども",
  "男":"おとこ","女":"おんな","人":"ひと","父":"ちち","母":"はは","兄":"あに","姉":"あね",
  "弟":"おとうと","妹":"いもうと","息子":"むすこ","娘":"むすめ","夫":"おっと","妻":"つま",
  "寿司":"すし","ご飯":"ごはん","肉":"にく","魚":"さかな","野菜":"やさい","果物":"くだもの",
  "食べ物":"たべもの","飲み物":"のみもの","水":"みず","お茶":"おちゃ","酒":"さけ",
  "牛乳":"ぎゅうにゅう","卵":"たまご","塩":"しお","砂糖":"さとう","醤油":"しょうゆ","味":"あじ",
  "林檎":"りんご","蜜柑":"みかん","葡萄":"ぶどう","桃":"もも","梨":"なし","苺":"いちご",
  "西瓜":"すいか","鮭":"さけ","鮪":"まぐろ","海老":"えび","蟹":"かに","鳥肉":"とりにく",
  "豚肉":"ぶたにく","牛肉":"ぎゅうにく","味噌汁":"みそしる","料理":"りょうり",
  "背中":"せなか","頭":"あたま","体":"からだ","顔":"かお","目":"め","耳":"みみ","鼻":"はな",
  "口":"くち","手":"て","足":"あし","指":"ゆび","肩":"かた","首":"くび","お腹":"おなか",
  "喉":"のど","歯":"は","舌":"した","血":"ち","骨":"ほね","髪":"かみ","心":"こころ",
  "声":"こえ","力":"ちから","気持ち":"きもち","健康":"けんこう","病気":"びょうき",
  "風邪":"かぜ","熱":"ねつ","咳":"せき","薬":"くすり","医者":"いしゃ","看護師":"かんごし",
  "歯医者":"はいしゃ","警察":"けいさつ","消防士":"しょうぼうし","運転手":"うんてんしゅ",
  "運転":"うんてん","仕事":"しごと","勉強":"べんきょう","練習":"れんしゅう","会話":"かいわ",
  "旅行":"りょこう","予約":"よやく","質問":"しつもん","言葉":"ことば","文法":"ぶんぽう",
  "漢字":"かんじ","映画":"えいが","音楽":"おんがく","写真":"しゃしん","洗濯":"せんたく",
  "掃除":"そうじ","買い物":"かいもの","散歩":"さんぽ","運動":"うんどう","試験":"しけん",
  "宿題":"しゅくだい","授業":"じゅぎょう","教室":"きょうしつ","辞書":"じしょ",
  "将来":"しょうらい","環境":"かんきょう","経験":"けいけん","人工知能":"じんこうちのう",
  "宇宙":"うちゅう","歴史":"れきし","お金":"おかね","京都":"きょうと","東京":"とうきょう",
  "大阪":"おおさか","元気":"げんき","大丈夫":"だいじょうぶ","好き":"すき","大好き":"だいすき",
  "痛い":"いたい","寒い":"さむい","暑い":"あつい","冷たい":"つめたい","温かい":"あたたかい",
  "涼しい":"すずしい","便利":"べんり","有名":"ゆうめい","忙しい":"いそがしい",
  "難しい":"むずかしい","易しい":"やさしい","楽しい":"たのしい","嬉しい":"うれしい",
  "悲しい":"かなしい","新しい":"あたらしい","古い":"ふるい","大きい":"おおきい",
  "小さい":"ちいさい","高い":"たかい","安い":"やすい","早い":"はやい","速い":"はやい",
  "遅い":"おそい","近い":"ちかい","遠い":"とおい","多い":"おおい","少ない":"すくない",
  "強い":"つよい","弱い":"よわい","明るい":"あかるい","暗い":"くらい","静か":"しずか",
  "簡単":"かんたん","大切":"たいせつ","必要":"ひつよう","可能":"かのう","安全":"あんぜん",
  "危険":"きけん","何を":"なにを","何が":"なにが","何ですか":"なんですか","何時":"なんじ",
  "何曜日":"なんようび","何色":"なんいろ","何":"なに","誰":"だれ","別":"べつ","他":"ほか",
  "月曜日":"げつようび","火曜日":"かようび","水曜日":"すいようび","木曜日":"もくようび",
  "金曜日":"きんようび","土曜日":"どようび","日曜日":"にちようび","春":"はる","夏":"なつ",
  "秋":"あき","冬":"ふゆ","花":"はな","桜":"さくら","犬":"いぬ","猫":"ねこ","鳥":"とり",
  "馬":"うま","食べる":"たべる","食べます":"たべます","食べました":"たべました",
  "食べて":"たべて","食べたい":"たべたい","飲む":"のむ","飲みます":"のみます","行く":"いく",
  "行きます":"いきます","行きました":"いきました","行きたい":"いきたい","来る":"くる",
  "来ます":"きます","来ました":"きました","見る":"みる","見ます":"みます","聞く":"きく",
  "聞きます":"ききます","話す":"はなす","話します":"はなします","話せます":"はなせます",
  "読む":"よむ","読みます":"よみます","書く":"かく","書きます":"かきます","買う":"かう",
  "買います":"かいます","買いたい":"かいたい","寝る":"ねる","寝ます":"ねます","起きる":"おきる",
  "起きます":"おきます","働く":"はたらく","働きます":"はたらきます","教える":"おしえる",
  "教えます":"おしえます","教えています":"おしえています","住む":"すむ","住んでいます":"すんでいます",
  "分かる":"わかる","分かります":"わかります","分かりました":"わかりました","思う":"おもう",
  "思います":"おもいます","考える":"かんがえる","覚える":"おぼえる","忘れる":"わすれる",
  "始める":"はじめる","終わる":"おわる","終わり":"おわり","出かける":"でかける","出る":"でる",
  "入る":"はいる","帰る":"かえる","帰ります":"かえります","歩く":"あるく","走る":"はしる",
  "泳ぐ":"およぐ","乗る":"のる","降りる":"おりる","止まる":"とまる","曲がる":"まがる",
  "渡る":"わたる","着く":"つく","遅れる":"おくれる","急ぐ":"いそぐ","待つ":"まつ","持つ":"もつ",
  "使う":"つかう","作る":"つくる","売る":"うる","払う":"はらう","借りる":"かりる","貸す":"かす",
  "返す":"かえす","送る":"おくる","会う":"あう","知る":"しる","知っています":"しっています",
  "休む":"やすむ","遊ぶ":"あそぶ","歌う":"うたう","踊る":"おどる","笑う":"わらう","泣く":"なく",
  "怒る":"おこる","驚く":"おどろく","疲れる":"つかれる","調べる":"しらべる","調べたい":"しらべたい",
  "調べました":"しらべました","手伝う":"てつだう","手伝います":"てつだいます",
  "続ける":"つづける","続けましょう":"つづけましょう","続きます":"つづきます","頑張る":"がんばる",
  "頑張って":"がんばって","楽しむ":"たのしむ","喜ぶ":"よろこぶ","困る":"こまる","助ける":"たすける",
  "守る":"まもる","選ぶ":"えらぶ","決める":"きめる","比べる":"くらべる","並ぶ":"ならぶ",
  "集まる":"あつまる","変わる":"かわる","増える":"ふえる","減る":"へる","上がる":"あがる",
  "下がる":"さがる","進む":"すすむ","戻る":"もどる","通る":"とおる","届く":"とどく","似る":"にる",
  "違う":"ちがう","合う":"あう","間に合う":"まにあう","気をつける":"きをつける","心配":"しんぱい",
  "安心":"あんしん","相談":"そうだん","約束":"やくそく","計画":"けいかく","準備":"じゅんび",
  "復習":"ふくしゅう","予習":"よしゅう","発音":"はつおん","単語":"たんご","例文":"れいぶん",
  "意味":"いみ","理由":"りゆう","方法":"ほうほう","場合":"ばあい","問題":"もんだい","答え":"こたえ",
  "正解":"せいかい","間違い":"まちがい","失敗":"しっぱい","成功":"せいこう","努力":"どりょく",
  "目標":"もくひょう","夢":"ゆめ","希望":"きぼう","未来":"みらい","過去":"かこ","現在":"げんざい",
  "最近":"さいきん","最初":"さいしょ","最後":"さいご","次":"つぎ","前":"まえ","後":"あと",
  "上":"うえ","下":"した","中":"なか","外":"そと","右":"みぎ","左":"ひだり","東":"ひがし",
  "西":"にし","南":"みなみ","北":"きた","近く":"ちかく","隣":"となり","間":"あいだ",
  "午前中":"ごぜんちゅう","午後":"ごご","毎朝":"まいあさ","毎晩":"まいばん","今週末":"こんしゅうまつ",
  "一":"いち","二":"に","三":"さん","四":"よん","五":"ご","六":"ろく","七":"なな","八":"はち",
  "九":"きゅう","十":"じゅう","百":"ひゃく","千":"せん","万":"まん","円":"えん","歳":"さい",
};
for (const [kanji, kana] of Object.entries(WORD_ORTHOGRAPHY)) READINGS[kanji] ??= kana;
for (const x of EXACT_ALIGNMENTS) READINGS[x.ja.replace(/[、。！？「」]/g, "")] ??=
  x.kana.replace(/[\s、。！？「」]/g, "");
const normReading = s => toHiragana(s).replace(/[\s　、。！？「」・]/g, "")
  .replace(/づ/g, "ず").replace(/ぢ/g, "じ").replace(/ー/g, "")
  .replace(/おう/g, "おお").replace(/えい/g, "ええ").replace(/を/g, "お");
export function expectedReading(ja = "") {
  const src = String(ja).replace(/[\s　]/g, "");
  let out = "", unknown = [];
  for (let i = 0; i < src.length;) {
    let hit = null;
    for (let n = Math.min(12, src.length - i); n >= 1; n--) {
      const part = src.slice(i, i + n);
      if (READINGS[part]) { hit = [part, READINGS[part]]; break; }
    }
    if (hit) { out += hit[1]; i += hit[0].length; continue; }
    const latin = src.slice(i).match(/^(Alberto|Yuki|Ren|Aoi)/);
    if (latin) { out += { Alberto:"あるべると", Yuki:"ゆき", Ren:"れん", Aoi:"あおい" }[latin[1]];
      i += latin[1].length; continue; }
    const ch = src[i];
    if (/[ぁ-んァ-ヶー]/.test(ch)) out += toHiragana(ch);
    else if (/[一-龯]/.test(ch)) { unknown.push(ch); out += ch; }
    else if (!/[、。！？「」・]/.test(ch)) out += ch.toLowerCase();
    i++;
  }
  return { kana: normReading(out), unknown };
}
// Spanish content glosses: a known content word in es_exact whose Japanese
// counterpart is absent from the sentence means the Spanish says something
// else (sol for 雨, aeropuerto for 駅, dormir for 食べたい).
const foldEs = s => String(s || "").toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "");
const ES_SYNONYM_KANA = { sol:["たいよう","はれ"], dorm:["ねる","ねます","ねたい","すいみん"],
  com:["たべる","たべます","たべたい","たべもの"], beb:["のむ","のみます","のみもの"],
  gust:["すき","だいすき"], encant:["だいすき","すき"], quiero:["ほしい","たい"],
  quieres:["ほしい","たい"], quiere:["ほしい","たい"], puedo:["できる","できます"],
  puede:["できる","できます"], entiendo:["わかる","わかります"], entiendo2:["わかる"],
  profesor:["せんせい"], profesora:["せんせい"], estudiante:["がくせい","せいと"],
  medico:["いしゃ"], manana:["あした","あさ"], hoy:["きょう"], ayer:["きのう"],
  ahora:["いま"], aqui:["ここ"], alli:["あそこ"], donde:["どこ"], cuando:["いつ"],
  quien:["だれ"], cuanto:["いくら","いくつ"], cual:["どれ","どちら"], frio:["さむい","つめたい"],
  calor:["あつい"], caliente:["あつい","あたたかい"], lluvia:["あめ"], llovera:["あめ"], llover:["あめ"], nieve:["ゆき"], nevara:["ゆき"], nevar:["ゆき"],
  viento:["かぜ"], nube:["くも"], tiempo:["てんき","じかん"], bien:["げんき","いい","よく"],
  mal:["わるい","だめ"], feliz:["うれしい","しあわせ"], triste:["かなしい"],
  cansado:["つかれた","つかれました","つかれ"], cansada:["つかれた","つかれました"],
  hambre:["おなか","すいた","すきました"], sed:["のど","かわいた"],
  casa:["いえ","うち"], ciudad:["まち","し"], pueblo:["むら","まち"],
  grande:["おおきい"], pequeno:["ちいさい"], nuevo:["あたらしい"], viejo:["ふるい"],
  rapido:["はやい"], lento:["おそい"], caro:["たかい"], barato:["やすい"],
  alto:["たかい"], bajo:["ひくい"], largo:["ながい"], corto:["みじかい"],
  fuerte:["つよい"], debil:["よわい"], facil:["やさしい","かんたん"],
  dificil:["むずかしい"], interesante:["おもしろい"], aburrido:["つまらない"],
  divertido:["たのしい"], ocupado:["いそがしい"], famoso:["ゆうめい"],
  importante:["たいせつ"], necesario:["ひつよう"], posible:["かのう"],
  seguro:["あんぜん"], peligroso:["きけん"], bonito:["きれい","かわいい"],
  limpio:["きれい"], sucio:["きたない"], oscuro:["くらい"], tranquilo:["しずか"],
  util:["べんり","やくにたつ"], especial:["とくべつ"], normal:["ふつう"],
  increible:["すごい"], maravilloso:["すばらしい"], terrible:["ひどい"],
  delicioso:["おいしい"], comodo:["べんり"], incomodo:["ふべん"],
  japones:["にほんご","にほんじん","にほん"], espanol:["すぺいんご","すぺいん"],
  ingles:["えいご","いぎりす"], japon:["にほん"], espana:["すぺいん"],
  tokio:["とうきょう"], kioto:["きょうと"], osaka:["おおさか"],
  voy:["いく","いきます","いきたい"], vas:["いく","いきます"], va:["いく","いきます"],
  fui:["いきました","いく"], ire:["いきます","いく"], venir:["くる","きます"],
  vengo:["くる","きます"], volver:["かえる","かえります"], vuelvo:["かえる"],
  ver:["みる","みます"], veo:["みる","みます"], oir:["きく","ききます"],
  escuchar:["きく","ききます"], hablar:["はなす","はなします","はなせます"],
  hablo:["はなす","はなします","はなせます"], leer:["よむ","よみます"],
  escribir:["かく","かきます"], estudiar:["べんきょう"], trabajar:["はたらく","しごと"],
  comprar:["かう","かいます","かいたい"], vender:["うる","うります"],
  despertar:["おきる","おきます"], correr:["はしる","はしります"],
  caminar:["あるく","あるきます"], nadar:["およぐ","およぎます"],
  viajar:["りょこう"], cocinar:["りょうり"], ensenar:["おしえる","おしえています"],
  aprender:["ならう","べんきょう"], pensar:["おもう","かんがえる"],
  ayudar:["てつだう","てつだいます","たすけ"], esperar:["まつ","まちます"],
  buscar:["さがす","さがします","しらべる"], encontrar:["みつける"],
  usar:["つかう","つかいます"], hacer:["する","します","しなければ","しなきゃ","しなけれ"], crear:["つくる"],
  jugar:["あそぶ","あそびます"], cantar:["うたう","うたいます"],
  bailar:["おどる","おどります"], abrir:["あける","あけます"],
  cerrar:["しめる","しめます"], empezar:["はじめる","はじめます"],
  terminar:["おわる","おわります"], descansar:["やすむ","やすみます"],
  vivir:["すむ","すんでいます","いきる"], vivo:["すむ","すんでいます"],
  conocer:["しる","しっています"], recordar:["おぼえる","おぼえています"],
  olvidar:["わすれる"], preguntar:["きく","しつもん"], responder:["こたえる","こたえ"],
  llamar:["でんわ"], enviar:["おくる"], recibir:["もらう"], dar:["あげる"],
  pagar:["はらう"], reservar:["よやく"], entrar:["はいる"], salir:["でる","でかける","でかけ"],
  subir:["のぼる"], bajar:["おりる"], sentarse:["すわる"], levantar:["たつ","おきる"],
  morir:["しぬ"], nacer:["うまれる"], casarse:["けっこん"],
  gracias:["ありがとう"], hola:["こんにちは","おはよう","こんばんは"],
  adios:["さようなら","またね"], secreto:["ひみつ"], correcto:["せいかい"],
  pregunta:["しつもん"], respuesta:["こたえ"], palabra:["ことば"],
  gramatica:["ぶんぽう"], vocabulario:["ごい","ことば"], pronunciacion:["はつおん"],
  leccion:["れっすん","じゅぎょう"], examen:["しけん"], deberes:["しゅくだい"],
  familia:["かぞく"], madre:["はは","おかあさん"], padre:["ちち","おとうさん"],
  hijo:["むすこ","こども"], hija:["むすめ","こども"], hermano:["きょうだい","あに","おとうと"],
  hermana:["しまい","あね","いもうと"], marido:["おっと"], mujer:["つま","おんな"],
  esposa:["つま"], amigo:["ともだち"], amiga:["ともだち"], nino:["こども","おとこのこ"],
  nina:["おんなのこ","こども"], persona:["ひと"], hombre:["おとこ"], gente:["ひとびと","ひと"],
  amor:["あい"], felicidad:["しあわせ"], miedo:["こわさ","こわい"], esperanza:["きぼう"],
  recuerdo:["おもいで"], verdad:["ほんとう"], mentira:["うそ"], promesa:["やくそく"],
  broma:["じょうだん"], risa:["わらい"], sonrisa:["えがお"], vida:["いのち","せいかつ"],
  muerte:["し"], salud:["けんこう"], enfermedad:["びょうき"], medicina:["くすり"],
  fiebre:["ねつ"], tos:["せき"], dolor:["いたみ","いたい"], ejercicio:["うんどう"],
  deporte:["スポーツ","すぽーつ"], dieta:["だいえっと"], peso:["たいじゅう"],
  altura:["しんちょう"], naturaleza:["しぜん"], arbol:["き"], flor:["はな"],
  cerezo:["さくら"], hoja:["は"], bosque:["もり"], montana:["やま"], rio:["かわ"],
  lago:["みずうみ"], mar:["うみ"], playa:["うみべ"], isla:["しま"], volcan:["かざん"],
  cielo:["そら"], luna:["つき"], estrella:["ほし"], planeta:["わくせい"],
  tierra:["ちきゅう","つち"], espacio:["うちゅう"], universo:["うちゅう"],
  galaxia:["ぎんが"], terremoto:["じしん"], tormenta:["あらし"], trueno:["かみなり"],
  niebla:["きり"], hielo:["こおり"], fuego:["ひ"], aire:["くうき"], arena:["すな"],
  piedra:["いし"], campo:["はたけ","いなか"], parque:["こうえん"], zoo:["どうぶつえん"],
  animal:["どうぶつ"], perro:["いぬ"], gato:["ねこ"], pajaro:["とり"], pez:["さかな"],
  caballo:["うま"], vaca:["うし"], oveja:["ひつじ"], conejo:["うさぎ"], raton:["ねずみ"],
  oso:["くま"], lobo:["おおかみ"], zorro:["きつね"], elefante:["ぞう"], leon:["らいおん"],
  tigre:["とら"], mono:["さる"], delfin:["いるか"], ballena:["くじら"], tiburon:["さめ"],
  tortuga:["かめ"], serpiente:["へび"], rana:["かえる"], mariposa:["ちょう"],
  abeja:["はち"], arana:["くも"], dinosaurio:["きょうりゅう"], dragon:["りゅう"],
};
const ES_GLOSS_KANA = new Map();
for (const w of WORD_INDEX.values()) {
  const key = foldEs(w.es).split(" ")[0];
  if (key.length >= 3 && !ES_GLOSS_KANA.has(key)) ES_GLOSS_KANA.set(key, []);
  if (key.length >= 3) ES_GLOSS_KANA.get(key).push(normReading(w.kana));
}
for (const [es, kanas] of Object.entries(ES_SYNONYM_KANA))
  ES_GLOSS_KANA.set(es, kanas.map(normReading));
const ES_STOP = new Set(["que","con","para","por","una","uno","los","las","del","este","esta",
  "esto","ese","esa","eso","muy","mas","tambien","cuando","donde","como","pero","porque",
  "entonces","ahora","hoy","ayer","manana","aqui","alli","bien","mal","gracias","hola",
  "adios","quiero","quieres","quiere","puedo","puede","tengo","tienes","tiene","estoy",
  "estas","esta","estan","soy","eres","somos","vamos","voy","vas","siempre","nunca",
  "mucho","mucha","poco","poca","otro","otra","mismo","misma","todo","toda","nada",
  "algo","alguien","nadie","cada","solo","sola","ya","todavia","aun","asi","tan","tal",
  "poder","podemos","tener","tenemos","tenia","hacer","hacemos","salir","salimos"]);
export function spanishContentMismatch(kana, es) {
  const k = normReading(kana);
  const words = foldEs(es).replace(/[^a-zñ\s]/g, " ").split(/\s+/).filter(Boolean);
  const bad = [];
  for (const raw of words) {
    if (ES_STOP.has(raw)) continue;
    const w = raw.replace(/(mente|ando|iendo|ado|ada|ados|adas|ar|er|ir|o|a|e|es|s)$/, "");
    for (const cand of [raw, w, raw.replace(/s$/, ""), raw.replace(/es$/, "")]) {
      if (cand.length < 3 || ES_STOP.has(cand)) continue;
      const kanas = ES_GLOSS_KANA.get(cand);
      if (!kanas) continue;
      if (!kanas.some(x => x && k.includes(x))) bad.push(raw);
      break;
    }
  }
  return bad;
}

const EXPLANATION_MARKERS = /mini-lección|frase útil|casual,|corrección:|pregunta:|mini-broma|palabra del día|según wikipedia|fuente:|quiz:|vocabulario de|gramática \(|en japonés se pregunta|se pregunta:|repítelo|prueba:|di «|xp\b/i;
export function validateAlignment(turn = {}, { strict = false } = {}) {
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
  if (ja && kana) {
    const exp = expectedReading(ja);
    if (!exp.unknown.length && exp.kana !== normReading(kana))
      errors.push("kana-reading-mismatch");
    if (strict && exp.unknown.length) errors.push("kana-unverifiable");
    if (strict && es) {
      const bad = spanishContentMismatch(kana, es);
      if (bad.length) errors.push("es-content-mismatch:" + bad.join(","));
    }
  }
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
  // Orthography fixes may change a particle in ja only (すしを好きです ->
  // 寿司が好きです): mirror it in the reading so the pair stays one sentence.
  if (expectedReading(ja).kana !== normReading(kana)) {
    for (const [from, to] of [["を", "が"], ["が", "を"], ["は", "が"], ["が", "は"]]) {
      const cand = kana.replace(from, to);
      if (cand !== kana && expectedReading(ja).kana === normReading(cand)) { kana = cand; break; }
    }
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
