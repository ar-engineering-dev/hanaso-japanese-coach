// Procedural 3D tutor avatar (Three.js, MIT — vendored in ../vendor/).
// No third-party model asset, so no per-asset licence risk. Lip-sync is
// viseme-driven: each kana vowel maps to a mouth shape (open/width/round),
// the jaw drops, cheeks and head move, eyes blink, idle breathing/sway.
// A licence-verified GLB can still be swapped in via the TalkingHead seam
// in avatar.js; this is the always-available visible 3D fallback.
import * as THREE from "../vendor/three.module.min.js";

// Mouth shape per vowel viseme: [openness, width, roundness]
export const VISEME_SHAPES = {
  a: [1.0, 0.75, 0.2], i: [0.25, 1.25, 0.0], u: [0.35, 0.45, 1.0],
  e: [0.55, 1.1, 0.1], o: [0.8, 0.55, 1.0], rest: [0.06, 0.8, 0.2],
};
const LOOKS = {
  yuki: { skin: 0xffd9c4, hair: 0x2b2118, top: 0xff5d8f, long: true },
  ren:  { skin: 0xf2c49b, hair: 0x14100c, top: 0x2f6fed, long: false },
  aoi:  { skin: 0xffe0cf, hair: 0x6b3fa0, top: 0x12b886, long: true },
};

export function createAvatar3D(canvas, tutorId = "yuki") {
  const look = LOOKS[tutorId] || LOOKS.yuki;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.12, 4.6); camera.lookAt(0, 0.05, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(1.5, 2, 3); scene.add(key);

  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });
  const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 22), mat(c));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m;
  };
  const root = new THREE.Group(); scene.add(root);
  const head = new THREE.Group(); root.add(head);

  // Shoulders / top, neck, head, ears, nose, cheeks.
  root.add(ball(0.95, look.top, 0, -1.55, -0.15, 1.25, 0.75, 0.8));
  root.add(ball(0.22, look.skin, 0, -0.92, 0, 1, 1.4, 1));
  head.add(ball(0.78, look.skin, 0, 0, 0, 0.92, 1.05, 0.95));
  head.add(ball(0.13, look.skin, -0.72, -0.05, 0), ball(0.13, look.skin, 0.72, -0.05, 0));
  head.add(ball(0.09, look.skin, 0, -0.12, 0.74, 0.8, 1.25, 0.8));
  const cheekL = ball(0.16, 0xffa8b8, -0.42, -0.28, 0.62, 1, 0.6, 0.4);
  const cheekR = ball(0.16, 0xffa8b8, 0.42, -0.28, 0.62, 1, 0.6, 0.4);
  head.add(cheekL, cheekR);

  // Hair: cap + fringe + optional long sides.
  const hair = ball(0.82, look.hair, 0, 0.22, -0.12, 0.98, 1.0, 0.98);
  head.add(hair);
  head.add(ball(0.5, look.hair, 0, 0.72, 0.3, 1.3, 0.42, 0.75));
  if (look.long) head.add(
    ball(0.34, look.hair, -0.74, -0.55, -0.1, 0.7, 2.1, 0.9),
    ball(0.34, look.hair, 0.74, -0.55, -0.1, 0.7, 2.1, 0.9));

  // Eyes (white + iris + highlight), brows.
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(0.3 * s, 0.14, 0.68);
    eye.add(ball(0.095, 0xffffff, 0, 0, 0, 1, 1.25, 0.45));
    eye.add(ball(0.062, 0x2a1a12, 0, 0.01, 0.045, 1, 1.3, 0.5));
    eye.add(ball(0.02, 0xffffff, 0.025, 0.045, 0.09));
    head.add(eye); eyes.push(eye);
    const brow = ball(0.09, look.hair, 0.3 * s, 0.38, 0.7, 1.9, 0.32, 0.4);
    brow.rotation.z = -0.12 * s; head.add(brow);
  }

  // Mouth: dark inner cavity + lips (torus scaled per viseme) + jaw hint.
  const mouth = new THREE.Group(); mouth.position.set(0, -0.42, 0.7); head.add(mouth);
  const cavity = ball(0.16, 0x571f26, 0, 0, -0.02, 1, 0.4, 0.35); mouth.add(cavity);
  const tongue = ball(0.1, 0xd96a7a, 0, -0.05, 0.01, 1.1, 0.45, 0.4); mouth.add(tongue);
  const lips = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 16, 40), mat(0xc94f6d));
  mouth.add(lips);
  const jaw = ball(0.3, look.skin, 0, -0.78, 0.3, 1.05, 0.55, 0.75); head.add(jaw);

  // Lip-sync state: target shape eased toward every frame; track queue.
  let shape = [...VISEME_SHAPES.rest], target = [...VISEME_SHAPES.rest];
  let speakingUntil = 0; const timers = [];
  const api = {
    mode: "threejs-3d", mouthOpen: 0, speaking: false,
    speak(track, msPerKana = 150) {
      api.stop();
      api.speaking = true;
      track.forEach((t, i) => timers.push(setTimeout(() => {
        target = [...(VISEME_SHAPES[t.viseme] || VISEME_SHAPES.rest)];
      }, i * msPerKana)));
      const total = Math.max(track.length * msPerKana, 300);
      speakingUntil = performance.now() + total;
      timers.push(setTimeout(() => { target = [...VISEME_SHAPES.rest]; api.speaking = false; }, total));
      return total;
    },
    stop() { timers.forEach(clearTimeout); timers.length = 0; api.speaking = false; target = [...VISEME_SHAPES.rest]; },
    dispose() { api.stop(); cancelAnimationFrame(raf); renderer.dispose(); },
  };

  function resize() {
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 600;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); addEventListener("resize", resize);

  let raf, lastFrame = 0, blinkAt = performance.now() + 1800;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - lastFrame < 33) return; // 30 fps cap: battery + weak GPUs
    lastFrame = now;
    const t = now / 1000;
    // Ease mouth toward viseme target (fast attack, visible movement).
    for (let i = 0; i < 3; i++) shape[i] += (target[i] - shape[i]) * 0.45;
    const [open, width, round] = shape;
    api.mouthOpen = open;
    cavity.scale.set(0.55 + width * 0.75, 0.12 + open * 1.05, 0.35);
    lips.scale.set(0.55 + width * 0.8, 0.18 + open * (0.55 + round * 0.75), 1);
    tongue.visible = open > 0.35;
    tongue.position.y = -0.03 - open * 0.07;
    jaw.position.y = -0.78 - open * 0.07;
    cheekL.position.y = cheekR.position.y = -0.28 + open * 0.03;
    // Blink, idle sway/breathing, speaking head motion.
    const blink = now > blinkAt ? Math.max(0, 1 - Math.abs(now - blinkAt - 90) / 90) : 0;
    if (now > blinkAt + 200) blinkAt = now + 2200 + Math.random() * 2600;
    eyes.forEach(e => e.scale.y = 1 - blink * 0.92);
    const talk = api.speaking || now < speakingUntil;
    head.rotation.y = Math.sin(t * 0.55) * 0.09;
    head.rotation.z = Math.sin(t * 0.4) * 0.03 + (talk ? Math.sin(t * 7) * 0.012 : 0);
    head.rotation.x = talk ? Math.sin(t * 5.2) * 0.025 : Math.sin(t * 0.8) * 0.015;
    root.position.y = Math.sin(t * 1.6) * 0.02;
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  return api;
}
