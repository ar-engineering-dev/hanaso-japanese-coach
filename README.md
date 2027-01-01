# HANASŌ — Japanese Speaking Coach

Free, open-source ES→JA speaking practice. Talk in Spanish, hear Japanese
with JA+ES subtitles; shadow it; then speak Japanese and get correction in
Spanish. Built only from existing open data/models — nothing invented.

## Modes
1. **ES → JA**: speak Spanish → Japanese reply, kana + Spanish subtitles.
2. **Shadowing**: repeat the Japanese line, scored against the target.
3. **JA → ES correction**: speak Japanese → Spanish translation + correction.

## Stack (seams, swappable)
- STT: Vosk ES/JA offline (Apache-2.0) natively; browser MVP uses Web
  Speech with Auto ES/JA + n-best confidence/alternatives, or an optional
  user-configured local Whisper endpoint (whisper.cpp / faster-whisper).
  Translation fallback: lesson dictionary → on-device browser Translator
  API → optional local LibreTranslate endpoint. See `docs/speech.md`.
- TTS: Kokoro-82M via sherpa-onnx (Apache-2.0); speechSynthesis fallback.
- Conversation: optional OpenAI-compatible AI (Ollama/custom) with offline
  fallback: 792-word lexicon, 78 verbs, 36 grammar lessons and ~6,900
  compositional phrases/intents (free conversation, corrections, jokes,
  quiz, opinions) in `src/knowledge.js`.
- Avatar: Three.js WebView, distinct MIT 3D model per tutor, JA visemes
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
Avatar: a distinct MIT 3D model per tutor — Yuki (dark ponytail), Ren
(glasses, grey hoodie), Aoi (red top bun) — `assets/{yuki,ren,aoi}.glb`,
~1–1.4 MB each, from interviewflowai/talking-avatar's generated avatars
(see `assets/AVATARS-LICENSE.txt`; rebuild via `scripts/build-avatar.mjs`)
on Three.js (MIT, vendored in `vendor/`) — Oculus-viseme lip-sync per kana
vowel, ARKit blinking/brows, gentle idle sway. Call UI is deliberately simple: start-screen
tutor/topic picker, then one big talk button + write zone, JA/kana/ES
captions, correction card, hint/repeat. The coach (`src/coach.js`) answers
the user's actual question first (identity, small talk, time, name memory,
how-do-you-say / what-does-it-mean from the lesson), then steers to the
goal; unknown questions are admitted, never invented or answered with a
drill prompt. Gate: `node --test` + `scripts/human-e2e.sh` (Playwright).

## Conversation breadth + optional free AI backend
Offline (`src/conversation.js`): ~90-phrase phrasebook across 15 topics
(greetings, family, food, travel, work, weather, shopping, health,
feelings, hobbies…) plus intents in Spanish, Japanese and romaji — tutor
questions, user statements with memory (city, job, age, likes), feelings,
Japan facts, learning Japanese (hiragana/kanji/particles/JLPT), topic
control ("hablemos de comida", "otro tema", topic chips in the call) and
coherent follow-ups (pending question, sí/no, "¿y tú?"). Live data
(weather/news) is admitted as unavailable offline, never invented.

Optional AI (`src/ai.js`, start-screen ⚙️): any OpenAI-compatible chat
endpoint — Ollama local preset (`http://localhost:11434/v1`, free; run
`ollama serve` with `OLLAMA_ORIGINS=*` for browser access) or a custom
base URL/model/key. The key is stored only in the browser and sent only
to the configured endpoint. The model must reply aligned `{ja_simple,kana_hiragana,es_exact,
explanation_es,correction_es}` JSON (kanji sentence, its exact hiragana
reading, its exact Spanish translation; detail separate), cross-validated
before display; drill scoring and controls stay deterministic, and
any AI error/timeout/invalid reply falls back to the offline coach.

## Free adaptive conversation and profiles
No topic filter: talk about anything. The tutor adapts complexity to the
learner's estimated level, corrects mistakes, shows complex Japanese words
large with reading/meaning, asks follow-up questions, tells occasional jokes,
and repeats remembered errors until mastered. Multiple personal profiles each
store progress, facts, errors, conversations, tutor and voice settings locally
in the browser; export/import JSON for backup or moving devices. Future sync
can store the same versioned profile document in the user's own account/Drive.

Natural-Japanese sources/audit: `docs/sources-natural-japanese.md`
(Tatoeba, JMdict/EDRDG, NHK Easy Japanese).
