// Realistic 3D tutor avatar: CC0 MPFB/MakeHuman model (assets/tutor.glb,
// built by scripts/build-avatar.mjs from met4citizen/TalkingHead's
// avatars/mpfb.glb, CC0) rendered with vendored Three.js r160 (MIT) +
// GLTFLoader + MeshoptDecoder (MIT). Lip-sync drives the model's Oculus
// viseme morph targets per kana vowel; ARKit morphs handle blink/smile/brow.
// Weights are deliberately below 1: full viseme_aa sticks the tongue out.
import * as THREE from "../vendor/three.module.min.js";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { MeshoptDecoder } from "../vendor/MeshoptDecoder.js";

// Mouth shape per vowel viseme: [openness, width, roundness] (contract/tests)
export const VISEME_SHAPES = {
  a: [1.0, 0.75, 0.2], i: [0.25, 1.25, 0.0], u: [0.35, 0.45, 1.0],
  e: [0.55, 1.1, 0.1], o: [0.8, 0.55, 1.0], rest: [0.06, 0.8, 0.2],
};
// Morph-target weights per kana vowel on the CC0 model.
export const VISEME_MORPHS = {
  a: { viseme_aa: 0.27, jawOpen: 0.045, viseme_PP: 0 },
  i: { viseme_I: 0.42, viseme_PP: 0 },
  u: { viseme_U: 0.5, jawOpen: 0.02, viseme_PP: 0 },
  e: { viseme_E: 0.38, viseme_PP: 0 },
  o: { viseme_O: 0.46, jawOpen: 0.03, viseme_PP: 0 },
  rest: { viseme_PP: 0.32 },
};
const IDLE = { mouthSmileLeft: 0.16, mouthSmileRight: 0.16, viseme_PP: 0.32 };
// Same CC0 model per tutor; clothing/hair diffuse is grayscale in the GLB
// so these material tints differentiate them.
const LOOKS = {
  yuki: { top: 0xf2a7bb, hair: 0x6b4632, skin: 0xffe3d3 },
  ren: { top: 0x7fa8d9, hair: 0x2f2926, skin: 0xf6d7bd },
  aoi: { top: 0x8fd8c7, hair: 0x4b3428, skin: 0xffe8dc },
};
const MODEL_URL = new URL("../assets/tutor.glb", import.meta.url).href;

export function createAvatar3D(canvas, tutorId = "yuki") {
  const look = LOOKS[tutorId] || LOOKS.yuki;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight(0xfff6ee, 0x4a5570, 1.35));
  const key = new THREE.DirectionalLight(0xfff2e6, 1.75);
  key.position.set(1.2, 2.4, 2.6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd4ff, 1.05);
  fill.position.set(-2.2, 1.2, 2); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffc4d8, 0.9);
  rim.position.set(0, 2, -2.5); scene.add(rim);

  // Morph state: name -> {value, target}; applied to every mesh that has it.
  const morphs = new Map();
  const morph = name => {
    if (!morphs.has(name)) morphs.set(name, { value: 0, target: 0, slots: [] });
    return morphs.get(name);
  };
  for (const set of [...Object.values(VISEME_MORPHS), IDLE,
    { eyeBlinkLeft: 0, eyeBlinkRight: 0, browInnerUp: 0 }])
    for (const name of Object.keys(set)) morph(name);

  let headBone = null, eyeBones = [], headBase = null, model = null;
  const api = {
    mode: "threejs-3d", mouthOpen: 0, speaking: false, ready: null, error: null,
    speak(track, msPerKana = 150) {
      api.stop();
      api.speaking = true;
      track.forEach((t, i) => timers.push(setTimeout(() => setViseme(t.viseme), i * msPerKana)));
      const total = Math.max(track.length * msPerKana, 300);
      speakingUntil = performance.now() + total;
      timers.push(setTimeout(() => { setViseme("rest"); api.speaking = false; }, total));
      return total;
    },
    stop() {
      timers.forEach(clearTimeout); timers.length = 0;
      api.speaking = false; setViseme("rest");
    },
    dispose() {
      api.stop(); cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      scene.traverse(o => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); }
      });
      renderer.dispose();
    },
  };
  const timers = [];
  let speakingUntil = 0, shape = [...VISEME_SHAPES.rest], targetShape = [...VISEME_SHAPES.rest];
  function setViseme(v) {
    targetShape = [...(VISEME_SHAPES[v] || VISEME_SHAPES.rest)];
    const weights = VISEME_MORPHS[v] || {};
    for (const [name, m] of morphs) {
      if (name.startsWith("eyeBlink") || name === "browInnerUp") continue;
      m.target = weights[name] ?? IDLE[name] ?? 0;
    }
  }
  setViseme("rest");

  api.ready = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(MODEL_URL)
    .then(gltf => {
      model = gltf.scene;
      model.traverse(o => {
        if (o.isMesh) {
          o.frustumCulled = false;
          const mat = o.material;
          if (mat?.name?.includes("casualsuit")) mat.color.set(look.top).multiplyScalar(1.95);
          else if (mat?.name?.includes("ponytail"))
            mat.color.set(look.hair).multiplyScalar(1.9);
          else if (mat?.name?.includes("eyebrows"))
            mat.color.set(look.hair).multiplyScalar(1.1);
          else if (mat?.name === "Human.body") mat.color.set(look.skin);
          for (const [name, idx] of Object.entries(o.morphTargetDictionary || {}))
            morph(name).slots.push([o.morphTargetInfluences, idx]);
        }
        if (o.name === "Head") { headBone = o; headBase = o.quaternion.clone(); }
        if (o.name === "LeftEye" || o.name === "RightEye") eyeBones.push([o, o.quaternion.clone()]);
      });
      scene.add(model);
      return api;
    })
    .catch(err => { api.error = String(err); console.error("avatar load failed", err); return api; });

  function resize() {
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 600;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Frame head + shoulders only (model ~1.77 m, head centre ~1.56 m);
    // tighter crop keeps the A-pose arms out of shot like a video call.
    const vFit = 0.43 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const dist = Math.max(vFit, vFit * (0.6 / 0.5) / camera.aspect) + 0.08;
    camera.position.set(0, 1.56, dist);
    camera.lookAt(0, 1.535, 0);
    camera.updateProjectionMatrix();
  }
  resize(); addEventListener("resize", resize);

  let raf, lastFrame = 0, blinkAt = performance.now() + 1800;
  const euler = new THREE.Euler(), quat = new THREE.Quaternion();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - lastFrame < 33) return; // 30 fps cap: battery + weak GPUs
    lastFrame = now;
    const t = now / 1000;
    for (let i = 0; i < 3; i++) shape[i] += (targetShape[i] - shape[i]) * 0.45;
    api.mouthOpen = shape[0];
    // Blink (ARKit morphs on face, brows and lashes).
    const blink = now > blinkAt ? Math.max(0, 1 - Math.abs(now - blinkAt - 90) / 90) : 0;
    if (now > blinkAt + 200) blinkAt = now + 2200 + Math.random() * 2600;
    morph("eyeBlinkLeft").target = morph("eyeBlinkRight").target = blink;
    const talk = api.speaking || now < speakingUntil;
    morph("browInnerUp").target = talk ? 0.18 + Math.sin(t * 3.1) * 0.06 : 0;
    for (const m of morphs.values()) {
      m.value += (m.target - m.value) * (m.target > m.value ? 0.38 : 0.3);
      for (const [influences, idx] of m.slots) influences[idx] = m.value;
    }
    // Idle sway / speaking nod on the head bone; gaze wander on eye bones.
    if (headBone) {
      euler.set(
        (talk ? Math.sin(t * 5.2) * 0.02 : Math.sin(t * 0.8) * 0.012),
        Math.sin(t * 0.55) * 0.07,
        Math.sin(t * 0.4) * 0.02 + (talk ? Math.sin(t * 7) * 0.008 : 0));
      headBone.quaternion.copy(headBase).multiply(quat.setFromEuler(euler));
    }
    for (const [eye, base] of eyeBones) {
      euler.set(Math.sin(t * 0.43) * 0.04, Math.sin(t * 0.7) * 0.08, 0);
      eye.quaternion.copy(base).multiply(quat.setFromEuler(euler));
    }
    if (model) model.position.y = Math.sin(t * 1.6) * 0.004; // breathing
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  return api;
}
