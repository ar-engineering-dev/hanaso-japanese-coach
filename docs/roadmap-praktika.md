# HANASŌ roadmap — Praktika-like (original, no copied assets/text/design)

## Reference pattern (reviews/store, Dec 2026)
Videocall with animated tutor: tutor prompts → user speaks/types → tutor reacts to *what was said*, corrects grammar/pronunciation in user's language, scores per word, phrase suggestions when stuck, roleplays + free talk, plan/memory of level/goals. Hold mic or hands-free videocall; tap word → dictionary; lesson history.
Sources: https://whichlanguageapp.com/apps/praktika · https://learn.kotoenglish.com/blog/praktika-ai-review/ · https://apps.apple.com/jp/app/praktika-ai-language-tutor/id1624701477?l=en-US

## Current gaps (user feedback 2026-12-28)
Static emoji face, no 3D/movement; scripted replies ignore free questions ("quien eres" → station prompt); too many chips/controls.

## Target UI (simple)
Full-screen 3D tutor (head/shoulders), subtitle JA+kana+ES toggle, ONE big talk button (hold/tap, hands-free toggle), write zone below for exercises/typing, small correction card + retry, hint button. Tutor/topic picker only on start screen, not during call.

## 3D avatar options (free)
| Option | Licence | Lip-sync | Notes |
|---|---|---|---|
| **Talking Avatar Open Source** `@interviewflowai/talking-avatar` | MIT code+model+avatars (Rocketbox) | Audio-driven 1MB model, blinks/brows, any TTS | **Recommended MVP**: face close-up, no API key, self-host model/GLB. English-trained → JA approximate. https://github.com/interviewflowai/talking-avatar |
| TalkingHead + HeadAudio | MIT runtime; sample avatars own terms (some NC) | TTS timestamps / audio visemes, full body, gestures | Richer, needs Mixamo rig + 52 ARKit + 15 Oculus blendshapes; verify GLB licence. https://github.com/met4citizen/TalkingHead |
| VRoid/MPFB/Avaturn GLB | per-asset | via above | Custom tutors later; check commercial/public-web terms per model. |

## Coherent Q&A
LLM turn contract (JSON validated, deterministic fallback): `{reply_ja, kana, reply_es, correction_es|null, score, next_prompt, hint}`. System: tutor persona, level N5, scenario goal, last N turns + error memory; must answer user's actual question first, then steer to goal. Free talk = no goal. Providers: local Qwen3/llama.cpp seam, optional user-key cloud; never fake understanding offline — say so + offer scripted drill.
Voice: Web Speech/Vosk STT ES/JA, Kokoro/sherpa TTS JA; audio stream feeds avatar lip-sync; barge-in stops TTS.

## Phases / acceptance
1. **Simple call UI + coherent text chat**: talk button + write zone; "¿quién eres?" answered in character. Tests: contract schema, fallback, screenshot mobile/desktop.
2. **3D avatar MVP**: Talking Avatar MIT GLB self-hosted, mouth moves with TTS, blink/idle, fallback static if WebGL fails. Acceptance: visible lip movement synced, <3s load, licence file.
3. **Voice loop**: STT→LLM→TTS→avatar, correction card + retry + score. Acceptance: 5-turn roleplay coherent, hint works.
4. **Tutors/plan/memory**: 3 original tutors, level/goal onboarding, error SRS, lesson history/dictionary.
5. **Polish**: hands-free, pronunciation per-word approx., datasets JMdict/OpenJLPT/Tatoeba with attribution.

Non-goals: copying Praktika names/avatars/voices/text; photorealism claims; paid APIs by default.
