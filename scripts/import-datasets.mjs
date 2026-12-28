#!/usr/bin/env node
// Usage: node scripts/import-datasets.mjs tatoeba pairs.tsv data/n5.json
//        node scripts/import-datasets.mjs openjlpt vocab.csv data/n5.json
// Downloads are manual (licence files recorded); this only normalizes,
// validates provenance and emits a versioned pack + manifest. No network.
import fs from "node:fs";
import { parseTatoebaTsv, parseOpenJlptCsv, normalizePack } from "../src/datasets.js";
const [source, input, output = "data/pack.json"] = process.argv.slice(2);
if (!["tatoeba", "openjlpt"].includes(source) || !input) {
  console.error("usage: import-datasets.mjs <tatoeba|openjlpt> <input> [output]");
  process.exit(2);
}
const text = fs.readFileSync(input, "utf8");
const rows = source === "tatoeba" ? parseTatoebaTsv(text) : parseOpenJlptCsv(text);
const { pack, rejected, manifest } = normalizePack(rows, { source });
fs.writeFileSync(output, JSON.stringify(pack, null, 1));
fs.writeFileSync(output.replace(/\.json$/, ".manifest.json"),
  JSON.stringify({ ...manifest, rejected: rejected.length,
    generatedAt: new Date().toISOString() }, null, 1));
console.log(`${source}: ${pack.length} kept, ${rejected.length} rejected -> ${output}`);
