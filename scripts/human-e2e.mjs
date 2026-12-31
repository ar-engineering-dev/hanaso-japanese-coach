// Human-like E2E gate: drives the real page as a user (Playwright),
// asserts coherent answers and visible 3D lip-sync movement over time.
// Usage: PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/human-e2e.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = await import(process.env.PLAYWRIGHT_CORE || "playwright-core");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };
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
// Headless gate has no TTS voices; lip-sync is asserted, audio is not.
await page.addInitScript(() => { Object.defineProperty(window, "speechSynthesis",
  { value: { speak() {}, cancel() {} } }); });
page.on("pageerror", e => check("no page errors", false, String(e)));
await page.goto(url);
check("start screen picker", await page.locator("#startCall").isVisible());
await page.click("#startCall");
await page.waitForTimeout(900);
check("call screen: talk button + write zone",
  await page.locator("#talk").isVisible() && await page.locator("#text").isVisible());
check("3D avatar mounted", await page.evaluate(() =>
  window.__hanaso.avatar?.mode === "threejs-3d"));

async function ask(text) {
  await page.fill("#text", text); await page.press("#text", "Enter");
  await page.waitForTimeout(200);
  return page.evaluate(() => ({ es: document.getElementById("es").textContent,
    kana: document.getElementById("kana").textContent }));
}
let r = await ask("¿quién eres?");
check("quien eres -> identity, not station drill", /Yuki/.test(r.es) && !/estación/.test(r.es), r.es);
r = await ask("¿qué tal?");
check("que tal -> wellbeing", /Estoy bien/.test(r.es), r.es);
r = await ask("me llamo Alberto"); r = await ask("¿cómo me llamo?");
check("remembers name", /Alberto/.test(r.es), r.es);
r = await ask("¿cómo se dice gracias en japonés?");
check("how-do-you-say", /ありがとう/.test(r.kana), r.kana);
r = await ask("¿cuál es la capital de Francia?");
check("unknown admitted, not invented", /no quiero inventármelo/.test(r.es), r.es);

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
const box = await page.evaluate(() => { const r = document.getElementById("avatar3d").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
const a = await page.screenshot({ clip: box });
await page.evaluate(() => window.__hanaso.ask("hola"));
await page.waitForTimeout(350);
const b = await page.screenshot({ clip: box });
check("avatar canvas pixels change while speaking", !a.equals(b), `${a.length} vs ${b.length} bytes`);
await page.screenshot({ path: shot("02-speaking.png") });
r = await ask("¿dónde está la estación?");
check("drill scores", await page.evaluate(() =>
  /%/.test(document.getElementById("fix").textContent)));
await browser.close(); server.close();
fs.writeFileSync(shot("result.txt"),
  `${new Date().toISOString()} ${fails.length ? "FAIL " + fails.join(",") : "ALL PASS"}\n`);
process.exit(fails.length ? 1 : 0);
