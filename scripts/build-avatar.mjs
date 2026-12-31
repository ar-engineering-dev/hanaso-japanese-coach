// Build assets/tutor.glb from the CC0 MPFB avatar (36 MB) shipped in
// met4citizen/TalkingHead (avatars/mpfb.glb, CC0 per its README: created
// with Blender + MPFB/MakeHuman). Keeps only morphs we drive, drops morph
// normals, grayscales clothing/hair for per-tutor tints, WebP textures,
// meshopt compression -> ~1.3 MB. One-off build, deps are not in package.json:
//   curl -LO https://raw.githubusercontent.com/met4citizen/TalkingHead/main/avatars/mpfb.glb
//   npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions sharp meshoptimizer
//   node scripts/build-avatar.mjs && mv tutor.glb assets/
import { NodeIO } from "@gltf-transform/core";
import { KHRMeshQuantization, EXTTextureWebP, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, prune, meshopt } from "@gltf-transform/functions";
import sharp from "sharp";
import { MeshoptEncoder } from "meshoptimizer";

const KEEP = new Set([
  "viseme_aa", "viseme_E", "viseme_I", "viseme_O", "viseme_U", "viseme_PP",
  "jawOpen", "eyeBlinkLeft", "eyeBlinkRight",
  "mouthSmileLeft", "mouthSmileRight", "browInnerUp",
]);
// Texture budget by material-ish name fragment: face skin stays sharp.
const texSize = (name = "") =>
  /body|skin/i.test(name) ? 2048 : /ponytail|hair|suit/i.test(name) ? 1024 : 512;

const io = new NodeIO().registerDependencies({ "meshopt.encoder": MeshoptEncoder }).registerExtensions([KHRMeshQuantization, EXTTextureWebP, EXTMeshoptCompression]);
const doc = await io.read("mpfb.glb");
const root = doc.getRoot();

for (const mesh of root.listMeshes()) {
  const names = mesh.getExtras()?.targetNames || [];
  const meshKeep = /eyelashes/.test(mesh.getName()) ? new Set(["eyeBlinkLeft","eyeBlinkRight"])
    : /eyebrows/.test(mesh.getName()) ? new Set(["eyeBlinkLeft","eyeBlinkRight","browInnerUp"]) : KEEP;
  const keepIdx = names.map((n, i) => (meshKeep.has(n) ? i : -1)).filter(i => i >= 0);
  for (const prim of mesh.listPrimitives()) {
    const targets = prim.listTargets();
    // Remove from the end so indices stay valid.
    for (let i = targets.length - 1; i >= 0; i--) {
      if (!keepIdx.includes(i)) prim.removeTarget(targets[i]);
      else targets[i].setAttribute("NORMAL", null); // lighting delta, big bytes
    }
  }
  mesh.setExtras({ ...mesh.getExtras(), targetNames: keepIdx.map(i => names[i]) });
  mesh.setWeights(keepIdx.map(() => 0));
  console.log(mesh.getName(), "morphs", names.length, "->", keepIdx.length);
}

for (const tex of root.listTextures()) {
  const img = tex.getImage();
  if (!img) continue;
  const meta = await sharp(Buffer.from(img)).metadata();
  const size = texSize(tex.getName());
  let pipe = sharp(Buffer.from(img));
  // Grayscale clothing/hair diffuse so per-tutor material tints read cleanly.
  if (/casualsuit01_diffuse|ponytail01_diffuse/.test(tex.getName())) pipe = pipe.grayscale();
  const out = await pipe
    .resize({ width: Math.min(size, meta.width), height: Math.min(size, meta.height), fit: "inside" })
    .webp({ quality: 82 }).toBuffer();
  console.log("texture", tex.getName(), meta.width + "x" + meta.height,
    Math.round(img.byteLength / 1024) + "KB ->", Math.round(out.byteLength / 1024) + "KB");
  tex.setImage(new Uint8Array(out)).setMimeType("image/webp");
}

await MeshoptEncoder.ready;
await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: "high" }));
doc.getRoot().getAsset().copyright =
  "CC0 1.0 avatar created with Blender + MPFB (MakeHuman), via met4citizen/TalkingHead avatars/mpfb.glb; morphs/textures optimized for HANASO.";
await io.write("tutor.glb", doc);
