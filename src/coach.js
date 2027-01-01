// Coherent deterministic coach: answers the user's actual question FIRST,
// then (only then) steers back to the lesson goal. No network, no invented
// curriculum: unknown input is admitted, never answered with a drill prompt.
// An LLM provider can replace this behind the same turn contract:
// {ja,kana,es/es_exact,explanation_es,spoken_ja,alignment,
//  correction_es,score,xp,answered,next_prompt,hint,done}
// ja/kana/es are ONE aligned sentence (natural kanji / hiragana reading /
// exact Spanish); every other word lives in explanation_es. See alignment.js.
import { findPhrase, scenarioTurn, shadowScore } from "./core.js?v=20270101-live15";
import { PHRASEBOOK, WORDS, matchConversation } from "./conversation.js?v=20270101-live15";
import { detectCorrection, engage, estimateLevel, focusWords, levelLabel } from "./adaptive.js?v=20270101-live15";
import { lookupWord, REVERSE_INDEX, matchKnowledge, compose, japaneseNumber } from "./knowledge.js?v=20270101-live15";
import { isSearchableQuestion, searchRelevance } from "./live.js?v=20270101-live15";
import { alignTurn, hourReading, minuteReading, stripMarkdown } from "./alignment.js?v=20270101-live15";

const fold = s => (s || "").toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ").trim();

export { stripMarkdown };

export function createCoach({ phrases = [], tutor, scenario, now = () => new Date(), ai = null, live = null, profile = null }) {
  const state = { step: 0, userName: profile?.facts?.userName || null,
    turns: profile?.turns || 0, last: null, pending: null, topic: null, phraseIdx: 0,
    history: (profile?.messages || []).slice(-24).map(m => ({
      role: m.role === "tutor" ? "assistant" : "user", content: m.text })),
    lastUser: "", levelScore: profile?.levelScore ?? 10, xp: profile?.xp || 0,
    errors: structuredClone(profile?.errors || []),
    city: profile?.facts?.city || null, job: profile?.facts?.job || null,
    likes: profile?.facts?.likes || null, context: null, topicInput: null };
  const steps = scenario?.steps || [];
  const dueError = () => state.errors.find(e => (e.dueTurn ?? 0) <= state.turns && (e.mastered || 0) < 2);
  const goalPrompt = () => dueError()
    ? `Repite para fijarlo: «${dueError().right}».`
    : `Nivel ${levelLabel(state.levelScore)}. Conversación libre: di lo que quieras.`;
  const turn = (ja, kana, es, extra = {}) => {
    const correction = extra.correction_es !== undefined ? null : detectCorrection(state.lastUser);
    let masteredError = null;
    const due = dueError();
    if (due && state.lastUser && !correction &&
        state.lastUser.toLowerCase().includes(String(due.right).toLowerCase().slice(0, 18))) {
      masteredError = due.key; due.mastered = (due.mastered || 0) + 1; due.dueTurn = state.turns + 8;
    }
    if (correction) {
      const old = state.errors.find(e => e.key === correction.key);
      if (old) Object.assign(old, correction, { count: (old.count || 1) + 1, dueTurn: state.turns + 2 });
      else state.errors.push({ ...correction, count: 1, mastered: 0, dueTurn: state.turns + 2 });
    }
    state.levelScore = estimateLevel(state.lastUser, state.levelScore, extra.score ?? null);
    if (extra.correction_es) extra = { ...extra, correction_es: stripMarkdown(extra.correction_es) };
    // `es` here is the explanation; alignTurn derives the exact Spanish
    // translation of the Japanese sentence and keeps the two apart.
    // Engagement (jokes / follow-up questions) only ever joins the
    // explanation, never the exact translation.
    const explanation = extra.engage === false
      ? stripMarkdown(extra.explanation_es || es)
      : engage(stripMarkdown(extra.explanation_es || es), state.turns);
    const aligned = alignTurn({ ja, kana, es: explanation,
      es_exact: extra.es_exact, spoken_ja: extra.spoken_ja }, { phrases });
    const { es_exact, explanation_es, spoken_ja, alignment, engage: _engage, ...rest } = extra;
    const r = { ok: true, ...aligned,
      correction_es: correction?.es || null, score: null, xp: 2,
      answered: true, done: false, hint: null, levelScore: state.levelScore,
      level: levelLabel(state.levelScore),
      focusWords: focusWords(aligned.ja + " " + state.lastUser, aligned.kana),
      error: correction, masteredError,
      facts: { userName: state.userName, city: state.city, job: state.job, likes: state.likes },
      next_prompt: goalPrompt(), ...rest };
    if (correction && !extra.correction_es) r.correction_es = correction.es;
    r.focusWords = extra.focusWords || r.focusWords;
    if (extra.pending !== undefined) state.pending = extra.pending;
    if (state.lastUser && !extra.keepContext) {
      state.context = { input: state.lastUser, es: r.explanation_es,
        explanation_es: r.explanation_es, es_exact: r.es_exact,
        ja: r.ja, kana: r.kana, spoken_ja: r.spoken_ja };
      state.topicInput = state.lastUser;
    }
    state.xp += Math.max(0, +r.xp || 0);
    state.last = r; state.turns++;
    if (state.lastUser) { state.history.push({ role: "user", content: state.lastUser },
      { role: "assistant", content: `${r.ja} (${r.es_exact}) ${r.explanation_es}`.trim() });
      state.history = state.history.slice(-24); }
    return r;
  };

  function answer(raw) {
    const q = fold(raw), heard = (raw || "").trim(); state.lastUser = heard;
    if (!q) return turn("もう一度お願いします", "もういちど おねがいします",
      "No te he oído. Habla o escribe algo.", { answered: false });

    if (state.pending === "level-test-offer" && /^(si|vale|claro|ok|vamos|adelante)$/.test(q))
      return turn("では、テストです", "では、テストです",
        "Mini-evaluación 1/3: di en japonés «quiero comer sushi». Escríbelo o dilo como puedas.",
        { pending: "level-test-1", source: "local-level" });
    if (state.pending?.startsWith("level-test-") && state.pending !== "level-test-offer") {
      const stepN = Number(state.pending.at(-1));
      const checks = [/すし.*(たべたい|食べたい)|sushi.*tabetai/i,
        /きょう.*(さむい|寒い)|kyou.*samui/i, /えき.*どこ|駅.*どこ|eki.*doko/i];
      const ok = checks[stepN - 1]?.test(heard);
      state.levelTestScore = (state.levelTestScore || 0) + (ok ? 1 : 0);
      const feedback = ok ? "Correcto." : ["Era: すしが たべたいです.", "Era: きょうは さむいです.",
        "Era: えきは どこですか."][stepN - 1];
      if (stepN < 3)
        return turn(ok ? "正解です" : "惜しいです", ok ? "せいかいです" : "おしいです",
          `${feedback} Mini-evaluación ${stepN + 1}/3: ${stepN === 1 ? "di «hoy hace frío»" : "pregunta «¿dónde está la estación?»"} en japonés.`,
          { pending: `level-test-${stepN + 1}`, source: "local-level" });
      const score = state.levelTestScore; state.levelTestScore = 0;
      state.levelScore = Math.max(5, Math.min(95, 12 + score * 22));
      return turn("テスト終わりです", "テスト おわりです",
        `${feedback} Resultado: ${score}/3. Nivel estimado ahora: ${levelLabel(state.levelScore)} (${state.levelScore}/100). ${score === 3 ? "Puedes pasar a frases con pasado y razones." : score ? "Sigue con frases cortas y partículas は/が/を." : "Empezamos por saludos, gustos y deseos con 〜たい."}`,
        { pending: null, source: "local-level" });
    }

    // Context follow-ups: pronouns/ellipsis refer to the previous turn.
    // Never send these to search and never invent a new topic for them.
    const ctx = state.context;
    const correctionTo = heard.match(/^(?:no[, ]*)?(?:me refer[ií]a a|quiero decir|no eso[, ]*|mejor dicho[, ]*)(.+?)[?¿.!]*$/i);
    if (correctionTo) {
      const topic = correctionTo[1].trim();
      return turn("あ、そっちですね", "あ、そっちですね",
        `Perdona, te entendí mal. Dejamos «${ctx?.input || "lo anterior"}» y hablamos de «${topic}». Cuéntame qué quieres saber o decir de ${topic}, y lo practicamos en japonés.`,
        { pending: "clarified-topic" });
    }
    if (/^(cambiando de tema|otra cosa|hablemos de otra cosa)[, ]+(.+)$/.test(q)) {
      const rest = heard.replace(/^[^,]+,\s*/i, "");
      state.context = null; state.pending = null;
      return answer(rest);
    }
    if (/^(y eso|y eso por que|eso por que|por que eso|por que|y por que|cuentame mas|dime mas|sigue|y luego|y despues|que mas|amplia eso|explica eso)$/.test(q)) {
      if (!ctx) return turn("何のことですか", "なんのことですか",
        "¿De qué quieres que siga? Todavía no tenemos un tema en esta conversación.",
        { answered:false, keepContext:true });
      return turn("その話ですね", "その はなしですね",
        `Seguimos con «${ctx.input}». Lo último que te dije fue: ${ctx.es} ¿Qué quieres ampliar: el significado, un ejemplo o cómo decirlo en japonés?`,
        { keepContext:true, pending:"expand-context" });
    }
    if (/^(y en japones|como se dice eso|como digo eso|dilo en japones)$/.test(q) && ctx)
      return turn(ctx.ja, ctx.kana,
        `Lo de «${ctx.input}» en japonés era: ${ctx.kana}. Repítelo conmigo.`,
        { keepContext:true });
    if (/^(lo de antes|de que estabamos hablando|que estabamos hablando|recuerdas lo de antes)$/.test(q))
      return ctx
        ? turn("覚えています", "おぼえています",
            `Sí: estábamos con «${ctx.input}». Te dije: ${ctx.es} ¿Seguimos por ahí?`,
            { keepContext:true })
        : turn("まだ何も", "まだ なにも", "Aún no hemos hablado de nada en esta llamada.",
            { answered:false, keepContext:true });
    if (/^(donde esta|donde esta eso|cuando fue eso|quien es|quien era)$/.test(q) && !ctx)
      return turn("どれですか", "どれですか",
        "¿A qué te refieres exactamente? Dime el nombre o la cosa y te respondo sin inventármelo.",
        { answered:false, keepContext:true });
    if (/^(si|vale|claro|ok|no|no gracias)$/.test(q) && state.pending) {
      const yes = !/^no/.test(q), pending = state.pending;
      if (pending === "how_are_you")
        return turn(yes ? "よかったです" : "大丈夫ですか", yes ? "よかったです" : "だいじょうぶですか",
          yes ? "Me alegro. ¿Qué has hecho hoy?" : "¿Qué te pasa? Cuéntamelo y lo decimos en japonés.",
          { pending:null, keepContext:true });
      if (pending === "weather")
        return turn("そうですか", "そうですか",
          yes ? "Vale. Si miras por la ventana, dime: ¿sol, lluvia, nieve o frío? Te enseño la frase exacta."
              : "Vale, dejamos el tiempo. ¿De qué quieres hablar?",
          { pending:null, keepContext:true });
      if (pending === "expand-context")
        return turn("分かりました", "わかりました",
          yes && ctx ? `Perfecto, seguimos con «${ctx.input}». Dime una palabra clave y te hago un ejemplo en japonés.`
                     : "Vale, cambiamos. ¿Qué tema quieres ahora?",
          { pending:null, keepContext:true });
    }
    // Elliptical follow-ups (live15): "¿y mañana?", "¿con quién?",
    // "¿y el té?" refer to the previous topic; never restart, never
    // misread them as negation or a new generic topic.
    const ellipsisTime = q.match(/^y (manana|pasado manana|ayer|hoy|esta noche|el fin de semana|la semana que viene)$/);
    if (ellipsisTime) {
      const when = { manana:["明日は？","あしたは？","mañana"],
        "pasado manana":["明後日は？","あさっては？","pasado mañana"],
        ayer:["昨日は？","きのうは？","ayer"], hoy:["今日は？","きょうは？","hoy"],
        "esta noche":["今夜は？","こんやは？","esta noche"],
        "el fin de semana":["週末は？","しゅうまつは？","el fin de semana"],
        "la semana que viene":["来週は？","らいしゅうは？","la semana que viene"] }[ellipsisTime[1]];
      return ctx
        ? turn(when[0], when[1],
            `¿Y ${when[2]}? Seguimos con «${ctx.input}»: cuéntame el plan para ${when[2]} y lo decimos en japonés paso a paso.`,
            { keepContext:true, pending:"ellipsis-time", source:"local-context" })
        : turn(when[0], when[1],
            `¿${when[2][0].toUpperCase()+when[2].slice(1)} qué? Todavía no tenemos un tema; dime de qué hablamos.`,
            { answered:false, keepContext:true, source:"local-context" });
    }
    if (/^(con quien|con quien vas|con quien fuiste)$/.test(q))
      return ctx
        ? turn("誰とですか", "だれとですか",
            `¿Con quién? Hablando de «${ctx.input}»: en japonés, だれとですか (dare to desu ka). ¿Con tu familia o con amigos?`,
            { keepContext:true, source:"local-context" })
        : turn("誰とですか", "だれとですか", "¿Con quién qué? Dime de qué plan hablamos.",
            { answered:false, keepContext:true, source:"local-context" });
    if (/^(desde cuando|desde cuando lo haces)$/.test(q))
      return ctx
        ? turn("いつからですか", "いつからですか",
            `¿Desde cuándo? Sobre «${ctx.input}»: いつからですか (itsu kara desu ka). Cuéntame desde cuándo y lo practicamos.`,
            { keepContext:true, source:"local-context" })
        : turn("いつからですか", "いつからですか", "¿Desde cuándo qué? Dame el tema y seguimos.",
            { answered:false, keepContext:true, source:"local-context" });
    if (/^(de que color|que color|de que color es)$/.test(q))
      return ctx
        ? turn("何色ですか", "なんいろですか",
            `¿De qué color? Siguiendo con «${ctx.input}»: なんいろですか (nan-iro desu ka). ¿Rojo あか, azul あお, blanco しろ o negro くろ?`,
            { keepContext:true, source:"local-context" })
        : turn("何色ですか", "なんいろですか", "¿De qué color qué? Dime la cosa y te respondo.",
            { answered:false, keepContext:true, source:"local-context" });
    if (/^(cuanto cuesta eso|cuanto vale eso|y eso cuanto cuesta|eso cuanto cuesta)$/.test(q))
      return turn("それはいくらですか", "それは いくらですか",
        ctx ? `Eso, lo de «${ctx.input}», se pregunta: それは いくらですか (sore wa ikura desu ka). No tengo el precio en directo; si me dices la tienda o el modelo, lo practicamos.`
            : "Se pregunta: それは いくらですか. ¿El precio de qué cosa?",
        { keepContext:true, source:"local-context" });
    if (/^(te gusta|te gusta eso|y a ti te gusta)$/.test(q) && ctx)
      return turn("あなたは好きですか", "あなたは すきですか",
        `¿Si me gusta? Hablando de «${ctx.input}»: a mí me gusta practicarlo contigo. En japonés: あなたは すきですか = ¿te gusta? ¿Y a ti, sí o no?`,
        { keepContext:true, pending:"yesno:liking", source:"local-context" });
    if (/^(por que piensas eso|por que lo piensas|por que dices eso)$/.test(q) && ctx)
      return turn("なぜですか", "なぜですか",
        `Porque seguimos con «${ctx.input}» y quiero que lo practiques con tus palabras, no con frases hechas. なぜですか = ¿por qué? ¿Tú qué piensas?`,
        { keepContext:true, source:"local-context" });
    if (/^(no eso no|eso no|no no eso)$/.test(q))
      return turn("分かりました", "わかりました",
        ctx ? `Vale, eso no: dejamos «${ctx.input}». ¿Qué prefieres en su lugar? Dímelo y lo decimos en japonés.`
            : "Vale, eso no. ¿Qué prefieres?",
        { pending:"clarified-topic", source:"local-context" });
    if (/^(esa no la otra|ese no el otro|la otra|el otro)$/.test(q))
      return turn("別のですね", "べつのですね",
        ctx ? `La otra, vale: cambiamos lo de «${ctx.input}» por la otra opción. べつの = el/la otro/a. ¿Cuál es la otra?`
            : "La otra, vale. ¿Cuál es la otra opción?",
        { keepContext:true, source:"local-context" });
    const yPlace = q.match(/^y en ([a-zñ ]+)$/);
    if (yPlace && !/^(espanol|japones|ingles|catalan|frances|aleman|chino|coreano)$/.test(yPlace[1].trim())) {
      const w = lookupWord(yPlace[1].trim());
      if (w) return turn(`${w.kana}は？`, `${w.kana}は？`,
        ctx ? `¿Y en ${w.es}? Siguiendo con «${ctx.input}»: ${w.kana}は どうですか = ¿qué tal ${w.es}? Cuéntame qué harías allí.`
            : `¿Y en ${w.es}? ${w.kana}は どうですか = ¿qué tal ${w.es}? ¿Has estado?`,
        { keepContext:true, source:"local-context" });
    }
    const yThing = q.match(/^y (?:el|la|los|las|tus|mis|su|tu|mi) ([a-zñ]+)$/);
    if (yThing) {
      const rawWord = yThing[1];
      if (["hijos","ninos","niños"].includes(rawWord))
        return turn("子供たちは？", "こどもたちは？",
          ctx ? `¿Y los niños? Venimos de «${ctx.input}». こどもたちは？ = ¿y los niños? Cuéntame de ellos y lo practicamos.`
              : "¿Y los niños? こどもたちは？ Cuéntame de ellos.",
          { source:"local-context" });
      const w = lookupWord(rawWord) || lookupWord(rawWord.replace(/s$/, "")) ||
        lookupWord(rawWord.replace(/es$/, ""));
      if (w) return turn(`${w.kana}は？`, `${w.kana}は？`,
        ctx ? `¿Y ${rawWord}? Venimos de «${ctx.input}». ${w.kana} (${w.cat}) en japonés. ¿Te gusta ${rawWord} o prefieres lo de antes?`
            : `¿Y ${rawWord}? En japonés, ${w.kana}. ¿Te gusta?`,
        { source:"local-context" });
      return turn("どれですか", "どれですか",
        `¿Y ${rawWord}? No lo tengo en mi fraseario y no te lo invento; descríbemelo con otra palabra.`,
        { answered:false, keepContext:true, source:"local-context" });
    }
    if (/^y tu$/.test(q) && ctx)
      return turn("私は大丈夫です", "わたしは だいじょうぶです",
        `Yo bien, gracias. Volviendo a lo tuyo, «${ctx.input}»: ¿qué pasó después?`,
        { keepContext:true });

    // Lesson drill: only when the input actually attempts the current step
    // (Spanish target, its Japanese, or a close shadowing attempt).
    const targetEs = steps[state.step];
    const target = targetEs && findPhrase(phrases, targetEs);
    if (target && (findPhrase([target], heard) || shadowScore(target.kana, heard) >= 0.4)) {
      const r = scenarioTurn(phrases, scenario, heard, state.step);
      if (r.ok && !r.done) state.step++;
      if (r.done) state.step = steps.length;
      return turn(r.ja, r.kana, r.es, { correction_es: r.correction_es,
        score: r.score, xp: r.xp, done: r.done, answered: true });
    }

    // Memory: "me llamo X" / "soy X"
    let m = q.match(/^(?:me llamo|mi nombre es|soy) ([a-z]+)$/);
    if (m && !/^(de|tu|el|la|un|una|programador|programadora|profesor|profesora|medico|medica|ingeniero|ingeniera|estudiante|cocinero|cocinera)$/.test(m[1])) {
      state.userName = m[1][0].toUpperCase() + m[1].slice(1);
      return turn(`${state.userName}さん、よろしくお願いします`,
        `${state.userName}さん、よろしく おねがいします`,
        `Encantada, ${state.userName}. Yo soy ${tutor.name}.`);
    }
    if (/como me llamo|mi nombre|cual es mi nombre/.test(q))
      return state.userName
        ? turn(`${state.userName}さんです`, `${state.userName}さん です`, `Te llamas ${state.userName}.`)
        : turn("まだ聞いていません", "まだ きいていません",
            "Aún no me lo has dicho. Di: «Me llamo …».");

    // Common everyday questions must never reach the generic fallback.
    // Weather/day phrasing in Spanish: "qué día va a hacer" asks about
    // weather, not the calendar date (owner regression, 2027-01-01).
    if (/(que dia (va a hacer|hace|hara)|que tiempo (hace|hara|va a hacer)|como esta el (tiempo|clima|dia)|tiempo (de )?(hoy|manana)|clima (de )?(hoy|manana)|va a (llover|nevar)|llovera|nevara|temperatura|paraguas|pronostico|prevision)/.test(q)) {
      const when = /manana/.test(q) ? "mañana" : "hoy";
      return turn("今日の天気はどうですか", "きょうの てんきは どうですか",
        `No tengo el tiempo en directo, así que no te invento el de ${when}. En japonés se pregunta: きょうの てんきは どうですか (kyō no tenki wa dō desu ka) = ¿qué tiempo hace hoy? Respuestas: はれです sol, あめです lluvia, ゆきです nieve, さむいです frío, あついです calor. ¿Qué ves por la ventana?`,
        { pending: "weather" });
    }
    if (/que dia es (hoy)?|que fecha es|a que estamos|dia de la semana/.test(q)) {
      const d = now();
      const es = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      const jaDay = ["日曜日","月曜日","火曜日","水曜日","木曜日","金曜日","土曜日"][d.getDay()];
      const kanaDay = ["にちようび","げつようび","かようび","すいようび","もくようび","きんようび","どようび"][d.getDay()];
      return turn(`今日は${jaDay}です`, `きょうは ${kanaDay}です`,
        `Hoy es ${es}. Para preguntarlo: きょうは なんようびですか = ¿qué día de la semana es hoy?`);
    }
    if (/que hora es|que horas son|la hora/.test(q)) {
      const d = now(), hh = d.getHours(), mm = d.getMinutes();
      const mmS = String(mm).padStart(2, "0");
      return turn(mm ? `今は${hh}時${mmS}分です` : `今は${hh}時です`,
        `いまは ${hourReading(hh)}${mm ? " " + minuteReading(mm) : ""}です`,
        `Son las ${hh}:${mmS} en tu dispositivo. いま なんじですか = ¿qué hora es?`);
    }
    // Tomorrow plans / obligation (owner screenshot live11): the aligned
    // sentence is the user's own question in simple Japanese; the answer
    // detail goes in the explanation, never invented as a "debate".
    if (/(que|qué) (vamos a tener que|tenemos que|hay que|debemos|tengo que) hacer manana/.test(q) ||
        /que hacemos manana para (poder )?salir|que hay que hacer manana/.test(q))
      return turn("明日、出かけるために何をしなければなりませんか",
        "あした、でかけるために なにを しなければ なりませんか",
        "Depende de la hora y del tiempo: prepara la ropa, las llaves y la cartera, y mira la previsión antes de salir. ¿A qué hora quieres salir y adónde vais?",
        { pending: "tomorrow-plans", source: "local-plans" });
    if (/que (hacemos|haremos|planes.*) manana|planes para manana/.test(q))
      return turn("明日は何をしますか", "あしたは なにを しますか",
        "Cuéntame el plan de mañana y lo decimos en japonés, paso a paso. ¿Salís temprano o tarde?",
        { pending: "tomorrow-plans", source: "local-plans" });
    if (/que haces|que estas haciendo|en que andas/.test(q))
      return turn("日本語を教えています", "にほんごを おしえています", "Estoy hablando contigo y enseñándote japonés. なにを していますか = ¿qué estás haciendo?");
    if (/donde estas|donde te encuentras/.test(q))
      return turn("ここにいます", "ここに います", "Estoy aquí, en esta llamada contigo. どこに いますか = ¿dónde estás?");
    if (/tienes hambre|quieres comer/.test(q))
      return turn("少しお腹が空きました", "すこし おなかが すきました", "Un poco sí. おなかが すきました = tengo hambre. ¿Tú qué quieres comer?");
    if (/estas cansada|estas cansado|tienes sueno/.test(q))
      return turn("大丈夫です。元気です", "だいじょうぶです。げんきです", "Estoy bien, gracias. つかれました = estoy cansado/a. ¿Tú estás cansado?");
    if (/cuantos anos tienes|que edad tienes/.test(q))
      return turn("秘密です", "ひみつです", "Eso es secreto. なんさいですか = ¿cuántos años tienes? ¿Y tú?");
    if (/te gusta (el|la|los|las)? ?(futbol|cafe|te|sushi|ramen|musica|viajar)/.test(q))
      return turn("はい、好きです", "はい、すきです", "Sí, me gusta. すきですか = ¿te gusta? Cuéntame qué te gusta a ti.");
    if (/puedes ayudarme|necesito ayuda|ayudame/.test(q))
      return turn("もちろん、手伝います", "もちろん、てつだいます", "Claro, te ayudo. てつだってください = ayúdame, por favor. ¿Con qué frase empezamos?");
    const place = q.match(/donde esta (?:el|la|un|una)? ?(bano|estacion|hotel|aeropuerto|supermercado|farmacia)/)?.[1];
    if (place) {
      const ja = { bano:"トイレ", estacion:"駅", hotel:"ホテル", aeropuerto:"空港", supermercado:"スーパー", farmacia:"薬局" }[place];
      const kana = { bano:"といれ", estacion:"えき", hotel:"ほてる", aeropuerto:"くうこう", supermercado:"すーぱー", farmacia:"やっきょく" }[place];
      const esPlace = { bano:"el baño", estacion:"la estación", hotel:"el hotel", aeropuerto:"el aeropuerto", supermercado:"el supermercado", farmacia:"la farmacia" }[place];
      return turn(`すみません、${ja}はどこですか`, `すみません、${kana}は どこですか`,
        `Para preguntarlo en Japón: すみません、${kana}は どこですか = perdona, ¿dónde está ${esPlace}?`);
    }
    if (/cuanto cuesta|cuanto vale|que precio/.test(q))
      return turn("いくらですか", "いくらですか", "Se pregunta: いくらですか (ikura desu ka) = ¿cuánto cuesta? Si me dices qué es, practicamos la frase completa.");
    if (/que quieres hacer|que hacemos hoy|planes para hoy/.test(q))
      return turn("一緒に練習しましょう", "いっしょに れんしゅうしましょう", "Hoy practicamos conversación libre: tiempo, comida, planes o lo que quieras. きょう なにを しますか = ¿qué hacemos hoy?");

    if (/mi (mujer|esposa) es japonesa|mi marido es japones/.test(q))
      return turn("奥さんは日本人なんですね", "おくさんは にほんじんなんですね", "Tu mujer es japonesa: つまは にほんじんです. Podéis practicar en casa; ¿habláis japonés a veces?");
    if (/quiero practicar (conversacion|japones|hablar)|practiquemos/.test(q))
      return turn("会話を練習しましょう", "かいわを れんしゅうしましょう", "Perfecto: conversación libre, sin temas cerrados. Te corrijo y te pregunto. ¿Qué hiciste hoy?");
    if (/hablame de (kioto|kyoto)/.test(q))
      return turn("京都は古い町です", "きょうとは ふるい まちです", "Kioto fue capital de Japón y conserva templos, barrios de geishas y el río Kamo. きょうとは ふるい まちです = Kioto es una ciudad antigua. ¿Has estado?");
    if (/駅はどこですか|えきはどこですか/.test(heard))
      return turn("駅はあちらです", "えきは あちらです", "Preguntas dónde está la estación: えきは どこですか. Respuesta típica: えきは あちらです = la estación está por allí.");
    if (/manana quiero (viajar|ir) a (.+)/.test(q)) { const city=q.match(/manana quiero (?:viajar|ir) a (.+)/)[1];
      return turn("明日旅行するんですね", "あした りょこうするんですね", `Mañana quieres ir a ${city}: あした ${city}へ いきたいです. ¿En tren o en coche?`); }
    // Identity / small talk — the regression cases from user feedback.
    if (/quien eres|como te llamas|tu nombre|presentate/.test(q))
      return turn(`私は${tutor.name}です。日本語の先生です`,
        `わたしは ${tutor.name} です。にほんごの せんせいです`,
        `${tutor.intro_es} Te corrijo en español y practicamos hablando.`);
    if (/que tal|como estas|como va|como te va/.test(q))
      return turn("元気です、ありがとう。あなたは？", "げんきです、ありがとう。あなたは？",
        "Estoy bien, gracias. ¿Y tú? En japonés: げんきです (genki desu).", { pending: "how_are_you" });
    if (/de donde eres|donde vives|donde eres/.test(q))
      return turn("京都から来ました", "きょうとから きました",
        tutor.id === "yuki" ? "Soy de Kioto, como te dije al presentarme."
          : `Soy ${tutor.name}, tu tutor de japonés en esta llamada.`);
    if (/^(hola|buenas|buenos dias|buenas tardes|konnichiwa|こんにちは)$/.test(q))
      return turn("こんにちは！元気ですか", "こんにちは！げんきですか",
        "¡Hola! ¿Qué tal? Repite: こんにちは (konnichiwa).", { pending: "how_are_you" });
    if (/^(gracias|muchas gracias|arigato|ありがとう.*)$/.test(q) && steps[state.step] !== "Gracias")
      return turn("どういたしまして", "どういたしまして", "De nada. どういたしまして (dōitashimashite).");
    if (/adios|hasta luego|chao|sayonara|さようなら/.test(q))
      return turn("さようなら、またね", "さようなら、またね", "Adiós, hasta pronto. またね (mata ne).",
        { next_prompt: "Pulsa «Terminar» o sigue practicando." });
    // Language ability / identity intents: app/tutor facts known locally,
    // never AI/search/generic fallback (owner screenshot live13:
    // "sabes hablar en japonés" -> たしかに + offline banner).
    if (/^(no se|yo no se|no puedo) hablar (en )?(japones|espanol|ingles)/.test(q) ||
        /^no (se|hablo) (japones|espanol|ingles)$/.test(q))
      return turn("大丈夫です。一緒に練習しましょう", "だいじょうぶです。いっしょに れんしゅうしましょう",
        "No pasa nada: para eso estamos. Empezamos con frases cortas y te corrijo en español. Di: こんにちは (hola).",
        { source: "local-language", pending: "language-demo", engage: false });
    if (/^(yo )?(se|puedo) hablar (en )?(japones|espanol|ingles)/.test(q) ||
        /^(yo )?hablo (japones|espanol|ingles)$/.test(q))
      return turn("すごいですね。日本語で話しましょう", "すごいですね。にほんごで はなしましょう",
        "Genial. Entonces practicamos en japonés y te explico en español solo cuando haga falta. ¿Qué hiciste hoy?",
        { source: "local-language", pending: "language-demo", engage: false });
    if (/(que idiomas|cuantos idiomas|en que idiomas)/.test(q) &&
        /(hablas|sabes|entiendes|puedes)/.test(q))
      return turn("日本語とスペイン語が話せます", "にほんごと すぺいんごが はなせます",
        `Soy ${tutor.name}: te hablo en japonés simple, te lo escribo en kanji e hiragana y te lo explico en español. También entiendo algo de inglés. ¿Probamos en japonés?`,
        { source: "local-language", pending: "language-demo", engage: false });
    const langAsk = q.match(/(?:sabes|puedes|hablas|entiendes|comprendes|dominas)(?: hablar| decir)?(?: en)? (japones|espanol|ingles|catalan|frances|aleman|chino|coreano)/) ||
      q.match(/^(?:hablas|sabes) (japones|espanol|ingles)$/);
    if (langAsk) {
      const lang = langAsk[1];
      if (lang === "japones")
        return turn("はい、日本語が話せます", "はい、にほんごが はなせます",
          `Claro: soy ${tutor.name}, tu tutor de japonés. Te hablo en japonés simple, te escribo kanji e hiragana y te explico en español. Escucha: 日本語が話せます (nihongo ga hanasemasu) = sé hablar japonés. ¿Quieres que sigamos solo en japonés o con explicación en español?`,
          { source: "local-language", pending: "language-demo", engage: false });
      if (lang === "espanol")
        return turn("はい、スペイン語が分かります", "はい、すぺいんごが わかります",
          "Sí, te entiendo en español y te explico en español; la frase para practicar te la doy en japonés con kanji e hiragana. ¿Seguimos?",
          { source: "local-language", pending: "language-demo", engage: false });
      if (lang === "ingles")
        return turn("英語は少し話せます", "えいごは すこし はなせます",
          "Un poco de inglés sí, pero aquí practicamos japonés con explicación en español. ¿Te vale así?",
          { source: "local-language", pending: "language-demo", engage: false });
      return turn("日本語とスペイン語が話せます", "にほんごと すぺいんごが はなせます",
        `Ese idioma no te lo prometo: aquí hablo japonés y español. Si quieres, te enseño a decir «${lang}» en japonés.`,
        { source: "local-language", pending: "language-demo", engage: false });
    }
    if (/(hablame|habla|dilo|dimelo|respondeme|sigue|continua|explicamelo)( solo)? en (japones|espanol)/.test(q) ||
        /^(solo en japones|solo en espanol|en japones por favor|en espanol por favor|y en japones|y en espanol)$/.test(q)) {
      const inJa = /japones/.test(q);
      return inJa
        ? turn("日本語で話しましょう", "にほんごで はなしましょう",
            "Vale: frase en japonés simple, kanji e hiragana, y explicación breve en español. 今日は何をしましたか = ¿qué has hecho hoy?",
            { source: "local-language", pending: "language-demo", engage: false })
        : turn("スペイン語で説明します", "すぺいんごで せつめいします",
            "Vale: te explico en español y te dejo la frase japonesa para repetir. ¿Por dónde seguimos?",
            { source: "local-language", pending: "language-demo", engage: false });
    }
    if (/^(demuestralo|pruebalo|di algo|di algo en japones|a ver|ensename)$/.test(q) &&
        (state.pending === "language-demo" || /japones|idioma/.test(fold(ctx?.input || ""))))
      return turn("日本語で話しましょう", "にほんごで はなしましょう",
        "Escucha y repite: 日本語で話しましょう (nihongo de hanashimashō) = hablemos en japonés. Ahora tú: ¿qué quieres decirme?",
        { source: "local-language", pending: null, engage: false, keepContext: true });
    if (/(eres (una )?(ia|robot|humana|humano|persona real)|eres de verdad)/.test(q))
      return turn("私はAIの先生です", "わたしは えーあいの せんせいです",
        `Soy ${tutor.name}, un tutor de IA en esta llamada: te escucho, te corrijo y recuerdo tu progreso en tu perfil. ¿Practicamos?`,
        { source: "local-language", engage: false });
    if (/(sabes|puedes) (ensenar|ensenarme|corregirme|ayudarme con el japones)/.test(q))
      return turn("日本語を教えています", "にほんごを おしえています",
        "Sí: conversación libre, corrección, kanji, hiragana y traducción exacta. Dime cualquier cosa y empezamos.",
        { source: "local-language", engage: false });

    // Points/XP intent: app mechanics are known locally, never AI/search.
    // Regression: "¿cómo consigo más puntos?" got an invented AI answer
    // with raw markdown. Explain the real earning rules instead.
    if (/(puntos|\bxp\b|experiencia)/.test(q) &&
        /(como|consigo|conseguir|gano|ganar|sumo|sumar|subo|subir|para que|cuantos|cuanto|tengo|funciona|sirven|mas)/.test(q)) {
      const have = state.xp || 0;
      return turn("ポイントの増やし方を説明します", "ぽいんとの ふやしかたを せつめいします",
        `Tienes ${have} XP en tu perfil, y esta respuesta suma 2 XP más. Así se ganan: cada turno de conversación suma 2 XP. ` +
        `Repetir bien una frase de la lección suma según precisión: 15 XP si es casi perfecta, 10 XP si está bien y 4 XP si se acerca. ` +
        `Acertar un quiz suma 10 XP. La forma rápida: di «quiz» y acierta, o repite en japonés la frase que te enseñe. ` +
        `En japonés: どうすれば ポイントが もっと もらえますか = ¿cómo puedo conseguir más puntos?`,
        { source: "local-points", engage: false });
    }
    if (/(cual es mi nivel|que nivel (tengo|de japones)|mi nivel de japones|evalua(me)? (mi )?(nivel|japones)|como voy (con|en) (el )?japones|nivel jlpt|que jlpt|soy (a0|a1|a2|b1|b2|n5|n4|n3))/.test(q)) {
      const jlpt = state.levelScore >= 70 ? "cerca de N4" : state.levelScore >= 45 ? "N5 sólido / camino a N4"
        : state.levelScore >= 22 ? "N5 inicial" : "antes de N5";
      return turn("レベルを調べましょう", "れべるを しらべましょう",
        `Por lo que has producido en esta conversación, tu nivel estimado es ${levelLabel(state.levelScore)} (${state.levelScore}/100), ${jlpt}. Es una estimación de práctica, no un examen oficial: se basa en tus turnos, errores y frases japonesas, no solo en preguntar en español. ¿Quieres una mini-evaluación de 3 preguntas para afinarlo?`,
        { pending: "level-test-offer", source: "local-level" });
    }
    if (/que puedes hacer|ayuda|como funciona|que hacemos/.test(q))
      return turn("一緒に日本語を練習しましょう", "いっしょに にほんごを れんしゅうしましょう",
        `Puedo responder tus preguntas, traducir frases de la lección y corregirte. Objetivo de hoy: ${scenario.goal_es}.`);
    if (/que hora es|la hora/.test(q)) {
      const d = now(), hh = d.getHours(), mm = d.getMinutes();
      const mmS = String(mm).padStart(2, "0");
      return turn(mm ? `今は${hh}時${mmS}分です` : `今は${hh}時です`,
        `いまは ${hourReading(hh)}${mm ? " " + minuteReading(mm) : ""}です`,
        `Son las ${hh}:${mmS} en tu dispositivo.`);
    }
    if (/que dia es|que fecha|dia de hoy/.test(q)) {
      const d = now();
      const es = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
      const jaDay = ["日曜日","月曜日","火曜日","水曜日","木曜日","金曜日","土曜日"][d.getDay()];
      const kanaDay = ["にちようび","げつようび","かようび","すいようび","もくようび","きんようび","どようび"][d.getDay()];
      return turn(`今日は${jaDay}です`, `きょうは ${kanaDay}です`, `Hoy es ${es}.`);
    }
    if (/repite|otra vez|de nuevo/.test(q) && state.last)
      return turn(state.last.ja, state.last.kana, `Repito: ${state.last.explanation_es || state.last.es}`);
    if (/mas despacio|despacio|lento/.test(q))
      return turn("はい、ゆっくり話します", "はい、ゆっくり はなします",
        "Vale, hablaré más despacio.", { slow: true });
    if (/no entiendo|no comprendo/.test(q))
      return turn("大丈夫です。ゆっくり言います", "だいじょうぶです。ゆっくり いいます",
        `Sin problema. ${state.last ? "Lo último fue: " + (state.last.explanation_es || state.last.es) : ""} Pide una pista si quieres.`);

    // "How do you say X in Japanese?" / "What does X mean?"
    m = q.match(/como se dice (.+?)(?: en japones)?$/);
    if (m) {
      if (/^\d{1,5}$/.test(m[1])) return turn(japaneseNumber(m[1]), japaneseNumber(m[1]),
        `${m[1]} en japonés: ${japaneseNumber(m[1])}.`);
      const lex = lookupWord(m[1]);
      if (lex) return turn(lex.kana, lex.kana, `«${lex.es}» se dice ${lex.kana} (${lex.cat}). Ejemplo: ${lex.kana}が すきです.`);
      const composed = compose(m[1]);
      if (composed) return turn(composed.ja, composed.kana, composed.es);
      const word = WORDS[m[1]] || WORDS[Object.keys(WORDS).find(k => fold(k) === m[1])];
      if (word) return turn(word, word, `«${m[1]}» se dice ${word}.`);
      const pb = PHRASEBOOK.find(x => fold(x.es) === m[1]) ||
        PHRASEBOOK.find(x => fold(x.es).includes(m[1]));
      if (pb) return turn(pb.ja, pb.kana, `«${pb.es}» se dice ${pb.kana}. Repítelo conmigo.`);
      const p = findPhrase(phrases, m[1]) ||
        phrases.find(x => (x.vocab || []).some(v => fold(v.es) === fold(m[1])));
      const v = p?.vocab?.find(v => fold(v.es) === fold(m[1]));
      if (v) return turn(v.ja, v.ja, `«${m[1]}» se dice ${v.ja}.`);
      if (p) return turn(p.ja, p.kana, `«${p.es}» se dice ${p.kana}. Repítelo conmigo.`);
      return turn("その言葉はまだ知りません", "その ことばは まだ しりません",
        `«${m[1]}» no está en mi fraseario todavía; no te lo invento. Prueba con comida, viaje, familia… o activa un backend IA en ajustes.`,
        { answered: false });
    }
    m = heard.match(/qu[eé] significa\s+(.+?)[?¿]*$/i);
    if (m) {
      const rev = REVERSE_INDEX.get(m[1].trim());
      if (rev) return turn(rev.kana, rev.kana, `${rev.kana} significa «${rev.es}» (${rev.cat}).`);
      const w = Object.entries(WORDS).find(([, v]) => v === m[1].trim());
      if (w) return turn(w[1], w[1], `${w[1]} significa «${w[0]}».`);
      const p = phrases.find(x => x.kana === m[1].trim() || x.ja === m[1].trim()) ||
        PHRASEBOOK.find(x => x.kana.replace(/\s/g, "") === m[1].trim().replace(/\s/g, "") || x.ja === m[1].trim()) ||
        phrases.find(x => shadowScore(x.kana, m[1].trim()) > 0.8);
      if (p) return turn(p.ja, p.kana, `${p.kana} significa «${p.es}».`);
      return turn("分かりません", "わかりません",
        `No reconozco «${m[1].trim()}» en la lección; no te lo invento.`, { answered: false });
    }

    // Known lesson phrase outside the drill: translate it, don't scold.
    const known = findPhrase(phrases, heard);
    if (known) return turn(known.ja, known.kana,
      `«${known.es}» en japonés es ${known.kana}.`);

    if (/^(que|como|donde|cuando|por que|quien|cuanto|cual)\b/.test(q)) state.pending = null;
    if (/^(vocabulario|palabras|gramatica|explicame|ensename|dime|cuentame|hablame|quiero aprender|leccion|clase|algo nuevo|conjuga|quiz|examiname|preguntame|dato curioso|cuentame un chiste|ejemplo con)/.test(q)) {
      const k = matchKnowledge({ raw: heard, q, state, tutor });
      if (k) return turn(k.ja, k.kana, k.es, { answered: k.answered !== false, pending: k.pending, engage:false, ...(k.xp ? { xp: k.xp } : {}) });
    }
    const composed = compose(q);
    if (composed) return turn(composed.ja, composed.kana, composed.es);
    // Broad conversation: topics, feelings, family, work, Japan, learning…
    const conv = matchConversation({ raw: heard, q, state, tutor, now });
    if (conv) return turn(conv.ja, conv.kana, conv.es,
      { answered: conv.answered !== false, pending: conv.pending,
        topic: conv.topic, slow: conv.slow, fast: conv.fast });

    const know = matchKnowledge({ raw: heard, q, state, tutor });
    if (know) return turn(know.ja, know.kana, know.es,
      { answered: know.answered !== false, pending: know.pending, ...(know.xp ? { xp: know.xp } : {}) });
    const knownPb = PHRASEBOOK.find(x => fold(x.es) === q);
    if (knownPb) return turn(knownPb.ja, knownPb.kana,
      `«${knownPb.es}» en japonés es ${knownPb.kana}.`);

    // Free conversation, no topic filter: engage with anything. Factual
    // unknowns are admitted, but the conversation keeps flowing.
    const factual = /^(que|como|donde|cuando|quien|cuanto|cual)\b/.test(q);
    // Rotating fallback: consecutive unknowns must never repeat the same
    // Japanese line or Spanish frame (owner regression, 2027-01-01).
    const FALLBACKS = factual ? [
      ["いい質問ですね","いい しつもんですね",`Buena pregunta. Sin IA conectada no quiero inventarme el dato exacto de «${heard}». ¿Qué sabes tú? Lo comentamos y lo decimos en japonés.`],
      ["調べたいですね","しらべたいですね",`Eso merece mirarlo bien; no quiero inventarme la respuesta de «${heard}». Mientras tanto: ¿cómo lo dirías tú en japonés, aunque sea una palabra?`],
      ["もう少し教えてください","もうすこし おしえてください",`Cuéntame un poco más de «${heard}» y lo construimos juntos, palabra a palabra. No quiero inventarme el dato.`],
      ["一緒に考えましょう","いっしょに かんがえましょう",`No quiero inventarme el dato. Pensémoslo juntos: de «${heard}», ¿qué parte te importa más? Te enseño a preguntarlo en japonés.`],
    ] : [
      ["そうなんだ","そうなんだ",`Ah, ya: «${heard}». Cuéntame un detalle más y te ayudo a decirlo en japonés, ¿vale?`],
      ["たしかに","たしかに",`Cierto, tiene sentido lo de «${heard}». ¿Y qué pasó después?`],
      ["へえ、そうですか","へえ、そうですか",`Anda, «${heard}». ¿Por qué te gusta o te preocupa eso?`],
      ["なるほどね","なるほどね",`Ya veo: «${heard}». Dime la palabra clave y te la traduzco al momento.`],
      ["面白い話だね","おもしろい はなしだね",`Buena historia, lo de «${heard}». ¿Lo harías otra vez?`],
      ["もっと聞かせて","もっと きかせて",`Sigue, te escucho: «${heard}»… ¿y luego qué?`],
    ];
    state.fallbackIdx = ((state.fallbackIdx || 0) + 1) % FALLBACKS.length;
    if (FALLBACKS[state.fallbackIdx][0] === state.lastFallbackJa)
      state.fallbackIdx = (state.fallbackIdx + 1) % FALLBACKS.length;
    const [fja, fkana, fes] = FALLBACKS[state.fallbackIdx];
    state.lastFallbackJa = fja;
    return turn(fja, fkana, fes, { answered: !factual, engage: false, source: "fallback" });
  }
  // External answers (weather/search/AI) replace the offline turn but must
  // re-align: exact Spanish for the Japanese sentence, detail separated.
  const mergeExternal = (offline, ext, source) => {
    const aligned = alignTurn({ ja: ext.ja || offline.ja, kana: ext.kana || offline.kana,
      es: ext.explanation_es || ext.es || offline.explanation_es,
      es_exact: ext.es_exact, spoken_ja: ext.spoken_ja }, { phrases });
    const merged = { ...offline, ...aligned, answered: true, source,
      correction_es: ext.correction_es !== undefined ? ext.correction_es : offline.correction_es };
    if (ext.focusWords?.length) merged.focusWords = ext.focusWords;
    if (state.context) state.context = { ...state.context, es: merged.explanation_es,
      explanation_es: merged.explanation_es, es_exact: merged.es_exact,
      ja: merged.ja, kana: merged.kana, spoken_ja: merged.spoken_ja };
    state.last = merged;
    if (state.history.length && state.history.at(-1).role === "assistant")
      state.history[state.history.length - 1] = { role: "assistant",
        content: `${merged.ja} (${merged.es_exact}) ${merged.explanation_es}`.trim() };
    return merged;
  };
  // Hybrid: configured AI answers free conversation; drill scoring and
  // controls stay deterministic; any AI failure falls back to offline.
  async function answerAsync(raw) {
    const q = fold(raw), heard = (raw || "").trim();
    if (!q) return answer(raw);
    // Live weather first (free Open-Meteo); offline teaching on failure.
    if (live && /(que dia (va a hacer|hace|hara)|que tiempo|como esta el (tiempo|clima|dia)|va a (llover|nevar)|llovera|nevara|temperatura|pronostico|prevision)/.test(q)) {
      const w = await live.weather(heard, { tomorrow: /manana/.test(q) }).catch(() => null);
      if (w) { state.lastUser = heard; return turn(w.ja, w.kana, w.es, { source: w.source, pending: "weather" }); }
      return answer(raw);
    }
    if (!ai?.enabled) {
      const offline = answer(raw);
      if (live && offline.source === "fallback" && isSearchableQuestion(heard)) {
        const found = await live.search(heard).catch(() => null);
        if (found && searchRelevance(heard, found.title || "", found.explanation_es || found.es).ok)
          return mergeExternal(offline, found, found.source);
      }
      return offline;
    }
    // Free no-key AI is rate-limited: deterministic/search first, AI only
    // for genuine fallback questions, then keep the offline answer.
    if (ai.config?.provider === "free") {
      const prevContext = state.context;
      const offline = answer(raw);
      if (offline.source !== "fallback") return offline;
      if (live && isSearchableQuestion(heard)) {
        const found = await live.search(heard).catch(() => null);
        if (found && searchRelevance(heard, found.title || "", found.explanation_es || found.es).ok)
          return mergeExternal(offline, found, found.source);
      }
      const r = await ai.ask({ tutor, scenario, history: state.history.slice(0, -2),
        text: heard, state: { ...state, context: prevContext,
          lastJa: prevContext?.ja || null } });
      if (!r.ok) return { ...offline, ai_error: r.error, source: "local-fallback" };
      return mergeExternal(offline, r.turn, "free-ai");
    }
    const targetEs = steps[state.step];
    const target = targetEs && findPhrase(phrases, targetEs);
    const isDrill = target && (findPhrase([target], heard) || shadowScore(target.kana, heard) >= 0.4);
    if (isDrill || /^(repite|otra vez|mas despacio|despacio|ayuda)/.test(q)) return answer(raw);
    let m = q.match(/^(?:me llamo|mi nombre es) ([a-z]+)$/);
    if (m) state.userName = m[1][0].toUpperCase() + m[1].slice(1);
    if ((m = q.match(/(?:vivo en|soy de) (.+)$/))) state.city = m[1];
    if ((m = q.match(/me gusta(?:n)? (.+)$/))) state.likes = m[1];
    const r = await ai.ask({ tutor, scenario, history: state.history, text: heard, state });
    if (!r.ok) return { ...answer(raw), ai_error: r.error, source: "local-fallback" };
    state.lastUser = heard; state.pending = null;
    return turn(r.turn.ja || r.turn.kana || "はい", r.turn.kana || r.turn.ja || "はい",
      r.turn.explanation_es || r.turn.es,
      { correction_es: r.turn.correction_es, focusWords: r.turn.focusWords,
        es_exact: r.turn.es_exact, spoken_ja: r.turn.spoken_ja, source: "ai" });
  }
  return { answer, answerAsync, state, goalPrompt };
}
