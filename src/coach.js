// Coherent deterministic coach: answers the user's actual question FIRST,
// then (only then) steers back to the lesson goal. No network, no invented
// curriculum: unknown input is admitted, never answered with a drill prompt.
// An LLM provider can replace this behind the same turn contract:
// {ja,kana,es,correction_es,score,xp,answered,next_prompt,hint,done}
import { findPhrase, scenarioTurn, shadowScore } from "./core.js";

const fold = s => (s || "").toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ").trim();

export function createCoach({ phrases = [], tutor, scenario, now = () => new Date() }) {
  const state = { step: 0, userName: null, turns: 0, last: null };
  const steps = scenario?.steps || [];
  const goalPrompt = () => steps[state.step]
    ? `Ahora practica: «${steps[state.step]}».` : "Escenario completado. ¿Otra vez o conversación libre?";
  const turn = (ja, kana, es, extra = {}) => {
    const r = { ok: true, ja, kana, es, correction_es: null, score: null, xp: 0,
      answered: true, done: false, hint: steps[state.step] || null,
      next_prompt: goalPrompt(), ...extra };
    state.last = r; state.turns++; return r;
  };

  function answer(raw) {
    const q = fold(raw), heard = (raw || "").trim();
    if (!q) return turn("もう一度お願いします", "もういちど おねがいします",
      "No te he oído. Habla o escribe algo.", { answered: false });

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
    if (m && !/^(de|tu|el|la|un|una)$/.test(m[1])) {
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

    // Identity / small talk — the regression cases from user feedback.
    if (/quien eres|como te llamas|tu nombre|presentate/.test(q))
      return turn(`私は${tutor.name}です。日本語の先生です`,
        `わたしは ${tutor.name} です。にほんごの せんせいです`,
        `${tutor.intro_es} Te corrijo en español y practicamos hablando.`);
    if (/que tal|como estas|como va|como te va/.test(q))
      return turn("元気です、ありがとう。あなたは？", "げんきです、ありがとう。あなたは？",
        "Estoy bien, gracias. ¿Y tú? En japonés: げんきです (genki desu).");
    if (/de donde eres|donde vives|donde eres/.test(q))
      return turn("京都から来ました", "きょうとから きました",
        tutor.id === "yuki" ? "Soy de Kioto, como te dije al presentarme."
          : `Soy ${tutor.name}, tu tutor de japonés en esta llamada.`);
    if (/^(hola|buenas|buenos dias|buenas tardes|konnichiwa|こんにちは)$/.test(q))
      return turn("こんにちは！元気ですか", "こんにちは！げんきですか",
        "¡Hola! ¿Qué tal? Repite: こんにちは (konnichiwa).");
    if (/^(gracias|muchas gracias|arigato|ありがとう.*)$/.test(q) && steps[state.step] !== "Gracias")
      return turn("どういたしまして", "どういたしまして", "De nada. どういたしまして (dōitashimashite).");
    if (/adios|hasta luego|chao|sayonara|さようなら/.test(q))
      return turn("さようなら、またね", "さようなら、またね", "Adiós, hasta pronto. またね (mata ne).",
        { next_prompt: "Pulsa «Terminar» o sigue practicando." });
    if (/que puedes hacer|ayuda|como funciona|que hacemos/.test(q))
      return turn("一緒に日本語を練習しましょう", "いっしょに にほんごを れんしゅうしましょう",
        `Puedo responder tus preguntas, traducir frases de la lección y corregirte. Objetivo de hoy: ${scenario.goal_es}.`);
    if (/que hora es|la hora/.test(q)) {
      const d = now(), hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, "0");
      return turn(`今は${hh}時${mm}分です`, `いまは ${hh}じ ${mm}ふん です`,
        `Son las ${hh}:${mm} en tu dispositivo.`);
    }
    if (/que dia es|que fecha|dia de hoy/.test(q)) {
      const d = now();
      const es = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
      return turn("今日です", "きょうです", `Hoy es ${es}.`);
    }
    if (/repite|otra vez|de nuevo/.test(q) && state.last)
      return turn(state.last.ja, state.last.kana, `Repito: ${state.last.es}`);
    if (/mas despacio|despacio|lento/.test(q))
      return turn("はい、ゆっくり話します", "はい、ゆっくり はなします",
        "Vale, hablaré más despacio.", { slow: true });
    if (/no entiendo|no comprendo/.test(q))
      return turn("大丈夫です。ゆっくり言います", "だいじょうぶです。ゆっくり いいます",
        `Sin problema. ${state.last ? "Lo último fue: " + state.last.es : ""} Pide una pista si quieres.`);

    // "How do you say X in Japanese?" / "What does X mean?"
    m = q.match(/como se dice (.+?)(?: en japones)?$/);
    if (m) {
      const p = findPhrase(phrases, m[1]) ||
        phrases.find(x => (x.vocab || []).some(v => fold(v.es) === fold(m[1])));
      const v = p?.vocab?.find(v => fold(v.es) === fold(m[1]));
      if (v) return turn(v.ja, v.ja, `«${m[1]}» se dice ${v.ja}.`);
      if (p) return turn(p.ja, p.kana, `«${p.es}» se dice ${p.kana}. Repítelo conmigo.`);
      return turn("まだ習っていません", "まだ ならっていません",
        `«${m[1]}» no está en la lección todavía; no te lo invento. Prueba con una frase del objetivo.`,
        { answered: false });
    }
    m = heard.match(/qu[eé] significa\s+(.+?)[?¿]*$/i);
    if (m) {
      const p = phrases.find(x => x.kana === m[1].trim() || x.ja === m[1].trim()) ||
        phrases.find(x => shadowScore(x.kana, m[1].trim()) > 0.8);
      if (p) return turn(p.ja, p.kana, `${p.kana} significa «${p.es}».`);
      return turn("分かりません", "わかりません",
        `No reconozco «${m[1].trim()}» en la lección; no te lo invento.`, { answered: false });
    }

    // Known lesson phrase outside the drill: translate it, don't scold.
    const known = findPhrase(phrases, heard);
    if (known) return turn(known.ja, known.kana,
      `«${known.es}» en japonés es ${known.kana}.`);

    // Honest fallback: admit, offer the drill — never fake an answer.
    return turn("すみません、まだ分かりません", "すみません、まだ わかりません",
      "Eso no lo sé responder aún en esta lección, y no quiero inventármelo. " +
      "Pregúntame quién soy, qué tal, cómo se dice algo de la lección, o practica el objetivo.",
      { answered: false });
  }
  return { answer, state, goalPrompt };
}
