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
Avatar seam: TalkingHead (MIT) loads only a licence-verified CC0 GLB;
otherwise animated fallback with kana-viseme track (`src/avatar.js`).
