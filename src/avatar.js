// TalkingHead avatar seam (MIT). No avatar asset is bundled: a GLB URL is
// only loaded when its licence was verified (CC0) by the deployer.
import { kanaVisemes } from "./core.js?v=20270101-live12";
export const TALKINGHEAD = {
  repo: "https://github.com/met4citizen/TalkingHead",
  licence: "MIT", moduleUrl: null, // set to a pinned CDN/self-hosted build
};
export function avatarConfig(tutor, opts = {}) {
  return { tutorId: tutor.id, body: tutor.avatar?.body || "F",
    avatarUrl: opts.avatarUrl || null,
    licenceVerified: !!opts.licenceVerified,
    fallback: tutor.avatar?.fallback || "🧑🏻",
    mood: tutor.style === "playful" ? "happy" : "neutral" };
}
// Kana -> timed viseme track TalkingHead can play (vowel visemes a/i/u/e/o).
export function visemeTrack(kana, msPerKana = 140) {
  return kanaVisemes(kana).map((v, i) =>
    ({ viseme: v, atMs: i * msPerKana, durMs: msPerKana }));
}
export async function mountAvatar(el, tutor, opts = {}) {
  const cfg = avatarConfig(tutor, opts);
  const url = opts.moduleUrl || TALKINGHEAD.moduleUrl;
  if (!url || !cfg.avatarUrl || !cfg.licenceVerified) {
    el.textContent = cfg.fallback; el.dataset.avatar = "fallback";
    return { mode: "fallback", speak: track => animateFallback(el, track) };
  }
  const mod = await import(/* @vite-ignore */ url);
  const head = new mod.TalkingHead(el, { ttsEndpoint: null, lipsyncLang: "ja" });
  await head.showAvatar({ url: cfg.avatarUrl, body: cfg.body, avatarMood: cfg.mood });
  el.dataset.avatar = "talkinghead";
  return { mode: "talkinghead", head,
    speak: track => track.forEach(t =>
      setTimeout(() => head.setMood?.(cfg.mood), t.atMs)) };
}
function animateFallback(el, track) {
  track.forEach(t => setTimeout(() => {
    el.style.transform = `scale(${1 + "aiueo".indexOf(t.viseme) * 0.02 + 0.06})`;
  }, t.atMs));
  const total = track.length ? track.at(-1).atMs + track.at(-1).durMs : 0;
  setTimeout(() => el.style.transform = "", total);
}
