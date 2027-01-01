// Distinct 3D tutor avatars: one MIT generated model per tutor
// (assets/yuki.glb, ren.glb, aoi.glb; see assets/AVATARS-LICENSE.txt),
// rendered with vendored Three.js r160 (MIT) + GLTFLoader + MeshoptDecoder.
// Lip-sync drives each model's Oculus viseme morph targets per kana vowel;
// ARKit morphs handle blink/brow. Different geometry, face, hair and
// clothing per tutor — not one model recoloured.
import * as THREE from "../vendor/three.module.min.js?v=20270101-live8";
import { GLTFLoader } from "../vendor/GLTFLoader.js?v=20270101-live8";
import { MeshoptDecoder } from "../vendor/MeshoptDecoder.js?v=20270101-live8";

// Mouth shape per vowel viseme: [openness, width, roundness] (contract/tests)
export const VISEME_SHAPES = {
  a: [1.0, 0.75, 0.2], i: [0.25, 1.25, 0.0], u: [0.35, 0.45, 1.0],
  e: [0.55, 1.1, 0.1], o: [0.8, 0.55, 1.0], rest: [0.06, 0.8, 0.2],
};
// Morph-target weights per kana vowel.
export const VISEME_MORPHS = {
  a: { viseme_aa: 0.55, jawOpen: 0.18, viseme_PP: 0 },
  i: { viseme_I: 0.5, viseme_PP: 0 },
  u: { viseme_U: 0.6, jawOpen: 0.06, viseme_PP: 0 },
  e: { viseme_E: 0.5, viseme_PP: 0 },
  o: { viseme_O: 0.6, jawOpen: 0.1, viseme_PP: 0 },
  rest: { viseme_PP: 0.35 },
};
const IDLE = { viseme_PP: 0.35 };
// One distinct model file per tutor (regression: never share/recolour).
export const AVATAR_MODELS = {
  yuki: "yuki.glb", // dark ponytail, coral top
  ren: "ren.glb",   // short black hair, glasses, grey hoodie
  aoi: "aoi.glb",   // red hair in a top bun, freckles
};

export function createAvatar3D(canvas, tutorId = "yuki") {
  const modelFile = AVATAR_MODELS[tutorId] || AVATAR_MODELS.yuki;
  const modelUrl = new URL(`../assets/${modelFile}?v=20270101-live8`, import.meta.url).href;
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

  // Procedural hands: bust GLBs have no arms/bones, so stylized hands
  // rise into frame for wave/point/open/thumbs gestures while speaking.
  const skin = new THREE.MeshStandardMaterial({ color: 0xe2aa82, roughness: 0.72 });
  function makeHand(side) {
    const g = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 18), skin);
    palm.scale.set(0.78, 1.02, 0.34); g.add(palm);
    const lengths = [0.055, 0.075, 0.07, 0.05], radii = [0.011, 0.012, 0.0115, 0.01];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(radii[i], lengths[i], 5, 12), skin);
      f.position.set(-0.036 + i * 0.024, 0.082 + lengths[i] / 2, 0.002);
      f.rotation.z = (i - 1.5) * 0.055; f.scale.z = 0.78; g.add(f);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.045, 5, 12), skin);
    thumb.position.set(side * 0.055, 0.005, 0.012); thumb.rotation.z = side * -0.72;
    thumb.scale.z = 0.8; g.add(thumb);
    const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.11, 5, 14), skin);
    wrist.position.set(side * -0.012, -0.105, -0.012); wrist.rotation.z = side * 0.22;
    wrist.scale.z = 0.72; g.add(wrist);
    g.userData.side = side; g.scale.setScalar(0.001); scene.add(g); return g;
  }
  const hands = [makeHand(-1), makeHand(1)];

  // Morph state: name -> {value, target}; applied to every mesh that has it.
  const morphs = new Map();
  const morph = name => {
    if (!morphs.has(name)) morphs.set(name, { value: 0, target: 0, slots: [] });
    return morphs.get(name);
  };
  for (const set of [...Object.values(VISEME_MORPHS), IDLE,
    { eyeBlinkLeft: 0, eyeBlinkRight: 0, browInnerUp: 0 }])
    for (const name of Object.keys(set)) morph(name);

  let model = null; const frameCenter = new THREE.Vector3(0, 0, 0);
  const frameSize = new THREE.Vector3(0.9, 1.05, 0.6);
  const api = {
    mode: "threejs-3d", tutorId, modelFile, mouthOpen: 0, speaking: false, ready: null, error: null,
    gestureName: "rest", eyeGaze: [0, 0], noseScrunch: 0, handsVisible: false,
    gesture(name = "wave") { api.gestureName = name; gestureUntil = performance.now() + 2600; return name; },
    speak(track, msPerKana = 150) {
      api.stop();
      api.speaking = true;
      api.gesture(["wave", "open", "point", "thumbs"][gestureCycle++ % 4]);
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
  let speakingUntil = 0, gestureUntil = 0, gestureCycle = 0, shape = [...VISEME_SHAPES.rest], targetShape = [...VISEME_SHAPES.rest];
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
    .loadAsync(modelUrl)
    .then(gltf => {
      model = gltf.scene;
      model.traverse(o => {
        if (o.isMesh) {
          o.frustumCulled = false;
          for (const [name, idx] of Object.entries(o.morphTargetDictionary || {}))
            morph(name).slots.push([o.morphTargetInfluences, idx]);
        }
      });
      // Frame from the real bounding box: bust models are centred on the
      // origin and differ in height/width per tutor.
      const box = new THREE.Box3().setFromObject(model);
      box.getCenter(frameCenter); box.getSize(frameSize);
      scene.add(model); resize();
      return api;
    })
    .catch(err => { api.error = String(err); console.error("avatar load failed", err); return api; });

  function resize() {
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 600;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Head + shoulders, video-call crop, from the model's bounding box.
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fitH = (frameSize.y * 0.94) / (2 * tan);
    const fitW = (frameSize.x * 0.98) / (2 * tan * camera.aspect);
    const dist = Math.max(fitH, fitW) + frameSize.z / 2;
    const cy = frameCenter.y + frameSize.y * 0.04;
    camera.position.set(frameCenter.x, cy, frameCenter.z + dist);
    camera.lookAt(frameCenter.x, cy, frameCenter.z);
    camera.updateProjectionMatrix();
  }
  resize(); addEventListener("resize", resize);

  let raf, lastFrame = 0, blinkAt = performance.now() + 1800;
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
    // Eyes: gaze wander + occasional wink; nose scrunch on emphasis.
    api.eyeGaze = [Math.sin(t * 0.7) * 0.5, Math.sin(t * 0.43) * 0.3];
    const wink = (now % 7000) < 180 ? 0.85 : 0;
    if (wink) morph("eyeBlinkRight").target = wink;
    api.noseScrunch = talk ? Math.max(0, Math.sin(t * 2.3)) * 0.55 : 0;
    morph("browInnerUp").target = Math.max(morph("browInnerUp").target, api.noseScrunch * 0.7);
    // Hands rise only during a gesture; rest below frame.
    const gesturing = now < gestureUntil;
    api.handsVisible = gesturing; api.handScale = gesturing ? 0.56 : 0;
    hands.forEach((hand, hi) => {
      const side = hand.userData.side;
      const active = gesturing && (api.gestureName === "open" || side === 1);
      const baseX = frameCenter.x + side * frameSize.x * 0.36;
      const baseY = frameCenter.y - frameSize.y * (active ? 0.27 : 0.72);
      hand.position.set(baseX, baseY + (active ? Math.sin(t * (api.gestureName === "wave" ? 9 : 4)) * 0.035 : 0),
        frameCenter.z + frameSize.z * 0.52);
      hand.rotation.z = side * (api.gestureName === "point" && side === 1 ? -1.15
        : api.gestureName === "thumbs" && side === 1 ? -0.25
        : Math.sin(t * 9) * (api.gestureName === "wave" && side === 1 ? 0.45 : 0.08));
      hand.scale.setScalar(active ? 0.56 : 0.001); // human scale vs bust, never giant
    });
    // No head bone in these busts: gentle whole-model sway/nod instead.
    // Kept tiny — generated models are rougher from the side.
    if (model) {
      model.rotation.set(
        talk ? Math.sin(t * 5.2) * 0.012 : Math.sin(t * 0.8) * 0.008,
        Math.sin(t * 0.55) * 0.035 + api.eyeGaze[0] * 0.045,
        Math.sin(t * 0.4) * 0.01 + (talk ? Math.sin(t * 7) * 0.005 : 0));
      model.position.y = Math.sin(t * 1.6) * 0.004; // breathing
      model.scale.y = 1 - api.noseScrunch * 0.012; // nose/face scrunch cue
    }
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  return api;
}
