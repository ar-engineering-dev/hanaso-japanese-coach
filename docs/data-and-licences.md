# Data plan & licences (verify before publishing a build)

| Source | Use | Licence | Notes |
|---|---|---|---|
| JMdict + Spanish glosses (Hispadic) | ES→JA dictionary | CC BY-SA 4.0 (EDRDG) | Attribution + share-alike for derived data. https://www.edrdg.org/edrdg/newlic.html |
| OpenJLPT | N5–N1 order: vocab/kanji/grammar | CC BY-SA 4.0 | Community lists (JLPT publishes none since 2010); glosses EN, cross with JMdict-ES. https://github.com/evanclan/OpenJLPT |
| Tatoeba ES–JA pairs | Example sentences/shadowing | CC BY 2.0 FR (some CC0) | Filter by level vocab; audio licence per contributor. https://tatoeba.org/en/downloads |
| Vosk models ES/JA | Offline STT | Apache-2.0 | Download on demand, not bundled. |
| Kokoro-82M via sherpa-onnx | Offline TTS ES/JA | Apache-2.0 | Verify exact voice/model card before bundling. |
| Qwen3 0.6B/1.7B + llama.cpp | Local conversation | Apache-2.0 / MIT | 1.7B sensible on phone; constrained by curriculum. |
| Generated tutor avatars | 3D avatar/lip-sync | MIT | Distinct model per tutor (`assets/yuki.glb`, `ren.glb`, `aoi.glb`) from interviewflowai/talking-avatar generated avatars (sofia/kenji/freya), optimized; see `assets/AVATARS-LICENSE.txt`. Kana-vowel visemes in `src/avatar3d.js`. https://github.com/interviewflowai/talking-avatar |

Avoid: Piper (GPL-3.0 engine), openWakeWord pretrained models (non-commercial),
Live2D/MetaHuman/D-ID (proprietary), Tae Kim ES (CC BY-NC-SA, non-commercial).

## Import pipeline (planned, not yet run)
1. Download JMdict-ES, OpenJLPT, Tatoeba ES–JA; record version + licence files.
2. Join: OpenJLPT level/order + JMdict-ES gloss + Tatoeba sentence filtered to
   known vocab. Drop pairs without provenance.
3. Emit versioned JSON packs per level (N5 first) with attribution file.
4. Tests assert every entry has source + licence + level; no entry, no lesson.

## Importer (implemented)
`scripts/import-datasets.mjs <tatoeba|openjlpt> <input> [output]` normalizes
and validates provenance/licence/level, dedupes, emits pack + manifest with
attribution. OpenJLPT rows only become lessons after crossing with JMdict-ES
Spanish glosses (`crossWithJmdictEs`). Downloads remain manual so licence
files are recorded; no network in the importer.
