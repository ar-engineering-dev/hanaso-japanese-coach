# Proven components

- TalkingHead (MIT): avatar seam in `src/avatar.js`; GLB only with verified CC0 licence, animated fallback otherwise.
- FSRS DSR scheduler (`src/fsrs.js`), algorithm family proven by Anki/ts-fsrs (MIT); swap ts-fsrs behind same API later.
- Three.js r160 (MIT, vendored `vendor/three.module.min.js` + licence): procedural 3D tutor avatar, kana-viseme lip-sync (`src/avatar3d.js`).
- Deterministic coach contract (`src/coach.js`): question-first answers, lesson-bound translation, honest unknowns; LLM provider swaps behind same JSON turn shape.
