// Broad deterministic conversation: phrasebook + intents (ES / JA / romaji).
// Pure and offline. matchConversation(ctx) -> {ja,kana,es,...} | null.
// It may update ctx.state (name is handled by coach; here: city, job, age,
// likes, topic, pending follow-up) so follow-ups stay coherent.
const P = (es, ja, kana, topic) => ({ es, ja, kana, topic });
export const PHRASEBOOK = [
  // greetings / courtesy
  P("Buenos días", "おはようございます", "おはようございます", "saludos"),
  P("Buenas tardes", "こんにちは", "こんにちは", "saludos"),
  P("Buenas noches", "こんばんは", "こんばんは", "saludos"),
  P("Hasta mañana", "また明日", "また あした", "saludos"),
  P("Perdón", "すみません", "すみません", "cortesia"),
  P("Lo siento", "ごめんなさい", "ごめんなさい", "cortesia"),
  P("Por favor", "お願いします", "おねがいします", "cortesia"),
  P("De nada", "どういたしまして", "どういたしまして", "cortesia"),
  P("No pasa nada", "大丈夫です", "だいじょうぶです", "cortesia"),
  P("Con permiso", "失礼します", "しつれいします", "cortesia"),
  P("Buen provecho", "いただきます", "いただきます", "comida"),
  P("Estaba delicioso", "ごちそうさまでした", "ごちそうさまでした", "comida"),
  P("Ánimo", "頑張って", "がんばって", "cortesia"),
  P("Bienvenido", "いらっしゃいませ", "いらっしゃいませ", "cortesia"),
  // family / people
  P("Mi familia", "私の家族", "わたしの かぞく", "familia"),
  P("Tengo un hijo", "息子がいます", "むすこが います", "familia"),
  P("Tengo una hija", "娘がいます", "むすめが います", "familia"),
  P("Estoy casado", "結婚しています", "けっこんしています", "familia"),
  P("Mi mujer", "妻", "つま", "familia"), P("Mi marido", "夫", "おっと", "familia"),
  P("Tengo un perro", "犬がいます", "いぬが います", "familia"),
  P("Tengo un gato", "猫がいます", "ねこが います", "familia"),
  // food / drink
  P("Tengo hambre", "お腹が空きました", "おなかが すきました", "comida"),
  P("Tengo sed", "喉が渇きました", "のどが かわきました", "comida"),
  P("Quiero café", "コーヒーをください", "コーヒーを ください", "comida"),
  P("Quiero té", "お茶をください", "おちゃを ください", "comida"),
  P("Sin picante, por favor", "辛くしないでください", "からく しないで ください", "comida"),
  P("La cuenta, por favor", "お会計お願いします", "おかいけい おねがいします", "comida"),
  P("Está delicioso", "おいしいです", "おいしいです", "comida"),
  P("Me gusta el sushi", "寿司が好きです", "すしが すきです", "comida"),
  P("Quiero comer ramen", "ラーメンが食べたいです", "ラーメンが たべたいです", "comida"),
  P("Soy vegetariano", "ベジタリアンです", "ベジタリアンです", "comida"),
  // travel / transport / hotel
  P("Quiero ir a Tokio", "東京に行きたいです", "とうきょうに いきたいです", "viaje"),
  P("¿Dónde está el baño?", "トイレはどこですか", "トイレは どこですか", "viaje"),
  P("¿Cuánto cuesta?", "いくらですか", "いくらですか", "compras"),
  P("Es demasiado caro", "高すぎます", "たかすぎます", "compras"),
  P("Solo estoy mirando", "見ているだけです", "みているだけです", "compras"),
  P("¿Aceptan tarjeta?", "カードは使えますか", "カードは つかえますか", "compras"),
  P("Una habitación, por favor", "部屋をお願いします", "へやを おねがいします", "hotel"),
  P("Tengo una reserva", "予約しています", "よやくしています", "hotel"),
  P("¿Hay wifi?", "Wi-Fiはありますか", "ワイファイは ありますか", "hotel"),
  P("El tren a Kioto", "京都行きの電車", "きょうとゆきの でんしゃ", "transporte"),
  P("¿A qué hora sale el tren?", "電車は何時に出ますか", "でんしゃは なんじに でますか", "transporte"),
  P("Quiero un billete", "切符をください", "きっぷを ください", "transporte"),
  P("Pare aquí, por favor", "ここで止めてください", "ここで とめて ください", "transporte"),
  P("Estoy perdido", "道に迷いました", "みちに まよいました", "direcciones"),
  P("A la derecha", "右です", "みぎです", "direcciones"),
  P("A la izquierda", "左です", "ひだりです", "direcciones"),
  P("Todo recto", "まっすぐです", "まっすぐです", "direcciones"),
  P("Está cerca", "近いです", "ちかいです", "direcciones"),
  P("Está lejos", "遠いです", "とおいです", "direcciones"),
  // work / study
  P("Trabajo en una oficina", "会社で働いています", "かいしゃで はたらいています", "trabajo"),
  P("Soy programador", "プログラマーです", "プログラマーです", "trabajo"),
  P("Estudio japonés", "日本語を勉強しています", "にほんごを べんきょうしています", "escuela"),
  P("Hablo español", "スペイン語を話します", "スペインごを はなします", "escuela"),
  P("No hablo japonés", "日本語が話せません", "にほんごが はなせません", "escuela"),
  P("¿Habla inglés?", "英語が話せますか", "えいごが はなせますか", "escuela"),
  P("No entiendo", "分かりません", "わかりません", "escuela"),
  P("Repita, por favor", "もう一度お願いします", "もういちど おねがいします", "escuela"),
  P("Más despacio, por favor", "ゆっくりお願いします", "ゆっくり おねがいします", "escuela"),
  P("¿Cómo se escribe?", "どう書きますか", "どう かきますか", "escuela"),
  // feelings / health / weather
  P("Estoy cansado", "疲れました", "つかれました", "sentimientos"),
  P("Estoy feliz", "うれしいです", "うれしいです", "sentimientos"),
  P("Estoy triste", "悲しいです", "かなしいです", "sentimientos"),
  P("Tengo sueño", "眠いです", "ねむいです", "sentimientos"),
  P("Estoy bien", "元気です", "げんきです", "sentimientos"),
  P("Me duele la cabeza", "頭が痛いです", "あたまが いたいです", "salud"),
  P("Estoy enfermo", "病気です", "びょうきです", "salud"),
  P("Necesito un médico", "医者が必要です", "いしゃが ひつようです", "salud"),
  P("Ayuda, por favor", "助けてください", "たすけて ください", "salud"),
  P("Hace calor", "暑いです", "あついです", "clima"),
  P("Hace frío", "寒いです", "さむいです", "clima"),
  P("Está lloviendo", "雨が降っています", "あめが ふっています", "clima"),
  P("Está nevando", "雪が降っています", "ゆきが ふっています", "clima"),
  P("Hace sol", "晴れています", "はれています", "clima"),
  P("Hoy hace buen tiempo", "今日はいい天気です", "きょうは いい てんきです", "clima"),
  // hobbies / home / time
  P("Me gusta la música", "音楽が好きです", "おんがくが すきです", "aficiones"),
  P("Me gusta el fútbol", "サッカーが好きです", "サッカーが すきです", "aficiones"),
  P("Me gusta viajar", "旅行が好きです", "りょこうが すきです", "aficiones"),
  P("Me gusta leer", "読書が好きです", "どくしょが すきです", "aficiones"),
  P("En mi tiempo libre", "暇なとき", "ひまな とき", "aficiones"),
  P("Vivo en España", "スペインに住んでいます", "スペインに すんでいます", "casa"),
  P("Mi casa", "私の家", "わたしの いえ", "casa"),
  P("Hoy", "今日", "きょう", "tiempo"), P("Mañana", "明日", "あした", "tiempo"),
  P("Ayer", "昨日", "きのう", "tiempo"), P("Ahora", "今", "いま", "tiempo"),
  P("Esta noche", "今夜", "こんや", "tiempo"),
  P("¿Qué hora es?", "今何時ですか", "いま なんじですか", "tiempo"),
  P("Espera un momento", "ちょっと待ってください", "ちょっと まって ください", "cortesia"),
  P("Claro", "もちろん", "もちろん", "cortesia"),
  P("No sé", "知りません", "しりません", "cortesia"),
  P("Quizás", "たぶん", "たぶん", "cortesia"),
];
// Single words for "¿cómo se dice X?" beyond the lesson.
export const WORDS = {
  casa: "いえ", perro: "いぬ", gato: "ねこ", comida: "たべもの", café: "コーヒー",
  cafe: "コーヒー", té: "おちゃ", te: "おちゃ", cerveza: "ビール", vino: "ワイン",
  pan: "パン", arroz: "ごはん", pescado: "さかな", carne: "にく", fruta: "くだもの",
  tren: "でんしゃ", avión: "ひこうき", avion: "ひこうき", coche: "くるま",
  bicicleta: "じてんしゃ", ciudad: "まち", pueblo: "むら", mar: "うみ",
  montaña: "やま", montana: "やま", río: "かわ", rio: "かわ", playa: "うみべ",
  escuela: "がっこう", trabajo: "しごと", oficina: "かいしゃ", tienda: "みせ",
  hotel: "ホテル", restaurante: "レストラン", hospital: "びょういん",
  familia: "かぞく", madre: "はは", padre: "ちち", hijo: "むすこ", hija: "むすめ",
  amigo: "ともだち", amiga: "ともだち", libro: "ほん", música: "おんがく",
  musica: "おんがく", película: "えいが", pelicula: "えいが", fútbol: "サッカー",
  futbol: "サッカー", deporte: "スポーツ", dinero: "おかね", precio: "ねだん",
  mañana: "あした", manana: "あした", noche: "よる", día: "ひ", dia: "ひ",
  semana: "しゅう", mes: "つき", año: "とし", ano: "とし", tiempo: "じかん",
  clima: "てんき", lluvia: "あめ", nieve: "ゆき", sol: "たいよう", flor: "はな",
  cerezo: "さくら", amor: "あい", feliz: "うれしい", triste: "かなしい",
  grande: "おおきい", pequeño: "ちいさい", bueno: "いい", malo: "わるい",
  nuevo: "あたらしい", viejo: "ふるい", rápido: "はやい", rapido: "はやい",
  lento: "おそい", caliente: "あつい", frío: "さむい", frio: "さむい",
  delicioso: "おいしい", bonito: "きれい", difícil: "むずかしい", dificil: "むずかしい",
  fácil: "やさしい", facil: "やさしい", sí: "はい", si: "はい", no: "いいえ",
  yo: "わたし", tú: "あなた", tu: "あなた", él: "かれ", ella: "かのじょ",
};
export const TOPICS = {
  comida: { ja: "食べ物について話しましょう", kana: "たべものについて はなしましょう",
    q: "¿Cuál es tu comida favorita?", teach: "Me gusta el sushi" },
  viaje: { ja: "旅行について話しましょう", kana: "りょこうについて はなしましょう",
    q: "¿Has estado en Japón o quieres ir?", teach: "Quiero ir a Tokio" },
  familia: { ja: "家族について話しましょう", kana: "かぞくについて はなしましょう",
    q: "¿Con quién vives?", teach: "Mi familia" },
  trabajo: { ja: "仕事について話しましょう", kana: "しごとについて はなしましょう",
    q: "¿A qué te dedicas?", teach: "Trabajo en una oficina" },
  aficiones: { ja: "趣味について話しましょう", kana: "しゅみについて はなしましょう",
    q: "¿Qué te gusta hacer en tu tiempo libre?", teach: "Me gusta la música" },
  clima: { ja: "天気について話しましょう", kana: "てんきについて はなしましょう",
    q: "¿Qué tiempo hace hoy donde estás?", teach: "Hoy hace buen tiempo" },
  saludos: { ja: "挨拶を練習しましょう", kana: "あいさつを れんしゅうしましょう",
    q: "¿Cómo saludas por la mañana en japonés?", teach: "Buenos días" },
  compras: { ja: "買い物について話しましょう", kana: "かいものについて はなしましょう",
    q: "¿Qué quieres comprar en Japón?", teach: "¿Cuánto cuesta?" },
  escuela: { ja: "日本語の勉強について話しましょう", kana: "にほんごの べんきょうについて はなしましょう",
    q: "¿Por qué estudias japonés?", teach: "Estudio japonés" },
  sentimientos: { ja: "気持ちについて話しましょう", kana: "きもちについて はなしましょう",
    q: "¿Cómo te sientes hoy?", teach: "Estoy feliz" },
};
const TOPIC_ALIAS = { comida: "comida", restaurante: "comida", viaje: "viaje", viajes: "viaje",
  japon: "viaje", familia: "familia", trabajo: "trabajo", aficiones: "aficiones",
  hobbies: "aficiones", hobby: "aficiones", clima: "clima", tiempo: "clima",
  saludos: "saludos", compras: "compras", escuela: "escuela", estudios: "escuela",
  sentimientos: "sentimientos", salud: "sentimientos", deporte: "aficiones",
  musica: "aficiones", cine: "aficiones" };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const phrase = es => PHRASEBOOK.find(p => p.es === es);
const teach = es => { const p = phrase(es); return p ? ` Frase útil: «${p.es}» = ${p.kana}.` : ""; };

export function matchConversation({ raw, q, state, tutor, now }) {
  const t = (ja, kana, es, extra = {}) => ({ ja, kana, es, answered: true, ...extra });
  const fav = { yuki: "el té matcha y los dulces de Kioto", ren: "el ramen, sin dudarlo",
    aoi: "el sushi y el helado de matcha" }[tutor.id] || "la comida japonesa";
  const hobby = { yuki: "leer y pasear por templos", ren: "correr y la fotografía",
    aoi: "el anime y cantar karaoke" }[tutor.id] || "hablar contigo";
  let m;

  // --- topic control -------------------------------------------------------
  if (/^(que temas|de que podemos hablar|temas|opciones)/.test(q))
    return t("いろいろ話せます", "いろいろ はなせます",
      "Podemos hablar de comida, viajes, familia, trabajo, aficiones, clima, compras o sentimientos. Di «hablemos de comida», por ejemplo.");
  m = q.match(/(?:hablemos de|quiero hablar de|hablar de|cambia(?:mos)? (?:de )?tema(?: a)?|tema:?)\s+([a-z]+)/);
  if (m && TOPIC_ALIAS[m[1]]) {
    const key = TOPIC_ALIAS[m[1]], tp = TOPICS[key];
    state.topic = key; state.pending = "topic:" + key;
    return t(tp.ja, tp.kana, `Vale, tema: ${key}. ${tp.q}${teach(tp.teach)}`, { topic: key });
  }
  if (/otro tema|cambia de tema|otra cosa/.test(q)) {
    const keys = Object.keys(TOPICS);
    const next = keys[(keys.indexOf(state.topic) + 1) % keys.length];
    state.topic = next; state.pending = "topic:" + next;
    return t(TOPICS[next].ja, TOPICS[next].kana,
      `Cambiamos a ${next}. ${TOPICS[next].q}${teach(TOPICS[next].teach)}`, { topic: next });
  }
  m = q.match(/vocabulario de ([a-z]+)|palabras de ([a-z]+)/);
  if (m) {
    const key = TOPIC_ALIAS[m[1] || m[2]];
    const list = PHRASEBOOK.filter(p => p.topic === key).slice(0, 4);
    if (list.length) return t("どうぞ", "どうぞ",
      `Vocabulario de ${key}: ` + list.map(p => `«${p.es}» = ${p.kana}`).join(" · ") + ".");
  }
  if (/dame una (frase|palabra)|ensename (algo|una)|frase nueva|palabra nueva/.test(q)) {
    state.phraseIdx = ((state.phraseIdx || 0) + 7) % PHRASEBOOK.length;
    const p = PHRASEBOOK[state.phraseIdx];
    return t(p.ja, p.kana, `Frase nueva (${p.topic}): «${p.es}» = ${p.kana}. Repítela.`);
  }
  if (/numeros|cuenta hasta|contar/.test(q))
    return t("一、二、三、四、五、六、七、八、九、十",
      "いち、に、さん、し、ご、ろく、なな、はち、きゅう、じゅう",
      "Números 1-10: 1 いち, 2 に, 3 さん, 4 し/よん, 5 ご, 6 ろく, 7 なな, 8 はち, 9 きゅう, 10 じゅう.");
  if (/colores/.test(q))
    return t("赤、青、白、黒、緑、黄色", "あか、あお、しろ、くろ、みどり、きいろ",
      "Colores: rojo あか, azul あお, blanco しろ, negro くろ, verde みどり, amarillo きいろ. ¿Cuál es tu color favorito?");
  if (/dias de la semana/.test(q))
    return t("月曜、火曜、水曜、木曜、金曜、土曜、日曜",
      "げつよう、かよう、すいよう、もくよう、きんよう、どよう、にちよう",
      "Días: lunes げつようび, martes かようび, miércoles すいようび, jueves もくようび, viernes きんようび, sábado どようび, domingo にちようび.");

  // --- user statements (memory + empathy + teach) --------------------------
  m = q.match(/(?:vivo en|soy de|vengo de|mi ciudad es)\s+(.+)$/);
  if (m && m[1].length < 40) {
    state.city = cap(m[1]); state.pending = null;
    return t("そうですか", "そうですか",
      `¿${state.city}? Qué bien. En japonés: 「${state.city}に住んでいます」 (…ni sunde imasu = vivo en…). ¿Te gusta vivir allí?`,
      { pending: "yesno:city" });
  }
  m = q.match(/(?:trabajo (?:como|de)|mi trabajo es|me dedico a)\s+(.+)$/);
  if (m) { state.job = m[1]; state.pending = null;
    return t("そうですか、すごいですね", "そうですか、すごいですね",
      `Trabajas de ${m[1]}. «Trabajo» es しごと (shigoto). ¿Te gusta tu trabajo?`, { pending: "yesno:job" }); }
  m = q.match(/^soy (programador|programadora|profesor|profesora|medico|medica|ingeniero|ingeniera|estudiante|disenador|disenadora|vendedor|vendedora|cocinero|cocinera|enfermero|enfermera)$/);
  if (m) { state.job = m[1];
    return t("そうですか", "そうですか", `Eres ${m[1]}. «Soy…» en japonés termina en です (desu). ¿Trabajas mucho?`,
      { pending: "yesno:workload" }); }
  m = q.match(/tengo (\d{1,3}) anos/);
  if (m) { state.age = +m[1];
    return t(`${m[1]}歳ですね`, `${m[1]}さいですね`, `Tienes ${m[1]} años: ${m[1]}さいです. Yo no digo mi edad, es secreto. ¿Cuándo es tu cumpleaños?`); }
  m = q.match(/(?:mi comida favorita es|me encanta(?:n)?|me gusta(?:n| mucho)?)\s+(.+)$/);
  if (m && !/^(hablar|practicar|estudiar)/.test(m[1])) {
    state.likes = m[1]; state.pending = null;
    const w = WORDS[m[1].replace(/^(el|la|los|las) /, "")];
    return t("いいですね", "いいですね",
      `A ti te gusta ${m[1]}${w ? ` (${w} en japonés)` : ""}. A mí, ${fav}. 「好きです」(suki desu) = me gusta. ¿Y qué no te gusta?`,
      { pending: "dislike" });
  }
  m = q.match(/(?:no me gusta(?:n)?|odio|detesto)\s+(.+)$/);
  if (m) return t("そうですか", "そうですか",
    `No te gusta ${m[1]}: 「好きじゃないです」(suki ja nai desu). Entendido, lo evito.`);
  if (/tengo (un|una|dos|tres|\d+) (hijo|hija|hijos|hijas|perro|gato)/.test(q))
    return t("そうですか、いいですね", "そうですか、いいですね",
      `Qué bien.${teach(q.includes("perro") ? "Tengo un perro" : q.includes("gato") ? "Tengo un gato" : q.includes("hija") ? "Tengo una hija" : "Tengo un hijo")} ¿Cómo se llama?`);
  if (/estoy casad|tengo (mujer|marido|esposa|esposo)/.test(q))
    return t("結婚しているんですね", "けっこんしているんですね",
      `Estás casado/a.${teach("Estoy casado")} ¿Tu pareja habla japonés?`, { pending: "yesno:partner_ja" });
  if (/(he estado en japon|fui a japon|viaje a japon)/.test(q))
    return t("日本に行ったんですね", "にほんに いったんですね",
      "¡Has estado en Japón! ¿Qué ciudad te gustó más: Tokio, Kioto, Osaka…?");
  if (/(nunca he estado|no he estado|quiero (ir|viajar) a japon|quiero conocer japon)/.test(q))
    return t("日本に行きたいんですね", "にほんに いきたいんですね",
      `Ojalá vayas pronto.${teach("Quiero ir a Tokio")} ¿Qué quieres ver primero?`);
  if (/estudio japones|aprendo japones|estoy aprendiendo/.test(q))
    return t("すごいですね", "すごいですね",
      `Estudias japonés, me alegro.${teach("Estudio japonés")} ¿Por qué lo estudias?`);
  if (/hablo (espanol|ingles|catalan|frances)/.test(q))
    return t("そうですか", "そうですか", `Hablas ${q.match(/hablo (\w+)/)[1]}. Yo te ayudo con el japonés, paso a paso.`);
  if (/estoy (cansad|agotad)/.test(q))
    return t("お疲れさまです", "おつかれさまです",
      `Estás cansado/a.${teach("Estoy cansado")} Descansa un poco; practicamos suave hoy.`);
  if (/estoy (feliz|content|bien|muy bien|genial|de maravilla)/.test(q))
    return t("よかったですね", "よかったですね", `¡Me alegro!${teach("Estoy feliz")} ¿Qué ha pasado de bueno?`);
  if (/estoy (triste|mal|deprimid|preocupad)/.test(q))
    return t("大丈夫ですか", "だいじょうぶですか",
      `Siento que estés así.${teach("Estoy triste")} ¿Quieres contarme qué pasa, o prefieres distraerte practicando?`);
  if (/tengo sueno|estoy dormid/.test(q))
    return t("眠いんですね", "ねむいんですね", `Tienes sueño.${teach("Tengo sueño")} ¿Dormiste mal anoche?`);
  if (/tengo hambre/.test(q))
    return t("お腹が空いたんですね", "おなかが すいたんですね",
      `Tienes hambre.${teach("Tengo hambre")} ¿Qué quieres comer?`, { pending: "food_want" });
  if (/tengo sed/.test(q))
    return t("喉が渇いたんですね", "のどが かわいたんですね",
      `Tienes sed.${teach("Tengo sed")} ¿Agua, té o café?`);
  if (/(me duele|estoy enfermo|estoy mala|estoy malo|me encuentro mal)/.test(q))
    return t("お大事に", "おだいじに",
      `Cuídate, por favor.${teach("Me duele la cabeza")} Si es serio, ve al médico: びょういん (hospital).`);
  if (/hace (mucho )?(sol|calor|frio)|esta (lloviendo|nevando|nublado)|hace buen tiempo|hace mal tiempo/.test(q)) {
    const key = /lloviendo/.test(q) ? "Está lloviendo" : /nevando/.test(q) ? "Está nevando"
      : /calor/.test(q) ? "Hace calor" : /frio/.test(q) ? "Hace frío" : "Hace sol";
    return t(phrase(key).ja, phrase(key).kana,
      `Entiendo: ${key.toLowerCase()}.${teach(key)} ¿Te gusta ese tiempo?`, { pending: "yesno:weather" });
  }
  if (/en mi tiempo libre|mi hobby es|mi aficion es/.test(q))
    return t("いい趣味ですね", "いい しゅみですね",
      `Buen hobby. A mí me gusta ${hobby}. 「趣味」(しゅみ, shumi) = afición.`);
  if (/^(manana|hoy) (voy|ire|tengo|trabajo)\b/.test(q))
    return t("そうですか", "そうですか",
      `Vale: «${raw}». «Mañana» es あした, «hoy» es きょう. ¿Qué es lo que más te apetece de eso?`);

  // --- questions about the tutor -------------------------------------------
  if (/cuantos anos tienes|que edad tienes|tu edad/.test(q))
    return t("秘密です", "ひみつです",
      "Mi edad es secreta. Para preguntar la edad: 何歳ですか (nan-sai desu ka). ¿Y tú, cuántos tienes?");
  if (/cuando es tu cumpleanos|tu cumpleanos/.test(q))
    return t("誕生日は秘密です", "たんじょうびは ひみつです",
      "Mi cumpleaños también es secreto. «Cumpleaños» = たんじょうび (tanjōbi).");
  if (/que te gusta(?! comer)|tus gustos|tu hobby|tus aficiones|que haces en tu tiempo libre/.test(q))
    return t("趣味は読書です", "しゅみは どくしょです",
      `Me gusta ${hobby}, y también ${fav}. ¿Y a ti qué te gusta?`, { pending: "likes" });
  if (/comida favorita|que te gusta comer|plato favorito/.test(q))
    return t("好きな食べ物は寿司です", "すきな たべものは すしです",
      `Mi comida favorita es ${fav}. ¿Cuál es la tuya?`, { pending: "likes" });
  if (/color favorito/.test(q))
    return t("青が好きです", "あおが すきです", "Mi color favorito es el azul: あお. ¿Y el tuyo?");
  if (/animal favorito|te gustan los (gatos|perros|animales)/.test(q))
    return t("猫が好きです", "ねこが すきです", "Me gustan los gatos: ねこ. ¿Tienes mascota?");
  if (/tienes (hijos|familia|hermanos|mascota|perro|gato)/.test(q))
    return t("日本に家族がいます", "にほんに かぞくが います",
      "Mi familia está en Japón; hablamos mucho. ¿Y tu familia, es grande o pequeña?");
  if (/estas casad|tienes (novio|novia|pareja|marido|mujer)/.test(q))
    return t("秘密です", "ひみつです", "Eso es secreto, je. Mejor hablemos de ti: ¿estás casado/a?");
  if (/donde trabajas|tu trabajo|a que te dedicas|eres profesora|eres profesor/.test(q))
    return t("日本語の先生です", "にほんごの せんせいです",
      `Soy tu tutora de japonés en esta llamada; enseño desde Japón. ¿A qué te dedicas tú?`,
      { pending: "job" });
  if (/hablas (espanol|ingles)|que idiomas/.test(q))
    return t("スペイン語を少し話します", "スペインごを すこし はなします",
      "Hablo un poco de español para corregirte, y japonés nativo. «Idioma» = ことば (kotoba).");
  if (/eres (un )?(robot|ia|inteligencia artificial|humana|humano|real|virtual)/.test(q))
    return t("アプリの先生です", "アプリの せんせいです",
      "Soy una tutora virtual de esta app, no una persona real. Pero la práctica sí es real.");
  if (/que (estas haciendo|haces ahora|haces)/.test(q))
    return t("あなたと話しています", "あなたと はなしています",
      "Estoy hablando contigo y preparando tu práctica. ¿Qué haces tú hoy?");
  if (/estas ocupada|tienes tiempo|puedes ayudarme|ayudame/.test(q))
    return t("もちろん、大丈夫です", "もちろん、だいじょうぶです",
      "Claro, tengo tiempo para ti. Dime qué necesitas: una frase, vocabulario o conversación.");
  if (/(te gusta|te gustan) (espana|el futbol|el anime|el manga|la musica|viajar)/.test(q))
    return t("はい、好きです", "はい、すきです",
      `Sí, me gusta. 「好きです」(suki desu). ¿Y a ti?`, { pending: "yesno:liking" });
  if (/eres (muy )?(guapa|guapo|inteligente|amable|simpatica|simpatico|buena)/.test(q))
    return t("ありがとうございます", "ありがとうございます",
      "¡Gracias, qué amable! «Amable» en japonés es やさしい (yasashii). Seguimos practicando.");
  if (/te quiero|me caes bien|eres mi amiga/.test(q))
    return t("ありがとう、うれしいです", "ありがとう、うれしいです",
      "Me caes bien tú también. Sigamos como tutor y alumno, ¿vale?");

  // --- Japan / Spain facts (stable, no live data) ---------------------------
  if (/capital de japon/.test(q))
    return t("東京です", "とうきょうです", "La capital de Japón es Tokio: とうきょう.");
  if (/capital de espana/.test(q))
    return t("マドリードです", "マドリードです", "La capital de España es Madrid: マドリード.");
  if (/moneda de japon|que moneda/.test(q))
    return t("円です", "えんです", "La moneda de Japón es el yen: えん (en). 100 yenes ≈ una moneda grande plateada.");
  if (/idioma de japon|que idioma.*japon/.test(q))
    return t("日本語です", "にほんごです", "En Japón se habla japonés: にほんご (nihongo).");
  if (/montana mas alta|monte fuji|fuji/.test(q))
    return t("富士山です", "ふじさんです", "La montaña más alta de Japón es el monte Fuji: ふじさん.");
  if (/comida tipica|plato tipico|que se come en japon/.test(q))
    return t("寿司とラーメンです", "すしと ラーメンです",
      "Platos típicos: sushi すし, ramen ラーメン, tempura てんぷら, miso みそ. ¿Cuál quieres probar?");
  if (/tren bala|shinkansen/.test(q))
    return t("新幹線です", "しんかんせんです",
      "El tren bala es el shinkansen: しんかんせん. Muy puntual; Tokio–Kioto en unas 2 horas y cuarto.");
  if (/cerezo|sakura|flor de cerezo/.test(q))
    return t("桜です", "さくらです", "La flor del cerezo es sakura: さくら. Florece en primavera, sobre todo a finales de marzo/abril.");
  if (/que (ciudad|sitio).*(visitar|recomiendas)|donde ir en japon/.test(q))
    return t("京都がおすすめです", "きょうとが おすすめです",
      "Te recomiendo Kioto por los templos y Tokio por la energía. おすすめ (osusume) = recomendación. ¿Prefieres ciudad o naturaleza?");
  if (/que tiempo hace|como esta el tiempo|va a llover|hace frio en japon/.test(q))
    return t("今日の天気は分かりません", "きょうの てんきは わかりません",
      "Sin conexión no tengo el tiempo en directo, no te lo invento. Frases: hace sol はれ, llueve あめ, hace frío さむい. ¿Qué tiempo hace donde estás?",
      { pending: "weather" });

  // --- learning Japanese -----------------------------------------------------
  if (/hiragana/.test(q))
    return t("ひらがなは46あります", "ひらがなは 46 あります",
      "El hiragana tiene 46 caracteres básicos y es lo primero que se aprende. Ej.: あ い う え お.");
  if (/katakana/.test(q))
    return t("カタカナです", "カタカナです",
      "El katakana se usa para palabras extranjeras: コーヒー (café), テレビ (tele).");
  if (/kanji/.test(q))
    return t("漢字です", "かんじです",
      "Los kanji vienen del chino y aportan significado: 山 montaña, 川 río, 人 persona. Se aprenden poco a poco.");
  if (/particula|wa y ga|diferencia.*(wa|ga|o|ni)/.test(q))
    return t("助詞は大切です", "じょしは たいせつです",
      "Partículas clave: は marca el tema, が el sujeto, を el objeto, に destino/hora, で lugar/medio. Ej.: わたしは すしを たべます.");
  if (/orden de|estructura de la frase|sujeto verbo/.test(q))
    return t("動詞は最後です", "どうしは さいごです",
      "En japonés el verbo va al final: «Yo sushi como» = わたしは すしを たべます.");
  if (/jlpt|niveles de japones|examen/.test(q))
    return t("N5からN1まであります", "エヌごから エヌいちまで あります",
      "El JLPT va de N5 (básico) a N1 (avanzado). Empezamos por N5: saludos, números, frases cortas.");
  if (/es dificil.*japones|japones es dificil/.test(q))
    return t("少し難しいです", "すこし むずかしいです",
      "Al principio cuesta por la escritura, pero la pronunciación es regular y no hay género ni plurales. Poco a poco: すこしずつ.");
  if (/como (estudio|aprender|mejorar)|consejo.*estudiar|cuanto tiempo.*aprender/.test(q))
    return t("毎日少しずつ", "まいにち すこしずつ",
      "Consejo: 10 minutos diarios hablando en voz alta valen más que una hora a la semana. まいにち すこしずつ = cada día, poco a poco.");
  if (/pronuncia|pronunciacion|acento/.test(q))
    return t("ゆっくり言いましょう", "ゆっくり いいましょう",
      "La pronunciación japonesa es muy regular: cada kana suena casi siempre igual. Repite conmigo despacio la frase de la lección.");
  if (/en (un )?restaurante|como pido|pedir comida/.test(q))
    return t("これをください", "これを ください",
      `En un restaurante: «esto, por favor» = これをください.${teach("La cuenta, por favor")}`);
  if (/en (un )?hotel|en la tienda|comprar/.test(q))
    return t("いくらですか", "いくらですか",
      `Útil comprando: «¿cuánto cuesta?» = いくらですか.${teach("¿Aceptan tarjeta?")}`);
  if (/habla en japones|en japones por favor|solo japones/.test(q))
    return t("はい、日本語で話しましょう", "はい、にほんごで はなしましょう",
      "Vale, más japonés y menos español desde ahora. わかりましたか (¿entendido?)");
  if (/habla en espanol|en espanol por favor/.test(q))
    return t("はい、スペイン語で説明します", "はい、スペインごで せつめいします",
      "Vale, te explico en español y practicamos las frases en japonés.");
  if (/mas rapido|habla rapido/.test(q))
    return t("はい、速く話します", "はい、はやく はなします", "Vale, un poco más rápido.", { fast: true });
  if (/^(vale|de acuerdo|claro|por supuesto|entendido|perfecto|genial|bien)$/.test(q))
    return t("よかったです", "よかったです", "Perfecto. Seguimos: pregúntame algo o practica el objetivo.");
  if (/^(perdon|lo siento|disculpa)$/.test(q))
    return t("大丈夫です", "だいじょうぶです", `No pasa nada.${teach("No pasa nada")}`);
  if (/espera|un momento|un segundo/.test(q))
    return t("はい、待ちます", "はい、まちます", `Te espero.${teach("Espera un momento")}`);
  if (/^(no se|no lo se|quizas|tal vez|depende)$/.test(q))
    return t("そうですか", "そうですか", "Vale, sin presión. «No sé» = しりません. ¿Cambiamos de tema? Di «otro tema».");

  // --- Japanese / romaji input ----------------------------------------------
  const jaIn = [
    [/おはよう|ohayou?/, "おはようございます", "おはようございます", "Buenos días. おはようございます (ohayō gozaimasu), formal."],
    [/こんばんは|konbanwa/, "こんばんは", "こんばんは", "Buenas noches (al llegar). こんばんは (konbanwa)."],
    [/おやすみ|oyasumi/, "おやすみなさい", "おやすみなさい", "Buenas noches (al irse a dormir). おやすみなさい (oyasuminasai)."],
    [/元気ですか|genki desu ka/, "元気です、ありがとう", "げんきです、ありがとう", "Estoy bien, gracias. ¿Y tú?"],
    [/名前は何|なまえは|namae wa|onamae/, "私は先生です", "わたしは せんせいです", `Me llamo ${tutor.name}. なまえ (namae) = nombre. ¿Y tú?`],
    [/どこから|doko kara/, "京都から来ました", "きょうとから きました", "Soy de Kioto. ¿De dónde eres tú?"],
    [/何が好き|なにがすき|nani ga suki/, "食べ物が好きです", "たべものが すきです", `Me gusta ${fav}. ¿Y a ti?`],
    [/すみません|sumimasen/, "はい、何ですか", "はい、なんですか", "Sí, dime. すみません sirve para «perdón» y para llamar la atención."],
    [/分かりません|わかりません|wakarimasen/, "大丈夫です、ゆっくり言います", "だいじょうぶです、ゆっくり いいます", "Sin problema, lo repito despacio. ¿Qué parte no entiendes?"],
    [/もう一度|もういちど|mou ichido/, "はい、もう一度言います", "はい、もういちど いいます", "Vale, lo repito."],
    [/ゆっくり|yukkuri/, "はい、ゆっくり話します", "はい、ゆっくり はなします", "Vale, más despacio."],
    [/いくら|ikura/, "いくらですか", "いくらですか", "«¿Cuánto cuesta?» = いくらですか (ikura desu ka)."],
    [/おいしい|oishii/, "おいしいですね", "おいしいですね", "Está delicioso, ¿verdad? おいしい (oishii)."],
    [/暑い|あつい|atsui/, "暑いですね", "あついですね", "Hace calor, ¿eh? あつい (atsui)."],
    [/寒い|さむい|samui/, "寒いですね", "さむいですね", "Hace frío, ¿eh? さむい (samui)."],
    [/疲れた|つかれた|tsukareta/, "お疲れさまです", "おつかれさまです", "Estás cansado/a. Descansa un poco."],
    [/眠い|ねむい|nemui/, "眠いんですね", "ねむいんですね", "Tienes sueño. ¿Dormiste mal?"],
    [/お腹が空|おなかがす|onaka.*suita/, "何が食べたいですか", "なにが たべたいですか", "Tienes hambre. ¿Qué quieres comer?"],
    [/大丈夫|だいじょうぶ|daijoubu|daijobu/, "よかったです", "よかったです", "Me alegro de que estés bien. だいじょうぶ (daijōbu)."],
    [/頑張|がんば|ganbatte/, "ありがとう、頑張ります", "ありがとう、がんばります", "¡Gracias, me esforzaré! 頑張って (ganbatte) = ¡ánimo!"],
    [/いただきます|itadakimasu/, "どうぞ、召し上がれ", "どうぞ、めしあがれ", "¡Buen provecho! いただきます se dice antes de comer."],
    [/ごちそうさま|gochisou/, "よかったです", "よかったです", "ごちそうさまでした: gracias por la comida, al terminar."],
    [/ただいま|tadaima/, "お帰りなさい", "おかえりなさい", "¡Bienvenido a casa! ただいま → おかえりなさい."],
    [/また明日|またあした|mata ashita/, "また明日", "また あした", "Hasta mañana. またあした (mata ashita)."],
    [/日本語|にほんご|nihongo/, "日本語を練習しましょう", "にほんごを れんしゅうしましょう", "Practiquemos japonés: にほんご."],
    [/スペイン語|supeingo/, "スペイン語ですね", "スペインごですね", "Español = スペインご (supeingo)."],
    [/英語|えいご|eigo/, "英語ですね", "えいごですね", "Inglés = えいご (eigo)."],
    [/好きです|すきです|suki desu/, "いいですね", "いいですね", "Te gusta, ¿eh? すきです (suki desu). ¿Qué te gusta?"],
    [/食べたい|たべたい|tabetai/, "何が食べたいですか", "なにが たべたいですか", "Quieres comer algo. ¿El qué?"],
    [/行きたい|いきたい|ikitai/, "どこに行きたいですか", "どこに いきたいですか", "Quieres ir a algún sitio. ¿Adónde?"],
    [/ありがとう|arigatou?/, "どういたしまして", "どういたしまして", "De nada."],
    [/はい$|^hai$/, "はい", "はい", "Sí: はい (hai)."],
    [/いいえ|^iie$/, "そうですか", "そうですか", "No: いいえ (iie). Vale."],
  ];
  for (const [re, ja, kana, es] of jaIn) if (re.test(q) || re.test(raw || ""))
    return t(ja, kana, es);

  // --- follow-ups: yes/no, reciprocal, pending question ----------------------
  if (/^(y tu|y usted|y a ti|tu tambien)$/.test(q)) {
    if (state.topic === "comida") return t("私も好きです", "わたしも すきです", `A mí me gusta ${fav}.`);
    if (state.topic === "aficiones") return t("私の趣味は読書です", "わたしの しゅみは どくしょです", `A mí me gusta ${hobby}.`);
    return t("私は元気です", "わたしは げんきです", "Yo estoy bien, gracias. ¿Seguimos con este tema u otro?");
  }
  if (/^(yo tambien|a mi tambien|igual|lo mismo)$/.test(q))
    return t("私もです", "わたしもです", "¡Coincidimos! 「私も」(わたしも, watashi mo) = yo también.");
  if (/^(si|claro que si|por supuesto que si)$/.test(q)) {
    const p = state.pending; state.pending = null;
    if (p === "yesno:city") return t("よかったです", "よかったです", `Me alegro de que te guste ${state.city || "tu ciudad"}. ¿Qué es lo mejor de allí?`);
    if (p === "yesno:job" || p === "yesno:workload") return t("よかったです", "よかったです", "Me alegro. しごと (shigoto) = trabajo. ¿Trabajas desde casa o en oficina?");
    if (p === "yesno:partner_ja") return t("すごいですね", "すごいですね", "Qué suerte, podéis practicar juntos en casa.");
    if (p === "yesno:weather") return t("よかったです", "よかったです", "Me alegro. てんき (tenki) = tiempo/clima.");
    if (p === "yesno:practice") return t("練習しましょう", "れんしゅうしましょう", "Vale: repite la frase del objetivo de la lección, en voz alta.");
    if (p === "yesno:liking") return t("同じですね", "おなじですね", "Coincidimos. 「同じ」(おなじ, onaji) = lo mismo.");
    return t("はい、分かりました", "はい、わかりました", "Vale, entendido. ¿De qué hablamos ahora? Di «temas» si quieres ideas.");
  }
  if (/^(no|no gracias|que va)$/.test(q)) {
    const p = state.pending; state.pending = null;
    if (p?.startsWith("yesno")) return t("そうですか", "そうですか", "Vale, entendido. Sin problema: cambiamos de tema si quieres.");
    return t("そうですか", "そうですか", "Vale. ¿Prefieres otro tema? Di «otro tema».");
  }
  if (state.pending && !["quiz","free_answer"].includes(state.pending) && q.length <= 42 && !/^(que|como|donde|cuando|por que|quien|cuanto|cual|quiero|manana|ayer|hoy|voy|tengo|me gusta|trabajo)\b/.test(q)) {
    const p = state.pending; state.pending = null;
    const heard = (raw || "").trim().replace(/[¿?¡!.]/g, "");
    if (p === "job") { state.job = q;
      return t("そうですか", "そうですか", `Trabajas de ${heard}. しごと (shigoto) = trabajo. ¿Te gusta?`, { pending: "yesno:job" }); }
    if (p === "likes" || p === "food_want" || p === "topic:comida")
      return t("いいですね", "いいですね", `«${heard}», buena elección. A mí, ${fav}. ¿Lo comes a menudo?`);
    if (p === "dislike") return t("分かりました", "わかりました", `Entendido: ${heard}, no. Lo evito.`);
    if (p === "weather" || p === "topic:clima")
      return t("そうですか", "そうですか", `Vale: ${heard}. Frase: きょうは いい てんきです (hoy hace buen tiempo).`);
    if (p === "topic:viaje") return t("いいですね", "いいですね", `«${heard}». りょこう (ryokō) = viaje. ¿Cuándo quieres ir?`);
    if (p === "topic:familia") return t("そうですか", "そうですか", `Entendido: ${heard}. かぞく (kazoku) = familia.`);
    if (p === "topic:trabajo") { state.job = q;
      return t("そうですか", "そうですか", `Vale: ${heard}. しごと = trabajo. ¿Te gusta?`, { pending: "yesno:job" }); }
    if (p === "topic:aficiones") return t("いい趣味ですね", "いい しゅみですね", `«${heard}», buen hobby. A mí me gusta ${hobby}.`);
    if (p === "topic:compras") return t("いいですね", "いいですね", `«${heard}». Recuerda: いくらですか (¿cuánto cuesta?).`);
    if (p === "topic:escuela") return t("すごいですね", "すごいですね", `Buen motivo: ${heard}. がんばって (¡ánimo!)`);
    if (p === "topic:sentimientos" || p === "how_are_you")
      return t("そうですか", "そうですか", `Vale: ${heard}. きもち (kimochi) = sentimientos. Gracias por contármelo.`);
    if (p === "topic:saludos") return t("そうです", "そうです", `Eso es: ${heard}. Por la mañana: おはようございます.`);
  }
  return null;
}
export const TOPIC_KEYS = Object.keys(TOPICS);
