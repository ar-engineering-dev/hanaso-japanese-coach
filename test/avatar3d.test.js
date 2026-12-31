import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { VISEME_MORPHS } from "../src/avatar3d.js";

test("every kana vowel maps to a real Oculus viseme morph, weights < 1", () => {
  for (const v of ["a", "i", "u", "e", "o"]) {
    const names = Object.keys(VISEME_MORPHS[v]);
    assert.ok(names.some(n => n.startsWith("viseme_")), v);
    for (const w of Object.values(VISEME_MORPHS[v])) assert.ok(w >= 0 && w < 0.6, v);
  }
  assert.ok(VISEME_MORPHS.rest.viseme_PP > 0);
});

test("bundled CC0 GLB carries the morphs lip-sync/blink drive, and stays small", () => {
  const buf = fs.readFileSync(new URL("../assets/tutor.glb", import.meta.url));
  assert.ok(buf.length < 2_000_000, `${buf.length} bytes`);
  assert.equal(buf.toString("ascii", 0, 4), "glTF");
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
  assert.match(gltf.asset.copyright, /CC0/);
  const names = new Set(gltf.meshes.flatMap(m => m.extras?.targetNames || []));
  for (const needed of ["viseme_aa", "viseme_E", "viseme_I", "viseme_O", "viseme_U",
    "jawOpen", "viseme_PP", "eyeBlinkLeft", "eyeBlinkRight", "mouthSmileLeft", "mouthSmileRight"])
    assert.ok(names.has(needed), needed);
  // targetNames must align with morph targets or Three.js drops the names.
  for (const m of gltf.meshes)
    assert.equal(m.extras?.targetNames?.length ?? 0,
      m.primitives[0].targets?.length ?? 0, m.name);
});
