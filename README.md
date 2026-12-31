# HANASŌ — Japanese Speaking Coach

Free, open-source ES→JA speaking practice. Talk in Spanish, hear Japanese
with JA+ES subtitles; shadow it; then speak Japanese and get correction in
Spanish. Built only from existing open data/models — nothing invented.

## Modes
1. **ES → JA**: speak Spanish → Japanese reply, kana + Spanish subtitles.
2. **Shadowing**: repeat the Japanese line, scored against the target.
3. **JA → ES correction**: speak Japanese → Spanish translation + correction.

## Stack (seams, swappable)
- STT: Vosk ES/JA offline (Apache-2.0); Web Speech fallback in browser MVP.
- TTS: Kokoro-82M via sherpa-onnx (Apache-2.0); speechSynthesis fallback.
- Conversation: Qwen3 small via llama.cpp (Apache-2.0/MIT), constrained by
  curriculum retrieval; deterministic phrase engine fallback offline.
- Avatar: TalkingHead (MIT, Three.js) in WebView, CC0 avatar, JA visemes
  from kana vowels a/i/u/e/o. Semirealistic 3D, not photorealistic.
- Data: JMdict-ES (CC BY-SA 4.0), OpenJLPT (CC BY-SA 4.0), Tatoeba ES–JA
  (CC BY 2.0 FR). See `docs/data-and-licences.md`.

## Run MVP
```bash
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # core tests
```
Sample phrases in `data/sample.json` are a tiny hand-checked seed to prove
the pipeline; production data is imported per `docs/data-and-licences.md`,
never fabricated.

MIT. Data licences above apply to imported datasets.

## Videocall tutors
Original tutors with personality/strictness/voice, multi-step roleplays
(station, café, meeting, thanks, free talk), JA/kana/ES subtitles with ES
toggle, immediate correction in Spanish, score/XP, repeat + hint.
Avatar: procedural 3D tutor on Three.js (MIT, vendored in `vendor/` with
licence) — viseme lip-sync per kana vowel, blinking, idle motion, no model
asset to licence. TalkingHead (MIT) seam in `src/avatar.js` can swap in a
licence-verified CC0 GLB later. Call UI is deliberately simple: start-screen
tutor/topic picker, then one big talk button + write zone, JA/kana/ES
captions, correction card, hint/repeat. The coach (`src/coach.js`) answers
the user's actual question first (identity, small talk, time, name memory,
how-do-you-say / what-does-it-mean from the lesson), then steers to the
goal; unknown questions are admitted, never invented or answered with a
drill prompt. Gate: `node --test` + `scripts/human-e2e.sh` (Playwright).
