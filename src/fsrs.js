// FSRS-style DSR scheduler (difficulty/stability/retrievability), the
// algorithm family proven by Anki/ts-fsrs (MIT). Self-contained seam:
// swap in ts-fsrs later behind this same API without touching callers.
// Grades: 1 again, 2 hard, 3 good, 4 easy.
export const GRADES = { AGAIN: 1, HARD: 2, GOOD: 3, EASY: 4 };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export function gradeFromScore(score) {
  return score >= 0.95 ? 4 : score >= 0.7 ? 3 : score >= 0.4 ? 2 : 1;
}
export function newCard(now = Date.now()) {
  return { difficulty: 5, stability: 0, reps: 0, lapses: 0, dueAt: now, lastAt: null };
}
export function retrievability(card, now = Date.now()) {
  if (!card?.stability || !card.lastAt) return 0;
  const days = Math.max(0, (now - card.lastAt) / 864e5);
  return Math.pow(1 + days / (9 * card.stability), -1);
}
export function intervalDays(stability, retention = 0.9) {
  return Math.max(1, Math.round(9 * stability * (1 / clamp(retention, .7, .97) - 1)));
}
export function review(card, grade, now = Date.now(), retention = 0.9) {
  const g = clamp(Math.round(grade) || 1, 1, 4);
  const r = retrievability(card, now);
  const difficulty = clamp((card?.difficulty ?? 5) + (3 - g) * 0.6, 1, 10);
  let stability;
  if (!card?.stability) stability = [0.4, 1.2, 3.5, 8][g - 1];
  else if (g === 1) stability = Math.max(0.3, card.stability * 0.35);
  else stability = card.stability * (1 + (g - 1) * 0.45 * (11 - difficulty) / 10 * (1.2 - r));
  const days = g === 1 ? 0 : intervalDays(stability, retention);
  return { difficulty, stability, reps: (card?.reps || 0) + 1,
    lapses: (card?.lapses || 0) + (g === 1 && card?.stability ? 1 : 0),
    lastAt: now, dueAt: now + days * 864e5, intervalDays: days };
}
export const FSRS_SEAM = { name: "fsrs-dsr", upstream: "ts-fsrs", licence: "MIT" };
