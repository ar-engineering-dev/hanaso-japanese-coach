// Dataset import: provenance is mandatory, nothing is invented.
export const SOURCES = {
  tatoeba: { licence: "CC BY 2.0 FR", url: "https://tatoeba.org/en/downloads" },
  jmdict: { licence: "CC BY-SA 4.0", url: "https://www.edrdg.org/edrdg/newlic.html" },
  openjlpt: { licence: "CC BY-SA 4.0", url: "https://github.com/evanclan/OpenJLPT" },
};
const clean = s => (s || "").trim().replace(/\s+/g, " ");
export function validatePhrase(p) {
  const errs = [];
  for (const k of ["es", "ja", "kana", "level", "source", "licence"])
    if (!clean(p?.[k])) errs.push(`missing ${k}`);
  if (p?.source && !SOURCES[p.source] && p.source !== "seed-handchecked")
    errs.push(`unknown source ${p.source}`);
  if (p?.level && !/^N[1-5]$/.test(p.level)) errs.push(`bad level ${p.level}`);
  return errs;
}
export function normalizePack(rows, { source, level = "N5" } = {}) {
  const seen = new Set(), pack = [], rejected = [];
  for (const r of rows) {
    const p = { es: clean(r.es), ja: clean(r.ja), kana: clean(r.kana || r.ja),
      level: r.level || level, source: r.source || source,
      licence: r.licence || SOURCES[r.source || source]?.licence || "",
      vocab: r.vocab || [] };
    const errs = validatePhrase(p), key = p.es.toLowerCase() + "|" + p.kana;
    if (errs.length || seen.has(key)) { rejected.push({ row: r, errs }); continue; }
    seen.add(key); pack.push(p);
  }
  return { pack, rejected,
    manifest: { source, level, count: pack.length,
      licence: SOURCES[source]?.licence || null,
      attribution: source ? `${source} — ${SOURCES[source]?.url}` : null } };
}
// Tatoeba links/sentences TSV export rows: id \t lang \t text (pairs pre-joined
// by the download script into es/ja columns). Accepts "es\tja\tkana?" lines.
export function parseTatoebaTsv(text) {
  return text.split(/\r?\n/).filter(l => l.trim() && !l.startsWith("#"))
    .map(l => { const [es, ja, kana] = l.split("\t"); return { es, ja, kana }; })
    .filter(r => r.es && r.ja);
}
// OpenJLPT vocab CSV: word,kana,meaning_en,level — gloss stays EN until
// crossed with JMdict-ES; rows without a Spanish gloss are not lessons.
export function parseOpenJlptCsv(text) {
  const [head, ...lines] = text.trim().split(/\r?\n/);
  const cols = head.split(",").map(c => c.trim());
  return lines.filter(Boolean).map(l => {
    const v = l.split(","); const o = {};
    cols.forEach((c, i) => o[c] = (v[i] || "").trim());
    return { ja: o.word || o.kanji, kana: o.kana || o.reading,
      es: o.meaning_es || "", level: o.level || "N5" };
  });
}
export function crossWithJmdictEs(vocabRows, jmdictEs) {
  const byKana = new Map(jmdictEs.map(e => [e.kana, e.es]));
  return vocabRows.map(r => ({ ...r, es: r.es || byKana.get(r.kana) || "" }))
    .filter(r => r.es);
}
