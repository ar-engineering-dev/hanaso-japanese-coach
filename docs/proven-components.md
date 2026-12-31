# Proven components

- TalkingHead (MIT): avatar seam in `src/avatar.js`; GLB only with verified CC0 licence, animated fallback otherwise.
- FSRS DSR scheduler (`src/fsrs.js`), algorithm family proven by Anki/ts-fsrs (MIT); swap ts-fsrs behind same API later.
- Three.js r160 (MIT, vendored `vendor/` incl. GLTFLoader/BufferGeometryUtils/MeshoptDecoder): realistic 3D tutor avatar (`src/avatar3d.js`).
- CC0 avatar `assets/tutor.glb` (~1.3 MB): MPFB/MakeHuman model from TalkingHead `avatars/mpfb.glb` (CC0), optimized by `scripts/build-avatar.mjs` (kept Oculus viseme + ARKit blink/smile morphs, WebP textures, meshopt). Kana-vowel lip-sync drives its morph targets; per-tutor clothing/hair tints.
- Deterministic coach contract (`src/coach.js`): question-first answers, lesson-bound translation, honest unknowns; LLM provider swaps behind same JSON turn shape.
