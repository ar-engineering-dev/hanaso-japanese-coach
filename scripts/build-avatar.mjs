// Build assets/{yuki,ren,aoi}.glb: one distinct MIT generated avatar per
// tutor from interviewflowai/talking-avatar (sofia/kenji/freya at
// avatars.talking-avatar.dev; see assets/AVATARS-LICENSE.txt). Keeps only
// morphs we drive, drops morph normals, 1024px WebP texture, quantize +
// meshopt -> ~1-1.4 MB each. One-off build, deps are not in package.json:
//   for n in sofia kenji freya; do curl -LO https://avatars.talking-avatar.dev/$n.glb; done
//   npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions sharp meshoptimizer
//   node scripts/build-avatar.mjs && mv yuki.glb ren.glb aoi.glb assets/
import { NodeIO } from "@gltf-transform/core";
import { KHRMeshQuantization, EXTTextureWebP, EXTMeshoptCompression, KHRMaterialsUnlit } from "@gltf-transform/extensions";
import { dedup, prune, meshopt, quantize } from "@gltf-transform/functions";
import sharp from "sharp";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";

const KEEP = new Set([
  "viseme_aa", "viseme_E", "viseme_I", "viseme_O", "viseme_U", "viseme_PP",
  "jawOpen", "eyeBlinkLeft", "eyeBlinkRight", "browInnerUp",
]);
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder })
  .registerExtensions([KHRMeshQuantization, EXTTextureWebP, EXTMeshoptCompression, KHRMaterialsUnlit]);

for (const [src, out] of [["sofia", "yuki"], ["kenji", "ren"], ["freya", "aoi"]]) {
  const doc = await io.read(`${src}.glb`), root = doc.getRoot();
  for (const mesh of root.listMeshes()) {
    const names = mesh.getExtras()?.targetNames || [];
    const keep = names.map((n, i) => (KEEP.has(n) ? i : -1)).filter(i => i >= 0);
    for (const prim of mesh.listPrimitives()) {
      const targets = prim.listTargets();
      for (let i = targets.length - 1; i >= 0; i--) {
        if (!keep.includes(i)) prim.removeTarget(targets[i]);
        else targets[i].setAttribute("NORMAL", null);
      }
    }
    mesh.setExtras({ ...mesh.getExtras(), targetNames: keep.map(i => names[i]) });
    mesh.setWeights(keep.map(() => 0));
  }
  for (const tex of root.listTextures()) {
    const img = tex.getImage(); if (!img) continue;
    const meta = await sharp(Buffer.from(img)).metadata();
    const buf = await sharp(Buffer.from(img))
      .resize({ width: Math.min(1024, meta.width), height: Math.min(1024, meta.height), fit: "inside" })
      .webp({ quality: 82 }).toBuffer();
    tex.setImage(new Uint8Array(buf)).setMimeType("image/webp");
  }
  await doc.transform(dedup(), prune(), quantize(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
  doc.getRoot().getAsset().copyright =
    "MIT generated avatar from interviewflowai/talking-avatar (avatars.talking-avatar.dev), optimized for HANASO; see assets/AVATARS-LICENSE.txt.";
  await io.write(`${out}.glb`, doc);
  console.log("wrote", out);
}
