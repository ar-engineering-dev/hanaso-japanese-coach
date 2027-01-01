// Human-like E2E gate: drives the real page as a user (Playwright),
// asserts coherent answers and visible 3D lip-sync movement over time.
// Usage: PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/human-e2e.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pw = await import(process.env.PLAYWRIGHT_CORE || "playwright-core");
const chromium = pw.chromium || pw.default?.chromium;
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary" };
const server = http.createServer((req, res) => {
  const f = path.join(root, req.url === "/" ? "index.html" : req.url.split("?")[0]);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": MIME[path.extname(f)] || "text/plain" });
  res.end(fs.readFileSync(f));
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
fs.mkdirSync(path.join(root, "e2e-artifacts"), { recursive: true });
const shot = n => path.join(root, "e2e-artifacts", n);
const fails = []; const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail}`); if (!ok) fails.push(name); };

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox", "--disable-gpu", "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
page.setDefaultTimeout(20000);
// Hermetic gate: external free services are optional in production, but
// their availability must not flip honest-admission checks. Abort every
// non-local request so unknown/untranslatable fallbacks are deterministic.
await page.route("**/*", route => {
  const u = new URL(route.request().url());
  return ["127.0.0.1", "localhost"].includes(u.hostname)
    ? route.continue() : route.abort("blockedbyclient");
});
// Headless gate has no TTS voices; lip-sync is asserted, audio is not.
// Fake SpeechRecognition: Japanese n-best heard while listening in Spanish,
// so the UI must show confidence + alternatives + retry-in-Japanese.
await page.addInitScript(() => { Object.defineProperty(window, "speechSynthesis",
  { value: { speak() {}, cancel() {}, getVoices: () => [{ name:"Test JA", lang:"ja-JP", voiceURI:"test-ja" }] } });
  window.SpeechRecognition = class {
    start() { setTimeout(() => this.onresult({ resultIndex: 0, results: [
      Object.assign([{ transcript: "こんにちは", confidence: 0.92 },
        { transcript: "hola", confidence: 0.4 }], { isFinal: true })] }), 10); }
    stop() {} abort() {}
  }; });
page.on("pageerror", e => check("no page errors", false, String(e)));
await page.goto(url);
check("start screen picker", await page.locator("#startCall").isVisible());
check("visible cache-bust version", /20270101-live15/.test(await page.locator("#appVersion").textContent()));
check("no topic filter", await page.locator("#scenarios,#topics").count() === 0);
await page.click("#newProfile");
await page.fill("#profileName", "Alberto E2E"); await page.click("#renameProfile");
await page.selectOption("#voiceSelect", "test-ja");
await page.locator("#voiceRate").fill("0.8"); await page.locator("#voiceRate").dispatchEvent("input");
check("profile + voice saved", await page.evaluate(() =>
  window.__hanaso.profile.name === "Alberto E2E" &&
  window.__hanaso.profile.voice.voiceURI === "test-ja" &&
  window.__hanaso.profile.voice.rate === 0.8));
await page.click("#startCall");
await page.waitForTimeout(900);
check("call screen: talk button + write zone",
  await page.locator("#talk").isVisible() && await page.locator("#text").isVisible());
check("3D avatar mounted", await page.evaluate(() =>
  window.__hanaso.avatar?.mode === "threejs-3d"));
// Distinct tutor GLB must actually load (not just mount an empty canvas).
await page.evaluate(() => window.__hanaso.avatar.ready);
check("tutor avatar model loaded", await page.evaluate(() =>
  !window.__hanaso.avatar.error), await page.evaluate(() => window.__hanaso.avatar.error || ""));
await page.waitForTimeout(600);
// Element screenshots only: manual clip boxes go stale/off-viewport once
// long captions scroll the page, which clipped the tutor's head.
const stageShot = async name => {
  await page.locator("#stage").scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  return page.locator("#stage").screenshot({ path: shot(name) });
};
await stageShot("01-call.png");

// Regression (owner report): tutors must be visibly different models, not
// one model recoloured. Visit Ren and Aoi, screenshot each stage, and
// require canvas pixels to differ from Yuki's and from each other.
const tutorShots = { yuki: await stageShot("01-yuki.png") };
for (const [id, name] of [["ren", "Ren"], ["aoi", "Aoi"]]) {
  await page.click("#end"); await page.waitForTimeout(300);
  await page.locator("#tutors .card", { hasText: name }).first().click();
  await page.click("#startCall");
  await page.evaluate(() => window.__hanaso.avatar.ready);
  await page.waitForTimeout(700);
  check(`${name} loads its own model`, await page.evaluate(id =>
    window.__hanaso.avatar.tutorId === id &&
    window.__hanaso.avatar.modelFile === `${id}.glb` &&
    !window.__hanaso.avatar.error, id));
  tutorShots[id] = await stageShot(`01-${id}.png`);
}
check("tutors look different (canvas pixels)",
  !tutorShots.yuki.equals(tutorShots.ren) &&
  !tutorShots.yuki.equals(tutorShots.aoi) &&
  !tutorShots.ren.equals(tutorShots.aoi),
  Object.entries(tutorShots).map(([k, v]) => `${k}=${v.length}`).join(" "));
// Back to Yuki for the conversation checks below.
await page.click("#end"); await page.waitForTimeout(300);
await page.locator("#tutors .card", { hasText: "Yuki" }).first().click();
await page.click("#startCall");
await page.evaluate(() => window.__hanaso.avatar.ready);
await page.waitForTimeout(500);

async function ask(text) {
  await page.fill("#text", text); await page.press("#text", "Enter");
  await page.waitForTimeout(200);
  return page.evaluate(() => {
    const last = window.__hanaso.last || {};
    const es = document.getElementById("es").textContent;
    const explanation = document.getElementById("explanation").textContent;
    return { ja: document.getElementById("ja").textContent,
      kana: document.getElementById("kana").textContent, es, explanation,
      text: `${explanation} ${es}`, spoken_ja: last.spoken_ja,
      alignment: last.alignment }; });
}
let r = await ask("¿quién eres?");
check("quien eres -> identity, not station drill", /Yuki/.test(r.text) && !/estación/.test(r.text), r.es);
r = await ask("¿qué tal?");
check("que tal -> wellbeing", /Estoy bien/.test(r.text), r.es);
r = await ask("me llamo Alberto"); r = await ask("¿cómo me llamo?");
check("remembers name", /Alberto/.test(r.text), r.es);
r = await ask("¿cómo se dice gracias en japonés?");
check("how-do-you-say", /ありがとう/.test(r.kana), r.kana);
await page.fill("#text", "¿cuál es la capital de Francia?"); await page.press("#text", "Enter");
await page.waitForFunction(() => /no quiero inventarme/.test(document.getElementById("explanation").textContent), null, { timeout: 12000 });
r = await ask("¿cuál es la capital de Francia?");
check("unknown admitted honestly", /no quiero inventarme/.test(r.text), r.es);
r = await ask("Hoy he pensado en agujeros negros y café");
check("free any-topic conversation", /agujeros negros/.test(r.text), r.es);
for (const [input, re, name] of [
  ["quiero comer sushi", /たべたい/, "compose want-to-eat"],
  ["¿cómo se dice dinosaurio en japonés?", /きょうりゅう/, "lexicon dinosaur"],
  ["vocabulario de tecnologia", /Vocabulario/, "vocab category"],
  ["explícame el pasado", /ました/, "grammar past"],
  ["¿qué opinas de la inteligencia artificial?", /IA|人工知能/, "opinion AI"],
  ["ayer fui a la playa", /いきました/, "past narrative"],
  ["cuéntame un chiste", /🍣|⛰️|🚄|😴|🐱|🍜|☕|🗻|😄|🍲/, "joke"],
  ["me duele la espalda", /せなか/, "body pain"],
]) { r = await ask(input); check("diverse: " + name, re.test(r.text + " " + r.ja + " " + r.kana), r.es); }
// Regression: "explícame algo" must teach rotating lessons, not generic.
const teachJas = [];
for (let i = 0; i < 3; i++) { r = await ask("explícame algo");
  check("teach lesson " + (i+1), /Mini-lección/.test(r.text) && !/面白いですね/.test(r.kana), r.es);
  teachJas.push(r.kana); }
check("teach lessons differ", new Set(teachJas).size === 3, teachJas.join(" | "));
r = await ask("enséñame algo"); check("teach synonym", /Mini-lección/.test(r.text), r.es);
// Weather/day regression: live Open-Meteo or honest offline, never difficult.
await page.fill("#text", "¿qué día va a hacer hoy?"); await page.press("#text", "Enter");
await page.waitForFunction(() => /Open-Meteo|No tengo el tiempo|sin conexión|No pude/.test(document.getElementById("explanation").textContent), null, { timeout: 12000 });
r = await ask("¿qué día va a hacer hoy?");
check("weather day intent", /Open-Meteo|てんき|tiempo/.test(r.text) && !/Pregunta difícil|難しい質問/.test(r.text + r.kana), r.es);
for (const q of ["¿qué haces?", "¿dónde estás?", "¿cuánto cuesta?"]) {
  r = await ask(q); check("common " + q, !/Pregunta difícil|難しい質問/.test(r.text + r.kana), r.es);
}
check("facial gestures, no procedural hands", await page.evaluate(async () => {
  const a = window.__hanaso.avatar; a.gesture("wink");
  await new Promise(r => setTimeout(r, 500));
  return a.gestureName === "wink" && a.handsVisible === false && a.handScale === 0 &&
    Array.isArray(a.eyeGaze) && typeof a.noseScrunch === "number";
}));
await page.screenshot({ path: shot("02-no-hands.png") });
// Adversarial context in the real UI: follow-ups, correction, ambiguity.
r = await ask("quiero comer sushi"); r = await ask("¿y eso por qué?");
check("adversarial follow-up keeps topic", /sushi|Seguimos/.test(r.text) && !/Buenos Aires|Wikipedia/.test(r.text), r.es);
r = await ask("no, me refería a Osaka");
check("adversarial correction switches topic", /Osaka/.test(r.text), r.es);
r = await ask("¿de qué estábamos hablando?");
check("adversarial recall", /Osaka/.test(r.text), r.es);
// Regression (owner screenshot live9): level question must be answered
// locally with an estimate + mini-assessment, never AI bad-reply/offline.
r = await ask("¿cuál es mi nivel de japonés?");
check("level question local estimate, no bad-reply",
  r.es === "Vamos a comprobar tu nivel." && r.ja === "レベルを調べましょう" &&
  /nivel estimado/.test(r.explanation) && /mini-evaluación/.test(r.explanation) &&
  !/bad-reply|IA no disponible|inventarme/.test(r.text), r.es);
r = await ask("sí");
check("level mini-assessment starts", /Mini-evaluación 1\/3/.test(r.text), r.es);
r = await ask("すしがたべたいです"); r = await ask("きょうはさむいです");
r = await ask("えきはどこですか");
check("level mini-assessment completes 3/3",
  /3\/3/.test(r.text) && /Nivel estimado/.test(r.text), r.es);
// Regression (owner screenshot): points question is local app mechanics,
// explains real XP earning, never invented AI text or raw markdown.
r = await ask("¿cómo consigo más puntos?");
check("points question local XP, no markdown",
  r.es === "Te explicaré cómo conseguir más puntos." &&
  /XP/.test(r.explanation) && /15 XP/.test(r.explanation) &&
  /quiz suma 10 XP/.test(r.explanation) &&
  !/\*\*|aprendiendo a medir|superpoderes|bad-reply/.test(r.text), r.es);
// Regression (owner screenshot live11): exact aligned triplet in real UI.
r = await ask("qué vamos a tener que hacer mañana para poder salir");
check("screenshot semantic alignment",
  r.ja === "明日、出かけるために何をしなければなりませんか" &&
  r.kana === "あした、でかけるために なにを しなければ なりませんか" &&
  r.es === "¿Qué tenemos que hacer mañana para poder salir?" &&
  r.spoken_ja === r.ja && r.alignment?.ok &&
  r.alignment.method !== "fallback-safe" &&
  /ropa|llaves/.test(r.explanation) &&
  !/debate de la mañana/.test(r.text), `${r.ja} | ${r.kana} | ${r.es}`);
check("caption labels visible", await page.evaluate(() =>
  /kanji natural/.test(document.body.textContent) &&
  /hiragana/.test(document.body.textContent) &&
  /Traducción exacta/.test(document.body.textContent) &&
  /Explicación/.test(document.body.textContent)));
// Regression (owner screenshot live13): language ability is local,
 // never generic fallback or an offline banner.
r = await ask("sabes hablar en japonés");
check("language ability local, no offline banner",
  r.ja === "はい、日本語が話せます" &&
  r.kana === "はい、にほんごが はなせます" &&
  r.es === "Sí, sé hablar japonés." &&
  /tutor de japonés/.test(r.explanation) &&
  !/Es cierto|Respuesta offline|bad-reply|IA gratuita no respondió/.test(r.text),
  `${r.ja} | ${r.es}`);
r = await ask("demuéstralo");
check("language demo follow-up keeps context",
  /hablemos en japonés/i.test(r.es + r.explanation), r.es);
// live15: elliptical follow-ups in the real UI keep the topic and stay
// aligned (never fallback-safe, never misread as negation).
r = await ask("quiero ir a Osaka mañana");
check("ellipsis setup exact triplet",
  r.ja === "大阪に行きたいです" && r.kana === "おおさかに いきたいです" &&
  r.es === "Quiero ir a Osaka." && r.alignment?.ok &&
  r.alignment.method !== "fallback-safe", `${r.ja} | ${r.es}`);
r = await ask("¿y pasado mañana?");
check("ellipsis time keeps Osaka topic",
  r.ja === "明後日は？" && r.es === "¿Y pasado mañana?" &&
  /Osaka|Seguimos/.test(r.explanation) && r.alignment?.ok, r.explanation);
r = await ask("¿y en tren?");
check("ellipsis transport", r.ja === "電車は？" && r.es === "¿Y el tren?" &&
  r.alignment?.ok && r.alignment.method !== "fallback-safe", r.es);
r = await ask("me gusta el café"); r = await ask("¿y el té?");
check("ellipsis tea not negation",
  r.ja === "お茶は？" && r.es === "¿Y el té?" &&
  !/té, no/.test(r.explanation) && r.alignment?.ok, r.explanation);
r = await ask("a mí también");
check("me too aligned", r.ja === "私もです" && r.es === "Yo también." &&
  r.alignment?.ok && r.alignment.method !== "fallback-safe", r.es);
r = await ask("ayer fui a la playa");
check("beach exact triplet", r.ja === "昨日海辺に行きました" &&
  r.es === "Ayer fui a la playa." && r.alignment?.ok, `${r.ja} | ${r.es}`);
r = await ask("¿con quién?");
check("ellipsis with whom", r.ja === "誰とですか" && /playa|Con quién/.test(r.explanation), r.explanation);
r = await ask("すしを好きです");
check("correction + big focus word", /が/.test(await page.locator("#fix").textContent()) &&
  await page.locator(".focusWord b").first().isVisible(),
  await page.locator("#focus").textContent());

// Lip-sync: sample mouth openness while a long line is spoken; must vary
// strongly over time (a static face fails), and canvas pixels must change.
const samples = await page.evaluate(async () => {
  window.__hanaso.ask("¿qué puedes hacer?");
  const out = [];
  for (let i = 0; i < 30; i++) { out.push(window.__hanaso.avatar.mouthOpen);
    await new Promise(r => setTimeout(r, 60)); }
  return out;
});
const spread = Math.max(...samples) - Math.min(...samples);
check("lip-sync mouth moves over time", spread > 0.35,
  `spread=${spread.toFixed(2)} min=${Math.min(...samples).toFixed(2)} max=${Math.max(...samples).toFixed(2)}`);
await page.locator("#avatar3d").scrollIntoViewIfNeeded();
const stageVisible = await page.locator("#stage").boundingBox();
check("avatar stage fully in viewport (head not clipped)",
  !!stageVisible && stageVisible.y >= 0 && stageVisible.y + stageVisible.height <= 760,
  JSON.stringify(stageVisible));
const a = await page.locator("#avatar3d").screenshot();
await page.evaluate(() => window.__hanaso.ask("hola"));
await page.waitForTimeout(350);
const b = await page.locator("#avatar3d").screenshot();
check("avatar canvas pixels change while speaking", !a.equals(b), `${a.length} vs ${b.length} bytes`);
await page.screenshot({ path: shot("02-speaking.png") });
// Fluid approval cycle in the real UI: many turns/topics, no generic loop.
const fluidInputs=["quiero comer sushi","ayer fui a la playa","mañana quiero viajar a Osaka","mi mujer es japonesa","quiero practicar conversación","háblame de Kioto","enséñame algo nuevo","¿qué día va a hacer hoy?","trabajo como programador","tengo dos hijos","quiero comprar una chaqueta","cuéntame un chiste","vocabulario de comida","explícame el pasado","me duele la espalda","¿cuánto cuesta?","quiero reservar un hotel","hace frío hoy","¿qué opinas de la inteligencia artificial?","quiero pedir ramen"];
const fluidJas=[];
for(const input of fluidInputs){ r=await ask(input); fluidJas.push(r.kana);
  check("fluid "+input, !/Pregunta difícil|難しい質問|面白いですね/.test(r.text+r.ja+r.kana) &&
    r.alignment?.ok && r.alignment.method !== "fallback-safe" &&
    !/[一-龯ァ-ヶ]/.test(r.kana) && r.es.length <= 170 && !!r.spoken_ja, r.es); }
check("fluid unique responses", new Set(fluidJas).size>=16, fluidJas.join(" | "));
check("conversation saved in profile", await page.evaluate(() =>
  window.__hanaso.profile.messages.length >= 8 &&
  window.__hanaso.profile.errors.length >= 1));

// Speech: auto ja/es mismatch shows heard+confidence, n-best chips, retry.
check("lang mode starts Auto", /Auto/.test(await page.locator("#langMode").textContent()));
await page.click("#talk"); await page.waitForTimeout(300);
const heard = await page.locator("#heard").textContent();
const chips = await page.locator("#alts button").allTextContents();
check("heard shows transcript + confidence", /こんにちは/.test(heard) && /92%/.test(heard), heard);
check("alternatives + retry-in-Japanese chips",
  chips.some(c => /hola/.test(c)) && chips.some(c => /Repetir en japonés/.test(c)), chips.join(" | "));
await page.locator("#alts button").first().click(); await page.waitForTimeout(200);
check("picking alternative answers coherently",
  /Hola/.test(await page.locator("#es").textContent()));

// Translation fallback: lesson dictionary, labelled with its source.
await page.fill("#text", "gracias"); await page.click("#translate");
await page.waitForTimeout(200);
const fix = await page.locator("#fix").textContent();
check("translate ES->JA via lesson", /ありがとうございます/.test(fix) && /lección/.test(fix), fix);
await page.fill("#text", "quiero un cohete"); await page.click("#translate");
await page.waitForFunction(() => /Sin ruta gratuita/.test(document.getElementById("fix").textContent), null, { timeout: 12000 });
check("untranslatable admitted honestly",
  /Sin ruta gratuita/.test(await page.locator("#fix").textContent()));

// Local endpoint config: localhost http saved, remote http rejected.
await page.click("#speechCfg summary");
await page.fill("#cfgStt", "http://localhost:8080/inference");
await page.locator("#cfgStt").dispatchEvent("change"); await page.waitForTimeout(100);
check("whisper endpoint config saved", await page.evaluate(() =>
  window.__hanaso.speechCfg.sttEndpoint === "http://localhost:8080/inference"));
await page.fill("#cfgStt", "http://example.com/inference");
await page.locator("#cfgStt").dispatchEvent("change"); await page.waitForTimeout(100);
check("remote http endpoint rejected", await page.evaluate(() =>
  window.__hanaso.speechCfg.sttEndpoint === "" &&
  /no guardado/.test(document.getElementById("cfgMsg").textContent)));
await page.screenshot({ path: shot("03-speech.png") });
await page.reload(); await page.waitForTimeout(500);
check("profile persists after reload", await page.evaluate(() =>
  window.__hanaso.profile.name === "Alberto E2E" &&
  window.__hanaso.profile.messages.length >= 8 &&
  window.__hanaso.profile.voice.voiceURI === "test-ja"));
await browser.close(); server.close();
fs.writeFileSync(shot("result.txt"),
  `${new Date().toISOString()} ${fails.length ? "FAIL " + fails.join(",") : "ALL PASS"}\n`);
process.exit(fails.length ? 1 : 0);
