# Approval, reuse and readaptation cycles

No release reaches the owner as tester. Every cycle must pass, in order:
1. `npm run quality`: 61-turn fluid benchmark, 23 topics, memory,
   corrections, Japanese input, lessons and follow-ups. Fails on generic
   fallback, consecutive repetition, <95% expected answers or <75% unique
   Japanese lines.
2. Unit tests, including translation, voice ranking and avatar visemes.
3. Human-like E2E on the real page: distinct tutors, hands/eyes/nose,
   lip-sync pixels, speech alternatives, translation honesty, persistence,
   plus 20 additional fluid UI turns.
4. Fresh deploy: cache-bust every HTML/JS/CSS/data/asset/service-worker
   component and show the visible version; verify live after deploy.

Readaptation rule: every owner-reported failure becomes a benchmark or E2E
case before the fix ships. Reuse rule: proven open components sit behind
adapters (TalkingHead MIT avatar, Whisper MIT listening, Kokoro Apache-2.0
voice) with working free fallbacks, so heavy models never block Pages.

## Adversarial context gate (live9)
Multi-turn sequences (follow-up ellipsis, correction, topic switch, recall,
yes/no pending, ambiguity) plus relevance-gated search: an irrelevant
Wikipedia hit (owner screenshot: Buenos Aires) must be discarded, never
presented. Procedural hands are banned; facial/head gestures only.

## live15: triplet cross-validation, ellipsis, hedged free AI
- Every AI turn is cross-validated, not just shape-checked: the hiragana
  must be the reading of that exact kanji sentence (`expectedReading`)
  and the exact Spanish must not introduce content words absent from the
  Japanese (sol for 雨, aeropuerto for 駅, dormir for 食べたい are
  rejected and the next route / offline coach answers). Unknown-kanji
  readings are unverifiable and rejected for AI turns. Corpus:
  `runAiAlignmentBenchmark` (17 cases) inside `npm run quality`.
- Elliptical follow-ups (¿y mañana?, ¿con quién?, ¿y el té?, ¿desde
  cuándo?, ¿te gusta?, esa no/la otra, bare sí/vale) keep the previous
  topic in the adversarial benchmark and in the Human E2E UI checks.
- Free no-key AI routes are hedged (first route immediately, next after
  2.5 s or on failure, first valid aligned turn wins, 14 s deadline),
  route health/cooldown persists across turns, the prompt carries the
  previous topic/last tutor sentence once, and a repeated previous
  Japanese line is rejected as a stuck gateway.
- Cache-fresh: visible version `20270101-live15` on every HTML/JS/data/
  asset URL (no service worker in this project).
