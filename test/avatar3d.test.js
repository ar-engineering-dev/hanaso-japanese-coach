import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { VISEME_MORPHS, AVATAR_MODELS } from "../src/avatar3d.js";

test("every kana vowel maps to a real Oculus viseme morph, weights < 1", () => {
  for (const v of ["a", "i", "u", "e", "o"]) {
    const names = Object.keys(VISEME_MORPHS[v]);
    assert.ok(names.some(n => n.startsWith("viseme_")), v);
    for (const w of Object.values(VISEME_MORPHS[v])) assert.ok(w >= 0 && w < 0.7, v);
  }
  assert.ok(VISEME_MORPHS.rest.viseme_PP > 0);
});

// Regression (owner report): tutors shared one model and only the tint
// changed. Each tutor must load its own distinct model file.
test("each tutor has a distinct model file, not a recolour", () => {
  assert.deepEqual(Object.keys(AVATAR_MODELS).sort(), ["aoi", "ren", "yuki"]);
  assert.equal(new Set(Object.values(AVATAR_MODELS)).size, 3);
  const hashes = Object.values(AVATAR_MODELS).map(f =>
    crypto.createHash("sha256")
      .update(fs.readFileSync(new URL(`../assets/${f}`, import.meta.url)))
      .digest("hex"));
  assert.equal(new Set(hashes).size, 3);
  const src = fs.readFileSync(new URL("../src/avatar3d.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /tutor\.glb|material\.color\.set|LOOKS/);
});

test("bundled MIT GLBs carry the morphs lip-sync/blink drive, and stay small", () => {
  for (const file of Object.values(AVATAR_MODELS)) {
    const buf = fs.readFileSync(new URL(`../assets/${file}`, import.meta.url));
    assert.ok(buf.length < 2_000_000, `${file} ${buf.length} bytes`);
    assert.equal(buf.toString("ascii", 0, 4), "glTF");
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
    assert.match(gltf.asset.copyright, /MIT/);
    const names = new Set(gltf.meshes.flatMap(m => m.extras?.targetNames || []));
    for (const needed of ["viseme_aa", "viseme_E", "viseme_I", "viseme_O", "viseme_U",
      "jawOpen", "viseme_PP", "eyeBlinkLeft", "eyeBlinkRight", "browInnerUp"])
      assert.ok(names.has(needed), `${file} ${needed}`);
    // targetNames must align with morph targets or Three.js drops the names.
    for (const m of gltf.meshes)
      assert.equal(m.extras?.targetNames?.length ?? 0,
        m.primitives[0].targets?.length ?? 0, `${file} ${m.name}`);
  }
});

test("no procedural hands (owner regression: uncanny detached hands)", () => {
  const src = fs.readFileSync(new URL("../src/avatar3d.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /makeHand|CapsuleGeometry/);
  assert.match(src, /handsVisible = false/);
});
