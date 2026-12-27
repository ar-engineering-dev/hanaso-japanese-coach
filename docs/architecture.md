# Architecture

```
Mic ─ Vosk ES/JA (seam: SpeechInput) ─ Mode engine ─ Curriculum (JMdict-ES/OpenJLPT/Tatoeba)
                                      │                └ Qwen3 local (seam: CoachModel, JSON out)
                                      ├ Kokoro TTS (seam: SpeechOutput)
                                      └ TalkingHead WebView avatar (seam: Avatar, JA visemes)
Subtitles: JA (kanji+kana) + ES, ES fades by level.
```

CoachModel must return JSON only:
`{ja, kana, es, correction_es, vocab:[{ja,es,level}], emotion, gesture}`
Invalid JSON → deterministic phrase-engine fallback. Actions never come from
the model; it only teaches.

Android target: WebView avatar + native Vosk/Kokoro/llama.cpp bridges behind
the same seams. Browser MVP uses Web Speech fallbacks so the flow is testable
today. Photorealistic realtime avatar on phone is not free/open; semirealistic
3D is the honest scope.
