# Speech recognition & translation (free routes only)

No paid API and no bundled key. Default: nothing leaves the browser except
whatever the browser's own speech service does (see caveat below). Local
endpoints are opt-in, user-configured in the ⚙️ panel, stored only in
`localStorage` (`hanasoSpeechConfig`).

## Recognition

1. **Web Speech API** (`src/speech.js: webSpeechInput`) where the browser
   provides `SpeechRecognition`/`webkitSpeechRecognition`.
   - Language modes: **Auto ES/JA**, force ES, force JA (persisted).
     The API accepts exactly one language per utterance, so Auto listens in
     Spanish (questions) and verifies the result: kana/kanji script or low
     confidence (<45%) surfaces the n-best alternatives as tappable chips
     plus a one-tap "repeat in Japanese/Spanish" that also switches mode
     for shadowing. It never silently guesses.
   - `maxAlternatives=5`, interim results shown live. Alternatives are
     re-ranked by engine confidence, script/language fit and lesson-phrase
     fit, so a lesson phrase can beat a confident mis-hearing. Confidence
     `0`/missing is shown as unknown, never as 0%.
   - Caveat: availability and privacy are browser-dependent; some browsers
     send audio to a vendor service, others lack the API entirely. The UI
     says so and falls back instead of pretending it is offline.
2. **Optional local Whisper endpoint** (`transcribeAudio` + `recordAudio`):
   tap to record, tap to stop; audio goes only to the configured endpoint.
   - `whisper-cpp`: whisper.cpp server, e.g. `http://localhost:8080/inference`
     (multipart `file`, `language=auto|es|ja`, `response_format=json`).
   - `openai`: any OpenAI-compatible server (faster-whisper-server,
     speaches, …), e.g. `http://localhost:8000/v1/audio/transcriptions`
     (`verbose_json`; confidence derived from segment `avg_logprob` when
     present). Set the model field only if your server requires a name.
   - Whisper APIs return no n-best list; alternatives are not fabricated.
   - Endpoint safety: plain `http` is accepted only for
     `localhost`/`127.*`/`::1`/`*.local`; remote endpoints must be `https`;
     URLs with embedded credentials are rejected.
3. **Typing** always works, and native Vosk ES/JA remains the Android seam.

Used automatically when Web Speech is missing and an endpoint is set, or
always when "Usar Whisper local" is checked.

## Translation fallback (`translateText`)

Direction is auto-detected (script first) unless forced. Chain, first hit
wins, every attempt reported:

1. **Lesson dictionary** — phrases + vocab, ES→JA and JA→ES, offline.
2. **Browser Translator API** (`Translator`, on-device) when the model is
   already available. A downloadable-but-absent model is *not* fetched
   silently (`allowDownload` opt-in in code).
3. **Local LibreTranslate-compatible endpoint** (self-hosted, free), e.g.
   `http://localhost:5000/translate`, `POST {q, source, target, format}`.

If all three miss, the result is `ok:false` with per-route attempts and
the UI admits it — translations are never invented. The 🌐 Traducir button
translates the typed/heard text and puts the result back in the input box.
