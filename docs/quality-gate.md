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
