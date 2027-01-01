# Proven components

- Avatar seam in `src/avatar.js`; GLB only with verified licence, animated fallback otherwise.
- FSRS DSR scheduler (`src/fsrs.js`), algorithm family proven by Anki/ts-fsrs (MIT); swap ts-fsrs behind same API later.
- Three.js r160 (MIT, vendored `vendor/` incl. GLTFLoader/BufferGeometryUtils/MeshoptDecoder): realistic 3D tutor avatar (`src/avatar3d.js`).
- Distinct MIT avatar per tutor (`assets/yuki.glb` ponytail, `ren.glb` glasses/hoodie, `aoi.glb` red bun; ~1-1.4 MB each) from interviewflowai/talking-avatar generated avatars, optimized by `scripts/build-avatar.mjs` (kept Oculus viseme + ARKit blink/brow morphs, WebP texture, meshopt). Kana-vowel lip-sync drives morph targets. Never one shared model recoloured (owner regression test).
- Deterministic coach contract (`src/coach.js`): question-first answers, lesson-bound translation, honest unknowns; LLM provider swaps behind same JSON turn shape.
